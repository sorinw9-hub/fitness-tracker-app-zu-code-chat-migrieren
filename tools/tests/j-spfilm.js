// Film: Auftritt, dann Tür k auf und zu; angehaltene Zeit über die Web-Animations-Schnittstelle, damit die Bilder exakt sitzen
const { execFileSync } = require('child_process');
module.exports = async (p, { out, name, f }) => {
  await p.evaluate(() => window.__stage && __stage.hold(true)); await p.waitForSelector('#spinde .sp');
  const clip = () => p.evaluate(() => { const r = document.querySelector('#spinde').getBoundingClientRect(); return { x: Math.max(0, r.x - 14), y: Math.max(0, r.y), width: Math.min(innerWidth, r.width + 28), height: Math.min(innerHeight - Math.max(0, r.y), r.height) }; });
  const setz = t => p.evaluate(t => { for (const a of document.querySelector('#spinde').getAnimations({ subtree: true })) { a.pause(); a.currentTime = t; } }, t); const B = [];
  const foto = async n => { const q = `${out}/${name}-f${String(B.length).padStart(2, '0')}.png`; await p.screenshot({ path: q, clip: await clip() }); B.push(q); };
  await p.evaluate(() => { const r = document.querySelector('#spinde').getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 20, behavior: 'instant' }); });
  await p.waitForFunction(() => !document.querySelector('#spinde').classList.contains('hold'), null, { timeout: 9000 }); await p.evaluate(() => new Promise(r => requestAnimationFrame(r)));
  if (!f.nur || f.nur === 'an') for (const t of [0, 250, 450, 650, 850, 1100, 1500, 1900]) { await setz(t); await foto('an' + t); }
  await p.evaluate(() => { for (const a of document.querySelector('#spinde').getAnimations({ subtree: true })) a.finish(); }); await p.waitForTimeout(100);
  const k = f.k || 't';
  if (!f.nur || f.nur === 'auf') { await p.evaluate(k => document.querySelector(`.sp[data-k="${k}"] .sp-f`).click(), k); await p.evaluate(() => new Promise(r => requestAnimationFrame(r))); for (const t of [60, 160, 260, 380, 520, 700, 900, 1150]) { await setz(t); await foto('auf' + t); } await p.evaluate(() => { for (const a of document.querySelector('#spinde').getAnimations({ subtree: true })) a.finish(); }); await p.waitForTimeout(80); }
  if (!f.nur || f.nur === 'zu') { if (f.nur) { await p.evaluate(k => document.querySelector(`.sp[data-k="${k}"] .sp-f`).click(), k); await p.waitForTimeout(1600); } await p.evaluate(k => document.querySelector(`.sp[data-k="${k}"] .sp-r`).click(), k); await p.evaluate(() => new Promise(r => requestAnimationFrame(r))); for (const t of [80, 220, 340, 440, 500, 580, 680, 900]) { await setz(t); await foto('zu' + t); } }
  execFileSync('montage', [...B, '-tile', f.sp || '2x', '-geometry', `${f.w || 700}x+6+6`, '-background', '#f0f', `${out}/${name}-film.png`]); console.log(name, B.length, 'Bilder');
};
