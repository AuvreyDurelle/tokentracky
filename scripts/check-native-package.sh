#!/usr/bin/env bash
# Unsigned CI packaging gate. It does not assert signing/notarization readiness.
# `check-native-package.sh app` or `cli` checks one of the two, as CI's parallel jobs do; without an argument, both.
set -euo pipefail
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT"
PART=${1:-all}
[[ "$PART" == all || "$PART" == app || "$PART" == cli ]] || { echo "usage: $0 [app|cli]" >&2; exit 2; }
VERSION=$(node -p "JSON.parse(require('fs').readFileSync('package.json')).version")
TARGET=${CARGO_TARGET_DIR:-"$ROOT/target"}
[[ "$TARGET" == /* ]] || TARGET="$ROOT/$TARGET"

if [[ "$PART" != cli ]]; then
  (cd apps/mac && cargo tauri build --no-bundle -- --locked && cargo tauri bundle --bundles app)
  APP="$TARGET/release/bundle/macos/Tokentracky.app"
  [[ "$(plutil -extract CFBundleShortVersionString raw "$APP/Contents/Info.plist")" == "$VERSION" ]]
  BINARY=$(plutil -extract CFBundleExecutable raw "$APP/Contents/Info.plist")
  [[ -x "$APP/Contents/MacOS/$BINARY" && "$(lipo -archs "$APP/Contents/MacOS/$BINARY")" == arm64 ]]
  [[ -s "$APP/Contents/Resources/web/index.html" ]]
  # Archive and extract the actual native bundle to validate its install root and resources.
  TEMP=$(mktemp -d)
  trap 'rm -rf "$TEMP"' EXIT
  tar -C "$(dirname "$APP")" -czf "$TEMP/app.tar.gz" Tokentracky.app
  tar -C "$TEMP" -xzf "$TEMP/app.tar.gz"
  cmp "$APP/Contents/MacOS/$BINARY" "$TEMP/Tokentracky.app/Contents/MacOS/$BINARY"
  echo 'Native arm64 app bundle/resource/archive checks passed (unsigned).'
fi

if [[ "$PART" != app ]]; then
  cargo build --locked --release -p tokentracky-cli --features embed-web
  [[ "$("$TARGET/release/tokentracky" --version)" == "$VERSION" ]]
  [[ "$(lipo -archs "$TARGET/release/tokentracky")" == arm64 ]]
  python3 scripts/check-standalone-cli.py --binary "$TARGET/release/tokentracky" --web-dist "$ROOT/apps/web/dist"
  echo 'Native arm64 CLI/version checks passed (unsigned).'
fi
