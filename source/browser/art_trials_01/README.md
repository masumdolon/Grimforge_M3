# Grimforge M3 | Art trial 01

**Base:** v0.3.0 Lantern Vault, supplied repository snapshot `e5246820b92a7bbc05b51f655cf67c7609e83857`.
**Scope:** creator authorized two visual trials and their five asset categories. Tactical-action hybrid is the intended exploration direction, not a newly implemented combat profile. No engine migration, no original release changes, no production-style acceptance.

## Play

1. Open either standalone HTML in Edge or Chrome on a permitted Windows computer with WebGL enabled. No internet or additional assets are needed. Use the same browser and computer for both files.
2. Click **Start baseline duel**. This restores the existing v0.3 medium physical sword versus one single-slash opponent and normal balanced tuning. Set Camera > Graphics quality to **Low** on the 4 GB office laptop if needed. Use the same camera/quality in both files.
3. Use WASD, LMB, RMB, F, Space, P/Esc and R as in the base release. Compare silhouette, visibility, attack tells, perceived weight, and frame stability. Use the Camera tab for a closer inspection. The original configuration and each trial have distinct browser-storage keys.
4. Choose A, B, or request one focused visual revision. Test alternative responsiveness/timing separately afterward; avoid conflating art preference with combat balance.

A: Copper Court - faceted teal/brass player, copper enemy, sandstone/teal arena, warm key and cool fill.
B: Ash Sanctum - angular hood and ivory mask, crimson enemy, charcoal slabs, sparse marks, cool graphic light and red accents.

## Assets

Each `assets/<style>/` contains `player.glb`, `sword.glb`, `enemy.glb`, `floor.glb`, `wall.glb`, `lighting.json`, `manifest.json` and `asset_sheet.png`. The GLBs are actual static, vertex-colored mesh exports of the in-browser assets, in neutral inspection poses. They are not skinned, animated, texture-baked or approved production assets. The original articulated rig and procedural shader run in the standalone HTML. The lighting JSON describes the actual browser light recipe; it is not a portable Godot light scene. The floor and north-wall models are separate. Animated lantern cores are rendered at runtime; the wall/floor export contains the static geometry. All art is generated from the supplied mesh/rig source and new procedural geometry; no external images, services or paid tools.

## Build and verify

- `python source/browser/art_trials_01/build.py` from repo root; uses the archived release's source and replaces presentation only. Python standard library; no dependency installation. Output HTMLs in this folder.
- Optional QA/GLB export: `LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a python source/browser/art_trials_01/export_and_verify.py --mesa` in a Linux environment with permitted WebGL and installed Chromium, Playwright, numpy, trimesh and Pillow. On Windows, use the HTML directly; do not install dependencies just to playtest.
- `tests/` contains current test outputs. The 115 base simulation checks were rerun on a temporary copy of the archived release (40 mechanics, 50 balance, 25 v0.3). The build uses those same simulation/data/tuning contracts. Each trial passed WebGL rendering of the 29 existing loadout/rune combinations, keyboard/mouse checks, GLB loading and face orientation checks. No external requests or JS page errors in injected-HTML tests. Local file URL navigation was blocked by the managed test browser; actual Windows launch and laptop FPS remain pending. No subjective animation/visual acceptance asserted.

## Integration and rollback

The supplied ZIP is a snapshot, not a live Git checkout. The local integration commit adds this folder and updates only affected M3 documentation. Apply the separately delivered format-patch from the original repo root (`git am <path-to-patch>`) only when the base tree is compatible. Or extract the full updated project package into a separate folder, verify it, and commit the new trial folder and modified documentation in your own Git checkout. Do not overwrite later work. To undo an applied commit, use `git revert <applied-commit-hash>`; the historical v0.3 source is untouched. No remote push from this environment.
