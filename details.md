# Hand Cricket — Detailed Project Report

## 1. Overview

**Hand Cricket** is a browser-based single-player finger-cricket game built with **React 19**, **TypeScript**, **Vite 8**, and **Framer Motion**. The player faces a CPU opponent across a standard two-innings match (10 wickets per innings) by picking numbers from **1 to 6** each ball. If the player and CPU pick the same number, it is a **wicket** (OUT); otherwise, the batting side scores the number they played.

The app features a dark neon glassmorphic UI, animated screen transitions, ball-by-ball collision animations, a momentum/overdrive mechanic, selectable batting classes, special abilities, commentary, ball history pills, and confetti on victory.

---

## 2. Tech Stack & Dependencies

Defined in [package.json](file:///home/slitverty/projects/handCricket/package.json):

| Category | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| Framework | `react` / `react-dom` | `^19.2.5` | UI rendering & state management |
| Build Tool | `vite` | `^8.0.10` | Dev server & production bundling |
| Language | `typescript` | `~6.0.2` | Static type checking |
| Animations | `framer-motion` | `^12.38.0` | Page transitions, hand collisions, scoreboard & pulse animations |
| Effects | `react-confetti` | `^6.4.0` | Victory confetti on Game Over screen |
| Utilities | `uuid` | `^14.0.0` | Unique `ballId` generation for each delivery |
| Unused Dep | `canvas-confetti` | `^1.9.4` | Listed in `package.json` but not imported in `src/` |
| Linting | `eslint` + `typescript-eslint` + React plugins | `^10.2.1` | Code linting |

**NPM Scripts:**
- `npm run dev` — starts the Vite dev server
- `npm run build` — runs `tsc -b && vite build`
- `npm run lint` — runs `eslint .`
- `npm run preview` — previews the built app locally

---

## 3. Project Structure

```text
handCricket/
├── index.html                           # Page metadata, title, favicon, root mount
├── package.json                         # Dependencies and scripts
├── vite.config.ts                       # Vite React plugin config
├── tsconfig*.json                       # TypeScript configurations
├── eslint.config.js                     # ESLint flat config
├── public/
│   ├── favicon.svg                      # App favicon
│   └── icons.svg                        # Public icon sprite (template asset)
└── src/
    ├── main.tsx                         # React StrictMode entry point
    ├── index.css                        # Full dark neon glassmorphic design system & animations
    ├── App.css                          # Minimal placeholder (styles live in index.css)
    ├── App.tsx                          # Phase-based screen router wrapped in AnimatePresence
    ├── types/
    │   └── game.ts                      # All TypeScript interfaces and union types
    ├── hooks/
    │   └── useHandCricketGame.ts        # Core game engine, state, AI, and actions
    ├── components/
    │   ├── Screens.tsx                  # Menu, ClassSelect, Toss, InningsBreak, GameOver screens
    │   ├── GameArena.tsx                # Active match UI (scoreboard, hands, abilities, history)
    │   └── shared/
    │       └── SharedComponents.tsx     # Starfield, HandDisplay, MomentumBar, CommentaryBubble, ScoreNumber, BallHistory
    └── assets/                          # Default Vite/React template assets (unused)
```

---

## 4. Application Architecture & State Flow

All game state and logic are centralized in the custom hook [useHandCricketGame.ts](file:///home/slitverty/projects/handCricket/src/hooks/useHandCricketGame.ts), typed by [game.ts](file:///home/slitverty/projects/handCricket/src/types/game.ts). [App.tsx](file:///home/slitverty/projects/handCricket/src/App.tsx) reads `game.phase` and renders the corresponding screen inside Framer Motion's `<AnimatePresence mode="wait">`:

```text
MENU
  └─ onStart (calls handleClassSelect('NONE'))
CLASS_SELECT
  └─ onSelect (saves playerClass)
TOSS
  └─ onToss (1.8s coin flip animation, assigns batting/bowling)
PLAYING (Innings 1)
  └─ allOut (10 wickets)
INNINGS_BREAK
  └─ onContinue (proceedFromInningsBreak flips isBatting, sets currentInnings = 2, resets streaks)
PLAYING (Innings 2)
  └─ allOut (10 wickets) OR chaseComplete (runs >= target)
GAME_OVER
  └─ onRestart (resetGame returns to initial MENU state)
```

### Core Data Model (`src/types/game.ts`)
- **`GamePhase`**: `'MENU' | 'CLASS_SELECT' | 'TOSS' | 'PLAYING' | 'INNINGS_BREAK' | 'GAME_OVER'`
- **`PlayerClass`**: `'SLUGGER' | 'WALL' | 'NONE'`
- **`BallOutcome`**: `'RUN' | 'WICKET' | 'BOUNDARY' | 'DOT' | 'FREE_HIT_WICKET'`
- **`AbilityId`**: `'FREE_HIT' | 'DOOSRA'`
- **`InningsScore`**: Tracks `runs`, `wickets`, and the ordered `balls: BallResult[]` array.
- **`GameState`**: Holds match progress (`phase`, `isBatting`, `currentInnings`, `innings1`, `innings2`, `target`, `maxWickets: 10`), momentum/overdrive (`momentum`, `overdriveActive`, `consecutiveBoundaries`, `consecutiveDots`), abilities (`abilitiesLeft`, `activePowerup`), special tracking (`pressureBallActive`, `lastMatchedNumber`, `consecutiveMatchCount`, `hatTrickCount`, `hatTrickWarning`), `lastBall`, and `winner`.

---

## 5. Screens & UI Components

### 5.1 Screens ([Screens.tsx](file:///home/slitverty/projects/handCricket/src/components/Screens.tsx))
1. **`MenuScreen`**
   - Displays the animated floating cricket bat logo, "HAND CRICKET" gradient title, feature pills (*Overdrive Mode*, *Special Abilities*, *Dynamic AI*, *Epic Animations*), and a **START MATCH** button (`#btn-start-game`).
2. **`ClassSelectScreen`**
   - Lets the player choose between three batting styles before confirming:
     - **Classic (`NONE`)**: Standard rules, no modifiers.
     - **Slugger (`SLUGGER`)**: All `4`s become `6`s, but a `±1` difference from the CPU when batting results in OUT.
     - **The Wall (`WALL`)**: Immune to dismissal when picking `1` or `2` while batting. Listed as "No 6s allowed" (see Section 7 for implementation note).
3. **`TossScreen`**
   - Shows a 3D-spinning coin and **BAT** / **BOWL** buttons. Choosing either triggers a `1.6s` flip animation and calls `onToss` after `1.8s`.
4. **`InningsBreakScreen`**
   - Summarizes the 1st innings score (`runs/wickets`), calculates and displays the target (`innings1.runs + 1`), and provides a **Start 2nd Innings** button.
5. **`GameOverScreen`**
   - Displays **VICTORY!**, **DEFEATED!**, or **TIE GAME!** with a side-by-side scorecard for You vs. CPU, a **PLAY AGAIN** button, and a 300-piece `ReactConfetti` burst on player victory.

### 5.2 Active Game Arena ([GameArena.tsx](file:///home/slitverty/projects/handCricket/src/components/GameArena.tsx))
A responsive 3-column grid (1 column on mobile, 2 on `≥768px`, 3 on `≥1024px`):
- **Left Panel**:
  - **Scoreboard**: Current innings number, role (`You Bat` / `You Bowl`), animated `runs / wickets`, wickets remaining, and chase target banner (in 2nd innings).
  - **Momentum Bar**: Visual meter (`0–100%`) with overdrive glow when active.
  - **Special Abilities**: Shows remaining charges (`×2` per innings) and queues the active power-up for the next ball.
  - **Ball History**: Color-coded circular pills (`W`, `F`, `·`, or runs) with tooltips showing `You: X | CPU: Y | commentary`.
- **Center Panel**:
  - **Hand Collision Stage**: Animates the player's hand (`☝️ ✌️ 🤟 🖖 🖐️ 👊`) and CPU's hand sliding in from opposite sides with a `VS` indicator and outcome (`🪓` for wicket, `+runs` otherwise). Triggers a red screen flash and shake animation on wickets (`600ms`), and locks input during the `1200ms` reveal.
  - **Commentary Bubble**: Animated italic feedback for the latest delivery.
  - **Number Buttons (`1–6`)**: Circular neon buttons (`#btn-num-1` to `#btn-num-6`). Clicking selects a number and invokes `game.playBall(n)` after a `150ms` delay.
  - **Overdrive Badge**: Appears when Overdrive Mode is active.
- **Right Panel**:
  - **1st Innings Summary** (visible during 2nd innings).
  - **Your Class** indicator.
  - **Wicket Streak** (3-circle hat-trick tracker).

### 5.3 Shared Components ([SharedComponents.tsx](file:///home/slitverty/projects/handCricket/src/components/shared/SharedComponents.tsx))
- **`Starfield`**: Renders 120 randomly positioned twinkling stars behind every screen.
- **`HandDisplay`**: Displays a finger emoji, Orbitron numeral, and role label.
- **`MomentumBar`**: Animated gradient progress bar with pulsing overdrive state.
- **`CommentaryBubble`**: Spring-animated commentary container.
- **`ScoreNumber`**: Spring-animated numeric counter keyed by value.
- **`BallHistory`**: Scroll-wrapped list of ball outcome pills with hover tooltips.

---

## 6. Gameplay Mechanics ([useHandCricketGame.ts](file:///home/slitverty/projects/handCricket/src/hooks/useHandCricketGame.ts))

### 6.1 CPU AI (`getCpuNum`)
- **Default**: Uniform random integer from `1` to `6`.
- **After 3+ consecutive dot balls**: Samples from a weighted aggressive pool `[1, 2, 3, 4, 4, 5, 6, 6, 6]`.
- **While Overdrive is active** (if `lastBall` exists): Rerolls until the CPU number differs from the player's previous ball's number (`lastBall.playerNum`).

### 6.2 Scoring & Wickets (`playBall`)
- Matching numbers (`playerNumber === cpuNum`) trigger a wicket check.
- **Slugger (batting)**: Playing `4` is converted to `6` (`effPlayerNum = 6`), and a `±1` difference from the CPU (`Math.abs(playerNumber - cpuNum) === 1`) is also treated as OUT.
- **The Wall (batting)**: Protected from dismissal when matching on `1` or `2`.
- **Runs**: When not out, the batting side adds `effPlayerNum` (if player bats) or `cpuNum` (if CPU bats).

### 6.3 Momentum, Boundaries & Overdrive
- **6 (or more)**: `+25` momentum, increments `consecutiveBoundaries`.
- **4**: `+15` momentum, increments `consecutiveBoundaries`.
- **1–3 or 5**: `+5` momentum, resets `consecutiveBoundaries`.
- **Dot ball (`0` runs)**: `-5` momentum, increments `consecutiveDots`.
- **Wicket**: `-20` momentum, resets boundary and dot streaks.
- **Overdrive Mode**: Activates when `consecutiveBoundaries >= 3` and doubles the runs on the next scoring shot, then turns off.

### 6.4 Special Abilities (`buildAbilities`)
Each innings grants 2 charges of a single role-specific ability:
- **When Batting — Free Hit (`FREE_HIT`, `×2`)**: Described as *"Next dismissal doesn't count"*.
- **When Bowling — Doosra (`DOOSRA`, `×2`)**: Described as *"CPU hides number until last moment"*.

### 6.5 Hat-Trick Tracking
- While bowling, consecutive wickets increment `hatTrickCount`. At `2` consecutive wickets, `hatTrickWarning` becomes `true`, displaying a pulsing warning in the arena. Any non-wicket resets both values to `0` / `false`.

---

## 7. Known Bugs & Implementation Gaps

While reviewing the source code, several discrepancies between UI labels/intended rules and the actual code in [useHandCricketGame.ts](file:///home/slitverty/projects/handCricket/src/hooks/useHandCricketGame.ts) were found:

1. **Inverted Winner Check When Player Bowls in Innings 2** (`useHandCricketGame.ts`, lines 231–234):
   ```ts
   // Player was bowling in innings 2 → CPU chasing
   winner = chaseComplete ? 'cpu' : i1 > i2 ? 'cpu' : i1 === i2 ? 'tie' : 'player';
   ```
   When the player bats first (`i1`) and defends the total (CPU is all out with `i1 > i2`), the condition assigns `winner = 'cpu'` instead of `'player'`.

2. **Toss Choice Ignored** (`useHandCricketGame.ts`, lines 84–96):
   `handleToss(_choice)` ignores the user's selected `'bat'` or `'bowl'` choice and assigns `isBatting = Math.random() < 0.5`.

3. **The Wall "No 6s allowed" Not Enforced**:
   [Screens.tsx](file:///home/slitverty/projects/handCricket/src/components/Screens.tsx) states *"Cannot hit 6s."* and *"No 6s allowed"*, but neither `GameArena.tsx` nor `useHandCricketGame.ts` restricts button `6` or caps `6` runs for `WALL`.

4. **`Doosra` Ability Is a No-Op**:
   `DOOSRA` can be activated and consumes a charge (`activePowerup = 'DOOSRA'`), but neither `playBall` nor `GameArena.tsx` checks for it to change CPU number visibility or behavior.

5. **`FREE_HIT_WICKET` Outcome Is Unreachable**:
   Because `playerOut` already checks `!freeHit`, `actualWicket` is `false` when a Free Hit saves the batter. As a result, `outcome = freeHit ? 'FREE_HIT_WICKET' : 'WICKET'` inside `if (actualWicket)` never executes, and the player instead scores runs on the matched ball rather than recording an `F` pill in `BallHistory`.

6. **Pressure Ball Logic Rarely Triggers**:
   `pressureBall` is only `true` when `isMatch` is `true` on the same number consecutively. On a normal match, `actualWicket` is `true`, so the `if (pressureBall) { runs *= 2; }` inside the non-wicket `else` branch only fires if the dismissal is negated (by `FREE_HIT` or `WALL`).

7. **Overdrive Trigger vs. Momentum Bar**:
   The `momentum` bar (0–100) is purely visual and never triggers Overdrive; Overdrive actually triggers solely from `consecutiveBoundaries >= 3`.

8. **Unused Code & Assets**:
   - `canvas-confetti` is in `package.json` but unused (`react-confetti` is used instead).
   - `src/assets/hero.png`, `src/assets/react.svg`, and `src/assets/vite.svg` are unused template files.
   - `isWicket` (`void isWicket`) and `abilitiesLeft` (`void abilitiesLeft`) are unused placeholders inside `playBall`.
   - `readme.md` (lowercase) contains only `"play and have fun"`, while `README.md` is the default Vite template README.
   - `TossResult` type in `game.ts` is unused.

---

## 8. Styling & Visual Design ([index.css](file:///home/slitverty/projects/handCricket/src/index.css))

- **Theme**: Deep space dark background (`#070b14` / `#0d1526`) with neon cyan (`#00e5ff`), green (`#00ff9d`), gold (`#ffd700`), magenta (`#ff00cc`), red (`#ff3860`), and orange (`#ff8c00`) accents.
- **Typography**: Google Fonts `Outfit` (body) and `Orbitron` (scores, headings, buttons).
- **Glassmorphism**: `.glass-card` uses `backdrop-filter: blur(16px)` with translucent borders.
- **Custom Animations**: `twinkle` (starfield), `overdrivePulse` (momentum bar), `overdriveGlow` (arena border inset glow), and `screenShake` (wicket impact).
