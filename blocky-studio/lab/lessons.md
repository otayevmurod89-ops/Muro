# Lessons

Read this file before every stage of every video and apply what it says. After each finished video, add at most five
new lessons at the top of "Open" (newest first). A lesson must name the thing to change (a file, a field, a number)
and the evidence. When a lesson has been built into the engine or a preset default, move it to "Built in".
Remove a lesson that turned out to be wrong, and say so in the report.

## Open

From "dracula-sunscreen" (2027-01-01):
- **See-through sheets (sunbeams):** Blender ignores `opacity`; put the faintness in the alpha of the picture and keep the picture pure white (a tint at low alpha turns green), colour it with `color`.
- **Black-and-white shots:** write "first-last" frame numbers to `out/<name>_dump.bw`; `look.sat = 0` only works in the browser preview.
- **A model's clip can carry it away** (the bat): hold the moving root node (`hold()` in dracula_shots.ts). Skin through jacket cuffs: slim the wrists (`drac()`).

From building the stone-age pieces (2026-12-13):
- **`lookOverrides.post` replaces the whole post group**, so a bloom-only override crashes the render (`post.grade` is undefined).
  To change bloom, copy the look's full `post` from `src/engine/looks/index.ts` and edit `bloom` inside it.
- **New engine pieces exist**: `cave` set (inside/outside), `mammoth` and `goose` effects, `scale` on characters, `tribe` crowd
  palette. They are untuned against the target; check them on the storyboard.

