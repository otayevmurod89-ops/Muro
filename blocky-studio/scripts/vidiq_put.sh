#!/bin/bash
# vidiq_put.sh <mp4> <signed url, with the \0045-style escapes exactly as the upload tool printed them (one backslash)>
# Sends a video to the vidIQ library; prints 200 when stored. Then call vidiq_video_upload with the uploadId.
F=$1; U=$(printf '%b' "$2"); N=$(stat -c %s "$F")
X=$(curl -sS -g -D - -o /dev/null -X POST -H "x-goog-resumable: start" -H "x-upload-content-type: video/mp4" -H "x-upload-content-length: $N" -H "Content-Length: 0" "$U" | tr -d '\r' | grep -i '^location:' | sed 's/^[^:]*: *//')
[ -n "$X" ] || { echo "storage refused the link"; exit 1; }; curl -sS -g -o /dev/null -w '%{http_code}\n' -T "$F" "$X"
