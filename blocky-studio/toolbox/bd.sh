# bd.sh <dir> <board spec> <out.jpg> <w> <cols> [ids]
cd /home/user/Muro/blocky-studio; npx esbuild src/cinema/${FILM:-pisa}.ts --bundle --outfile=.lab/main.js --format=iife 2>&1 | grep -iA4 error
rm -rf out/$1; NODE_PATH=$(npm root -g) timeout 230 node scripts/cinema_render.js out/$1 432 768 4 $2 2>&1 | grep -vE "Interl|s/frame" | head; S=/tmp/claude-0/s/609987261483/scratchpad/cine; python3 $S/tile.py out/$1 $S/$3 $4 $5 $6
