#!/bin/bash
# queue.sh <queue file>: renders films one after the other without a pause. Lines: "<name> <lab> <exposure> <project>"; add lines at any time.
# A finished film gets a line "DONE <name>" in <queue file>.log; it stops when nothing is left.
cd "$(dirname "$0")/.."; Q=$1; L=$Q.log; touch $L
while :; do
  J=$(while read -r n l e p; do [ -n "$n" ] && ! grep -qE "^(DONE|MISSING|FAILED) $n( |$)" $L && { echo "$n $l $e $p"; break; }; done < $Q); [ -z "$J" ] && break; set -- $J
  bash scripts/night.sh $2 $1 $3 1440 2560 5 > $Q.$1.txt 2>&1
  [ "$(ls out/$1_4k/f*.jpg | wc -l)" = "$(python3 -c "import json;print(json.load(open('out/$1_dump/info.json'))[-1]['end'])")" ] || { echo "MISSING $1 $(date -u +%H:%M)" >> $L; continue; }
  cp out/$1_dump/info.json out/$1_4k/; if bash toolbox/finish.sh $4 $1_4k > $Q.$1.fin.txt 2>&1; then rm -rf out/$1_bl; echo "DONE $1 $(date -u +%H:%M)" >> $L; else echo "FAILED $1 $(date -u +%H:%M)" >> $L; fi
done; echo "QUEUE EMPTY $(date -u +%H:%M)" >> $L
