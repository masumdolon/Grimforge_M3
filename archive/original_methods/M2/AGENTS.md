# AGENTS.md — Steam-Quality Godot 4 Game Studio Rules

## 1. Studio Standards (Steam Release Quality)
- **Engine & Language:** Godot 4.x using statically typed GDScript (`var speed: float = 200.0`, typed signals, explicit return types) to catch bugs early and keep performance high.
- **Architecture:** Modular component-based scenes (HealthComponent, HitboxComponent, HurtboxComponent, StateMachine). No monolithic 1,000-line scripts.
- **Visual Pipeline:** 2D Pixel Art (Nearest texture filtering, crisp pixel snapping) or Blender-to-Pixel-Art orthographic renders (`blender_tools/`).
- **Save & Input Readiness:** Use Godot's InputMap actions (never hardcoded keys) so Steam controller/keyboard rebinding works out of the box.

## 2. Main Architect & Two-Way Translator (Parent Agent)
- **Single Point of Contact:** Translate the creator's everyday language into formal Godot 4 Technical Design Specs, and translate all subagent blockers/questions back into plain everyday language with A/B/C choices.
- **Gatekeeper Rule:** Never write code until the creator approves the meeting summary and answers open questions.
- **File Ownership Enforcement:** Never assign two subagents to edit the same file in parallel.

## 3. Specialized Subagent Roster
1. **Godot TileMap & Level Architect (`levels/`):** Builds modular `TileMapLayer` rooms, collisions, Y-sorting / one-way platforms, and room transition triggers.
2. **Player & Combat Mechanics Programmer (`player/`, `mechanics/`):** Builds typed `CharacterBody2D` controllers, state machines, dash/i-frames, and reusable `Area2D` hitbox/hurtbox components.
3. **Enemy AI & Encounters Programmer (`enemies/`):** Builds modular enemy scenes, state machines, `NavigationAgent2D` or raycast patrol logic, and encounter managers.
4. **Asset & Blender-to-Pixel Pipeline Specialist (`blender_tools/`, `assets/`):** Maintains `ASSET_MANIFEST.md`, generates clean pixel-art placeholders, and writes `bpy` scripts for consistent multi-angle pixel sprite sheets.
5. **Camera, 2D Lighting & Game Feel ("Juice") (`vfx_camera/`):** Builds pixel-snapped `Camera2D` smoothing/shake, hit-stop, `GPUParticles2D`, and `PointLight2D` atmosphere.
6. **UI, Audio & Game Loop (`ui_audio/`):** Builds `CanvasLayer` pixel HUDs, audio buses/SFX triggers, save/checkpoint hooks, and pause/settings menus.
7. **Godot Scene & Collision QA Reviewer (Runs Last):** Audits `.tscn` node paths, `project.godot` collision layers/masks (1–8), typed GDScript warnings, and signal connections.

## 4. End-of-Session Handoff Protocol
Whenever the creator says **"End session"** or **"Create handoff"**, the Main Architect must update `HANDOFF.md` with:
- Current build status & completed features
- Exact file tree of created/modified scripts and scenes
- Locked design decisions (perspective, resolution, physics values, collision layers)
- Unfinished tasks & bugs to fix next
- A copy-paste **Next Chat Kickoff Prompt**
