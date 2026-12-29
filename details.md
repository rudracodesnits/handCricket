# Hand Cricket — Detailed Project Report

## 1. Overview

**Hand Cricket** is a browser-based finger-cricket game built with **React 19**, **TypeScript**, **Vite 8**, **Framer Motion**, **MediaPipe Tasks Vision**, and **Socket.IO**. It supports three modes launched from the main menu:

1. **Play vs CPU** — Single-player two-innings match (10 wickets per innings) using clickable number buttons (`1–6`), with batting classes, overdrive mode, special abilities, commentary, and confetti on victory.
2. **Gesture Practice** — Local webcam mode using MediaPipe's `HandLandmarker` model to recognize finger gestures (`0–6`) in real time with an optional skeleton overlay and gesture guide.
3. **Online Camera Multiplayer** — Private two-player room-based matches coordinated by a Node.js + Socket.IO server, combining real-time client-side hand gesture detection with WebRTC peer-to-peer video sharing that hides gestures during play.

---

## 2. Tech Stack & Dependencies

Defined in [package.json](file:///home/slitverty/projects/handCricket/package.json):

| Category | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| Framework | `react` / `react-dom` | `^19.2.5` | UI rendering & state management |
| Build Tool | `vite` | `^8.0.10` | Dev server (with `/socket.io` proxy to `:3001`) & client bundling |
| Language | `typescript` | `~6.0.2` | Static type checking (client, server, and tests) |
| Hand Tracking | `@mediapipe/tasks-vision` | `0.10.35` | Client-side `HandLandmarker` (local WASM + `hand-v1.task` model) |
| Realtime Backend | `socket.io` / `socket.io-client` | `4.8.3` | Private rooms, authoritative match state, clock sync, WebRTC signaling |
| Video | WebRTC (`RTCPeerConnection`) | Browser API | Direct peer-to-peer video between players (optional STUN/TURN via env) |
| Animations | `framer-motion` | `^12.38.0` | Page transitions, hand collisions, scoreboard & pulse animations |
| Effects | `react-confetti` | `^6.4.0` | Victory confetti on CPU Game Over screen |
| Utilities | `uuid` | `^14.0.0` | Unique `ballId` generation in CPU mode |
| Dev Runner | `concurrently` | `^9.2.5` | Runs Vite client and Node server together in `npm run dev` |
| Testing | `@playwright/test` + Node `--test` | `^1.56.1` | Browser E2E tests (fake camera/WebRTC) & unit/integration tests |
| Unused Dep | `canvas-confetti` | `^1.9.4` | Listed in `package.json` but not imported in `src/` |
| Linting | `eslint` + `typescript-eslint` + React plugins | `^10.2.1` | Code linting |

**NPM Scripts:**
- `npm run dev` — runs `dev:client` (`vite`) and `dev:server` (`node --watch --experimental-strip-types server/index.ts`) concurrently
- `npm run build` — runs `tsc -b && vite build && npm run build:server`
- `npm run build:server` — compiles the server via `tsconfig.server.json` into `dist-server/`
- `npm start` — starts the compiled server (`node dist-server/server/index.js`)
- `npm run postinstall` — runs `node scripts/assets.mjs` to copy MediaPipe WASM files from `node_modules/@mediapipe/tasks-vision/wasm` into `public/vision-wasm`
- `npm run test` — runs Node unit/integration tests (`node --experimental-strip-types --test tests/*.test.ts`)
- `npm run test:browser` — runs Playwright tests (`playwright test`)
- `npm run typecheck` — typechecks client, server, and tests
- `npm run lint` — runs `eslint .`
- `npm run preview` — previews the built client locally

**Environment Variables** (see [.env.example](file:///home/slitverty/projects/handCricket/.env.example)):
- `PORT` — Node/Socket.IO server port (default `3001`; proxied by Vite in dev via [vite.config.ts](file:///home/slitverty/projects/handCricket/vite.config.ts))
- `VITE_STUN_URL`, `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` — optional ICE/TURN servers exposed to the browser for WebRTC connections

---

## 3. Project Structure

```text
handCricket/
├── index.html                           # Page metadata, title, favicon, root mount
├── package.json                         # Dependencies and scripts
├── vite.config.ts                       # Vite React plugin + /socket.io WS proxy to 127.0.0.1:3001
├── .env.example                         # STUN/TURN and PORT configuration template
├── playwright.config.ts                 # Playwright browser test configuration
├── tsconfig*.json                       # TypeScript configs (app, node, server, tests)
├── eslint.config.js                     # ESLint flat config
├── IMPLEMENTATION_STATUS.md             # Development & verification status notes
├── scripts/
│   └── assets.mjs                       # Copies MediaPipe WASM runtime into public/vision-wasm
├── public/
│   ├── favicon.svg                      # App favicon
│   ├── icons.svg                        # Template asset
│   ├── models/hand-v1.task              # Local MediaPipe Hand Landmarker model
│   └── vision-wasm/                     # Local MediaPipe WASM binaries & JS glue
├── shared/
│   └── protocol.ts                      # Shared Socket.IO event types, Phase, timing, sharesVideo()
├── server/
│   ├── index.ts                         # Starts Socket.IO server on PORT (default 3001)
│   ├── rooms.ts                         # Room lifecycle, auth tokens, rate limit, signaling relay
│   └── match.ts                         # Authoritative two-player match state machine & scoring
├── tests/
│   ├── gesture.test.ts                  # Geometric classifier & stability unit tests
│   ├── match.test.ts                    # Match state machine & scoring tests
│   ├── rooms.test.ts                    # Socket.IO room, reconnect & rematch tests
│   └── game.spec.ts                     # Playwright E2E tests (fake cameras, WASM, WebRTC)
└── src/
    ├── main.tsx                         # React StrictMode entry point
    ├── index.css                        # Dark neon glassmorphic design system & animations
    ├── App.css                          # Minimal placeholder (styles live in index.css)
    ├── App.tsx                          # Mode switcher (CPU vs lazy-loaded CameraPage) & CPU phase router
    ├── types/
    │   └── game.ts                      # CPU-mode TypeScript interfaces and union types
    ├── hooks/
    │   └── useHandCricketGame.ts        # CPU-mode game engine, state, AI, and actions
    ├── camera/
    │   ├── CameraPage.tsx               # Top-level container for Gesture Practice & Online Multiplayer
    │   ├── Arena.tsx                    # Online match UI (scoreboard, toss, countdown, reveal, history)
    │   ├── Preview.tsx                  # Local webcam feed, skeleton toggle, camera selector, gesture guide
    │   ├── Hand.tsx                     # SVG hand diagrams generated from gesture bitmasks
    │   ├── tracker.ts                   # MediaPipe HandLandmarker loader, frame loop, canvas overlay
    │   ├── gesture.ts                   # 21-landmark geometric classifier & multiframe Stability filter
    │   ├── useCamera.ts                 # getUserMedia capture, watchdog, device switching, cleanup
    │   ├── useMatch.ts                  # Socket.IO client, clock sync, session restore, frame submission
    │   ├── peer.ts                      # WebRTC peer link with privacy-gated cloned video track
    │   └── camera.css                   # Responsive styling for camera & online arena views
    ├── components/
    │   ├── Screens.tsx                  # Menu (with 3 mode buttons), ClassSelect, Toss, InningsBreak, GameOver
    │   ├── GameArena.tsx                # CPU-mode active match UI
    │   └── shared/
    │       └── SharedComponents.tsx     # Starfield, HandDisplay, MomentumBar, CommentaryBubble, ScoreNumber, BallHistory
    └── assets/                          # Default Vite/React template assets (unused)
```

---

## 4. Hand Tracking & Gesture Recognition

All hand tracking runs **locally in the browser** — no landmarks or video frames are sent to the Node server.

### 4.1 Model & Frame Loop ([tracker.ts](file:///home/slitverty/projects/handCricket/src/camera/tracker.ts))
- Uses **`@mediapipe/tasks-vision` (`0.10.35`)** `FilesetResolver.forVisionTasks` loading WASM from `public/vision-wasm`.
- Instantiates **`HandLandmarker`** with the local model asset `public/models/hand-v1.task`:
  - `runningMode: 'VIDEO'`
  - `numHands: 2` (so two visible hands are explicitly rejected by the classifier)
  - `minHandDetectionConfidence: 0.65`, `minHandPresenceConfidence: 0.65`, `minTrackingConfidence: 0.6`
- Schedules inference via `video.requestVideoFrameCallback` (with a `requestAnimationFrame` fallback) using media timestamps to avoid jitter drops.
- Runs `model.detectForVideo(video, now)` synchronously and **adaptively throttles** the interval between `30 ms` and `115 ms` (`(elapsed) * 1.15`).
- Draws detected hand skeletons onto a `<canvas>` overlay using `HandLandmarker.HAND_CONNECTIONS` (stroke color `#00ffbb`, width `3`).

### 4.2 Camera Capture & Lifecycle ([useCamera.ts](file:///home/slitverty/projects/handCricket/src/camera/useCamera.ts))
- Requires a secure context (`HTTPS` or `localhost`) and `navigator.mediaDevices.getUserMedia`.
- Requests video only (`audio: false`), ideal `640×480` at `30 fps`, defaulting to `facingMode: 'user'` or a selected `deviceId`.
- Enumerates available cameras for device switching and handles `onended`, `NotAllowedError`, and generic hardware failures.
- Lazy-loads `tracker.ts` so CPU-only players never download MediaPipe code.
- Runs a `1000 ms` watchdog that marks the camera offline if no frame completes for `> 5000 ms` while the tab is visible.

### 4.3 Geometric Gesture Classifier ([gesture.ts](file:///home/slitverty/projects/handCricket/src/camera/gesture.ts))
Classifies the 21 3D landmarks returned by MediaPipe using pure vector geometry (aspect-ratio corrected):
- **Validation checks**: exactly 1 hand, 21 finite landmarks, minimum hand size (`0.105`), entire hand inside frame (`[0, 1]`), and minimum projected palm area (`0.33 * width * height`) to reject edge-on views.
- **Finger extension detection**:
  - **Thumb**: checks spread distance (`dist(4, 5) / width`), joint alignment (`(2, 3, 4) > 0.65`), and distance to pinky knuckle (`dist(4, 17)`), using hysteresis thresholds (`thumbOpen: 0.94`, `thumbClosed: 0.79`).
  - **Index/Middle/Ring/Pinky**: checks joint bend alignment (`straight: 0.72`, `folded: 0.44`) and radial reach delta `(dist(tip, wrist) - dist(pip, wrist)) / height`.
  - Any ambiguous finger (`?`) invalidates the frame (`Hand detected · Hold steady`).
- **Scoring map**: counts extended fingers (`0` = closed fist, `1–5` = any combination of extended fingers), except **thumb alone (`10000`) = `6`**.
- **Multiframe smoothing (`Stability`)**: requires at least **3 consecutive matching frames** spanning **`200 ms`** (`thresholds.stable`), resetting if the gap between frames exceeds **`155 ms`** (`thresholds.gap`).

---

## 5. Online Camera Multiplayer Architecture

### 5.1 Shared Protocol & Timing ([shared/protocol.ts](file:///home/slitverty/projects/handCricket/shared/protocol.ts))
Defines all Socket.IO events (`Incoming` / `Outgoing`), `State`, `Player`, `Ball`, `Score`, `Signal`, and shared phase timings:

| Constant | Value | Purpose |
| :--- | :--- | :--- |
| `lead` | `450 ms` | Brief "Hold fist" buffer before countdown |
| `countdown` | `3000 ms` | `3 → 2 → 1` countdown |
| `capture` | `1100 ms` | Window to show & stabilize a gesture (`1–6`) |
| `grace` | `180 ms` | Network grace period after capture ends |
| `reveal` | `1850 ms` | Displays both choices and ball outcome |
| `break` | `4000 ms` | Innings break transition |
| `prepare` | `30000 ms` | Timeout for both players to return to a neutral fist |

### 5.2 Room & Signaling Server ([server/rooms.ts](file:///home/slitverty/projects/handCricket/server/rooms.ts))
- Single Node.js Socket.IO server (`maxHttpBufferSize: 32000`, `pingTimeout: 10000`, `pingInterval: 8000`).
- **Room codes**: 6 uppercase hex characters (`randomBytes(3)`), max `2000` active rooms.
- **Auth & reconnects**: each seat receives a 32-byte hex `token` stored in the client's `sessionStorage`. Disconnected players have **90 seconds** to reconnect before the room closes; single-player rooms expire after 15 minutes; all rooms expire after 4 hours.
- **Rate limiting**: disconnects sockets sending `> 60` events per second.
- **Clock sync**: `clock` event returns `Date.now()` so clients align countdown/capture windows to the server.
- **WebRTC signaling**: relays `offer`/`answer` SDPs (enforcing seat `0` = offer, seat `1` = answer) and ICE candidates scoped to the current `link` UUID.
- **Server tick**: runs every `25 ms` to advance timed phases and expire stale rooms.

### 5.3 Authoritative Match State Machine ([server/match.ts](file:///home/slitverty/projects/handCricket/server/match.ts))
Phases: `lobby` → `toss` → `prepare` → `countdown` → `capture` → `reveal` → `break` → `prepare` → `complete` (with `paused` on disconnect/camera loss/3 consecutive missed deliveries).
- `score(a, b)` returns `0` (wicket/OUT) when `a === b`, otherwise `a` (batter's number).
- **Hidden locks**: `lock(seat, round, value)` accepts `1–6` only inside `[show, show + capture + grace)`. A single player's lock never updates the public state snapshot — both locks are revealed simultaneously.
- **Missed deliveries**: 3 consecutive `prepare` or `capture` timeouts pause the match until both players ready up again.
- **Two innings & win condition**: 10 wickets ends innings 1 (sets target `runs + 1`); in innings 2, `b.runs > a.runs` or `b.wickets === 10` completes the match (handling win, loss, and tie accurately).
- **Rematch**: readying up from `complete` resets scores and rolls a fresh random toss.

### 5.4 WebRTC Privacy Gating ([peer.ts](file:///home/slitverty/projects/handCricket/src/camera/peer.ts))
- Creates a **cloned** video track (`stream.getVideoTracks()[0].clone()`) so the local inference track is never muted or modified.
- Toggles `out.enabled = sharesVideo(phase)`:
  - **Video shared**: `lobby`, `toss`, `reveal`, `break`, `complete`
  - **Black frames sent (gestures private)**: `prepare`, `countdown`, `capture`, `paused`
- Retries failed peer connections up to 2 times via `relink` (`2200 ms` delay) and surfaces a notice if no TURN relay is configured.

### 5.5 Camera Client State & UI ([useMatch.ts](file:///home/slitverty/projects/handCricket/src/camera/useMatch.ts), [CameraPage.tsx](file:///home/slitverty/projects/handCricket/src/camera/CameraPage.tsx), [Arena.tsx](file:///home/slitverty/projects/handCricket/src/camera/Arena.tsx), [Preview.tsx](file:///home/slitverty/projects/handCricket/src/camera/Preview.tsx))
- `App.tsx` auto-opens `online` mode if `?room=` is in the URL or a `match` session exists in `sessionStorage`, and lazy-loads `CameraPage`.
- `useMatch` syncs server clock offset every `5 s` (and again on `countdown`), handles tab visibility changes (pauses camera sharing and closes WebRTC when hidden), detects neutral fist (`0`) during `prepare`, and locks the first stable non-zero gesture (`1–6`) during `capture`.
- `CameraPage` renders the invite bar (`Copy code` / `Share link`), privacy indicator, `Arena`, local `Preview` (with skeleton toggle, camera dropdown, retry button), remote video pane (or create/join room form), and the interactive `Guide` (highlighting the currently detected gesture).

---

## 6. Play vs CPU Mode (Legacy / Single-Player)

### 6.1 Routing & State ([App.tsx](file:///home/slitverty/projects/handCricket/src/App.tsx), [useHandCricketGame.ts](file:///home/slitverty/projects/handCricket/src/hooks/useHandCricketGame.ts), [game.ts](file:///home/slitverty/projects/handCricket/src/types/game.ts))
Flow: `MENU` → `CLASS_SELECT` → `TOSS` → `PLAYING` (Innings 1) → `INNINGS_BREAK` → `PLAYING` (Innings 2) → `GAME_OVER`.

- **Screens** ([Screens.tsx](file:///home/slitverty/projects/handCricket/src/components/Screens.tsx)): `MenuScreen` (with buttons for **Play vs CPU**, **Online Camera Multiplayer**, and **Gesture Practice**), `ClassSelectScreen` (`Classic`, `Slugger`, `The Wall`), `TossScreen`, `InningsBreakScreen`, and `GameOverScreen` (with `ReactConfetti` on victory).
- **Arena** ([GameArena.tsx](file:///home/slitverty/projects/handCricket/src/components/GameArena.tsx)): Scoreboard, momentum bar, special abilities (`Free Hit ×2` batting, `Doosra ×2` bowling), ball history pills, emoji hand collision animations with wicket shake/flash, `1–6` buttons, overdrive banner, innings 1 summary, class badge, and hat-trick streak tracker.
- **CPU AI (`getCpuNum`)**: Uniform random `1–6`; after 3+ consecutive dots uses `[1, 2, 3, 4, 4, 5, 6, 6, 6]`; while Overdrive is active avoids repeating `lastBall.playerNum`.
- **Overdrive & Momentum**: Scoring updates `momentum` (`+25` for 6, `+15` for 4, `+5` for other runs, `-5` for dot, `-20` for wicket). `consecutiveBoundaries >= 3` activates Overdrive (2× runs on next scoring shot).

---

## 7. Known Bugs & Implementation Gaps

### Play vs CPU Mode ([useHandCricketGame.ts](file:///home/slitverty/projects/handCricket/src/hooks/useHandCricketGame.ts))
1. **Inverted Winner Check When Player Bowls in Innings 2** (lines 231–234):
   ```ts
   winner = chaseComplete ? 'cpu' : i1 > i2 ? 'cpu' : i1 === i2 ? 'tie' : 'player';
   ```
   When the player batted first (`i1`) and defended their score (CPU all out with `i1 > i2`), it incorrectly awards the win to `'cpu'`.
2. **Toss Choice Ignored**: `handleToss(_choice)` ignores `'bat'` / `'bowl'` and sets `isBatting = Math.random() < 0.5`.
3. **The Wall "No 6s allowed" Not Enforced**: Described in `Screens.tsx`, but button `6` and `6`-run scoring are not blocked for `WALL`.
4. **`Doosra` Ability Is a No-Op**: Consumes a charge into `activePowerup`, but neither `playBall` nor `GameArena.tsx` changes CPU reveal behavior.
5. **`FREE_HIT_WICKET` Outcome Is Unreachable**: Because `playerOut` already checks `!freeHit`, `actualWicket` is `false` when Free Hit saves a batter, so matched balls award runs instead of logging an `F` pill.
6. **Pressure Ball Rarely Triggers**: Only applies on consecutive matches inside the non-wicket branch (i.e., when a dismissal is blocked by `FREE_HIT` or `WALL`).
7. **Overdrive Trigger vs. Momentum Bar**: Overdrive triggers from `consecutiveBoundaries >= 3`, not from `momentum` reaching `100`.

### General / Housekeeping
- `canvas-confetti` is in `package.json` but unused (`react-confetti` is used instead).
- `src/assets/hero.png`, `src/assets/react.svg`, and `src/assets/vite.svg` are unused template assets.
- `isWicket` and `abilitiesLeft` have `void` suppressions in `useHandCricketGame.ts`, and `TossResult` in `game.ts` is unused.
- `readme.md` (lowercase) contains only `"play and have fun"`, while `README.md` is the default Vite template README.
- Online multiplayer requires real-device field testing (lighting, mobile orientation, separate networks, and HTTPS + renewable TURN credentials) before public deployment (see [IMPLEMENTATION_STATUS.md](file:///home/slitverty/projects/handCricket/IMPLEMENTATION_STATUS.md)).

---

## 8. Styling & Visual Design

- **Global theme** ([index.css](file:///home/slitverty/projects/handCricket/src/index.css)): Deep space background (`#070b14` / `#0d1526`) with neon cyan (`#00e5ff`), green (`#00ff9d`), gold (`#ffd700`), magenta (`#ff00cc`), red (`#ff3860`), and orange (`#ff8c00`) accents, Google Fonts (`Outfit` + `Orbitron`), `.glass-card` glassmorphism, `twinkle`, `overdrivePulse`, `overdriveGlow`, and `screenShake` animations.
- **Camera & online styles** ([camera.css](file:///home/slitverty/projects/handCricket/src/camera/camera.css)): Responsive video feeds, mirrored local preview/canvas, match HUD, and reduced-motion support via Framer Motion's `<MotionConfig reducedMotion="user">`.
