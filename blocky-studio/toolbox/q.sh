#!/bin/bash
# q.sh 'name regex' [n] ['anyfield regex'] : CC-BY / CC0 only
awk -F'\t' -v IGNORECASE=1 -v r="$1" -v t="$3" 'BEGIN{r=tolower(r);t=tolower(t)} ($4=="by"||$4=="cc0")&&tolower($6)~r&&(t==""||tolower($0)~t)&&$3<900000{print $1"\ta"$2"\tf"$3"\t"$5"\t"$6"\t|"substr($8,1,90)}' /tmp/claude-0/s/609987261483/scratchpad/ov/idx.tsv | sort -t$'\t' -k1,1nr | head -${2:-15}
