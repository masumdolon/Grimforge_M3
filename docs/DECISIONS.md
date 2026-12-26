# Decision register
Append entries; never erase rejected or superseded decisions. Separate design status (locked/provisional/proposed/rejected/superseded) from implementation status (not started/implemented/reported verified/verified/creator accepted). These entries are migrated from M1/M2; no new implementation implied.

| ID | Status | Decision and rationale | Authority/source |
|---|---|---|---|
| D001 | Locked | Single satisfying stage/duel first, then content and procedural expansion. | M1 PROJECT, conversation |
| D002 | Locked | Preserve simulation/data/presentation separation, modular assets and equipment. | M1 PROJECT/SYSTEMS |
| D003 | Locked | Godot Standard/GDScript/Compatibility long term; browser is independent experiment. No silent migration. | M1 PROJECT |
| D004 | Superseded as current renderer | Earlier wide-camera pixel art was approved for initial direction; retain as historical reference. | M1 ART_STYLE |
| D005 | Rejected | Screenshot-cutout animation and simplified stand-ins do not meet motion target; sliding feet, stretching limbs and weak grips. | M1 conversation, ART_STYLE |
| D006 | Provisional | Elevated warm-lit dungeon reference selected for v0.3 experiment, final production pipeline undecided. | M1 PROJECT/ART_STYLE |
| D007 | Locked | Body-led medium-sword motion, coherent grip and planted feet; judge without effects before adding polish. | M1 ART_STYLE |
| D008 | Locked | Control, commitment, defense, stamina and special rules in PROJECT.md/SYSTEMS.md. | M1 PROJECT/SYSTEMS |
| D009 | Locked | Revised dual light/thrust, chain orbit/hook and lightning wave behavior; balance values adjustable. | M1 PROJECT/SYSTEMS |
| D010 | Provisional | Configurable attacker limits, balance values and camera defaults; creator playtest pending. | M1 PROGRESS |
| D011 | Locked | Hardware constraints, free-first workflow, simple guided collaboration and terminology rules. | M1 collaboration prompt; M3 discussion |
| D012 | Locked | M3 selective roles/context, source access, approval gates, versioning, QA and creator acceptance. | Creator approval 2026-12-26 |

New entry: ID, date, status, decision, reason, affected files, approval/evidence, supersedes ID (if any).

| D013 | Provisional experiment authorized 2026-12-26 | Compare stylized 3D and minimalist dark fantasy on the same v0.3 medium-sword baseline. Tactical-action hybrid is an exploration direction; no new timing/control values approved. | Creator request; `source/browser/art_trials_01/`. Both visual trials implemented and technically checked; creator acceptance pending. No superseded locked decisions. |

## Session 002 (2026-12-26)
| ID | Status | Decision and rationale | Authority / evidence |
|---|---|---|---|
| D014 | Trial authorized; not accepted | Native Godot 3D 1–5 enemy lab, stylized/minimal dark fantasy, Blender desired. Browser look/motion rejected. No production migration; Blender unavailable, procedural meshes substituted and disclosed. | Creator request; 3D lab v0.1.0 scope record. |
| D015 | Trial authorized; depth-lane choice superseded | Native 2D art/motion experiment with camera zoom and pan; 2D v0.1.0 depth lane was assistant's provisional interpretation, subsequently rejected. | Creator request and correction; 2D v0.1.0 scope record. |
| D016 | Trial authorized; implemented in source, acceptance pending | True 2D horizontal movement with jump/gravity, no depth lane, increased editable dodge and mature visual approach. Exact defaults, W/Up jump, no air dodge/double jump, flat floor and height checks are disclosed provisional design choices. Supersedes D015 depth lane only; protected browser D008 unchanged. | Creator correction; 2D v0.2.0 scope and tests. |
| D017 | Pending | No final art style/pipeline or balance acceptance. Creator playtest needed before further work. | Handoff, no latest feedback yet. |
