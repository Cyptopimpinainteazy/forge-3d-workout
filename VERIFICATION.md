# Unified FORGE 4.0 verification — 2026-12-30

| Check | Actual outcome |
|---|---|
| Core + athlete + calisthenics/family + UX migration regression | PASS — 39/39 |
| Inline JavaScript syntax | PASS |
| Live desktop Chromium preview | PASS — rear rotation and realistic athlete visible; kg/lb and next-day chooser; +/− set; logging in pounds; rest timer, skip, finish and session summary; family rankings and XP; timed routine with prep/stretch saved |
| Legacy encrypted/plain fixture restore compatibility | PASS — regression fixtures |
| Full scripted desktop/mobile Chromium suite and athlete browser suite | BLOCKED — /usr/lib/chromium/chromium missing in CLI environment; no scripted browser cases executed |
| Archived UX jsdom suite | BLOCKED — jsdom and three not installed; suite retained |
| Live camera, cloud account adapter, actual mobile viewport, real offline-browser mode | NOT VERIFIED in unified browser preview |
| DePIN GPS/wallet/MP4 demos | NOT VERIFIED; prototype rewards are simulated and source MP4s are absent |

The obsolete release entry point (a literal placeholder) was replaced with the previously verified 4.0 app; the hybrid anatomy and newer local calisthenics/family modules were integrated, and the older UX branch was retained in the merge history and as an archive. The migration tests verify conversion, validation, original-record retention and rejection of bad data. The service worker supersedes both old caches; the existing cache test was updated to expect deletion of both stale versions. No hosted-site deployment was requested or performed. The earlier release verification below is historical, not the unified test report.

---

# FORGE 4.0 — verification

## Results
| Check | Result |
|---|---|
| Original archive extraction | PASS — 4 files |
| Original static control IDs preserved | PASS — none missing |
| Duplicate static HTML IDs | PASS — none |
| JavaScript syntax checks (inline and external) | PASS |
| Node regression suite | PASS — 20 tests, 0 failures |
| Canvas 3D rendering, rotation, zoom, selection | PASS — actual native Canvas 2D render inspected, plus dependency-free renderer regression |
| Legacy plain and encrypted backup fixture interoperability | PASS |
| Real desktop/mobile Chromium integration | BLOCKED — executable missing; 0 browser test cases executed |
| Cloud browser local app preview | BLOCKED — localhost refused connection and file URLs prohibited |
| Live camera / actual external MediaPipe model | NOT VERIFIED |
| Hosted `claude.use` adapter | NOT VERIFIED — original host API not available |
| PWA offline runtime on real browser | NOT VERIFIED — shell and manifest paths checked statically |
| GitHub push / merge / deployment | NONE |

## Changes from FORGE 3.2
- Original backup engine, arena, recovery, coach, strength, superhuman, nutrition, vision and body engines retained byte-for-byte.
- Skill engine normalizes padded/unpadded legacy recovery dates, fixing missed recovery achievements.
- Fixed persisted completed workout rows being omitted from workload and strength-record calculations. Existing saved rows omit `done`; only explicit false rows and unfinished active rows are excluded.
- New mobile-first shell, 5 primary screens and 3 utility routes.
- Offline Canvas 3D anatomy renderer replaces the externally loaded Three.js initial renderer. This is schematic anatomy, not a clinical model.
- New six animated movement notes and demonstration shortcuts, and camera shutdown on leaving Training.
- All four existing localStorage keys and backup v1/v2 formats are unchanged. Local records remain origin-bound; the ZIP contains no real user data.
- Existing application relied on an optional environment-specific hot input preview helper; standalone 4.0 does not use that editor-only helper. Hosted storage connection code is retained.

## Browser test gate
The browser runner was invoked using `CHROMIUM_PATH=/usr/bin/chromium node tests/browser.cjs`. It exited 1 during browser launch because the system launcher could not find `/usr/lib/chromium/chromium`. The cloud browser could not connect to this workspace's local HTTP server and does not permit file URLs. Neither attempt reached a loaded application. Browser results must not be counted as passed.

On a machine with an installed Chromium browser:

```sh
npm install
npx playwright install chromium
npm run test:browser
```

The included suite uses synthetic records only, and checks desktop and mobile layout, model, workout, rest timer, demo, recovery, nutrition, evolution, Arena, persisted storage, backup download, and actual encrypted 3.2 fixture import. Do not consider the browser release gate closed until this suite succeeds.

## Executed regression output

```text
✔ 3.2 plaintext byte values restore unchanged (17.252588ms)
✔ 3.2 AES-GCM backup decrypts, restores, and round-trips (424.908041ms)
✔ wrong password and tampered encrypted backup fail closed (268.586891ms)
✔ invalid backup cannot partially overwrite (3.109003ms)
✔ interrupted restore rolls back to last verified snapshot (3.055803ms)
✔ recovery journal replays interrupted transaction (2.994641ms)
✔ recovery validation rejects invalid readings and flags low check-in (2.870173ms)
✔ nutrition ignores invalid or negative values (3.222815ms)
✔ body measurement deltas are date-sorted (11.383333ms)
✔ rep detection requires down-up cycle and rejects invalid joint positions (3.044636ms)
✔ arena ignores duplicate sessions and counts local check-ins (2.468997ms)
✔ skill tree accepts legacy unpadded dates without double counting (2.031096ms)
✔ superhuman progress counts logged working sets only (1.881721ms)
✔ strength intelligence isolates gym and ignores deload or incomplete work (2.336667ms)
✔ plate snapping respects available pairs (2.264549ms)
✔ planner produces valid available exercises, custom and deload split (2.8158ms)
✔ completed legacy rows contribute to fatigue, strength records and working sets; unfinished active rows do not (2.671002ms)
✔ HTML retains required screen and legacy-control IDs without duplicates (0.780328ms)
✔ all local PWA shell files exist and manifest points to index (0.590612ms)
✔ software anatomy renders, rotates, zooms and selects without CDN or WebGL (451.062817ms)
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1387.062745
```
