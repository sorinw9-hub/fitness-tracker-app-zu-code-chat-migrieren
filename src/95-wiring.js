// ---------- Wiring ----------
let _rq = false;
const isField = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !['checkbox', 'radio', 'file', 'button', 'submit'].includes(el.type);
function onData() {
  S.demo = !!S.definitive && !hasReal(S.months) && !S.settings.demoOff;
  renderStatus();
  if (_want && S.loaded) { const f = _want; _want = null; f(); }
  if (_rq) return; _rq = true;
  requestAnimationFrame(() => {
    _rq = false;
    if (isField(document.activeElement) && $('#view').contains(document.activeElement)) { S.deferred = true; return; }
    render();
  });
}
function viewFromHash(h) {
  h = decodeURIComponent(h || '');
  if (h === 'uebersicht') return 'heute';
  if (TABS.some(t => t[0] === h)) return h;
  if (/^art-.+/.test(h)) return h;
  return null;
}
function route() {
  const v = viewFromHash(location.hash.slice(1)) || 'heute';
  const changed = v !== S.view; S.view = v; if (changed) S.zielB = null; render(); if (changed) window.scrollTo(0, 0);
}
function saveUI() { try { localStorage.setItem('trainingslog-ui', JSON.stringify({ period: S.period, theme: S.theme || 'auto', ziel: S.ziel })); } catch (e) { } }

document.addEventListener('click', e => {
  if (e.target.closest('#retry, #retry2')) { Store.retryFailed(); return; }
  const b = e.target.closest('[data-act]'); if (!b || b.closest('#sheet')) return;
  const a = b.dataset.act, v = b.dataset.v;
  if (['period', 'ex', 'end', 'rel', 'wkm'].includes(a)) _anim = true;
  switch (a) {
    case 'replay': Stage.replay(); break;
    case 'su': suWahl(+v); break;
    case 'bib': lnGeh(+v); break;
    case 'su-b': suJagd(); break;
    case 'zf': S.zf = v; render(); break;
    case 'zf-r': zfGeh(+v); break;
    case 'zf-z': zfZiel(); break;
    case 'me': Muenze.auf(b); break;
    case 'me-um': Muenze.um(); break;
    case 'me-zu': Muenze.zu(); break;
    case 'me-j': meJahr(+v); break;
    case 'me-buch': meBuch(v); break;
    case 'rueck': Rueck.open(v); break;
    case 'hist': S.histM = v; render(); break;
    case 'jump': $('#' + v)?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); break;
    case 'mon': lbSprung(v); break;
    case 'period': S.period = v; saveUI(); render(); break;
    case 'ex': S.selEx = v; render(); if (b.closest('table')) window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); break;
    case 'end': S.selEnd = v; S.zielB = null; render(); break;
    case 'ex-r': aufsRack(v, b); break;
    case 'rel': S.relBW = v === '1'; render(); break;
    case 'wkm': S.wkMetric = v; render(); break;
    case 'wkz': Spind.zu(); S.wkMetric = v; S.tables.wk = false; _anim = true; render(); { const el = $('#card-wk'); if (el) gleitZu(el); } break;
    case 'spind': Spind.tipp(v, e.detail === 0); break;
    case 'ziel': Spind.zu(); location.hash = 'einstellungen'; setTimeout(() => { const f = $(`[data-s="${v}"]`); if (!f) return; const c = f.closest('.group') || f; gleitZu(c); setTimeout(() => f.focus({ preventScroll: true }), calm() ? 0 : 620); }, 60); break;
    case 'tbl': S.tables[v] = !S.tables[v]; render(); break;
    case 'logf': S.logFilter = v; S.logLimit = 200; render(); break;
    case 'more': S.logLimit = (S.logLimit || 200) + 200; lbNeu(); break;
    case 'logt': S.logFilter = v; S.logQuery = ''; S.logLimit = 200; location.hash = 'verlauf'; break;
    case 'logx': S.logQuery = ''; S.logFilter = 'train'; S.logLimit = 200; render(); break;
    case 'edit': openEdit(b.dataset.id); break;
    case 'edit-body': editBodyDay(b.dataset.d); break;
    case 'new': openNew(v); break;
    case 'day-new': openDay(v); break;
    case 'day-x': Kaltag.zu(true); break;
    case 'new-body': openBody(); break;
    case 'go': Spind.zu(); location.hash = v; break;
    case 'demo-off': Store.saveSettings({ ...S.settings, demoOff: true }); onData(); break;
    case 'demo-on': Store.saveSettings({ ...S.settings, demoOff: false }); onData(); break;
    case 'add-type': addType(); break;
    case 'add-ex2': addEx2(); break;
    case 'ty-open': S.editType = S.editType === v ? null : v; render(); break;
    case 'ex-open': S.editEx = S.editEx === v ? null : v; render(); break;
    case 'ty-slot': setSlot(b.dataset.ty, +v); break;
    case 'ty-icon': updType(b.dataset.ty, t => { t.icon = v; }); break;
    case 'wod-add': updType(b.dataset.ty, t => { const w = t.wod = normWod(t.wod) || { cap: null, mv: [] }; if (w.mv.length < 8) w.mv.push(['Bewegung ' + (w.mv.length + 1), 10]); }); break;
    case 'wod-del': updType(b.dataset.ty, t => { const w = normWod(t.wod); if (w && w.mv.length > 1) { w.mv.splice(+b.dataset.i, 1); t.wod = w; } }); break;
    case 'rekord': rekordZeigen(+v); break;
    case 'mus': ktWahl(v); break;
    case 'ziel-d': case 'ziel-p': case 'ziel-r': case 'ziel-b': ztAct(a, v); break;
    case 'mus-ex': uebungEintragen(v); break;
    case 'gs-plan': rackPlan(+v); break;
    case 'gs-log': rackEintragen(v); break;
    case 'theme': S.theme = v; saveUI(); applyTheme(); render(); break;
    case 'backup': offerFile(`trainingslog-backup-${today()}.json`, backupJSON()); break;
    case 'csv': exportCSV(v); break;
    case 'wipe': wipe(); break;
    case 'ah-import': ahImport(); break;
    case 'ah-cancel': AH.state = 'idle'; AH.res = null; ahRefresh(); break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('.cele')) { $('.cele').click(); return; }
  if (e.key === 'Escape' && E) { if (E.picker) { E.picker = false; $('#picker')?.remove(); } else closeSheet(true); return; }
  if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-act], [role=link][data-act]')) e.target.click();
});
const view = $('#view');
view.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'bk-file') { const f = el.files[0]; el.value = ''; if (f) importBackup(f); return; }
  if (el.id === 'ah-file') { const f = el.files[0]; el.value = ''; if (f) ahStart(f); return; }
  if (el.dataset.ahmap != null) { AH.map[el.dataset.ahmap] = el.value; return; }
  if (el.dataset.ahbody) { AH.body[el.dataset.ahbody] = el.checked; return; }
  if (el.id === 'ah-from') { AH.from = el.value; return; }
  if (el.id === 'ah-dupes') { AH.dupes = el.checked; return; }
  if (el.dataset.s || el.dataset.ty || el.dataset.xe || el.dataset.wod) settingsChange(el);
});
view.addEventListener('input', e => { if (e.target.id === 'logq') { S.logQuery = e.target.value; S.logLimit = 200; lbNeu(); } });
view.addEventListener('submit', e => {
  const f = e.target; if (f.dataset.form !== 'quick') return; e.preventDefault();
  const kg = parseNum(f.kg.value); if (kg == null || kg < 25 || kg > 350) { toast('Gewicht zwischen 25 und 350 kg eintragen'); return; }
  if (S.readonly) { toast('Nur Lesezugriff'); return; }
  const ex = getReal().body.find(b => b.d === today());
  f.kg.blur(); saveBody(today(), { kg, bf: ex?.bf ?? null, wc: ex?.wc ?? null }); markReal(); toast('Gewicht gespeichert', null, true);
});
view.addEventListener('focusout', () => {
  if (!S.deferred) return;
  setTimeout(() => { if (isField(document.activeElement) && view.contains(document.activeElement)) return; S.deferred = false; render(); }, 0);
});
$('#sheet').addEventListener('click', sheetClick);
$('#sheet').addEventListener('input', sheetInput);
sheetDrag($('#sh-head'), $('.sheet'), () => { if (E) closeSheet(true); });
window.addEventListener('resize', debounce(() => { rollNav(); Dial.resize(); runSegsFix(); }, 120));
$('#fab').addEventListener('click', () => openNew(S.view.startsWith('art-') ? S.view.slice(4) : undefined));
window.addEventListener('hashchange', route);
try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { }

