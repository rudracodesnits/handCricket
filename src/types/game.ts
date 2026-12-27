// ============================================================
// Hand Cricket – Complete Type Definitions
// ============================================================

export type GamePhase = 'MENU' | 'CLASS_SELECT' | 'TOSS' | 'PLAYING' | 'INNINGS_BREAK' | 'GAME_OVER';

export type PlayerClass = 'SLUGGER' | 'WALL' | 'NONE';

export type TossChoice = 'bat' | 'bowl';
export type TossResult = 'heads' | 'tails';

export type BallOutcome = 'RUN' | 'WICKET' | 'BOUNDARY' | 'DOT' | 'FREE_HIT_WICKET';

export type AbilityId = 'FREE_HIT' | 'DOOSRA';

export interface BallResult {
  ballId: string;
  playerNum: number;
  cpuNum: number;
  runs: number;
  outcome: BallOutcome;
  overdriveMultiplier?: number;
  commentary: string;
}

export interface Ability {
  id: AbilityId;
  name: string;
  description: string;
  icon: string;
  remaining: number;
}

export interface InningsScore {
  runs: number;
  wickets: number;
  balls: BallResult[];
}

export interface GameState {
  phase: GamePhase;
  playerClass: PlayerClass;
  isBatting: boolean; // player is batting in current innings
  currentInnings: 1 | 2;
  innings1: InningsScore;
  innings2: InningsScore;
  target: number | null;
  momentum: number; // 0-100 for overdrive meter
  overdriveActive: boolean;
  consecutiveBoundaries: number;
  consecutiveDots: number;
  abilitiesLeft: Ability[];
  activePowerup: AbilityId | null; // power-up queued for next ball
  lastBall: BallResult | null;
  winner: 'player' | 'cpu' | 'tie' | null;
  pressureBallActive: boolean;
  lastMatchedNumber: number | null; // for pressure ball tracking
  consecutiveMatchCount: number;
  hatTrickCount: number; // consecutive wickets by active bowler
  hatTrickWarning: boolean;
  maxWickets: number;
}

export interface GameActions {
  handleClassSelect: (cls: PlayerClass) => void;
  handleToss: (choice: TossChoice) => void;
  playBall: (playerNumber: number) => void;
  activateAbility: (abilityId: AbilityId) => void;
  proceedFromInningsBreak: () => void;
  resetGame: () => void;
}

export type HandCricketHookReturn = GameState & GameActions;
