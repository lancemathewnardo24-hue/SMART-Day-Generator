/* Report templates.
 *
 * Every number here was measured from the supplied PDF (A4, 595.2756 x
 * 841.8898 pt, origin top-left). Each background image is the original PDF
 * rendered at 300 dpi with ONLY the sample photos, the sample header/caption
 * text and the "... OF DAY ACTIVITY" subtitle removed. Logo, report name,
 * frames and artwork are untouched original pixels.
 *
 * `layouts` lists the backgrounds for fewer photos (see make_layouts.py).
 *
 * To add another template: add its background to assets/templates/, add an
 * entry below (any number of slots up to 4, plus a `layouts` entry per photo
 * count, the full count pointing at the main background) and, if it uses a new font, add
 * the font to FONTS in template-renderer.js.
 */
(function (global) {
  'use strict';

  var SANS_FALLBACK = ', "Segoe UI", Arial, sans-serif';

  /* ---------- SMART SM CEBU (KIOSK) - four photos ---------- */
  var CEBU_W = 238.2987, CEBU_H = 200.3156, CEBU_R = 12.75;
  function cebuSlot(x, y, bandCenterY) {
    return {
      win: { x: x, y: y, w: CEBU_W, h: CEBU_H, r: CEBU_R },
      textCenterX: x + CEBU_W / 2,
      headerSize: 18.7774,       // Open Sans ExtraBold
      captionSize: 16.7775,      // Open Sans Regular
      headerToCaption: 18.2800,  // baseline distance, header -> caption
      bandCenterY: bandCenterY,  // visual centre of the title band
      bandHeight: 42,
      maxWidth: 232
    };
  }

  var CEBU = {
    id: 'cebu',
    siteName: 'CEBU',
    label: 'SM Cebu (Kiosk)',
    background: 'assets/templates/smart-sm-cebu-kiosk.png',
    filePrefix: 'SMART_SM_CEBU',
    slotLabels: ['Photo 1 (top left)', 'Photo 2 (top right)', 'Photo 3 (bottom left)', 'Photo 4 (bottom right)'],
    subtitle: {
      font: '500 100px Poppins' + SANS_FALLBACK,
      color: '#0398A4',
      size: 34.6641,
      baseline: 167.57,
      centerX: 292.70,           // centre of the original title block
      spacing: 0,                // em, no letter-spacing in the PDF
      maxWidth: 500
    },
    text: {
      color: '#FFF5ED',          // rgb(1, .9608, .9294) in the PDF
      uppercaseHeader: true,
      capHeight: 0.714,          // Open Sans cap height (em)
      header: { font: '800 100px "Open Sans"' + SANS_FALLBACK, spacing: -0.040039 },
      caption: { font: '400 100px "Open Sans"' + SANS_FALLBACK, spacing: -0.040039 }
    },
    slots: [
      cebuSlot(41.6347, 234.8188, 210.24),
      cebuSlot(315.3419, 234.8188, 210.24),
      cebuSlot(41.6347, 511.6015, 487.02),
      cebuSlot(315.3419, 511.6015, 487.02)
    ],
    /* Photo-count layouts. `base` = which of the slots above is reused, dx/dy =
       how far (pt, y down) that card is moved. Each background is the same PDF
       with the unused cards dropped and the kept cards only translated. */
    layouts: {
      4: { background: 'assets/templates/smart-sm-cebu-kiosk.png',
           slotLabels: ['Photo 1 (top left)', 'Photo 2 (top right)', 'Photo 3 (bottom left)', 'Photo 4 (bottom right)'],
           slots: [{ base: 0 }, { base: 1 }, { base: 2 }, { base: 3 }] },
      3: { background: 'assets/templates/smart-sm-cebu-kiosk-3.png',
           slotLabels: ['Photo 1 (top left)', 'Photo 2 (top right)', 'Photo 3 (bottom, centered)'],
           slots: [{ base: 0 }, { base: 1 }, { base: 2, dx: 136.8538 }] },
      2: { background: 'assets/templates/smart-sm-cebu-kiosk-2.png',
           slotLabels: ['Photo 1 (top)', 'Photo 2 (bottom)'],
           slots: [{ base: 0, dx: 136.8538 }, { base: 2, dx: 136.8538 }] },
      1: { background: 'assets/templates/smart-sm-cebu-kiosk-1.png',
           slotLabels: ['Photo 1 (centered)'],
           slots: [{ base: 0, dx: 136.8538, dy: 138.36 }] }
    }
  };

  /* ---------- SMART SM ORMOC - three photos (one wide, two below) ---------- */
  var ORMOC_R = 12.75;
  var ORMOC = {
    id: 'ormoc',
    siteName: 'ORMOC',
    label: 'SM Ormoc',
    background: 'assets/templates/smart-sm-ormoc.png',
    filePrefix: 'SMART_SM_ORMOC',
    slotLabels: ['Photo 1 (top, wide)', 'Photo 2 (bottom left)', 'Photo 3 (bottom right)'],
    subtitle: {
      font: '900 100px Raleway' + SANS_FALLBACK,   // Raleway Black
      color: '#00A9DE',          // rgb(0, .6627, .8706) in the PDF
      size: 26.0694,
      baseline: 133.3764,
      centerX: 291.72,
      spacing: -0.02,            // PDF applies -20/1000 em tracking
      kerning: true,             // plus Raleway's pair kerning
      maxWidth: 420
    },
    text: {
      color: '#FFFFFF',
      uppercaseHeader: true,
      capHeight: 0.71,           // Raleway cap height (em)
      header: { font: '900 100px Raleway' + SANS_FALLBACK, spacing: -0.02, kerning: true },
      caption: { font: '500 100px Raleway' + SANS_FALLBACK, spacing: 0, kerning: true }
    },
    slots: [
      {
        win: { x: 39.6421, y: 203.9873, w: 516.2410, h: 216.9576, r: ORMOC_R },
        textCenterX: 295.02,
        headerSize: 21.9961, captionSize: 14.7052, headerToCaption: 16.9224,
        bandCenterY: 176.366, bandHeight: 44, maxWidth: 480,
        wide: true
      },
      {
        win: { x: 39.6421, y: 501.1975, w: 239.4548, h: 214.2960, r: ORMOC_R },
        textCenterX: 156.06,
        headerSize: 19.5521, captionSize: 14.7052, headerToCaption: 17.1715,
        bandCenterY: 474.319, bandHeight: 42, maxWidth: 225
      },
      {
        win: { x: 318.2469, y: 501.1975, w: 239.4548, h: 214.2960, r: ORMOC_R },
        textCenterX: 434.94,
        headerSize: 19.5521, captionSize: 14.7052, headerToCaption: 17.1715,
        bandCenterY: 474.319, bandHeight: 42, maxWidth: 225
      }
    ],
    layouts: {
      3: { background: 'assets/templates/smart-sm-ormoc.png',
           slotLabels: ['Photo 1 (top, wide)', 'Photo 2 (bottom left)', 'Photo 3 (bottom right)'],
           slots: [{ base: 0 }, { base: 1 }, { base: 2 }] },
      2: { background: 'assets/templates/smart-sm-ormoc-2.png',
           slotLabels: ['Photo 1 (top, wide)', 'Photo 2 (bottom, centered)'],
           slots: [{ base: 0 }, { base: 1, dx: 138.2683 }] },
      1: { background: 'assets/templates/smart-sm-ormoc-1.png',
           slotLabels: ['Photo 1 (wide, centered)'],
           slots: [{ base: 0, dy: 145.68 }] }
    }
  };


  /* ---------- SMART SM CEBU (KIOSK) with manpower, checklist, notes and date ----------
     Three photo cards plus four text panels. The panels' headings and contents
     are live text (see `extras`); the 8 small icons are original PDF pixels
     (assets/templates/icon-*.png), drawn only for the rows that are filled in. */
  var SOD_W = 238.2990, SOD_H = 153.7679, SOD_R = 12.75;
  function sodSlot(x, y) {
    return {
      win: { x: x, y: y, w: SOD_W, h: SOD_H, r: SOD_R },
      textCenterX: x + SOD_W / 2,
      headerSize: 18.7774, captionSize: 16.7775, headerToCaption: 18.2800,
      bandCenterY: y - 24.58, bandHeight: 42, maxWidth: 232
    };
  }
  var SOD = {
    id: 'cebu-manpower',
    siteName: 'CEBU',
    label: 'SM Cebu (Kiosk) with Manpower',
    background: 'assets/templates/smart-sm-cebu-manpower.png',
    filePrefix: 'SMART_SM_CEBU_MANPOWER',
    slotLabels: ['Photo 1 (top left)', 'Photo 2 (top right)', 'Photo 3 (middle right)'],
    minPhotos: 3,
    subtitle: {
      font: '500 100px Poppins' + SANS_FALLBACK,
      color: '#0398A4',
      size: 34.6605,
      baseline: 145.9751,
      centerX: 292.70,
      spacing: 0,
      maxWidth: 500
    },
    text: CEBU.text,
    slots: [sodSlot(41.6347, 204.2210), sodSlot(315.3419, 204.2210), sodSlot(315.3419, 430.9535)],
    extras: {
      headingStyle: { font: '800 100px "Open Sans"' + SANS_FALLBACK, spacing: -0.040039, color: '#FFF5ED' },
      headings: {
        panel:     { size: 23.0764, baseline: 417.5163, centerX: 160.55, maxWidth: 225 },
        checklist: { size: 18.7774, baseline: 628.1498, centerX: 160.55, maxWidth: 232 },
        notes:     { size: 18.7774, baseline: 628.1498, centerX: 434.20, maxWidth: 232 }
      },
      list: { style: { font: '500 100px Poppins' + SANS_FALLBACK, spacing: 0 }, color: '#1F3B3A', size: 15.9606 },
      manpower: {
        x: 72.909, maxWidth: 192,
        rows: [
        { base: 483.437, icon: 'assets/templates/icon-person-1.png', box: { x: 50.64, y: 466.32, w: 18.0, h: 23.28 } },
        { base: 509.3915, icon: 'assets/templates/icon-person-2.png', box: { x: 50.64, y: 492.24, w: 18.0, h: 23.28 } },
        { base: 536.7042, icon: 'assets/templates/icon-person-3.png', box: { x: 50.64, y: 519.6, w: 18.0, h: 23.28 } },
        { base: 562.6585, icon: 'assets/templates/icon-person-4.png', box: { x: 50.64, y: 545.52, w: 18.0, h: 23.28 } }
        ]
      },
      checklist: {
        x: 75.7436, maxWidth: 189,
        rows: [
        { base: 658.086, icon: 'assets/templates/icon-check-1.png', box: { x: 53.52, y: 642.72, w: 19.44, h: 19.68 } },
        { base: 682.6215, icon: 'assets/templates/icon-check-2.png', box: { x: 53.52, y: 667.44, w: 19.44, h: 19.44 } },
        { base: 707.2001, icon: 'assets/templates/icon-check-3.png', box: { x: 53.52, y: 691.92, w: 19.44, h: 19.68 } },
        { base: 732.5287, icon: 'assets/templates/icon-check-4.png', box: { x: 53.52, y: 717.36, w: 19.44, h: 19.44 } }
        ]
      },
      notes: { x: 330.2244, maxWidth: 207, firstBaseline: 657.8163, lastBaseline: 742, pitch: 24.8 },
      date: { size: 10.9575, baseline: 804.1841, centerX: 306.0, maxWidth: 140 }
    },
    layouts: {
      3: { background: 'assets/templates/smart-sm-cebu-manpower.png',
           slotLabels: ['Photo 1 (top left)', 'Photo 2 (top right)', 'Photo 3 (middle right)'],
           slots: [{ base: 0 }, { base: 1 }, { base: 2 }] }
    }
  };

  global.SMART = global.SMART || {};
  global.SMART.Templates = {
    list: [CEBU, ORMOC, SOD],
    byId: function (id) {
      for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
      return this.list[0];
    },
    /* The template as it is used for `count` photos: same shape as a base
       template, with the layout's background, labels and moved slots. */
    resolve: function (id, count) {
      var base = this.byId(id), max = base.slots.length;
      count = Math.max(base.minPhotos || 1, Math.min(max, Math.round(count) || max));
      var L = base.layouts[count], out = {};
      Object.keys(base).forEach(function (k) { out[k] = base[k]; });
      out.background = L.background;
      out.slotLabels = L.slotLabels;
      out.photoCount = count;
      out.maxPhotos = max;
      out.slots = L.slots.map(function (m) {
        var b = base.slots[m.base], dx = m.dx || 0, dy = m.dy || 0, c = {};
        Object.keys(b).forEach(function (k) { c[k] = b[k]; });
        c.win = { x: b.win.x + dx, y: b.win.y + dy, w: b.win.w, h: b.win.h, r: b.win.r };
        c.textCenterX = b.textCenterX + dx;
        c.bandCenterY = b.bandCenterY + dy;
        return c;
      });
      return out;
    },
    PAGE: { w: 595.2756, h: 841.8898 }
  };
})(window);
