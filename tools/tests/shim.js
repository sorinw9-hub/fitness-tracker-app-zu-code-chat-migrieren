// nachgebaute claude.ai-Laufzeit: Datenbank mit Verzögerung, Schnappschüssen und einstellbaren Fehlern
([seed, o]) => {
  const merge = (a, b) => { const r = { ...(a || {}) }; for (const k in b) r[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(r[k], b[k]) : b[k]; return r; };
  const j = JSON.parse(seed), D = { ...j.months, settings: j.settings }, subs = [], log = []; window.__db = { D, log, fail: 0 };
  const L = o.lat || 180, later = (f, t = L) => new Promise((ok, no) => setTimeout(() => { try { ok(f()); } catch (e) { no(e); } }, t));
  const snap = (ch, cache) => ({ docs: Object.keys(D).map(id => ({ id, data: () => JSON.parse(JSON.stringify(D[id])) })), docChanges: () => ch.map(id => ({ doc: { id } })), metadata: { fromCache: !!cache } });
  const emit = id => setTimeout(() => subs.forEach(s => s(snap([id]))), 60);
  const guard = () => { if (window.__db.fail > 0) { window.__db.fail--; throw Object.assign(new Error('weg'), { code: 'unavailable' }); } };
  const doc = id => ({ set: v => later(() => { guard(); D[id] = JSON.parse(JSON.stringify(v)); log.push(['set', id]); emit(id); }), update: v => later(() => { guard(); if (!D[id]) throw Object.assign(new Error('fehlt'), { code: 'not_found' }); D[id] = merge(D[id], JSON.parse(JSON.stringify(v))); log.push(['update', id]); emit(id); }), delete: () => later(() => { guard(); delete D[id]; log.push(['delete', id]); emit(id); }) });
  const db = { collection: path => { log.push(['collection', path]); return { doc, onSnapshot: cb => { subs.push(cb); if (o.cache) setTimeout(() => cb(snap(Object.keys(D), true)), 40); setTimeout(() => cb(snap(Object.keys(D))), o.first || L); return () => { }; } }; } };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'u_test' } : n === 'downloads' ? { save: async x => { (window.__dl = window.__dl || []).push([x.filename, x.data.length, x.data.slice(0, 60)]); } } : null };
  if (o.hot) window.claude.hot = { snapshot: f => { window.__snap = f; }, ready: cb => setTimeout(() => cb(o.hot), 5) };
}
