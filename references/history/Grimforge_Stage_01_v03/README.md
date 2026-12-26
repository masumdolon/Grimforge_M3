# Grimforge v0.3 - Lantern Vault

An offline, adjustable 3D browser combat study. The existing v0.2 combat simulation and balance tools remain underneath a new articulated presentation. This is not a Godot export or final production artwork.

## Open
Download `Grimforge_Stage_01_v03.html` and open it in a desktop browser. The HTML contains all code and creates its meshes and textures locally. No account, server, subscription, installation or network request is needed by the prototype. WebGL graphics support is required. If graphics are unavailable, the page displays an error rather than silently falling back to screenshot animation. The previous v0.2 file remains a separate Canvas-only option.

**First test:** click **Start baseline duel**. This equips a medium physical sword against one short-sword enemy, restores the balance defaults, and switches off training overrides. Open **Camera** to select Reference view, adjust zoom/tilt/rotation, or choose Low graphics for the office laptop.

## Controls
| Input | Action |
|---|---|
| WASD | Move and face relative to the current view |
| LMB | Light attack; finishing stab after a successful parry |
| RMB | Hold block; a fresh timed press opens the parry window |
| F | Equipped special, initially available |
| Space | Dodge along WASD or last-facing direction |
| R / Enter | Restart / deploy encounter |
| P / Esc | Pause / resume |
| Mouse wheel over room | Zoom |
| Middle-button drag | Pan |
| Shift + middle-button drag | Rotate and tilt camera |

Mouse position does not aim. Camera gestures do not attack or change facing. Attacks remain committed through recovery. The parry finishing stab defeats a normal enemy and protects the player through its animation. Three unblocked damaging hits defeat the player. Specials recharge after three subsequent defeats, not on a timer.

## Requested combat changes
- **Dual wield:** both short blades hit at the same instant, with separate damage contacts. Baseline cost is 33.333 stamina, matching the medium sword. F is a simultaneous dual thrust: 40 damage per blade, 80 total when both connect. Values remain tunable.
- **Chain light:** one complete orbit, short-blade damage and large-blade reach. Each enemy is hit at most once during that activation.
- **Chain F:** cast up to 184 simulation units, hook the first enemy on the path, then pull that enemy to 24 units in front. Baseline damage is 15 on attachment plus 25 on arrival, followed by 1.1 seconds of stagger. A miss still consumes the special.
- **Lightning F:** replaces that loadout's ordinary F motion with a room-wide shockwave. All living enemies receive 15 baseline damage and 1.25 seconds of stagger; no melee contact is required. Damage can be set to zero for a pure stagger pulse. Normal attacks still use the selected weapon.
- Fire and poison continue to enhance their weapon specials. Fire crescents are larger for larger blades but do not expand during travel. Lightning does not add an extra hook or dual stab on the same F press.

The exact new damage/stagger values are starting points, not user-approved final balance.

## Developer panels
**Loadout:** eight builds, physical/fire/lightning/poison where applicable. Weapon identity, grips and motion are separate from damage rules.

**Enemies:** 1-9 opponents, each with short sword, medium sword, spear or unarmed, and single/double/triple slash, thrust or mixed patterns.

**Balance:** all v0.2 controls are retained: enemy pressure and tells; defense and stamina; each weapon's damage, reach, stamina, anticipation, active time, recovery, knockback, stagger, special cost and special multiplier; rune strength. The new **Hook / shockwave** group exposes cast range, hook/pull damage, pull stagger, shockwave damage and shockwave stagger. Opening Balance pauses combat. Resume explicitly or apply and restart. Started actions retain their snapshots when tuning changes.

**Dev tools:** passive targets, invulnerability, unlimited stamina, hitboxes, telegraphs, slow motion, refills and session reports remain available.

**Camera:** real orthographic 3D zoom, elevation, orbit, two-axis pan, target mode, brightness, wall cutaway and graphics quality. A close camera can hide opponents; this build does not automatically widen to include all nine. Use Overview for crowd testing.

## Save settings
Use **Balance > Export tuning** and **Camera > Export view** for portable JSON files. Import restores them. Browser-local storage is best-effort; files opened directly can have browser-specific storage behavior.

The supplied v0.2 tuning format is accepted. Old explicit values are preserved, including a previously saved dual-wield stamina cost; new hook/wave fields receive v0.3 defaults. To use the requested new baseline costs, choose the v0.3 preset or Start baseline duel.

Presets in this package:
- `presets/Grimforge_v03_Balanced.json`
- `presets/Grimforge_v03_Camera.json`
- `presets/Grimforge_v03_Low_Graphics.json`
- `presets/Grimforge_v02_Balanced.json` (compatibility reference, not the recommended new default)

## Visual scope and limits
The reference informed warm lantern lighting, weathered stone, bronze/iron fittings, an elevated camera, and armoured figures. The scene uses original procedural meshes, textures and articulated poses, not extracted screenshot limbs. It does **not** reproduce the screenshot's authored painterly models, texture painting or professional animation quality.

Feet use procedural support positions and limbs use two-bone joint solving. This reduces stretching and disconnected grips but still needs visual playtesting. Cloth is an inexpensive posed mesh, not cloth physics. Decorative room pieces are not a new obstacle-navigation system; combat is constrained by the room's rectangular boundary.

Low graphics renders at 640x360 without shadow maps; Standard at 960x540 and High at 1280x720 include shadows when the device supports them. Actual performance on Intel UHD/4 GB has not been measured. This is a heavier renderer than v0.2. No promise of 60 FPS is made.

## Source and tests
`python build.py` rebuilds the standalone HTML using Python's standard library. The prototype itself needs no Python or Node installation.

Optional verification:
```
node tests/simulation_test.cjs
node tests/balance_test.cjs
node tests/changes_test.cjs
python tests/browser_v03.py
```
Browser verification needs Playwright and a compatible Chromium executable. Set `GRIMFORGE_BROWSER` when necessary. See `TEST_REPORT.md` for the exact tested paths and limitations. The software-rendered host test is not a laptop performance benchmark.

The long-term production foundation remains Godot/GDScript/Compatibility. This browser branch is an explicitly separate camera, visual and combat experiment; no Godot project was created or changed.
