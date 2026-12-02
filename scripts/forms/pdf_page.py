"""
A blank form's page, measured: render it and list its printed words and ruled lines.

    python scripts/forms/pdf_page.py <form.pdf> <page, from 1> <out dir>

Writes to <out dir>:
  page.png    the page at 150 dpi, to look at and to draw boxes over (overlay.py)
  lines.json  printed text as TextLine[] (fractions of the page), the input to
              scripts/make-anchors.ts for the template's anchors
  layout.txt  every word and every ruled line with its position, rounded, to
              measure boxes from: a box sits between the ruled lines around it

All positions are fractions of the page: x from the left edge, y from the top.
"""
import json
import os
import sys

import fitz  # PyMuPDF


def main(pdf: str, page_no: int, out: str) -> None:
    os.makedirs(out, exist_ok=True)
    doc = fitz.open(pdf)
    page = doc[page_no - 1]
    # Positions as the page is shown: a page stored turned (/Rotate) is turned back.
    m = page.rotation_matrix
    W, H = page.rect.width, page.rect.height
    page.get_pixmap(dpi=150).save(os.path.join(out, 'page.png'))

    def norm(x0, y0, x1, y1):
        return {'x': round(x0 / W, 4), 'y': round(y0 / H, 4), 'w': round((x1 - x0) / W, 4), 'h': round((y1 - y0) / H, 4)}

    # Words grouped into the PDF's own lines (block, line), like OCR lines.
    words = []
    for w in page.get_text('words'):  # x0, y0, x1, y1, text, block, line, word
        r = fitz.Rect(w[:4]) * m
        words.append((r.x0, r.y0, r.x1, r.y1, *w[4:]))
    groups: dict[tuple[int, int], list] = {}
    for w in words:
        groups.setdefault((w[5], w[6]), []).append(w)
    lines = []
    for key in sorted(groups):
        ws = sorted(groups[key], key=lambda w: w[0])
        x0 = min(w[0] for w in ws); y0 = min(w[1] for w in ws)
        x1 = max(w[2] for w in ws); y1 = max(w[3] for w in ws)
        lines.append({
            'text': ' '.join(w[4] for w in ws),
            'rect': norm(x0, y0, x1, y1),
            'words': [{'text': w[4], 'rect': norm(w[0], w[1], w[2], w[3])} for w in ws],
        })
    with open(os.path.join(out, 'lines.json'), 'w', encoding='utf-8') as f:
        json.dump(lines, f)

    # Ruled lines: drawn segments and the edges of drawn rectangles.
    hs, vs = set(), set()
    for d in page.get_drawings():
        for item in d['items']:
            if item[0] == 'l':
                a, b = item[1] * m, item[2] * m
                if abs(a.y - b.y) < 1 and abs(a.x - b.x) > 6:
                    hs.add((round(a.y / H, 3), round(min(a.x, b.x) / W, 3), round(max(a.x, b.x) / W, 3)))
                elif abs(a.x - b.x) < 1 and abs(a.y - b.y) > 6:
                    vs.add((round(a.x / W, 3), round(min(a.y, b.y) / H, 3), round(max(a.y, b.y) / H, 3)))
            elif item[0] == 're':
                r = item[1] * m
                if r.width > 6 and r.height <= 2:  # a filled thin rect is a rule
                    hs.add((round(r.y0 / H, 3), round(r.x0 / W, 3), round(r.x1 / W, 3)))
                elif r.height > 6 and r.width <= 2:
                    vs.add((round(r.x0 / W, 3), round(r.y0 / H, 3), round(r.y1 / H, 3)))
                elif r.width > 6 and r.height > 6:
                    hs.add((round(r.y0 / H, 3), round(r.x0 / W, 3), round(r.x1 / W, 3)))
                    hs.add((round(r.y1 / H, 3), round(r.x0 / W, 3), round(r.x1 / W, 3)))
                    vs.add((round(r.x0 / W, 3), round(r.y0 / H, 3), round(r.y1 / H, 3)))
                    vs.add((round(r.x1 / W, 3), round(r.y0 / H, 3), round(r.y1 / H, 3)))

    with open(os.path.join(out, 'layout.txt'), 'w', encoding='utf-8') as f:
        f.write(f'page {page_no} of {len(doc)}, {W:.0f} x {H:.0f} pt (aspect w/h {W / H:.4f})\n\n')
        f.write('WORDS (x0 y0 x1 y1  text), by line\n')
        for l in lines:
            r = l['rect']
            f.write(f"{r['x']:.3f} {r['y']:.3f} {r['x'] + r['w']:.3f} {r['y'] + r['h']:.3f}  {l['text']}\n")
        f.write('\nHORIZONTAL RULES (y  x0..x1)\n')
        for y, x0, x1 in sorted(hs):
            f.write(f'{y:.3f}  {x0:.3f}..{x1:.3f}\n')
        f.write('\nVERTICAL RULES (x  y0..y1)\n')
        for x, y0, y1 in sorted(vs):
            f.write(f'{x:.3f}  {y0:.3f}..{y1:.3f}\n')
    print(f'{out}: {len(lines)} text lines, {len(hs)} horizontal and {len(vs)} vertical rules, {len(doc)} page(s)')


if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]), sys.argv[3])
