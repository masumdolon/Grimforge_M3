# Grimforge - current project context

## Status
Stage 01 browser developer sandbox **v0.3.0**, Lantern Vault branch. v0.1 was too aggressive/imbalanced; v0.2 added tuning and attacker coordination. The user then rejected the character motion and several visual studies, especially screenshot-cutout movement. The current request is an elevated-camera, warm-lit reference-inspired browser prototype with adjustable camera and specific weapon changes. This is a visual/combat experiment, not an approved final art pipeline.

## Architecture and confirmed rules
Long-term production remains Godot Standard, GDScript, Compatibility renderer. The earlier user-reported Godot version remains unverified. No Godot project or export exists in this package. Browser code is independent; preserve the separate simulation/data/presentation structure.

WASD moves and faces; mouse never aims. LMB light, F special, RMB hold block/fresh timed parry, Space directional dodge. Committed attacks cannot be voluntarily canceled. Parry then LMB gives an invulnerable finishing stab. Three unblocked hits defeat the player. Specials start ready and recharge after three subsequent defeats. Ordinary short/medium/large blades retain 5/3/2 baseline hits and stamina activations. Unarmed jab/cross/hook/uppercut remains twice the short-sword cycle with slightly lower contact damage.

Eight builds, four rune selections where applicable, 1-9 individually configured enemies and all v0.2 tuning controls remain. Enemy attacker coordination is configurable, not removed.

## New requested behavior
- Dual light contacts simultaneous; medium baseline stamina. F is a heavy dual thrust.
- Chain light orbits at large-blade range. F hooks the first target, returns it in front, damages and staggers on pull completion.
- Lightning F is an all-enemy shockwave with stagger. It replaces, rather than additionally runs, the ordinary weapon F action.
- Real camera zoom/tilt/orbit/pan is adjustable. WASD is screen-relative at the selected yaw.

## Provisional numeric defaults
Dual F40+40 damage; chain184 cast range,15 hook+25 pull,1.1s stagger; lightning15 damage+1.25s stagger. All adjustable. Other detailed balance values live in data/tuning files, not duplicated here.

## Hardware and scope
Office: HP ProBook 440 G7, i5-10210U, Intel UHD,4 GB,Windows10,1366x768. Offer Low graphics, never assume tested performance. Desktop Ryzen5 5600X/RTX3060Ti; RAM unconfirmed. No automatic file sync. Use original collaboration instructions. No new weapons or production rewrite until current feel is reviewed.

## Long-term purpose (unchanged)
A single satisfying action stage first, then roguelite room assembly, component crafting, progression, loot, and a boss. Blade, handle/mechanism, rune and material should change real behavior, not just appearance. The browser currently exposes eight preset builds, not arbitrary component assembly. The selected visual reference is a new candidate direction; whether the production implementation uses 2D, 3D or pre-rendered sprites is not settled. Godot 4.8 Standard was user-reported, not independently verified. Keep versions and asset interfaces explicit. No paid external generation dependency is needed.
