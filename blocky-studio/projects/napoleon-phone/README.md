# I Gave Napoleon a Smartphone (35.6 s, 1080x1920)
Made with the realistic "cinema" engine (`src/cinema`), not the blocky reel engine.

1. Voice: `audio/narration.wav` + `words.json` (from `scripts/align.py`).
2. `python scripts/cinema_data.py projects/napoleon-phone <narration> <words.json>` writes `.lab/data.json`.
3. `npx esbuild src/cinema/napoleon.ts --bundle --outfile=.lab/main.js --format=iife`; `.lab/main.html` loads `main.js`; serve the studio folder on port 8766.
4. `SS=1.3333 node scripts/cinema_render.js out/<dir> 1080 1920 4 all` (resumable; `board:0.5` = one frame per shot; `10,20` = single frames).
5. `scripts/mix_audio.py ... --sounds sounds.json --no-music`, then loudnorm to -14 LUFS.

Models and textures: `public/cinema/credits.json` (all CC-BY 4.0 / CC0). Credit the authors in the description.
