#!/bin/bash
# finish.sh <project> <frames dir>: sounds, mix, master, encode out/<project>.mp4, and checks (loudness, words still recognised)
set -e; export FPS=${FPS:-24}; P=projects/$1; FF=$PWD/$(cat /tmp/claude-0/s/609987261483/scratchpad/ff.txt); N=$(ls out/$2/f*.jpg | wc -l); D=$(python3 -c "print(round($N/$FPS,3))")
.venv/bin/python $P/make_sounds.py out/$2/info.json; .venv/bin/python scripts/mix_audio.py $P/audio/narration.wav $P/words.json .lab/$1_mix.wav --sounds $P/sounds.json --sfx-dir sfx --no-music | tail -1
I=$($FF -hide_banner -i .lab/$1_mix.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | grep -oE '\-[0-9.]+'); G=$(python3 -c "print(round(-13.9-($I),2))")
$FF -v error -y -i .lab/$1_mix.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.8:level=false:attack=2:release=60" -ar 48000 .lab/$1_final.wav
$FF -hide_banner -i .lab/$1_final.wav -af ebur128=peak=true -f null - 2>&1 | grep -v "t:" | grep -E " I:|Peak:" ; .venv/bin/python scripts/align.py .lab/$1_final.wav $P/script.txt .lab/$1_mw.json
python3 scripts/natural_lut.py .lab/$1.cube; LU=",lut3d=.lab/$1.cube"; [ -n "$NOLUT" ] && LU="" # drawn films (src/toon) keep their own colours
$FF -v error -y -framerate $FPS -i out/$2/f%05d.jpg -i .lab/$1_final.wav -map 0:v -map 1:a -vf "scale=in_color_matrix=bt601:in_range=full,format=gbrp$LU,scale=out_color_matrix=bt709:out_range=tv" -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t $D -movflags +faststart out/$1.mp4; ls -la out/$1.mp4 | awk '{print $5,$9}'
