import { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHandCricketGame } from './hooks/useHandCricketGame';
import { GameArena } from './components/GameArena';
import {
  MenuScreen,
  ClassSelectScreen,
  TossScreen,
  InningsBreakScreen,
  GameOverScreen,
} from './components/Screens';
import './index.css';

const CameraPage = lazy(() => import('./camera/CameraPage'));

const pageVariants = {
  initial: { opacity: 0, scale: 0.97 },
  animate: { opacity: 1, scale: 1 },
  exit:    { opacity: 0, scale: 1.02 },
};

function App() {
  const game = useHandCricketGame();

  const [mode, setMode] = useState<'online' | 'practice' | null>(() =>
    new URLSearchParams(location.search).has('room') || sessionStorage.getItem('match') ? 'online' : null
  );
  if (mode) {
    return (
      <Suspense fallback={<p>Loading camera setup…</p>}>
        <CameraPage online={mode === 'online'} back={() => {
          history.replaceState(null, '', location.pathname);
          setMode(null);
        }} />
      </Suspense>
    );
  }

  return (
    <>
      {/* SEO meta — handled in index.html */}
      <AnimatePresence mode="wait">
        {game.phase === 'MENU' && (
          <motion.div key="menu" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <MenuScreen onMode={setMode} onStart={() => game.handleClassSelect('NONE')} />
          </motion.div>
        )}

        {game.phase === 'CLASS_SELECT' && (
          <motion.div key="class" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <ClassSelectScreen onSelect={game.handleClassSelect} />
          </motion.div>
        )}

        {game.phase === 'TOSS' && (
          <motion.div key="toss" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <TossScreen onToss={game.handleToss} />
          </motion.div>
        )}

        {game.phase === 'PLAYING' && (
          <motion.div key="arena" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <GameArena game={game} />
          </motion.div>
        )}

        {game.phase === 'INNINGS_BREAK' && (
          <motion.div key="break" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <InningsBreakScreen
              innings1Runs={game.innings1.runs}
              innings1Wickets={game.innings1.wickets}
              target={game.target ?? 0}
              playerBattedFirst={game.isBatting}
              onContinue={game.proceedFromInningsBreak}
            />
          </motion.div>
        )}

        {game.phase === 'GAME_OVER' && (
          <motion.div key="gameover" variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
            <GameOverScreen
              winner={game.winner}
              innings1Runs={game.innings1.runs}
              innings1Wickets={game.innings1.wickets}
              innings2Runs={game.innings2.runs}
              innings2Wickets={game.innings2.wickets}
              playerBattedFirst={game.currentInnings === 2 ? !game.isBatting : game.isBatting}
              onRestart={game.resetGame}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default App;
