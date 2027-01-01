#!/bin/bash
# night.sh <lab> <name> <exposure> [w h spp] : a whole film in Blender, shot by shot, resumable. Frames: out/<name>_bl (Cycles), out/<name>_4k (graded, captions)
cd "$(dirname "$0")/.."; LAB=$1; NM=$2; export EXPO=$3; W=${4:-1080}; H=${5:-1920}; SPP=${6:-10}; B=${BLPY:-/tmp/claude-0/s/609987261483/scratchpad/blv/bin/python}; export LAB NODE_PATH=$(npm root -g); T=out/${NM}_dump; mkdir -p $T out/${NM}_bl out/${NM}_4k
curl -sI -m 3 localhost:8766/ >/dev/null || (setsid nohup python3 -m http.server 8766 >/dev/null 2>&1 &); sleep 1
OVER=270x480 node scripts/blender_dump.js $T 0 >/dev/null; rm -f $T/d00000.*
for s in $(python3 -c "import json;print(' '.join(f\"{x['start']}-{x['end']-1}\" for x in json.load(open('$T/info.json'))))"); do
  for try in 1 2 3 4; do case $try in 1) export TEXLIM=0 SUBMAX=60000;; 2) export TEXLIM=0 SUBMAX=40000;; 3) export TEXLIM=0 SUBMAX=30000;; 4) export TEXLIM=2048 SUBMAX=0;; esac # a shot that does not fit in memory is tried again with smaller textures, then with less smoothing
    need=$(python3 -c "import os;a,b=map(int,'$s'.split('-'));print(','.join(str(f) for f in range(a,b+1) if not os.path.exists(f'out/${NM}_bl/f{f:05d}.png') and not os.path.exists(f'out/${NM}_4k/f{f:05d}.jpg')))"); todo=$(python3 -c "import os;a,b=map(int,'$s'.split('-'));print(','.join(str(f) for f in range(a,b+1) if not os.path.exists(f'out/${NM}_4k/f{f:05d}.jpg')))"); [ -z "$todo" ] && break
    node scripts/blender_dump.js $T ${need:-$todo} >/dev/null 2>&1
    [ -n "$need" ] && $B scripts/bl_render.py $T out/${NM}_bl $need $W $H $SPP 4 2>&1 | grep --line-buffered -E "^FRAME|Error:" 
    [ -n "$need" ] && [ "$need" != "$todo" ] && node scripts/blender_dump.js $T $todo >/dev/null 2>&1
    .venv/bin/python scripts/grade4k.py out/${NM}_bl $T out/${NM}_4k $todo
  done; rm -f $T/d*; python3 -c "import os;a,b=map(int,'$s'.split('-'));[os.remove(f'out/${NM}_bl/f{f:05d}.png') for f in range(a,b+1) if os.path.exists(f'out/${NM}_4k/f{f:05d}.jpg') and os.path.exists(f'out/${NM}_bl/f{f:05d}.png')]"; echo "SHOT $s $(ls out/${NM}_4k | wc -l) $(date -u +%H:%M)"
done; echo "FILM DONE $NM $(ls out/${NM}_4k/*.jpg | wc -l)"
