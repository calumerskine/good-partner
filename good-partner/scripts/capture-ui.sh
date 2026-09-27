#!/usr/bin/env bash
# Capture one screenshot per unique app layout into docs/design/screenshots/.
#
# Prerequisites:
#   - iOS Simulator booted with a debug build of com.goodpartner.app
#   - Metro running (`npx expo start` / `npx expo run:ios` already up)
#   - Maestro installed (`brew install maestro`)
#   - Signed-in onboarded session recommended for Today / Profile / Programs
#
# Opens the __DEV__ "UI" chip → gallery of unique layouts (quiz types
# deduped; celebrations mocked). Writes PNGs to docs/design/screenshots/.
#
# Usage (from good-partner/):
#   npm run capture:ui
#   ./scripts/capture-ui.sh --device <UDID>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
OUT="${UI_CAPTURE_OUT:-$REPO/docs/design/screenshots}"
APP_ID="com.goodpartner.app"
FLOW="$ROOT/maestro/capture-ui.yaml"

DEVICE="${1:-}"
if [[ "${1:-}" == "--device" ]]; then
  DEVICE="${2:-}"
fi

if [[ -z "$DEVICE" ]]; then
  DEVICE="$(xcrun simctl list devices booted | sed -n 's/.*(\([A-F0-9-]\{36\}\)).*/\1/p' | head -1)"
fi
if [[ -z "$DEVICE" ]]; then
  echo "No booted simulator. Boot one, then re-run." >&2
  exit 1
fi

mkdir -p "$OUT"
# Clear previous contact-sheet frames (keep any non-numbered notes).
rm -f "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png

echo "→ Device $DEVICE"
echo "→ Output  $OUT"

# Gallery opens from the __DEV__ "UI" chip (top-right). Flow launches the app and taps it.
maestro --device "$DEVICE" test -e OUT="$OUT" "$FLOW"

# Drop working scratch frames Maestro / simctl may leave behind
rm -f "$OUT"/_*.png

count=$(ls -1 "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png 2>/dev/null | wc -l | tr -d ' ')
echo "✓ $count screenshots in $OUT"
ls -1 "$OUT"/[0-9][0-9]-*.png "$OUT"/dark-[0-9][0-9]-*.png
