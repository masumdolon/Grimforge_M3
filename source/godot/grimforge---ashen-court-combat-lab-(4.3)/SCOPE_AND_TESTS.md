# M3 / Native combat lab v0.1.0 (experimental)

Base reference: v0.3.0 Lantern Vault; source directly inspected in the M3 RAR, specifically the active Art Trial A standalone HTML and relevant specialist docs. The three current reference PNGs were opened. The supplied Godot directory had only a README; no previous native project was present in that path. Historical archives not opened. New independent native source branch; original archive untouched.

## Roles (single model, sequential; no actual delegated workers)
- Architect: isolated project, authoritative tuning mapping and scope.
- Level/World: scripts/arena.gd and architectural GLBs.
- Combat: scripts/lab.gd, medium-sword baseline only.
- Enemy AI: scripts/lab.gd, configurable slots and combo patterns.
- Asset/Animation: scripts/actor.gd, tools/generate_meshes.py, tools/blender_library.py, original GLBs.
- Camera/Effects: arena lighting, camera, telegraphs, contact pause in lab.gd.
- UI: encounter/tuning controls and local JSON session logging in lab.gd.
- QA: sequential static package self-review only, tests/check_package.py.

## Explicit decisions and limitations
Selected a muted steel/teal versus rust palette, faceted cloaked armor and ruined lantern courtyard as a single visual experiment combining the two preferred directions. No copied screenshots or proprietary art. Models are procedural layered meshes, not hand-sculpted assets or final-quality character animation. Feet use approximate two-bone placement, not authored motion-capture or guaranteed world-space planted feet. Sword is attached to wrist. Native Godot Compatibility renderer selected, no plugins or paid tools. Office performance unverified. Baseline retained medium damage 34, 100 HP enemy, 3 player hits, wind/active/recovery .25/.10/.33 seconds, reach 39/24, cost 100/3, special 68 damage, parry .20, guard 18, dodge 15 and 0.44s, regen 38. Native movement/AI approximation and homogeneous medium-sword enemies are exploratory changes, not exact parity; fixed rest 1.6 s, native dodge curve, and initial encounter positions are trial choices. Other weapons/runes, complete browser tuning features and production systems explicitly outside this branch. No claim of production readiness.

## Actual verification
- `python tools/generate_meshes.py`: generated 26 GLBs with local Python/trimesh (first attempt had indentation error, fixed and reran successfully).
- `python tests/check_package.py`: PASS, checks GLB headers and JSON/accessors, expected dynamic asset names, literal res paths. Full output in tests/package_check.txt.
- Reopened 26 GLBs with `trimesh.load(..., force='scene')`: finite scene bounds and nonempty geometry for every asset.
- Godot and Blender executables unavailable; network DNS failed for pypi.org. No actual engine import, GDScript parse, rendered screenshot, gameplay test, Blender export, Windows launch or performance validation performed. No independent QA. Source can contain runtime or visual defects.

## Creator acceptance / next steps
Import on Godot 4 Standard and report any errors. First test 1v1 medium-sword: WASD screen-relative movement, no mouse aiming, wind/strike/recovery, stamina, dodge, timed parry then LMB, special, three-hit defeat; test foot contact and sword grip. Then test 1v5 slot coordination, timing sliders, reset, pause, low graphics and JSON export. Compare visual silhouette, environment, animation and responsiveness against the reference direction. Do not infer art approval from static mesh checks. No new work implied without approval.

Rollback: delete this new extracted directory if unwanted; protected original RAR and browser files were never modified.
