"""Builds the 'SM Cebu (Kiosk) with Manpower' template from the supplied PDF.

Usage: python3 make_template_sod.py <pdf> <output-dir>
Needs: pikepdf, numpy, pillow, poppler-utils (pdftoppm).

Removes ONLY what the app draws live: sample photos, header/caption text, the
"MID OF DAY ACTIVITY" subtitle, the three panel headings, the manpower /
checklist / notes / date text and the 8 small icons (person + check marks).
Everything else (logo, title, frames, panels, "Manpower", "DATE", footer
art) stays as original PDF pixels. The 8 icons are exported as separate
transparent PNGs rendered from their own PDF objects so the app can draw only
the rows that are filled in.
"""
import json
import os
import subprocess
import sys
import numpy as np
import pikepdf
from PIL import Image

OP = pikepdf.Operator
K = 300 / 72
# (first op, last op) of each removed object
SCENERY = [(201, 233), (308, 340), (415, 447)]
TEXTS = [(867, 879), (880, 944), (945, 957), (971, 1044), (1045, 1057), (1058, 1109),
         (1206, 1218), (1337, 1349), (1350, 1362)]
PERSON = [(553, 576), (577, 600), (601, 624), (625, 648)]
CHECK = [(745, 768), (769, 792), (793, 816), (817, 840)]


def build(pdf_path, remove, out_pdf, keep_only=None, backdrop=None):
    pdf = pikepdf.open(pdf_path)
    page = pdf.pages[0]
    ops = pikepdf.parse_content_stream(page)
    if keep_only is not None:
        out = []
        if backdrop is not None:
            out += [([], OP("q")), ([backdrop, backdrop, backdrop], OP("rg")),
                    ([-10, -10, 620, 870], OP("re")), ([], OP("f")), ([], OP("Q"))]
        a, b = keep_only
        out += ops[a:b + 1]
    else:
        drop = set()
        for a, b in remove:
            drop.update(range(a, b + 1))
        out = [o for i, o in enumerate(ops) if i not in drop]
    page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(out))
    pdf.save(out_pdf)


def render(pdf, png):
    subprocess.run(["pdftoppm", "-r", "300", "-png", "-singlefile", pdf, png[:-4]],
                   check=True, stderr=subprocess.DEVNULL)
    return np.array(Image.open(png).convert("RGB")).astype(float)


if __name__ == "__main__":
    src, outdir = sys.argv[1:3]
    os.makedirs(outdir, exist_ok=True)
    tmp = os.path.join(outdir, "_t")
    allrm = SCENERY + TEXTS + PERSON + CHECK
    build(src, allrm, tmp + ".pdf")
    bg = render(tmp + ".pdf", os.path.join(outdir, "smart-sm-cebu-manpower.png"))
    print("background", bg.shape)

    sprites = {}
    for kind, rng in (("person", PERSON), ("check", CHECK)):
        for i, r in enumerate(rng):
            build(src, [], tmp + "w.pdf", keep_only=r)
            build(src, [], tmp + "b.pdf", keep_only=r, backdrop=0)
            w = render(tmp + "w.pdf", tmp + "w.png")
            b = render(tmp + "b.pdf", tmp + "b.png")
            alpha = 1 - (w - b).mean(2) / 255.0           # exact coverage
            ys, xs = np.where(alpha > 0.004)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            a = np.clip(alpha[y0:y1, x0:x1], 1e-6, 1)
            rgb = np.clip(b[y0:y1, x0:x1] / a[..., None], 0, 255)   # un-premultiply
            img = np.dstack([rgb, a * 255]).round().astype("uint8")
            name = f"icon-{kind}-{i + 1}.png"
            Image.fromarray(img, "RGBA").save(os.path.join(outdir, name))
            sprites[name] = dict(x=round(x0 / K, 4), y=round(y0 / K, 4),
                                 w=round((x1 - x0) / K, 4), h=round((y1 - y0) / K, 4))
    json.dump(sprites, open(os.path.join(outdir, "icons.json"), "w"), indent=1)
    for f in os.listdir(outdir):
        if f.startswith("_t"):
            os.remove(os.path.join(outdir, f))
    print(json.dumps(sprites, indent=1))
