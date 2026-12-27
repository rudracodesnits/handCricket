import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { PlayerClass, TossChoice } from '../types/game';
import { Starfield } from './shared/SharedComponents';

// ════════════════════════════════════════════════════════════════
//  Menu Screen
// ════════════════════════════════════════════════════════════════
interface MenuScreenProps {
  onMode: (mode: "online"|"practice")=>void;
  onStart: () => void;
}

export const MenuScreen: React.FC<MenuScreenProps> = ({ onStart,onMode }) => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '1rem' }}>
    <Starfield />
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      style={{ position: 'relative', zIndex: 1, maxWidth: '480px', width: '100%', textAlign: 'center' }}
    >
      {/* Logo */}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
        style={{ fontSize: '5rem', marginBottom: '1rem' }}
      >
        🏏
      </motion.div>

      <h1 className="font-orbitron" style={{ fontSize: 'clamp(2rem, 6vw, 3.5rem)', fontWeight: 900, lineHeight: 1.1, marginBottom: '0.5rem' }}>
        <span className="gradient-text-cyan">HAND</span>
        <br />
        <span className="gradient-text-gold">CRICKET</span>
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '2.5rem', letterSpacing: '0.05em' }}>
        ⚡ The most epic finger-cricket experience ever built
      </p>

      {/* Feature pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', marginBottom: '2.5rem' }}>
        {['🔥 Overdrive Mode', '🛡️ Special Abilities', '🏆 Dynamic AI', '💥 Epic Animations'].map(f => (
          <span key={f} style={{
            background: 'rgba(0,229,255,0.08)',
            border: '1px solid rgba(0,229,255,0.2)',
            borderRadius: '99px',
            padding: '0.3rem 0.8rem',
            fontSize: '0.78rem',
            color: 'var(--accent-cyan)',
          }}>{f}</span>
        ))}
      </div>

      <motion.button
        className="btn-neon gold"
        onClick={onStart}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{ fontSize: '1.2rem', padding: '0.9rem 3rem', width: '100%' }}
        id="btn-start-game"
      >
        ▶ Play vs CPU
      </motion.button>
      <div style={{display:'grid', gap:12, marginTop:12}}>
        <button className="btn-neon" onClick={()=>onMode('online')}>Online Camera Multiplayer</button>
        <button className="btn-neon green" onClick={()=>onMode('practice')}>Gesture Practice</button>
      </div>

      <p style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Pick 1-6 · Match = OUT · Most runs wins
      </p>
    </motion.div>
  </div>
);

// ════════════════════════════════════════════════════════════════
//  Class Select Screen
// ════════════════════════════════════════════════════════════════
interface ClassSelectScreenProps {
  onSelect: (cls: PlayerClass) => void;
}

const CLASSES: { id: PlayerClass; icon: string; name: string; desc: string; pros: string[]; cons: string[] }[] = [
  {
    id: 'NONE',
    icon: '🏏',
    name: 'Classic',
    desc: 'Standard rules, no modifiers.',
    pros: ['Balanced gameplay', 'No restrictions'],
    cons: ['No bonus abilities'],
  },
  {
    id: 'SLUGGER',
    icon: '💥',
    name: 'Slugger',
    desc: 'All 4s become 6s, but ±1 miss = OUT.',
    pros: ['4 → 6 runs', 'Explosive scoring'],
    cons: ['±1 diff = OUT', 'Higher risk'],
  },
  {
    id: 'WALL',
    icon: '🧱',
    name: 'The Wall',
    desc: 'Cannot be out on 1 or 2. Cannot hit 6s.',
    pros: ['Immune to 1 & 2 dismissals', 'Resilient'],
    cons: ['No 6s allowed', 'Lower ceiling'],
  },
];

export const ClassSelectScreen: React.FC<ClassSelectScreenProps> = ({ onSelect }) => {
  const [selected, setSelected] = useState<PlayerClass | null>(null);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '1.5rem' }}>
      <Starfield />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        style={{ position: 'relative', zIndex: 1, maxWidth: '680px', width: '100%' }}
      >
        <h2 className="font-orbitron text-center" style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          <span className="gradient-text-cyan">Choose Your Style</span>
        </h2>
        <p className="text-center" style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          Pick your batting class — each plays differently
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {CLASSES.map(cls => (
            <motion.div
              key={cls.id}
              className="glass-card"
              onClick={() => setSelected(cls.id)}
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.97 }}
              style={{
                padding: '1.5rem 1rem',
                cursor: 'pointer',
                border: selected === cls.id ? '2px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.1)',
                boxShadow: selected === cls.id ? 'var(--glow-gold)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ fontSize: '2.5rem', textAlign: 'center', marginBottom: '0.5rem' }}>{cls.icon}</div>
              <h3 className="font-orbitron" style={{ textAlign: 'center', fontSize: '1rem', marginBottom: '0.4rem', color: selected === cls.id ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                {cls.name}
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '0.8rem' }}>{cls.desc}</p>
              <div style={{ fontSize: '0.72rem' }}>
                {cls.pros.map(p => <div key={p} style={{ color: 'var(--accent-green)', marginBottom: '0.15rem' }}>✓ {p}</div>)}
                {cls.cons.map(c => <div key={c} style={{ color: 'var(--accent-red)', marginBottom: '0.15rem' }}>✗ {c}</div>)}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.button
          className="btn-neon gold"
          onClick={() => selected && onSelect(selected)}
          disabled={!selected}
          whileHover={{ scale: selected ? 1.03 : 1 }}
          whileTap={{ scale: selected ? 0.97 : 1 }}
          style={{ width: '100%', fontSize: '1.1rem', padding: '0.85rem' }}
          id="btn-confirm-class"
        >
          {selected ? `⚡ Play as ${CLASSES.find(c => c.id === selected)?.name}` : 'Select a Class'}
        </motion.button>
      </motion.div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════
//  Toss Screen
// ════════════════════════════════════════════════════════════════
interface TossScreenProps {
  onToss: (choice: TossChoice) => void;
}

export const TossScreen: React.FC<TossScreenProps> = ({ onToss }) => {
  const [chosen, setChosen] = useState<TossChoice | null>(null);
  const [flipping, setFlipping] = useState(false);

  const handleToss = (choice: TossChoice) => {
    if (flipping) return;
    setChosen(choice);
    setFlipping(true);
    setTimeout(() => onToss(choice), 1800);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '1.5rem' }}>
      <Starfield />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ position: 'relative', zIndex: 1, maxWidth: '420px', width: '100%', textAlign: 'center' }}
      >
        <h2 className="font-orbitron" style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          <span className="gradient-text-cyan">Toss Time</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem' }}>
          Call it — bat first or bowl first?
        </p>

        {/* Coin */}
        <div style={{ perspective: '600px', marginBottom: '2.5rem' }}>
          <motion.div
            animate={flipping ? {
              rotateY: [0, 720, 1440],
              scale: [1, 1.2, 1],
            } : {}}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
            style={{
              width: '100px',
              height: '100px',
              margin: '0 auto',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-gold), var(--accent-orange))',
              boxShadow: 'var(--glow-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.8rem',
              transformStyle: 'preserve-3d',
            }}
          >
            🪙
          </motion.div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          {(['bat', 'bowl'] as TossChoice[]).map(choice => (
            <motion.button
              key={choice}
              className={`btn-neon ${choice === 'bat' ? 'green' : 'red'}`}
              onClick={() => handleToss(choice)}
              disabled={flipping}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              style={{ fontSize: '1.1rem', padding: '0.8rem 2rem' }}
              id={`btn-toss-${choice}`}
            >
              {choice === 'bat' ? '🏏 BAT' : '🎯 BOWL'}
            </motion.button>
          ))}
        </div>

        <AnimatePresence>
          {chosen && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ marginTop: '1.5rem', color: 'var(--accent-cyan)', fontSize: '0.9rem' }}
            >
              You chose to {chosen} first… flipping coin ⚡
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════
//  Innings Break Screen
// ════════════════════════════════════════════════════════════════
interface InningsBreakProps {
  innings1Runs: number;
  innings1Wickets: number;
  target: number;
  playerBattedFirst: boolean;
  onContinue: () => void;
}

