import { useEffect, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Starfield } from '../components/shared/SharedComponents'
import { sharesVideo, type Player } from '../../shared/protocol'
import { Guide, Preview } from './Preview'
import { Arena } from './Arena'
import { useCamera } from './useCamera'
import { useMatch } from './useMatch'
import { hasTurn } from './peer'
import './camera.css'

function Label({ player, role }: { player?: Player; role: string }) {
  return (
    <header>
      <b>
        {player?.name ?? 'Opponent'} · {role}
      </b>
      <small>
        {player
          ? [
              player.connected ? 'Online' : 'Offline',
              player.camera ? 'Camera on' : 'Camera off',
              player.ready ? 'Ready' : 'Setting up',
            ].join(' · ')
          : 'Waiting to join'}
      </small>
    </header>
  )
}
function Invite({ code }: { code: string }) {
  const [notice, set] = useState('')
  const url = location.origin + location.pathname + '?room=' + code
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      set('Copied!')
    } catch {
      set(text)
    }
  }
  return (
    <div className="controls">
      Room <b className="font-orbitron">{code}</b>
      <button className="minor" onClick={() => copy(code)}>
        Copy code
      </button>
      <button
        className="minor"
        onClick={() => (navigator.share ? navigator.share({ url }).catch(() => set(url)) : copy(url))}
      >
        Share link
      </button>
      <small>{notice}</small>
    </div>
  )
}
export default function CameraPage({ online, back }: { online: boolean; back: () => void }) {
  const match = useMatch(online)
  const { state: s, seat, video, socket, connected, camera: sourceRef, peer } = match
  const camera = useCamera(match.frame)
  const remote = useRef<HTMLVideoElement>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState(new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '')
  useEffect(() => {
    sourceRef.current = camera.stream
    if (!camera.stream) peer.current?.close()
    if (socket.connected && s?.code) socket.emit('camera', !!camera.stream && !document.hidden)
  }, [camera.stream, s?.code, sourceRef, peer, socket])
  useEffect(() => {
    if (remote.current) remote.current.srcObject = video.stream ?? null
  }, [video.stream, s?.code])
  const sharing =
    s &&
    sharesVideo(s.phase) &&
    connected &&
    s.players.length === 2 &&
    s.players.every((p) => p.camera && p.connected)
  const role = (i: number) =>
    s && s.batter >= 0 ? (s.batter === i ? 'Batting' : 'Bowling') : i === seat ? 'You' : 'Rival'
  return (
    <MotionConfig reducedMotion="user">
      <Starfield />
      <main className="camera">
        <div className="top">
          <h2 className="font-orbitron gradient-text-cyan">
            {online ? 'Online Camera Multiplayer' : 'Gesture Practice'}
          </h2>
          <button
            className="minor"
            onClick={() => {
              match.leave()
              back()
            }}
          >
            {s ? 'Leave room' : 'Main menu'}
          </button>
        </div>
        {online && (
          <small>
            {connected ? '● Server connected' : '○ Connecting'} {match.error}
          </small>
        )}
        {s && s.phase === 'lobby' && <Invite code={s.code} />}
        <p className="privacy">
          {sharing ? '● Sharing video with your opponent' : '◉ Private preview'} · No microphone or
          recording.
          {online &&
            !s &&
            ' Joining shares video in the lobby, toss, scored reveals, break and results. Gestures stay private during play.'}
        </p>
        {s && <Arena match={match} state={s} />}
        <div className={online ? 'panels' : 'practice'}>
          <section className="glass-card">
            {s && <Label player={s.players[seat]} role={role(seat)} />}
            <Preview camera={camera} />
          </section>
          {online &&
            (s ? (
              <section className="glass-card">
                <Label player={s.players[1 - seat]} role={role(1 - seat)} />
                <div className="feed">
                  <video muted autoPlay playsInline ref={remote} />
                  {(!sharing || !video.stream) && (
                    <aside>{!sharesVideo(s.phase) ? '🔒 Private delivery' : video.status}</aside>
                  )}
                </div>
                <p>{video.status}</p>
                {video.status === 'Video unavailable' && (
                  <>
                    <p>Check network access and TURN settings.</p>
                    <button className="minor" onClick={() => socket.emit('relink')}>
                      Retry video
                    </button>
                  </>
                )}
                {!hasTurn && <small>Direct connections only · No TURN relay configured</small>}
              </section>
            ) : (
              <section className="glass-card join">
                <h3>Private match</h3>
                <label>
                  Nickname
                  <input
                    maxLength={20}
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <button
                  className="btn-neon gold"
                  disabled={!connected || !name.trim()}
                  onClick={() => socket.emit('enter', { name })}
                >
                  Create private room
                </button>
                <label>
                  Room code
                  <input
                    maxLength={6}
                    value={code}
                    placeholder="6 characters"
                    onChange={(e) => setCode(e.target.value.toUpperCase().trim())}
                  />
                </label>
                <button
                  className="btn-neon"
                  disabled={!connected || !name.trim() || !code}
                  onClick={() => socket.emit('enter', { name, code })}
                >
                  Join room
                </button>
              </section>
            ))}
        </div>
        <Guide value={camera.reading.value} />
      </main>
    </MotionConfig>
  )
}
