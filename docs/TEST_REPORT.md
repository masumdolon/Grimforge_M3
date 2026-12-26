# Verification register
## Imported v0.3 evidence (reported, not rerun here)
M1 PROGRESS.md reports 115/115 simulation checks (40 mechanics, 50 balance, 25 new contracts); 16/16 Chromium groups including 29 loadouts, input/defense, new actions, all nine enemy rows, tuning/view JSON round trips, camera gestures, three graphics levels, desktop layouts and no runtime script/network errors. Earlier packaging reportedly rebuilt identical HTML and reran simulation checks; browser tests were not rerun then. Host blocked file:// and loaded exact HTML in memory. Raw reports and test files not attached here. Restore original release TEST_REPORT.md and tests/ intact to source/browser/.

## M3 setup
Documentation migration only. No source, browser, Godot or art validation run. No creator acceptance implied.

## Pending creator baseline test
Device: office laptop; build: v0.3.0 (verify actual file); Low graphics if needed. Start baseline duel. Observe foot contact, coherent grips, body-led motion, enemy telegraph, responsiveness and camera readability. Check whether HTML opens locally. Record FPS only if measurable; otherwise describe stutter or lag. Separate motion, readability, performance and balance feedback. Do not change tuning before baseline unless necessary to run.

## New test entry template
Date/build ID/base version; environment and hardware; exact commands/steps; expected result; actual result; pass/fail/not run; evidence path; regression checks; creator acceptance; blockers. Distinguish tool-run evidence from reports and manual observations.

## M3 Art Trial 01 - verified 2026-12-26
- Source: supplied snapshot e5246820; immutable historical v0.3 release. `python source/browser/art_trials_01/build.py` assembled both HTMLs from the base. No base source changes.
- On a temporary copy of the original release, `node tests/simulation_test.cjs`, `node tests/balance_test.cjs`, `node tests/changes_test.cjs`: 40/40, 50/50, 25/25 passed. Logs copied into the new trial folder. New renderer preserves simulation and tuning source text.
- `LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a python source/browser/art_trials_01/export_and_verify.py --mesa`: both styles passed 29/29 build/rune light+special render combinations each, baseline start, WASD, mouse no aim, LMB, F, Space, RMB, P and R, no JS page errors or external requests; 10 GLBs reopened with finite geometry and face orientation checks. Exact results in `source/browser/art_trials_01/tests/art_trial_results.json`.
- Managed Chromium blocked file URL navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); tested the same HTML contents using Playwright set_content and normal software GL. This does not establish Windows local-file launch, laptop FPS, audio quality, or creator motion/style acceptance. Full original 16 browser-group suite not rerun for these art trials.

## M3 session 002 - native labs (2026-12-26)
- 3D v0.1.0: original `tests/check_package.py` and GLB inspection reported PASS (26 meshes). No engine or Blender run. Creator screenshot shows parser error `REFLECTED_SOURCE_DISABLED` in base Environment; source inspection at handoff confirms `scripts/arena.gd:38`. Correct constant was advised as `REFLECTION_SOURCE_DISABLED`; repair on creator PC unconfirmed and old source intentionally unchanged.
- 2D v0.1.0: 43 static package checks reported; runtime not run. Depth-lane movement and childish art rejected by creator.
- 2D v0.2.0: original art generation/preview creation and visual inspection recorded in project SCOPE_AND_TESTS.md. Handoff rerun from actual project root: `python tests/check_package.py` -> PASS 63 static checks (paths, source markers, asset readability); `python tests/check_movement_math.py` -> PASS 36 independent numerical scenarios (jump and dodge). These are not parser or gameplay tests. Exact prior outputs under `tests/*check.txt`. All three delivered ZIPs passed `ZipFile.testzip()` and byte-for-byte comparison against accessible folders (37/48/50 files respectively).
- NOT RUN: `godot --headless --path . --script res://tests/smoke.gd`, Godot import/F5, real controls, collision behavior, combat regression, camera/UI, Windows launch, performance. No executable available. No independent QA. See active project START_HERE.txt for creator acceptance checklist. No acceptance of latest candidate reported.
