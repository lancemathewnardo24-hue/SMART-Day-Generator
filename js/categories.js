/* Activity categories. Header/caption text is rendered exactly as written
   here (no quotation marks are ever added). */
(function (global) {
  'use strict';

  var CATEGORIES = [
    { id: 'uniform',  label: 'Wear Complete Uniform', header: 'Wear Complete Uniform', caption: 'ONE LOOK' },
    { id: 'opening',  label: 'Opening Shift',         header: 'Opening Shift',         caption: 'Team Huddle' },
    { id: 'kiosk',    label: 'Payment Kiosk',         header: 'Payment Kiosk',         caption: 'Online' },
    { id: 'frontline',label: 'Frontline Counter',     header: 'Frontline Counter',     caption: 'Now Serving Customer' },
    { id: 'custom',   label: 'Custom',                header: '',                      caption: '' }
  ];

  function byId(id) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].id === id) return CATEGORIES[i];
    }
    return CATEGORIES[0];
  }

  /* Resolve the text that should be drawn for a slot state. */
  function resolveText(slot) {
    if (slot.categoryId === 'custom') {
      return { header: (slot.customHeader || '').trim(), caption: (slot.customCaption || '').trim() };
    }
    var c = byId(slot.categoryId);
    return { header: c.header, caption: c.caption };
  }

  /* Report subtitle options (the line under "SMART SM CEBU (KIOSK)"). */
  var TITLES = [
    { id: 'mid',    label: 'Mid of Day Activity',   text: 'Mid of Day Activity' },
    { id: 'start',  label: 'Start of Day Activity', text: 'Start of Day Activity' },
    { id: 'custom', label: 'Custom',                text: '' }
  ];

  function titleText(state) {
    if (state.titleId === 'custom') return (state.customTitle || '').trim();
    for (var i = 0; i < TITLES.length; i++) if (TITLES[i].id === state.titleId) return TITLES[i].text;
    return TITLES[0].text;
  }

  global.SMART = global.SMART || {};
  global.SMART.Categories = { list: CATEGORIES, byId: byId, resolveText: resolveText, titles: TITLES, titleText: titleText };
})(window);