From the user's sound pack (2026-11-21):
- **Use the user's 18 labelled sounds in every video**, as `sfx/usage.md` says: pops and clicks on appearances and changes,
  whooshes on whips, risers ending on reveals (`lead` = the riser's length), `transition` on changes of place or time,
  `riser_fear` before the disaster, `money` on money. They are added to the rain, fire and crowd layers, not instead of them.

From the user's frame-by-frame review and round 3 (2026-11-21, final 75.3: measured 83.5, visual 56):
- **Faces must be alive in every shot** (the user). Nobody holds one expression: the speaker's mouth follows the words
  (`talk` on the actor), everyone blinks (automatic), expressions change on the meaningful word, eyes look at things
  (`look`). The generator adds a second expression to any actor left on one.
- **Walking and running must really travel** (the user). Give the actor `to` or `path`; attach what belongs to them
  with `follow` on the effect; move the camera with them. Keep crowds out of the walker's lane.
- **Crowds have faces and move** (the user): set `mood` to fit the beat and `walk` above 0 in street scenes.
- **Never put a table or prop between two characters and the camera side-on** (the user). Use over-the-shoulder,
  then a close-up, then a front two-shot with furniture low in the frame.
- **Day scenes need haze as well as a blue sky.** Keep fog density near 0.004 with a pale blue fog colour, and add
  bloom 0.3: a clean sky without haze reads flatter than the target.
- **Caption on the face:** in any close-up, keep the chin above 62 % of the frame height (the mop shot and Grandma's
  close-up failed). Check the last frame of each close-up.
- **Reviewer scores vary by about 4 points** between runs on similar pictures. Do not read a 2-point change as real;
  compare item by item.
- **Check a patch script saved its file.** An assertion half-way through a patch aborted before writing, and a
  20-minute render started on the old shots. Verify one changed line after every patch.

From "rain-liars" round 2 (2026-11-21, final 76.6: measured 84.1, visual 59):
- **A push-in on a close-up ends on a torso.** For close-ups use a push of 8 % at most (or a sideways drift only),
  so the last frame still holds the whole head. Check the LAST frame of each close-up, not the middle one.
- **The day act is the weak act.** `DAY_SUN` and `DAY_COOL` skies read as flat grey: give day scenes a blue sky with
  cumulus (`sky.top` bluer, `cloudCover` 0.35, brighter `cloudLight`), a warm key with visible shadows, and haze.
- **One street, one square, one kitchen is too few places for 2 minutes.** Plan at least six distinct locations and
  open each with a wide or high establishing shot; use one low angle for the threat.
- **The hero's saturated top looks pasted in at night.** Lower its saturation a step, or tint characters with the
  scene (lower hemisphere light, stronger coloured key) so they take the firelight.
- **White-outs:** cap bloom on shots with many flames (`post.bloom.strength` 0.35) and keep the lightning frame's
  exposure at 1.1.

From "rain-liars" (2026-11-20, final 74.4: measured 82.7, visual 55):
- **Too few sound effects** (the user, 2026-11-21: "very less sfx"). Hit and whoosh are not enough. Every video gets
  recorded sounds for what is on screen: fetch them with `scripts/sfx_fetch.py` and place them with `sfx` on the
  shots (rain-liars went from 17 sounds to 120: rain under every cloud, fire, pops, drips, thunder, crowd).
- **Close-ups show too much torso and crop the head.** Use camera target y 4.6-4.8 and distance 7.5-8.5 for a
  close-up, so the face sits in the upper-middle and the torso takes under half the frame.
- **Night flames blow out to white discs.** Keep `flame` size at 3 or less at night, or lower its burst and halo
  gain in `src/engine/vfx/index.ts`; add a `steam` puff above each as smoke.
- **Crowds stand in one flat row; sets are bare.** Use two or three crowd bands at different depths and at least two
  props in every shot longer than 1.5 s (kitchen and street especially).
- **Day and dusk scenes are flatly lit and skies are flat.** `DUSK_MAGENTA` needs cloud cover and a key from the
  camera side; always add the street fog override to `DAY_SUN`.
- **A resolved story ends in daylight, which flattens the arc score.** Grade the coda as late afternoon (lower
  exposure, warmer key) instead of full day.
- **A long video must be rendered with `--timeout=180000`**, and storyboards in batches of about 17 frames
  (`--frames=a-b`, then rename to three-digit numbers); frame files from short ranges get two-digit names.

Earlier:
- **Scenes are too still.** Both test videos measured a frame-to-frame change of 1.3–1.7 against the target's 9.6
  (QA category "camera", 48–49 of 100). In `story.json`: push in 15–25 % on every shot instead of 8–15 %; use more
  whip-ins on new subjects; put a crowd, a moving effect (embers, flames, fireballs, rain) or a second gesture in
  every shot longer than 1.5 s.
- **Frames are too empty.** Edge density 6–9 % against the target's 13.6 % (category "detail", 50–56). Stage shots with
  crowds, props and textured walls behind the subject; avoid framings that are mostly plain ground or sky.
- **Night shots run too warm.** Warmth in the last third was 2.8–3.0 times the first third; the target's is 1.7
  (category "arc", 51–66). For night shots add `lookOverrides` with a less saturated key light
  (`"color": "#ffd8c0"`) or a lower `post.grade.gain` red, and check the storyboard's colour score.
- **Cut more often.** By this tool's detector the target has 40 cuts per minute and a mean shot of 1.46 s. One shot
  per sentence is the minimum; add cuts on clause starts and punchline words.
- **Pauses.** The stand-in voice left a median pause of 0.56–0.58 s; the target's is 0.36 s. Ask the narrator to keep
  the gaps between sentences short.

## Built in

- **Scenes are too still / frames too empty** (first two tests): push-ins of 15-25 %, crowds and effects in every shot. Camera rose from 48 to 78 and detail from 50-56 to 75 on rain-liars. Now the default in the story helpers (`projects/rain-liars/make_story.py`).
- **Pauses too long:** `scripts/tighten_pauses.py` shortens them in the recording.

## stone-age-shoes (63.2)
- Scaled characters (scale 1.35) leave the frame top in walk/track shots: frame them with their own head height, not the default.
- A slow voice-over (154 wpm) stretches shots to 2.3 s; split long sentences into more shots to keep ~40 cuts/min.
- Camera motion was far below target (1.74 vs 9.62): default push-ins are too gentle for this target.

## rome-pizza (71.9: measured 71.8, visual 72)
- Long renders crash the headless browser (~frame 1490, heavy textured sets): render in 500-frame chunks with
  `--frames` and `--muted`, join with ffmpeg concat, then mux the mixed audio. Budget about 20 min per 500 frames
  for textured scenes, not 0.15 s per frame.
- Detail stays the weakest (57, edge density 8.4 % vs 13.6 %). Smooth plaster walls lowered it; keep busy surfaces
  (shutters, crowds, stalls, props) behind every close-up.
- Camera 66: push-ins of 0.3 helped (from 1.7 to 3.7 frame change) but the target is 9.6; add more whip-ins and
  tracking moves.
- Fast flying objects (the dough in "flew") vanish in motion blur with a close tracking camera: frame the object
  against sky from 10+ units away and keep the camera slower than the object.
- Narrator arms in the foreground ("bricks"): keep actors at least 7 units from the camera unless it is a close-up on them.

## viking-icecream (71.6: measured 72.7, visual 69)
- Render speed: one remotion process uses one core (software GL); a 500-frame chunk took 48 min. Split the remaining
  frames into 3 ranges and render them as 3 parallel processes (`--concurrency=1` each, about 3.4 GB RAM each),
  then concat: 2177 frames in 70 min instead of about 4 h.
- Over-the-shoulder shots: the near actor must be 10+ units from the camera, or their head fills half the frame.
- Low hero angles on tall characters (scale 1.3+): aim at 5.7 x scale and stand 10.5 x scale away, or the horns leave the frame.
- Steam puffs used as falling snow read as white balls: a proper snow-slide effect is needed for "snow fell off the roofs".
- Dusk at sea (WINTER_DUSK, key from behind the ships) is too dark: lift the fill on water shots.
- Camera stayed weakest (63) despite push 0.32 and whips; pacing 66 (1.94 s shots at 167 wpm). Split more sentences
  into two shots.

## pyramid-crane (73.5: measured 74.5, visual 71)
- Render: never one big process. Use 3 parallel processes (`--concurrency=2`), 300-frame chunks for light scenes and
  150-frame chunks for heavy ones (big crowds, water, fall shots), so each chunk finishes within 2 h. Concat with
  ffmpeg, then mux the mixed audio without `-shortest` (it dropped 5 frames).
- Cab close-ups: put the camera lower or move it back so the roof edge sits above the head, not across it.
- A water splash shown as one tall column looks glassy: use several smaller droplets and a short life.
- Pacing improved to 81 with one shot per clause (1.38 s mean); keep that.
- Detail and camera are still the weakest (62, 63): add busier backgrounds behind close-ups and stronger push-ins.

## dino-dentist (measured 75.8, visual 70)
- Giant creatures stand outside the clearing: keep every camera inside the clearing radius, or it lands inside a
  trunk or a dinosaur. Check the storyboard for frames that are one flat colour (camera inside a mesh).
- Dinosaur yaw: compute it with atan2 toward what they look at; yaw 0 faces +z.
- Dark interiors lit only by a flashlight: spot power 20-30, lamp sprite small, hemi fill ~1.0, or the teeth burn white.
- Render chunks under heavy load can time out at 183 s per frame: use --timeout=500000 for heavy scenes.
- Jungle looks are dark (luma 69 vs 101): lift exposure on JUNGLE_DAY next time.

### From dino-dentist v2
- Big creatures in the jungle: always pass `keepOut` zones (pos + path) to the set and keep the forest seed fixed across shots.
- Measure a creature's head span from a top-down render before placing a human near it; keep a 2-3 unit gap in front of the snout.
- Chunked renders: heavy jungle shots with several dinosaurs take ~1 h per 100 frames; budget for it and keep finished chunks on disk (a container restart only loses chunks in progress).

## pirate-coffee (measured 73.8 before the last fixes; see scores.csv)
- Render memory: one 1080x1920 galleon/ocean process holds ~3.4 GB. Four in parallel on a 16 GB machine made the
  browser lose its WebGL context: whole shots came out pure white or near black, with no error in the log. Run at
  most 3 parallel processes, and after every chunk scan its frames for mean luma > 235 or < 15
  (`chk_chunks.sh` pattern) before concatenating.
- Clip and face cues: in the generator, an int >= 0 is a WORD index. A local frame number must go through `AT(f)`,
  or the clip fires on some early word (the sailors were already lying down at the start of "slipped").
- `timeflash` near the camera whites out the frame: size 14 at 14 units = 0.4 s of pure white. Keep size <= 6, and
  for close cameras (< 6 units) size <= 2 with f0 a few frames before the cut so only the fade shows.
- The storyboard samples one middle frame per shot, so it misses flashes at shot starts and blocked cameras at the
  end of a move: also check the first frames and the 85 % frame of shots with vfx bursts or a long camera move.
- Climbing a mast: put the climber on the shrouds, facing inboard, with a deck camera tracking up beside them. On
  the mast itself they face it and only their back is visible.
- The loop ending (endHoldFrames 2) costs the sound category 50 points of its 5 % weight; keep it for retention.
- Arc 51: the story ran day -> café -> day -> night -> fog -> sunset; the target wants the last third darker and
  warmer than the first. Put the dusk and night beats later.

## caveman-barber (final 72.3: measured 72.9, visual 71)
- Firelit interiors: campfire point light power 45-60 in the cave (160+ burns every face orange-white), embers <= 14,
  and add a camera-side warm key (~1.3, no shadow) plus hemi 1.0, or faces with the fire behind them go black.
  Put the fire beside or behind the actors, never between the lens and a face.
- Colour 65 / luma 54: half the video in cave/night drags brightness far below the target (101). Next time lift
  night looks (exposure ~1.3, hemi 1.2) and keep at most a third of the runtime at night.
- A woolly mammoth at scale 0.75 is ~16 units long: cameras need 20+ units from its centre (or fov 32 at ~24) or
  they end up inside the fur. Give it its own keepOut zone in the jungle.
- Standing mirrors: the avatar faces its reflection, so the camera sees its back. Stage the mirror in the
  foreground at the frame edge with the character facing the camera 3/4 (yaw ~165 for a -z camera).
- Flying hair (hairBurst) aimed toward the lens covers faces with dark sticks: aim it sideways/away, <= 26 tufts.
- A container restart or context loss can leave a finished chunk with white/black runs AND wrong poses after
  them: when the scan flags a chunk, re-render the whole chunk, not only the flagged frames.
- Openverse may rate-limit for an hour: keep the synthesised fallbacks (scratch synth.py pattern) ready.

## dino-carwash (measured 70.3, visual 73)
- Yaw check before every storyboard: the narrator faces (sin yaw, cos yaw). The camera must sit on that side or
  the shot is the back of his hat. The first storyboard had 9 such shots.
- The strongest hook frame was the story's climax image staged in shot 1: creature's open jaws directly above a
  screaming narrator who faces the camera (T-rex "open" state at z+8 from its usual spot, camera low in front).
- lookOverrides replaces whole sub-objects: overriding post.exposure alone crashes (post.bloom undefined). Copy the
  full post block of the look and change the exposure there.
- Soap bubbles: MeshPhysical with iridescence, opacity ~0.16, envMapIntensity ~1.1; higher looks like white balls.
- Timeflash on a cut word still whites out 6 frames at size 3 near the lens; use size <= 2 or put it off-centre.
- Openverse 429 can last many hours: synthesise simple sounds (spray, squeeze) and map others to library sounds.

## pirate-swim (measured 71.3, visual 72)
- Open sea + daylight gives the target's brightness (luma 100) but low detail (49): add props on the water
  (rings, crates, gulls) or keep the ship's rigging in frame.
- Swimmers: rise -6.8 puts the chest at the openSea surface (y -5); swim rings at y -4.5. Yaw them toward the camera.
- The pirate "ocean" vfx inside a room only renders far from its centre; use poolEdge's own water plane instead.
- Fetched SFX can be the wrong sound with the right name ("whistle" came back as a machine): listen-check by name
  and duration, and synthesise simple ones (whistle, squeak, bubbles) when unsure.

## dino-extinct (69.3)
- F()/YAW() auto-facing fixed the back-to-camera fault: keep using them for every actor.
- A full-orange look (JUNGLE_DUSK + warm POST) over a third of the video drags colour to 57: keep the impact look for 2–3 shots, and cut back to a neutral/cool look between them.
- The night scene must be clearly darker (exposure ≤ 0.8, cool fill); check its storyboard luma against the day scene.
- Push-ins are too gentle (median change 2.4 vs 9.6): use stronger creep-in or a small move on every shot.
- Render of 1330 frames in 100-frame chunks with 3 processes took ~3 h 50 min; plan for it.

## dino-extinct-v2 (real glTF models)
- Real CC-BY glTF models (Objaverse/Sketchfab) look far better than procedural dinos: rigged T-rex with clip crossfades, rooster posed via bones, jungle trees/palms/ferns. Patch spec-gloss/unlit extensions to metal-rough before use. Credit authors in the description (public/models/credits.json).
- Heavy model scenes render ~3-5 min/frame for the impact shots. Render those ranges as PNG sequences (resumable), never with a `timeout` shorter than the real time: a 50-min timeout restarted a 65-min chunk forever.
- One-off render glitch (10 white + 4 black frames) appeared mid-chunk and was not reproducible: always scan chunk luma (>235 / <15) and re-render the flagged range.
- Orange/washed impact look came from additive GLOW sprites + evening tint + orange fog + backlit key. Keep GLOW <= 0.15 and front-light the hero.
- Camera score fell to 38: the real-model shots used slower push-ins and a long static "years" crane. Next time: stronger creep-in on every shot, keep establishing shots under 1.5 s.

## napoleon-phone (realistic "cinema" engine, src/cinema)
- Characters no longer need to be blocky: rigged CC-BY humans (Fuse/UE skeletons) posed by two-bone IK in metres, one code path for both rigs. Fuse heads have a real mouth, teeth and eyelids: `face.ts` builds jaw, blink, brow, smile shapes from geometry. Loose tooth pieces must be sorted by component, not by geodesic distance.
- Assemble people from parts: Napoleon = Napoleonic infantry body + Fuse head + scanned bicorne; uniforms are recoloured by painting 3D position into UV space.
- Crowds: ten baked steps of a 6.5k-triangle soldier, instanced (600+ soldiers cost under a second a frame).
- Rendering straight from a page with Playwright (no Remotion) takes about 0.65 s per 1080x1920 frame at 1.33x supersampling: a 36 s film in 12 minutes. Frames are files, so a stop loses nothing.
- Preview the whole film at 432x768 (3 minutes) and tile 6-10 frames per shot before the final render; check mouths, hands and frame edges at full size.
- ElevenLabs was down (query errors) for the whole session: Kokoro (local, free) gave a clean read at 190 wpm, with separate voices for the phone and for Napoleon.

## pisa-tower (second film in the realistic cinema engine)
- `people.ts` builds any Fuse-topology character from one call: the lips and chin sit at the same texture point on all of them, so faces, lip-sync and hands work without per-head tuning. Lower teeth = texture v < 0.9505.
- A character without a skeleton (the police officer) can borrow one: copy skin weights from the nearest vertex of a rigged body of the same pose.
- In 9:16 at 40-46 degrees, two or three people fit only with x within about 0.45 m and the camera 2.7 m or more away. Signs: 1 m wide at 4 m.
- Sky-only fill light turns dark clothes and shadows violet: lower the environment to 0.4-0.6 and add a warm frontal fill plus a hemisphere light.
- Tears: flat, translucent drops (opacity 0.4, squashed in depth). Round opaque ones look like pebbles.
- A prop the viewer can read (parchment "TOWER FIXER") tells the twist better than a phone seen from behind.
- Patch scripts: stop on the first failed match, and re-render only after the patch reports success.

## newton-apple and trojan-horse
- One memory limit covers everything: a second render beside a 4-worker Full HD render got it killed. Final render alone; previews with one worker.
- Each film gets its own page folder (`LAB=.lab_<name>`), so a new bundle never changes a running render. Do not touch models a running render uses.
- Show a prop from its readable side: the wooden horse from the front looked like a cross, in profile it is a horse at once.
- Dyed clothes: remove the colour from the texture (`undyed`) and tint it; multiplying a dark cloth only makes it darker.
- Captions sit at 64-71 % of the height: seated people and people in front of tall things need the camera aimed lower so the face stays above.
- A joke needs a readable cue on screen (light bulb, ticket, stars, ACHOO).

## santa-lesson and pompeii-weather
- 26 to 28 s, 17 or 18 shots. The last second carries a card with the next film and SUBSCRIBE.
- Never write `//` comments inside one-line code: everything after them is dead, silently. The volcano erupted next to the camera because of one.
- A frame-to-frame jump list that is empty (apart from flashes) is the goal; every entry must be explained by looking at the frames.
- Characters without animation can still gallop: turn the named leg bones about the world side axis (`reindeer().run`).
- Snow on models: use the true surface slope from screen derivatives (`capped`), not the normal map, or roofs look like salt and pepper.
- The word check caught the last joke buried under sounds (5 of 85 words lost). No low rumble or big hit under a punchline: check that the final mix gives 0 interpolated words.

## columbus-gps
- After a camera or colour change delete every old frame of that shot, the test frames too: three old frames at the start of the hook made a visible jump. The jump scan found it; run it before sending.
- Limit the sound at 192 kHz: at 48 kHz splashes went past the limiter up to 0 dBFS.

## samurai-vending
- A prop held in the fingers belongs at the rig's fingertips (`rig.point`), never at a guessed place: a coin hung in the air beside the hand.
- A hand target close to the shoulder with the fingers turned away bends the arm like rubber. Raise the hand in front of the chest, fingers up, and look at every arm at full size.
- Plain boxes must not be subdivided (they turn into octagons): `bl_render.py` leaves meshes of 12 triangles or fewer alone.
- Indoor scenes need their own light test in Blender; a ceiling in front of the doorway shuts the sun out.
- Render time is also bookkeeping: 70,000 loose tree parts cost 230 s a frame. `scatter` now joins a model's parts by material and `bl_render.py` leaves unmoved objects alone (266 s -> 33 s, same picture). Look at the first FRAME times of every new film.

## spartan-gym
- Blender rounds a plain short cylinder into a ball (a jar lid became a sphere). Build cylinders with `cyl` in `spartan_shots.ts`: tight edge loops keep the rim.
- A kick, a throw or a fall needs a three-quarter camera: from the front the prop hid the leg.
- Fists with fingers curled past 1.2 look like rings in close-up; an open hand reads better.
- Glass over pickles or ink: opacity 0.07, otherwise it turns to milk.
## moon-vacuum
- Hands on a shaft: use `grab`/`sweep` in `vacuum_shots.ts`. They compute the wrist from a point on the shaft, so the fingers close on it. Hand-typed wrists always missed the broom.
- A small soil texture repeats as a grid on far hills: give the distance its own ground with a 17 m grain.
- A fine patch (footprint) on a coarse ground: flatten the ground noise there and sink a hole under the patch, or its square edge shows.
- `astronaut()` puts the Sketchfab astronaut on our own rig by renaming the joints; any T-pose model in centimetres can be used this way.
- A test frame reuses an old PNG in `out/t_n6/r_*`: delete it before every new test.

## colosseum-parking
- A building the camera stands close to is worth building from real geometry (`colosseum` in `parking_shots.ts`: one bay with a true arch, repeated on the oval). A downloaded building is only good from afar.
- Parts of neighbouring pieces that overlap in the same plane turn black in Blender: give every second piece a slightly different height (1.0025).
- The `lblock` stone texture is orange by itself: `pale()` makes it travertine. Dark rooms need a faint glow of their own, or they are pure black.
- `tiger` has real clips (Walk, Idle_Lie Prone, Howl, Attack, Eat, Run); `car(c, true)` is a small car with an open roof that people and animals can look out of.
- A held shaft: wrist plus 8 cm along the fingers and 5.6 cm out of the palm, palm facing the shaft sideways.

## viking-reviews
- Fire from plain layered shapes looks like paper lanterns in Blender. Use `fires` in `viking_shots.ts`: 16 noise pictures of one flame that loop, on upright planes; colour (1.3, 1.15, 0.3), otherwise it turns pink.
- A skinned prop (the helmet) cannot be cloned with `clone(true)`: take its geometry into a plain mesh.
- The cast's tunics are wider than the bind-pose joints suggest: a collar needs 29 cm at the shoulders for `mason1`.
- Outdoors Blender keeps only the shadow-casting sun. A wall facing away from it is black: turn the sun, a second light does nothing.
- `longship`: 24 m, deck 1.56 m above the keel; `ship(c, oars, sail, bare)` hides oars, sail and rigging.
- (Sparta) Hands that hold a board: look at the board's edge at full size. A fingertip came through it and was only found in the finished film; keep the wrists 2 cm behind the board.

## New style from 2027-01-02 (the viewer's own words: "it talks like a robot, is hard to follow, starts in the middle of the story, looks unprofessional")
- Voice: ElevenLabs `eleven_v4` with audio tags, one take per speaker, cut together with `toolbox/voice_cut.py` (rows in `projects/<p>/voice/cut.json`, tempo about 1.09). Narrator Liam, others by role. A film costs about 1,100 credits; check the balance first, never repeat a take.
- Story before jokes: who is this and what is the problem, what do I bring, what goes wrong, how does it grow, how does it end. Every sentence follows from the one before ("so", "but", "and of course"). No fun fact in the middle: it goes into the caption.
- Full sentences with time to understand them, about 125 words in 48 seconds. The last words ask the viewer directly.
- Every voice has one face, and the listener knows who it is before the double meaning starts.

## knight-bubblewrap
- `wrap(f, lu, lv, pitch)` in `bubble_shots.ts` lays bubbles over any surface; `tent`, `SWING`, `pops` (comic words), `HOLD2` with `inHands` (a sheet under both hands) can be used again.

## viking-reviews and dracula-sunscreen, second version
- The hook shows the problem in motion: somebody runs towards the camera with the trouble behind him.
- `toolbox/take_times.py` writes exact word times from the voice service's own times (`voice/times.json`, `voice/report.txt`); the aligner was up to 0.6 s early at the start of a line.
- `post` (a board on a post), `fan` (a villager with a sign), `sack` and `village` in `viking_shots.ts` can be used again.
