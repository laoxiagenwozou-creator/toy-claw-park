#!/bin/sh
set -eu
project=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$project"

# Ensure standard macOS developer paths are searched in Xcode GUI build phases
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PATH

find_node() {
  if [ -n "${NODE_BINARY:-}" ] && [ -x "$NODE_BINARY" ]; then
    printf '%s\n' "$NODE_BINARY"
    return 0
  fi
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in \
    "$HOME/.volta/bin/node" \
    "$HOME/.asdf/shims/node" \
    "$HOME/.nvm/versions/node"/*/bin/node \
    "$project/.toolchain"/node*/bin/node; do
    if [ -x "$candidate" ]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  done
  return 1
}

find_python3() {
  if [ -n "${PYTHON_BINARY:-}" ] && [ -x "$PYTHON_BINARY" ]; then
    printf '%s\n' "$PYTHON_BINARY"
    return 0
  fi
  if command -v python3 >/dev/null 2>&1; then
    command -v python3
    return 0
  fi
  if [ -x /usr/bin/python3 ]; then
    printf '%s\n' "/usr/bin/python3"
    return 0
  fi
  return 1
}

NODE_BIN=$(find_node) || {
  echo "ERROR: node not found. Please install Node.js or set NODE_BINARY=/path/to/node" >&2
  exit 1
}
PYTHON_BIN=$(find_python3) || {
  echo "ERROR: python3 not found. Please install Python 3 or set PYTHON_BINARY=/path/to/python3" >&2
  exit 1
}

if [ ! -d node_modules/esbuild ] || [ ! -d node_modules/three ]; then
  echo "请先在项目根目录运行 npm ci 安装交接包锁定的依赖。" >&2
  exit 1
fi

export TOY_CLAW_BUILD_DIR="${DERIVED_FILE_DIR:-$project/build}/ipad-web"
mkdir -p "$TOY_CLAW_BUILD_DIR"
TOY_CLAW_IPAD_AUDIO_DIR=$(mktemp -d "$TOY_CLAW_BUILD_DIR/audio.XXXXXX")
export TOY_CLAW_IPAD_AUDIO_DIR
trap 'rm -rf "$TOY_CLAW_IPAD_AUDIO_DIR"' EXIT

for track in web/assets/*.ogg; do
  name=$(basename "$track" .ogg)
  pcm="$TOY_CLAW_IPAD_AUDIO_DIR/$name.wav"
  /usr/bin/afconvert -f WAVE -d LEI16 "$track" "$pcm"
  /usr/bin/afconvert -f m4af -d alac "$pcm" "$TOY_CLAW_IPAD_AUDIO_DIR/$name.m4a"
done

# 1. Toy Claw Park -> Park.html
"$NODE_BIN" bundle.mjs "$1"

res_dir=$(dirname "$1")

# 2. Top-level 4-in-1 Launcher -> Launcher.html
cp "$project/hub/Launcher.html" "$res_dir/Launcher.html"

# 3. Bluey's Backyard Bistro -> Bistro.html
"$PYTHON_BIN" "$project/games/bluey-bistro/game/pack.py" >/dev/null
cp "$project/games/bluey-bistro/game/preview/index.html" "$res_dir/Bistro.html"

# 4. Fantasy Ocean Fishing & Living Aquarium (Pocket Fish v2) -> Fish.html
"$PYTHON_BIN" "$project/games/pocket-fish/game/pack.py" >/dev/null
cp "$project/games/pocket-fish/dist/index.html" "$res_dir/Fish.html"

# 5. Little Digger -> Digger.html
mkdir -p "$project/games/little-digger/ipad/Game"
"$PYTHON_BIN" "$project/games/little-digger/game/pack.py" >/dev/null
cp "$project/games/little-digger/game/preview/index.html" "$res_dir/Digger.html"
