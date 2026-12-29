// ---------- Utilities ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
const sum = (a, f = x => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

// merge like db.update(): objects merge recursively, everything else (arrays included) replaces
function deepMerge(t, p) {
  const out = isObj(t) ? { ...t } : {};
  for (const [k, v] of Object.entries(p || {})) out[k] = isObj(v) ? deepMerge(out[k], v) : v;
  return out;
}

// ----- dates (ISO strings, local time, noon to dodge DST) -----
const pad2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
const dayDiff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; // Tageszahl für Achsen, unabhängig von der Zeitzone
const fromDnum = n => new Date(Math.round(n) * 864e5).toISOString().slice(0, 10);
const weekStart = s => { const d = pd(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const monthStart = s => s.slice(0, 8) + '01';
function addMonths(s, n) {
  const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d);
}
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const fDate = s => { const d = pd(s); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.`; };
const fDateY = s => { const d = pd(s); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; };
const fDay = s => `${WD[pd(s).getDay()]}, ${fDate(s)}`;
const fDayY = s => `${WD[pd(s).getDay()]}, ${fDateY(s)}`;
const fMonth = s => { const d = pd(s); return `${MONL[d.getMonth()]} ${d.getFullYear()}`; };

// ----- numbers (de-DE) -----
const _nf = {};
const nf = d => _nf[d] || (_nf[d] = new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }));
const fmt = (v, d = 0) => (v == null || !isFinite(v)) ? '–' : nf(d).format(v);
const fmtA = (v, max = 1) => { // drop trailing zeros
  if (v == null || !isFinite(v)) return '–';
  return new Intl.NumberFormat('de-DE', { maximumFractionDigits: max }).format(v);
};
const sign = v => v > 0 ? '+' : v < 0 ? '−' : '±';
const fmtS = (v, d = 0) => (v == null || !isFinite(v)) ? '–' : sign(+v.toFixed(d)) + nf(d).format(Math.abs(v));
const parseNum = s => {
  if (s == null) return null; s = String(s).trim().replace(/\s/g, '').replace(',', '.');
  if (s === '' || s === '.') return null; const v = Number(s); return isFinite(v) ? v : null;
};
const fmtKg = v => fmtA(v, 2) + ' kg';
function fmtDur(sec, long) { // 1:02:03 / 45:10
  if (sec == null || !isFinite(sec)) return '–';
  sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}` + (long ? ' min' : '');
}
const fmtHM = min => { if (min == null || !isFinite(min)) return '–'; min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${pad2(m)}` : `${m} min`; };
const fmtH = min => fmtA(min / 60, 1) + ' h';
const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : null);

// seeded random for demo data
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// linear regression y over x -> {m, b}
function linreg(pts) {
  const n = pts.length; if (n < 2) return null;
  const mx = sum(pts, p => p[0]) / n, my = sum(pts, p => p[1]) / n;
  let num = 0, den = 0; for (const [x, y] of pts) { num += (x - mx) * (y - my); den += (x - mx) ** 2; }
  if (!den) return null; const m = num / den; return { m, b: my - m * mx };
}

function debounce(fn, ms) { let t; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.flush = (...a) => { clearTimeout(t); fn(...a); }; f.cancel = () => clearTimeout(t); return f; }

let _toastT;
function toast(msg, action, ok) {
  const el = $('#toast'); el.classList.remove('on'); el.innerHTML = (ok ? lamps() : '') + `<span>${esc(msg)}</span>` + (action ? `<button type="button" class="tbtn">${esc(action.label)}</button>` : '');
  el.hidden = false; void el.offsetWidth; el.classList.add('on');
  if (action) el.querySelector('button').onclick = () => { hideToast(); action.fn(); };
  clearTimeout(_toastT); _toastT = setTimeout(hideToast, action ? 6500 : 2600);
}
function hideToast() { const el = $('#toast'); el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 500); }

// ---------- Model: defaults, settings, storage ----------
const GROUPS = ['Brust', 'Rücken', 'Schultern', 'Beine', 'Arme', 'Rumpf', 'Ganzkörper'];
const KINDS = { session: 'Nur Dauer', distance: 'Distanz und Zeit', strength: 'Übungen und Sätze', score: 'Runden (AMRAP)' };
const RUNTYPES = [['easy', 'Locker'], ['tempo', 'Tempo'], ['int', 'Intervalle'], ['long', 'Lang'], ['race', 'Wettkampf']];
const DEFAULT_TYPES = [
  { id: 'kraft', name: 'Kraft', kind: 'strength', slot: 0, icon: 'dumbbell' },
  { id: 'lauf', name: 'Laufen', kind: 'distance', slot: 1, unit: 'km', pace: 'minkm', icon: 'run' },
  { id: 'judo', name: 'Judo', kind: 'session', slot: 2, icon: 'belt' },
  { id: 'mobility', name: 'Mobility', kind: 'session', slot: 3, icon: 'lotus' },
  { id: 'rad', name: 'Rad', kind: 'distance', slot: 4, unit: 'km', pace: 'kmh', icon: 'bike' },
  { id: 'schwimmen', name: 'Schwimmen', kind: 'distance', slot: 5, unit: 'm', pace: 'min100', icon: 'swim' },
  { id: 'sonst', name: 'Sonstiges', kind: 'session', slot: -1, icon: 'spark' },
];
// a benchmark workout: movements per round and time cap in minutes
const CINDY = { cap: 20, mv: [['Klimmzüge', 5], ['Liegestütze', 10], ['Kniebeugen', 15]] };
function normWod(w) {
  if (!isObj(w)) return null;
  const mv = (Array.isArray(w.mv) ? w.mv : []).map(m => [String((m && m[0]) || 'Wiederholungen').slice(0, 40), Math.max(1, Math.round(+(m && m[1]) || 0))]).filter(m => m[1] > 0).slice(0, 8);
  const cap = +w.cap > 0 ? Math.min(240, +w.cap) : null;
  return { cap, mv: mv.length ? mv : [['Wiederholungen', 1]] };
}
const DEFAULT_EX = [
  ['bank', 'Bankdrücken', 'Brust', 1, 0], ['schraeg', 'Schrägbankdrücken (KH)', 'Brust', 0, 0], ['dips', 'Dips', 'Brust', 0, 1],
  ['schulter', 'Schulterdrücken', 'Schultern', 1, 0], ['seitheben', 'Seitheben', 'Schultern', 0, 0],
  ['kniebeuge', 'Kniebeuge', 'Beine', 1, 0], ['rkh', 'Rumänisches Kreuzheben', 'Beine', 1, 0], ['beinpresse', 'Beinpresse', 'Beine', 0, 0],
  ['ausfall', 'Ausfallschritte', 'Beine', 0, 0], ['hipthrust', 'Hip Thrust', 'Beine', 1, 0],
  ['kreuzheben', 'Kreuzheben', 'Rücken', 1, 0], ['klimmzug', 'Klimmzüge', 'Rücken', 0, 1], ['rudern', 'Langhantelrudern', 'Rücken', 1, 0],
  ['latzug', 'Latziehen', 'Rücken', 0, 0], ['bizeps', 'Bizepscurls', 'Arme', 0, 0], ['trizeps', 'Trizepsdrücken', 'Arme', 0, 0],
  ['beinheben', 'Hängendes Beinheben', 'Rumpf', 0, 1],
].map(([id, name, group, bar, bw]) => ({ id, name, group, bar: !!bar, bw: !!bw }));

function normSettings(raw) {
  const r = isObj(raw) ? raw : {};
  const types = Array.isArray(r.types) && r.types.length ? r.types : DEFAULT_TYPES;
  const exercises = Array.isArray(r.exercises) && r.exercises.length ? r.exercises : DEFAULT_EX;
  const g = isObj(r.goals) ? r.goals : {};
  return {
    v: 1,
    types: types.filter(t => t && t.id).map(t => ({
      id: String(t.id), name: String(t.name || t.id), kind: KINDS[t.kind] ? t.kind : 'session',
      slot: Number.isInteger(t.slot) ? t.slot : -1, unit: t.unit === 'm' ? 'm' : 'km',
      pace: ['minkm', 'kmh', 'min100'].includes(t.pace) ? t.pace : 'minkm', arch: !!t.arch,
      icon: typeof t.icon === 'string' ? t.icon : null,
      wod: normWod(t.wod) || (t.kind === 'score' ? { cap: null, mv: [['Wiederholungen', 1]] } : null),
    })),
    exercises: exercises.filter(e => e && e.id).map(e => ({
      id: String(e.id), name: String(e.name || e.id), group: GROUPS.includes(e.group) ? e.group : 'Ganzkörper',
      bar: !!e.bar, bw: !!e.bw, arch: !!e.arch,
    })),
    goals: { perWeek: g.perWeek == null ? 4 : g.perWeek, kmWeek: g.kmWeek ?? null, weight: g.weight ?? null, minWeek: g.minWeek ?? null },
    demoOff: !!r.demoOff,
  };
}

const S = {
  mode: 'loading', loaded: false, stale: false, readonly: false, demo: false,
  settings: normSettings(null), months: {}, ver: 0,
  view: 'heute', period: '3m', selEx: null, selEnd: null, logFilter: 'train', logQuery: '',
  tables: {}, err: null, failed: [], ziel: {}, zielB: null,
};
const typeById = id => S.settings.types.find(t => t.id === id) || { id, name: id || '?', kind: 'session', slot: -1, unit: 'km', pace: 'minkm' };
const exById = id => S.settings.exercises.find(e => e.id === id) || { id, name: id || '?', group: 'Ganzkörper', bar: false, bw: false };
const colorOf = t => (t && t.slot >= 0 && t.slot < 8) ? `var(--c${t.slot})` : 'var(--cx)';
const monthId = d => 'm-' + d.slice(0, 7);

// ----- Storage: one adapter for the claude.ai database, one for this browser -----
const Store = {
  db: null, uid: null, coll: null, queues: {}, known: new Set(), pending: [], pendingSettings: null,
  _timer: null, _unsub: null, cloudDraft: null,

  async init() {
    let db = null, user = null;
    for (let i = 0; i < 20 && !(window.claude && typeof window.claude.use === 'function'); i++) await new Promise(r => setTimeout(r, 100));
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      }
    } catch (e) { db = null; }
    let id = null; try { id = user ? await user.id() : null; } catch (e) { id = null; }
    if (db && id) this.startCloud(db, id); else this.startLocal();
  },

  startCloud(db, id) {
    this.db = db; this.uid = id; S.mode = 'cloud';
    try { this.coll = db.collection('data/users/' + id); } catch (e) { return this.startLocal(); }
    this._timer = setTimeout(() => { if (!S.loaded || S.fromCache) { S.stale = true; renderStatus(); if (!S.loaded) { S.loaded = true; onData(); } } }, 10000);
    this._unsub = this.coll.onSnapshot(snap => this.onSnap(snap), err => {
      clearTimeout(this._timer);
      if (err && err.code === 'revoked') S.readonly = true;
      S.err = 'Verbindung zur Datenbank unterbrochen. Neu laden, um es erneut zu versuchen.';
      S.loaded = true; S.stale = true; renderStatus(); onData();
    });
  },

  onSnap(snap) {
    const months = {}; let settings = null, draft = null;
    for (const doc of snap.docs) {
      const id = doc.id, data = doc.data();
      if (!data) continue;
      if (id.startsWith('m-')) { months[id] = data; this.known.add(id); }
      else if (id === 'settings') settings = data;
      else if (id === 'draft') draft = data;
    }
    const onlyDraft = S.loaded && snap.docChanges().every(c => c.doc.id === 'draft');
    this.cloudDraft = draft;
    if (onlyDraft) return;
    let m = months;
    for (const p of this.pending) m = { ...m, [p.mid]: deepMerge(m[p.mid], p.patch) };
    S.months = m;
    S.settings = normSettings(this.pendingSettings || settings);
    if (!snap.metadata.fromCache) { clearTimeout(this._timer); S.stale = false; S.fromCache = false; S.definitive = true; }
    else S.fromCache = true;
    S.loaded = true; S.ver++; onData();
  },

  startLocal() {
    S.mode = 'local';
    let raw = null; try { raw = JSON.parse(localStorage.getItem('trainingslog-v1') || 'null'); } catch (e) { S.noLocal = true; }
    if (isObj(raw)) { S.months = isObj(raw.months) ? raw.months : {}; S.settings = normSettings(raw.settings); this.cloudDraft = raw.draft || null; }
    S.loaded = true; S.definitive = true; S.ver++; onData();
  },
  saveLocal() {
    try { localStorage.setItem('trainingslog-v1', JSON.stringify({ months: S.months, settings: S.settings, draft: this.cloudDraft })); }
    catch (e) { S.noLocal = true; toast('Speichern in diesem Browser nicht möglich'); }
  },

  // run writes for one document strictly one after another
  enqueue(docId, fn) {
    const prev = this.queues[docId] || Promise.resolve();
    const next = prev.catch(() => { }).then(fn);
    this.queues[docId] = next; return next;
  },
  async withRetry(fn) {
    try { return await fn(); }
    catch (e) {
      if (e && (e.code === 'unavailable' || !e.code)) { await new Promise(r => setTimeout(r, 400 + Math.random() * 900)); return await fn(); }
      throw e;
    }
  },
  errText(e) {
    const c = e && e.code;
    if (c === 'quota_exceeded') return 'Speicher voll: ' + (e.message || 'Limit erreicht');
    if (c === 'revoked') return 'Kein Schreibzugriff mehr';
    if (c === 'resource_exhausted') return 'Zu viele Schreibvorgänge, kurz warten';
    return 'Nicht gespeichert, Verbindung prüfen';
  },

  // patch = {s:{id:entry}, w:{date:body}} merged into month doc
  writeMonth(mid, patch) {
    S.months = { ...S.months, [mid]: deepMerge(S.months[mid] || { v: 1, s: {}, w: {} }, patch) };
    S.ver++;
    if (S.mode !== 'cloud') { this.saveLocal(); return Promise.resolve(); }
    const item = { mid, patch }; this.pending.push(item);
    return this.enqueue(mid, () => this.withRetry(async () => {
      const ref = this.coll.doc(mid);
      if (this.known.has(mid)) await ref.update(patch);
      else { await ref.set(deepMerge({ v: 1, s: {}, w: {} }, S.months[mid])); this.known.add(mid); }
    })).then(() => { this.pending = this.pending.filter(p => p !== item); return true; },
      e => { this.pending = this.pending.filter(p => p !== item); S.failed.push(item); toast(this.errText(e)); renderStatus(); return false; });
  },
  retryFailed() {
    const f = S.failed; S.failed = []; renderStatus();
    return Promise.allSettled(f.map(it => this.writeMonth(it.mid, it.patch)));
  },

  saveSettings(next) {
    S.settings = normSettings(next); S.ver++;
    if (S.mode !== 'cloud') { this.saveLocal(); return Promise.resolve(); }
    this.pendingSettings = clone(S.settings);
    return this.enqueue('settings', () => this.withRetry(() => this.coll.doc('settings').set(clone(S.settings))))
      .then(() => { this.pendingSettings = null; }, e => { this.pendingSettings = null; toast(this.errText(e)); });
  },

  saveDraft(d) {
    this.cloudDraft = d;
    if (S.mode !== 'cloud') return this.saveLocal();
    this.enqueue('draft', () => this.coll.doc('draft').set(d).catch(() => { }));
  },
  clearDraft() {
    const had = this.cloudDraft; this.cloudDraft = null;
    if (S.mode !== 'cloud') return this.saveLocal();
    if (had) this.enqueue('draft', () => this.coll.doc('draft').delete().catch(() => { }));
  },

  async wipeAll() {
    const ids = Object.keys(S.months);
    if (S.mode !== 'cloud') { S.months = {}; S.ver++; this.saveLocal(); return; }
    for (const id of ids) await this.enqueue(id, () => this.withRetry(() => this.coll.doc(id).delete()));
    ids.forEach(id => this.known.delete(id)); S.months = {}; S.ver++;
  },
};

// ----- training types -----
const SLOT_NAMES = [[0, 'Rot'], [1, 'Blau'], [2, 'Gelb'], [3, 'Violett'], [4, 'Grün'], [5, 'Türkis'], [6, 'Orange'], [7, 'Magenta'], [-1, 'Grau']];
function freeSlot(types, skip) { const used = new Set(types.filter(t => !t.arch && t !== skip).map(t => t.slot)); for (let i = 0; i < 8; i++) if (!used.has(i)) return i; return -1; }
function createType(name, kind, extra = {}) {
  name = String(name).trim(); const key = name.toLowerCase();
  const old = S.settings.types.find(t => t.name.trim().toLowerCase() === key);
  if (old) {
    if (old.arch) {
      const clash = S.settings.types.some(t => !t.arch && t !== old && t.slot === old.slot && old.slot >= 0);
      Store.saveSettings({ ...S.settings, types: S.settings.types.map(t => t === old ? { ...t, arch: false, slot: clash ? freeSlot(S.settings.types, old) : t.slot } : t) }); onData();
    }
    return { ...old, existed: true };
  }
  const k = KINDS[kind] ? kind : 'session';
  const t = { id: 't' + uid().slice(-7), name, kind: k, slot: freeSlot(S.settings.types), unit: 'km', pace: 'minkm', arch: false, icon: guessIcon(name, k), wod: k === 'score' ? (/^cindy$/i.test(name) ? clone(CINDY) : normWod({ cap: extra.cap, mv: [['Wiederholungen', extra.reps || 1]] })) : null };
  Store.saveSettings({ ...S.settings, types: [...S.settings.types, t] }); onData();
  return t;
}

// ----- entry writes -----
function cleanSession(e) {
  const t = typeById(e.t), out = { d: e.d, t: e.t, min: e.min ?? null, rpe: e.rpe ?? null, n: e.n || null, src: e.src || null, u: Date.now(), del: false };
  if (t.kind === 'strength') out.ex = (e.ex || []).map(x => ({ e: x.e, s: (x.s || []).map(s => [s[0], s[1]]) }));
  else out.ex = null;
  if (t.kind === 'distance') Object.assign(out, { km: e.km ?? null, sec: e.sec ?? null, hr: e.hr ?? null, hm: e.hm ?? null, rt: e.rt || null });
  else Object.assign(out, { km: null, sec: null, hr: null, hm: null, rt: null });
  if (t.kind === 'score') Object.assign(out, { rd: e.rd ?? null, rp: e.rp ?? null });
  else Object.assign(out, { rd: null, rp: null });
  return out;
}
async function saveSession(id, entry, prevDate) {
  const clean = cleanSession(entry), mid = monthId(clean.d);
  const jobs = [];
  if (prevDate && monthId(prevDate) !== mid) jobs.push(Store.writeMonth(monthId(prevDate), { s: { [id]: { del: true, u: Date.now() } } }));
  jobs.push(Store.writeMonth(mid, { s: { [id]: clean } }));
  onData();
  return Promise.all(jobs);
}
function deleteSession(id, d) {
  const mid = monthId(d); const p = Store.writeMonth(mid, { s: { [id]: { del: true, u: Date.now() } } }); onData();
  toast('Eintrag gelöscht', { label: 'Rückgängig', fn: () => { Store.writeMonth(mid, { s: { [id]: { del: false, u: Date.now() } } }); onData(); } });
  return p;
}
function saveBody(d, vals, prevDate) {
  const jobs = [];
  if (prevDate && prevDate !== d) jobs.push(Store.writeMonth(monthId(prevDate), { w: { [prevDate]: { del: true, u: Date.now() } } }));
  jobs.push(Store.writeMonth(monthId(d), { w: { [d]: { kg: vals.kg ?? null, bf: vals.bf ?? null, wc: vals.wc ?? null, del: false, u: Date.now() } } }));
  onData(); return Promise.all(jobs);
}
function deleteBody(d) {
  const mid = monthId(d); const p = Store.writeMonth(mid, { w: { [d]: { del: true, u: Date.now() } } }); onData();
  toast('Körperwerte gelöscht', { label: 'Rückgängig', fn: () => { Store.writeMonth(mid, { w: { [d]: { del: false, u: Date.now() } } }); onData(); } });
  return p;
}

// ---------- Derived analytics ----------
const E1_MAX_REPS = 12;
const e1rm = (load, r) => (load > 0 && r >= 1 && r <= E1_MAX_REPS) ? (r === 1 ? load : load * (1 + r / 30)) : null; // Epley
const ISO_D = /^\d{4}-\d{2}-\d{2}$/;
const durMin = s => s.min != null ? s.min : (s.sec ? s.sec / 60 : null);

function hasReal(months) {
  for (const m of Object.values(months || {})) {
    for (const e of Object.values(m.s || {})) if (e && !e.del && e.d) return true;
    for (const b of Object.values(m.w || {})) if (b && !b.del && (b.kg || b.bf || b.wc)) return true;
  }
  return false;
}

function derive(months) {
  const sessions = [], body = [];
  for (const m of Object.values(months || {})) {
    for (const [id, e] of Object.entries(m.s || {})) if (e && !e.del && ISO_D.test(e.d || '') && e.t) sessions.push({ ...e, id });
    for (const [d, b] of Object.entries(m.w || {})) if (b && !b.del && ISO_D.test(d) && (b.kg || b.bf || b.wc)) body.push({ ...b, d });
  }
  sessions.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.u || 0) - (b.u || 0));
  body.sort((a, b) => a.d < b.d ? -1 : 1);
  const weights = body.filter(b => b.kg > 0);
  const first = [sessions[0]?.d, body[0]?.d].filter(Boolean).sort()[0] || null;

  // trend weight: trailing 7-day mean of weigh-ins
  for (let i = 0, j = 0; i < weights.length; i++) {
    const lo = addDays(weights[i].d, -6); while (weights[j].d < lo) j++;
    const win = weights.slice(j, i + 1); weights[i].tr = sum(win, w => w.kg) / win.length;
  }
  const wDn = weights.map(w => dnum(w.d));
  function bwAt(d) {
    if (!weights.length) return null;
    const x = dnum(d); let best = null, bd = 1e9;
    for (let i = 0; i < weights.length; i++) { const dd = Math.abs(wDn[i] - x); if (dd < bd) { bd = dd; best = weights[i]; } }
    return best.tr || best.kg;
  }

  // strength: per exercise per session records
  const exRecs = {};
  for (const s of sessions) {
    if (!Array.isArray(s.ex)) continue;
    let vol = 0, sets = 0;
    for (const x of s.ex) {
      const ex = exById(x.e), bw = ex.bw ? bwAt(s.d) : 0;
      const rec = { d: s.d, sid: s.id, e1: null, top: null, vol: 0, sets: 0, reps: 0, maxR: 0, bwNeed: ex.bw && bw == null };
      for (const st of x.s || []) {
        const kg = +st[0] || 0, r = +st[1] || 0; if (r <= 0) continue;
        const load = kg + (bw || 0);
        rec.sets++; rec.reps += r; rec.vol += load * r; rec.maxR = Math.max(rec.maxR, r);
        const e = rec.bwNeed ? null : e1rm(load, r); if (e != null && (rec.e1 == null || e > rec.e1)) rec.e1 = e;
        if (!rec.top || load > rec.top.kg || (load === rec.top.kg && r > rec.top.r)) rec.top = { kg: load, ext: kg, r };
      }
      if (!rec.sets) continue;
      vol += rec.vol; sets += rec.sets;
      (exRecs[x.e] = exRecs[x.e] || []).push(rec);
    }
    s._vol = vol; s._sets = sets;
  }
  const exMetric = {}; // 'e1' or 'reps'
  for (const [id, recs] of Object.entries(exRecs)) exMetric[id] = recs.some(r => r.e1 != null) ? 'e1' : 'reps';

  // personal records over time
  const prs = [];
  for (const [id, recs] of Object.entries(exRecs)) {
    let best = null, bestR = null;
    for (const r of recs) {
      if (exMetric[id] === 'e1') {
        if (r.e1 != null) { if (best != null && r.e1 > best + 0.05) prs.push({ d: r.d, t: 'kraft', ex: id, kind: 'e1', val: r.e1, prev: best, sid: r.sid }); if (best == null || r.e1 > best) best = r.e1; }
      } else if (r.maxR) { if (bestR != null && r.maxR > bestR) prs.push({ d: r.d, t: 'kraft', ex: id, kind: 'reps', val: r.maxR, prev: bestR, sid: r.sid }); if (bestR == null || r.maxR > bestR) bestR = r.maxR; }
    }
  }
  const endBest = {};
  for (const s of sessions) {
    const t = typeById(s.t); if (t.kind !== 'distance' || !(s.km > 0)) continue;
    const b = endBest[s.t] = endBest[s.t] || { long: null, f5: null, f10: null };
    if (b.long != null && s.km >= b.long + Math.max(0.1, b.long * 0.01)) prs.push({ d: s.d, t: s.t, kind: 'long', val: s.km, prev: b.long, sid: s.id });
    if (b.long == null || s.km > b.long) b.long = s.km;
    if (t.pace === 'minkm' && s.sec > 0) {
      const p = s.sec / s.km;
      for (const [k, lim] of [['f5', 5], ['f10', 10]]) if (s.km >= lim) {
        if (b[k] != null && p < b[k] - 0.5) prs.push({ d: s.d, t: s.t, kind: k, val: p, prev: b[k], sid: s.id });
        if (b[k] == null || p < b[k]) b[k] = p;
      }
    }
  }
  const scoreBest = {};
  for (const s of sessions) {
    const t = typeById(s.t); if (t.kind !== 'score') continue;
    const v = scoreVal(t, s); if (v == null) continue;
    const b = scoreBest[s.t];
    if (b != null && v > b + 1e-9) prs.push({ d: s.d, t: s.t, kind: 'score', val: v, prev: b, sid: s.id, txt: scoreFmt(s) });
    if (b == null || v > b) scoreBest[s.t] = v;
  }
  prs.sort((a, b) => a.d < b.d ? 1 : -1);
  return { sessions, body, weights, first, bwAt, exRecs, exMetric, prs };
}

let _D = null, _Dkey = '';
function getData() {
  const key = S.ver + ':' + S.demo + ':' + S.settings.types.length + ':' + S.settings.exercises.length;
  if (_D && _Dkey === key) return _D;
  _D = derive(S.demo ? demoMonths() : S.months); _Dkey = key; return _D;
}

// ----- periods -----
const PERIODS = [['4w', '4 W'], ['3m', '3 M'], ['6m', '6 M'], ['1y', '12 M'], ['ytd', 'Jahr'], ['all', 'Alles']];
function periodRange(p, D) {
  const end = today(); let start, label, kopf = '', prevLabel;
  if (p === '4w') { start = addDays(end, -27); label = 'in 4 Wochen'; kopf = 'Letzte 4 Wochen'; prevLabel = 'in den 4 Wochen davor'; }
  else if (p === '3m') { start = addDays(addMonths(end, -3), 1); label = 'in 3 Monaten'; kopf = 'Letzte 3 Monate'; prevLabel = 'in den 3 Monaten davor'; }
  else if (p === '6m') { start = addDays(addMonths(end, -6), 1); label = 'in 6 Monaten'; kopf = 'Letzte 6 Monate'; prevLabel = 'in den 6 Monaten davor'; }
  else if (p === '1y') { start = addDays(addMonths(end, -12), 1); label = 'in 12 Monaten'; kopf = 'Letzte 12 Monate'; prevLabel = 'in den 12 Monaten davor'; }
  else if (p === 'ytd') { start = end.slice(0, 4) + '-01-01'; label = 'seit Jahresbeginn'; prevLabel = 'im Vorjahreszeitraum'; }
  else { start = D.first && D.first < end ? D.first : addDays(end, -27); label = 'insgesamt'; prevLabel = ''; }
  const days = dayDiff(start, end) + 1;
  let prev = null;
  if (p === 'ytd') prev = { start: (+end.slice(0, 4) - 1) + '-01-01', end: addMonths(end, -12) };
  else if (p !== 'all') prev = { start: addDays(start, -days), end: addDays(start, -1) };
  // only compare when tracking already covered (almost) the whole previous period
  if (prev && !(D.first && D.first <= addDays(prev.start, Math.floor(dayDiff(prev.start, prev.end) * 0.1)))) prev = null;
  // averages per week only over the time you were actually tracking
  const eff = D.first && D.first > start ? D.first : start, effDays = Math.max(7, dayDiff(eff, end) + 1);
  if (eff > start && p !== 'all') { label = eff === end ? 'seit heute' : 'seit dem ' + fDate(eff); kopf = ''; }
  // charts start where tracking began, the calendar keeps up to four weeks of context before it
  const effStart = eff > start ? weekStart(eff) < start ? start : weekStart(eff) : start;
  const calStart = eff > start ? (addDays(weekStart(eff), -28) > start ? addDays(weekStart(eff), -28) : start) : start;
  return { start, end, days, weeks: Math.min(days, effDays) / 7, prev, label, kopf: kopf || label[0].toUpperCase() + label.slice(1), prevLabel, p, first: D.first, effStart, calStart };
}
const inR = (list, r) => list.filter(x => x.d >= r.start && x.d <= r.end);

// buckets for time charts: weeks, or months for long spans
function buckets(r) {
  const out = [], st = r.effStart || r.start;
  if (dayDiff(st, r.end) > 400) {
    let m = monthStart(st);
    while (m <= r.end) { const nx = addMonths(m, 1); out.push({ a: m, b: addDays(nx, -1), label: MON[pd(m).getMonth()] + (m.slice(5, 7) === '01' ? ' ' + m.slice(0, 4) : '') }); m = nx; }
  } else {
    let w = weekStart(st);
    while (w <= r.end) { out.push({ a: w, b: addDays(w, 6), label: fDate(w) }); w = addDays(w, 7); }
  }
  return out;
}

function sessStats(list) {
  const mins = list.map(durMin).filter(v => v != null);
  return { n: list.length, min: mins.length ? sum(mins) : null, hasMin: mins.length > 0 };
}

function streaks(sessions, goal) {
  if (!goal || !sessions.length) return null;
  const byW = new Map(); for (const s of sessions) { const w = weekStart(s.d); byW.set(w, (byW.get(w) || 0) + 1); }
  const curW = weekStart(today());
  let cur = 0, w = curW;
  const curMet = (byW.get(w) || 0) >= goal; if (curMet) cur++;
  w = addDays(w, -7); while ((byW.get(w) || 0) >= goal) { cur++; w = addDays(w, -7); }
  let best = 0, run = 0; w = weekStart(sessions[0].d);
  while (w <= curW) { if ((byW.get(w) || 0) >= goal) { run++; best = Math.max(best, run); } else if (w !== curW) run = 0; w = addDays(w, 7); }
  return { cur, best, thisWeek: byW.get(curW) || 0, curMet };
}

function weightStats(D, r) {
  const W = D.weights; if (!W.length) return null;
  const inP = inR(W, r); if (!inP.length) return { last: W[W.length - 1], none: true };
  const last = inP[inP.length - 1];
  const before = W.filter(w => w.d < r.start && w.d >= addDays(r.start, -21)).pop();
  const startRef = before || inP[0];
  const pts = inP.map(w => [dnum(w.d), w.kg]);
  let rate = null;
  if (inP.length >= 4 && dayDiff(inP[0].d, last.d) >= 10) { const lr = linreg(pts); if (lr) rate = lr.m * 7; }
  const g = S.settings.goals.weight;
  let eta = null;
  if (g && rate && Math.abs(rate) >= 0.05 && Math.sign(g - last.tr) === Math.sign(rate)) {
    const wk = (g - last.tr) / rate; if (wk > 0 && wk < 260) eta = addDays(last.d, Math.round(wk * 7));
  }
  const kgs = inP.map(w => w.kg);
  return { last, startRef, delta: startRef !== last ? last.tr - startRef.tr : null, rate, eta, min: Math.min(...kgs), max: Math.max(...kgs), n: inP.length };
}

function paceVal(t, s) { // number for charts + formatted label
  if (!(s.km > 0) || !(s.sec > 0)) return null;
  if (t.pace === 'kmh') return s.km / (s.sec / 3600);
  if (t.pace === 'min100') return s.sec / (s.km * 10);
  return s.sec / s.km;
}
const paceFmt = (t, v) => v == null ? '–' : t.pace === 'kmh' ? fmt(v, 1) + ' km/h' : fmtDur(v) + (t.pace === 'min100' ? ' /100 m' : ' /km');
const paceUnit = t => t.pace === 'kmh' ? 'km/h' : t.pace === 'min100' ? 'min/100 m' : 'min/km';
const distFmt = (t, km, unit = true) => km == null ? '–' : t.unit === 'm' ? fmtA(km * 1000, 0) + (unit ? ' m' : '') : fmtA(km, km < 10 ? 2 : 1) + (unit ? ' km' : '');

// AMRAP score: rounds plus extra reps, as decimal rounds for charts
const wodReps = t => (t && t.wod ? sum(t.wod.mv, m => m[1]) : 1) || 1;
const hasScore = s => s.rd != null || s.rp != null;
const scoreVal = (t, s) => hasScore(s) ? (+s.rd || 0) + (+s.rp || 0) / wodReps(t) : null;
const scoreFmt = s => hasScore(s) ? `${+s.rd || 0}${s.rp ? ' + ' + s.rp : ''}` : '–';
const scoreReps = (t, s) => hasScore(s) ? (+s.rd || 0) * wodReps(t) + (+s.rp || 0) : null;
function sessionTitle(s) {
  const t = typeById(s.t), d = durMin(s), dur = d ? fmtHM(d) : null, rpe = s.rpe ? 'RPE ' + s.rpe : null;
  if (t.kind === 'score') return [hasScore(s) ? scoreFmt(s) + ' Runden' : null, dur, rpe].filter(Boolean).join(' · ');
  if (t.kind === 'strength' && Array.isArray(s.ex) && s.ex.length) {
    const names = s.ex.map(x => exById(x.e).name);
    return names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : '');
  }
  if (t.kind === 'distance') {
    const rt = RUNTYPES.find(x => x[0] === s.rt);
    const main = s.km > 0 ? [distFmt(t, s.km), s.sec ? fmtDur(s.sec) : null] : [dur];
    return [...main, rt ? rt[1] : null].filter(Boolean).join(' · ');
  }
  return [dur, rpe].filter(Boolean).join(' · ');
}
// title plus your note, for lists and tooltips
const sessionLine = s => [sessionTitle(s), s.n].filter(Boolean).join(' · ') || 'ohne Details';
const sessionMeta = s => sessionMetaBits(s).join(' · ');
function sessionMetaBits(s) {
  const t = typeById(s.t), bits = [];
  if (t.kind === 'strength') { if (s._sets) { bits.push(s._sets + (s._sets === 1 ? ' Satz' : ' Sätze')); if (s._vol) bits.push(fmtA(s._vol / 1000, 1) + ' t'); if (durMin(s)) bits.push(fmtHM(durMin(s))); } }
  else if (t.kind === 'distance') { const p = paceVal(t, s); if (p != null) bits.push(paceFmt(t, p)); if (s.hr) bits.push(s.hr + ' bpm'); if (s.hm) bits.push(fmtA(s.hm, 0) + ' Hm'); }
  else if (t.kind === 'score' && hasScore(s)) { bits.push(fmtA(scoreReps(t, s), 0) + ' Wdh.'); }
  if (s.rpe && t.kind !== 'session' && !(t.kind === 'strength' && !s._sets)) bits.push('RPE ' + s.rpe);
  return bits;
}

