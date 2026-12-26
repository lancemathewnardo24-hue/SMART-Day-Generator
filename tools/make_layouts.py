"""Builds the reduced photo-count backgrounds (1, 2, 3 photos) from the supplied PDFs.

Requires: pip install pikepdf numpy pillow ; poppler-utils (pdftoppm).
Usage:    python3 make_layouts.py "Mid of day Reference.pdf" SM_SMART_ORMOC.pdf <output-dir>

Nothing is redrawn. Each photo card (shadow + frame + header band) is an
original object range of the PDF content stream. For a reduced layout the
unused cards' ranges are dropped and the kept cards are only TRANSLATED
(wrapped in `q 1 0 0 1 tx ty cm ... Q`), then the page is rendered at 300 dpi.
The full-count backgrounds (make_template.py) are left untouched.

Prints the dx/dy (in PDF points, y down) to copy into js/templates.js.
"""
import subprocess
import sys
import os
import zlib
import numpy as np
import pikepdf
from PIL import Image

OP = pikepdf.Operator
K = 300 / 72
PAGE_CX = 595.2756 / 2

# sample photos, sample text, subtitle  (same ranges as make_template.py)
CEBU_BASE = [(201, 233), (308, 340), (415, 447), (522, 554), (581, 593), (594, 684)]
ORMOC_BASE = [(206, 234), (326, 354), (355, 383), (73, 85), (248, 325)]
# card object ranges (shadow + frame + header band)
CEBU_CARDS = {1: (127, 200), 2: (234, 307), 3: (341, 414), 4: (448, 521)}
ORMOC_CARDS = {1: (86, 100), 2: (101, 115), 3: (116, 130)}
# window centre X of each base slot (from js/templates.js), used to centre a card
CEBU_WIN_CX = {1: 41.6347 + 238.2987 / 2, 3: 41.6347 + 238.2987 / 2}
ORMOC_WIN_CX = {2: 39.6421 + 239.4548 / 2}


# The page background raster (/x0) has the empty card slots baked in as faint
# glass-like outlines. They are hidden behind the cards in the full layouts but
# show up as empty frames once cards are removed or moved, so for the reduced
# layouts only, that area of the raster is smoothed out (row-wise gradient from
# the clean columns on either side). Pixel box = (x0, x1, y0, y1) in raster px.
GHOST_BOX = {"cebu": (24, 932, 1004, 1122), "ormoc": (20, 930, 220, 1174)}
EDGE = 16     # width of the clean side strips used as gradient end points
FEATHER = 10  # soft vertical edge of the filled area


def smooth_ghosts(img, box):
    """img: float array HxW(xC). Replace the box by a left->right gradient."""
    x0, x1, y0, y1 = box
    out = img.copy()
    h = img.shape[0]
    # clean end-point colour per row (vertically smoothed to avoid noise)
    from scipy.ndimage import uniform_filter1d
    left = img[:, x0 - EDGE:x0].mean(1)
    right = img[:, x1:x1 + EDGE].mean(1)
    left = uniform_filter1d(left, 9, axis=0)
    right = uniform_filter1d(right, 9, axis=0)
    t = np.linspace(0, 1, x1 - x0).reshape(1, -1)
    if img.ndim == 3:
        t = t[..., None]
        L, R = left[:, None, :], right[:, None, :]
    else:
        L, R = left[:, None], right[:, None]
    fill = L + (R - L) * t
    w = np.zeros(h)
    w[y0:y1] = 1
    for i in range(FEATHER):
        w[y0 + i] = min(w[y0 + i], (i + 1) / (FEATHER + 1))
        w[y1 - 1 - i] = min(w[y1 - 1 - i], (i + 1) / (FEATHER + 1))
    w = w.reshape(-1, 1, 1) if img.ndim == 3 else w.reshape(-1, 1)
    out[:, x0:x1] = img[:, x0:x1] * (1 - w) + fill * w
    return out


def flatten_background(pdf, which):
    from pikepdf import PdfImage, Name
    x = pdf.pages[0].Resources.XObject["/x0"]
    box = GHOST_BOX[which]
    rgb = np.array(PdfImage(x).as_pil_image().convert("RGB")).astype(float)
    x.write(zlib.compress(np.clip(np.rint(smooth_ghosts(rgb, box)), 0, 255).astype("uint8").tobytes()),
            filter=Name.FlateDecode)
    if "/DecodeParms" in x:
        del x["/DecodeParms"]
    sm = x.SMask
    a = np.array(PdfImage(sm).as_pil_image().convert("L")).astype(float)
    sm.write(zlib.compress(np.clip(np.rint(smooth_ghosts(a, box)), 0, 255).astype("uint8").tobytes()),
             filter=Name.FlateDecode)
    if "/DecodeParms" in sm:
        del sm["/DecodeParms"]


