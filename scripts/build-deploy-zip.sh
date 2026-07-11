#!/usr/bin/env bash
# Build an optimised production zip for https://clapslearn.com/
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
STAGE="$DIST/stage"
DATE="$(date +%Y%m%d)"
ZIP="$DIST/clapslearn-deploy-${DATE}.zip"

node "$ROOT/scripts/optimize-images.cjs"
node "$ROOT/scripts/generate-pseo.cjs"
node "$ROOT/scripts/generate-spa-shells.cjs"
node "$ROOT/scripts/generate-blog-social.cjs"

rm -rf "$STAGE" "$ZIP"
mkdir -p "$STAGE"

rsync -a "$ROOT/" "$STAGE/" \
  --exclude '.git/' \
  --exclude '.gitignore' \
  --exclude 'serve.py' \
  --exclude 'scripts/' \
  --exclude 'dist/' \
  --exclude '.DS_Store' \
  --exclude 'ChatGPT Image Jun 10, 2026, 08_05_56 PM.png' \
  --exclude 'tuition-thumbnail.png' \
  --exclude 'trophy.png' \
  --exclude 'images/about/avatar-1.png' \
  --exclude 'images/about/avatar-2.png' \
  --exclude 'images/about/avatar-3.png' \
  --exclude 'images/about/hero-student.png' \
  --exclude 'images/about/student-avatars-strip.png' \
  --exclude 'images/blog/' \
  --exclude 'images/banners/web-class-1.webp' \
  --exclude 'images/hero/avatar-15.svg' \
  --exclude 'images/hero/avatar-16.svg' \
  --exclude 'images/hero/avatar-17.svg' \
  --exclude 'images/hero/avatar-18.svg' \
  --exclude 'images/hero/avatar-19.svg' \
  --exclude 'images/hero/avatar-20.svg' \
  --exclude 'images/hero/avatar-21.svg' \
  --exclude 'images/individual_tuition_hero.png' \
  --exclude 'images/misc/1tuition-thumbnail.png' \
  --exclude 'images/misc/hero-tutor-session.png' \
  --exclude 'images/misc/magic-nest-hero.jpg' \
  --exclude 'images/misc/magic-nest.webp' \
  --exclude 'images/misc/tuition-thumbnail-original.png' \
  --exclude 'images/states/maharashtra.png' \
  --exclude 'images/teacher/refer-web.jpg'

find "$STAGE" -name '.DS_Store' -delete

(
  cd "$STAGE"
  zip -r -9 -q "$ZIP" . -x '*.DS_Store'
)

FULL="$(du -sh "$STAGE" | awk '{print $1}')"
STAGED="$FULL"
ZIPSIZE="$(du -sh "$ZIP" | awk '{print $1}')"
FILES="$(find "$STAGE" -type f | wc -l | tr -d ' ')"

echo "Deploy zip created: $ZIP"
echo "Files: $FILES"
echo "Uncompressed (staging): $STAGED"
echo "Compressed (zip): $ZIPSIZE"
echo ""
echo "Upload: extract contents into public_html (not the stage folder)."
