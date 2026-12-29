// Auftritt des Trainingsbuchs: Bilder alle dt ms über die Animations-Uhr des Browsers (unabhängig von der Rechenlast)
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__stage && window.__stage._t.ready, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(() => { location.hash = 'verlauf'; scrollTo(0, 0); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const s = document.querySelector('.lb-s'); s.scrollIntoView({ block: 'start', behavior: 'instant' }); s.classList.remove('hold'); s.classList.add('play'); s.dataset.pl = '2'; s.getAnimations({ subtree: true }).forEach(a => a.pause()); window.__A = s.getAnimations({ subtree: true }); });
  console.log('Animationen', await p.evaluate(() => window.__A.length));
  for (const [i, t] of [0, 180, 420, 680, 900, 1300, 1900].entries()) { await p.evaluate(t => window.__A.forEach(a => { a.currentTime = t; }), t); await p.waitForTimeout(120); await p.screenshot({ path: `${out}/${name}-${i}.png` }); }
};
