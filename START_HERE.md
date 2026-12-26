# Grimforge M3 — Windows setup and daily guide

## 1. First setup (do once)
1. Download the M3 ZIP. In File Explorer, go to Documents (or an authorized drive with enough space). Create a folder called Grimforge_Workspace. Inside it create Backups and Incoming.
2. Right-click the downloaded ZIP → Extract All. Extract into Grimforge_Workspace. You should see a single Grimforge_M3 folder with AGENTS.md, PROJECT.md, HANDOFF.md and this guide directly inside. If an extra duplicate folder is created, use the inner one as your working root. Do not merge this into an existing release or delete your old downloads.
3. Open your old v0.3 complete source ZIP (Grimforge_Stage_01_v03_Complete.zip, or the full handoff package containing that release). Extract separately into Incoming first. Locate the actual v0.3 release containing the HTML, source/, build.py, tests/ and documentation. Copy that release intact into Grimforge_M3\source\browser. Keep original folder structure, including runtime assets. Do not copy the entire old handoff over the M3 root. Keep any earlier builds in Backups. If the HTML is a separate original download, copy it into the browser release folder without replacing a different version. If the release is missing, stop before source edits and recover it from your own downloads or original chat.
4. Copy the selected reference and actual preview into references\current. Earlier studies go into references\history or Backups. Do not create fake replacements. Record actual paths in docs\ASSET_MANIFEST.md. In HANDOFF.md replace the missing-source note only after checking files and version. You can ask the AI to inspect the copied package and update that note. Do not claim tests were rerun.
5. Right-click the active Grimforge_M3 folder → Compress to ZIP (Windows 11) or Send to → Compressed (zipped) folder (Windows 10). Move the ZIP into Backups, name it Grimforge_v0.3.0_M3_setup_2026-12-26.zip (or actual date/version). This is a setup snapshot, not a newly accepted release.
6. Open the existing HTML, select Low graphics if needed, click Start baseline duel. Record feedback about motion, readability and performance separately from balance. Do not install Blender, Godot plugins or new paid tools for this step.

## 2. Folder map
Suggested layout (you can use D: if available; do not assume it exists):
```
Documents\Grimforge_Workspace\
  Grimforge_M3\             <- only active working root
    AGENTS.md                 <- permanent collaboration rules
    PROJECT.md                <- confirmed vision, hardware
    HANDOFF.md                <- current version/status/next step
    START_HERE.md             <- this guide
    docs\                   <- art, systems, decisions, tests, manifest
    prompts\                <- start, resume, finish instructions
    source\browser\        <- intact latest browser release
    source\godot\          <- reserved for approved future project
    assets\                 <- reusable asset masters
    references\current\    <- selected reference + actual preview
    references\history\    <- rejected/older concepts
    tests\                  <- manual/cross-project QA evidence
    archive\                <- session records + original methods
  Backups\                  <- full versioned snapshots, never edit
  Incoming\                 <- downloads and staging before integration
```
Do not open a project from inside a ZIP. Enable file extensions in Explorer (View → File name extensions, or View → Show → File name extensions). Open .md/.txt using Notepad or your preferred editor; keep the extension when saving. No coding knowledge or Git required for setup.

## 3. Start a new chat (repeat each session)
1. Confirm which active version you are using. If another device/model made changes, transfer and integrate those first.
2. If the AI has verified access to the active folder/repository, give it the path and paste prompts\NEW_CHAT.txt. A local path alone is not access in an ordinary chat.
3. Otherwise create a compact session ZIP: open Grimforge_M3, Ctrl-click AGENTS.md, PROJECT.md, HANDOFF.md, docs, prompts, source, assets, tests and references (only current/relevant references; omit history). Right-click selected items → Send to → Compressed (zipped) folder / Compress to ZIP. Move resulting ZIP to Incoming and rename e.g. Grimforge_v0.3.0_session001_input.zip. If references/history is large, stage a copy of only references/current first, preserving relative paths. Exclude archive, backups, unrelated files, credentials, generated caches and large old media. Do not remove needed runtime dependencies. For a large project, provide the three core docs plus task-relevant source/dependencies/tests on request, instead of uploading everything; verify access before edits.
4. Upload the ZIP and paste NEW_CHAT.txt. If ZIP inspection is unavailable, upload the three core docs individually and the exact relevant extracted source/docs/tests requested; never let the AI guess. For a planning-only chat the core docs can suffice. No need to upload full conversation or old concept videos every time.
5. Describe one task in ordinary language. Confirm the proposed scope for important changes. Ask for a playable build or exact replacement files and test steps. The architect selects roles; no need to separately prompt every specialist.

## 4. Apply AI changes safely (each build)
1. Save incoming package in Incoming; do not extract over the working root. Close running editors/prototype. Make a full backup of current active root before edits, with source version and date.
2. Extract into a staging folder in Incoming. Read the delivery note: is this a complete workspace, complete browser release, or a patch? Confirm base version and changed paths. If unclear, ask for clarification before copying.
3. Complete workspace: move old working root into a dated backup and move staged replacement into its place only after verifying it includes all needed files. Preserve local archive and assets if explicitly excluded; do not delete them. Complete browser release: replace only the browser release folder, keeping M3 root docs and unrelated folders. Patch: copy only specified changed files to exact matching relative paths, after backing up; do not delete files unless you approved deletion. Apply documentation updates too. If base version differs, do not apply; have architect reconcile first.
4. Open the new playable build, follow the test instructions, and check previously working features. Record candidate vs accepted in HANDOFF. Keep prior accepted version. If it fails, keep the candidate separately and restore the complete last known-good snapshot, not mixed files.

## 5. End session (repeat)
Say Prepare handoff. AI follows prompts\END_SESSION.txt and returns updated files/package with exact paths, test evidence, blockers and next step. Save these in Incoming and apply using Step 4. If documentation-only, replace only changed docs; source version stays same. Store session summary in archive\sessions. Save a full snapshot in Backups at milestones or before risky edits. You need not manually edit all notes; the AI prepares the updates, you verify and copy. Never assume the assistant has written directly to your PC.

## 6. Move between office and desktop / switch AI model
Use one active writer. Close the project, create a complete dated ZIP and transfer through an authorized method. On second PC back up its old copy, extract and verify source version before editing. When returning, transfer the newer complete package; don't merge two independently edited versions. For another AI, use same core docs and current source version. If only requesting review, send relevant files and mark read-only. Architect integrates changes after reviewing and testing. Respect workplace permissions; avoid uploading secrets or unrelated files. Do not assume auto-sync or agent memory.

## 7. Backup naming and maintenance
Examples: Grimforge_v0.3.0_setup_2026-12-26.zip; Grimforge_v0.3.1_candidate1_session002.zip; Grimforge_v0.3.1_accepted_YYYY-MM-DD.zip (only after your acceptance). Keep latest known-good snapshot and important milestones; clean redundant candidates only after verification and approval. Keep backups outside the active root to avoid recursively packaging them. A separate authorized drive/storage copy protects against PC failure. Git can be added later for smaller changes and rollback; not necessary now.

## First actual development step
After restoring the source, open v0.3 on the office laptop and start baseline duel. Give feedback before requesting a new feature. The M3 framework alone is not a playable build.
