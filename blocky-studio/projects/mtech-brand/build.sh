#!/bin/bash
# build.sh: draws the profile picture and the banner of "Mtech explainer" -> out/brand/{logo,banner}.jpg
cd "$(dirname "$0")/../.."; L=.lab_toon4; mkdir -p $L; echo '<html><body style="margin:0"><script src="main.js"></script></body></html>' > $L/main.html
sed '/^film(\[/,$d' src/toon/vacuum.ts > src/toon/_brand.ts; (echo "import { gear, plate } from \"./toon\";"; cat projects/mtech-brand/shots.ts) >> src/toon/_brand.ts; npx esbuild src/toon/_brand.ts --bundle --outfile=$L/main.js --format=iife --log-level=error; rm src/toon/_brand.ts
echo '{"words":[{"w":"","t":0,"end":0},{"w":"","t":0.5,"end":0.5}],"energy":[],"captions":[],"total":24,"fps":24,"ink":INK}' > $L/data.json
for j in "logo 1080 1080 0" "banner ${BW:-3280} ${BH:-1248} 12"; do set -- $j; sed -i "s/\"ink\":[A-Z0-9.]*/\"ink\":$([ $1 = logo ] && echo 1 || echo 0.45)/" $L/data.json; rm -rf out/brand/$1; LAB=$L SS=${SS:-8} NODE_PATH=$(npm root -g) node scripts/cinema_render.js out/brand/$1 $2 $3 1 $4; cp out/brand/$1/f*.jpg out/brand/$1.jpg; done
