"""Drops " (KIOSK)" from the baked-in title of the supplied Cebu PDFs.

Usage: python3 trim_title.py <in.pdf> <out.pdf> <first-op> <last-op>
(first/last op = the title's BDC..EMC range: 568-580 in the original Cebu
PDF, 854-866 in the Manpower PDF.)

Nothing is redrawn: the title's own glyph run is shortened by its last eight
glyphs and the run is moved right by half the removed width, so the title stays
centred where it was. Op numbers do not change, so the other build tools can
use the output PDF as their source.
"""
import sys
import pikepdf

src, dst, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
OPTICAL = 0.48                    # pt, measured: old ink centre 292.68, new 292.20 without it
REMOVE = 8                       # " (KIOSK)" = space ( K I O S K )
pdf = pikepdf.open(src)
page = pdf.pages[0]
ops = pikepdf.parse_content_stream(page)
cm_i = next(i for i in range(a, b + 1) if str(ops[i][1]) == "cm")
tj_i = next(i for i in range(a, b + 1) if str(ops[i][1]) == "TJ")
font_name = next(str(o[0]) for o, op in ops[a:b + 1] if str(op) == "Tf")
size = next(float(o[1]) for o, op in ops[a:b + 1] if str(op) == "Tf")
scale = float(ops[cm_i][0][0])

font = page.Resources.Font[font_name]
cid = font.DescendantFonts[0]
dw = float(cid.get("/DW", 1000))
wmap, w = {}, cid.get("/W", [])
i = 0
while i < len(w):                # CID font /W array: c [w1 w2 ..] or c1 c2 w
    first = int(w[i])
    if isinstance(w[i + 1], pikepdf.Array):
        for k, v in enumerate(w[i + 1]):
            wmap[first + k] = float(v)
        i += 2
    else:
        for c in range(first, int(w[i + 1]) + 1):
            wmap[c] = float(w[i + 2])
        i += 3

arr = list(ops[tj_i][0][0])
glyphs = [(int.from_bytes(bytes(x), "big"), arr[k + 1] if k + 1 < len(arr) else 0)
          for k, x in enumerate(arr) if isinstance(x, pikepdf.String)]
# advance of each glyph in page points (glyph width minus its TJ adjustment)
adv = [(wmap.get(c, dw) - float(adj)) / 1000 * size * scale for c, adj in glyphs]
removed = sum(adv[-REMOVE:])
kept = glyphs[:-REMOVE]
new = []
for k, (c, adj) in enumerate(kept):
    new.append(pikepdf.String(c.to_bytes(2, "big")))
    if k < len(kept) - 1:
        new.append(adj)
ops[tj_i] = ([pikepdf.Array(new)], ops[tj_i][1])
cm = [float(x) for x in ops[cm_i][0]]
cm[4] += removed / 2 + OPTICAL      # + keeps the INK centre where it was (the old run ended in a round bracket)
ops[cm_i] = ([float(x) for x in cm], ops[cm_i][1])
page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(ops))
pdf.save(dst)
print("removed width %.3f pt; moved right %.3f pt" % (removed, removed / 2))
