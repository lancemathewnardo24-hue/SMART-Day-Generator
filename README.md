# SMART SM — Mid of Day / Start of Day Activity Generator

A free, static web app with two report templates: **SM Cebu** with four photos and **SM Ormoc** with three photos. Upload the photos, choose an activity category for each, preview the report, and download it as a high-resolution PNG. Everything runs in the browser: no server, no login, no uploads, nothing stored.

## How to use

1. Open the site.
2. Choose the **Template** (SM Cebu = four photos, SM Ormoc = three photos: one wide on top, two below, **SM Cebu with Manpower** = three photos plus Manpower, Checklist, Operational Notes and Date panels). The page shows only the photo cards that template has.
   Then pick **Number of photos** if you need fewer (Cebu: 4, 3, 2 or 1; Ormoc: 3, 2 or 1). The report re-lays itself out: with three on Cebu the bottom photo is centered; with two on Cebu the photos are stacked and centered; one photo is centered on the page. On Ormoc the wide photo stays on top and a second photo is centered below it. Photos you already added stay in their cards, so raising the count again brings them back.
   For the Manpower template a **Report details** box appears: the panel/checklist/notes titles, four *role : name* rows for Manpower, four checklist items, the operational notes and the date (defaults to today). Rows or items left empty are simply left out, together with their icon; filled ones fill the panel from the top. Long text shrinks to fit, and notes that are still too long end with "…". This template always has three photos, so the photo-count box is locked.
3. Choose the **Report title** (Mid of Day Activity, Start of Day Activity, or Custom) — this is the subtitle under the report name.
4. Add a photo to each card (click, or drag and drop). JPG, PNG and WEBP are supported.
5. Pick a category for each photo: *Wear Complete Uniform*, *Opening Shift*, *Payment Kiosk*, *Frontline Counter*, or *Custom*.
   - **Custom** shows a Header field and an optional Caption field. Leave the caption empty and the header is centered in the title band.
   - Use **Zoom / Left–Right / Up–Down** under a photo to adjust the crop.
6. Check the live preview, then press **Download PNG**. **Reset report** clears everything.

The file is named after the chosen title, e.g. `SMART_SM_CEBU_MID_OF_DAY_YYYY-MM-DD.png` or `SMART_SM_ORMOC_START_OF_DAY_YYYY-MM-DD.png`, and is **2481 × 3508 px** (A4 at 300 dpi). This keeps the original A4 proportions; it exceeds the 1536 × 2048 minimum in both dimensions but is not 3:4, because the source PDF is A4.

## Fidelity to the original PDF

- Each background in `assets/templates/` is the supplied PDF rendered at 300 dpi **with only the sample photos, the sample header/caption text and the "MID OF DAY ACTIVITY" subtitle removed**. The Smart logo, report name ("SMART SM CEBU (KIOSK)" / "SMART SM ORMOC"), frames, footer artwork and all colors are the original pixels. Outside the photo windows, title bands and subtitle the export is pixel-identical to the PDF render.
- The subtitle is redrawn live so it can be changed: Poppins Medium 34.66 pt `#0398A4` for Cebu, Raleway Black 26.07 pt `#00A9DE` for Ormoc, each at the PDF's position.
- **Cebu** photo windows are 238.30 × 200.32 pt; text is Open Sans ExtraBold 18.78 pt (headers) and Regular 16.78 pt (captions), `#FFF5ED`, −0.04 em tracking, no kerning.
- **Ormoc** windows are 516.24 × 216.96 pt (wide) and 239.45 × 214.30 pt (two below); text is Raleway Black (headers, 22.00 pt wide card / 19.55 pt bottom cards) and Raleway Medium 14.71 pt (captions), white, −0.02 em tracking on headers plus Raleway's pair kerning, as in the PDF. All text edges land within 1 px (300 dpi) of the PDF.
- All measurements live in `js/templates.js`, in PDF points. Windows use a 12.75 pt corner radius.
- Preview and export use the same drawing code and the same point-based coordinates, so they match at any size.
- Headers are drawn in uppercase like the templates' samples. To keep typed case, set `uppercaseHeader: false` for that template in `js/templates.js`.
- Fonts: Open Sans, Poppins and Raleway (SIL OFL, bundled in `assets/fonts/`).

## Project structure

