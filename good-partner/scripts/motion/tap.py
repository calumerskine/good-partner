"""Tap an on-screen element by its text or accessibility label (uiautomator).

usage: tap.py SERIAL "text or label" [--scroll N] [--contains]
Scrolls down up to N times looking for it. Prints the tapped centre.
"""
import re, subprocess, sys, time

serial, want = sys.argv[1], sys.argv[2]
scroll = int(sys.argv[sys.argv.index("--scroll") + 1]) if "--scroll" in sys.argv else 0
contains = "--contains" in sys.argv

def adb(*a):
    return subprocess.run(["adb", "-s", serial, *a], capture_output=True, text=True).stdout

def find():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    xml = adb("exec-out", "cat", "/sdcard/ui.xml")
    for node in re.finditer(r"<node [^>]*>", xml):
        n = node.group(0)
        vals = re.findall(r'(?:text|content-desc)="([^"]*)"', n)
        hit = any((want in v) if contains else (v == want) for v in vals)
        if hit:
            b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
            x1, y1, x2, y2 = map(int, b.groups())
            return (x1 + x2) // 2, (y1 + y2) // 2
    return None

size = adb("shell", "wm", "size").split()[-1]
W, H = map(int, size.split("x"))
for i in range(scroll + 1):
    p = find()
    if p:
        adb("shell", "input", "tap", str(p[0]), str(p[1]))
        print("tapped", want, p)
        sys.exit(0)
    adb("shell", "input", "swipe", str(W // 2), str(int(H * 0.75)), str(W // 2), str(int(H * 0.3)), "400")
    time.sleep(0.6)
print("not found:", want)
sys.exit(1)
