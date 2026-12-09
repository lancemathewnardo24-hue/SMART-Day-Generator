/* Report templates.
 *
 * Every number here was measured from the supplied PDF (A4, 595.2756 x
 * 841.8898 pt, origin top-left). Each background image is the original PDF
 * rendered at 300 dpi with ONLY the sample photos, the sample header/caption
 * text and the "... OF DAY ACTIVITY" subtitle removed. Logo, report name,
 * frames and artwork are untouched original pixels.
 *
 * To add another template: add its background to assets/templates/, add an
 * entry below (any number of slots up to 4) and, if it uses a new font, add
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
    ]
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
    ]
  };

  global.SMART = global.SMART || {};
  global.SMART.Templates = {
    list: [CEBU, ORMOC],
    byId: function (id) {
      for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
      return this.list[0];
    },
    PAGE: { w: 595.2756, h: 841.8898 }
  };
})(window);
