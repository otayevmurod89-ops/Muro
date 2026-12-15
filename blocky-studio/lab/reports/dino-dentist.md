# dino-dentist: I OPENED A DENTIST OFFICE FOR DINOSAURS...

Measured score **75.8** (best so far), visual 70 (main session review, no sub-agent). 52 shots, 76.7 s, 2302 frames.

| Category | Score |
|---|---|
| sound | 50 |
| detail | 60 |
| camera | 64 |
| colour | 65 |
| arc | 85 |
| pacing | 91 |
| narration | 95 |
| captions | 97 |

Checks: captions exact on 229/234 switches; every cut on its frame except the last whip (-3); 2302/2302 frames.

New engine work: smooth lofted dinosaurs (`vfx/dino.ts`: T-rex, Triceratops and baby, sauropod; scale normal maps,
countershading, glossy eyes with slit pupils, clearcoat teeth, poses), a jungle set (`sets/jungle.ts`: buttressed giant
trees, vines, ferns, haze, a volcano, dusk variant), dental props (`vfx/dental.ts`: chair, X-ray, time flash, lollipop
bag, flashlight beam, mouth interior). Synthesised sounds added to the library: roar, drill, jungle_amb.

Weak spots seen: in "her mouth snapped shut" and "pop" the T-rex is partly out of frame; the inside-mouth shots are
readable but plain (cone teeth, flat tongue); museum scientists half hidden by the pedestal; jungle frames are darker
than the target (mean luma 69 vs 101).

Render: 3 parallel processes, 150-frame chunks; the container restarted once (finished chunks survived on disk);
two chunks timed out at 183 s per frame under load and were redone in 75-frame pieces with --concurrency=1 and
--timeout=500000.

## v2 (bug-fix re-render)
Measured 75.1 (v1 75.8), visual 76 (v1 70). Fixes from the user's review of v1:
- Dinosaurs no longer stand inside trees: `jungle` takes `keepOut` circles (computed in make_story.py from each dino's pos, yaw, scale and path) and uses one fixed seed, so the forest is the same in every shot.
- The narrator no longer merges into the T-rex head: he stands in front of the snout (z -8.5 / -5 instead of inside the head's span z -23..-12).
- T-rex fully in frame on "snapped shut" and "pop" (wider cameras from the side/front).
- Every shot started with a 5-frame pose jerk from idle: `statePose` now starts on the first key's pose.
- Jungle looks brighter (JUNGLE_DAY exposure 1.2, hemi 1.7, key 3.6).
- Inside of the mouth rebuilt: wet clearcoat tissue with bump maps, recurved blade teeth with root-to-tip colour, continuous gum ridges, palate ridges.
- Museum: scientists placed beside the skull and the camera reframed.
- Real CC0 recordings for the roar, drill and jungle ambience replace the synthesised ones.
