#!/usr/bin/env bash
# Shrinks every .mp4 under IN_DIR into OUT_DIR (same relative paths), plus a poster and a short teaser per video.
#   scripts/compress-videos.sh <in-dir> <out-dir> [poster-dir] [teaser-dir] [poster-times-file]
# poster-times-file: lines of "<file name> <seconds>"; videos not listed start at 2s.
# Each step is skipped when its output is newer than the source, so a stopped run can resume.
# FFMPEG / FFPROBE override the binaries on PATH.
set -euo pipefail

USAGE='usage: compress-videos.sh <in-dir> <out-dir> [poster-dir] [teaser-dir] [poster-times-file]'
IN_DIR=${1:?$USAGE}
OUT_DIR=${2:?$USAGE}
POSTER_DIR=${3:-public/images/video-posters}
TEASER_DIR=${4:-public/videos/teasers}
TIMES_FILE=${5:-}
FFMPEG=${FFMPEG:-ffmpeg}
FFPROBE=${FFPROBE:-ffprobe}

MAX_HEIGHT=720
MAX_FPS=30
CRF=27
# Screen recordings sit still for seconds at a time: long GOPs and many references pay off.
X264_PARAMS=keyint=300:min-keyint=30:bframes=8:ref=8

TEASER_SECONDS=12
TEASER_HEIGHT=480
TEASER_FPS=24
TEASER_CRF=32

start_time() {
  local name=$1 t=""
  [[ -n "$TIMES_FILE" && -f "$TIMES_FILE" ]] && t=$(awk -v n="$name" '{s=$NF; $NF=""; sub(/ $/,""); if ($0==n) print s}' "$TIMES_FILE")
  echo "${t:-2}"
}

has_audible_audio() {
  [[ -n "$("$FFPROBE" -v error -select_streams a -show_entries stream=index -of csv=p=0 "$1")" ]] || return 1
  local peak
  peak=$("$FFMPEG" -hide_banner -nostats -i "$1" -vn -af volumedetect -f null - 2>&1 </dev/null | sed -n 's/.*max_volume: \(-\?[0-9.]*\) dB.*/\1/p')
  # Screen recorders often add a silent track (about -91 dB); it costs bytes and carries nothing.
  awk -v p="${peak:--999}" 'BEGIN { exit !(p > -60) }'
}

is_fresh() {
  [[ -f "$1" && "$1" -nt "$2" ]]
}

mb() {
  awk -v b="$(stat -c %s "$1")" 'BEGIN { printf "%.1f MB", b/1e6 }'
}

compress() {
  local src=$1 out=$2 audio
  if has_audible_audio "$src"; then audio=(-c:a aac -b:a 64k); else audio=(-an); fi
  "$FFMPEG" -hide_banner -loglevel error -y -i "$src" \
    -vf "scale=-2:'min($MAX_HEIGHT,ih)'" -fpsmax "$MAX_FPS" -c:v libx264 -crf "$CRF" -preset veryslow \
    -x264-params "$X264_PARAMS" -pix_fmt yuv420p "${audio[@]}" -movflags +faststart "$out.part.mp4" </dev/null
  mv "$out.part.mp4" "$out"
  # A file that came out bigger was already well compressed; keep the original bytes.
  if [[ $(stat -c %s "$out") -ge $(stat -c %s "$src") ]]; then cp "$src" "$out"; fi
}

poster() {
  local video=$1 at=$2 out=$3
  "$FFMPEG" -hide_banner -loglevel error -y -ss "$at" -i "$video" -frames:v 1 \
    -vf "scale='min(1280,iw)':-2" -q:v 4 "$out" </dev/null
}

teaser() {
  local video=$1 at=$2 out=$3
  "$FFMPEG" -hide_banner -loglevel error -y -ss "$at" -t "$TEASER_SECONDS" -i "$video" \
    -vf "scale=-2:'min($TEASER_HEIGHT,ih)'" -fpsmax "$TEASER_FPS" -c:v libx264 -crf "$TEASER_CRF" -preset slow \
    -pix_fmt yuv420p -an -movflags +faststart "$out.part.mp4" </dev/null
  mv "$out.part.mp4" "$out"
}

mkdir -p "$OUT_DIR" "$POSTER_DIR" "$TEASER_DIR"

find "$IN_DIR" -type f -name '*.mp4' -print0 | while IFS= read -r -d '' src; do
  rel=${src#"$IN_DIR"/}
  name=$(basename "$src")
  out="$OUT_DIR/$rel"
  poster_out="$POSTER_DIR/${name%.*}.jpg"
  teaser_out="$TEASER_DIR/$name"
  at=$(start_time "$name")
  mkdir -p "$(dirname "$out")"

  echo "-> $rel"
  is_fresh "$out" "$src" || compress "$src" "$out"
  is_fresh "$poster_out" "$out" || poster "$out" "$at" "$poster_out"
  is_fresh "$teaser_out" "$out" || teaser "$out" "$at" "$teaser_out"
  echo "   $(mb "$src") -> $(mb "$out")   teaser $(mb "$teaser_out")"
done
