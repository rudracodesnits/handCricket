# Hand Cricket

React 19, Vite 8 and TypeScript frontend with a persistent Node and Socket.IO match server. **Play vs CPU** keeps the original classes, toss, abilities, momentum and overdrive. **Gesture Practice** runs locally. **Online Camera Multiplayer** uses standard scoring and two human players.

## Run locally

Use Node 22.13+ on the 22.x line or Node 24 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:5173 and allow camera access. The dev command starts Vite and the Node server on port 3001. Separate commands are `npm run dev:client` and `npm run dev:server`. Vite proxies Socket.IO traffic to the server. No environment variables are required for local testing.

Installation copies the pinned MediaPipe Tasks Vision WASM runtime to public/vision-wasm. If lifecycle scripts are disabled, run `node scripts/assets.mjs` before starting or building. The repository includes the [MediaPipe Hand Landmarker float16 v1 model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) as public/models/hand-v1.task. Both assets are served locally. Entering either camera mode requests video only. Leaving stops capture.

## Play on two devices

1. For phones and separate computers, serve the site over trusted HTTPS. For local development use an HTTPS reverse proxy reachable by both devices, forwarding the site and WebSocket upgrades to Vite. A plain HTTP LAN address usually blocks camera access. On one computer use two independent browser profiles on localhost if the camera supports simultaneous access.
2. Try **Gesture Practice**. Face a light, show one entire hand with palm toward the lens and check the mirrored preview and optional skeleton. Use either hand. Hold for at least 200 ms.

| Signal | Extended fingers |
|---|---|
| Ready | Closed fist |
| 1 | Any one finger except the thumb |
| 2 | Any two, including combinations with the thumb |
| 3 | Any three |
| 4 | Any four |
| 5 | All five, thumb spread |
| 6 | Thumb only |

3. Open **Online Camera Multiplayer**, enter a nickname and create a private room. Share its six-character code or invitation link. The other player enters a nickname and joins. Keep invitations private. Joining allows peer video during the lobby, toss, successful reveals, innings break and results.
4. Both players press Ready. The server picks a toss winner who chooses Bat or Bowl. Both show fists, hold through 3–2–1 and show a number on SHOW. Hold until Locked. The first stable number in the 1.1 second window counts. The server allows 180 ms delivery grace. A missed capture replays without a score or disclosure. Three consecutive misses pause play until both ready up.
5. Matching numbers take a wicket, otherwise the batter scores their number. Ten wickets end the first innings. Chase one more than the first total, or defend until ten wickets. Equal final totals tie. Both choose Rematch to play again.

## Tests and builds

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm start
```

Stop any dev server before the browser suite. Node tests use geometric fixtures, match simulations and real Socket.IO connections on an ephemeral port. Chromium tests use fake video devices, load the real model in practice and inject detector results only in the multiplayer test. Production has no manual gesture path. Test with real hands, lighting and network conditions before rollout.

## Hosting and network configuration

Serve dist/ from the site root with HTTPS, including .task files and .wasm with application/wasm MIME type. Run `npm start` from the project root with production dependencies and dist-server/ available. Set PORT in the server environment if needed. Reverse proxy /socket.io/ on the same origin to this long-running Node process including polling, WebSocket upgrades and generous idle timeouts. Static-only hosting cannot run matches. Keep one instance since rooms and timers live in memory. Restarting loses all sessions. Before scaling, move room state and timers to coordinated storage and use a suitable Socket.IO adapter.

Copy .env.example to .env.local before development or building. Set VITE_STUN_URL to a STUN URI and VITE_TURN_URL to comma-separated TURN URIs from your relay provider, including a TLS option for restrictive networks. Supply VITE_TURN_USERNAME and VITE_TURN_CREDENTIAL for temporary testing. Restart Vite or rebuild after changes. All VITE_ values are browser-visible. Never embed permanent credentials. For public deployments provision renewable, short-lived TURN credentials through a trusted backend and adapt src/camera/peer.ts to fetch them before negotiation. Without TURN, peer video may fail across NATs or firewalls.

## Recovery and limits

- For permission errors, allow the camera in site settings, close other camera apps and retry. For model errors verify both asset paths and reload. On slower devices the detector reduces sampling frequency. Keep the tab visible. Backgrounding or camera loss pauses an active delivery.
- If video fails, check relay reachability and use Retry video. A separate outgoing camera clone transmits black frames during private phases. Tracking stays local. The app requests no microphone, records no video and sends no raw landmarks to the match server. Each peer can see permitted video and may learn the other's network address.
- Refresh in the same tab to reclaim a disconnected seat within 90 seconds using a session token. Explicitly leaving closes the room. Empty waiting slots expire after 15 minutes and rooms after four hours.
- The server owns timing, membership, toss, locks, scoring and outcomes. A modified browser can fabricate its own gestures. This design is for friendly matches. There is no account identity or durable history.
