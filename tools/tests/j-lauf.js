// Pace-Feld im Eingabe-Blatt mit Werten: art=lauf km=5 zeit=0:26:10  (film=N Bilder nach der Eingabe, dt=ms)
module.exports = async (p, { out, name, f }) => {
  const t = ms => p.waitForTimeout(ms), log = (k, v) => console.log('   ', name, k, JSON.stringify(v));
  await p.waitForFunction(() => document.querySelector('#fab,[data-act=new]'), null, { timeout: 20000 }); await t(600);
  if (f.uhr) await p.evaluate(z => { const S = window.__stage; if (S && S._t) { const d = Date.parse(z); S._t.now = () => new Date(d); S.theme(); } }, f.uhr);
  await p.evaluate(v => { const b = document.createElement('button'); b.dataset.act = 'new'; b.dataset.v = v; document.querySelector('#view').append(b); b.click(); b.remove(); }, f.art || 'lauf');
  await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(1300);
  const feld = async n => { const e = await p.locator('#tk-s').first(); await e.scrollIntoViewIfNeeded(); await t(200); const b = await e.boundingBox(), h = await p.evaluate(() => { let e = document.querySelector('#tk-s'); while (e && !/trk|tkw|bahn/.test(e.className)) e = e.parentElement; const r = (e || document.querySelector('#tk-s')).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, k: e && e.className }; }); await p.screenshot({ path: `${out}/${name}-${n}.png`, clip: { x: Math.max(0, h.x), y: Math.max(0, h.y), width: h.width, height: Math.min(h.height, p.viewportSize().height - Math.max(0, h.y)) } }); return h; };
  log('leer', await feld('leer'));
  const km = f.km || '5', [h, m, s] = (f.zeit || '0:26:10').split(':');
  await p.locator('#sheet input[data-f=km]').first().fill(km); await t(300);
  const z = p.locator('#sheet .hmsx input'); log('Zeitfelder', await z.count());
  const w = [h, m, s]; for (let i = 0; i < Math.min(3, await z.count()); i++) await z.nth(i).fill(w[i]);
  for (let i = 0; i < (+f.film || 0); i++) { await t(+f.dt || 120); await feld('f' + i); }
  await t(+f.warte || 1600); log('voll', await feld('voll'));
  log('Text', await p.evaluate(() => [...document.querySelectorAll('#tk-b,#tk-e,#tk-c')].map(e => e.innerText.replace(/\s+/g, ' '))));
  if (f.ganz) await p.screenshot({ path: `${out}/${name}-ganz.png` });
};
