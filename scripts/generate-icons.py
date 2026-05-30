from PIL import Image, ImageDraw
import os

SIZES = [16, 48, 128]
OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'extension', 'icons')

BG = (15, 15, 35)
TEAL = (78, 204, 163)
ROSE = (233, 69, 96)
ACCENT = (79, 172, 254)

def interpolate(c1, c2, t):
    return tuple(int(a + (b - a) * t) for a, b in zip(c1, c2))

def create_icon(size):
    img = Image.new('RGBA', (size, size), BG + (255,))
    draw = ImageDraw.Draw(img)

    cx, cy = size // 2, size // 2
    r = size * 0.38

    pts = [
        (cx, cy - r),
        (cx + r, cy),
        (cx, cy + r),
        (cx - r, cy),
    ]

    for i in range(4):
        p1 = pts[i]
        p2 = pts[(i + 1) % 4]
        t = i / 4
        color = interpolate(TEAL, ROSE, t)
        draw.polygon([cx, cy, p1, p2], fill=color + (220,))

    ir = r * 0.42
    inner = [
        (cx, cy - ir),
        (cx + ir, cy),
        (cx, cy + ir),
        (cx - ir, cy),
    ]

    for i in range(4):
        p1 = inner[i]
        p2 = inner[(i + 1) % 4]
        draw.polygon([cx, cy, p1, p2], fill=BG + (230,))

    hr = r * 0.18
    draw.ellipse(
        [cx - hr, cy - hr, cx + hr, cy + hr],
        fill=TEAL + (255,)
    )

    return img

if __name__ == '__main__':
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in SIZES:
        img = create_icon(size)
        path = os.path.join(OUT_DIR, f'icon{size}.png')
        img.save(path, 'PNG')
        print(f'Created {path} ({size}x{size})')
