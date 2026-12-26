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
