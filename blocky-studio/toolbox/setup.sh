#!/bin/bash
# Rebuilds everything the film pipeline needs outside git, in a fresh container. Safe to run again: it skips what exists.
# usage: bash toolbox/setup.sh   (from blocky-studio)
set -e; W=${W:-/tmp/claude-0/s/609987261483/scratchpad}; R=$PWD; mkdir -p $W/ov/glbn $W/ov/glbp $W/ov/prev $W/ov/meta $W/tts $W/cine/gt .lab out
cp -n toolbox/{patchglb.py,sheetp.js,vg.js,mkidx.py,q.sh} $W/ || true; cp -n toolbox/{lab.js,seq.py,tile.py,scan.py,glb.py} $W/cine/ || true; cp -n toolbox/simp.mjs $W/cine/gt/ || true
echo '<html><body style="margin:0"><script src="lab.js"></script></body></html>' > .lab/lab.html; echo '<html><body style="margin:0"><script src="main.js"></script></body></html>' > .lab/main.html
[ -d node_modules ] || npm install --no-audit --no-fund
[ -d .venv ] || { python3 -m venv .venv; .venv/bin/pip -q install -r requirements.txt; }
[ -d $W/cine/gt/node_modules ] || (cd $W/cine/gt && npm init -y >/dev/null && npm i --no-audit --no-fund @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp)
H=https://huggingface.co; cd $W/tts; K=$H/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main
[ -f model.onnx ] || curl -sSL --retry 3 -o model.onnx $K/onnx/model.onnx; for v in am_fenrir am_michael am_puck am_adam am_onyx af_bella af_heart bm_fable bm_george; do [ -f $v.bin ] || curl -sSL --retry 3 -o $v.bin $K/voices/$v.bin; done
[ -d v ] || { python3 -m venv v; v/bin/pip -q install kokoro-onnx==0.6.1 soundfile==0.14.0; }
cd $W/ov; D=$H/datasets/allenai/objaverse/resolve/main; [ -f paths.json.gz ] || curl -sSL --retry 3 -o paths.json.gz $D/object-paths.json.gz
[ -f idx.tsv ] || { python3 -c "print('\n'.join(f'000-{i:03d}' for i in range(160)))" | xargs -P8 -I{} sh -c "[ -f meta/{}.json.gz ] || curl -sSfL --retry 3 -o meta/{}.json.gz $D/metadata/{}.json.gz"; python3 ../mkidx.py; }
curl -sI localhost:8765/ >/dev/null || (cd $W/ov && nohup python3 -m http.server 8765 >/dev/null 2>&1 &); curl -sI localhost:8766/ >/dev/null || (cd $R && nohup python3 -m http.server 8766 >/dev/null 2>&1 &)
echo ready
# Blender (Cycles) as a Python module, and the photographed skies (Poly Haven, CC0)
[ -x $W/blv/bin/python ] || { uv venv -q -p 3.13 $W/blv && uv pip install -q -p $W/blv/bin/python bpy pillow numpy scipy rasterio pyproj; }
SK=/home/user/Muro/blocky-studio/public/cinema/sky; mkdir -p $SK; for n in kloofendal_48d_partly_cloudy drackenstein_quarry kloppenheim_06 autumn_field; do
  [ -f $SK/${n}_8k.png ] || curl -sSL --retry 3 -o $SK/${n}_8k.png https://huggingface.co/datasets/Azily/polyhaven_outdoor/resolve/main/${n}_puresky_8k.png
  [ -f $SK/${n}_1k.exr ] || curl -sSL --retry 3 -o $SK/${n}_1k.exr https://huggingface.co/datasets/leodriesch/open-hdri-1k/resolve/main/data/polyhaven/${n}_puresky/${n}_puresky_1k.exr
done
