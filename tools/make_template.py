"""Regenerates the cleaned template backgrounds from the supplied PDFs.

Requires: pip install pikepdf ; poppler-utils (pdftoppm).
Usage:    python3 make_template.py cebu "Mid of day Reference.pdf" smart-sm-cebu-kiosk
          python3 make_template.py ormoc SM_SMART_ORMOC.pdf smart-sm-ormoc

It removes ONLY the sample photos (clipped scenery groups), the sample
HEADER/CAPTION text objects and the "... OF DAY ACTIVITY" subtitle text
object from the page content stream, then renders the page at 300 dpi.
Everything else (logo, report name, frames, artwork) stays untouched.
The operator ranges below are specific to the two supplied PDFs (Canva
exports) and will not apply to other files.
"""
import subprocess
import sys
import pikepdf

REMOVE = {
    "cebu": [(201, 233), (308, 340), (415, 447), (522, 554),   # sample photos
             (581, 593),                                       # subtitle (drawn live by the app)
             (594, 684)],                                      # sample header/caption text
    "ormoc": [(206, 234), (326, 354), (355, 383),              # sample photos
              (73, 85),                                        # subtitle (drawn live by the app)
              (248, 325)],                                     # sample header/caption text
}

which, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
pdf = pikepdf.open(src)
page = pdf.pages[0]
ops = pikepdf.parse_content_stream(page)
drop = set()
for a, b in REMOVE[which]:
    drop.update(range(a, b + 1))

page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(
    [op for i, op in enumerate(ops) if i not in drop]))
pdf.save(out + ".pdf")
subprocess.run(["pdftoppm", "-r", "300", "-png", "-singlefile", out + ".pdf", out], check=True)
