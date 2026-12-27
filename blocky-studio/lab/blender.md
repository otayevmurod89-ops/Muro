# Blender path (from 12-24, after the user asked for 4K and Zack D Films quality)
- `bpy` comes from PyPI (`uv venv -p 3.13`, `uv pip install bpy pillow`). three.js still moves the scene; `scripts/blender_dump.js` writes it frame by frame, `scripts/bl_render.py` renders it with Cycles, `scripts/grade4k.py` grades, upscales to 2160x3840 and lays the captions on at true 4K. Whole film: `scripts/night.sh <lab> <name> <exposure>`.
- Rendered at 1080x1920, 10 samples and denoised: about 30 s a frame on 4 cores, 6 to 7 h a film. The 4K file is an upscale with 4K captions, never call it native 4K.
- The light tree is off: a third faster with two or three lamps.
- Never name a script like a Blender add-on (`cycles.py` broke Blender).
- Custom shaders do not cross over. Tag the material: `userData.bl = {kind: "mountain" | "snow" | "soot" | "beam"}` and draw it again in `bl_render.py`.
- Smoke is a crowd of displaced balls, clear at the rim. Small additive sprites are skipped; the lamp itself lights the scene.
- LOOK AT EVERY FACE AT FULL SIZE. For five films the lips of the two bearded men were dragged into their necks (the jaw code took the whole light face for a tooth) and I missed it in small tiles.
- Hide the body under clothes, or it pokes through sleeves and hems.
- Sun and sky (user rule 12-25): `look.sky` names a photographed sky in `public/cinema/sky`; its sun is taken out and one hard lamp (0.6 degrees, 5.2) stands in its place, no fill lamps. `look.sun` puts the sun in the picture (a real disc with glare), `look.fill` lifts the shade, `look.ev` shifts exposure. Never draw a sun icon in a sky.
- Vesuvius is the real one: `public/cinema/terrain/vesuvius.npz` (elevation, AWS Terrain Tiles) with Sentinel-2 colours, towns painted out, 60,000 trees. For other places change the coordinates in `toolbox/terrain/get.py` and `build.py`. Credit: "Contains modified Copernicus Sentinel data 2023" and "Terrain Tiles, Mapzen/AWS".
- People get one level of subdivision; skin roughness 0.44, saturation 1.1. More made faces red.
- One render process needs 7 to 9 GB: never two at once at full size.

## Seats and hands (found on 2026-12-24 in the finished Santa frames)
- Measure the seat before anyone sits: cast rays down on the real model (top of the bench, floor, inner walls, backrest) and place hips = seat top + 0.10 m. The first render had Santa's thighs buried in the bench and a foot through the side of the sleigh.
- Long tunics fold into a spike over bent legs: `santa(true)` is the seated version without the skirt.
- Whatever is held must touch both hands: a sign has a hand on each edge, reins start in the fists, a closed fist needs `thumb: 1.9`.
- Look at finished shots while the film is still rendering, not after it.

## Nothing floats (test board before every long render)
- Render one frame of EVERY shot (`sbt1`, about 5 min for 8 frames) and look at it before the long render, never after.
- Signs stand on posts or are held by both hands with the fingers visible on the front edge. Hands sit just outside the sign's width.
- Buildings: check the contact line with the ground, not only the look. The temple model hung 1.3 m in the air because its lowest point was hanging leaves.
- `S.xmas` instead of the raw tree: gold star, no smeary tinsel, no toys under the lowest branches.
- Two umbrellas, trees or roofs side by side must not cut into each other.
- Cards at the top must not cover a head at the END of a push-in: test the last frame of the shot too.

## When the machine is slow (measured 2026-12-25)
- After a container restart the same frames took twice as long (host speed, not our settings). Compare with an earlier log per frame before planning the day.
- Nearly all the time is path tracing, linear in samples: 900x1600 took 47 s at 10 samples, 16 s at 4. After denoising, 4 and 10 look almost the same (mean difference 1.8 of 255). Use **4 or 5 samples** unless there is time to spare.
- Fewer bounces, other samplers, static BVH, no tiles: no real gain. A cheaper denoiser: 4 s at most.
- The container seems to stop when the session is idle and no background task is waiting (2026-12-25: render stood still from 03:42 to 04:21, right after the waiter ended). While a render runs, always leave one background waiter alive (max 2 h each) and start the next one when it ends.

