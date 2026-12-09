/* UI wiring: template selector, photo cards, live preview, download and reset. */
(function () {
  'use strict';

  var Cat = SMART.Categories, IH = SMART.ImageHandler, R = SMART.Renderer, X = SMART.Exporter, TPL = SMART.Templates;
  var PREVIEW_WIDTH = 1240;       // preview uses the same renderer at half export size
  var MAX_SLOTS = 4;

  var tpl = TPL.list[0];          // active template definition
  var template = null;            // its loaded background image
  var tplToken = 0;               // guards against out-of-order template loads
  var slots = [];
  var ui = [];
  var rafId = 0;

  var previewCanvas = document.getElementById('preview');
  var downloadBtn = document.getElementById('downloadBtn');
  var resetBtn = document.getElementById('resetBtn');
  var messageEl = document.getElementById('message');
  var loadingEl = document.getElementById('loading');
  var loadingText = document.getElementById('loadingText');
  var templateSelect = document.getElementById('templateSelect');
  var appTitle = document.getElementById('appTitle');
  var introText = document.getElementById('introText');

  function newSlot() {
    return { photo: null, zoom: 1, offX: 0.5, offY: 0.5, categoryId: 'uniform', customHeader: '', customCaption: '' };
  }

  function showMessage(text, kind) {
    if (!text) { messageEl.hidden = true; messageEl.textContent = ''; return; }
    messageEl.hidden = false;
    messageEl.className = 'message ' + (kind || 'info');
    messageEl.textContent = text;
  }
  function setLoading(on, text) {
    loadingEl.hidden = !on;
    if (text) loadingText.textContent = text;
  }

  // Report subtitle state ("Mid of Day Activity" / "Start of Day Activity" / custom)
  var titleState = { titleId: 'mid', customTitle: '' };
  var titleSelect = document.getElementById('titleSelect');
  var customTitle = document.getElementById('customTitle');
  var customTitleWrap = document.getElementById('customTitleWrap');
  Cat.titles.forEach(function (t) {
    var o = document.createElement('option');
    o.value = t.id; o.textContent = t.label;
    titleSelect.appendChild(o);
  });
  var NUM_WORDS = ['zero', 'one', 'two', 'three', 'four'];
  function refreshHeading() {
    var t = (Cat.titleText(titleState) || 'Activity').toUpperCase();
    appTitle.textContent = 'SMART SM ' + tpl.siteName + ' \u2014 ' + t + ' GENERATOR';
    introText.textContent = 'Upload ' + NUM_WORDS[tpl.slots.length] + ' photos, choose a category for each, then download the finished report as a PNG. Your photos never leave this device.';
  }
  function refreshTitle() {
    titleSelect.value = titleState.titleId;
    customTitleWrap.hidden = titleState.titleId !== 'custom';
    refreshHeading();
  }
  titleSelect.addEventListener('change', function () {
    titleState.titleId = titleSelect.value;
    refreshTitle();
    redraw();
  });
  customTitle.addEventListener('input', function () {
    titleState.customTitle = customTitle.value;
    redraw();
  });

  function slotsForRender() {
    return slots.slice(0, tpl.slots.length).map(function (s) {
      var t = Cat.resolveText(s);
      return { photo: s.photo, zoom: s.zoom, offX: s.offX, offY: s.offY, header: t.header, caption: t.caption };
    });
  }

  function redraw() {
    if (!template) return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function () {
      rafId = 0;
      R.render(previewCanvas, PREVIEW_WIDTH, tpl, template, slotsForRender(), Cat.titleText(titleState));
      updateDownloadState();
    });
  }

  function missingPhotos() {
    var m = [];
    slots.slice(0, tpl.slots.length).forEach(function (s, i) { if (!s.photo) m.push(i + 1); });
    return m;
  }
  function updateDownloadState() {
    downloadBtn.disabled = !template || missingPhotos().length > 0;
    downloadBtn.title = downloadBtn.disabled ? 'Add all ' + NUM_WORDS[tpl.slots.length] + ' photos to enable download' : '';
  }

  /* ---------- card construction ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }

  function buildCard(i) {
    var u = {};
    var uid = 'slot' + i;

    u.file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp', id: uid + '-file', 'aria-label': 'Photo ' + (i + 1) + ' file' });
    u.hint = el('span', { text: 'Click or drop a photo here\nJPG, PNG or WEBP' });
    u.hint.style.whiteSpace = 'pre-line';
    u.img = el('img', { alt: 'Photo ' + (i + 1) + ' preview' });
    u.img.hidden = true;
    u.drop = el('div', { class: 'drop' }, [u.hint, u.img, u.file]);

    u.replaceBtn = el('button', { type: 'button', class: 'btn secondary small', text: 'Replace' });
    u.removeBtn = el('button', { type: 'button', class: 'btn secondary small', text: 'Remove' });
    u.btnRow = el('div', { class: 'row' }, [u.replaceBtn, u.removeBtn]);
    u.btnRow.hidden = true;

    u.select = el('select', { id: uid + '-cat' });
    Cat.list.forEach(function (c) { u.select.appendChild(el('option', { value: c.id, text: c.label })); });
    var catWrap = el('div', {}, [el('label', { for: uid + '-cat', text: 'Category' }), u.select]);

    u.presetText = el('div', { class: 'preset-text' });

    u.header = el('input', { type: 'text', id: uid + '-h', maxlength: '60', placeholder: 'Header text', autocomplete: 'off' });
    u.caption = el('input', { type: 'text', id: uid + '-c', maxlength: '100', placeholder: 'Optional caption', autocomplete: 'off' });
    u.custom = el('div', { class: 'custom-fields' }, [
      el('div', {}, [el('label', { for: uid + '-h', text: 'Header' }), u.header]),
      el('div', {}, [el('label', { for: uid + '-c', text: 'Caption (optional)' }), u.caption])
    ]);
    u.custom.hidden = true;

    u.zoom = el('input', { type: 'range', min: '1', max: '3', step: '0.01', value: '1', id: uid + '-z', 'aria-label': 'Zoom' });
    u.offX = el('input', { type: 'range', min: '0', max: '1', step: '0.01', value: '0.5', id: uid + '-x', 'aria-label': 'Horizontal position' });
    u.offY = el('input', { type: 'range', min: '0', max: '1', step: '0.01', value: '0.5', id: uid + '-y', 'aria-label': 'Vertical position' });
    u.adjust = el('div', { class: 'adjust' }, [
      el('span', { text: 'Zoom' }), u.zoom,
      el('span', { text: 'Left–Right' }), u.offX,
      el('span', { text: 'Up–Down' }), u.offY
    ]);
    u.adjust.hidden = true;

    u.error = el('div', { class: 'slot-error', role: 'alert' });

    u.title = el('h3', { text: 'Photo ' + (i + 1) });
    u.root = el('article', { class: 'card' }, [
      u.title, u.drop, u.btnRow, u.error, catWrap, u.presetText, u.custom, u.adjust
    ]);

    wireCard(i, u);
    return u;
  }

  function refreshCard(i) {
    var s = slots[i], u = ui[i];
    var custom = s.categoryId === 'custom';
    u.custom.hidden = !custom;
    u.presetText.hidden = custom;
    if (!custom) {
      var t = Cat.resolveText(s);
      u.presetText.innerHTML = '';
      u.presetText.appendChild(document.createTextNode('Header: '));
      u.presetText.appendChild(el('b', { text: t.header }));
      u.presetText.appendChild(document.createTextNode('  ·  Caption: '));
      u.presetText.appendChild(el('b', { text: t.caption || '(none)' }));
    }
    u.select.value = s.categoryId;
    var has = !!s.photo;
    u.img.hidden = !has;
    u.hint.hidden = has;
    u.drop.classList.toggle('has-photo', has);
    u.btnRow.hidden = !has;
    u.adjust.hidden = !has;
    if (has) u.img.src = s.photo.thumbUrl;
    else u.img.removeAttribute('src');
  }

  /* Show only the cards the active template has, with its labels and the
     crop shape of each photo window. */
  function applyTemplateToCards() {
    ui.forEach(function (u, i) {
      var sl = tpl.slots[i];
      u.root.hidden = !sl;
      if (!sl) return;
      u.title.textContent = tpl.slotLabels[i];
      u.root.classList.toggle('wide', !!sl.wide);
      u.drop.style.aspectRatio = sl.win.w + ' / ' + sl.win.h;
      u.file.setAttribute('aria-label', tpl.slotLabels[i] + ' file');
      u.img.alt = tpl.slotLabels[i] + ' preview';
    });
  }

  function setTemplate(id) {
    var next = TPL.byId(id);
    var token = ++tplToken;
    templateSelect.value = next.id;
    setLoading(true, 'Loading template\u2026');
    return R.loadAssets(next).then(function (img) {
      if (token !== tplToken) return;          // a newer choice superseded this one
      tpl = next; template = img;
      applyTemplateToCards();
      refreshHeading();
      showMessage('');
      setLoading(false);
      redraw();
    }).catch(function (err) {
      if (token !== tplToken) return;
      templateSelect.value = tpl.id;           // fall back to the working template
      setLoading(false);
      showMessage(err.message + ' If you opened this file directly, serve the folder from a web server or GitHub Pages.', 'error');
    });
  }

  function setPhoto(i, file) {
    var u = ui[i];
    u.error.textContent = '';
    setLoading(true, 'Loading photo ' + (i + 1) + '…');
    IH.load(file).then(function (photo) {
      IH.release(slots[i].photo);
      slots[i].photo = photo;
      slots[i].zoom = 1; slots[i].offX = 0.5; slots[i].offY = 0.5;
      u.zoom.value = 1; u.offX.value = 0.5; u.offY.value = 0.5;
      showMessage('');
      refreshCard(i);
      redraw();
    }).catch(function (err) {
      u.error.textContent = err.message;
      showMessage(err.message, 'error');
    }).then(function () {
      setLoading(false);
      u.file.value = '';       // allow re-selecting the same file
    });
  }

  function removePhoto(i) {
    IH.release(slots[i].photo);
    slots[i].photo = null;
    ui[i].error.textContent = '';
    refreshCard(i);
    redraw();
  }

  function wireCard(i, u) {
    u.file.addEventListener('change', function () {
      if (u.file.files && u.file.files[0]) setPhoto(i, u.file.files[0]);
    });
    u.replaceBtn.addEventListener('click', function () { u.file.click(); });
    u.removeBtn.addEventListener('click', function () { removePhoto(i); });

    ['dragenter', 'dragover'].forEach(function (ev) {
      u.drop.addEventListener(ev, function (e) { e.preventDefault(); u.drop.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      u.drop.addEventListener(ev, function (e) { e.preventDefault(); u.drop.classList.remove('dragover'); });
    });
    u.drop.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) setPhoto(i, f);
    });

    u.select.addEventListener('change', function () {
      slots[i].categoryId = u.select.value;
      refreshCard(i);
      redraw();
    });
    u.header.addEventListener('input', function () { slots[i].customHeader = u.header.value; redraw(); });
    u.caption.addEventListener('input', function () { slots[i].customCaption = u.caption.value; redraw(); });
    u.zoom.addEventListener('input', function () { slots[i].zoom = parseFloat(u.zoom.value); redraw(); });
    u.offX.addEventListener('input', function () { slots[i].offX = parseFloat(u.offX.value); redraw(); });
    u.offY.addEventListener('input', function () { slots[i].offY = parseFloat(u.offY.value); redraw(); });
  }

  /* ---------- actions ---------- */
  function download() {
    var missing = missingPhotos();
    if (missing.length) {
      showMessage('Please add a photo to slot ' + missing.join(', ') + ' before downloading.', 'error');
      return;
    }
    // A custom category needs a header.
    for (var i = 0; i < tpl.slots.length; i++) {
      if (slots[i].categoryId === 'custom' && !slots[i].customHeader.trim()) {
        showMessage('Photo ' + (i + 1) + ' uses Custom — please enter a header.', 'error');
        ui[i].header.focus();
        return;
      }
    }
    var subtitle = Cat.titleText(titleState);
    if (!subtitle) {
      showMessage('The report title is set to Custom — please enter a title.', 'error');
      customTitle.focus();
      return;
    }
    downloadBtn.disabled = true;
    setLoading(true, 'Preparing PNG…');
    // Let the spinner paint before the heavy render.
    setTimeout(function () {
      X.exportPng(tpl, template, slotsForRender(), subtitle).then(function (r) {
        showMessage('Downloaded ' + r.name + ' (' + r.width + ' × ' + r.height + ' px).', 'info');
      }).catch(function () {
        showMessage('The PNG could not be created on this device. Try a smaller browser window or another browser.', 'error');
      }).then(function () {
        setLoading(false);
        updateDownloadState();
      });
    }, 30);
  }

  function reset() {
    slots.forEach(function (s, i) {
      IH.release(s.photo);
      slots[i] = newSlot();
      var u = ui[i];
      u.header.value = ''; u.caption.value = '';
      u.zoom.value = 1; u.offX.value = 0.5; u.offY.value = 0.5;
      u.error.textContent = '';
      refreshCard(i);
    });
    titleState.titleId = 'mid'; titleState.customTitle = '';
    customTitle.value = '';
    refreshTitle();
    showMessage('');
    redraw();
  }

  /* ---------- start ---------- */
  var cards = document.getElementById('cards');
  for (var i = 0; i < 4; i++) {
    slots.push(newSlot());
    ui.push(buildCard(i));
    cards.appendChild(ui[i].root);
    refreshCard(i);
  }
  downloadBtn.addEventListener('click', download);
  resetBtn.addEventListener('click', reset);
  window.addEventListener('beforeunload', function () { slots.forEach(function (s) { IH.release(s.photo); }); });

  TPL.list.forEach(function (t) {
    var o = document.createElement('option');
    o.value = t.id; o.textContent = t.label;
    templateSelect.appendChild(o);
  });
  templateSelect.addEventListener('change', function () { setTemplate(templateSelect.value); });
  applyTemplateToCards();
  refreshHeading();
  setTemplate(tpl.id);

  // Exposed for automated tests.
  window.__app = { slots: slots, setPhoto: setPhoto, setTemplate: setTemplate, redraw: redraw };
})();
