import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { HandCricketHookReturn, AbilityId } from '../types/game';
import {
  MomentumBar, CommentaryBubble, ScoreNumber, BallHistory, HandDisplay,
} from './shared/SharedComponents';

const HAND_EMOJIS: Record<number, string> = {
  1: '☝️', 2: '✌️', 3: '🤟', 4: '🖖', 5: '🖐️', 6: '👊',
};

interface GameArenaProps {
  game: HandCricketHookReturn;
}

export const GameArena: React.FC<GameArenaProps> = ({ game }) => {
  const [selectedNum, setSelectedNum] = useState<number | null>(null);
  const [showCollision, setShowCollision] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [wicketFlash, setWicketFlash] = useState(false);
  const arenaRef = useRef<HTMLDivElement>(null);

  // Trigger effects on new ball
  useEffect(() => {
    if (!game.lastBall) return;
    const wicket = game.lastBall.outcome === 'WICKET';
    const start = requestAnimationFrame(() => {
      setWicketFlash(wicket);
      setShaking(wicket);
      setShowCollision(true);
    });
    const flash = setTimeout(() => { setWicketFlash(false); setShaking(false); }, 600);
    const end = setTimeout(() => { setShowCollision(false); setSelectedNum(null); }, 1200);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(flash);
      clearTimeout(end);
    };
  }, [game.lastBall]);

  const handleNumber = (n: number) => {
    if (showCollision) return;
    setSelectedNum(n);
    setTimeout(() => game.playBall(n), 150);
  };

  const currentInningsData = game.currentInnings === 1 ? game.innings1 : game.innings2;

  return (
    <div
      ref={arenaRef}
      className={`${game.overdriveActive ? 'overdrive-bg' : ''} ${shaking ? 'screen-shake' : ''}`}
      style={{ minHeight: '100vh', position: 'relative', background: 'var(--bg-primary)', paddingBottom: '2rem' }}
    >
      {/* Wicket red flash */}
      <AnimatePresence>
        {wicketFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{ position: 'fixed', inset: 0, background: 'var(--accent-red)', pointerEvents: 'none', zIndex: 999 }}
          />
        )}
      </AnimatePresence>

      {/* Overdrive lightning BG */}
      {game.overdriveActive && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ opacity: [0, 0.7, 0], x: ['-10%', '110%'] }}
              transition={{ repeat: Infinity, duration: 0.8 + i * 0.3, delay: i * 0.15 }}
              style={{
                position: 'absolute',
                top: `${10 + i * 14}%`,
                left: 0,
                width: '120px',
                height: '2px',
                background: `linear-gradient(90deg, transparent, ${i % 2 === 0 ? 'var(--accent-cyan)' : 'var(--accent-magenta)'}, transparent)`,
                filter: 'blur(1px)',
              }}
            />
          ))}
        </div>
      )}

      <div className="game-layout" style={{ position: 'relative', zIndex: 1 }}>
        {/* ── LEFT PANEL: Score + Ball History ─────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Scoreboard */}
          <div className="scoreboard">
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
              Innings {game.currentInnings} · {game.isBatting ? '🏏 You Bat' : '🎯 You Bowl'}
            </div>

            {/* Main score */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '0.5rem' }}>
              <ScoreNumber value={currentInningsData.runs} color="var(--accent-cyan)" size="3rem" />
              <span style={{ color: 'var(--text-muted)', fontSize: '1.5rem', fontFamily: 'Orbitron,monospace' }}>/</span>
              <ScoreNumber value={currentInningsData.wickets} color="var(--accent-red)" size="2rem" />
            </div>

            {/* Target */}
            {game.target && (
              <div style={{ marginTop: '0.5rem', padding: '0.4rem 0.7rem', background: 'rgba(0,255,157,0.07)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(0,255,157,0.2)' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Target: </span>
                <span style={{ fontFamily: 'Orbitron,monospace', fontWeight: 700, color: 'var(--accent-green)', fontSize: '1rem' }}>
                  {game.target}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {' '}· Need {Math.max(0, game.target - currentInningsData.runs)} more
                </span>
              </div>
            )}

            {/* Wickets left */}
            <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Wickets left: <span style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>{game.maxWickets - currentInningsData.wickets}</span>
            </div>
          </div>

          {/* Momentum */}
          <div className="glass-card" style={{ padding: '1rem' }}>
            <MomentumBar value={game.momentum} overdriveActive={game.overdriveActive} />
          </div>

          {/* Abilities */}
          {game.abilitiesLeft.length > 0 && (
            <div className="glass-card" style={{ padding: '1rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
                Special Abilities
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {game.abilitiesLeft.map(ab => (
                  <motion.button
                    key={ab.id}
                    className="btn-neon"
                    onClick={() => game.activateAbility(ab.id as AbilityId)}
                    disabled={ab.remaining <= 0 || !!game.activePowerup || showCollision}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    style={{ fontSize: '0.85rem', padding: '0.5rem 0.8rem', textAlign: 'left', position: 'relative' }}
                    id={`btn-ability-${ab.id}`}
                  >
                    {ab.icon} {ab.name}
                    <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.7rem', opacity: 0.7 }}>
                      ×{ab.remaining}
                    </span>
                  </motion.button>
                ))}
              </div>
              {game.activePowerup && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--accent-cyan)', textAlign: 'center' }}
                >
                  🔥 {game.activePowerup === 'FREE_HIT' ? 'Free Hit' : 'Doosra'} active!
                </motion.p>
              )}
            </div>
          )}

          {/* Ball History */}
          <div className="glass-card" style={{ padding: '1rem' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
              Ball History ({currentInningsData.balls.length})
            </p>
            <BallHistory balls={currentInningsData.balls} />
          </div>
        </div>

        {/* ── CENTER: Hand Collision + Input ───────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Hand collision area */}
          <div className="glass-card" style={{ padding: '2rem', minHeight: '220px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem' }}>
            <AnimatePresence mode="wait">
              {showCollision && game.lastBall ? (
                <motion.div
                  key="collision"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '2rem', width: '100%', justifyContent: 'center' }}
                >
                  {/* Player hand */}
                  <motion.div
                    initial={{ x: -120, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <HandDisplay number={game.lastBall.playerNum} label="You" color="cyan" />
                  </motion.div>

                  {/* VS + result */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 400 }}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}
                  >
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>VS</span>
                    <motion.div
                      animate={game.lastBall.outcome === 'WICKET' ? { scale: [1, 1.6, 1], rotate: [0, 10, -10, 0] } : { scale: [0.8, 1.4, 1] }}
                      transition={{ duration: 0.4 }}
                      style={{
                        fontFamily: 'Orbitron,monospace',
                        fontWeight: 900,
                        fontSize: '2rem',
                        color: game.lastBall.outcome === 'WICKET' ? 'var(--accent-red)'
                          : game.lastBall.outcome === 'BOUNDARY' ? 'var(--accent-gold)'
                          : 'var(--accent-cyan)',
                        textShadow: game.lastBall.outcome === 'WICKET' ? 'var(--glow-red)'
                          : game.lastBall.outcome === 'BOUNDARY' ? 'var(--glow-gold)'
                          : 'var(--glow-cyan)',
                      }}
                    >
                      {game.lastBall.outcome === 'WICKET' ? '🪓' : `+${game.lastBall.runs}`}
                    </motion.div>
                  </motion.div>

                  {/* CPU hand */}
                  <motion.div
                    initial={{ x: 120, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <HandDisplay number={game.lastBall.cpuNum} label="CPU" color="magenta" />
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{ textAlign: 'center' }}
                >
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                    {game.isBatting ? '🏏' : '🎯'}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {game.isBatting ? 'Pick a number to bat!' : 'Pick a number to bowl!'}
                  </p>
                  {game.hatTrickWarning && (
                    <motion.p
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ repeat: Infinity, duration: 0.6 }}
                      style={{ marginTop: '0.5rem', color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.85rem' }}
                    >
                      ⚠️ HAT-TRICK BALL! Danger!
                    </motion.p>
                  )}
                  {game.pressureBallActive && (
                    <motion.p
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ repeat: Infinity, duration: 0.5 }}
                      style={{ marginTop: '0.5rem', color: 'var(--accent-magenta)', fontWeight: 700, fontSize: '0.85rem' }}
                    >
                      💥 PRESSURE BALL — runs doubled!
                    </motion.p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Commentary */}
          <AnimatePresence mode="wait">
            {game.lastBall && (
              <CommentaryBubble key={game.lastBall.ballId} text={game.lastBall.commentary} />
            )}
          </AnimatePresence>

          {/* Number buttons */}
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem', textAlign: 'center' }}>
              {game.isBatting ? '🏏 Choose your shot' : '🎯 Choose your delivery'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
              {[1, 2, 3, 4, 5, 6].map(n => (
                <motion.button
                  key={n}
                  className={`hand-btn ${selectedNum === n ? 'selected' : ''}`}
                  onClick={() => handleNumber(n)}
                  disabled={showCollision}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.88 }}
                  id={`btn-num-${n}`}
                >
                  <span style={{ fontSize: '1.4rem' }}>{HAND_EMOJIS[n]}</span>
                  <span style={{ fontSize: '0.8rem', fontFamily: 'Orbitron,monospace' }}>{n}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Overdrive badge */}
          <AnimatePresence>
            {game.overdriveActive && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                style={{
                  textAlign: 'center',
                  padding: '0.75rem',
                  background: 'linear-gradient(135deg, rgba(0,229,255,0.15), rgba(255,0,204,0.15))',
                  border: '1px solid var(--accent-magenta)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--accent-magenta)',
                  fontWeight: 700,
                  fontSize: '1rem',
                  letterSpacing: '0.05em',
                }}
              >
                ⚡ OVERDRIVE MODE — Next scoring shot is 2× !
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT PANEL: innings summary (desktop only) ───────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Innings 1 summary if in innings 2 */}
          {game.currentInnings === 2 && (
            <div className="glass-card" style={{ padding: '1rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
                1st Innings
              </p>
              <div style={{ fontFamily: 'Orbitron,monospace', fontWeight: 700, fontSize: '1.6rem', color: 'var(--accent-gold)' }}>
                {game.innings1.runs}/{game.innings1.wickets}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                {game.isBatting ? 'CPU scored' : 'You scored'}
              </div>
            </div>
          )}

          {/* Class info */}
          <div className="glass-card" style={{ padding: '1rem' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.4rem' }}>Your Class</p>
            <p style={{ fontWeight: 700, color: 'var(--accent-cyan)', fontSize: '0.95rem' }}>
              {game.playerClass === 'NONE' ? '🏏 Classic' : game.playerClass === 'SLUGGER' ? '💥 Slugger' : '🧱 The Wall'}
            </p>
          </div>

          {/* Hat-trick tracker */}
          <div className="glass-card" style={{ padding: '1rem' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
              Wicket Streak
            </p>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  style={{
                    width: '28px', height: '28px', borderRadius: '50%',
                    background: i < game.hatTrickCount ? 'var(--accent-red)' : 'rgba(255,255,255,0.06)',
                    border: `2px solid ${i < game.hatTrickCount ? 'var(--accent-red)' : 'rgba(255,255,255,0.1)'}`,
                    boxShadow: i < game.hatTrickCount ? 'var(--glow-red)' : 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem',
                  }}
                >
                  {i < game.hatTrickCount ? '🪓' : ''}
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
              {game.hatTrickCount === 0 ? 'No wickets in a row' : `${game.hatTrickCount} in a row!`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
