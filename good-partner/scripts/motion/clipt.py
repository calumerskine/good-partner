"""Extract frames from a device recording and read the dev clip clock on each.

usage: clipt.py video.mp4 start_s dur_s outdir [fps]
Writes outdir/NNNN.png (full frame) and prints "index real_s t" per frame.
The readout box: x 590-830, y 108-178 on a 1080-wide frame.
"""
import os, re, subprocess, sys
from PIL import Image, ImageOps

video, start, dur, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
fps = float(sys.argv[5]) if len(sys.argv) > 5 else 30
os.makedirs(out, exist_ok=True)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", video,
                "-vf", f"fps={fps}", f"{out}/%04d.png"], check=True)
rows = []
for name in sorted(os.listdir(out)):
    if not name.endswith(".png") or name.startswith("ro_"):
        continue
    i = int(name[:4])
    im = Image.open(f"{out}/{name}").convert("L")
    ro = im.crop((600, 112, 830, 175))
    ro = ImageOps.invert(ro).resize((ro.width * 2, ro.height * 2))
    ro = ro.point(lambda p: 0 if p < 140 else 255)
    ro.save(f"{out}/ro_{name}")
    txt = subprocess.run(["tesseract", f"{out}/ro_{name}", "-", "--psm", "7",
                          "-c", "tessedit_char_whitelist=t0123456789 "],
                         capture_output=True, text=True).stdout
    m = re.search(r"(\d+)", txt)
    t = int(m.group(1)) if m else -1
    rows.append((i, start + (i - 1) / fps, t))
    print(f"{i:04d} {start + (i - 1) / fps:7.3f} {t}")
