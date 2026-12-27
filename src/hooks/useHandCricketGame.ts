import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
  GameState,
  GamePhase,
  PlayerClass,
  BallOutcome,
  BallResult,
  AbilityId,
  Ability,
  InningsScore,
  HandCricketHookReturn,
} from '../types/game';

// ─── Commentary ────────────────────────────────────────────────────────────────
const C = {
  DOT: ['Dot ball!', 'Played and missed.', 'Good defensive stroke.', 'Tight bowling!'],
  RUN: ['Quick single taken.', 'Good running between wickets!', 'Pushed to the off side.'],
  B4: ['FOUR! Cracking shot!', 'Raced to the boundary!', 'Four runs! Brilliant placement!'],
  B6: ['SIX! Massive hit!', 'Into the stands!', 'Maximum! What a strike!'],
  WICKET: ['WICKET! 🪓 Clean bowled!', "That's OUT! Great delivery!", 'WICKET! Bowled out!'],
  OVERDRIVE: ['OVERDRIVE ACTIVATED! Runs doubled!', 'SUPER MODE — 2x runs!'],
  PRESSURE: ['PRESSURE BALL!', 'Same number again! The tension!'],
};
const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

// ─── CPU AI ────────────────────────────────────────────────────────────────────
function getCpuNum(s: GameState): number {
  if (s.consecutiveDots >= 3) {
    const pool = [1, 2, 3, 4, 4, 5, 6, 6, 6];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (s.overdriveActive && s.lastBall) {
    let n: number;
    do { n = Math.floor(Math.random() * 6) + 1; } while (n === s.lastBall.playerNum);
    return n;
  }
  return Math.floor(Math.random() * 6) + 1;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
const EMPTY_INNINGS: InningsScore = { runs: 0, wickets: 0, balls: [] };

const buildAbilities = (isBatting: boolean): Ability[] =>
  isBatting
    ? [{ id: 'FREE_HIT', name: 'Free Hit', description: "Next dismissal doesn't count", icon: '🛡️', remaining: 2 }]
    : [{ id: 'DOOSRA', name: 'Doosra', description: 'CPU hides number until last moment', icon: '🌀', remaining: 2 }];

const init = (): GameState => ({
  phase: 'MENU',
  playerClass: 'NONE',
  isBatting: true,
  currentInnings: 1,
  innings1: { ...EMPTY_INNINGS },
  innings2: { ...EMPTY_INNINGS },
  target: null,
  momentum: 0,
  overdriveActive: false,
  consecutiveBoundaries: 0,
  consecutiveDots: 0,
  abilitiesLeft: [],
  activePowerup: null,
  lastBall: null,
  winner: null,
  pressureBallActive: false,
  lastMatchedNumber: null,
  consecutiveMatchCount: 0,
  hatTrickCount: 0,
  hatTrickWarning: false,
  maxWickets: 10,
});

// ─── Hook ──────────────────────────────────────────────────────────────────────
export function useHandCricketGame(): HandCricketHookReturn {
  const [state, setState] = useState<GameState>(init);

  const handleClassSelect = useCallback((cls: PlayerClass) => {
    setState(s => {
      // From MENU → go to CLASS_SELECT (ignore cls value)
      if (s.phase === 'MENU') return { ...s, phase: 'CLASS_SELECT' };
      // From CLASS_SELECT → save class and go to TOSS
      return { ...s, playerClass: cls, phase: 'TOSS' };
    });
  }, []);

  const handleToss = useCallback(() => {
    // Coin flip — winner bats first (simplified: player always wins toss & bats first)
    const isBatting = Math.random() < 0.5;
    setState(s => ({
      ...s,
      phase: 'PLAYING',
      isBatting,
      abilitiesLeft: buildAbilities(isBatting),
      currentInnings: 1,
      innings1: { ...EMPTY_INNINGS },
      innings2: { ...EMPTY_INNINGS },
    }));
  }, []);

  const activateAbility = useCallback((abilityId: AbilityId) => {
    setState(s => {
      const ab = s.abilitiesLeft.find(a => a.id === abilityId);
      if (!ab || ab.remaining <= 0 || s.activePowerup) return s;
      return {
        ...s,
        activePowerup: abilityId,
        abilitiesLeft: s.abilitiesLeft.map(a => a.id === abilityId ? { ...a, remaining: a.remaining - 1 } : a),
      };
    });
  }, []);

  const playBall = useCallback((playerNumber: number) => {
    setState(s => {
      if (s.phase !== 'PLAYING') return s;

      const freeHit = s.activePowerup === 'FREE_HIT';
      const cpuNum = getCpuNum(s);
      const isMatch = playerNumber === cpuNum;

      // Slugger: 4 → 6
      let effPlayerNum = playerNumber;
      if (s.playerClass === 'SLUGGER' && s.isBatting && effPlayerNum === 4) effPlayerNum = 6;

      // Pressure ball
      let cmc = s.consecutiveMatchCount;
      const pressureBall = isMatch && s.lastMatchedNumber === playerNumber && cmc >= 1;
      cmc = isMatch ? cmc + 1 : 0;

      // Wicket logic
      const sluggerOut = s.playerClass === 'SLUGGER' && s.isBatting && !isMatch && Math.abs(playerNumber - cpuNum) === 1;
      const wallSave = s.playerClass === 'WALL' && s.isBatting && isMatch && (playerNumber === 1 || playerNumber === 2);
      const isWicket = !freeHit && !wallSave && (isMatch || sluggerOut) && (s.isBatting ? isMatch || sluggerOut : isMatch);

      // Correct wicket logic:
      // Batting: out if player === cpu (OR sluggerOut)
      // Bowling: wicket if player === cpu
      const playerOut = s.isBatting && !freeHit && !wallSave && (isMatch || sluggerOut);
      const cpuOut = !s.isBatting && isMatch;
      const actualWicket = playerOut || cpuOut;
      void isWicket; // suppress

      let runs = 0;
      let outcome: BallOutcome;
      let commentary = '';
      let momentum = s.momentum;
      let cBound = s.consecutiveBoundaries;
      let cDots = s.consecutiveDots;
      let hatTrickCount = s.hatTrickCount;
      let hatTrickWarning = s.hatTrickWarning;
      let overdriveActive = s.overdriveActive;

      if (actualWicket) {
        outcome = freeHit ? 'FREE_HIT_WICKET' : 'WICKET';
        commentary = pick(C.WICKET);
        momentum = Math.max(0, momentum - 20);
        cBound = 0; cDots = 0;
        if (!s.isBatting) {
          hatTrickCount = hatTrickCount + 1;
          hatTrickWarning = hatTrickCount >= 2;
        } else {
          hatTrickCount = 0;
          hatTrickWarning = false;
        }
      } else {
        runs = s.isBatting ? effPlayerNum : cpuNum;
        if (pressureBall) { runs *= 2; commentary = pick(C.PRESSURE) + ` ${runs} runs!`; }
        if (overdriveActive) { runs *= 2; overdriveActive = false; }

        if (runs === 0) {
          outcome = 'DOT'; commentary = commentary || pick(C.DOT);
          cDots++; cBound = 0; momentum = Math.max(0, momentum - 5);
        } else if (s.isBatting ? effPlayerNum >= 6 : cpuNum >= 6) {
          outcome = 'BOUNDARY'; commentary = commentary || pick(C.B6);
          cBound++; cDots = 0; momentum = Math.min(100, momentum + 25);
        } else if (s.isBatting ? effPlayerNum === 4 : cpuNum === 4) {
          outcome = 'BOUNDARY'; commentary = commentary || pick(C.B4);
          cBound++; cDots = 0; momentum = Math.min(100, momentum + 15);
        } else {
          outcome = 'RUN'; commentary = commentary || pick(C.RUN);
          cBound = 0; cDots = 0; momentum = Math.min(100, momentum + 5);
        }

        if (cBound >= 3 && !overdriveActive) {
          overdriveActive = true; cBound = 0;
          commentary += ' ' + pick(C.OVERDRIVE);
        }
        if (!s.isBatting) { hatTrickCount = 0; hatTrickWarning = false; }
      }

      const ball: BallResult = {
        ballId: uuidv4(),
        playerNum: playerNumber,
        cpuNum,
        runs,
        outcome,
        commentary,
        overdriveMultiplier: s.overdriveActive ? 2 : undefined,
      };

      const isI1 = s.currentInnings === 1;
      const prev = isI1 ? s.innings1 : s.innings2;
      const newWickets = actualWicket && outcome !== 'FREE_HIT_WICKET' ? prev.wickets + 1 : prev.wickets;
      const newRuns = prev.runs + runs;
      const updated: InningsScore = { runs: newRuns, wickets: newWickets, balls: [...prev.balls, ball] };

      const chaseComplete = s.target !== null && newRuns >= s.target;
      const allOut = newWickets >= s.maxWickets;
      const inningsOver = allOut || chaseComplete;

      let phase: GamePhase = 'PLAYING';
      let winner: GameState['winner'] = null;
      const innings1 = isI1 ? updated : s.innings1;
      const innings2 = isI1 ? s.innings2 : updated;
      let target = s.target;
      const currentInnings = s.currentInnings;
      const isBatting = s.isBatting;
      const abilitiesLeft = s.abilitiesLeft;

      if (inningsOver) {
        if (currentInnings === 1) {
          phase = 'INNINGS_BREAK';
          target = newRuns + 1;
        } else {
          phase = 'GAME_OVER';
          const i1 = innings1.runs;
          const i2 = innings2.runs;
          // Player batted in innings 1 → higher score wins
          if (s.isBatting) {
            // Player was batting in innings 2 (chasing)
            winner = chaseComplete ? 'player' : 'cpu';
          } else {
            // Player was bowling in innings 2 → CPU chasing
            winner = chaseComplete ? 'cpu' : i1 > i2 ? 'cpu' : i1 === i2 ? 'tie' : 'player';
          }
          void abilitiesLeft;
        }
      }

      return {
        ...s,
        phase, isBatting, currentInnings, innings1, innings2, target,
        momentum, overdriveActive,
        consecutiveBoundaries: cBound,
        consecutiveDots: cDots,
        abilitiesLeft,
        activePowerup: null,
        lastBall: ball,
        winner,
        pressureBallActive: pressureBall,
        lastMatchedNumber: isMatch ? playerNumber : s.lastMatchedNumber,
        consecutiveMatchCount: cmc,
        hatTrickCount, hatTrickWarning,
      };
    });
  }, []);

  const proceedFromInningsBreak = useCallback(() => {
    setState(s => {
      const newBatting = !s.isBatting;
      return {
        ...s,
        phase: 'PLAYING',
        isBatting: newBatting,
        currentInnings: 2,
        abilitiesLeft: buildAbilities(newBatting),
        momentum: 0, overdriveActive: false,
        consecutiveBoundaries: 0, consecutiveDots: 0,
        activePowerup: null, lastBall: null,
        pressureBallActive: false, lastMatchedNumber: null,
        consecutiveMatchCount: 0, hatTrickCount: 0, hatTrickWarning: false,
      };
    });
  }, []);

  const resetGame = useCallback(() => setState(init), []);

  return { ...state, handleClassSelect, handleToss, playBall, activateAbility, proceedFromInningsBreak, resetGame };
}
