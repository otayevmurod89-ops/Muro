#!/bin/bash
# toon_voice.sh <project> [tempo] [hold frames]: voice/<speaker>.mp3 + voice/cut.json + voice/times.json -> narration, words, and the data page of the film
set -e; cd "$(dirname "$0")/.."; P=projects/$1; T=${2:-1.05}; export FF=${FF:-$(.venv/bin/python -c "import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())")}; L=.lab_toon${LABX:-}; mkdir -p $L .lab; echo '<html><body style="margin:0"><script src="main.js"></script></body></html>' > $L/main.html
.venv/bin/python toolbox/voice_cut.py $P $T > $P/voice/report.txt; tail -1 $P/voice/report.txt
.venv/bin/python scripts/align.py $P/audio/narration.wav $P/script.txt $P/words.json; [ -f $P/voice/times.json ] && .venv/bin/python toolbox/take_times.py $P $T
.venv/bin/python scripts/cinema_data.py $P $P/audio/narration.wav $P/words.json ${3:-20}; cp .lab/data.json $L/data.json
[ -f $P/lang.json ] && python3 -c "import json,sys; d=json.load(open('$L/data.json')); l=json.load(open('$P/lang.json')); d.update(map=l['map'],tr=l['tr']); json.dump(d,open('$L/data.json','w'))" # dubbed film: same pictures, other words
true