function start(data) {
  try { const u = JSON.parse(localStorage.getItem('trainingslog-ui') || '{}'); if (PERIODS.some(p => p[0] === u.period)) S.period = u.period; if (THEMES.some(t => t[0] === u.theme)) S.theme = u.theme; if (u.ziel && typeof u.ziel === 'object') for (const [k, z] of Object.entries(u.ziel)) if (z && typeof z === 'object') { const q = S.ziel[k] = {}; if (Number.isInteger(z.i)) q.i = z.i; if (z.z && typeof z.z === 'object') for (const [d, x] of Object.entries(z.z)) if (+d > 0 && +x > 0) (q.z = q.z || {})[d] = +x; } } catch (e) { }
  if (data && PERIODS.some(p => p[0] === data.period)) S.period = data.period;
  S.view = viewFromHash(location.hash.slice(1)) || (data && viewFromHash(data.view)) || 'heute';
  applyTheme(); renderNav(); renderStatus(); render();
  try { Promise.all(['900 40px Archivo', '800 20px Archivo'].map(f => document.fonts.load(f))).then(() => document.fonts.ready).then(() => { Stage.fonts(); Dial.resize(); rollNav(); runSegsFix(); }); } catch (e) { }
  Store.init();
  if (data && data.E) whenLoaded(() => { if (!E) { E = { ...blankE(), ...data.E, picker: false }; showSheet(); } });
  (async () => { try { S.dl = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads') : null; } catch (e) { S.dl = null; } })();
}
try { window.claude?.hot?.snapshot?.(() => ({ view: S.view, period: S.period, E: E ? JSON.parse(JSON.stringify({ ...E, picker: false })) : null })); } catch (e) { }
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});

})();
