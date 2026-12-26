# Visual direction - v0.3 experimental branch

Earlier approved wide pixel reference remains project history, not the current prototype renderer. The user selected a new elevated-camera dungeon reference with warm lantern light, textured stone, dark iron/bronze and substantial armoured characters. The user explicitly rejected simplified stand-ins and screenshot-cutout animation.

## Current implementation
Original generated 3D stone chamber, gates, grates, cages, lanterns and separate armoured meshes. Character limbs are articulated with two-bone solving, separate grip-attached weapons and procedural foot supports. Authored attack phases drive body pose, not just weapon rotation. This is still stylized procedural art, not the screenshot's painterly production assets.

Camera defaults: orthographic zoom1.85, elevation43deg,yaw18deg,duel tracking. Zoom/tilt/orbit/pan/exposure/quality/wall-cutaway editable. Graphics sizes640x360,960x540,1280x720. Keep actual reach/damage separate from projected size.

## Acceptance still required
Check foot contact, hand/grip coherence, body-led anticipation/recovery, heavy weapon weight, enemy readability and multiple view angles on the user's machine. Technical checks do not establish satisfying animation. Do not claim this visual branch is final or exact-reference quality.

## Reuse rules
Bodies, weapon parts, elemental effects and environment remain separate. Do not extract moving character limbs from screenshots. Do not replace the production Godot architecture based solely on a browser study. A final 3D or pre-rendered-sprite pipeline requires an explicit later decision and proper assets.

## Motion quality gate
One medium-sword slash, clear foot contact, no limb stretching, coherent grip, body-led anticipation/weight transfer/follow-through/recovery, readable enemy response even without effects. A heavy blade should feel heavy even against empty space. Closer framing alone cannot fix weak poses. The original wide reference and both rejected alternative studies are archived for history only; the current target is `reference/Current_Lantern_Vault_Target.webp` (inspiration, not a licensed asset). `reference/Actual_v03_Preview.png` shows the actual delivered build.


## M3 access note
This is the prior v0.3 handoff description, not a fresh inspection of source or images. Restore actual files before editing; paths and numeric defaults must be checked against the active release. Original reference paths are historical; see ASSET_MANIFEST.md for proposed local placement.

## M3 Art Trial 01 (2026-12-26)
Two creator-authorized alternatives are available in `source/browser/art_trials_01/`: Copper Court (stylized faceted 3D, teal/brass and copper, warm light) and Ash Sanctum (graphic charcoal/ivory/crimson, angular masks and sparse floor). Both share the existing articulation, medium-sword baseline and default trial camera; only presentation differs. Each has generated geometry, standalone HTML, static GLB inspection assets and lighting recipe. These are small comparison samples, not final artwork; D005/D007 motion gates remain in force. Final art direction and production pipeline remain undecided.

## M3 session 002 - current 2D experiment
Browser trials' character/stage visuals and movement rejected. Native 3D procedural trial did not establish the desired quality; creator chose to explore 2D. First 2D depth-lane trial looked childish to creator. Active The Hollow Gate v0.2.0 uses a flat side-on stone platform, weathered restrained armor/cloth, foggy Gothic architecture, separated weapon and limb illustrations. Original editable SVGs and 2x raster assets; static composite `source/godot/Grimforge_2D_Lab_v0.2.0/ART_PREVIEW.jpg` is not an engine screenshot. No professional painting or final production quality claimed. D005/D007 motion gates still apply. Inspect at zoom, then assess in motion; art direction remains pending creator approval.
