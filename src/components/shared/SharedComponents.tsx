import React from 'react';
import { motion } from 'framer-motion';

// Starfield background
const STARS = Array.from({ length: 120 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  duration: `${3 + Math.random() * 5}s`,
  delay: `${Math.random() * 6}s`,
  maxOpacity: Math.random() * 0.6 + 0.1,
}));

export const Starfield: React.FC = () => (
  <div className="starfield" aria-hidden="true">
    {STARS.map(s => (
      <div
        key={s.id}
        className="star"
        style={{
          left: s.left,
          top: s.top,
          '--duration': s.duration,
          '--delay': s.delay,
          '--max-opacity': s.maxOpacity,
        } as React.CSSProperties}
      />
    ))}
  </div>
);

// ── Hand finger emojis ────────────────────────────────────────────────────────
const HAND_EMOJIS: Record<number, string> = {
  1: '☝️',
  2: '✌️',
  3: '🤟',
  4: '🖖',
  5: '🖐️',
  6: '👊',
};

interface HandDisplayProps {
  number: number;
  label: string;
  color?: 'cyan' | 'magenta' | 'gold' | 'green';
  size?: 'sm' | 'lg';
}

export const HandDisplay: React.FC<HandDisplayProps> = ({
  number, label, color = 'cyan', size = 'lg',
}) => {
  const colorMap = {
    cyan: 'var(--accent-cyan)',
    magenta: 'var(--accent-magenta)',
    gold: 'var(--accent-gold)',
    green: 'var(--accent-green)',
  };
  const c = colorMap[color];
  const fontSize = size === 'lg' ? '3.5rem' : '2rem';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
      <div style={{ fontSize }}>{HAND_EMOJIS[number] ?? '✊'}</div>
      <div style={{
        fontFamily: 'Orbitron, monospace',
        fontWeight: 900,
        fontSize: size === 'lg' ? '2rem' : '1.2rem',
        color: c,
        textShadow: `0 0 12px ${c}`,
      }}>
        {number}
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {label}
      </div>
    </div>
  );
};

// ── Momentum bar ──────────────────────────────────────────────────────────────
interface MomentumBarProps {
  value: number; // 0-100
  overdriveActive: boolean;
}

export const MomentumBar: React.FC<MomentumBarProps> = ({ value, overdriveActive }) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
      <span style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        ⚡ {overdriveActive ? '🔥 OVERDRIVE ACTIVE!' : 'Momentum'}
      </span>
      <span style={{ color: overdriveActive ? 'var(--accent-magenta)' : 'var(--accent-cyan)', fontWeight: 700 }}>
        {Math.round(value)}%
      </span>
    </div>
    <div className="momentum-bar-track">
      <motion.div
        className={`momentum-bar-fill${overdriveActive ? ' overdrive' : ''}`}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />
    </div>
  </div>
);

// ── Commentary bubble ─────────────────────────────────────────────────────────
interface CommentaryProps {
  text: string;
}

export const CommentaryBubble: React.FC<CommentaryProps> = ({ text }) => (
  <motion.div
    key={text}
    initial={{ opacity: 0, y: 20, scale: 0.9 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -20, scale: 0.95 }}
    transition={{ duration: 0.4, type: 'spring', stiffness: 260, damping: 20 }}
    style={{
      background: 'rgba(0,229,255,0.08)',
      border: '1px solid rgba(0,229,255,0.25)',
      borderRadius: 'var(--radius-md)',
      padding: '0.6rem 1rem',
      fontSize: '0.9rem',
      color: 'var(--accent-cyan)',
      textAlign: 'center',
      fontStyle: 'italic',
      minHeight: '2.8rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    💬 {text}
  </motion.div>
);

// ── Animated score number ─────────────────────────────────────────────────────
interface ScoreNumberProps {
  value: number;
  color?: string;
  size?: string;
}

export const ScoreNumber: React.FC<ScoreNumberProps> = ({
  value, color = 'var(--text-primary)', size = '2.5rem',
}) => (
  <motion.span
    key={value}
    initial={{ y: -20, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    style={{ color, fontSize: size, fontFamily: 'Orbitron, monospace', fontWeight: 900, lineHeight: 1 }}
  >
    {value}
  </motion.span>
);

// ── Ball history pills ────────────────────────────────────────────────────────
import type { BallResult } from '../../types/game';

const ballPillClass = (b: BallResult) => {
  if (b.outcome === 'WICKET') return 'ball-pill wicket';
  if (b.outcome === 'FREE_HIT_WICKET') return 'ball-pill free_hit_wicket';
  if (b.outcome === 'BOUNDARY') return 'ball-pill boundary';
  if (b.outcome === 'DOT') return 'ball-pill dot';
  return 'ball-pill run';
};

const ballPillLabel = (b: BallResult) => {
  if (b.outcome === 'WICKET') return 'W';
  if (b.outcome === 'FREE_HIT_WICKET') return 'F';
  if (b.outcome === 'DOT') return '·';
  return String(b.runs);
};

interface BallHistoryProps {
  balls: BallResult[];
}

export const BallHistory: React.FC<BallHistoryProps> = ({ balls }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
    {balls.map(b => (
      <motion.span
        key={b.ballId}
        className={ballPillClass(b)}
        title={`You: ${b.playerNum} | CPU: ${b.cpuNum} | ${b.commentary}`}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      >
        {ballPillLabel(b)}
      </motion.span>
    ))}
  </div>
);
