#!/bin/bash
# toon_board.sh <film> <board:0.2,0.8 | f1,f2,..> [cols] : builds src/toon/<film>.ts and draws a sheet of small frames -> out/toon_board.jpg
cd "$(dirname "$0")/.."; L=.lab_toon${LABX:-}; npx esbuild src/toon/$1.ts --bundle --outfile=$L/main.js --format=iife 2>&1 | grep -iA4 error
curl -sI -m 3 localhost:8766/ >/dev/null || (setsid nohup python3 -m http.server 8766 >/dev/null 2>&1 &); sleep 1; rm -rf out/toon_b
LAB=$L NODE_PATH=$(npm root -g) nice -n 5 node scripts/cinema_render.js out/toon_b 540 960 ${W:-1} "$2" | sort | uniq -c | head
.venv/bin/python - "${3:-5}" <<'P'
import sys,glob,json; from PIL import Image,ImageDraw
c=int(sys.argv[1]); I=json.load(open('out/toon_b/info.json')); f=sorted(glob.glob('out/toon_b/f*.jpg')); W,H=405,720; S=Image.new('RGB',(W*c,H*-(-len(f)//c)))
for i,p in enumerate(f):
    n=int(p[-9:-4]); s=[x['id'] for x in I if x['start']<=n<x['end']][0]; S.paste(Image.open(p).resize((W,H)),((i%c)*W,(i//c)*H)); ImageDraw.Draw(S).text(((i%c)*W+5,(i//c)*H+4),f'{n} {s}',fill='red')
S.save('out/toon_board.jpg',quality=90)
P
