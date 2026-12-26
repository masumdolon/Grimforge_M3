# Systems - browser v0.3

## Files and boundaries
- data.js: builds, baseline values, attack-event templates.
- tuning.js: editable records, validation, v2/v3 import, snapshots, metrics.
- simulation.js:120Hz combat, AI pressure, hit detection, status, stamina and special charge.
- gpu.js / geometry.js / room.js: standalone WebGL1, generated meshes/materials and chamber. No external dependency.
- rig.js: jointed limbs, support feet, poses, weapon grips. Rendering only; never changes simulation.
- renderer.js: camera/projection, scene assembly, effects and HUD.
- app.js: inputs, state, optional synthesized sound and loop.
- tuning_ui.js / camera_ui.js: developer editing and portable JSON.
- shell.html / app.css: interface. build.py assembles the offline HTML.

## Coordinates
Combat keeps legacy planar simulation units. WorldX=(simX-320)/24; worldZ=(simY-200)/24. Camera changes presentation only. Input axes rotate with camera yaw; mouse location never determines attack direction. Arena boundary is rectangular; decorative structures are not a general obstacle/pathfinding system.

## New contracts
Dual light has two separate hit sets at the same timestamp. Heavy dual thrust also uses two simultaneous contacts. Chain light sweeps360deg, one hit per target; chain special has one first-target attachment, outward/return phases and safe cleanup. Pull finishes24 simulation units ahead and applies stagger. Lightning F overrides special animation/event with a room-wide damage/stagger event, using a cast-time snapshot. Death/interrupts release tether state.

v3 tuning export extends v2 with abilities fields; v2 imports remain valid and preserve explicit old values. Camera export uses a separate schema. Session reports include the current config. Local storage is optional, JSON is portable.

## Validation
Node mechanics/balance/new-contract tests; browser actual-input, renderer, tuning/camera import/export tests. See TEST_REPORT.md for actual results and environment restrictions. Godot production interfaces remain unimplemented, not presumed portable source code.

## Retained combat and control contracts
WASD movement/facing; LMB light, RMB hold block/fresh timed parry, F special, Space dodge, R restart, P/Esc pause. Unarmed left jab, right cross, left hook, right uppercut; 17 damage, 0.24s cycle versus short sword 20 damage, 0.48s baseline. Larger ordinary swords need 5/3/2 hits for short/medium/large against 100 HP, and 5/3/2 attacks to spend a full stamina bar without regen. Greatsword uses two hands; dual uses one blade in each. Enemy single/double/triple/thrust patterns with configurable simultaneous pressure (automatic 1/2/3 based on count). Fire arcs have size based on blade and fixed size in flight; poison adds damage over time. Twinblade defaults to 16 contacts (8 optional) with a 100 damage total special budget. Values are adjustable, not final. Drop/pickup and an independent projectile-deflect action are not implemented in v0.3; do not infer them from the earlier videos or proposals.

## Scope remaining
Production Godot scenes, actual modular component crafting, procedural stages, loot, crafting station, boss, progression, and browser/native Godot exports remain unimplemented. Preserve the current tested simulation while iterating on presentation; do not silently migrate engine or change balance while addressing visual quality.


## M3 access note
This is the prior v0.3 handoff description, not a fresh inspection of source or images. Restore actual files before editing; paths and numeric defaults must be checked against the active release. Original reference paths are historical; see ASSET_MANIFEST.md for proposed local placement.

## Session 002 branch boundary
The above contracts describe protected browser v0.3.0; native labs do not implement complete parity. Active 2D v0.2.0 is a single medium-sword, 1–5 enemy trial with authorized horizontal-only locomotion, jump/gravity, longer editable dodge and adjustable camera. Exact values and provisional adaptation choices are in `source/godot/Grimforge_2D_Lab_v0.2.0/SCOPE_AND_TESTS.md` and authoritative source. Other builds/runes/crafting are outside scope. Do not silently carry trial defaults into production or change protected browser controls.
