import { createServer as httpServer } from 'node:http'
import { serve, originPolicy } from './http.ts'
import { relay } from './ice.ts'
import { randomBytes, randomUUID } from 'node:crypto'
import { Server, type Socket } from 'socket.io'
import type { Incoming, Outgoing } from '../shared/protocol.ts'
import { Match } from './match.ts'
type Peer = Socket<Incoming, Outgoing>
type Seat = {
  token: string
  socket?: Peer
  lost: number
  ice?: { expires: number; result: Promise<RTCIceServer[]> }
}
class Room extends Match {
  seats: Seat[] = []
  created = Date.now()
  send() {
    for (const seat of this.seats) seat.socket?.emit('state', this.state)
  }
}
export function createServer(port: number, host?: string) {
  const allowed = originPolicy()
  const http = httpServer(serve)
  const io = new Server<Incoming, Outgoing>(http, {
    serveClient: false,
    allowRequest: (req, done) => done(null, allowed(req)),
    maxHttpBufferSize: 32000,
    pingTimeout: 10000,
    pingInterval: 8000,
  })
  if (host) http.listen(port, host)
  else http.listen(port)
  const limits = new Map<string, { until: number; hits: number }>()
  function allowedAttempt(key: string, max: number) {
    const now = Date.now()
    let bucket = limits.get(key)
    if (!bucket || bucket.until <= now) {
      if (limits.size >= 10000) return false
      bucket = { until: now + 60000, hits: 0 }
      limits.set(key, bucket)
    }
    return ++bucket.hits <= max
  }
  const rooms = new Map<string, Room>()
  function close(room: Room, reason: string) {
    rooms.delete(room.state.code)
    for (const seat of room.seats) seat.socket?.emit('problem', reason, true)
  }
  let sweep = 0
  const timer = setInterval(() => {
    const now = Date.now()
    if (now >= sweep) {
      for (const [key, bucket] of limits) if (now >= bucket.until) limits.delete(key)
      sweep = now + 60000
    }
    for (const room of rooms.values()) {
      if (
        now - room.created > 4 * 3600000 ||
        room.seats.some((s) => s.lost && now - s.lost > 90000) ||
        (room.seats.length === 1 && now - room.created > 900000)
      )
        close(room, 'Room expired. Create a new room.')
      else if (room.tick()) room.send()
    }
  }, 25)
  io.engine.on('close', () => clearInterval(timer))
  io.on('connection', (socket) => {
    const forwarded = process.env.RENDER && socket.handshake.headers['x-forwarded-for']
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',').at(-1)?.trim()) || socket.handshake.address
    let room: Room | undefined,
      index = -1,
      start = 0,
      count = 0,
      lastLink = 0
    function member() {
      return room && rooms.get(room.state.code) === room && room.seats[index].socket === socket
        ? room
        : undefined
    }
    socket.use(([event], next) => {
      if (Date.now() - start >= 1000) {
        start = Date.now()
        count = 0
      }
      if (++count > 60) {
        socket.disconnect(true)
        return
      }
      if (event === 'enter' || event === 'clock' || member()) next()
      else socket.emit('problem', 'Join a room first.', false)
    })
    socket.on('clock', (cb) => {
      if (typeof cb === 'function') cb(Date.now())
    })
    socket.on('enter', (request) => {
      const reject = (msg: string) => socket.emit('problem', msg, false)
      if (!allowedAttempt('join:' + ip, 40)) return reject('Too many attempts. Retry in one minute.')
      if (member()) return reject('Already in a room.')
      if (!request || typeof request !== 'object') return reject('Invalid request.')
      const { code, name, token } = request
      if (code !== undefined && (typeof code !== 'string' || !/^([A-F0-9]{6})$/.test(code)))
        return reject('Invalid room code.')
      let target = code ? rooms.get(code) : undefined
      if (token !== undefined) {
        const seat = target?.seats.findIndex((s) => s.token === token) ?? -1
        if (!target || seat < 0)
          return socket.emit('problem', 'Session expired. Start a new room.', true)
        if (target.seats[seat].socket?.connected)
          return socket.emit('problem', 'Session already active. Retry shortly.', false)
        index = seat
        Object.assign(target.seats[index], { socket, lost: 0 })
        Object.assign(target.state.players[index], { connected: true, camera: false, ready: false })
      } else {
        if (typeof name !== 'string' || !name.trim() || name.length > 20)
          return reject('Enter a nickname (1–20 characters).')
        if (code && !target) return reject('Room not found.')
        if (!target) {
          if (!allowedAttempt('create:' + ip, 8))
            return reject('Room limit reached. Retry in one minute.')
          if (rooms.size >= 2000) return reject('Server busy. Try again later.')
          let id: string
          do {
            id = randomBytes(3).toString('hex').toUpperCase()
          } while (rooms.has(id))
          target = new Room(id)
          rooms.set(id, target)
        }
        if (target.seats.length >= 2) return reject('Room full.')
        index = target.seats.length
        target.seats.push({ socket, token: randomBytes(32).toString('hex'), lost: 0 })
        target.state.players.push({
          name: name.trim(),
          camera: false,
          connected: true,
          ready: false,
          neutral: false,
        })
      }
      room = target
      room.state.link = randomUUID()
      socket.emit('joined', { code: room.state.code, seat: index, token: room.seats[index].token })
      room.send()
    })
    function update(action: (r: Room) => boolean) {
      const r = member()
      if (r && action(r)) r.send()
    }
    socket.on('camera', (enabled) =>
      update((r) => {
        const p = r.state.players[index]
        if (typeof enabled !== 'boolean' || p.camera === enabled) return false
        p.camera = enabled
        if (!enabled) r.pause('Camera interrupted. Both players must ready up.')
        return true
      }),
    )
    socket.on('ready', (value, reply) => {
      const r = member()
      if (!r) return
      const accepted = r.ready(index, value)
      if (accepted) r.send()
      else socket.emit('state', r.state)
      if (typeof reply === 'function') reply(accepted)
    })
    socket.on('choose', (role) => update((r) => r.choose(index, role)))
    socket.on('fist', (id, v) => update((r) => r.fist(index, id, v)))
    socket.on('lock', (id, v) => update((r) => r.lock(index, id, v)))
    socket.on('ice', async (callback) => {
      const r = member()
      if (typeof callback !== 'function') return
      if (
        !r ||
        r.seats.length !== 2 ||
        !r.seats.every((s) => s.socket?.connected) ||
        !allowedAttempt('ice:' + ip, 20)
      )
        return callback([])
      const seat = r.seats[index]
      if (!seat.ice || seat.ice.expires <= Date.now()) {
        seat.ice = { expires: Date.now() + 1500000, result: relay().catch(() => []) }
      }
      const request = seat.ice
      const result = await request.result
      if (!result.length && seat.ice === request) seat.ice = undefined
      if (member() === r && r.seats.every((s) => s.socket?.connected)) callback(result)
    })
    socket.on('signal', (data) => {
      const r = member()
      if (!r || data?.link !== r.state.link) return
      const { description, candidate, link } = data
      const other = r.seats[1 - index]?.socket
      if (description?.type === (index ? 'answer' : 'offer') && typeof description.sdp === 'string')
        other?.emit('signal', { link, description: { type: description.type, sdp: description.sdp } })
      else if (typeof candidate?.candidate === 'string') other?.emit('signal', { link, candidate })
    })
    socket.on('relink', () =>
      update((r) => {
        if (Date.now() - lastLink < 2000) return false
        lastLink = Date.now()
        r.state.link = randomUUID()
        return true
      }),
    )
    socket.on('leave', () => {
      const r = member()
      if (r) close(r, 'Player left. Room closed.')
    })
    socket.on('disconnect', () => {
      const r = member()
      if (!r) return
      Object.assign(r.seats[index], { socket: undefined, lost: Date.now() })
      Object.assign(r.state.players[index], { connected: false, camera: false })
      r.pause('Connection lost. Waiting up to 90 seconds for reconnect.')
      r.send()
    })
  })
  return {
    io,
    stop: async () => {
      clearInterval(timer)
      rooms.clear()
      limits.clear()
      await io.close()
    },
  }
}
