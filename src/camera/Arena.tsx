import { Hand } from './Hand'
import { motion } from 'framer-motion'
import { timing, type State } from '../../shared/protocol'
import { ScoreNumber } from '../components/shared/SharedComponents'
import type { useMatch } from './useMatch'

export function Arena({ match, state: s, tracking }: { match: ReturnType<typeof useMatch>; state: State; tracking: boolean }) {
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
            {s.phase === 'lobby' && (
              <p>
                {s.players.length === 1 ? 'Waiting for a friend…' : 'Check your gesture, then ready up.'}
              </p>
            )}
            {s.phase === 'toss' && (
              <>
                <h3>{s.players[s.toss].name} won the toss</h3>
                {seat === s.toss ? (
                  <div className="controls">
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
              <button
                className="btn-neon green"
                disabled={!me.camera || !tracking}
                onClick={() => socket.emit('ready', !me.ready)}
              >
                {me.ready ? 'Unready' : finished ? 'Rematch' : 'Ready'}
              </button>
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
