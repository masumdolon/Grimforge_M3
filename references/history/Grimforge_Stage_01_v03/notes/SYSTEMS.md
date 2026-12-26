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
