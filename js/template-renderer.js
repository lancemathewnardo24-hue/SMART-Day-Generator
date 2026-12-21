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

  /* Template-driven canvas renderer.
   *
   * All geometry lives in templates.js, in PDF points on the original A4 page,
   * so the preview and the exported PNG use identical coordinates at any
   * resolution. Backgrounds are the original PDF with only the sample photos,
   * sample text and subtitle removed.
   */
  var PAGE = SMART.Templates.PAGE;
  var DEFAULT_SUBTITLE = 'Mid of Day Activity';

  var measureCtx = document.createElement('canvas').getContext('2d');
  var advCache = {};
  function glyphAdvance(ch, font) {            // advance of one glyph at 100px
    var key = font + '|' + ch;
    if (advCache[key] === undefined) {
      measureCtx.font = font;
      advCache[key] = measureCtx.measureText(ch).width;
    }
    return advCache[key];
  }
  function glyphs(str) { return Array.from(str); }

  /* Pair kerning at 100px, read from the browser's own font metrics:
     width("ab") - width("a") - width("b") with kerning switched on. */
  var kernCache = {};
  function pairKern(a, b, font) {
    var key = font + '|' + a + '|' + b;
    if (kernCache[key] === undefined) {
      measureCtx.font = font;
      measureCtx.fontKerning = 'normal';
      var k = measureCtx.measureText(a + b).width - measureCtx.measureText(a).width - measureCtx.measureText(b).width;
      measureCtx.fontKerning = 'auto';
      kernCache[key] = Math.abs(k) < 0.001 ? 0 : k;
    }
    return kernCache[key];
  }

  /* A style is {font, spacing (em), kerning}. Text is laid out glyph by glyph
     with constant tracking, exactly like the PDFs' per-glyph TJ adjustments.
     Templates whose PDF also applies the font's pair kerning (Raleway) set
     `kerning: true`; the Cebu template's PDF has none, so it leaves it off. */
  function advances(g, style, sizePt) {        // per-glyph advance incl. tracking, in pt
    var out = [];
    for (var i = 0; i < g.length; i++) {
      var a = glyphAdvance(g[i], style.font);
      if (style.kerning && i < g.length - 1) a += pairKern(g[i], g[i + 1], style.font);
      out.push(a * sizePt / 100 + style.spacing * sizePt);
    }
    return out;
  }
  function textWidth(str, style, sizePt) {
    var g = glyphs(str);
    if (!g.length) return 0;
    var adv = advances(g, style, sizePt), w = 0;
    for (var i = 0; i < adv.length; i++) w += adv[i];
    return w - style.spacing * sizePt;        // no tracking after the last glyph
  }

  /* Draw one line of text centred on centerX (pt) at baselineY (pt). */
  function drawLine(ctx, text, style, sizePt, centerX, baselineY, s) {
    ctx.font = style.font.replace('100px', (sizePt * s) + 'px');
    ctx.textAlign = 'left';
    var g = glyphs(text), adv = advances(g, style, sizePt);
    var x = (centerX - textWidth(text, style, sizePt) / 2) * s;
    for (var i = 0; i < g.length; i++) {
      ctx.fillText(g[i], x, baselineY * s);
      x += adv[i] * s;
    }
  }

  /* Word-wrap into at most maxLines lines. Returns {lines, overflow}. */
  function wrap(str, style, sizePt, maxW, maxLines) {
    var words = str.split(/\s+/).filter(Boolean);
    var lines = [], cur = '', overflow = false, i;
    function pushLong(word) {          // break a single over-long word
      var chunk = '';
      for (var c = 0; c < word.length; c++) {
        if (textWidth(chunk + word[c], style, sizePt) > maxW && chunk) {
          lines.push(chunk); chunk = '';
        }
        chunk += word[c];
      }
      return chunk;
    }
    for (i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (textWidth(test, style, sizePt) <= maxW) { cur = test; continue; }
      if (cur) { lines.push(cur); cur = ''; }
      if (textWidth(words[i], style, sizePt) > maxW) cur = pushLong(words[i]);
      else cur = words[i];
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) overflow = true;
    return { lines: lines, overflow: overflow };
  }

  function ellipsize(line, style, sizePt, maxW) {
    if (textWidth(line, style, sizePt) <= maxW) return line;
    while (line.length > 1 && textWidth(line + '\u2026', style, sizePt) > maxW) {
      line = line.slice(0, -1);
    }
    return line.replace(/\s+$/, '') + '\u2026';
  }

  /* Lay out the header + caption block for one slot, in pt.
     Returns [{text, style, size, baseline}] with baselines already centred
     in the title band. Pure function => identical for preview and export. */
  function layoutText(tpl, slotIndex, header, caption) {
    var T = tpl.text, sl = tpl.slots[slotIndex];
    header = (header || '').replace(/\s+/g, ' ').trim();
    caption = (caption || '').replace(/\s+/g, ' ').trim();
    if (T.uppercaseHeader) header = header.toUpperCase();
    if (!header && !caption) return [];

    var best = null;
    for (var k = 1; k >= 0.45; k -= 0.05) {
      var hs = sl.headerSize * k, cs = sl.captionSize * k;
      var hw = header ? wrap(header, T.header, hs, sl.maxWidth, 2) : { lines: [], overflow: false };
      var cw = caption ? wrap(caption, T.caption, cs, sl.maxWidth, 2) : { lines: [], overflow: false };
      var lastK = k <= 0.46;
      if (!lastK && (hw.overflow || cw.overflow)) continue;
      best = build(hw.lines, cw.lines, hs, cs, k, lastK);
      if (best.height <= sl.bandHeight || lastK) break;
    }

    function build(hLines, cLines, hs, cs, kk, truncate) {
      var out = [], y = 0, hGap = hs * 1.12, cGap = cs * 1.2;
      if (truncate) {
        hLines = hLines.slice(0, 2).map(function (l) { return ellipsize(l, T.header, hs, sl.maxWidth); });
        cLines = cLines.slice(0, 2).map(function (l) { return ellipsize(l, T.caption, cs, sl.maxWidth); });
      }
      hLines.forEach(function (l, i) {
        out.push({ text: l, style: T.header, size: hs, baseline: y });
        if (i < hLines.length - 1) y += hGap;
      });
      cLines.forEach(function (l, i) {
        if (i === 0) y += hLines.length ? sl.headerToCaption * kk : 0;
        else y += cGap;
        out.push({ text: l, style: T.caption, size: cs, baseline: y });
      });
      var top = out[0].baseline - out[0].size * T.capHeight;
      var bottom = out[out.length - 1].baseline;
      var shift = sl.bandCenterY - (top + bottom) / 2;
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

  function drawSlotText(ctx, tpl, lines, slotIndex, s) {
    if (!lines || !lines.length) return;
    var cx = tpl.slots[slotIndex].textCenterX;
    ctx.save();
    ctx.fillStyle = tpl.text.color;
    ctx.textBaseline = 'alphabetic';
    lines.forEach(function (l) { drawLine(ctx, l.text, l.style, l.size, cx, l.baseline, s); });
    ctx.restore();
  }

  /* Report subtitle ("MID OF DAY ACTIVITY" in the original PDFs). Font, size,
     colour, tracking and position come from the template. A custom title that
     is too wide is scaled down to fit. */
  function drawSubtitle(ctx, tpl, text, s) {
    var St = tpl.subtitle;
    text = (text || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!text) return;
    var style = { font: St.font, spacing: St.spacing, kerning: !!St.kerning };
    var size = St.size;
    var w = textWidth(text, style, size);
    if (w > St.maxWidth) size *= St.maxWidth / w;
    ctx.save();
    ctx.fillStyle = St.color;
    ctx.textBaseline = 'alphabetic';
    drawLine(ctx, text, style, size, St.centerX, St.baseline, s);
    ctx.restore();
  }


  /* ---------- extra panels (manpower, checklist, notes, date) ---------- */
  var iconCache = {};

  function fitSize(text, style, size, maxW, minK) {
    var w = textWidth(text, style, size);
    return w <= maxW ? size : size * Math.max(minK, maxW / w);
  }
  function drawLeft(ctx, text, style, size, x, baseline, s) {
    drawLine(ctx, text, style, size, x + textWidth(text, style, size) / 2, baseline, s);
  }
  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }

  /* Filled rows are packed from the first row down; each row keeps the exact
     position of the original PDF row of the same number. */
  function drawRows(ctx, X, cfg, texts, s, bg) {
    var n = 0;
    texts.forEach(function (t) {
      if (!t || n >= cfg.rows.length) return;
      var row = cfg.rows[n++];
      var size = fitSize(t, X.list.style, X.list.size, cfg.maxWidth, 0.6);
      t = ellipsize(t, X.list.style, size, cfg.maxWidth);
      drawLeft(ctx, t, X.list.style, size, cfg.x, row.base, s);
      var img = iconCache[row.icon];
      if (img) {                         // sprites are 300 dpi pixels: place them on the background's pixel grid
        var kx = ctx.canvas.width / bg.naturalWidth, ky = ctx.canvas.height / bg.naturalHeight, P = 300 / 72;
        ctx.drawImage(img, Math.round(row.box.x * P) * kx, Math.round(row.box.y * P) * ky, img.naturalWidth * kx, img.naturalHeight * ky);
      }
    });
  }

  function layoutNotes(X, text) {
    var N = X.notes, paras = (text || '').replace(/\r/g, '').split('\n'), k, size, pitch, max, lines;
    while (paras.length && !paras[paras.length - 1].trim()) paras.pop();
    for (k = 1; k >= 0.6; k -= 0.05) {
      size = X.list.size * k; pitch = N.pitch * k;
      max = Math.floor((N.lastBaseline - N.firstBaseline) / pitch) + 1;
      lines = [];
      paras.forEach(function (p) {
        if (!p.trim()) lines.push('');
        else wrap(clean(p), X.list.style, size, N.maxWidth, 999).lines.forEach(function (l) { lines.push(l); });
      });
      if (lines.length <= max || k <= 0.61) break;
    }
    if (lines.length > max) {
      lines = lines.slice(0, max);
      lines[max - 1] = ellipsize(lines[max - 1].replace(/\s+$/, '') + '\u2026', X.list.style, size, N.maxWidth);
    }
    return { lines: lines, size: size, pitch: pitch };
  }

  function drawExtras(ctx, tpl, E, s, bg) {
    var X = tpl.extras;
    if (!X || !E) return;
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = X.headingStyle.color;
    [['panel', 'panelTitle'], ['checklist', 'checklistTitle'], ['notes', 'notesTitle']].forEach(function (p) {
      var h = X.headings[p[0]], t = clean(E[p[1]]).toUpperCase();
      if (!t) return;
      drawLine(ctx, t, X.headingStyle, fitSize(t, X.headingStyle, h.size, h.maxWidth, 0.5), h.centerX, h.baseline, s);
    });
    ctx.fillStyle = X.list.color;
    drawRows(ctx, X, X.manpower, (E.manpower || []).map(function (m) {
      var role = clean(m.role), name = clean(m.name);
      return name ? (role ? role + ': ' + name : name) : '';
    }), s, bg);
    drawRows(ctx, X, X.checklist, (E.checklist || []).map(clean), s, bg);
    var nl = layoutNotes(X, E.notes);
    nl.lines.forEach(function (l, i) {
      if (l) drawLeft(ctx, l, X.list.style, nl.size, X.notes.x, X.notes.firstBaseline + i * nl.pitch, s);
    });
    var d = formatDate(E.date);
    if (d) {
      var D = X.date;
      drawLine(ctx, d, X.list.style, fitSize(d, X.list.style, D.size, D.maxWidth, 0.6), D.centerX, D.baseline, s);
    }
    ctx.restore();
  }

  /* tpl: template definition, bg: its loaded background Image,
     slots: [{photo, zoom, offX, offY, header, caption}] (first tpl.slots.length used),
     subtitle: report subtitle text, extra: panel texts for templates with `extras`.
     Canvas is resized to width x (width*H/W). */
  function render(canvas, width, tpl, bg, slots, subtitle, extra) {
    var s = width / PAGE.w;
    // Use the background's own pixel aspect so 2481 wide => exactly 3508 high.
    var height = Math.round(width * bg.naturalHeight / bg.naturalWidth);
    canvas.width = Math.round(width);
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    drawSubtitle(ctx, tpl, subtitle === undefined ? DEFAULT_SUBTITLE : subtitle, s);
    for (var i = 0; i < tpl.slots.length; i++) {
      var slot = slots[i];
      drawPhoto(ctx, slot, tpl.slots[i].win, s);
      drawSlotText(ctx, tpl, layoutText(tpl, i, slot.header, slot.caption), i, s);
    }
    drawExtras(ctx, tpl, extra, s, bg);
    return canvas;
  }

  /* ---------- assets ---------- */
  var LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  var EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  // family, weight, file stem (latin / latin-ext files are loaded for each)
  var FONTS = [
    ['Open Sans', '800', 'open-sans-%-800-normal'],
    ['Open Sans', '400', 'open-sans-%-400-normal'],
    ['Poppins', '500', 'poppins-%-500-normal'],
    ['Raleway', '900', 'raleway-%-900-normal'],
    ['Raleway', '500', 'raleway-%-500-normal']
  ];
  var fontsPromise = null;
  function loadFonts() {
    if (fontsPromise) return fontsPromise;
    var loads = [];
    FONTS.forEach(function (f) {
      ['latin', 'latin-ext'].forEach(function (part) {
        var url = 'assets/fonts/' + f[2].replace('%', part) + '.woff2';
        var face = new FontFace(f[0], 'url(' + url + ') format("woff2")',
          { weight: f[1], style: 'normal', unicodeRange: part === 'latin' ? LATIN : EXT });
        document.fonts.add(face);
        loads.push(face.load());
      });
    });
    fontsPromise = Promise.all(loads);
    fontsPromise.catch(function () { fontsPromise = null; });
    return fontsPromise;
  }

  var bgCache = {};
  function loadBackground(tpl) {
    if (!bgCache[tpl.background]) {
      bgCache[tpl.background] = new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { delete bgCache[tpl.background]; reject(new Error('The template "' + tpl.label + '" could not be loaded.')); };
        img.src = tpl.background;
      });
    }
    return bgCache[tpl.background];
  }

  /* Loads the fonts and the template's background. Resolves with the Image. */
  function loadIcons(tpl) {
    var urls = [];
    if (tpl.extras) ['manpower', 'checklist'].forEach(function (k) {
      tpl.extras[k].rows.forEach(function (r) { urls.push(r.icon); });
    });
    return Promise.all(urls.map(function (u) {
      if (iconCache[u]) return null;
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { iconCache[u] = img; resolve(); };
        img.onerror = function () { reject(new Error('The template "' + tpl.label + '" could not be loaded.')); };
        img.src = u;
      });
    }));
  }

  function loadAssets(tpl) {
    return Promise.all([loadBackground(tpl), loadFonts(), loadIcons(tpl)]).then(function (r) { return r[0]; });
  }

  global.SMART = global.SMART || {};
  global.SMART.Renderer = {
    PAGE: PAGE, render: render, loadAssets: loadAssets, layoutText: layoutText, textWidth: textWidth, formatDate: formatDate
  };
})(window);
