# pyramid-crane: I DROPPED A CRANE ON THE PYRAMIDS...

Final score **73.5** (measured 74.5, visual 71, reviewed by the main session, no sub-agent). 59 shots, 79.8 s, 2393 frames.

| Category | Score |
|---|---|
| sound | 50 |
| detail | 62 |
| camera | 63 |
| colour | 70 |
| arc | 78 |
| pacing | 81 |
| captions | 93 |
| narration | 95 |

Checks: captions exact on 245/245 switches; every cut on its frame; mix lag against the narration 0 ms; word times
vs energy onsets after pauses median -23 ms. The +287 ms from verify_final is the re-transcription's own bias
(the same measure on the clean narration gives +240 ms).

Sound 50 is by design: the approved ending holds the "PYRAMIDS." hit to the last frame, so there is no silent hold.

Visual review (0-10): character 8, world 7, framing 7, angles 7, movement 7, staging 7, lighting 8, effects 6,
captions/faces 7, overall 7.

Weak spots seen: the cab roof edge still crosses the top of the narrator's head in windscreen close-ups; the splash
reads as a glassy column; the "scared of heights" top-down shot is hard to read; a dark ground edge shows at the top
of the scientist shot.

Render: one process with --concurrency=4 ran at about 5 frames/min (load 1.3 on 4 cores). Three parallel processes
with --concurrency=2 and 300-frame chunks reached 18-27 frames/min; the crane fall and water shots (frames
1200-1800) ran at about 2-4 frames/min per process, so chunks there must be 150 frames to stay under 2 h.

## Fix pass (after user review)
- Cab close-ups: CAB_CAM now sits 0.4 below the face and aims 0.8 below it, so the roof bar clears the head.
- Splash: the crown mesh was never added (its `root.add` sat in a comment); rebuilt as foam blobs, a crown wall and 110 drops.
- "scared of heights" split into a scared cab close-up and a look down the boom.
- Only the 446 changed frames were re-rendered and overlaid by exact frame number (`setpts=(N+a)/30/TB`);
  overlaying with `-itsoffset` put them one frame early. Captions 245/245 exact, every cut on its frame.
- Measured score after the fix 73.3 (was 74.5): arc fell 78 -> 67 because the lower cab camera sees more of the
  dark roof underside in the first third. The visual faults the user named are gone; the logged score was not changed.
