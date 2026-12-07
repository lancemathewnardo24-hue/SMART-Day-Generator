/* Draws the report on a canvas.
 *
 * All geometry is expressed in PDF points on the original A4 page
 * (595.2756 x 841.8898 pt) and measured from the PDF itself, so the preview
 * and the exported PNG use identical coordinates at any resolution.
 *
 * The template background (assets/template-background.png) is the original
 * PDF rendered at 300 dpi with ONLY the four sample photos and the sample
 * header/caption text removed.
 */
(function (global) {
  'use strict';

  var PAGE = { w: 595.2756, h: 841.8898 };

  // Photo windows (pt, origin top-left). Measured from the PDF clip paths.
  var WIN_W = 238.2987, WIN_H = 200.3156, WIN_R = 12.75;
  var WINDOWS = [
    { x: 41.6347,  y: 234.8188 },
    { x: 315.3419, y: 234.8188 },
    { x: 41.6347,  y: 511.6015 },
    { x: 315.3419, y: 511.6015 }
  ].map(function (p) { return { x: p.x, y: p.y, w: WIN_W, h: WIN_H, r: WIN_R }; });

  // Text, measured from the PDF text objects.
  var TEXT = {
    color: '#FFF5ED',            // rgb(1, .9608, .9294) in the PDF
    headerSize: 18.7774,         // Open Sans ExtraBold
    captionSize: 16.7775,        // Open Sans Regular
    headerToCaption: 18.2800,    // baseline distance, header -> caption
    capHeight: 0.714,            // Open Sans cap height (em)
    bandCenterY: [210.24, 210.24, 487.02, 487.02], // visual centre of title band
    bandHeight: 42,              // usable height inside the band (pt)
    maxWidth: 232                // usable width inside the card (pt)
  };
  var HEADER_UPPERCASE = true;   // the template's sample header is uppercase

  var FONT_HEADER = '800 100px "Open Sans", "Segoe UI", Arial, sans-serif';
  var FONT_CAPTION = '400 100px "Open Sans", "Segoe UI", Arial, sans-serif';

  // The PDF sets every glyph pair with a constant -0.040039 em adjustment and
  // no kerning, so text is laid out glyph by glyph the same way here.
  var LETTER_SPACING = -0.040039;   // em

  var measureCtx = document.createElement('canvas').getContext('2d');
  var advCache = {};
  function glyphAdvance(ch, weightFont) {      // advance of one glyph at 100px
    var key = weightFont + '|' + ch;
    if (advCache[key] === undefined) {
      measureCtx.font = weightFont;
      advCache[key] = measureCtx.measureText(ch).width;
    }
    return advCache[key];
  }
  function glyphs(str) { return Array.from(str); }
  function textWidth(str, weightFont, sizePt, spacing) {
    if (spacing === undefined) spacing = LETTER_SPACING;
    var g = glyphs(str), w = 0;
    for (var i = 0; i < g.length; i++) w += glyphAdvance(g[i], weightFont) * sizePt / 100;
    return w + spacing * sizePt * Math.max(0, g.length - 1);
  }

  /* Word-wrap into at most maxLines lines. Returns {lines, overflow}. */
  function wrap(str, weightFont, sizePt, maxW, maxLines) {
    var words = str.split(/\s+/).filter(Boolean);
    var lines = [], cur = '', overflow = false, i;
    function pushLong(word) {          // break a single over-long word
      var chunk = '';
      for (var c = 0; c < word.length; c++) {
        if (textWidth(chunk + word[c], weightFont, sizePt) > maxW && chunk) {
          lines.push(chunk); chunk = '';
        }
        chunk += word[c];
      }
      return chunk;
    }
    for (i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (textWidth(test, weightFont, sizePt) <= maxW) { cur = test; continue; }
      if (cur) { lines.push(cur); cur = ''; }
      if (textWidth(words[i], weightFont, sizePt) > maxW) cur = pushLong(words[i]);
      else cur = words[i];
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) overflow = true;
    return { lines: lines, overflow: overflow };
  }

  function ellipsize(line, weightFont, sizePt, maxW) {
    if (textWidth(line, weightFont, sizePt) <= maxW) return line;
    while (line.length > 1 && textWidth(line + '…', weightFont, sizePt) > maxW) {
      line = line.slice(0, -1);
    }
    return line.replace(/\s+$/, '') + '…';
  }

  /* Lay out the header + caption block for one slot, in pt.
     Returns [{text, font, size, baseline}] with baselines already centred
     in the title band. Pure function => identical for preview and export. */
  function layoutText(slotIndex, header, caption) {
    header = (header || '').replace(/\s+/g, ' ').trim();
    caption = (caption || '').replace(/\s+/g, ' ').trim();
    if (HEADER_UPPERCASE) header = header.toUpperCase();
    if (!header && !caption) return [];

    var best = null;
    for (var k = 1; k >= 0.45; k -= 0.05) {
      var hs = TEXT.headerSize * k, cs = TEXT.captionSize * k;
      var hw = header ? wrap(header, FONT_HEADER, hs, TEXT.maxWidth, 2) : { lines: [], overflow: false };
      var cw = caption ? wrap(caption, FONT_CAPTION, cs, TEXT.maxWidth, 2) : { lines: [], overflow: false };
      var lastK = k <= 0.46;
      if (!lastK && (hw.overflow || cw.overflow)) continue;
      best = build(hw.lines, cw.lines, hs, cs, k, lastK);
      if (best.height <= TEXT.bandHeight || lastK) break;
    }

    function build(hLines, cLines, hs, cs, kk, truncate) {
      var out = [], y = 0, hGap = hs * 1.12, cGap = cs * 1.2;
      if (truncate) {
        hLines = hLines.slice(0, 2).map(function (l) { return ellipsize(l, FONT_HEADER, hs, TEXT.maxWidth); });
        cLines = cLines.slice(0, 2).map(function (l) { return ellipsize(l, FONT_CAPTION, cs, TEXT.maxWidth); });
      }
      hLines.forEach(function (l, i) {
        out.push({ text: l, font: FONT_HEADER, size: hs, baseline: y });
        if (i < hLines.length - 1) y += hGap;
      });
      cLines.forEach(function (l, i) {
        if (i === 0) y += hLines.length ? TEXT.headerToCaption * kk : 0;
        else y += cGap;
        out.push({ text: l, font: FONT_CAPTION, size: cs, baseline: y });
      });
      var top = out[0].baseline - out[0].size * TEXT.capHeight;
      var bottom = out[out.length - 1].baseline;
      var shift = TEXT.bandCenterY[slotIndex] - (top + bottom) / 2;
      out.forEach(function (o) { o.baseline += shift; });
      out.height = bottom - top;
      return out;
    }
    return best;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  /* Draw a photo "cover"-fitted into the window with zoom and focus offsets. */
  function drawPhoto(ctx, slot, win, s) {
    var photo = slot.photo;
    if (!photo) return;
    var x = win.x * s, y = win.y * s, w = win.w * s, h = win.h * s;
    ctx.save();
    roundRectPath(ctx, x, y, w, h, win.r * s);
    ctx.clip();
    var iw = photo.width, ih = photo.height;
    var scale = Math.max(w / iw, h / ih) * Math.max(1, slot.zoom || 1);
    var dw = iw * scale, dh = ih * scale;
    var dx = x + (w - dw) * (slot.offX == null ? 0.5 : slot.offX);
    var dy = y + (h - dh) * (slot.offY == null ? 0.5 : slot.offY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo.source, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawText(ctx, lines, win, s) {
    if (!lines || !lines.length) return;
    var cx = (win.x + win.w / 2) * s;
    ctx.save();
    ctx.fillStyle = TEXT.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    lines.forEach(function (l) {
      ctx.font = l.font.replace('100px', (l.size * s) + 'px');
      ctx.textAlign = 'left';
      var g = glyphs(l.text);
      var x = cx - textWidth(l.text, l.font, l.size) * s / 2;
      for (var i = 0; i < g.length; i++) {
        ctx.fillText(g[i], x, l.baseline * s);
        x += (glyphAdvance(g[i], l.font) * l.size / 100 + LETTER_SPACING * l.size) * s;
      }
    });
    ctx.restore();
  }

  /* Report subtitle ("MID OF DAY ACTIVITY" in the original PDF).
     Poppins Medium 34.66 pt, #0398A4, centred on the page, no letter-spacing
     or kerning adjustments. Measured from the PDF text object. If a custom
     title is too wide it is scaled down to fit. */
  var SUBTITLE = {
    font: '500 100px Poppins, "Segoe UI", Arial, sans-serif',
    color: '#0398A4',
    size: 34.6641,
    baseline: 167.57,
    centerX: 292.70,            // centre of the original title block (not the page centre)
    maxWidth: 500
  };
  var DEFAULT_SUBTITLE = 'Mid of Day Activity';

  function drawSubtitle(ctx, text, s) {
    text = (text || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!text) return;
    var size = SUBTITLE.size;
    var w = textWidth(text, SUBTITLE.font, size, 0);
    if (w > SUBTITLE.maxWidth) { size *= SUBTITLE.maxWidth / w; w = SUBTITLE.maxWidth; }
    ctx.save();
    ctx.fillStyle = SUBTITLE.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = SUBTITLE.font.replace('100px', (size * s) + 'px');
    var g = glyphs(text);
    var x = (SUBTITLE.centerX - w / 2) * s;
    for (var i = 0; i < g.length; i++) {
      ctx.fillText(g[i], x, SUBTITLE.baseline * s);
      x += glyphAdvance(g[i], SUBTITLE.font) * size / 100 * s;
    }
    ctx.restore();
  }

  /* slots: array of 4 {photo, zoom, offX, offY, header, caption}
     template: loaded Image. subtitle: report subtitle text.
     Canvas is resized to width x (width*H/W). */
  function render(canvas, width, template, slots, subtitle) {
    var s = width / PAGE.w;
    // Use the template's own pixel aspect so 2481 wide => exactly 3508 high.
    var height = Math.round(width * template.naturalHeight / template.naturalWidth);
    canvas.width = Math.round(width);
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(template, 0, 0, canvas.width, canvas.height);
    drawSubtitle(ctx, subtitle === undefined ? DEFAULT_SUBTITLE : subtitle, s);
    for (var i = 0; i < 4; i++) {
      var slot = slots[i];
      drawPhoto(ctx, slot, WINDOWS[i], s);
      drawText(ctx, layoutText(i, slot.header, slot.caption), WINDOWS[i], s);
    }
    return canvas;
  }

  /* Load the template and fonts. Resolves when drawing is safe. */
  function loadAssets() {
    var latin = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
    var ext = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
    var defs = [
      ['latin-800-normal', '800', latin], ['latin-ext-800-normal', '800', ext],
      ['latin-400-normal', '400', latin], ['latin-ext-400-normal', '400', ext]
    ];
    var fontLoads = defs.map(function (d) {
      var face = new FontFace('Open Sans', 'url(assets/fonts/open-sans-' + d[0] + '.woff2) format("woff2")',
        { weight: d[1], style: 'normal', unicodeRange: d[2] });
      document.fonts.add(face);
      return face.load();
    });
    ['latin', 'latin-ext'].forEach(function (name) {
      var face = new FontFace('Poppins', 'url(assets/fonts/poppins-' + name + '-500-normal.woff2) format("woff2")',
        { weight: '500', style: 'normal', unicodeRange: name === 'latin' ? latin : ext });
      document.fonts.add(face);
      fontLoads.push(face.load());
    });
    var tpl = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Template background could not be loaded.')); };
      img.src = 'assets/template-background.png';
    });
    return Promise.all([tpl, Promise.all(fontLoads)]).then(function (r) { return r[0]; });
  }

  global.SMART = global.SMART || {};
  global.SMART.Renderer = {
    PAGE: PAGE, WINDOWS: WINDOWS, TEXT: TEXT, SUBTITLE: SUBTITLE,
    render: render, loadAssets: loadAssets, layoutText: layoutText
  };
})(window);
