import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { timing, type State, type Session } from '../../shared/protocol'
import { Stability } from './gesture'
import { videoLink, type Client } from './peer'

export function useMatch(online: boolean) {
  const [socket] = useState<Client>(() => io({ autoConnect: false, forceNew: true }))
  const [connected, connect] = useState(false)
  const [error, warn] = useState('')
  const [state, render] = useState<State>()
  const [seat, sit] = useState(0)
  const [locked, lock] = useState('')
  const [video, setVideo] = useState<{ status: string; stream?: MediaStream }>({ status: 'Video off' })
  const [now, setNow] = useState(0)
  const current = useRef<State | undefined>(undefined)
  const camera = useRef<MediaStream | undefined>(undefined)
  const peer = useRef<ReturnType<typeof videoLink> | undefined>(undefined)
  const offset = useRef(0)
  const stability = useRef(new Stability())
  const fist = useRef(false)
  useEffect(() => {
    if (!online) return
    let session: Session | undefined = JSON.parse(sessionStorage.getItem('match') || 'null') ?? undefined
    let best = Infinity,
      retry = 0
    const rtc = videoLink(socket, (status, stream) => setVideo({ status, stream }))
    peer.current = rtc
    function sync() {
      if (!socket.connected) return
      const start = performance.now()
      socket.timeout(3000).emit('clock', (err: Error | null, time: number) => {
        const end = performance.now()
        if (!err && end - start <= best + 5) {
          offset.current = time - (start + end) / 2
          best = end - start
        }
      })
    }
    function restore() {
      if (session && socket.connected) socket.emit('enter', { code: session.code, token: session.token })
    }
    function visibility() {
      rtc.close()
      if (session && socket.connected) socket.emit('camera', !!camera.current && !document.hidden)
    }
    socket
      .on('connect', () => {
        connect(true)
        warn('')
        best = Infinity
        sync()
        restore()
      })
      .on('disconnect', (reason) => {
        connect(false)
        rtc.close()
        if (reason === 'io server disconnect') warn('Disconnected. Reload to reconnect.')
      })
      .on('connect_error', () => warn('Server unavailable. Retrying…'))
      .on('problem', (message, closed) => {
        warn(message)
        if (closed) {
          sessionStorage.removeItem('match')
          session = undefined
          rtc.close()
          render(undefined)
          current.current = undefined
        } else if (message.startsWith('Session already')) retry = window.setTimeout(restore, 1500)
      })
      .on('joined', (s) => {
        session = s
        sessionStorage.setItem('match', JSON.stringify(s))
        sit(s.seat)
        warn('')
        sync()
        socket.emit('camera', !!camera.current && !document.hidden)
      })
      .on('state', (s) => {
        if (!session) return
        if (current.current?.round !== s.round) fist.current = false
        current.current = s
        rtc.update(s, document.hidden ? undefined : camera.current, session.seat)
        render(s)
        if (s.phase === 'countdown') {
          best = Infinity
          sync()
        }
      })
    socket.connect()
    document.addEventListener('visibilitychange', visibility)
    const clock = setInterval(sync, 5000)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      clearInterval(clock)
      clearTimeout(retry)
      rtc.destroy()
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [socket, online])
  useEffect(() => {
    if (state?.phase !== 'countdown' && state?.phase !== 'capture') return
    const timer = setInterval(() => setNow(performance.now() + offset.current), 35)
    return () => clearInterval(timer)
  }, [state?.phase])
  function frame(value: number | null, time: number) {
    const s = current.current
    if (!socket.connected || !s || document.hidden) return
    if (s.phase === 'prepare') {
      const { stable } = stability.current.sample(s.round + 'fist', value, time)
      if ((stable === 0) !== fist.current) {
        fist.current = stable === 0
        socket.emit('fist', s.round, fist.current)
      }
    } else if (s.phase === 'countdown' || s.phase === 'capture') {
      const elapsed = time + offset.current - s.show
      if (elapsed < 0 || elapsed >= timing.capture || !value) {
        stability.current.sample(s.round, null, time)
        return
      }
      if (stability.current.sample(s.round, value, time).first) {
        socket.emit('lock', s.round, value)
        lock(s.round)
      }
    }
  }
  function leave() {
    sessionStorage.removeItem('match')
    if (socket.connected && current.current) socket.emit('leave')
  }
  return { socket, seat, state, connected, error, video, now, frame, locked, leave, camera, peer }
}
