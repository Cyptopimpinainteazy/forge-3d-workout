# FORGE COACH v4.3

COACH extends the existing local-first FORGE fitness OS; it does not replace the classic planner, TRAIN guided player, dated program planner, 3D muscle recovery, Genesis, or Dominion.

## Use
Run `npm run serve` (Node 22.13+), then open `http://127.0.0.1:8080/index.html#coach`. Static/offline mode also works after caching the shell. Choose a goal, experience, training frequency, session duration, equipment and optional focus. Save preferences; review the adaptive session before starting it or loading it into the routine lab. Add a conservative seven-day schedule to the existing calendar; existing dates are skipped, not overwritten. Starting a Coach calendar entry returns to COACH for fresh adaptation and explicit review. The player keeps the original calendar ID on direct launch.

The engine filters the 120-movement catalog for experience, equipment, current exclusions, and recorded primary/secondary muscle workload. A low-recovery check-in prioritizes rest and optional gentle mobility; unknown readiness is not interpreted as permission to progress. Consistent controlled work at a demonstrated target and known readiness can earn a small increase. Timers, active sessions, history and recovery continue to use existing storage. Coaching preferences and calendar metadata are compatible with existing versioned plain/encrypted backups. Always keep a backup before changing origins.

## AI coaching
Offline coaching uses deterministic intent recognition and explanations grounded in the actual session, not a fabricated chat response or external model. For optional model-assisted interpretation, install and run an Ollama model locally, then configure `FORGE_COACH_MODEL=<installed-model-name> npm run serve`. The server connects only to `http://127.0.0.1:11434/api/generate`. The model classifies ambiguous questions into a finite set of topics; it cannot write workout prescriptions, change data, access training history or override known safety/nutrition intents. A question is sent only after explicit confirmation for a signed-in session. No chat history is saved by FORGE. The model service may have its own logging settings. Without an installed/configured model the offline coach remains usable.

COACH is a fitness-planning aid, not medical advice, a clinical readiness measurement, a form assessment, or a diet prescription. It does not automatically start or log exercises; users can always rest, adjust, or decline suggestions.

## Verification
- Node regression suite: 84 passing tests, including 10 COACH tests for preferences, equipment, readiness, progressive overload, calendar persistence, backup compatibility, advice, loopback model validation, HTTP identity/consent and request concurrency.
- Browser smoke: managed browser exercised real COACH navigation, goal selection and persistence, explanatory Q&A, workout handoff to the routine builder, duplicate-date skip, actual calendar save and re-adaptation on launch, and active-workout protection. Automated desktop/mobile Playwright runners were attempted but cannot launch Chromium in this environment. The archived legacy jsdom runner also could not launch because jsdom is unavailable and not cached.
- The model protocol and server endpoint were verified with controlled mocks and real HTTP requests; no live Ollama inference was run.
- No production deployment was performed.
