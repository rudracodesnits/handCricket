import test from 'node:test'
import assert from 'node:assert/strict'

import { setTimeout as wait } from 'node:timers/promises'
import { io, type Socket } from 'socket.io-client'
import { createServer } from '../server/rooms.ts'
import { timing, type State, type Session, type Incoming, type Outgoing } from '../shared/protocol.ts'
type Client = Socket<Outgoing, Incoming>
test('real sockets, membership, hidden locks, replay and reconnect', { timeout: 16000 }, async (t) => {
  Object.assign(timing, { lead: 30, countdown: 60, capture: 300, grace: 50, reveal: 100, break: 80 })
  const server = createServer(0)
  t.after(() => server.stop())
  const address = server.io.httpServer.address()
  if (!address || typeof address === 'string') throw Error('No port')
  const port = address.port
  function problem(socket: Client) {
    return new Promise<string>((resolve) => socket.once('problem', resolve))
  }
  function player() {
    const socket: Client = io('http://127.0.0.1:' + port, { forceNew: true })
    t.after(() => {
      socket.disconnect()
    })
    let state: State
    socket.on('state', (s) => (state = s))
    async function until(check: (s: State) => boolean) {
      for (let i = 0; i < 300; i++) {
        if (state && check(state)) return state
        await wait(10)
      }
      throw Error('State timeout in ' + state?.phase)
    }
    async function enter(request: Parameters<Incoming['enter']>[0]): Promise<Session> {
      socket.emit('enter', request)
      return new Promise((resolve) => socket.once('joined', resolve))
    }
    return { socket, enter, until, get: () => state }
  }
  let a = player()
  const b = player(),
    c = player()
  const session = await a.enter({ name: 'A' }),
    code = session.code
  await b.enter({ name: 'B', code })
  c.socket.emit('lock', 'bad', 3)
  assert.match(await problem(c.socket), /Join/)
  c.socket.emit('enter', { name: 'C', code })
  assert.match(await problem(c.socket), /full/)
  c.socket.emit('enter', { token: 'wrong', code })
  assert.match(await problem(c.socket), /expired/)
  assert.equal(await a.socket.emitWithAck('ready', true), false)
  for (const p of [a, b]) p.socket.emit('camera', true)
  assert.equal(await a.socket.emitWithAck('ready', true), true)
  await b.until(s => s.players[0].ready && s.players[1].camera)
  b.socket.emit('camera', false)
  const interrupted = await a.until(s => !s.players[1].camera && s.players[0].ready)
  assert.ok(interrupted.players[0].ready)
  b.socket.emit('camera', true)
  assert.equal(await b.socket.emitWithAck('ready', true), true)
  const { toss } = await a.until((s) => s.phase === 'toss')
  ;[a, b][toss].socket.emit('choose', toss ? 'bowl' : 'bat')
  async function begin() {
    const { round } = await a.until((s) => s.phase === 'prepare')
    for (const p of [a, b]) p.socket.emit('fist', round, true)
    await Promise.all([a, b].map((p) => p.until((s) => s.phase === 'capture')))
    assert.deepEqual(a.get(), b.get())
    return round
  }
  const old = await begin()
  a.socket.emit('lock', old, 4)
  b.socket.emit('relink')
  await wait(70)
  assert.equal(b.get().scores[0].balls.length, 0)
  const round = await begin()
  assert.notEqual(round, old)
  a.socket.emit('lock', old, 6)
  a.socket.emit('lock', round, 2)
  a.socket.emit('lock', round, 4)
  b.socket.emit('lock', round, 2)
  await Promise.all([a, b].map((p) => p.until((s) => s.phase === 'reveal')))
  assert.deepEqual(a.get(), b.get())
  assert.equal(a.get().scores[0].wickets, 1)
  const third = await begin()
  a.socket.emit('lock', third, 5)
  a.socket.disconnect()
  await b.until((s) => s.phase === 'paused')
  await c.enter({ code, token: session.token })
  const restored = await c.until((s) => s.phase === 'paused')
  assert.equal(restored.scores[0].balls.length, 1)
  assert.deepEqual(restored, await b.until((s) => s.link === restored.link))
  // Finish the match from the restored seat, including a ten-wicket innings.
  a = c
  a.socket.emit('camera', true)
  for (const p of [a, b]) assert.ok(await p.socket.emitWithAck('ready', true))
  for (let i = 0; i < 10; i++) {
    const id = await begin()
    a.socket.emit('lock', id, 3)
    b.socket.emit('lock', id, i === 9 ? 6 : 3)
    await Promise.all([a, b].map((p) => p.until((s) => s.phase === 'reveal')))
    assert.deepEqual(a.get(), b.get())
  }
  await Promise.all([a, b].map((p) => p.until((s) => s.phase === 'complete')))
  assert.equal(b.get().message, 'B wins!')
  assert.equal(b.get().scores[1].runs, 6)
  for (const p of [a, b]) assert.ok(await p.socket.emitWithAck('ready', true))
  await Promise.all([a, b].map((p) => p.until((s) => s.phase === 'toss')))
  assert.deepEqual(a.get(), b.get())
  assert.equal(a.get().scores[0].balls.length, 0)
  c.socket.emit('leave')
  assert.match(await problem(b.socket), /left/)
})

test('same-origin transport, fallback, health and missing assets', async (t) => {
  const server = createServer(0)
  t.after(() => server.stop())
  const address = server.io.httpServer.address()
  if (!address || typeof address === 'string') throw Error('Missing port')
  const base = 'http://127.0.0.1:' + address.port
  assert.deepEqual(await (await fetch(base + '/health')).json(), { ok: true })
  for (const path of [
    '/models/missing.task',
    '/vision-wasm/missing.wasm',
    '/api/unknown',
    '/assets/missing.js',
  ]) {
    assert.equal((await fetch(base + path)).status, 404)
  }
  const denied = await fetch(base + '/socket.io/?EIO=4&transport=polling', {
    headers: { Origin: 'https://example.org' },
  })
  assert.equal(denied.status, 403)
  for (const transport of ['polling', 'websocket']) {
    const client: Client = io(base, {
      transports: [transport],
      extraHeaders: { Origin: base },
      reconnection: false,
    })
    t.after(() => {
      client.disconnect()
    })
    await new Promise<void>((resolve, reject) =>
      client.once('connect', resolve).once('connect_error', reject),
    )
    assert.equal(client.io.engine.transport.name, transport)
    const denied = new Promise<string>((resolve) => client.once('problem', resolve))
    client.emit('ice', () => assert.fail('Unexpected relay access'))
    assert.match(await denied, /Join/)
    client.disconnect()
  }
})
