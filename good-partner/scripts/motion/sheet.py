"""Contact sheet: frames in a grid, each labelled. usage:
sheet.py out.png cols width label1=path1 label2=path2 ...
"""
import sys
from PIL import Image, ImageDraw, ImageFont

out, cols, width = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
items = [a.split("=", 1) for a in sys.argv[4:]]
tiles = []
for label, path in items:
    im = Image.open(path).convert("RGB")
    h = round(im.height * width / im.width)
    im = im.resize((width, h))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 22)
    except OSError:
        f = ImageFont.load_default()
    d.rectangle([0, 0, 12 + 13 * len(label), 30], fill="white")
    d.text((6, 3), label, fill="red", font=f)
    tiles.append(im)
th = max(t.height for t in tiles)
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (width + 4), rows * (th + 4)), "black")
for i, t in enumerate(tiles):
    sheet.paste(t, ((i % cols) * (width + 4), (i // cols) * (th + 4)))
sheet.save(out)
print(out, sheet.size)
