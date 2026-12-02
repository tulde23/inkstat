"""
A made-up filled-in copy of a blank form, as a phone photo: the sample a built-in
template is tested and demonstrated on. No real data: the values come from a
truth file you write (the same shape as packages/forms/src/testing/truths.ts).

    python scripts/forms/synth.py <form.pdf> <page, from 1> <template.json> <truth.json> <out dir> [--seed N]

Writes to <out dir>:
  filled-flat.png   the page with the values handwritten into their boxes
  filled-photo.jpg  that page photographed: turned a little, in perspective, on
                    a table, unevenly lit; 1314 px on its short side (the app's
                    assets/samples/<id>.jpg is a copy of this)
  truth.json        the values written

Values go where testing/oracle.ts expects them: a single value in its box, a
row table's row i at the i-th of maxRows equal slices of the table box, a
sideways table's record i in the i-th of `records` equal cells. Ticks (true)
are drawn as an X; false and empty values are left blank.
"""
import json
import os
import random
import shutil
import sys

import fitz  # PyMuPDF
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONTS = ['C:/Windows/Fonts/Inkfree.ttf', 'C:/Windows/Fonts/segoesc.ttf']
INKS = [(20, 30, 110), (25, 25, 30), (15, 40, 120)]


def render(pdf: str, page_no: int, dpi: int = 200) -> Image.Image:
    page = fitz.open(pdf)[page_no - 1]
    pix = page.get_pixmap(dpi=dpi)
    return Image.frombytes('RGB', (pix.width, pix.height), pix.samples)


def write(d: ImageDraw.ImageDraw, rng: random.Random, W: int, H: int, x0: float, y0: float, x1: float, y1: float, value, font_path: str, ink) -> None:
    """One handwritten value inside a box (page fractions), left-aligned, fitted to the box."""
    bw, bh = (x1 - x0) * W, (y1 - y0) * H
    if value is True:
        s = min(bw, bh) * 0.6
        cx, cy = (x0 + x1) / 2 * W, (y0 + y1) / 2 * H
        d.line([(cx - s / 2, cy - s / 2), (cx + s / 2, cy + s / 2)], fill=ink, width=max(2, int(s / 8)))
        d.line([(cx - s / 2, cy + s / 2), (cx + s / 2, cy - s / 2)], fill=ink, width=max(2, int(s / 8)))
        return
    if value is False or value is None or value == '':
        return
    text = str(value)
    # Fitted to the box, but no bigger than ordinary handwriting (about 5 mm on a letter page).
    size = max(10, min(int(bh * 0.78), int(0.022 * min(W, H))))
    font = ImageFont.truetype(font_path, size)
    while size > 9 and d.textlength(text, font=font) > bw * 0.92:
        size -= 1
        font = ImageFont.truetype(font_path, size)
    tw = d.textlength(text, font=font)
    slack = max(0.0, bw - tw)
    x = x0 * W + min(slack, bw * 0.08) * rng.uniform(0.3, 1.0)
    y = (y0 + y1) / 2 * H + rng.uniform(-0.08, 0.08) * bh
    d.text((x, y), text, fill=ink, font=font, anchor='lm')


def fill(page: Image.Image, t: dict, truth: dict, rng: random.Random) -> Image.Image:
    img = page.copy()
    d = ImageDraw.Draw(img)
    W, H = img.size
    font_path = next(f for f in FONTS if os.path.exists(f))
    ink = rng.choice(INKS)
    for f in t['fields']:
        r = f.get('rect')
        if r and f['id'] in truth['fields']:
            write(d, rng, W, H, r['x'] + 0.004, r['y'], r['x'] + r['w'] - 0.004, r['y'] + r['h'], truth['fields'][f['id']], font_path, ink)
    for table in t['tables']:
        r = table.get('rect')
        rows = truth['tables'].get(table['id'], [])
        if not r:
            continue
        for i, row in enumerate(rows):
            if table['orientation'] == 'rows':
                h = r['h'] / table['maxRows']
                for c in table['columns']:
                    b = c.get('band')
                    if b and c['id'] in row:
                        y0 = r['y'] + i * h
                        frac = (i + 0.5) / table['maxRows']
                        x0 = b['x'] + b.get('lean', 0) * frac
                        write(d, rng, W, H, x0 + 0.003, y0 + h * 0.08, x0 + b['w'] - 0.003, y0 + h * 0.92, row[c['id']], font_path, ink)
            else:
                cw = table['cells']['w'] / table['records']
                slope = table.get('slope', 0)
                for f in table['fields']:
                    b = f.get('band')
                    if b and f['id'] in row:
                        x0 = table['cells']['x'] + i * cw
                        dy = slope * (x0 + cw / 2 - r['x'])
                        write(d, rng, W, H, x0 + 0.004, b['y'] + dy + b['h'] * 0.08, x0 + cw - 0.004, b['y'] + dy + b['h'] * 0.92, row[f['id']], font_path, ink)
    return img