export const InningsBreakScreen: React.FC<InningsBreakProps> = ({
  innings1Runs, innings1Wickets, target, playerBattedFirst, onContinue,
}) => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '1.5rem' }}>
    <Starfield />
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}
      className="glass-card"
      style={{ position: 'relative', zIndex: 1, maxWidth: '480px', width: '100%', padding: '2.5rem', textAlign: 'center' }}
    >
      <motion.div
        animate={{ rotate: [0, 10, -10, 0] }}
        transition={{ duration: 0.5, delay: 0.3 }}
        style={{ fontSize: '3.5rem', marginBottom: '1rem' }}
      >
        🔄
      </motion.div>
      <h2 className="font-orbitron" style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '1rem' }}>
        <span className="gradient-text-gold">Innings Break</span>
      </h2>

      <div style={{ background: 'rgba(255,215,0,0.05)', borderRadius: 'var(--radius-md)', padding: '1.5rem', marginBottom: '1.5rem', border: '1px solid rgba(255,215,0,0.2)' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
          {playerBattedFirst ? 'Your score' : "CPU's score"}
        </p>
        <div style={{ fontSize: '3rem', fontFamily: 'Orbitron, monospace', fontWeight: 900, color: 'var(--accent-gold)' }}>
          {innings1Runs}/{innings1Wickets}
        </div>
      </div>

      <div style={{ background: 'rgba(0,255,157,0.05)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '2rem', border: '1px solid rgba(0,255,157,0.2)' }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Target</p>
        <p style={{ fontSize: '2rem', fontFamily: 'Orbitron, monospace', fontWeight: 900, color: 'var(--accent-green)' }}>
          {target} runs
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          {playerBattedFirst ? 'CPU needs' : 'You need'} {target} to win
        </p>
      </div>

      <motion.button
        className="btn-neon green"
        onClick={onContinue}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        style={{ width: '100%', fontSize: '1.1rem', padding: '0.85rem' }}
        id="btn-start-innings2"
      >
        ▶ Start 2nd Innings
      </motion.button>
    </motion.div>
  </div>
);

// ════════════════════════════════════════════════════════════════
//  Game Over Screen
// ════════════════════════════════════════════════════════════════
import ReactConfetti from 'react-confetti';

interface GameOverProps {
  winner: 'player' | 'cpu' | 'tie' | null;
  innings1Runs: number;
  innings1Wickets: number;
  innings2Runs: number;
  innings2Wickets: number;
  playerBattedFirst: boolean;
  onRestart: () => void;
}

export const GameOverScreen: React.FC<GameOverProps> = ({
  winner, innings1Runs, innings1Wickets, innings2Runs, innings2Wickets,
  playerBattedFirst, onRestart,
}) => {
  const [windowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  const playerRuns = playerBattedFirst ? innings1Runs : innings2Runs;
  const playerWickets = playerBattedFirst ? innings1Wickets : innings2Wickets;
  const cpuRuns = playerBattedFirst ? innings2Runs : innings1Runs;
  const cpuWickets = playerBattedFirst ? innings2Wickets : innings1Wickets;

  const config = {
    player: { emoji: '🏆', title: 'VICTORY!', color: 'var(--accent-gold)', sub: 'Outstanding cricket! You crushed the CPU!' },
    cpu: { emoji: '💀', title: 'DEFEATED!', color: 'var(--accent-red)', sub: 'The CPU was too good today. Try again!' },
    tie: { emoji: '🤝', title: 'TIE GAME!', color: 'var(--accent-cyan)', sub: 'An incredible contest — perfectly matched!' },
  }[winner ?? 'tie'];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '1.5rem' }}>
      <Starfield />
      {winner === 'player' && <ReactConfetti width={windowSize.width} height={windowSize.height} numberOfPieces={300} recycle={false} />}

      <motion.div
        initial={{ opacity: 0, scale: 0.7, rotate: -5 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 15 }}
        className="glass-card"
        style={{ position: 'relative', zIndex: 1, maxWidth: '500px', width: '100%', padding: '2.5rem', textAlign: 'center' }}
      >
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          style={{ fontSize: '4rem', marginBottom: '0.5rem' }}
        >
          {config.emoji}
        </motion.div>

        <h2 className="font-orbitron" style={{ fontSize: '2.2rem', fontWeight: 900, color: config.color, textShadow: `0 0 20px ${config.color}`, marginBottom: '0.5rem' }}>
          {config.title}
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>{config.sub}</p>

        {/* Scorecard */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { label: 'You', runs: playerRuns, wickets: playerWickets, color: 'var(--accent-cyan)' },
            { label: 'CPU', runs: cpuRuns, wickets: cpuWickets, color: 'var(--accent-magenta)' },
          ].map(t => (
            <div key={t.label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 'var(--radius-md)', padding: '1rem', border: `1px solid ${t.color}44` }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>{t.label}</p>
              <p style={{ fontFamily: 'Orbitron, monospace', fontWeight: 900, fontSize: '1.8rem', color: t.color }}>
                {t.runs}/{t.wickets}
              </p>
            </div>
          ))}
        </div>

        <motion.button
          className="btn-neon gold"
          onClick={onRestart}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ width: '100%', fontSize: '1.1rem', padding: '0.85rem' }}
          id="btn-play-again"
        >
          🔄 PLAY AGAIN
        </motion.button>
      </motion.div>
    </div>
  );
};
