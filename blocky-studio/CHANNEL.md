# Channel notes (read at the start of every session)

- **Talk to the user in Uzbek.** Video content (script, titles, captions) is in English.
- **Channel:** a new long-form YouTube channel, working name "Wrong Century". Series: the narrator time-travels into
  the wrong era and tries to run a modern business there ("I SOLD SHOES TO THE CAVEMAN", "I OPENED A PIZZA SHOP IN
  ANCIENT ROME", "I SOLD ICE CREAM TO THE VIKINGS"). Profile picture and banner: `out/avatar/`.
- **Pipeline:** the `blocky-3d-story-video` skill in `.claude/skills/`. Stop at every approval gate.
- **Voice-over:** made with the ElevenLabs connector (the user asked for this): voice "Larry – Dramatic Midnight
  Storyteller", voice_id `5bh6Hc8SO3Yh1skN9Cqm`, model `eleven_v4`. Make two takes, keep the better, then
  `scripts/tighten_pauses.py`. Downloads come from `elevenlabsusercontent.com` (allowed in the environment).
- **Render:** no GPU here; one process uses one core (about 48 min per 500 frames on the Viking set). Render in 3-4
  parallel frame ranges (see lab/lessons.md, viking-icecream), then concat and mux the mix.
- **Mix:** `--no-music` unless the user sends a music file.
- **Upload advice given:** leave 24-48 h between videos; schedule for 23:00-00:00 Tashkent time (early afternoon in
  New York); check Analytics retention and "When your viewers are on YouTube".
- **Scores so far:** stone-age-shoes 63.2, rome-pizza 71.9, viking-icecream 71.6 (goal 85). Lessons: `lab/lessons.md`.
- **Git:** work happens on branch `claude/focused-sagan-699z4s`.
