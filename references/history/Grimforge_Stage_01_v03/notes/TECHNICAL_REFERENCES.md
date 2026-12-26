# Technical references

The v0.3 prototype uses browser-native WebGL1, Canvas2D for generated textures/HUD, Web Audio for optional synthesized sounds, Pointer Events, local storage with failure handling, and Blob-based JSON downloads. There are no downloaded runtime libraries or third-party assets. See source comments and tests for implemented contracts.

The retained v0.2 source supplied by the user is the basis of data, tuning, simulation and UI. The user's uploaded dungeon screenshot is a visual direction only; it is not embedded as a textured backdrop or character asset. Its production/licensing status is not established, so no ownership or reuse license is claimed.

Use current official browser/Godot documentation when porting; no current Godot version or native export was verified here.
