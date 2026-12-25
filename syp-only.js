/* Syrian Lira only — hide TRY from menu and admin forms */
(function () {
  function getSyp(item) {
    if (!item) return 0;
    var syp = Number(item.price_syp != null ? item.price_syp : item.price);
    return isFinite(syp) ? syp : 0;
  }

  function formatPricesSyp(item) {
    var syp = getSyp(item);
    if (syp > 0) return syp.toLocaleString('ar') + ' \u0644.\u0633';
    return '\u2014';
  }

  window.formatPrices = formatPricesSyp;
  window.getItemPrices = function (item) {
    return { syp: getSyp(item), try: 0 };
  };

  function stripTryField() {
    var tryEl = document.getElementById('editPriceTry');
    if (tryEl) {
      var label = tryEl.previousElementSibling;
      if (label && label.tagName === 'LABEL' && /\u062a\u0631\u0643/i.test(label.textContent || '')) {
        label.remove();
      }
      tryEl.remove();
    }
    document.querySelectorAll('#adminBody label, .modal label, form label').forEach(function (lab) {
      if (/\u0644\u064a\u0631\u0629 \u062a\u0631\u0643\u064a\u0629|\u20ba/.test(lab.textContent || '')) {
        var inp = lab.nextElementSibling;
        if (inp && inp.tagName === 'INPUT') inp.remove();
        lab.remove();
      }
    });
  }

  if (!window._sypOnlyObs) {
    window._sypOnlyObs = true;
    setInterval(stripTryField, 400);
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      stripTryField();
      window.formatPrices = formatPricesSyp;
      if (tries > 40) clearInterval(t);
    }, 200);
  }

  setTimeout(function () {
    try {
      if (typeof renderMenu === 'function') renderMenu();
    } catch (e) {}
  }, 800);
})();
