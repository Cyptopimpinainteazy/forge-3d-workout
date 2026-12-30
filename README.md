# FORGE 4.0 — Project Superhuman X3

A local-first, responsive human performance application, redesigned directly from the supplied FORGE 3.2 archive.

## Launch
1. Extract the complete archive into a folder.
2. From the folder run `python3 -m http.server 8080`.
3. Open `http://localhost:8080/index.html` in a modern browser. No build step is required. On a phone, use an HTTPS-hosted copy for camera access and installability.

Opening index.html directly can show the shell, but browser security and storage behavior differ for file URLs. Localhost or HTTPS is recommended for consistent storage, encrypted export and PWA installation.

## Navigation
- **Command Center:** calculated readiness, real XP and streak, next workout, daily mission progress, coach insights, interactive model.
- **Training:** generate/import plans via planner, gym and custom exercise controls, live set and rep logging, rest controls, exercise swapping, movement demonstrations and camera rep tracking.
- **Recovery:** the shared rotatable anatomy model, muscle readiness and recovery check-in; nutrition and hydration journal.
- **Evolution:** estimated 1RM charts, personal records, volume distribution, bodyweight, measurement and photo journal.
- **Arena:** existing challenge missions, achievements, skill tree, level and XP.
- Utility routes: Training planner, equipment and gyms, history/CSV, plain/encrypted backups.

The schematic 3D body runs entirely locally on Canvas 2D, rendering actual rotated three-dimensional mesh geometry with depth and lighting. It's deliberately stylized and is not a medical anatomy atlas. The six animated demonstrations are schematic movement references; supported workout names have a shortcut to the matching demonstration. Camera vision remains the existing beta pose model and requires browser permission and the MediaPipe CDN; it is not offline and was not verified with a live camera. Leaving Training shuts down the camera.

## Existing data / upgrading
FORGE 4.0 uses the exact same four localStorage keys and backup versions as 3.2. The encrypted backup engine is unchanged (PBKDF2-SHA-256 / 600,000 iterations, AES-GCM 256-bit). Same browser/profile/origin retains local data; a different domain, port, browser profile or device has separate storage. Before upgrading, use 3.2's **Export encrypted backup**, retain the password securely, then import in 4.0 under History & backups if the origin differs. Restore replaces matching local records, with validation and a rollback journal. Plain backups and browser-local data are not encrypted.

A legacy hosted-storage adapter remains available only when its original host API is injected. An ordinary localhost run uses device storage. No actual personal records are included in this package; test fixtures are synthetic and include a published test-only password.

## Test
- `npm test` — dependency-free Node regression suite
- `npm install` then `npx playwright install chromium` then `npm run test:browser` — real browser integration for 1440px desktop and 390px mobile.
- Optional `CHROMIUM_PATH=/path/to/chromium npm run test:browser` uses an installed executable.

The browser runner starts and stops its own local server. No GitHub changes or deployment were made. See VERIFICATION.md for executed results and limitations.

## DePIN Territory Mode
Open `territory-depin.html` (same origin as the main app) for the GPS territory game.

- Real-time GPS tracking with live path on OpenStreetMap
- Closed-loop claims with polygon collision detection (contested = red)
- Area-based $FORGE rewards (local)
- MetaMask / injected wallet connect + personal_sign proof export
- Form demo video selector (place matching `.mp4` files next to the HTML)
- Interval vibration cues
- localStorage persistence

Place the demo videos (`sprint.mp4`, `trail.mp4`, `burpee.mp4`, `highknees.mp4`, `climbers.mp4`, `lunges.mp4`, `run-treadmill.mp4`, `run-outdoor.mp4`) in the same folder for the form dropdown to work.
