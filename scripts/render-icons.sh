#!/usr/bin/env bash
# Render the Cue launcher and splash art from the design system mark:
# a lavender reel (#A78BFA) with midnight holes on a midnight tile with a 22%
# corner radius. Run from the repo root.
set -euo pipefail
cd "$(dirname "$0")/.."

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# Tile icon: midnight rounded square, reel centred (r 36 of 100, as the design
# system draws it).
cat > "$TMP/tile.svg" <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#1E1038"/>
  <circle cx="50" cy="50" r="36" fill="#A78BFA"/>
  <circle cx="50" cy="26" r="8" fill="#1E1038"/>
  <circle cx="74" cy="50" r="8" fill="#1E1038"/>
  <circle cx="50" cy="74" r="8" fill="#1E1038"/>
  <circle cx="26" cy="50" r="8" fill="#1E1038"/>
  <circle cx="50" cy="50" r="7" fill="#1E1038"/>
</svg>
SVG

# Reel only, transparent. $1 = pixel size, $2 = reel radius in viewBox units.
# The holes keep the design's proportions (r 8 at 24 from the centre, centre 7).
reel() {
  local size=$1 r=$2 out=$3
  local hoff h co
  hoff=$(awk "BEGIN{printf \"%.3f\", 24*$r/36}")
  h=$(awk "BEGIN{printf \"%.3f\", 8*$r/36}")
  co=$(awk "BEGIN{printf \"%.3f\", 7*$r/36}")
  cat > "$TMP/reel.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="$size" height="$size" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="$r" fill="#A78BFA"/>
  <circle cx="50" cy="$(awk "BEGIN{printf \"%.3f\", 50-$hoff}")" r="$h" fill="#1E1038"/>
  <circle cx="$(awk "BEGIN{printf \"%.3f\", 50+$hoff}")" cy="50" r="$h" fill="#1E1038"/>
  <circle cx="50" cy="$(awk "BEGIN{printf \"%.3f\", 50+$hoff}")" r="$h" fill="#1E1038"/>
  <circle cx="$(awk "BEGIN{printf \"%.3f\", 50-$hoff}")" cy="50" r="$h" fill="#1E1038"/>
  <circle cx="50" cy="50" r="$co" fill="#1E1038"/>
</svg>
SVG
  rsvg-convert -w "$size" -h "$size" "$TMP/reel.svg" -o "$out"
}

# Expo / store assets.
rsvg-convert -w 1024 -h 1024 "$TMP/tile.svg" -o public/core/icon.png
reel 1024 26 public/core/adaptive-icon.png
reel 512 30 public/core/splash-icon.png
cp public/core/splash-icon.png public/core/splash-icon-dark.png

declare -A LAUNCHER=( [mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192 )
declare -A SPLASH=( [mdpi]=288 [hdpi]=432 [xhdpi]=576 [xxhdpi]=864 [xxxhdpi]=1152 )

for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  l=${LAUNCHER[$d]}
  s=${SPLASH[$d]}
  dir="android/app/src/main/res/mipmap-$d"
  rsvg-convert -w "$l" -h "$l" "$TMP/tile.svg" -o "$TMP/tile-$l.png"
  magick "$TMP/tile-$l.png" -define webp:lossless=true "$dir/ic_launcher.webp"
  magick "$TMP/tile-$l.png" -define webp:lossless=true "$dir/ic_launcher_round.webp"
  # Adaptive foreground: the reel alone, inside the 66% safe zone.
  fg=$(( l * 3 ))
  reel "$fg" 26 "$TMP/fg-$l.png"
  magick "$TMP/fg-$l.png" -define webp:lossless=true "$dir/ic_launcher_foreground.webp"
  for res in drawable drawable-night; do
    if [ -d "android/app/src/main/res/$res-$d" ]; then
      reel "$s" 30 "android/app/src/main/res/$res-$d/splashscreen_logo.png"
    fi
  done
done

echo "assets rendered"
