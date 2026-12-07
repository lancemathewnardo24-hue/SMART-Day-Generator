"""Regenerates assets/template-background.png from the supplied PDF.

Requires: pip install pikepdf ; poppler-utils (pdftoppm).
Usage:    python3 make_template.py "Mid of day Reference.pdf" template-background

It removes ONLY the four sample photos (clipped scenery groups) and the
sample HEADER/CAPTION text objects and the subtitle text object from the page content stream, then
renders the page at 300 dpi. Operator indices are specific to the supplied
PDF (Canva export) and will not apply to other files.
"""
import subprocess
import sys
import pikepdf

src, out = sys.argv[1], sys.argv[2]
pdf = pikepdf.open(src)
page = pdf.pages[0]
ops = pikepdf.parse_content_stream(page)

REMOVE = [(201, 233), (308, 340), (415, 447), (522, 554),  # sample photos
          (581, 593),                                      # "MID OF DAY ACTIVITY" subtitle (drawn live by the app)
          (594, 684)]                                      # sample header/caption text
drop = set()
for a, b in REMOVE:
    drop.update(range(a, b + 1))

page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(
    [op for i, op in enumerate(ops) if i not in drop]))
pdf.save(out + ".pdf")
subprocess.run(["pdftoppm", "-r", "300", "-png", "-singlefile", out + ".pdf", out], check=True)
