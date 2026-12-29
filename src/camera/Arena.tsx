import { useState } from 'react'
import { Hand } from './Hand'
import { motion } from 'framer-motion'
import { timing, type State } from '../../shared/protocol'
import { ScoreNumber } from '../components/shared/SharedComponents'
import type { useMatch } from './useMatch'

type MatchClient = ReturnType<typeof useMatch>
type ArenaProps = { match: MatchClient; state: State; tracking: boolean; cameraStatus: string }

function ReadyPanel({ match, state, tracking, cameraStatus }: ArenaProps) {
  const { socket, seat } = match
  const me = state.players[seat]
  const other = state.players[1 - seat]
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const available = tracking && me.camera
  const rematch = state.phase === 'complete'
  function confirm() {
    if (pending || !socket.connected || document.hidden) return
    setPending(true)
    setError('')
    socket.timeout(5000).emit('ready', !me.ready, (err, accepted) => {
      setPending(false)
      if (err) setError('Server did not confirm. Check your connection and try again.')
      else if (!accepted) setError('Camera status changed. Check your preview and try again.')
    })
  }
  const name = other?.name ?? 'your friend'
  let prompt = 'Both players tap Ready to start the toss.'
  if (rematch) prompt = 'Both players tap Rematch to play again.'
  if (state.phase === 'paused') prompt = 'Both players tap Ready to resume.'
  if (other?.ready) prompt = name + ' is ready. Your turn!'
  if (me.ready) prompt = 'You’re ready. Waiting for ' + name + '…'
  if (!other) prompt = me.ready ? 'You’re ready. Waiting for a friend to join…' : 'Share the room code with a friend.'
  else if (!other.connected) prompt = 'Waiting for ' + name + ' to reconnect…'
  else if (!other.camera) prompt = 'Waiting for ' + name + ' to turn on their camera…'
  if (!tracking) prompt = cameraStatus
  else if (!me.camera) prompt = 'Waiting for camera confirmation. Keep this tab open.'
  return (
    <div>
      <b>{state.players.filter(p => p.ready).length} / 2 ready</b>
      <p>{prompt}</p>
      {error && <p role="alert">{error}</p>}
      <button className="btn-neon green" disabled={pending || !available} onClick={confirm}>
        {pending ? 'Confirming…' : !available ? 'Camera setup' : me.ready ? 'Cancel ready' : rematch ? 'Rematch' : 'Ready'}
      </button>
    </div>
  )
}

export function Arena({ match, state: s, tracking, cameraStatus }: ArenaProps) {
  const { socket, seat, connected, now, locked } = match
  const me = s.players[seat],
    score = s.scores[s.innings],
    last = score.balls.at(-1)
  const left = s.show - now
  const finished = s.phase === 'complete'
  const batter = s.players[s.batter]
  const canReady = ['lobby', 'paused', 'complete'].includes(s.phase)
  return (
    <section className="match glass-card">
      {batter && (
        <div className="scores">
          <div>
            Innings {s.innings + 1} · {batter.name} bats
          </div>
          <div data-testid="score">
            <ScoreNumber value={score.runs} color="var(--accent-cyan)" /> / {score.wickets}
          </div>
          <div>
            {score.balls.length} balls · {10 - score.wickets} wickets left
            {!!s.innings && (
              <p>
                Target {s.scores[0].runs + 1} · Need {Math.max(0, s.scores[0].runs + 1 - score.runs)}
              </p>
            )}
          </div>
        </div>
      )}
      <div aria-live="polite">
        {!connected ? (
          'Reconnecting…'
        ) : (
          <>
            {s.phase === 'toss' && (
              <>
                <h3>{s.players[s.toss].name} won the toss</h3>
                {seat === s.toss ? (
                  <div className="controls">
                    <span>Choose how to start</span>
                    {(['bat', 'bowl'] as const).map((r) => (
                      <button className="btn-neon" key={r} onClick={() => socket.emit('choose', r)}>
                        {r}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p>Waiting for their decision…</p>
                )}
              </>
            )}
            {s.phase === 'prepare' && (
              <>
                <small>{s.message}</small>
                <h3>
                  {me.neutral
                    ? 'Fist ready · Waiting for opponent'
                    : '✊ Return to fist · Hold until SHOW!'}
                </h3>
              </>
            )}
            {(s.phase === 'countdown' || s.phase === 'capture') && (
              <h2 className="count">
                {left > timing.countdown
                  ? 'Hold fist'
                  : left > 0
                    ? Math.ceil(left / 1000)
                    : locked === s.round
                      ? 'Locked ✓'
                      : -left < timing.capture
                        ? 'SHOW!'
                        : 'Checking…'}
              </h2>
            )}
            {s.phase === 'reveal' && last && (
              <div className={'result ' + (!last.runs ? 'out' : '')} key={last.id}>
                {[seat, 1 - seat].map((i, j) => (
                  <motion.b
                    key={i}
                    initial={{ x: j ? 60 : -60, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                  >
                    <Hand value={last.choices[i]} />
                    {last.choices[i]}
                  </motion.b>
                ))}
                <motion.h2 initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
                  {s.message}
                </motion.h2>
              </div>
            )}
            {s.phase === 'break' && <h3>Innings break · {s.message}</h3>}
            {s.phase === 'paused' && <p>Paused · {s.message}</p>}
            {finished && (
              <>
                <h2 className="gradient-text-gold">{s.message}</h2>
                {s.scores.map((x, i) => (
                  <p key={i}>
                    {s.players[i ? s.batter : 1 - s.batter].name} · {x.runs}/{x.wickets}
                  </p>
                ))}
              </>
            )}
            {canReady && (
              <ReadyPanel match={match} state={s} tracking={tracking} cameraStatus={cameraStatus} />
            )}
          </>
        )}
      </div>
      {last && (
        <div className="history">
          {score.balls.slice(-14).map((b) => (
            <span
              key={b.id}
              title={'You ' + b.choices[seat] + ' · Rival ' + b.choices[1 - seat]}
              className={!b.runs ? 'out' : ''}
            >
              {b.runs || 'W'}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
