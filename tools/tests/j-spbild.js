// Spindreihe: Bilder zu, angelehnt, offen.  Optionen: zeig=k1,k2 (öffnen und fotografieren), warte=ms
module.exports = async (p, { out, name, f }) => {
  await p.evaluate(() => { window.__stage && __stage.hold(true); }); const e = await p.$('#spinde'); if (!e) { console.log('keine Spinde'); return; }
  await p.evaluate(() => { const r = document.querySelector('#spinde').getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 40, behavior: 'instant' }); }); await p.waitForTimeout(+(f.warte || 3200));
  const foto = async n => { const r = await p.evaluate(() => { const q = document.querySelector('#spinde').getBoundingClientRect(); return { x: Math.max(0, q.x - 24), y: Math.max(0, q.y - 12), width: Math.min(innerWidth, q.width + 48), height: Math.min(innerHeight - Math.max(0, q.y - 12), q.height + 30) }; }); await p.screenshot({ path: `${out}/${name}-${n}.png`, clip: r }); };
  await foto('zu');
  for (const k of (f.zeig || '').split(',').filter(Boolean)) { await p.click(`.sp[data-k="${k}"] .sp-f`, { position: { x: 30, y: 30 } }); await p.waitForTimeout(1900); await foto(k); }
  console.log(name, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.sp')].map(s => { const w = s.querySelector('.sp-w').getBoundingClientRect(), t = s.querySelector('.sp-f').getBoundingClientRect(), a = s.querySelector('.sp-a i').getBoundingClientRect(), u = s.querySelector('.sp-u').getBoundingClientRect(); return [s.dataset.k, Math.round(t.right - w.right), Math.round(a.left - u.right), Math.round(t.bottom - u.bottom), [...s.querySelectorAll('.sp-i li')].filter(l => l.getBoundingClientRect().height > 5).length]; }))));
};
