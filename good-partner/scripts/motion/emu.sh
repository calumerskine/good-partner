#!/usr/bin/env bash
# Emulator helpers. usage:
#   emu.sh tap X Y            (dp coordinates on the 448x997 screenshot scale)
#   emu.sh shot NAME          (saves NAME.png full size and NAME_s.png at dp scale)
#   emu.sh swipe X1 Y1 X2 Y2  (dp)
set -euo pipefail
S=emulator-5554
K=3   # 1344 px / 448 dp
cmd=$1; shift
case "$cmd" in
  tap)   adb -s $S shell input tap $(( $1 * K )) $(( $2 * K )) ;;
  swipe) adb -s $S shell input swipe $(( $1 * K )) $(( $2 * K )) $(( $3 * K )) $(( $4 * K )) 400 ;;
  shot)  adb -s $S exec-out screencap -p > "$1.png"
         python3 -c "from PIL import Image; Image.open('$1.png').resize((448,997)).save('$1_s.png')" ;;
esac
