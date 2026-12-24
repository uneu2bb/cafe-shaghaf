/* Full site backup export / import — Shaghaf */
(function () {
  var BACKUP_VERSION = 1;

  function toast(msg, type) {
    if (typeof showToast === 'function') showToast(msg, type || '');
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function fileStamp() {
    var d = new Date();
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      '_' +
      pad(d.getHours()) +
      '-' +
      pad(d.getMinutes())
    );
  }

  async function collectAllData() {
    if (typeof sb === 'undefined') throw new Error('\u0644\u0627 \u064a\u0648\u062c\u062f \u0627\u062a\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062f\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a');

    var catsRes = await sb.from('categories').select('*').order('sort_order', { ascending: true });
    if (catsRes.error) throw catsRes.error;

    var itemsRes = await sb.from('items').select('*').order('sort_order', { ascending: true });
    if (itemsRes.error) throw itemsRes.error;

    var settingsRes = await sb.from('settings').select('*').eq('id', 1).maybeSingle();
    if (settingsRes.error) throw settingsRes.error;

    var locations = [];
    try {
      var locRes = await sb.from('locations').select('*').order('sort_order', { ascending: true });
      if (!locRes.error) locations = locRes.data || [];
    } catch (e) {}

    var designer = null;
    try {
      var raw = localStorage.getItem('shaghaf_designer_credits');
      if (raw) designer = JSON.parse(raw);
    } catch (e) {}

    return {
      version: BACKUP_VERSION,
      site: 'shaghaf',
      exported_at: new Date().toISOString(),
      categories: catsRes.data || [],
      items: itemsRes.data || [],
      settings: settingsRes.data || null,
      locations: locations,
      designer_credits: designer,
      meta: {
        categories_count: (catsRes.data || []).length,
        items_count: (itemsRes.data || []).length,
        locations_count: locations.length,
      },
    };
  }

  async function saveBlobWithPicker(blob, suggestedName) {
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        var handle = await window.showSaveFilePicker({
          suggestedName: suggestedName,
          types: [
            {
              description: 'JSON backup',
              accept: { 'application/json': ['.json'] },
            },
          ],
          excludeAcceptAllOption: false,
        });
        var writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        return 'picked';
      } catch (err) {
        if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) {
          return 'cancelled';
        }
        console.warn('showSaveFilePicker fallback:', err);
      }
    }

    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try {
        document.body.removeChild(a);
      } catch (e) {}
      URL.revokeObjectURL(url);
    }, 800);
    return 'download';
  }

  async function exportBackup() {
    try {
      toast('\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0646\u0633\u062e\u0629... \u0627\u062e\u062a\u0631 \u0645\u0643\u0627\u0646 \u0627\u0644\u062d\u0641\u0638', '');
      var data = await collectAllData();
      var json = JSON.stringify(data, null, 2);
      var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      var name = 'shaghaf-backup-' + fileStamp() + '.json';

      var result = await saveBlobWithPicker(blob, name);
      if (result === 'cancelled') {
        toast('\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062d\u0641\u0638', '');
        return;
      }
      toast(
        '\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u2713 \u0623\u0642\u0633\u0627\u0645: ' +
          data.meta.categories_count +
          ' \u00b7 \u0623\u0635\u0646\u0627\u0641: ' +
          data.meta.items_count +
          ' \u00b7 \u0641\u0631\u0648\u0639: ' +
          data.meta.locations_count,
        'success'
      );
    } catch (err) {
      console.error(err);
      toast('\u0641\u0634\u0644 \u0627\u0644\u062a\u0635\u062f\u064a\u0631: ' + (err.message || ''), 'error');
    }
  }

  async function importBackup(file) {
    if (!file) return;
    if (!file.name || !/\.json$/i.test(file.name)) {
      toast('\u0627\u062e\u062a\u0631 \u0645\u0644\u0641 JSON \u0644\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629', 'error');
      return;
    }

    var text;
    try {
      text = await file.text();
    } catch (e) {
      toast('\u0641\u0634\u0644 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0641', 'error');
      return;
    }

    var data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      toast('\u0627\u0644\u0645\u0644\u0641 \u062a\u0627\u0644\u0641 \u0623\u0648 \u0644\u064a\u0633 JSON \u0635\u0627\u0644\u062d', 'error');
      return;
    }

    if (!data || data.site !== 'shaghaf' || !Array.isArray(data.categories) || !Array.isArray(data.items)) {
      toast('\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0644\u064a\u0633 \u0646\u0633\u062e\u0629 \u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629 \u0635\u062d\u064a\u062d\u0629 \u0644\u0645\u0648\u0642\u0639 \u0634\u063a\u0641', 'error');
      return;
    }

    var msg =
      '\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629 \u0633\u064a\u0633\u062a\u0628\u062f\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u062d\u0627\u0644\u064a\u0629 \u0641\u064a \u0627\u0644\u0633\u062d\u0627\u0628\u0629.\n\n' +
      '\u0627\u0644\u062a\u0627\u0631\u064a\u062e: ' +
      (data.exported_at || '\u2014') +
      '\n' +
      '\u0623\u0642\u0633\u0627\u0645: ' +
      data.categories.length +
      ' \u00b7 \u0623\u0635\u0646\u0627\u0641: ' +
      data.items.length +
      ' \u00b7 \u0641\u0631\u0648\u0639: ' +
      ((data.locations && data.locations.length) || 0) +
      '\n\n\u0647\u0644 \u062a\u0631\u064a\u062f \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629\u061f';

    var ok = false;
    if (typeof showConfirm === 'function') {
      ok = await showConfirm({
        title: '\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0646\u0633\u062e\u0629 \u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629',
        message: msg,
        okText: '\u0646\u0639\u0645\u060c \u0627\u0633\u062a\u0648\u0631\u062f',
        okClass: 'danger',
        cancelText: '\u0625\u0644\u063a\u0627\u0621',
        warn: true,
      });
    } else {
      ok = window.confirm(msg);
    }
    if (!ok) return;

    try {
      toast('\u062c\u0627\u0631\u064a \u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f... \u0644\u0627 \u062a\u063a\u0644\u0642 \u0627\u0644\u0635\u0641\u062d\u0629', '');

      if (data.settings) {
        var s = Object.assign({}, data.settings);
        s.id = 1;
        delete s.created_at;
        var sRes = await sb.from('settings').upsert(s, { onConflict: 'id' });
        if (sRes.error) console.warn('settings import:', sRes.error.message);
      }

      var catIdMap = {};
      for (var i = 0; i < data.categories.length; i++) {
        var cat = data.categories[i];
        var catPayload = {
          name: cat.name,
          description: cat.description || null,
          slug: cat.slug || null,
          badge: cat.badge || cat.name || null,
          sort_order: cat.sort_order != null ? cat.sort_order : i,
        };
        if (cat.id) {
          catPayload.id = cat.id;
          var up = await sb.from('categories').upsert(catPayload, { onConflict: 'id' }).select().single();
          if (up.error) {
            delete catPayload.id;
            var ins = await sb.from('categories').insert([catPayload]).select().single();
            if (ins.error) throw ins.error;
            catIdMap[cat.id] = ins.data.id;
          } else {
            catIdMap[cat.id] = up.data.id;
          }
        } else {
          var ins2 = await sb.from('categories').insert([catPayload]).select().single();
          if (ins2.error) throw ins2.error;
        }
      }

      for (var j = 0; j < data.items.length; j++) {
        var it = data.items[j];
        var categoryId = it.category_id;
        if (categoryId && catIdMap[categoryId]) categoryId = catIdMap[categoryId];

        var itemPayload = {
          category_id: categoryId,
          name: it.name,
          description: it.description || null,
          price: it.price != null ? it.price : it.price_syp != null ? it.price_syp : 0,
          price_syp: it.price_syp != null ? it.price_syp : it.price != null ? it.price : 0,
          price_try: it.price_try != null ? it.price_try : 0,
          image_url: it.image_url || null,
          sort_order: it.sort_order != null ? it.sort_order : j,
          is_hidden: !!it.is_hidden,
        };
        if (it.id) itemPayload.id = it.id;

        var iRes = await sb.from('items').upsert(itemPayload, { onConflict: 'id' });
        if (iRes.error) {
          delete itemPayload.id;
          var iIns = await sb.from('items').insert([itemPayload]);
          if (iIns.error) console.warn('item import fail:', it.name, iIns.error.message);
        }
      }

      if (Array.isArray(data.locations)) {
        for (var k = 0; k < data.locations.length; k++) {
          var loc = data.locations[k];
          var locPayload = {
            name: loc.name,
            map_url: loc.map_url || loc.url || null,
            sort_order: loc.sort_order != null ? loc.sort_order : k,
          };
          if (loc.id) locPayload.id = loc.id;
          try {
            var lRes = await sb.from('locations').upsert(locPayload, { onConflict: 'id' });
            if (lRes.error) {
              delete locPayload.id;
              await sb.from('locations').insert([locPayload]);
            }
          } catch (e) {
            console.warn('location import:', e);
          }
        }
      }

      if (data.designer_credits) {
        try {
          localStorage.setItem('shaghaf_designer_credits', JSON.stringify(data.designer_credits));
        } catch (e) {}
      }

      toast('\u062a\u0645 \u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0628\u0646\u062c\u0627\u062d \u2713 \u062c\u0627\u0631\u064a \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u062d\u0645\u064a\u0644...', 'success');
      setTimeout(function () {
        if (typeof loadAll === 'function') loadAll();
        else location.reload();
      }, 900);
    } catch (err) {
      console.error(err);
      toast('\u0641\u0634\u0644 \u0627\u0644\u0627\u0633\u062a\u064a\u0631\u0627\u062f: ' + (err.message || ''), 'error');
    }
  }

  function renderBackupAdmin() {
    var el = document.getElementById('adminTabContent');
    if (!el) return;
    el.innerHTML =
      '<div class="backup-panel">' +
      '  <h3 style="margin-bottom:10px;color:var(--teal-900,#134e4a)">\u0646\u0633\u062e\u0629 \u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629</h3>' +
      '  <p style="font-size:0.9rem;font-weight:600;color:var(--gray-600,#64748b);line-height:1.65;margin-bottom:16px">' +
      '\u0627\u0636\u063a\u0637 \u062d\u0641\u0638 \u0646\u0633\u062e\u0629 \u0648\u0627\u062e\u062a\u0631 \u0627\u0644\u0645\u062c\u0644\u062f/\u0627\u0644\u0645\u0643\u0627\u0646 \u0628\u0646\u0641\u0633\u0643. \u0627\u0644\u0645\u0644\u0641 \u064a\u062d\u062a\u0648\u064a \u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0648\u0627\u0644\u0623\u0635\u0646\u0627\u0641 \u0648\u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0648\u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0648\u0627\u0644\u0641\u0631\u0648\u0639.' +
      '  </p>' +
      '  <div class="backup-actions">' +
      '    <button type="button" class="btn-submit backup-export-btn" id="backupExportBtn">\ud83d\udcbe \u062d\u0641\u0638 \u0646\u0633\u062e\u0629 (\u0627\u062e\u062a\u0631 \u0627\u0644\u0645\u0643\u0627\u0646)</button>' +
      '    <button type="button" class="btn-submit backup-import-btn" id="backupImportBtn">\ud83d\udce5 \u0627\u0633\u062a\u064a\u0631\u0627\u062f \u0645\u0646 \u0645\u0644\u0641</button>' +
      '  </div>' +
      '  <input type="file" id="backupFileInput" accept="application/json,.json" style="display:none">' +
      '  <p style="font-size:0.8rem;color:var(--gray-600,#64748b);margin-top:14px;font-weight:600;line-height:1.5">' +
      '\u0639\u0644\u0649 \u0643\u0631\u0648\u0645/\u0625\u064a\u062f\u062c: \u062a\u0638\u0647\u0631 \u0646\u0627\u0641\u0630\u0629 \u0627\u062e\u062a\u064a\u0627\u0631 \u0627\u0644\u0645\u062c\u0644\u062f. \u0639\u0644\u0649 \u0628\u0639\u0636 \u0647\u0648\u0627\u062a\u0641 \u0623\u0646\u062f\u0631\u0648\u064a\u062f \u0642\u062f \u064a\u0641\u062a\u062d \u0634\u0627\u0634\u0629 \u0627\u0644\u062a\u0646\u0632\u064a\u0644\u0627\u062a \u062d\u0633\u0628 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0645\u062a\u0635\u0641\u062d.' +
      '  </p>' +
      '</div>';

    var exportBtn = document.getElementById('backupExportBtn');
    var importBtn = document.getElementById('backupImportBtn');
    var fileInp = document.getElementById('backupFileInput');

    if (exportBtn) exportBtn.onclick = exportBackup;
    if (importBtn && fileInp) {
      importBtn.onclick = function () {
        fileInp.value = '';
        fileInp.click();
      };
      fileInp.onchange = function () {
        var f = fileInp.files && fileInp.files[0];
        if (f) importBackup(f);
      };
    }
  }

  function injectStyles() {
    if (document.getElementById('backupDataStyles')) return;
    var s = document.createElement('style');
    s.id = 'backupDataStyles';
    s.textContent =
      '.backup-actions{display:flex;flex-direction:column;gap:10px}' +
      '.backup-export-btn{background:linear-gradient(135deg,#0d9488,#14b8a6)!important}' +
      '.backup-import-btn{background:linear-gradient(135deg,#0f766e,#0d9488)!important;opacity:.95}' +
      '.backup-panel .btn-submit{width:100%;padding:14px 16px;border-radius:14px;font-weight:800}';
    document.head.appendChild(s);
  }

  function patchAdminPanel() {
    if (typeof renderAdminPanel !== 'function' || renderAdminPanel._backupTab) return;
    var _rap = renderAdminPanel;
    window.renderAdminPanel = function () {
      _rap();
      var tabs = document.querySelector('.admin-tabs');
      if (tabs && !tabs.querySelector('[data-tab="backup"]')) {
        var btn = document.createElement('button');
        btn.className = 'admin-tab' + (typeof adminTab !== 'undefined' && adminTab === 'backup' ? ' active' : '');
        btn.setAttribute('data-tab', 'backup');
        btn.textContent = '\u0646\u0633\u062e\u0629';
        btn.onclick = function () {
          if (typeof adminTab !== 'undefined') adminTab = 'backup';
          renderAdminPanel();
        };
        tabs.appendChild(btn);
      }
      if (tabs) {
        tabs.querySelectorAll('.admin-tab').forEach(function (b) {
          if (b.getAttribute('data-tab') === 'backup') {
            b.classList.toggle('active', typeof adminTab !== 'undefined' && adminTab === 'backup');
          } else if (typeof adminTab !== 'undefined' && adminTab === 'backup') {
            b.classList.remove('active');
          }
        });
      }
      if (typeof adminTab !== 'undefined' && adminTab === 'backup') {
        renderBackupAdmin();
      }
    };
    window.renderAdminPanel._backupTab = true;
  }

  window.exportSiteBackup = exportBackup;
  window.importSiteBackup = importBackup;

  var tries = 0;
  var t = setInterval(function () {
    tries++;
    injectStyles();
    patchAdminPanel();
    if (tries > 50) clearInterval(t);
  }, 200);
})();
