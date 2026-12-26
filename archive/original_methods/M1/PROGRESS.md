# Progress - v0.3.0 browser visual/combat branch

## Current user feedback
The user found v0.1 balance/aggression poor. v0.2 improved configurability but did not provide the desired combat feeling. Multiple visual videos were rejected; screenshot-cutout animation was specifically considered unacceptable. The latest request selects the warm-lit elevated dungeon reference for a new playable browser study, preserving tuning and adding camera controls plus dual/chain/lightning changes.

## Implemented
- Retained v0.2 deterministic simulation, all eight weapon editors, 1-9 enemy setup, pressure/defense/rune controls, training tools, reports and JSON portability.
- Native WebGL1 room and articulated character/weapon presentation. Original generated assets; no copied screenshot limbs, no external libraries or network dependency.
- Adjustable true3D zoom/tilt/yaw/pan, tracking mode, brightness, cutaway and graphics quality. WASD remains screen-relative; mouse does not aim.
- Simultaneous dual light at medium baseline cost; heavy dual thrust.
- Full-circle chain light; first-enemy hook/pull with arrival damage/stagger and cleanup.
- All-enemy lightning F shockwave replacing the weapon's normal F action.
- New hook/wave tuning and backward-compatible v0.2 import. Old explicit imported values intentionally remain unchanged.

## Verified
115/115 simulation checks:40 mechanics,50 balance,25 new-contract tests.16/16 Chromium browser groups:29 loadouts, real input and defense, new actions, all9 enemy rows, live tuning, actual balance/view JSON export/import, camera gestures/limits,3 graphics levels,3 desktop layouts and no runtime script/network errors. Final screenshot visually inspected. Details and evidence in TEST_REPORT.md and tests/.

## Known limits
Not user-playtested. Art/poses remain procedural, not an exact reproduction or final painterly assets. Decorations are not a general obstacle system. Close views may hide opponents. Performance on Intel UHD/4GB, Windows local-file behavior, other browsers and persistent storage are unverified. Host file:// was blocked; exact HTML was tested in memory. No Godot project/export was created or modified.

## Artifacts
Grimforge_Stage_01_v03.html; source/; build.py; README.md; QUICK_START.md; CHANGELOG.md; TEST_REPORT.md; presets/; tests/; notes/. The package contains the required generated geometry/texture code rather than external model or image dependencies. Previous v0.2 originals are unchanged.

## Exact next single step
Open the delivered HTML on the office laptop, select Low graphics if necessary, and click Start baseline duel. Check one medium-sword exchange and adjust camera framing before judging animation or adding enemies. Report motion/readability/performance separately from balance. New weapon combinations can then be deployed one at a time.

## Future handoff
On Prepare Project Handoff, update the four compact reference notes, archive the accessible conversation accurately, preserve source/assets/technical references, identify inaccessible originals and package a ZIP. This code package is not a claim to contain a new complete conversation archive.

## Handoff refresh - 24 December 2026
No feature changes were made during handoff. Rebuilt the original v0.3 release from its source; the output SHA-256 exactly matches the previously delivered HTML. Re-ran 40/40 mechanics, 50/50 balance and 25/25 new-contract checks successfully. Previous 16/16 Chromium results are included; the browser suite was not rerun for packaging. The latest user message only requests handoff, so v0.3 remains awaiting the first user playtest. See HANDOFF_VERIFICATION.md and FILE_INVENTORY.md for provenance and missing historical originals. Root notes in this ZIP supersede the nested release snapshot notes.
