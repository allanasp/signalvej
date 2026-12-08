#!/bin/sh
# Renders the share images with headless Chrome. Run from the project folder: sh scripts/og/render.sh
set -e
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CARD="file://$(pwd)/scripts/og/card.html"
for lang in da en; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --window-size=1200,630 --virtual-time-budget=3000 \
    --screenshot="$(pwd)/public/og-$lang.png" "$CARD#$lang" >/dev/null 2>&1
done
