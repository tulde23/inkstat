"""
A template's boxes drawn over its page, to check them by eye.

    python scripts/forms/overlay.py <page.png> <template.json> <out.png> [truth.json]

Blue: single values. Green: table boxes. Orange: a row table's columns, or a
sideways table's printed rows. Purple: a sideways table's record cells. With a
truth file, each written value is printed where the reader will look for it.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

BLUE, GREEN, ORANGE, PURPLE, RED = (47, 93, 168), (47, 111, 62), (194, 97, 12), (120, 60, 160), (200, 30, 30)


def main(page_png: str, template_json: str, out: str, truth_json: str | None = None) -> None:
    img = Image.open(page_png).convert('RGB')
    W, H = img.size
    t = json.load(open(template_json, encoding='utf-8'))
    truth = json.load(open(truth_json, encoding='utf-8')) if truth_json else None
    over = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    font = ImageFont.truetype('arial.ttf', 11)

    def box(r, color, label=None, width=2):
        x0, y0, x1, y1 = r['x'] * W, r['y'] * H, (r['x'] + r['w']) * W, (r['y'] + r['h']) * H
        d.rectangle([x0, y0, x1, y1], outline=color + (255,), fill=color + (28,), width=width)
        if label:
            d.text((x0 + 2, y0 + 1), label, fill=color + (255,), font=font)

    for f in t['fields']:
        if f.get('rect'):
            box(f['rect'], BLUE, f['id'])
    for table in t['tables']:
        r = table.get('rect')
        if not r:
            continue
        box(r, GREEN, table['id'], 3)
        if table['orientation'] == 'rows':
            n = table['maxRows']
            for i in range(1, n):
                y = (r['y'] + r['h'] * i / n) * H
                d.line([(r['x'] * W, y), ((r['x'] + r['w']) * W, y)], fill=GREEN + (90,), width=1)
            for c in table['columns']:
                b = c.get('band')
                if b:
                    lean = b.get('lean', 0)
                    pts = [(b['x'] * W, r['y'] * H), ((b['x'] + b['w']) * W, r['y'] * H),
                           ((b['x'] + b['w'] + lean) * W, (r['y'] + r['h']) * H), ((b['x'] + lean) * W, (r['y'] + r['h']) * H)]
                    d.polygon(pts, outline=ORANGE + (255,))
                    d.text((b['x'] * W + 2, r['y'] * H - 12), c['id'], fill=ORANGE + (255,), font=font)
        else:
            cells = table['cells']
            n = table['records']
            for i in range(n):
                cw = cells['w'] / n
                box({'x': cells['x'] + i * cw, 'y': r['y'], 'w': cw, 'h': r['h']}, PURPLE, None, 1)
            for f in table['fields']:
                b = f.get('band')
                if b:
                    box({'x': r['x'], 'y': b['y'], 'w': r['w'], 'h': b['h']}, ORANGE, f['id'], 1)

    if truth:
        # Where the reader will look for each value (same placement as testing/oracle.ts writeTruth).
        for f in t['fields']:
            v = truth['fields'].get(f['id'])
            if v is not None and f.get('rect'):
                r = f['rect']
                d.text(((r['x'] + r['w'] / 2) * W, (r['y'] + r['h'] / 2) * H), str(v), fill=RED + (255,), font=font, anchor='mm')
        for table in t['tables']:
            for i, row in enumerate(truth['tables'].get(table['id'], [])):
                r = table['rect']
                if table['orientation'] == 'rows':
                    h = r['h'] / table['maxRows']
                    for c in table['columns']:
                        if c['id'] in row and c.get('band'):
                            b = c['band']
                            d.text(((b['x'] + b['w'] / 2) * W, (r['y'] + (i + 0.5) * h) * H), str(row[c['id']]), fill=RED + (255,), font=font, anchor='mm')
                else:
                    w = table['cells']['w'] / table['records']
                    for f in table['fields']:
                        if f['id'] in row and f.get('band'):
                            b = f['band']
                            d.text(((table['cells']['x'] + (i + 0.5) * w) * W, (b['y'] + b['h'] / 2) * H), str(row[f['id']]), fill=RED + (255,), font=font, anchor='mm')

    Image.alpha_composite(img.convert('RGBA'), over).convert('RGB').save(out)
    print(out)


if __name__ == '__main__':
    main(*sys.argv[1:5])