```
smart-midday-generator/
  index.html
  assets/
    templates/
      smart-sm-cebu-kiosk.png   cleaned Cebu template from the PDF
      smart-sm-ormoc.png        cleaned Ormoc template from the PDF
      smart-sm-cebu-manpower.png, icon-person-1..4.png, icon-check-1..4.png   Manpower template + its 8 original-pixel icons
      smart-sm-cebu-kiosk-3/-2/-1.png, smart-sm-ormoc-2/-1.png   reduced photo-count layouts
    fonts/                      Open Sans 400/800, Poppins 500, Raleway 500/900 (woff2) + license
  css/style.css                 app UI only (not the report)
  js/
    categories.js               preset categories and captions
    image-handler.js            validation, decoding, downscaling
    templates.js                template definitions: photo windows, text styles, positions
    template-renderer.js        canvas drawing and text layout (template-driven)
    png-exporter.js             canvas.toBlob() + download
    app.js                      UI wiring
  tools/make_template.py        how the templates were produced (not needed to run the site)
  tools/make_layouts.py         how the 1/2/3-photo layouts were produced
  tools/make_template_sod.py    how the Manpower template and its icons were produced
  README.md
  .gitignore
```

## Run locally

Browsers block some file access from `file://`, so serve the folder:

```
cd smart-midday-generator
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy to GitHub Pages

1. Create a GitHub account and click **New repository**. Name it (for example `smart-midday-generator`), choose **Public**, and click **Create repository**.
2. On the new repository page click **uploading an existing file**. Drag in **the contents** of the project folder (`index.html`, `assets`, `css`, `js`, `README.md`, `.gitignore`; keep the folder structure). Click **Commit changes**.
   - Or from a terminal inside the project folder:
     ```
     git init
     git add .
     git commit -m "SMART Mid of Day generator"
     git branch -M main
     git remote add origin https://github.com/<your-user>/<your-repo>.git
     git push -u origin main
     ```
3. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to *Deploy from a branch*, choose branch **main** and folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<your-user>.github.io/<your-repo>/`. All asset paths are relative, so it works inside a repository subdirectory.

## Testing checklist

- [ ] Each photo slot (four on Cebu, three on Ormoc) accepts, replaces and removes a photo independently.
- [ ] JPG, PNG and WEBP load; GIF or a renamed non-image shows a clear error.
- [ ] Landscape, portrait, square and panorama photos fill the window with no distortion.
- [ ] All five categories work in every slot; repeating a category is allowed.
- [ ] Custom with an empty caption: header centered horizontally and vertically.
- [ ] Custom with a caption: header above caption, no quotation marks added.
- [ ] Long headers/captions shrink or wrap inside the title band.
- [ ] Switching Template shows the right number of cards, labels and preview; photos already added are kept.
- [ ] Number of photos: every count on both templates shows the right cards and labels, the preview and PNG match, photos stay when the count goes down and up again, the count is remembered per template, and Reset returns to the full layout.
- [ ] Download is disabled until every photo of the selected layout is present; Custom with an empty header is blocked with a message.
- [ ] Downloaded PNG is 2481 × 3508 and matches the preview, for both templates; the file name uses SMART_SM_CEBU or SMART_SM_ORMOC.
- [ ] Report title switches between Mid of Day / Start of Day / Custom; Custom with an empty title is blocked; the file name follows the title.
- [ ] Reset clears photos, categories, custom text and the report title (the chosen template stays).
- [ ] Works on a phone-width screen with no sideways scrolling.

## Privacy

Photos are decoded and drawn locally with the Canvas API. Nothing is sent to a server or saved; temporary object URLs are revoked when a photo is replaced, removed or the page closes.

## The Manpower template

`tools/make_template_sod.py` removes only what the app now draws live (sample photos, header/caption text, subtitle, the three panel headings, the manpower / checklist / notes / date text and the eight small icons). The logo, title, frames, panels, the "Manpower" and "DATE" labels and the footer art are original pixels. The eight icons are rendered from their own PDF objects as transparent PNGs at 300 dpi and drawn back at the exact original positions, so a full report is pixel-identical to the PDF around them. Text positions, sizes and colors come from the PDF's own text operators; against the PDF's sample text every item lands within 1 px at 300 dpi. The PDF's panel heading reads "OPERATINAL NOTES" (a typo); the default here is the corrected "OPERATIONAL NOTES" and every heading is editable.

## Reduced photo-count layouts

Nothing is redrawn: `tools/make_layouts.py` drops the unused cards from the PDF and only translates the kept ones, then renders 300 dpi. The full-count backgrounds (4 on Cebu, 3 on Ormoc) are untouched and give pixel-identical output to before. One small retouch applies to the reduced backgrounds only: the PDF's background image has faint outlines of the empty card slots baked in (hidden behind cards in the full layouts), so that area is smoothed out to avoid empty-looking frames. The dx/dy offsets are stored in `layouts` in `js/templates.js`.

## Adding another template

1. Make a clean background PNG from the new PDF (see `tools/make_template.py`) and put it in `assets/templates/`.
2. Add an entry to `js/templates.js` with the photo windows, text positions and styles measured from the PDF (up to four slots).
3. If it uses a new font, add the woff2 files to `assets/fonts/` and one line to `FONTS` in `js/template-renderer.js`.
