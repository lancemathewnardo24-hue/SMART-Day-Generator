# SMART SM CEBU — Mid of Day Activity Generator

A free, static web app. Upload four photos, choose an activity category for each, preview the report, and download it as a high-resolution PNG. Everything runs in the browser: no server, no login, no uploads, nothing stored.

## How to use

1. Open the site.
2. Choose the **Report title** (Mid of Day Activity, Start of Day Activity, or Custom) — this is the subtitle under "SMART SM CEBU (KIOSK)".
3. Add a photo to each of the four cards (click, or drag and drop). JPG, PNG and WEBP are supported.
4. Pick a category for each photo: *Wear Complete Uniform*, *Opening Shift*, *Payment Kiosk*, *Frontline Counter*, or *Custom*.
   - **Custom** shows a Header field and an optional Caption field. Leave the caption empty and the header is centered in the title band.
   - Use **Zoom / Left–Right / Up–Down** under a photo to adjust the crop.
5. Check the live preview, then press **Download PNG**. **Reset report** clears everything.

The file is named after the chosen title, e.g. `SMART_SM_CEBU_MID_OF_DAY_YYYY-MM-DD.png` or `SMART_SM_CEBU_START_OF_DAY_YYYY-MM-DD.png` and is **2481 × 3508 px** (A4 at 300 dpi). This keeps the original A4 proportions; it exceeds the 1536 × 2048 minimum in both dimensions but is not 3:4, because the source PDF is A4.

## Fidelity to the original PDF

- `assets/template-background.png` is the supplied PDF rendered at 300 dpi **with only the four sample photos, the sample header/caption text and the "MID OF DAY ACTIVITY" subtitle removed**. The subtitle is redrawn live (Poppins Medium 34.66 pt, `#0398A4`, same position as the PDF) so it can be changed. The SMART logo, title, background, frames, footer artwork and all colors are the original pixels. Outside the photo windows and title bands the export is pixel-identical to the PDF render.
- Photo windows (238.30 × 200.32 pt, 12.75 pt corner radius) and text styling (Open Sans ExtraBold 18.78 pt headers, Open Sans Regular 16.78 pt captions, color `#FFF5ED`, −0.04 em letter-spacing, no kerning) were measured directly from the PDF.
- Preview and export use the same drawing code and the same point-based coordinates, so they match at any size.
- Headers are drawn in uppercase like the template's sample "HEADER". To keep typed case, set `HEADER_UPPERCASE = false` in `js/template-renderer.js`.
- Fonts: Open Sans and Poppins (SIL OFL, bundled in `assets/fonts/`).

## Project structure

```
smart-midday-generator/
  index.html
  assets/
    template-background.png     cleaned template from the PDF
    fonts/                      Open Sans 400 / 800, Poppins 500 (woff2) + license
  css/style.css                 app UI only (not the report)
  js/
    categories.js               preset categories and captions
    image-handler.js            validation, decoding, downscaling
    template-renderer.js        canvas drawing, text layout, coordinates
    png-exporter.js             canvas.toBlob() + download
    app.js                      UI wiring
  tools/make_template.py        how the template was produced (not needed to run the site)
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

- [ ] Each of the four slots accepts, replaces and removes a photo independently.
- [ ] JPG, PNG and WEBP load; GIF or a renamed non-image shows a clear error.
- [ ] Landscape, portrait, square and panorama photos fill the window with no distortion.
- [ ] All five categories work in every slot; repeating a category is allowed.
- [ ] Custom with an empty caption: header centered horizontally and vertically.
- [ ] Custom with a caption: header above caption, no quotation marks added.
- [ ] Long headers/captions shrink or wrap inside the title band.
- [ ] Download is disabled until all four photos are present; Custom with an empty header is blocked with a message.
- [ ] Downloaded PNG is 2481 × 3508 and matches the preview.
- [ ] Report title switches between Mid of Day / Start of Day / Custom; Custom with an empty title is blocked; the file name follows the title.
- [ ] Reset clears photos, categories and custom text.
- [ ] Works on a phone-width screen with no sideways scrolling.

## Privacy

Photos are decoded and drawn locally with the Canvas API. Nothing is sent to a server or saved; temporary object URLs are revoked when a photo is replaced, removed or the page closes.
