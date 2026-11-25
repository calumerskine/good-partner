#!/usr/bin/env bash
# From the UI gallery's Today list: open "Mark as done · write resolves",
# record the screen, press Mark as done, pull the video and the cascade log.
# usage: commit-run.sh OUT_NAME   (run from the frames dir)
set -uo pipefail
S=emulator-5554
out=${1:-emu-commit}
cd "$(dirname "$0")"
adb -s $S logcat -c
adb -s $S shell screenrecord --time-limit 9 /sdcard/$out.mp4 &
rec=$!
sleep 1
./emu.sh tap 224 848     # Mark as done
wait $rec
adb -s $S pull /sdcard/$out.mp4 $out.mp4 >/dev/null 2>&1
adb -s $S logcat -d | grep "cascade-geom" | sed 's/.*\[cascade-geom\] //'
