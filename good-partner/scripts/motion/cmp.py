"""Reference vs app at the same clip times.

usage: cmp.py out.png ref_glob_prefix app_dir app_txt times_csv [cols]
  ref frames are matched by "_tNNNN" in their names; app frames by the OCR'd clock.
"""
import glob, subprocess, sys

out, ref_prefix, app_dir, app_txt, times = sys.argv[1:6]
cols = int(sys.argv[6]) if len(sys.argv) > 6 else 7
times = [int(x) for x in times.split(",")]

rows = []
prev = -1
for line in open(app_txt):
    i, real, t = line.split()
    t = int(t)
    if t < 0:
        continue
    while prev >= 0 and t > prev * 3 + 100:  # OCR read a trailing 0 twice
        t //= 10
    rows.append((int(i), t))
    prev = t

def app_at(target):
    i, t = min(rows, key=lambda r: abs(r[1] - target))
    return f"{app_dir}/{i:04d}.png", t

def ref_at(target):
    fs = glob.glob(f"{ref_prefix}_t{target:04d}.png")
    return fs[0] if fs else None

args = []
for k in range(0, len(times), cols):
    chunk = times[k:k + cols]
    for t in chunk:
        r = ref_at(t)
        if r:
            args.append(f"REF {t}={r}")
    for t in chunk:
        p, got = app_at(t)
        args.append(f"APP {got}={p}")
subprocess.run(["python3", "sheet.py", out, str(cols), "250", *args], check=True)
