// Spindreihe: Werte nachrechnen, Türen öffnen und schließen (Finger, Taste, Escape, daneben), Wege, neues Zeichnen bei offener Tür
// js=…/j-spinde.js+teil=werte|tueren|wege   (nogl reicht)
module.exports = async (p, { name, f }) => {
  const ok = (n, b, x) => console.log(b ? '  ok ' : '  FEHLER', n, x === undefined ? '' : JSON.stringify(x)), w = ms => p.waitForTimeout(ms), T = f.teil || 'werte';
  await p.evaluate(() => window.__stage && __stage.hold && __stage.hold(true)); await p.waitForSelector('#spinde .sp');
  const hin = () => p.evaluate(() => { const r = document.querySelector('#spinde').getBoundingClientRect(); scrollTo({ top: Math.max(0, scrollY + r.top - 30), behavior: 'instant' }); }), k = await p.evaluate(() => [...document.querySelectorAll('.sp')].map(s => s.dataset.k));
  await hin(); await w(2600);
  const st = () => p.evaluate(() => ({ auf: [...document.querySelectorAll('.sp.auf')].map(s => s.dataset.k), ex: [...document.querySelectorAll('.sp-f[aria-expanded=true]')].map(s => s.dataset.v), frei: [...document.querySelectorAll('.sp-i')].filter(i => !i.inert).map(i => i.id), fok: document.activeElement.className + '|' + (document.activeElement.dataset.v || '') }));
  const mitte = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x: r.x + r.width / 2, y: r.y + r.height / 2, trifft: !!t && (t === e || e.contains(t)), was: t && t.className }; }, sel);
  const tipp = async (sel, dx) => { const m = await mitte(sel); await p.mouse.click(m.x + (dx || 0), m.y); };
  if (T === 'werte') {
    const r = await p.evaluate(() => {
      const D = JSON.parse(localStorage.getItem('trainingslog-v1')), t = new Date(); t.setHours(12, 0, 0, 0); const mo = new Date(t); mo.setDate(mo.getDate() - (mo.getDay() + 6) % 7);
      const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, wo = Array.from({ length: 10 }, (_, i) => { const a = new Date(mo); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 6); return [iso(a), iso(b)]; });
      const alle = []; const geh = o => { if (Array.isArray(o)) o.forEach(geh); else if (o && typeof o === 'object') { if (o.d && o.t && /^\d{4}-\d\d-\d\d$/.test(o.d)) alle.push(o); else Object.values(o).forEach(geh); } }; geh(D);
      const n = wo.map(([a, b]) => alle.filter(s => s.d >= a && s.d <= b).length), km = wo.map(([a, b]) => alle.filter(s => s.d >= a && s.d <= b && s.km && !/swim|schwimm/i.test(s.t)).reduce((x, s) => x + s.km, 0));
      const inn = k => [...document.querySelectorAll(`#sp-${k} li`)].map(l => l.querySelector('b').textContent);
      return { n, km, innN: inn('n'), innKm: inn('km'), innS: inn('s'), innH: inn('h'), innT: inn('t'), innG: inn('kg'), licht: [...document.querySelectorAll('.sp')].map(s => [s.dataset.k, [...s.querySelectorAll('.sp-s i')].map(i => +(+i.style.getPropertyValue('--h')).toFixed(2)).join(' ')]) };
    });
    const z = r.innN.map(x => x === '–' ? 0 : +x); ok('Trainings je Woche stimmen mit den Rohdaten', z.length && z.every((x, i) => x === r.n[i]), [z, r.n]);
    if (r.innKm.length) { const y = r.innKm.map(x => x === '–' ? 0 : parseFloat(x.replace(',', '.'))); ok('Laufkilometer je Woche', y.every((x, i) => Math.abs(x - r.km[i]) < .051), [y, r.km]); }
    ok('Serie zeigt dieselben Zahlen', r.innS.every((x, i) => +x.split(/\D+/)[0] === r.n[i]), r.innS);
    console.log('  Zeit', r.innH.join(' | ')); console.log('  Kraft', r.innT.join(' | ')); console.log('  Gewicht', r.innG.join(' | ')); r.licht.forEach(l => console.log('  Licht', l.join(': ')));
  }
  if (T === 'tueren') {
    for (const x of k) { await tipp(`.sp[data-k="${x}"] .sp-s`); await w(1700); const s = await st(), g = await mitte(`#sp-${x} .sp-g`); ok('auf ' + x, s.auf.join() === x && s.ex.join() === x && s.frei.join() === 'sp-' + x && g && g.trifft, g && g.trifft ? undefined : [s, g]); }
    const l = k[k.length - 1]; const rr = await p.evaluate(x => { const r = document.querySelector(`.sp[data-k="${x}"] .sp-r`).getBoundingClientRect(), y = r.y + r.height * .4; for (let px = r.x + 2; px < r.right; px += 3) { const t = document.elementFromPoint(px, y); if (t && t.classList.contains('sp-r')) return { x: px + 3, y }; } return null; }, l);
    if (rr) { await p.mouse.click(rr.x, rr.y); await w(900); ok('Rückseite der offenen Tür schließt', (await st()).auf.length === 0, (await st()).auf); } else ok('Rückseite sichtbar', false);
    await p.focus(`.sp[data-k="${k[1]}"] .sp-f`); await p.keyboard.press('Enter'); await w(900); let s = await st(); ok('Enter öffnet, Fokus auf dem Knopf innen', s.auf.join() === k[1] && s.fok.startsWith('sp-g'), s.fok);
    await p.keyboard.press('Escape'); await w(900); s = await st(); ok('Escape schließt, Fokus zurück', !s.auf.length && s.fok === 'sp-f|' + k[1], s.fok);
    await tipp(`.sp[data-k="${k[0]}"] .sp-s`); await w(1500); await p.evaluate(() => document.querySelector('#spinde [data-act=period][data-v="6m"]').click()); await w(900); s = await st(); ok('Zeitraum gewechselt: Klick daneben schließt', !s.auf.length, s.auf);
    await tipp(`.sp[data-k="${k[0]}"] .sp-s`); await w(300); await tipp(`.sp[data-k="${k[1]}"] .sp-s`); await w(300); await tipp(`.sp[data-k="${k[2]}"] .sp-s`); await w(1600); s = await st(); ok('schnell nacheinander: nur die letzte offen', s.auf.join() === k[2], s.auf);
    await p.evaluate(() => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; }); await w(500); ok('Hell/Dunkel bei offener Tür', (await st()).auf.join() === k[2]);
    await p.mouse.click(4, 300); await w(600); ok('Tippen daneben schließt', !(await st()).auf.length);
  }
  if (T === 'wege') {
    const soll = { n: 'verlauf', km: 'ausdauer', t: 'kraft', kg: 'koerper' };
    for (const [x, h] of Object.entries(soll)) { if (!k.includes(x)) continue; await p.evaluate(() => { location.hash = 'heute'; }); await p.waitForSelector('#spinde .sp'); await w(500); await hin(); await w(500); await tipp(`.sp[data-k="${x}"] .sp-s`); await w(1500); await tipp(`#sp-${x} .sp-g`); await w(900); const q = await p.evaluate(() => location.hash); ok(`${x} führt zu ${h}`, q === '#' + h, q); }
    await p.evaluate(() => { location.hash = 'heute'; }); await p.waitForSelector('#spinde .sp'); await w(500); { const a = (await st()).auf; ok("Tür nach Rückkehr zu", !a.length, a); } await hin(); await w(500);
    await tipp('.sp[data-k="h"] .sp-s'); await w(1500); await tipp('#sp-h .sp-g'); await w(2200); let q = await p.evaluate(() => { const c = document.querySelector('#card-wk'), r = c.getBoundingClientRect(); return { oben: Math.round(r.top), knopf: [...c.querySelectorAll('[aria-pressed=true]')].map(b => b.textContent), hoch: innerHeight }; }); ok('Trainingszeit springt ins Wochendiagramm, Stunden gewählt', q.oben > -20 && q.oben < q.hoch * .6 && q.knopf.some(t => /Stunden|Zeit/.test(t)), q);
    await hin(); await w(600); await p.evaluate(() => { const a = document.querySelector('.sp.auf'); }); if (!(await st()).auf.length) { await tipp('.sp[data-k="s"] .sp-s'); await w(1500); } else { await tipp('.sp[data-k="s"] .sp-s'); await w(1500); } await tipp('#sp-s .sp-g'); await w(2600); q = await p.evaluate(() => ({ h: location.hash, f: document.activeElement.dataset.s, y: Math.round(document.activeElement.getBoundingClientRect().top), hoch: innerHeight })); ok('Ziel ändern führt ins Zielfeld', q.h === '#einstellungen' && q.f === 'perWeek' && q.y > 0 && q.y < q.hoch, q);
  }
};
