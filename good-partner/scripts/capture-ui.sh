#!/usr/bin/env bash
# Capture one screenshot per unique app layout into docs/design/screenshots/
# (iOS) or docs/design/screenshots/android/ (Android).
#
# Prerequisites:
#   - iOS: Simulator booted with a debug build of com.goodpartner.app
#     Android: emulator/device visible to `adb devices` with a debug build
#   - Metro running (`npx expo start` / `npx expo run:ios|run:android` already up)
#   - Maestro installed (`brew install maestro`)
#   - No session needed: every scenario renders from F4's fixtures over the
#     live CMS content, in a sandbox where nothing fetches or writes
#
# Opens the __DEV__ "UI" chip → the gallery of every slice's scenarios
# (components/dev/scenarios.ts). The Maestro flow is shared by both platforms.
#
# Usage (from good-partner/):
#   npm run capture:ui                        # iOS (default)
#   ./scripts/capture-ui.sh --platform android
#   ./scripts/capture-ui.sh --device <UDID | adb serial>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
SHOTS="$REPO/docs/design/screenshots"
APP_ID="com.goodpartner.app"
FLOW="$ROOT/maestro/capture-ui.yaml"

PLATFORM="ios"
DEVICE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --platform) PLATFORM="${2:-}"; shift 2 ;;
    --device) DEVICE="${2:-}"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

case "$PLATFORM" in
  ios) DEFAULT_OUT="$SHOTS" ;;
  android) DEFAULT_OUT="$SHOTS/android" ;;
  *) echo "--platform must be ios or android (got '$PLATFORM')" >&2; exit 2 ;;
esac
OUT="${UI_CAPTURE_OUT:-$DEFAULT_OUT}"

if [[ -z "$DEVICE" ]]; then
  if [[ "$PLATFORM" == "ios" ]]; then
    DEVICE="$(xcrun simctl list devices booted | sed -n 's/.*(\([A-F0-9-]\{36\}\)).*/\1/p' | head -1)"
    NONE_MSG="No booted simulator. Boot one, then re-run."
  else
    DEVICE="$(adb devices | awk 'NR>1 && $2=="device" {print $1; exit}')"
    NONE_MSG="No Android device in 'adb devices'. Boot an emulator, then re-run."
  fi
  if [[ -z "$DEVICE" ]]; then
    echo "$NONE_MSG" >&2
    exit 1
  fi
fi

mkdir -p "$OUT"
# Clear previous contact-sheet frames (keep any non-numbered notes).
rm -f "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png

echo "→ Platform $PLATFORM"
echo "→ Device $DEVICE"
echo "→ Output  $OUT"

# Gallery opens from the __DEV__ "UI" chip (top-right). Flow launches the app and taps it.
maestro --device "$DEVICE" test -e OUT="$OUT" "$FLOW"

# Drop working scratch frames Maestro / simctl may leave behind
rm -f "$OUT"/_*.png

count=$(ls -1 "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png 2>/dev/null | wc -l | tr -d ' ')
echo "✓ $count screenshots in $OUT"
ls -1 "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png
