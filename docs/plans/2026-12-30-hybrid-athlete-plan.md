# FORGE Hybrid Athlete Implementation Plan

> **For agentic workers:** Execute locally, task by task. No remote branch or deployment without owner approval.

**Goal:** Upgrade the schematic FORGE athlete to an original, realistic, offline-first athletic visualization.

**Architecture:** Dependency-free WebGL with a compiled, CC0-derived indexed mesh, region IDs and soft recovery edges. Preserve the app's synchronous controller and retain legacy Canvas 2D if WebGL fails or is lost.

**Tech Stack:** Browser JavaScript, WebGL 1 / GLSL ES, Node test runner, Python/NumPy for asset generation, Chromium/Playwright for browser acceptance, EGL/GLES2 for local shader verification.

## Global constraints

Keep the 15 app muscle IDs and existing recovery semantics; preserve pointer, view controls, zoom, keyboard and reduced motion; no external resource fetch for the athlete; compressed asset target under 5 MB. Mobile FPS target is not a claim. Root index placeholder is out of scope; use the official archive for local tests. No remote changes.

### Task 1: Reproducible licensed mesh

**Files:** assets/PROVENANCE.md, assets/MAKEHUMAN-LICENSE.md, assets/makehuman-sources.json, tools/build-athlete.py, tools/embed-athlete.py.

**Consumes:** exact MakeHuman OBJ, morph targets, skeleton and weight blobs. **Produces:** JSON with regions, packed vertices and indices, triangle/vertex count, regionCounts.

- [x] Verify exact source Git blob SHA before processing; reject changed input.
- [x] Exclude anatomical helper meshes except eyes; apply weighted athletic morphs and bake shoulder pose. Generate smooth normals, discrete per-face muscle IDs and per-vertex color blend data.
- [x] Rebuild twice and compare bytes; test each index bounds, cross-triangle region consistency, all 15 IDs and 18 total material IDs.
- [x] Record CC0 license and exact source hashes. No imported third-party application code.

### Task 2: Hybrid renderer and cache

**Files:** anatomy.js, sw.js, tests/athlete.cjs.

**Consumes:** ForgeAnatomy.mount(host,opts), opts.muscles, opts.state(m), opts.select(m).
**Produces:** refresh(), resize(), setView(v), select(m), zoom(d), snapshot(), with optional renderer diagnostics.

- [x] Build WebGL program, upload 18-byte packed vertex records and uint16 indexed triangles. Blend palette colors in shader; use RGBA color-ID framebuffer and depth buffer for picking, not visible colors. Clamp DPR and use demand-driven redraw.
- [x] Preserve all callbacks and control semantics. If context creation fails, use Canvas. Upon loss remove GPU canvas, cancel RAF, disconnect observer and restore view, zoom and selected ID in Canvas.
- [x] Keep asset embedded in anatomy.js and version existing shell cache. Verify mock cache install and offline fetch.
- [x] Run node --check anatomy.js; npm run test:athlete; verify all tests.

### Task 3: Integration and release gate

**Files:** tests/athlete-browser.cjs, package.json, tools/verify-athlete-gl.py, review report.

- [x] Extract full app from release archive for baseline and candidate; preserve repository root placeholder. Run npm test and npm run test:athlete, verify actual counts.
- [x] Test the real shader code and mesh using native EGL with front/back/side ID rendering, preview images and render-only benchmark. Verify all 15 muscles.
- [ ] Run actual browser suites on desktop and mobile viewport (npm run test:browser; npm run test:athlete:browser). Environment Chromium executable missing; leave gates open.
- [ ] Run real device frame-rate and browser offline/install, select accurate muscle regions in visual QA.
- [x] Prepare review ZIP and exact-base patch, with local app and screenshots.
- [ ] Ask owner for explicit approval before pushing and separately determine canonical app HTML/ZIP release flow. No push/deploy in this local phase.

## Deferred product decisions
Live rig animation, adjustable muscularity, alternate avatars, real textures, and release packaging integration are follow-on work. This prototype does not imply clinical anatomical precision or prove real-phone FPS.
