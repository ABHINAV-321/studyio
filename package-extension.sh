#!/usr/bin/env bash
set -euo pipefail

OUT_DIR="dist"
ZIP_NAME="study-question-counter-chrome.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_DIR/$ZIP_NAME"

zip -r "$OUT_DIR/$ZIP_NAME" \
  manifest.json background.js content.js popup.html popup.css popup.js README.md \
  -x "*.git*" "dist/*"

echo "Created $OUT_DIR/$ZIP_NAME"
