# Asset and reference register
No actual images, models, audio, videos or source assets supplied for M3 setup. Do not confuse these expected items with files present.

| Item | Proposed location | Status / use |
|---|---|---|
| Current_Lantern_Vault_Target.webp | references/current/ | Missing; selected inspiration only, not production asset or license |
| Actual_v03_Preview.png | references/current/ | Missing; actual delivered prototype preview per notes |
| Earlier wide preview and rejected studies | references/history/ or external backup | Missing; historical only |
| Generated WebGL geometry/textures | source/browser/ (original layout) | Missing here; reportedly generated in code, not standalone assets |
| Production assets | assets/ | Not established |

Keep active runtime assets in the location required by their actual source project (e.g. Godot res:// within source/godot/); do not move them blindly to this root assets folder. Root assets/ is for reusable masters and approved exports not yet integrated. Record source, creator/license, allowed use, dimensions/scale, attachment points, animation requirements, version and exact consuming path. Do not use unlicensed inspiration as a release asset. Preserve current vs historical references and user approval.

## Verified M3 Art Trial 01 assets
Actual browser source and v0.3 HTML exist under `references/history/Grimforge_Stage_01_v03/` in supplied repository snapshot e5246820. Original reference media remains historical. New trial assets under `source/browser/art_trials_01/assets/{stylized,minimal}/`: player.glb, enemy.glb, sword.glb, floor.glb, wall.glb, lighting.json, asset_sheet.png, manifest.json. Per-style manifests provide sizes/triangle counts and provenance. No external art imported. Static exported meshes are inspection samples; browser procedural rig, materials and lighting remain authoritative for the trial. No production rig or Godot import verified.