def build(src, base, cards_keep, moves, out_pdf, png=None, flatten=None):
    """moves: {card_no: (dx, dy)} in points, y DOWN."""
    pdf = pikepdf.open(src)
    if flatten:
        flatten_background(pdf, flatten)
    page = pdf.pages[0]
    ops = pikepdf.parse_content_stream(page)
    drop = set()
    for a, b in base:
        drop.update(range(a, b + 1))
    for n, (a, b) in CARDS[src].items():
        if n not in cards_keep:
            drop.update(range(a, b + 1))
    out = []
    for i, op in enumerate(ops):
        for n, (dx, dy) in moves.items():
            a, b = CARDS[src][n]
            if i == a:
                out.append(([], OP("q")))
                out.append(([1, 0, 0, 1, dx, -dy], OP("cm")))
        if i not in drop:
            out.append(op)
        for n in moves:
            if i == CARDS[src][n][1]:
                out.append(([], OP("Q")))
    page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(out))
    pdf.save(out_pdf)
    if png:
        subprocess.run(["pdftoppm", "-r", "300", "-png", "-singlefile", out_pdf, png[:-4]], check=True)
        return np.array(Image.open(png).convert("RGB")).astype(int)


def card_box(src, base, n, tmp):
    """Opaque bounding box (pt) of card n: render with / without it."""
    keep_all = set(CARDS[src])
    a = build(src, base, keep_all, {}, tmp + "_a.pdf", tmp + "_a.png")
    b = build(src, base, keep_all - {n}, {}, tmp + "_b.pdf", tmp + "_b.png")
    ys, xs = np.where(np.abs(a - b).sum(2) > 150)
    return [float(v) / K for v in (xs.min(), xs.max(), ys.min(), ys.max())]


if __name__ == "__main__":
    cebu_pdf, ormoc_pdf, outdir = sys.argv[1:4]
    os.makedirs(outdir, exist_ok=True)
    CARDS = {cebu_pdf: CEBU_CARDS, ormoc_pdf: ORMOC_CARDS}
    tmp = os.path.join(outdir, "_tmp")

    # ---- Cebu ----
    box = {n: card_box(cebu_pdf, CEBU_BASE, n, tmp) for n in (1, 3)}
    block_cx = (box[1][2] + box[3][3]) / 2            # vertical centre of the 4-card block
    DX = PAGE_CX - CEBU_WIN_CX[3]                      # centre a left-column card
    DY1 = block_cx - (box[1][2] + box[1][3]) / 2       # centre one card vertically
    print("cebu DX", round(DX, 4), "DY(1 photo)", round(DY1, 4))
    layouts = {
        3: ({1, 2, 3}, {3: (DX, 0)}),
        2: ({1, 3}, {1: (DX, 0), 3: (DX, 0)}),
        1: ({1}, {1: (DX, DY1)}),
    }
    for n, (keep, mv) in layouts.items():
        build(cebu_pdf, CEBU_BASE, keep, mv, f"{tmp}_c{n}.pdf",
              os.path.join(outdir, f"smart-sm-cebu-kiosk-{n}.png"), flatten="cebu")

    # ---- Ormoc ----
    ob = {n: card_box(ormoc_pdf, ORMOC_BASE, n, tmp) for n in (1, 2)}
    block_cy = (ob[1][2] + ob[2][3]) / 2
    ODX = PAGE_CX - ORMOC_WIN_CX[2]
    ODY1 = block_cy - (ob[1][2] + ob[1][3]) / 2
    print("ormoc DX", round(ODX, 4), "DY(1 photo)", round(ODY1, 4))
    layouts = {
        2: ({1, 2}, {2: (ODX, 0)}),
        1: ({1}, {1: (0, ODY1)}),
    }
    for n, (keep, mv) in layouts.items():
        build(ormoc_pdf, ORMOC_BASE, keep, mv, f"{tmp}_o{n}.pdf",
              os.path.join(outdir, f"smart-sm-ormoc-{n}.png"), flatten="ormoc")
    for f in os.listdir(outdir):
        if f.startswith("_tmp"):
            os.remove(os.path.join(outdir, f))
