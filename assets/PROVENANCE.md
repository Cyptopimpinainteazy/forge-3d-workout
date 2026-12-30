# Asset provenance and redistribution review

The prototype contains derived graphics from **MakeHuman core assets**, not the MakeHuman application code. Source: https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data (official project). Each source's exact Git blob SHA is recorded in makehuman-sources.json. We retrieved the files from GitHub and checked the content against those hashes before using them. The base.obj and each selected morph contain an explicit CC0 release declaration; the skeleton and weights declare CC0 in their metadata. The original asset license is included as MAKEHUMAN-LICENSE.md (Git blob f3ede1fc3318f8d794e2cb51924186c62f02f71a). Credited holders: Data Collection AB, Joel Palmius and Jonas Hauquier. Historical morph author: Manuel Bastioni. No non-core community assets, proprietary Mixamo assets, textures, or third-party app code are embedded.

Official license information: https://static.makehumancommunity.org/about/license.html and https://static.makehumancommunity.org/makehuman/faq/can_i_sell_models_created_with_makehuman.html. The core graphical assets are CC0; the program itself has a separate copyleft license and is not bundled. This is a provenance assessment, not counsel's legal opinion.

## Alternatives
- Original procedural FORGE: tiny payload and direct semantic muscle labels; stronger light, tapered contours and smooth tessellation improve appearance, but cannot cheaply replace a detailed continuous mesh or real facial/hand geometry.
- MakeHuman core: selected for explicit CC0 redistribution, true skin mesh, anatomy morphs, native rig/weights, and offline web export. New semantic surface mapping required. Runtime prototype uses a baked relaxed pose, not live skinning/animation.
- Mixamo: Adobe's FAQ (https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) permits royalty-free commercial creative projects; redistribution of standalone source assets was not cleared for this offline package. No Mixamo import.
- Anatomical atlases: higher detail and muscle isolation possible, but source-specific licenses and mobile polygon budgets require separate review. No atlas imported.

## Regeneration
Obtain the files in `makehuman-sources.json` from the indicated official data tree using the exact blob hashes. Arrange them under a source directory (e.g. base.obj, targets/... and rigs/...). Run:
```sh
python tools/build-athlete.py /path/to/makehuman-data /tmp/forge-mesh.json
python tools/embed-athlete.py anatomy.js /tmp/forge-mesh.json
```
NumPy is a development-only dependency. The default skeleton and skin weights are used to bake the shoulder pose. Neither original raw source model nor MakeHuman app code is redistributed; the generated packed skin mesh is embedded in anatomy.js, with locally authored selection IDs and blended boundaries. This is a training visualization, not clinical anatomy, diagnosis or measured recovery.

## TRAIN v4.1 movement references

All 65 root MP4 files are newly generated silent schematic joint-motion references using the repository-authored `tools/build-train-demos.py` (Python Pillow, ffmpeg/libx264; build-time tools only). They are not live trainer footage or clinical/biomechanical animation. Legacy mapped filenames are retained for compatibility; some alternate clips mirror the same schematic. No external video, music, or captured likeness is included. Regenerate from the repository with `python tools/build-train-demos.py`. See the current coverage checklist in `docs/calisthenics-video-checklist.md`.
