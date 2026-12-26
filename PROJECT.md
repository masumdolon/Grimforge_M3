# Grimforge — master project brief
Framework M3 1.0 | Current reported prototype v0.3.0 Lantern Vault

## Vision and scope
Build one satisfying action stage first: deliberate timing-based combat, dodge, parry, stamina, meaningful weapon weight and readable enemies. Then expand to modular blade/handle/rune/material crafting, loot, procedural room assembly, progression and a boss. Components must alter behavior, not merely appearance. Aim for a polished release eventually, not a claim of current release readiness.

## Technical direction
Long-term Godot Standard, GDScript, Compatibility renderer; prefer statically typed scripts, modular scenes/components, data-driven properties and InputMap for production. Godot 4.8 Standard was creator-reported, not verified. Current standalone browser prototype is a separate WebGL1 experiment; no production Godot project/export is confirmed. Do not port or replace it without approval. Visual pipeline (2D, 3D, pre-rendered sprites) remains open. Maintain separate simulation/data/presentation and independent weapon/character assets.

## Locked behavior to preserve
WASD movement/facing, screen-relative at camera yaw; mouse never aims. LMB light, F special, RMB block/fresh timed parry, Space directional dodge, R restart, P/Esc pause. Committed attacks cannot be voluntarily canceled. Parry then LMB gives invulnerable finishing stab. Three unblocked damaging hits defeat player. Special starts ready and recharges after three subsequent defeats. Short/medium/large ordinary swords require 5/3/2 baseline hits and 5/3/2 attacks per stamina bar without regen. Unarmed jab/cross/hook/uppercut twice short-sword attack cycle with slightly lower damage. Eight preset builds, four rune selections where applicable, 1–9 configurable enemies, adjustable attacker coordination and tuning tools. Dual light simultaneous at medium baseline stamina; dual special thrust. Chain light full circle with large reach; special hooks first target, pulls forward, damages and staggers. Lightning special replaces normal special with room-wide stagger/damage. Fire arc size varies with blade but stays fixed during flight. Full contracts: docs/SYSTEMS.md. Numerical defaults in source are authoritative, not final balance targets.

## Visual direction
Current candidate: elevated warm lantern-lit stone dungeon, textured armor, dark iron/bronze, substantial articulated characters. Earlier wide pixel style is historical. Reject screenshot-cutout movement and simplified stand-ins as final quality. Acceptance requires coherent grip, foot contact, body-led anticipation/weight transfer/recovery and readable enemy response without effects. Current procedural visual branch is not final art. See docs/ART_STYLE.md and docs/DECISIONS.md.

## Hardware and account
Office: HP ProBook 440 G7, i5-10210U (4c/8t), Intel UHD, 4 GB RAM, 256 GB SK hynix BC711 NVMe (~100 GB free as originally reported), 1366x768, Windows 10 Pro 64-bit. Lightweight editing and Low graphics tests; performance unverified. No hardware upgrade proposals. Desktop: ASUS B450M-Plus II, Ryzen 5 5600X, RTX 3060 Ti, NVMe/SATA SSD/HDD, RAM and OS unconfirmed. Prefer desktop for heavy asset/rendering work. No assumed automatic sync. Account restrictions and free-first workflow: AGENTS.md. Respect actual access limits and permissions.

## Roadmap / acceptance
First validate one medium-sword duel and motion on creator hardware; no new weapons or production rewrite before review. Then improve approved combat/animation, weapon diversity, crafting, complete stage, procedural rooms and polish. Do not treat automated tests as subjective acceptance. Current status: HANDOFF.md.
