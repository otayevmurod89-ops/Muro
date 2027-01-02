#!/bin/bash
# toon_film.sh <film> <project> [workers]: draws every frame at 1080x1920 into out/<film>_toon (resumable), then sound and mp4 -> out/<project>.mp4. Empty the folder after changing a shot.
set -e; cd "$(dirname "$0")/.."; L=.lab_toon${LABX:-}; npx esbuild src/toon/$1.ts --bundle --outfile=$L/main.js --format=iife --log-level=error
curl -sI -m 3 localhost:8766/ >/dev/null || (setsid nohup python3 -m http.server 8766 >/dev/null 2>&1 &); sleep 1
LAB=$L NODE_PATH=$(npm root -g) node scripts/cinema_render.js out/$1_toon 1080 1920 ${3:-2} all | tail -2
[ "$(ls out/$1_toon/f*.jpg | wc -l)" = "$(python3 -c "import json;print(json.load(open('out/$1_toon/info.json'))[-1]['end'])")" ] || { echo "MISSING FRAMES"; exit 1; }
NOLUT=1 bash toolbox/finish.sh $2 $1_toon
