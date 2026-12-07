/* Photo loading, validation and downscaling. Everything stays in the browser. */
(function (global) {
  'use strict';

  var ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var ALLOWED_EXT = /\.(jpe?g|png|webp)$/i;
  var MAX_FILE_BYTES = 40 * 1024 * 1024;   // reject absurdly large files
  var MAX_SIDE = 4096;                      // longest side kept in memory

  function validate(file) {
    if (!file) return 'No file selected.';
    var okType = ALLOWED_TYPES.indexOf(file.type) !== -1 || (!file.type && ALLOWED_EXT.test(file.name));
    if (!okType) {
      return 'Unsupported file type. Please use a JPG, PNG or WEBP image.';
    }
    if (file.size > MAX_FILE_BYTES) {
      return 'That image is larger than 40 MB. Please choose a smaller one.';
    }
    if (file.size === 0) return 'That file is empty.';
    return null;
  }

  function decodeWithImgElement(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('decode')); };
      img.src = url;
    });
  }

  /* Returns {source, width, height, thumbUrl, name}. `source` is a drawable. */
  function load(file) {
    var problem = validate(file);
    if (problem) return Promise.reject(new Error(problem));

    var thumbUrl = URL.createObjectURL(file);
    var decode;
    if (typeof createImageBitmap === 'function') {
      decode = createImageBitmap(file, { imageOrientation: 'from-image' })
        .catch(function () { return decodeWithImgElement(thumbUrl); });
    } else {
      decode = decodeWithImgElement(thumbUrl);
    }

    return decode.then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) throw new Error('decode');
      var source = img;
      var longest = Math.max(w, h);
      if (longest > MAX_SIDE) {
        var k = MAX_SIDE / longest;
        var c = document.createElement('canvas');
        c.width = Math.round(w * k);
        c.height = Math.round(h * k);
        var cx = c.getContext('2d');
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, 0, 0, c.width, c.height);
        if (img.close) img.close();
        source = c; w = c.width; h = c.height;
      }
      return { source: source, width: w, height: h, thumbUrl: thumbUrl, name: file.name };
    }).catch(function () {
      URL.revokeObjectURL(thumbUrl);
      throw new Error('This image could not be read. It may be corrupted or in an unsupported format (for example HEIC).');
    });
  }

  function release(photo) {
    if (!photo) return;
    if (photo.thumbUrl) URL.revokeObjectURL(photo.thumbUrl);
    if (photo.source && photo.source.close) { try { photo.source.close(); } catch (e) {} }
  }

  global.SMART = global.SMART || {};
  global.SMART.ImageHandler = { load: load, release: release, validate: validate };
})(window);
