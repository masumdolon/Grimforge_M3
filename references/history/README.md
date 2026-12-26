# Grimforge: two locally animated reference studies

Two five-second sequences made locally from the two supplied reference images. No Runway generation, paid service, remote model, or downloaded art was used in this rendering pass.

## Watch
- `Grimforge_Painterly_Reference_Animation.mp4`: first reference, painterly dungeon treatment.
- `Grimforge_Pixel_Reference_Animation.mp4`: second reference, atmospheric pixel treatment.
- `Grimforge_Two_References_Comparison.mp4`: synchronized horizontal comparison, with one shared soundtrack.

Individual clips: 1280 x 720, 30 frames per second, 150 frames, exactly 5 seconds, H.264 video and AAC audio.

## Shared choreography
0.00-0.87: enemy anticipation and planted guard.
0.87-1.45: committed enemy slash and low lateral dodge.
1.45-2.14: re-engagement and second attack anticipation.
2.14-2.65: blade contact, parry sparks and brief impact hold.
2.65-3.80: committed finishing thrust and weapon withdrawal.
3.80-5.00: opponent collapses and player returns to guard.

## Method and limits
These are reference-derived, layered 2D cutout animations, not newly modeled 3D footage and not a playable implementation. Heads, torsos, cloaks, upper/lower limbs, hands and weapons are independently posed. Floor patches remove the original static combatants; weapon trails, local lighting, impact particles, shadows, camera impulses and synthesized sound are added locally. The movement shares the same choreography, but the bodies and proportions differ between references.

The method preserves much of the supplied artwork but cannot recover unseen body surfaces or produce fully natural volumetric motion from one still image. Some background reconstruction and cutout deformation remain visible. These clips are visual experiments, not production-ready assets or evidence that this rendering quality is implemented in Godot.

The supplied reference images and extracted layers remain derivative of the supplied artwork. Production/distribution rights have not been established. Project architecture and the existing browser prototype are unchanged. Neither style is marked as approved by the user.

## Source
`source/animate_reference_duels.py` is the complete renderer. Its two `reference_*.webp` inputs are included, along with extracted layers and the original synthesized soundtrack. No font files are distributed. The renderer uses a system DejaVu Sans Mono font for labels; replace the two font paths with a locally installed font on a different operating system.

Requirements: Python 3, NumPy, Pillow, OpenCV, ffmpeg. Run:

    python animate_reference_duels.py --style both

Preview stills only:

    python animate_reference_duels.py --style both --preview

The `output` and `layers` folders are created automatically. The script rebuilds the two individual clips. The comparison was assembled with ffmpeg's hstack filter.
