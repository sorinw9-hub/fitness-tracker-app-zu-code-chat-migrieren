// Trainingskalender (Stecktafel) prüfen: Inhalt je Tag, Nachtragen, Tastatur, Zeiträume, Tabelle, Design, verlorener Kontext. Optionen: part=tage|wege|verlust
const assert = (c, t) => { if (!c) throw new Error(t); };
module.exports = async (p, { out, name, f }) => {
  const w = ms => p.waitForTimeout(ms), log = (...a) => console.log('   ', name, ...a), gl = !f.nogl, L = [];
  await p.evaluate(() => { __stage.hold(true); document.querySelector('#card-cal').scrollIntoView({ block: 'center' }); }); await w(700);
  const st = () => p.evaluate(() => { const c = document.querySelector('#card-cal'), s = document.querySelector('#f-cal svg'), T = __steck._t; return { holz: c.classList.contains('holz'), cv: !!c.querySelector('canvas'), an: __steck.an, tag: __tag.offen, sheet: !document.querySelector('#sheet').hidden, sw: document.documentElement.scrollWidth, iw: document.documentElement.clientWidth, svgW: s && +s.getAttribute('width'), figW: s && s.parentNode.clientWidth, p: T.C && T.C.p }; });
  const D = await p.evaluate(() => { const r = JSON.parse(localStorage['trainingslog-v1']), o = {}; for (const m of Object.values(r.months)) for (const [id, s] of Object.entries(m.s || {})) if (!s.del) (o[s.d] = o[s.d] || []).push(id); return o; });
  // Lage eines Tages aus dem Raster lesen
  const pos = d => p.evaluate(d => { const s = document.querySelector('#f-cal svg'), b = s.getBoundingClientRect(), t = [...s.querySelectorAll('text')], C = window.__steck._t.C; return { b: [b.left, b.top], C: C && { x0: C.x0, y0: C.y0, p: C.p, je: C.je, bh: C.bh } }; }, d);
  const start = await p.evaluate(() => { const T = __steck._t.C; return T ? T.zellen[0].d : null; });
  const klick = async (d, st0) => { const t0 = new Date((st0 || start) + 'T12:00'), n = Math.round((new Date(d + 'T12:00') - t0) / 864e5), q = await p.evaluate(() => { const s = document.querySelector('#f-cal svg'), b = s.getBoundingClientRect(), W = s.parentNode.clientWidth, C = __steck._t.C; return { l: b.left, t: b.top, C: C && { p: C.p, je: C.je, bh: C.bh }, W }; }); const g = q.C || klick.g, c = Math.floor(n / 7), r = n % 7, left = q.W < 420 ? 28 : 34; await p.mouse.click(q.l + left + (c % g.je + .5) * g.p, q.t + Math.floor(c / g.je) * g.bh + 26 + (r + .5) * g.p); await w(420); };
  if (f.part === 'tage') {
    let s = await st(); if (gl) { assert(start, 'kein Brett'); assert(s.holz && s.cv && s.an, 'Brett fehlt ' + JSON.stringify(s)); } klick.g = null;
    const tage = Object.keys(D).filter(d => d >= start).sort(); let ok = 0;
    for (const d of [tage[0], tage[3], tage[9], tage[tage.length - 1]]) { await klick(d); const ids = await p.$$eval('.bk-t [data-act=edit]', a => a.map(b => b.dataset.id)); assert(JSON.stringify(ids.sort()) === JSON.stringify(D[d].slice().sort()), `Tag ${d}: ${ids} statt ${D[d]}`); ok++;  if (d !== tage[tage.length - 1]) { await p.click('.bk-t [data-act=day-x]'); await w(300); } }
    const tb = await p.evaluate(() => { const t = document.querySelector('.bk-t').getBoundingClientRect(), c = document.querySelector('#card-cal').getBoundingClientRect(); return t.left >= c.left && t.right <= c.right && t.top >= c.top && t.bottom <= c.bottom + 1; }); assert(tb, 'Anhänger liegt außerhalb der Karte'); log(ok, 'Tage zeigen die richtigen Einträge'); s = await st(); assert(s.tag === tage[tage.length - 1], 'Tag offen');
    // Eintrag öffnen
    await p.click('.bk-t [data-act=edit]'); await w(900); assert((await st()).sheet, 'Eintrag öffnet nicht'); await p.keyboard.press('Escape'); await w(900); assert(!(await st()).sheet, 'Blatt schließt nicht'); if ((await st()).tag) { await p.click('.bk-t [data-act=day-x]'); await w(300); }
    // leerer Tag: nachtragen
    let leer = null; for (let i = 1; i < 30 && !leer; i++) { const d = new Date(Date.now() - i * 864e5).toLocaleDateString('sv'); if (!D[d]) leer = d; }
    await klick(leer); let t = await p.$eval('.bk-t', e => e.innerText); log('leerer Tag', leer, '→', t.replace(/\n+/g, ' | ')); assert(/nachtragen|erfassen/.test(t), 'Nachtragen fehlt');
    await p.click('.bk-t [data-act=day-new]'); await w(900); const dv = await p.evaluate(() => [...document.querySelectorAll('#sheet input[type=date]')].map(i => i.value)); log('Blatt mit Datum', dv.join()); assert(dv.includes(leer), 'falsches Datum');
    const vorher = await p.evaluate(() => Object.values(JSON.parse(localStorage['trainingslog-v1']).months).reduce((a, m) => a + Object.values(m.s || {}).filter(s => !s.del).length, 0));
    // Sonstiges mit 30 Minuten speichern
    const arten = await p.$$eval('#sh-body .tt[data-v]', a => a.map(b => [b.dataset.v, b.textContent.trim()])), a = arten.find(x => /Sonstiges/.test(x[1])) || arten[arten.length - 1]; await p.click(`#sh-body .tt[data-v="${a[0]}"]`); await w(500); log('Art', a[1]);
    await p.click('#sheet [data-act="save"]'); await w(350);
    const neu1 = await p.evaluate(() => __steck._t.C && __steck._t.C.z.map((z, i) => z.neu != null ? [i, z.neu] : null).filter(Boolean)); const y0 = await p.evaluate(() => scrollY); if (f.film) for (let i = 0; i < 8; i++) { await (await p.$('#card-cal')).screenshot({ path: `${f.film === 1 || f.film === true ? out : f.film}/${name}-an${i}.png` }); await w(40); } await w(2600);
    const nachher = await p.evaluate(d => { const m = JSON.parse(localStorage['trainingslog-v1']).months; return { n: Object.values(m).reduce((a, x) => a + Object.values(x.s || {}).filter(s => !s.del).length, 0), tag: Object.values(m).flatMap(x => Object.values(x.s || {})).filter(s => !s.del && s.d === d).length }; }, leer);
    log('Einträge', vorher, '→', nachher.n, 'am Tag', nachher.tag, 'neue Scheibe im Anflug', JSON.stringify(neu1)); await p.evaluate(() => 0); assert(nachher.n === vorher + 1 && nachher.tag === 1, 'nicht gespeichert'); s = await st(); log('Zustand danach', JSON.stringify(s)); assert(s.holz && !s.sheet && !s.tag, 'Zustand nach dem Speichern');
    const zell = await p.evaluate(d => { const C = __steck._t.C, i = C.zellen.findIndex(z => z && z.d === d); return [i, C.zellen[i].f, C.z[i].neu ?? null]; }, leer); log('Zelle', JSON.stringify(zell)); assert(zell[1].length === 1, 'Scheibe fehlt'); assert(zell[2] == null, 'Scheibe nicht gelandet'); assert(y0 > 200, 'Seite springt nach oben');
  }
  if (f.part === 'wege') {
    // Tastatur
    await p.focus('#f-cal svg'); for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowUp']) { await p.keyboard.press(k); await w(120); } const tip = await p.$eval('#tip', e => e.hidden ? '' : e.innerText); await p.keyboard.press('Enter'); await w(500); let s = await st(); log('Tastatur: Hinweis', JSON.stringify(tip.slice(0, 60)), 'offen', s.tag); assert(s.tag, 'Eingabe öffnet nicht');
    const fo = await p.evaluate(() => document.activeElement && document.activeElement.dataset.act); await p.keyboard.press('Escape'); await w(400); s = await st(); const zurueck = await p.evaluate(() => document.activeElement && document.activeElement.tagName); log('Fokus im Anhänger', fo, 'nach Escape', zurueck); assert(!s.tag && /svg/i.test(zurueck), 'Escape');
    await p.keyboard.press('ArrowDown'); await w(200); log('weiter ab', JSON.stringify((await p.$eval('#tip', e => e.innerText)).slice(0, 40))); await p.evaluate(() => document.activeElement.blur());
    // Zeiträume
    for (const z of ['4w', '6m', '1y', 'ytd', 'all', '3m']) { await p.evaluate(z => { const b = [...document.querySelectorAll('[data-act=period]')].find(b => b.dataset.v === z); b.click(); }, z); await w(1100); s = await st(); L.push(`${z}:p${s.p}${s.sw > s.iw + 1 || s.svgW > s.figW + 1 ? ' ZU BREIT ' + s.svgW + '>' + s.figW : ''}`); assert(s.sw <= s.iw + 1 && s.svgW <= s.figW + 1, `${z} zu breit`); assert(gl === s.holz, z + ' Brett ' + s.holz); } log('Zeiträume', L.join('  '));
    // Tabelle an und aus
    await p.click('#card-cal [data-act=tbl]'); await w(500); let r = await p.evaluate(() => ({ holz: document.querySelector('#card-cal').className, tab: document.querySelectorAll('#card-cal tbody tr').length, an: __steck.an })); log('Tabelle', JSON.stringify(r)); assert(!/holz/.test(r.holz) && r.tab > 5 && !r.an, 'Tabelle'); await p.click('#card-cal [data-act=tbl]'); await w(900); s = await st(); assert(s.holz === gl, 'Brett nach Tabelle');
    // Trainingsart und zurück
    await p.click('#card-cal .call button'); await w(900); assert(/^#art-/.test(await p.evaluate(() => location.hash)), 'Art'); assert(!(await p.evaluate(() => __steck.an)), 'Brett läuft weiter'); await p.evaluate(() => { location.hash = 'heute'; }); await w(900); await p.evaluate(() => document.querySelector('#card-cal').scrollIntoView({ block: 'center' })); await w(900); s = await st(); assert(s.holz === gl && s.cv === gl, 'Brett nach Rückkehr');
    // Design wechseln
    for (const t of ['dark', 'light']) { await p.evaluate(t => { document.documentElement.dataset.theme = t; __steck.licht(); }, t); await w(900); } s = await st(); assert(s.holz === gl, 'Design'); log('Tabelle, Art, Design: ok');
  }
  if (f.part === 'verlust') {
    await p.waitForFunction(() => document.querySelector('.st-cv.da'), null, { timeout: 30000 }); await p.evaluate(() => { window.__x = __steck._t.gl.getExtension('WEBGL_lose_context'); __x.loseContext(); }); await w(900); await p.evaluate(() => __x.restoreContext()); await w(1800); let s = await st(); log('kurz verloren', JSON.stringify(s)); assert(s.holz && s.cv, 'kommt nicht zurück');
    await p.evaluate(() => { __x = __steck._t.gl.getExtension('WEBGL_lose_context') || __x; __x.loseContext(); }); await w(3900); s = await st(); const n = await p.evaluate(() => document.querySelectorAll('#f-cal .pt').length); log('ganz verloren', JSON.stringify(s), 'gezeichnete Tage', n); assert(!s.holz && n > 10, 'Ersatz fehlt');
  }
};
