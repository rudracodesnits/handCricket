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

## Deploy on Render

The production Node process serves dist/, /health, and Socket.IO on one port. Run from the repository root. The [Render Blueprint](render.yaml) uses one Free Node web service in Singapore with Node 22.13 or newer within 22.x. Render supplies PORT and RENDER_EXTERNAL_URL. NPM_CONFIG_INCLUDE=dev makes TypeScript and Vite available during installation.

1. Push the deployment commit to main in [rudracodesnits/handCricket](https://github.com/rudracodesnits/handCricket). Grant Render access to this repository in your GitHub account.
2. Open the [Render Dashboard](https://dashboard.render.com/), choose **New → Blueprint**, connect the repository, select main and use render.yaml at the repository root. Name the Blueprint hand-cricket. Review that the service is Free before applying. Stop if billing or a paid upgrade is required.
3. The equivalent manual Web Service uses name hand-cricket, Node runtime, Singapore, branch main, root directory blank, Free plan, one instance, build command `npm ci && npm run build`, start command `npm start`, health check /health, NODE_VERSION set to `>=22.13.0 <23` and NPM_CONFIG_INCLUDE set to `dev`. No other variables are needed for direct video. Never set a fixed Render port.
4. Once Live, open the assigned HTTPS address and check /health for `{"ok":true}`. Use [the phone checklist](REAL_DEVICE_TEST.md). Future pushes to main trigger deployment with default automatic deploys. Allow matches to finish before deploying.
5. For a custom domain, set PUBLIC_ORIGIN to the exact HTTPS origin without a trailing slash. Use only that hostname. For other hosts terminate TLS at a trusted reverse proxy, forward polling and WebSocket upgrades on /socket.io/, and set PUBLIC_ORIGIN explicitly.

See [Render Free limits](https://render.com/docs/free) and [WebSockets](https://render.com/docs/websocket). Idle free services can spin down after 15 minutes. Give the first page load about a minute. The workspace shares 750 free hours per month and other usage limits apply. No keep-alive traffic is needed. Rooms and throttles live in memory. Restarts and redeploys lose all sessions. Scaling requires shared state and coordinated room timers.

### Optional relay

The default free STUN URI is `stun:stun.cloudflare.com:3478`. Override with VITE_STUN_URL at build time if necessary. Direct video may fail across restrictive networks. Both users can still play with local tracking and server scoring.

TURN is disabled by default. Choose one provider.

**Metered Free** — Open Developers in the [Metered dashboard](https://dashboard.metered.ca/). In Render → Environment, set METERED_DOMAIN to the Metered hostname alone (such as handcricket-rudra.metered.live) and METERED_SECRET_KEY to the Developers secret key. Save and deploy. Keep the secret out of Git and Vite. The server [creates temporary credentials](https://www.metered.ca/docs/turn-rest-api/post-create-credential/) for connected seats and uses Metered's global relay endpoints. Metered takes precedence when configured. Check Usage analytics after testing across networks. If the free quota runs out, remote video may stop until renewal. Local gestures and scoring remain available.

**Cloudflare** — [Cloudflare pricing](https://developers.cloudflare.com/realtime/turn/faq/) includes a usage allowance and potential overage charges. Only configure a relay if account terms and spending limits are acceptable. No billing is enabled by this project.

1. In Cloudflare Realtime TURN, create a [TURN key and its associated API token](https://developers.cloudflare.com/realtime/turn/generate-credentials/). Do not use a global account API key.
2. In the Render service Environment settings, add TURN_KEY_ID and TURN_KEY_API_TOKEN as server secrets and redeploy. Never prefix secrets with VITE_. For local testing export the two variables to the Node process. Node does not read Vite's .env.local.
3. Each connected seat in a two-player room may request credentials via the rate-limited ice socket event. The server requests a 30-minute lifetime, caches per seat for 25 minutes, and sends only temporary relay settings to that seat. Retry video to renegotiate. For a relay field test confirm a selected relay candidate in browser WebRTC diagnostics. A connected video alone does not prove relay use.
4. Monitor provider usage. Rooms are open to anyone with the link and anyone can create a room. Rate limits do not establish friend identity. Revoke the provider key and remove both variables to disable further issuance.

### Production checks

After building, run `TEST_PRODUCTION=1 TEST_FULL_MATCH=1 npm run test:browser` with port 3001 free. To check an authorized deployment use `TEST_URL=https://YOUR-HOST TEST_FULL_MATCH=1 npm run test:browser`. These tests use simulated cameras in isolated Chromium sessions and intercept detector code only in the multiplayer test browser. The full match check deliberately removes WebRTC from one browser after a reload.

## Recovery and limits

- For permission errors, allow the camera in site settings, close other camera apps and retry. For model errors verify both asset paths and reload. On slower devices the detector reduces sampling frequency. Keep the tab visible. Backgrounding or camera loss pauses an active delivery.
- If video fails, check relay reachability and use Retry video. A separate outgoing camera clone transmits black frames during private phases. Tracking stays local. The app requests no microphone, records no video and sends no raw landmarks to the match server. Each peer can see permitted video and may learn the other's network address.
- Refresh in the same tab to reclaim a disconnected seat within 90 seconds using a session token. Explicitly leaving closes the room. Empty waiting slots expire after 15 minutes and rooms after four hours.
- The server owns timing, membership, toss, locks, scoring and outcomes. A modified browser can fabricate its own gestures. This design is for friendly matches. There is no account identity or durable history.
