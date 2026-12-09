#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
xcodebuild -project macOS/PocketFishMac.xcodeproj -scheme PocketFishMac -configuration Release \
  -destination 'platform=macOS' -derivedDataPath build/macOS build
app="$root/build/macOS/Build/Products/Release/PocketFish.app"
test -s "$app/Contents/Resources/Fish.html"
mkdir -p dist
tmp=$(mktemp -d "$root/build/macOS/package.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
ditto -c -k --keepParent "$app" "$tmp/PocketFish-macOS.zip"
mv "$tmp/PocketFish-macOS.zip" dist/
if [[ ${1:-} == --run ]]; then open "$app"; fi
echo "$app"