## Free material and model sources that work here (2026-12-25)
- CC0 textures: 872 Poly Haven materials at 1k (`<name>/<name>_diff_1k.jpg`, `_nor_gl_1k.jpg`, `_rough_1k.jpg`) in the Hugging Face dataset `hanshuo123i/polyhaven-textures-1k`.
- Real monuments: cut single pieces out of a photogrammetry scan (drop the ground by height, take connected parts, close the foot, box-map a clean rock texture so the old baked sunlight is gone). The Stonehenge film uses the seven real stones this way (`sarsens.glb`).
- Rigged models whose joints have helper nodes between them (`*_scaleCompensation`) need `rooted()` from `mona_cast.ts`, or hands stay behind in the air.
- Check the soles: a model whose shoes start above y = 0 floats (Newton: 4.5 cm).

### Bugs found late (check these on the test board, at full size)
- Bright MeshBasic colours turn pale: embers need about (1.5, 0.13, 0), not (7, 2.2, 0.5). Small streaks along the flight path, never round dots.
- A glow sprite becomes a visible disc. Put a point light there instead.
- Smoke has to start inside the crater, narrow, and widen upwards.
- Sitting people: straight legs (`footL z` about 0.95 with hips at -0.79), otherwise the knees go under the floor.
- Look at frame 1 full size before the long render: it is the hook.

- **Watch the transitions, not only the poses** (Pompeii, 12-25): a prop placed "between the hands" floats while the hands are still at rest (start the shot already holding it); a hand that lets go of a page must swing out sideways, not through it; a flat sea shows inside an open boat (add `deck()`); people on the time machine stand on the pad by raycast, never a guessed height; a crown must be on the head or in the hands, never in the air. View frames every 2-3 within the first second of each shot.
- **Indoor scenes** (Mona Lisa, 12-25): raw frames came out at a third of the wanted light. Use `ev: 1.35`, one neutral fill from the camera side and one near the ceiling, and calm a red floor (tint it 0.62/0.86/0.92), or the white walls turn brown. Small sprites (dust, spray) are now gaussian wisps with noise; keep them off flat surfaces (`wall` in `spray`), or a disc edge shows where they cut in.
- Memory: a crowd of dense people needs `SUBMAX` (120k polygons smoothed per shot); without it the Louvre crowd was killed at 14.5 GB.
- Cut-out leaves and grass (alphaTest) get no haze on their transparent holes: it piled up layer by layer and far trees looked snowy. A flash or glow drawn in 2D must be projected from the 3D prop (phone), never placed by eye.
- A fist round a handle needs thumb 1.9: at 1.2 one finger hangs loose under the stick (seen on the banner, at full size only).
- Hanging or swinging things need clearance at BOTH ends of the swing: a robe swung into the stone and left a red scrap on its face (Stonehenge, 12-26). Look at 6 frames across the swing, not one.
- Denoiser prefilter ACCURATE (12-26): clean outlines and sharper texture for 10 % more time; FAST left speckle on far stone and thin sticks.
- Fuse heads without a separate lash mesh hide lash cards in the body mesh: cut them out with alphaTest (people.ts), or every such face wears black plates round the eyes. For a still with shut eyes use shutEyes() + blink 1.2.
- A mesh whose points move by hand every frame (a turning neck, water ripples) needs `userData.dyn = true`, or Blender keeps its first shape for the whole shot. Compare two frames of the same shot, not only one.
- Full renders: `night.sh <lab> <name> <expo> 1440 2560 5`. 900x1600 looks soft after enlarging: the owner saw it at once.
- Memory: at 1440x2560 a shot with SUBMAX 120000 needs 14 GB and is killed. 40000 to 60000 takes 6 GB and looks the same. night.sh tries smaller values by itself.
