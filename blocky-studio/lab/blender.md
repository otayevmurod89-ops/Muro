# Blender path (from 12-24, after the user asked for 4K and Zack D Films quality)
- `bpy` comes from PyPI (`uv venv -p 3.13`, `uv pip install bpy pillow`). three.js still moves the scene; `scripts/blender_dump.js` writes it frame by frame, `scripts/bl_render.py` renders it with Cycles, `scripts/grade4k.py` grades, upscales to 2160x3840 and lays the captions on at true 4K. Whole film: `scripts/night.sh <lab> <name> <exposure>`.
- Rendered at 1080x1920, 10 samples and denoised: about 30 s a frame on 4 cores, 6 to 7 h a film. The 4K file is an upscale with 4K captions, never call it native 4K.
- The light tree is off: a third faster with two or three lamps.
- Never name a script like a Blender add-on (`cycles.py` broke Blender).
- Custom shaders do not cross over. Tag the material: `userData.bl = {kind: "mountain" | "snow" | "soot" | "beam"}` and draw it again in `bl_render.py`.
- Smoke is a crowd of displaced balls, clear at the rim. Small additive sprites are skipped; the lamp itself lights the scene.
- LOOK AT EVERY FACE AT FULL SIZE. For five films the lips of the two bearded men were dragged into their necks (the jaw code took the whole light face for a tooth) and I missed it in small tiles.
- Hide the body under clothes, or it pokes through sleeves and hems.
