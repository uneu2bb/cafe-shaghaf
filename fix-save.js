/* Fix item save/edit — SYP only, no crash when TRY field removed */
(function () {
  function toast(msg, type) {
    if (typeof showToast === 'function') showToast(msg, type || '');
  }

  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function num(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var n = Number(el.value);
    return isFinite(n) ? n : 0;
  }

  function getPriceSyp() {
    if (document.getElementById('editPriceSyp')) return num('editPriceSyp');
    if (document.getElementById('editPrice')) return num('editPrice');
    return 0;
  }

  function getImageUrl() {
    return val('editImage');
  }

  window.saveEditItem = async function (e, itemId) {
    if (e && e.preventDefault) e.preventDefault();
    if (!itemId) {
      toast('\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0635\u0646\u0641 \u0645\u0641\u0642\u0648\u062f', 'error');
      return;
    }
    if (typeof sb === 'undefined') {
      toast('\u0644\u0627 \u064a\u0648\u062c\u062f \u0627\u062a\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a', 'error');
      return;
    }

    var name = val('editName');
    if (!name) {
      toast('\u0623\u062f\u062e\u0644 \u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641', 'error');
      return;
    }
    var description = val('editDesc');
    var price_syp = getPriceSyp();
    var image_url = getImageUrl();

    try {
      var payload = {
        name: name,
        description: description || null,
        price: price_syp,
        price_syp: price_syp,
        price_try: 0,
        image_url: image_url || null,
      };
      var res = await sb.from('items').update(payload).eq('id', itemId);
      if (res.error) throw res.error;

      if (typeof items !== 'undefined' && Array.isArray(items)) {
        var idx = items.findIndex(function (i) {
          return String(i.id) === String(itemId);
        });
        if (idx !== -1) {
          items[idx] = Object.assign({}, items[idx], payload);
        }
      }

      if (typeof renderMenu === 'function') renderMenu();
      if (typeof renderAdminItemsList === 'function') {
        try {
          renderAdminItemsList();
        } catch (x) {}
      }
      if (typeof closeModal === 'function') closeModal();
      toast('\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u2713', 'success');
    } catch (err) {
      console.error('saveEditItem', err);
      toast('\u0641\u0634\u0644 \u0627\u0644\u062d\u0641\u0638: ' + (err.message || err), 'error');
    }
  };

  window.saveNewItem = async function (e, categoryId) {
    if (e && e.preventDefault) e.preventDefault();
    if (!categoryId) {
      toast('\u0627\u0644\u0642\u0633\u0645 \u0645\u0641\u0642\u0648\u062f', 'error');
      return;
    }
    if (typeof sb === 'undefined') {
      toast('\u0644\u0627 \u064a\u0648\u062c\u062f \u0627\u062a\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a', 'error');
      return;
    }

    var name = val('editName');
    if (!name) {
      toast('\u0623\u062f\u062e\u0644 \u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641', 'error');
      return;
    }
    var description = val('editDesc');
    var price_syp = getPriceSyp();
    var image_url = getImageUrl();
    var catItems = (typeof items !== 'undefined' ? items : []).filter(function (i) {
      return String(i.category_id) === String(categoryId);
    });
    var sort_order = catItems.length
      ? Math.max.apply(
          null,
          catItems.map(function (i) {
            return i.sort_order || 0;
          })
        ) + 1
      : 1;

    try {
      var payload = {
        category_id: categoryId,
        name: name,
        description: description || null,
        price: price_syp,
        price_syp: price_syp,
        price_try: 0,
        image_url: image_url || null,
        sort_order: sort_order,
        is_hidden: false,
      };
      var res = await sb.from('items').insert([payload]).select().single();
      if (res.error) throw res.error;
      if (typeof items !== 'undefined' && Array.isArray(items)) items.push(res.data);
      if (typeof renderMenu === 'function') renderMenu();
      if (typeof renderAdminItemsList === 'function') {
        try {
          renderAdminItemsList();
        } catch (x) {}
      }
      if (typeof closeModal === 'function') closeModal();
      toast('\u062a\u0645\u062a \u0627\u0644\u0625\u0636\u0627\u0641\u0629 \u2713', 'success');
    } catch (err) {
      console.error('saveNewItem', err);
      toast('\u0641\u0634\u0644 \u0627\u0644\u0625\u0636\u0627\u0641\u0629: ' + (err.message || err), 'error');
    }
  };

  window.openEditItem = function (itemId) {
    var list = typeof items !== 'undefined' ? items : [];
    var item = list.find(function (i) {
      return String(i.id) === String(itemId);
    });
    if (!item) {
      toast('\u0627\u0644\u0635\u0646\u0641 \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f', 'error');
      return;
    }
    var modal = document.getElementById('adminModal');
    var body = document.getElementById('adminBody');
    if (!modal || !body) return;
    modal.classList.add('active');

    var syp = item.price_syp != null ? item.price_syp : item.price != null ? item.price : '';
    var esc =
      typeof escapeHtml === 'function'
        ? escapeHtml
        : function (s) {
            return String(s || '')
              .replace(/&/g, '&')
              .replace(/</g, '<')
              .replace(/"/g, '"');
          };

    body.innerHTML =
      '<form id="editItemForm">' +
      '<h3 style="color:var(--teal-900,#134e4a);margin-bottom:12px">\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0635\u0646\u0641</h3>' +
      '<div class="form-group"><label>\u0627\u0644\u0627\u0633\u0645</label>' +
      '<input type="text" id="editName" value="' +
      esc(item.name || '') +
      '" required></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0648\u0635\u0641</label>' +
      '<textarea id="editDesc" rows="2">' +
      esc(item.description || '') +
      '</textarea></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0633\u0639\u0631 (\u0644.\u0633)</label>' +
      '<input type="number" id="editPriceSyp" value="' +
      esc(String(syp)) +
      '" min="0" step="1"></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0635\u0648\u0631\u0629</label>' +
      (item.image_url
        ? '<img class="upload-preview" src="' + esc(item.image_url) + '" style="max-width:120px;border-radius:12px;margin:8px 0;display:block">'
        : '') +
      '<button type="button" class="btn-upload" onclick="triggerUpload(\'item\',\'' +
      itemId +
      '\')">\ud83d\udcf7 \u0631\u0641\u0639 \u0645\u0646 \u0627\u0644\u062c\u0647\u0627\u0632</button>' +
      '<input type="url" id="editImage" value="' +
      esc(item.image_url || '') +
      '" style="margin-top:8px" placeholder="\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)"></div>' +
      '<div style="display:flex;gap:10px;margin-top:12px">' +
      '<button type="submit" class="btn-submit" style="flex:1">\u062d\u0641\u0638</button>' +
      '<button type="button" class="btn-secondary" onclick="closeModal()">\u0625\u0644\u063a\u0627\u0621</button>' +
      '</div></form>';

    var form = document.getElementById('editItemForm');
    if (form) {
      form.onsubmit = function (ev) {
        window.saveEditItem(ev, itemId);
      };
    }
  };

  window.openAddItem = function (categoryId) {
    var modal = document.getElementById('adminModal');
    var body = document.getElementById('adminBody');
    if (!modal || !body) return;
    modal.classList.add('active');
    body.innerHTML =
      '<form id="addItemForm">' +
      '<h3 style="color:var(--teal-900,#134e4a);margin-bottom:12px">\u0635\u0646\u0641 \u062c\u062f\u064a\u062f</h3>' +
      '<div class="form-group"><label>\u0627\u0644\u0627\u0633\u0645</label><input type="text" id="editName" required></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0648\u0635\u0641</label><textarea id="editDesc" rows="2"></textarea></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0633\u0639\u0631 (\u0644.\u0633)</label><input type="number" id="editPriceSyp" min="0" step="1"></div>' +
      '<div class="form-group"><label>\u0627\u0644\u0635\u0648\u0631\u0629</label>' +
      '<button type="button" class="btn-upload" onclick="triggerUpload(\'item\')">\ud83d\udcf7 \u0631\u0641\u0639 \u0645\u0646 \u0627\u0644\u062c\u0647\u0627\u0632</button>' +
      '<input type="url" id="editImage" style="margin-top:8px" placeholder="\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)"></div>' +
      '<div style="display:flex;gap:10px;margin-top:12px">' +
      '<button type="submit" class="btn-submit" style="flex:1">\u0625\u0636\u0627\u0641\u0629</button>' +
      '<button type="button" class="btn-secondary" onclick="closeModal()">\u0625\u0644\u063a\u0627\u0621</button>' +
      '</div></form>';

    var form = document.getElementById('addItemForm');
    if (form) {
      form.onsubmit = function (ev) {
        window.saveNewItem(ev, categoryId);
      };
    }
  };

  console.log('[fix-save] item save/edit patched');
})();
