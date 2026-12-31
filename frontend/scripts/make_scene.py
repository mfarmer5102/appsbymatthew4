"""Draws the pixel art behind the site: the scenery tiles and the runner's two frames.

Everything here is drawn at 1x and scaled up in CSS with `image-rendering: pixelated`.
The PNGs in src/assets/scene are committed, so this only needs running to change them:

    pip install pillow && python3 scripts/make_scene.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/assets/scene'
CLEAR = (0, 0, 0, 0)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

DAY = dict(
    sky=['#4aa8ee', '#6bbcf4', '#90d0f8', '#b9e3fb', '#def3fd'],
    cloud='#ffffff', cloud_shade='#cfe8f8',
    far='#8fb6dc', far_light='#b4d1ec', far_shade='#7aa3cd', snow='#ffffff',
    hill='#5fb36a', hill_light='#86cc7c', hill_shade='#479a5b',
    leaf='#2f8a52', leaf_light='#55ab61', leaf_shade='#1f6b45', trunk='#5c3417',
    grass='#4fae4b', grass_light='#8bd663', grass_shade='#2f7f3d',
    soil='#8a5430', soil_light='#a96d40', soil_shade='#6a3c20', stone='#b9977a',
)
NIGHT = dict(
    sky=['#0d1230', '#131a42', '#1b2556', '#26336b', '#374683'],
    cloud='#2d3a72', cloud_shade='#222d5e',
    far='#1f2b5c', far_light='#2c3b74', far_shade='#19234d', snow='#8f9fd6',
    hill='#17324a', hill_light='#214560', hill_shade='#11273c',
    leaf='#0f2b38', leaf_light='#1b4450', leaf_shade='#0a1f2b', trunk='#1c1520',
    grass='#24604f', grass_light='#3f8a66', grass_shade='#17443c',
    soil='#3a2536', soil_light='#4c3245', soil_shade='#2a1a29', stone='#6a4f60',
)


def rgb(value):
    return tuple(int(value[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def sky(p):
    """A dithered gradient that starts from the flat colour CSS paints above it."""
    w, h = 4, 150
    im = Image.new('RGBA', (w, h))
    colors = [rgb(c) for c in p['sky']]
    for y in range(h):
        t = y / (h - 1) * (len(colors) - 1)
        i = min(int(t), len(colors) - 2)
        for x in range(w):
            im.putpixel((x, y), colors[i + (t - i > (BAYER[y % 4][x] + .5) / 16)])
    return im


def clouds(p):
    w, h = 360, 70
    im = Image.new('RGBA', (w, h), CLEAR)
    d = ImageDraw.Draw(im)
    for cx, cy, s in ((46, 22, 1.0), (150, 46, .7), (236, 14, .8), (318, 44, 1.1)):
        puffs = [(-17, 3, 7), (-7, -2, 10), (6, -4, 12), (18, 2, 8)]
        for color, dy in (('cloud_shade', 0), ('cloud', -2)):
            for px, py, r in puffs:
                r *= s
                x, y = cx + px * s, cy + py * s + dy
                d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(p[color]))
        base = int(cy + 6 * s)
        for x in range(w):
            for y in range(base - 3, min(base + 20, h)):
                if abs(x - cx) < 40 * s and im.getpixel((x, y))[3]:
                    im.putpixel((x, y), rgb(p['cloud_shade']) if y < base else CLEAR)
    return im


def stars():
    w, h = 240, 130
    im = Image.new('RGBA', (w, h), CLEAR)
    rng = random.Random(7)
    for _ in range(58):
        x, y = rng.randrange(2, w - 2), rng.randrange(2, h - 2)
        im.putpixel((x, y), rng.choice([(255, 255, 255, 255), (170, 186, 240, 255)]))
    for x, y in ((40, 24), (121, 60), (200, 18), (176, 96)):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            im.putpixel((x + dx, y + dy), (255, 255, 255, 255))
    return im


def far(p):
    """Mountains, lit from the upper left."""
    w, h = 360, 96
    im = Image.new('RGBA', (w, h), CLEAR)
    peaks = [(30, 30, 1.0), (104, 8, .95), (168, 40, 1.15), (232, 18, .9), (306, 34, 1.05)]
    for x in range(w):
        best = None
        for px, py, slope in peaks:
            for wrap in (-w, 0, w):
                dx = x - (px + wrap)
                y = py + abs(dx) * slope
                if best is None or y < best[0]:
                    best = (y, dx, py)
        y, dx, py = best
        top = int(y + (math.sin(x * .9) + math.sin(x * .37)) * 1.2)
        for yy in range(max(top, 0), h):
            lit = dx + (yy - py) * .28 + math.sin(yy * .8) * 2 < 0
            color = 'far_light' if lit else 'far'
            if yy < py + 13 + math.sin(dx * 1.4) * 3:
                color = 'snow' if lit else 'far_light'
            elif not lit and dx > (yy - py) * .5:
                color = 'far_shade'
            im.putpixel((x, yy), rgb(p[color]))
    return im


def tree(d, p, x, base, s):
    d.rectangle([x - 1, base - 6 * s, x + 1, base], fill=rgb(p['trunk']))
    r = 7 * s
    cy = base - 6 * s - r * .7
    d.ellipse([x - r, cy - r, x + r, cy + r], fill=rgb(p['leaf_shade']))
    d.ellipse([x - r, cy - r, x + r - 2, cy + r - 3], fill=rgb(p['leaf']))
    d.ellipse([x - r + 2, cy - r + 1, x + 1, cy], fill=rgb(p['leaf_light']))


def near(p):
    w, h = 360, 80
    im = Image.new('RGBA', (w, h), CLEAR)
    d = ImageDraw.Draw(im)

    def ridge(x, base, a1, k1, a2, k2, phase):
        t = 2 * math.pi * x / w
        return int(base - a1 * math.sin(k1 * t + phase) - a2 * math.sin(k2 * t))

    back = [ridge(x, 32, 11, 2, 4, 5, 1.2) for x in range(w)]
    front = [ridge(x, 54, 9, 3, 3, 4, 3.4) for x in range(w)]
    for x in range(w):
        for y in range(back[x], h):
            d.point((x, y), rgb(p['hill_light'] if y < back[x] + 3 else p['hill']))
    for x, s in ((24, 1), (38, .8), (142, 1.1), (156, .8), (170, 1), (262, .9), (322, 1.1)):
        tree(d, p, x, back[x] + 3, s)
    for x in range(w):
        for y in range(front[x], h):
            d.point((x, y), rgb(p['hill'] if y < front[x] + 2 else p['hill_shade']))
    for x, s in ((74, 1.2), (92, .9), (206, 1.3), (224, 1), (296, 1.2)):
        tree(d, p, x, front[x] + 3, s)
    return im


def ground(p):
    w, h = 96, 40
    im = Image.new('RGBA', (w, h), rgb(p['soil']))
    d = ImageDraw.Draw(im)
    rng = random.Random(11)
    for x in range(w):
        depth = 6 + (x * 7 % 5 > 2) + (x // 3 % 4 == 1) * 2
        for y in range(depth + 2):
            color = 'grass_light' if y < 2 else 'grass' if y < depth - 1 else 'grass_shade'
            im.putpixel((x, y), rgb(p['soil_shade'] if y >= depth else p[color]))
    for _ in range(15):
        x, y = rng.randrange(1, w - 8), rng.randrange(13, h - 4)
        s = rng.choice([2, 3, 4])
        d.rectangle([x, y, x + s, y + 1], fill=rgb(p[rng.choice(['soil_light', 'soil_shade'])]))
    for x, y in ((14, 24), (52, 17), (78, 30)):
        d.rectangle([x, y, x + 4, y + 3], fill=rgb(p['soil_shade']))
        d.rectangle([x, y, x + 3, y + 2], fill=rgb(p['stone']))
    return im


def orb(night):
    im = Image.new('RGBA', (26, 26), CLEAR)
    d = ImageDraw.Draw(im)
    if night:
        d.ellipse([1, 1, 24, 24], fill=rgb('#dfe6ff'))
        for box in ([7, 6, 11, 10], [15, 12, 20, 17], [8, 16, 10, 18]):
            d.ellipse(box, fill=rgb('#b5c1ee'))
    else:
        d.ellipse([1, 1, 24, 24], fill=rgb('#ffd84a'))
        d.ellipse([3, 3, 19, 19], fill=rgb('#fff0a0'))
    return im


def runner():
    """Snap the logo back to its native 64px grid, then draw a standing frame from it."""
    logo = Image.open(ROOT / 'src/assets/logo.png').convert('RGBA')
    run = logo.resize((64, 64), Image.BOX)
    px = run.load()
    for y in range(64):
        for x in range(64):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a > 127 else CLEAR

    ink, red, dark = (0, 0, 0, 255), (214, 30, 38, 255), (150, 24, 32, 255)
    blue, navy = (11, 78, 130, 255), (8, 54, 96, 255)
    skin, shade, shoe = (236, 165, 119, 255), (200, 120, 90, 255), (34, 34, 38, 255)

    stand = run.copy()
    d = ImageDraw.Draw(stand)
    d.rectangle([18, 42, 63, 63], fill=CLEAR)
    d.rectangle([0, 46, 63, 63], fill=CLEAR)
    d.rectangle([33, 37, 63, 63], fill=CLEAR)
    d.rectangle([32, 34, 38, 41], fill=red)
    d.rectangle([22, 34, 22, 52], fill=ink)
    d.rectangle([39, 33, 39, 52], fill=ink)
    d.rectangle([23, 42, 38, 51], fill=blue)
    d.rectangle([23, 42, 24, 51], fill=navy)
    d.rectangle([30, 46, 31, 51], fill=ink)
    d.rectangle([23, 41, 38, 41], fill=dark)
    d.rectangle([23, 52, 38, 52], fill=ink)
    for x in (23, 32):
        d.rectangle([x, 52, x + 6, 58], fill=ink)
        d.rectangle([x + 1, 52, x + 5, 58], fill=skin)
        d.rectangle([x + 1, 52, x + 5, 52], fill=shade)
        d.rectangle([x + 1, 53, x + 1, 58], fill=shade)
        d.rectangle([x, 58, x + 9, 62], fill=ink)
        d.rectangle([x + 1, 59, x + 7, 61], fill=shoe)

    sheet = Image.new('RGBA', (128, 64), CLEAR)
    sheet.paste(stand, (0, 0))
    sheet.paste(run, (64, 0))
    return sheet


OUT.mkdir(parents=True, exist_ok=True)
runner().save(OUT / 'runner.png', optimize=True)
stars().save(OUT / 'stars.png', optimize=True)
for name, palette in (('day', DAY), ('night', NIGHT)):
    for draw in (sky, clouds, far, near, ground):
        draw(palette).save(OUT / f'{draw.__name__}-{name}.png', optimize=True)
    orb(name == 'night').save(OUT / f'orb-{name}.png', optimize=True)
