---
name: how-it-works-video
description: Makes short vertical (9:16) "how does it work" films in a warm drawn-cartoon 3D style - ink outlines, painted wood, sunny workshop, cutaway machines, one clear voice and 2-3 word captions. Objects look like real objects and never have faces. Use whenever the user wants a video explaining how an object, machine or invention works or came to be (lock, sewing machine, zipper, mill, clock, pen, toilet...), sends screenshots of such cartoon explainer videos, or says "qanday ishlaydi", "how it works", "buyumlar haqida animatsiya", "tushuntiruvchi video".
---

# How-it-works films

An object is shown, taken apart and put to work, one step per sentence. Everything is code: three.js scene, ink-line pass, ElevenLabs voice, sounds from the studio library. Run all commands in `blocky-studio/`.

Sample that proves the whole chain: `src/toon/lock.ts` + `projects/how-lock/` ("How does a lock work?", 18 s). Copy its structure, not its topic.

## Rules of the style (from the user)
1. **No eyes, mouths, arms or legs on things.** They look and move as in real life. Nobody is needed on screen: things slide, turn and drop by themselves.
2. **Warm, bright, clean.** Cream wall, green boards, orange wood, one strong accent colour per moving part. Dark ink lines on everything. Colours come from `PAL`.
3. **It must be physically right.** Parts touch, push and block for the real reason. Never let a part pass through another.
4. **Original work.** Screenshots the user sends show the style only; never rebuild that video's scenes, script or order of shots.
5. Delivery rules of the channel (who posts, where, language, captions) stay as agreed with the user; this skill does not upload anything.

## Steps
### 1. Topic and facts
Pick a thing everybody uses and nobody can explain. Check how it works in at least two reliable sources, and keep the links for the caption text. Write down the moving parts and which part pushes which. If you cannot say it in five steps, narrow the topic.

### 2. Script (45-60 words for 18-22 s, 110-130 for 45-50 s)
One sentence = one picture. Shape:
1. **Problem** everyone sees at once ("A simple bolt keeps the door shut. But anyone can slide it open!")
2. **First idea**, and why it is not enough
3. **The key part**, shown in a cutaway
4. **Each step fixes the last one's fault** ("but the thread...", "so we...")
5. **Pay-off**: the whole thing works, in real use
Short everyday words, no jargon, no greeting, no "in this video". The story starts at the beginning and every sentence follows from the one before.

### 3. Voice
ElevenLabs `eleven_v4`, one generation, never repeat a paid one. Default voice George (`JBFqnCBsd6RMkjVDRZzb`), tags such as `[curious]`, `[warmly]`, `[excited]`, `[long pause]` between parts. Save to `projects/<p>/voice/narrator.mp3`. From the service's word list write `voice/cut.json` (rows `[take, from, to, gap, text]`, cut inside the pauses) and `voice/times.json` (`{"narrator": [start of every spoken word]}`, tags left out). Then:
```bash
bash scripts/toon_voice.sh <project>
```
It prints every word with its number and time. Those numbers are the `cue` and `c.word(n)` of the film. All words must be "heard".

### 4. Film file `src/toon/<film>.ts`
Read `references/engine.md` first. One shot per sentence, hard cuts, `cue` = number of its first word. Everything that happens is tied to a spoken word with `ramp(t, c.word(n), c.word(n) + 0.6)`.

### 5. Board, and look at it
```bash
bash scripts/toon_board.sh <film> board:0.1,0.55,0.95 5
```
Takes about 10 s and writes `out/toon_board.jpg`. Open it and go through `references/checklist.md`. Fix and repeat until nothing is left. Look at 2-3 frames in full size as well.

### 6. Sounds
`projects/<p>/make_sounds.py` (copy from `how-lock`): one sound for every contact, click, slide and cut, placed by word time. Must print `N sounds []`.

### 7. Film
```bash
bash scripts/toon_film.sh <film> <project> 2
```
About 2 s per frame with one worker while another render runs: a 20 s film takes 10-15 minutes, a 50 s film about 30. It ends with loudness (-14 LUFS), peak, and the words recognised in the final mix. Result: `out/<project>.mp4`.
To run beside another toon film set `LABX=2` for all commands. Long renders: start in the background.

### 8. Check and hand over
Contact sheet from the finished mp4, frame count, decode test, no frozen or missing frames. You cannot hear the sound: say so. Send the file with the caption text and fact links. Then add what you learned to `references/checklist.md`.

## Limits
- The engine draws things, rooms and machines. People are not part of the style; hands are not built.
- New kinds of objects are built from the helpers; a complicated one takes a few board rounds.
