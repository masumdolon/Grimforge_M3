# M3 scope / delivery

Version: independent 2D trial v0.1.0 (The Hollow Gate). Authorized by creator's request for 2D side-scrolling trial with camera pan and zoom, following the prior 1–5 enemy medium-sword Godot lab. The accessible base was `/mnt/data/Grimforge_Godot_Lab_v0.1.0/scripts/lab.gd`, plus AGENTS.md, PROJECT.md, HANDOFF.md, current screenshots and extracted M3 docs/ROLE_PROTOCOL.md, docs/ART_STYLE.md and docs/SYSTEMS.md. The protected browser v0.3 and preceding 3D trial are not changed. No historical archives consulted in this turn. No local PC, remote or account changes.

## Decisions
- Side-view belt-scrolling depth lane (A/D lateral, W/S shallow depth), not a jumping platformer. Facing is left/right only; mouse never aims. Converted old lab units to pixels (48 px/m), range uses depth weighting. Prior time, stamina, damage, parry, dodge, recharge, three-hit vulnerability, attack slots and practice toggles are starting values, not accepted balance. Original 3D lab was itself unverified. The action system is a 2D adaptation, not proven equivalent to browser v0.3.
- Original ink-and-brass vector illustration, independent armor/limb/sword PNGs and editable SVGs; no copied reference assets or external dependency at runtime. Two-bone limb joint calculation and stance/swing gait are authored but motion not creator-tested. Low mode removes slash trails. Camera follows or remains fixed, wheel/slider zoom, middle drag pan and Home recenter.
- Scope excludes full crafting, additional weapons/runes, platforming, boss, inventory, progression, engine export, production-pipeline commitment. No approval to overwrite or discard previous trials.

## File ownership and mode
Single model, sequential roles; no external workers. Architect: project.godot, main.tscn and integration. World/Asset: tools/make_art.py, assets/, art_source/. Combat/Enemy/UI/Camera: scripts/lab.gd. Animation: scripts/actor.gd. QA: tests/ and inspection of final package. Audio and progression inactive. No independent QA, no Blender, no Godot binary. No paid dependencies; authoring tools Python, Pillow, CairoSVG only; prebuilt PNGs included.

## Evidence
`python tools/make_art.py` and `python tools/preview_art.py`: art generation and static composite completed. `python tests/check_package.py`: static checks only; see tests/package_check.txt. SVG/PNG files readable; reference paths present; old 3D APIs absent from this trial. Actual engine rendering/compilation/input/performance and subjective quality not verified. `tests/smoke.gd` provided for local Godot use, NOT executed here. Command on installed Godot (from project directory): `godot --headless --path . --script res://tests/smoke.gd` (replace godot with actual executable path on Windows). Test in Godot editor F5 first. Compare 1v1 and 1v5, movement, grip, timing, pan/zoom and office performance. No final art acceptance or release-quality claim.

## Rollback
Keep this as a separate folder under source/godot/Grimforge_2D_Lab_v0.1.0. No deletions or modifications to the prior projects. Remove this trial folder if rejected. Next task: creator playtest and report art and movement verdict, then authorize any changes. Full M3 end-session handoff not requested.
