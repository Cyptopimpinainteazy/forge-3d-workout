# FORGE COACH v4.3 — Project Superhuman X3

A local-first, responsive human performance application, redesigned directly from the supplied FORGE 3.2 archive.

## Launch
1. Extract the complete archive into a folder.
2. Run `npm run serve` (Node 22.13+; no runtime packages required) for the local optional account/backup service, or `npm run serve:static` for a local-only static application.
3. Open `http://127.0.0.1:8080/welcome.html` for the marketing experience or `http://127.0.0.1:8080/index.html` for the app. No build step is required. On a phone, use an HTTPS-hosted copy for camera access and installability.

Open `http://127.0.0.1:8080/index.html#coach` for personalized adaptive training and coach Q&A. See [COACH-RELEASE.md](COACH-RELEASE.md) for the optional local AI interpreter, privacy boundaries and verification.

Open `http://127.0.0.1:8080/index.html#arena` for DOMINION (run the account-enabled server, not static mode). See [DOMINION-RELEASE.md](DOMINION-RELEASE.md) for features, security boundaries, and verification.

Open `http://127.0.0.1:8080/index.html#train` for the TRAIN workout builder. See [TRAIN-RELEASE.md](TRAIN-RELEASE.md) for the player, limitations, and verification.

See [GENESIS-RELEASE.md](GENESIS-RELEASE.md) for the 4.1 onboarding, timed workout builder, optional encrypted account vault, pricing concepts, actual verification and production gates.

Opening index.html directly can show the shell, but browser security and storage behavior differ for file URLs. Localhost or HTTPS is recommended for consistent storage, encrypted export and PWA installation.

## Navigation
- **Command Center:** calculated readiness, real XP and streak, next workout, daily mission progress, coach insights, interactive model.
- **Training:** generate/import plans via planner, gym and custom exercise controls, live set and rep logging, rest controls, exercise swapping, movement demonstrations and camera rep tracking.
- **Recovery:** the shared rotatable anatomy model, muscle readiness and recovery check-in; nutrition and hydration journal.
- **COACH:** personalized training, adaptive workout recommendations, recovery intelligence, calendar planning and local training Q&A.
- **Evolution:** estimated 1RM charts, personal records, volume distribution, bodyweight, measurement and photo journal.
- **Arena:** DOMINION online families, team challenges, leaderboards and titles; existing local challenge missions, achievements, skill tree, level and XP.
- Utility routes: Training planner, equipment and gyms, history/CSV, plain/encrypted backups.

The hybrid athlete uses an embedded, CC0 MakeHuman-derived mesh with local WebGL rendering and a Canvas 2D fallback. It is a stylized fitness heatmap, not a medical anatomy atlas. See assets/PROVENANCE.md and assets/MAKEHUMAN-LICENSE.md. The six anatomy demonstrations are schematic movement references; the guided calisthenics library now also contains upstream follow-along clips and supports user-selected local instrumental playlists; supported workout names have a shortcut to the matching demonstration. Camera vision remains the existing beta pose model and requires browser permission and the MediaPipe CDN; it is not offline and was not verified with a live camera. Leaving Training shuts down the camera.

## Existing data / upgrading
FORGE 4.0 uses the exact same four localStorage keys and backup versions as 3.2. The encrypted backup engine is unchanged (PBKDF2-SHA-256 / 600,000 iterations, AES-GCM 256-bit). Same browser/profile/origin retains local data; a different domain, port, browser profile or device has separate storage. Before upgrading, use 3.2's **Export encrypted backup**, retain the password securely, then import in 4.0 under History & backups if the origin differs. Restore replaces matching local records, with validation and a rollback journal. Plain backups and browser-local data are not encrypted.

A legacy hosted-storage adapter remains available only when its original host API is injected. An ordinary localhost run uses device storage. No actual personal records are included in this package; test fixtures are synthetic and include a published test-only password.

## Test
- `npm test` — dependency-free Node regression suite
- `npm install` then `npx playwright install chromium` then `npm run test:browser` — real browser integration for 1440px desktop and 390px mobile.
- Optional `CHROMIUM_PATH=/path/to/chromium npm run test:browser` uses an installed executable.

The browser runner starts and stops its own local server. See VERIFICATION.md for executed results and limitations. Publishing this repository does not itself publish the application.

## DePIN Territory Mode
Open `territory-depin.html` (same origin as the main app) for the GPS territory game.

- Real-time GPS tracking with live path on OpenStreetMap
- Closed-loop claims with polygon collision detection (contested = red)
- Area-based simulated $FORGE rewards (local only; no cash value or blockchain payout)
- MetaMask / injected wallet connect + personal_sign proof export
- Form demo video selector (place matching `.mp4` files next to the HTML)
- Interval vibration cues
- localStorage persistence

Demo MP4s are not present in the upstream branches; supply your own authorized files matching the selector. GPS is requested only when the user starts tracking. Map tiles require Internet access.


## Unified release
- 120 original calisthenics and mobility exercise entries, 57 editable routines, configurable generation, saved routines, calendar, guided timed/reps/rest sessions, warm-up and stretching, skills and XP.
- DOMINION account-backed families, private invitations, captain moderation, weekly/monthly/lifetime leaderboards, team goals, daily missions and cosmetic reward vault. Offline scorecard families remain available separately; claims and imported scores are self-reported, not verified athletic performance.
- Integrated UX improvements: training weight display in kg/lb (canonical stored kg), next-day chooser, exercise aliases and custom split aliases, set decrement, session summaries, expanded history and confirmed local history deletion. Equipment, measurements and CSV remain explicitly in kg.
- Old UX application and original jsdom tests are preserved under `legacy/ux-overhaul/` and `tests/e2e.test.js`. The old app retains its distinct storage keys; changes there do not live-sync to the new app. On first run, if the canonical storage key is absent, the new app imports legacy profile, plan, session and active-session data and converts legacy pounds to kg without deleting old records. A legacy plain backup can be explicitly restored with the existing validation/rollback mechanism.
- Existing 3.2 backup schema and encryption retained. Back up before switching origins or restoring data.
- `npm test` runs 84 tests including core, athlete, calisthenics/family, legacy migration, Genesis, TRAIN, DOMINION, COACH and real HTTP account checks. `npm run test:athlete:browser` runs hybrid acceptance; `npm --prefix tests install && npm run test:legacy` runs the archived UX suite.
- The complete COACH application can be obtained from GitHub’s Download ZIP for main; historical 4.0, Genesis 4.1 and TRAIN archives are preserved in the repository. The full current source archive includes upstream follow-along videos (about 31 MB).
- `npm run test:train:browser` runs the desktop/mobile TRAIN flow with offline reload (requires a runnable Playwright Chromium browser).

- `npm run test:dominion:browser` exercises two independent account sessions and desktop/mobile Arena flows (requires runnable Playwright Chromium).

- `npm run test:coach:browser` exercises COACH preference persistence, Q&A, calendar and player across desktop/mobile (requires runnable Playwright Chromium).
