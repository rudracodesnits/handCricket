# Deployment checkpoint

- Base main at 0a03fec. Deployment commit 004330c. Existing details.md edits excluded.
- render.yaml defines a single Free Singapore Node 22 service. server/http.ts, index.ts, rooms.ts, ice.ts, shared/protocol.ts and camera client now support same-origin hosting, health, origin checks, throttles, graceful shutdown, STUN and optional private TURN issuance. README.md, REAL_DEVICE_TEST.md, .env.example and Playwright config describe setup.
- Clean install, type checks, lint, both builds and 42 Node tests passed. Production Chromium passed 4 of 4 tests including invitation, hidden frames, scoring, reload, forced video failure, two innings and rematch with simulated gestures. Practice measured 18 inference frames per second in a two-second no-hand sample. Local TLS proxy verified HTTPS, asset MIME types, real WASM with fake video, WSS upgrade and session expiry on restart.
- No public service or URL yet. No TURN account configured. No actual device or cross-network test. GitHub remote rudracodesnits/handCricket is public. Push dry run failed due to missing authentication. Render and GitHub connectors not connected.
- Next confirm repository visibility with owner, authenticate GitHub, push main without force, connect Render and apply render.yaml. Check assigned HTTPS URL and /health, run TEST_URL with TEST_FULL_MATCH=1 per README, then check real phones.
