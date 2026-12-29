// Medaille in der Hand (Ausdauer): teil=film (Flug und Drehung in Einzelbildern, bilder=n), teil=bedien (Knöpfe, Tasten, Ziehen, Zurücklegen, Trainingsbuch), teil=ruhe (Standbild), m=YYYY-MM, v=<Artname>
const path = require('path');
module.exports = async (p, { out, name, f, h }) => {
  const T = f.teil || 'film', log = (...a) => console.log(name, ...a), w = ms => p.waitForTimeout(ms);
  if (f.v) { await p.evaluate(v => { const b = [...document.querySelectorAll('[data-act=end]')].find(x => x.textContent.includes(v)); if (b) b.click(); }, f.v); await w(600); }
  await p.evaluate(h => { const r = document.querySelector('#card-mon').getBoundingClientRect(); window.scrollBy(0, r.top - Math.max(8, (h - r.height) / 2)); }, h); await w(+(f.warte || 5200));
  await p.evaluate(() => window.__stage && window.__stage.hold(true));
  const M = f.m || await p.evaluate(() => [...document.querySelectorAll('.me-b')].pop().dataset.v), Z = () => p.evaluate(() => { const t = window.__medaille._t, C = t.C; return C ? { ph: C.ph, ry: +(C.ry / Math.PI).toFixed(3), v: +C.v.toFixed(2), t: +C.t.toFixed(2), gl: C.gl, fest: !!C.fest, x: C.c1.x, y: C.c1.y, s: C.c1.s } : { offen: 0, dead: t.dead, bilder: t.bilder }; });
  const bild = async n => { const b = await (await p.$('#card-mon')).boundingBox(), v = p.viewportSize(), y = Math.max(0, b.y); await p.screenshot({ path: path.join(out, `${name}-${n}.png`), clip: { x: Math.max(0, b.x), y, width: Math.min(v.width, b.width), height: Math.min(v.height - y, b.height) } }); };
  const bis = async (fn, max = 25000) => { const t = Date.now(); while (Date.now() - t < max) { const z = await Z(); if (fn(z)) return z; await w(60); } return Z(); };
  await p.evaluate(dt => { window.__medt = dt; }, +(f.dt || .05));
  await p.evaluate(m => document.querySelector(`.me-b[data-v="${m}"]`).click(), M);
  if (T === 'film') {
    const n = +(f.bilder || 8); await p.evaluate(() => { window.__medt = 1e-5; }); let z = await bis(z => z.gl || z.fest); log('bereit', JSON.stringify(z));
    for (let i = 0; i < n; i++) { const ziel = 1.25 * (i + .35) / (n - 1.2); await p.evaluate(t => { const C = window.__medaille._t.C; if (C && C.ph === 'auf') C.t = t; }, ziel); await w(500); await bild(i); }
    return log(JSON.stringify(await Z()));
  }
  let z = await bis(z => z.fest || z.ph === 'frei'); log('offen', JSON.stringify(z)); await w(700); await bild('hinten');
  if (T === 'ruhe') { await p.evaluate(() => document.querySelector('[data-act=me-um]').click()); await bis(z => z.fest || Math.abs(z.ry - 4) < .02 && Math.abs(z.v) < .1); await w(500); await bild('vorn'); return; }
  if (T === 'bedien') {
    log('Fokus', await p.evaluate(() => document.activeElement.dataset.act + ' / ' + document.querySelector('.me-gr').getAttribute('aria-label') + ' / ' + [...document.querySelectorAll('.me-gr li')].map(x => x.textContent).join(' · ')));
    await p.keyboard.press('ArrowRight'); z = await bis(z => Math.abs(z.ry - 4) < .03); log('Pfeil dreht auf vorn', z.ry);
    const b = await (await p.$('#card-mon')).boundingBox(), cx = b.x + z.x, cy = b.y + z.y; await p.mouse.move(cx - 60, cy); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(cx - 60 + i * 16, cy + i); await w(16); } const k = await Z(); await p.mouse.up(); log('gezogen', k.ry, 'Schwung', (await Z()).v); z = await bis(z => Math.abs(z.v) < .05 && Math.abs(z.ry - Math.round(z.ry)) < .01); log('ausgependelt', z.ry);
    await p.mouse.click(cx + 20, cy); z = await bis(q => Math.abs(q.ry - z.ry) > .97 && Math.abs(q.v) < .1); log('Tipp dreht um auf', z.ry);
    await p.mouse.click(b.x + 60, cy); await w(200); log('daneben', JSON.stringify(await Z())); z = await bis(z => z.offen === 0); log('zurückgelegt', JSON.stringify(z), await p.evaluate(m => { const b = document.querySelector(`.me-b[data-v="${m}"]`); return b.className + ' Fokus ' + (document.activeElement === b); }, M));
    await p.evaluate(m => document.querySelector(`.me-b[data-v="${m}"]`).click(), M); await bis(z => z.ph === 'frei' || z.fest); await p.keyboard.press('Escape'); z = await bis(z => z.offen === 0); log('Esc', JSON.stringify(z));
    await p.evaluate(m => document.querySelector(`.me-b[data-v="${m}"]`).click(), M); await bis(z => z.ph === 'frei' || z.fest); await p.evaluate(() => { window.__render && window.__render(); }); await w(600); log('neu gezeichnet', JSON.stringify(await Z()));
    await p.evaluate(() => document.querySelector('[data-act=me-buch]').click()); await w(1600); log('Buch', await p.evaluate(m => location.hash + ' ' + (document.querySelector('#m-' + m) ? Math.round(document.querySelector('#m-' + m).getBoundingClientRect().top) : 'fehlt'), M), 'Kontext frei', JSON.stringify(await Z()));
  }
};
