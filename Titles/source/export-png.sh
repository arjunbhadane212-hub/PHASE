#!/bin/sh
# Renders every title card to a 1280×800 PNG with headless Chrome, then copies
# it into the Titles folder. Run after build.mjs:  sh Titles/source/export-png.sh
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROFILE="$HERE/.export/profile"
n=0
while IFS="$(printf '\t')" read -r html tmp dest; do
  [ -z "$html" ] && continue
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --no-first-run \
    --user-data-dir="$PROFILE" --default-background-color=00000000 \
    --force-device-scale-factor=2 --window-size=640,400 --virtual-time-budget=4000 \
    --screenshot="$tmp" "file://$html" >/dev/null 2>&1
  cp "$tmp" "$dest"
  n=$((n + 1))
done < "$HERE/.export/jobs.tsv"
rm -rf "$HERE/.export"
echo "exported $n PNGs"
