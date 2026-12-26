/* PNG export using canvas.toBlob(). Output keeps the original A4 proportions:
   2481 x 3508 px (300 dpi), which is above the 1536 x 2048 minimum in both
   dimensions. Falls back to a smaller size if the browser cannot allocate it. */
(function (global) {
  'use strict';

  var EXPORT_WIDTHS = [2481, 1654];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* e.g. Cebu + "Mid of Day Activity"  -> SMART_SM_CEBU_MID_OF_DAY_2026-12-07.png
          Ormoc + "Start of Day Activity" -> SMART_SM_ORMOC_START_OF_DAY_2026-12-07.png */
  function filename(subtitle, prefix) {
    var d = new Date();
    var slug = String(subtitle || 'Mid of Day Activity').toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_ACTIVITY$/, '');
    if (!slug) slug = 'REPORT';
    return (prefix || 'SMART_SM_CEBU') + '_' + slug.slice(0, 50) + '_' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.png';
  }

  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) {
          if (b) resolve(b); else reject(new Error('blob'));
        }, 'image/png');
      } else {
        try {
          var parts = canvas.toDataURL('image/png').split(',');
          var bin = atob(parts[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
    });
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  /* Renders at full resolution on a throwaway canvas and downloads it. */
  function exportPng(tpl, bg, slots, subtitle, extra) {
    var attempt = function (i) {
      var canvas = document.createElement('canvas');
      SMART.Renderer.render(canvas, EXPORT_WIDTHS[i], tpl, bg, slots, subtitle, extra);
      return toBlob(canvas).then(function (blob) {
        canvas.width = canvas.height = 0;     // free memory
        return { blob: blob, width: EXPORT_WIDTHS[i] };
      }).catch(function (err) {
        if (i + 1 < EXPORT_WIDTHS.length) return attempt(i + 1);
        throw err;
      });
    };
    return attempt(0).then(function (r) {
      var name = filename(subtitle, tpl.filePrefix);
      download(r.blob, name);
      return { name: name, width: r.width, height: Math.round(r.width * SMART.Renderer.PAGE.h / SMART.Renderer.PAGE.w) };
    });
  }

  global.SMART = global.SMART || {};
  global.SMART.Exporter = { exportPng: exportPng, filename: filename };
})(window);
