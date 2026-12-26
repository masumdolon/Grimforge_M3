# Verification report - Grimforge v0.3.0

## Results
**115/115 simulation and contract checks passed**:40 mechanics regressions,50 balance checks and25 new v0.3 checks. **16/16 browser verification groups passed**, including actual keyboard/mouse controls, all29 loadout/rune combinations, the live editor and real JSON downloads/imports. Evidence and runnable tests are in `tests/`.

These checks establish specified behavior, not enjoyable combat, professional animation quality or final visual fidelity.

## Core coverage
The retained tests cover base sword hit/stamina counts, unarmed sequence, committed attacks/facing, three-hit defeat, block/parry/dodge/riposte, recharge, weapon specials, fixed-radius fire, poison, bounds, pause, pressure caps over simulated encounters, attack start gaps, live snapshots, metrics and input validation.

The new checks cover simultaneous dual contacts and medium baseline cost, dual thrust damage, a full-circle chain hit on eight surrounding targets, first-target hook, return position/stagger, miss cost, death cleanup, independent hook/pull tuning, immutable action values, room-wide lightning damage/stagger on nine enemies, zero-damage stagger, interrupt behavior, v2/v3 imports, camera clamps/axis transforms and exact attachment origin.

## Browser coverage
Chromium144.0.7559.96 with software Mesa/ANGLE on a virtual display. Host renderer:llvmpipe LLVM19.1.7, OpenGL4.5 Mesa25.0.7-2. Standard graphics compatibility flags selected the host's software backend; browser security policies were not disabled.

- Exact standalone HTML initialized meshes, shaders and textures.
- All29 loadout/rune combinations drew ordinary and special poses with no WebGL errors.
- Real mouse movement did not aim; real WASD remained screen-relative after rotation.
- Real RMB parry followed by LMB finishing stab preserved full animation invulnerability.
- Actual input could not cancel a committed ordinary attack into a dodge.
- F invoked dual stab, hook/pull and room-wide shockwave; damage and pull results were checked.
- Nine independent enemy rows remained editable and deployed their selected weapons/patterns.
- Balance controls paused safely, applied changes, exported JSON and imported it again.
- The original supplied v0.2 tuning file imported with new ability defaults supplied.
- Camera values, wheel, middle-drag pan, Shift-middle orbit, view export/import and quality modes were exercised.
- Camera extremes did not alter combat positions or facing.
- Layouts checked at1024x768,1366x768 and1920x1080; the deploy button remained visible at the office display size.
- No script errors or runtime HTTP/network requests were recorded.
- The delivered screenshot is a capture of the running prototype, not an embellished reference composite.

## Limits
The environment blocked direct `file://` navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. Tests loaded the exact file through Playwright `set_content` after closing the blocked page. No security policy was weakened. Direct local-file launch on Windows, other browsers, long-term storage behavior and performance on the user's Intel UHD laptop have not been verified.

Software-rendered host frame rates are not a meaningful office-laptop benchmark. No60FPS guarantee is made. Three optional graphics levels are implemented; actual user testing is necessary.

The room uses inexpensive original procedural geometry/materials, not the reference's professionally authored assets. Foot supports, joint solving and grip placement have technical checks, but all locomotion, transition and contact poses still need human playtesting from multiple angles. Decorative room objects are not a new obstacle-navigation system. A close camera can hide enemies.

No Godot implementation or export was built or verified. Existing v0.2 remains unchanged.

## Reproduce
Run `python build.py`, then `node tests/simulation_test.cjs`, `node tests/balance_test.cjs` and `node tests/changes_test.cjs`. Browser tests need Python Playwright and Chromium. Set `GRIMFORGE_BROWSER` to its executable when it is not discoverable. `tests/browser_v03.py` supports the optional `GRIMFORGE_MESA=1` host mode; that is a test-environment accommodation, not a required user launch method.
