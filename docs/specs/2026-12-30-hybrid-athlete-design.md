# FORGE 4.0 hybrid athlete design
Approved design: adaptive athletic default; retain the existing app contract and local-first operation. Base: release/forge-4.0 commit 51a6a78a8c3c727d4b91415fa9e1295fb8176e01; anatomy blob 8480fa448398da20133a3f1e309d3bd762eb01ca. Root index is a placeholder; the complete matching app in FORGE-4.0.zip is used for local integration only. No push or deployment without separate approval.

## Architecture
- Original Canvas 2D renderer remains the low-power/no-WebGL fallback; leave workout and recovery calculations unchanged.
- Primary: dependency-free WebGL renderer, locally bundled MakeHuman CC0 derived mesh, athletic morph, smooth normals, neutral material, shorts-colored region, studio key/fill/rim lighting. Retain original 15 semantic muscle group IDs, per-region recovery colors and active/selected tint; no medical precision claim.
- Preserve mount/refresh/resize/setView/select/zoom/snapshot; support pointer, keyboard, reduced motion and front/back controls. Color-ID GPU picking with depth test excludes occluded surfaces. WebGL creation or context loss switches to software Canvas.
- Asset is generated at build time from hash-pinned CC0 geometry, morphs and skeletal weights. Skeletal weights are used to bake a relaxed stance; full live rig animation, body slider and alternate avatars are subsequent work, not claimed as implemented.
- Asset data embedded in anatomy.js so no new runtime request or third-party CDN; version the existing app shell cache.
- Bound pixel ratio and redraw only while changing/active; measure software/browser performance and distinguish emulated mobile from hardware testing.

## Acceptance
Test original app regression suite from the official archive; verify front/back, selection, recovery tint, zoom, reduced motion, fallback, context loss, offline reload, responsive layout and measured render behavior. Record actual results separately from targets (30 FPS on supported mobile; <5 MB compressed mesh). Maintain CC0 attribution/provenance; no imported non-CC0 assets. No commits to remote, pushes or deployment.
