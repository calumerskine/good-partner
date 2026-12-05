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
#   METRO_PORT=8082 ./scripts/capture-ui.sh   # Metro on a non-default port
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
# PASS=light|dark|both picks the passes; START="<scenario id>" resumes a pass at
# that scenario (e.g. past one that stalls the gallery). A full run clears the
# old frames first; a partial one keeps them. NAME="NN-id" (with START) takes one
# scenario only, for states whose modal hides the gallery chrome (see capture-ui.yaml).
PASS="${PASS:-both}"
START="${START:-.*}"
NAME="${NAME:-}"
if [[ "$PASS" == "both" && "$START" == ".*" ]]; then
  rm -f "$OUT"/[0-9]*-*.png "$OUT"/dark-[0-9]*-*.png
fi

echo "→ Platform $PLATFORM"
echo "→ Device $DEVICE"
echo "→ Output  $OUT"

# Relaunch the dev build against Metro with the Expo dev menu (sheet + floating
# button) switched off, so it cannot cover the app or swallow taps.
METRO_PORT="${METRO_PORT:-8081}"
if [[ "$PLATFORM" == "ios" ]]; then
  xcrun simctl terminate "$DEVICE" "$APP_ID" 2>/dev/null || true
  for kv in EXDevMenuIsOnboardingFinished=YES EXDevMenuShowsAtLaunch=NO \
            EXDevMenuShowFloatingActionButton=NO EXDevMenuTouchGestureEnabled=NO \
            EXDevMenuMotionGestureEnabled=NO; do
    xcrun simctl spawn "$DEVICE" defaults write "$APP_ID" "${kv%%=*}" -bool "${kv##*=}"
  done
  xcrun simctl openurl "$DEVICE" "exp+good-partner://expo-development-client/?url=http%3A%2F%2Flocalhost%3A${METRO_PORT}"
  sleep 3
  maestro --device "$DEVICE" test "$ROOT/maestro/accept-open.yaml" >/dev/null 2>&1 || true
else
  adb -s "$DEVICE" shell am force-stop "$APP_ID"
  adb -s "$DEVICE" shell am start -a android.intent.action.VIEW -d "exp+good-partner://expo-development-client/?url=http%3A%2F%2F10.0.2.2%3A${METRO_PORT}" "$APP_ID" >/dev/null
fi

# Gallery opens from the __DEV__ "UI" chip (top-right). The flow taps it.
maestro --device "$DEVICE" test -e OUT="$OUT" -e START="$START" -e PASS="$PASS" -e NAME="$NAME" "$FLOW"

# Drop working scratch frames Maestro / simctl may leave behind
rm -f "$OUT"/_*.png

count=$(ls -1 "$OUT"/[0-9]*-*.png "$OUT"/dark-[0-9]*-*.png 2>/dev/null | wc -l | tr -d ' ')
echo "✓ $count screenshots in $OUT"
ls -1 "$OUT"/[0-9]*-*.png "$OUT"/dark-[0-9]*-*.png