def photograph(flat: Image.Image, rng: random.Random) -> Image.Image:
    """The page lying on a table, shot from a little off-square, unevenly lit."""
    W, H = flat.size
    pad = int(max(W, H) * 0.07)
    bg = Image.new('RGB', (W + 2 * pad, H + 2 * pad), (92, 84, 74))
    shadow = Image.new('L', bg.size, 0)
    ImageDraw.Draw(shadow).rectangle([pad + 8, pad + 12, pad + W + 8, pad + H + 12], fill=110)
    bg.paste((40, 36, 30), mask=shadow.filter(ImageFilter.GaussianBlur(18)))
    bg.paste(flat, (pad, pad))

    # A small turn and a keystone: the page corners move a few percent.
    BW, BH = bg.size
    j = lambda s: rng.uniform(-s, s)
    dst = [(j(0.02) * BW, j(0.015) * BH), (BW + j(0.02) * BW, j(0.015) * BH),
           (BW + j(0.03) * BW, BH + j(0.02) * BH), (j(0.03) * BW, BH + j(0.02) * BH)]
    src = [(0, 0), (BW, 0), (BW, BH), (0, BH)]
    coeffs = perspective_coeffs(dst, src)
    shot = bg.transform(bg.size, Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC, fillcolor=(80, 72, 64))

    # Light from one side; a little blur and noise.
    light = Image.linear_gradient('L').resize(shot.size).rotate(rng.choice([0, 90, 180, 270]), expand=False)
    light = light.point(lambda v: int(205 + v * 50 / 255))
    shot = Image.composite(shot, Image.new('RGB', shot.size, (0, 0, 0)), light)
    shot = shot.filter(ImageFilter.GaussianBlur(0.6))
    short = 1314
    scale = short / min(shot.size)
    return shot.resize((round(shot.width * scale), round(shot.height * scale)), Image.Resampling.LANCZOS)


def perspective_coeffs(src, dst):
    """Coefficients for Image.transform PERSPECTIVE mapping output points (src) to input points (dst)."""
    import numpy as np
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return list(np.linalg.solve(np.array(A, dtype=float), np.array(b, dtype=float)))


def main(argv: list[str]) -> None:
    seed = 7
    if '--seed' in argv:
        i = argv.index('--seed'); seed = int(argv[i + 1]); argv = argv[:i] + argv[i + 2:]
    pdf, page_no, template_json, truth_json, out = argv[0], int(argv[1]), argv[2], argv[3], argv[4]
    rng = random.Random(seed)
    os.makedirs(out, exist_ok=True)
    t = json.load(open(template_json, encoding='utf-8'))
    truth = json.load(open(truth_json, encoding='utf-8'))
    flat = fill(render(pdf, page_no), t, truth, rng)
    flat.save(os.path.join(out, 'filled-flat.png'))
    photograph(flat, rng).save(os.path.join(out, 'filled-photo.jpg'), quality=86)
    if os.path.abspath(truth_json) != os.path.abspath(os.path.join(out, 'truth.json')):
        shutil.copyfile(truth_json, os.path.join(out, 'truth.json'))
    print(os.path.join(out, 'filled-photo.jpg'))


if __name__ == '__main__':
    main(sys.argv[1:])
