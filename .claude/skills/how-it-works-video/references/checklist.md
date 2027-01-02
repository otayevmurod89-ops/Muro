# Look at the board with these questions

**Understandable without sound?**
- [ ] The first frame shows the thing and the problem; movement starts within the first second or two.
- [ ] Every sentence has its own picture, and the picture changes on the word that matters.
- [ ] The part being explained is the brightest, largest thing and is not cut off at the edge.

**Picture**
- [ ] The whole object sits above the captions (caption line at 70 % of the height).
- [ ] The workshop is visible in wide shots: wall, boards, window or shelf. No empty beige screen.
- [ ] No part goes through another; nothing floats without a reason.
- [ ] No faces, no people.

**Known faults and their cause**
- Dark checkered patch where two bars cross: two faces in the same plane. Give one bar another depth.
- Short dark slit on a round part: the seam of a `lathe` facing the camera (the helper already turns it away).
- Everything looks brown and grey: light too warm. Keep the sun near white; the warmth comes from the materials.
- A key or rod sticks out behind a thin door: use a short version for that shot.
- Something moves before its partner is out of the way: chain the times (`word(9) + 0.6` after `word(9)`..`+ 0.55`).
- Thin coloured guide lines disappear under the ink line: make them at least 0.07 thick.
- A falling part sinks into the table for a moment: `settle` swings past 1. Use `Math.abs(1 - settle(x))` when it lands on something.
- Tiny dark slit where a guide line will appear: a thing scaled to almost nothing still gets an ink line. Hide it (`visible = false`) until it starts.
- Pieces that drop into place quickly leave ghost copies for a frame or two (8 motion-blur passes). Fine for 2-3 frames; use a slower drop if it lasts longer.
