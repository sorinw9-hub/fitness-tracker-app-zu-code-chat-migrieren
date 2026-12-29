// Startnummern: Filmstreifen von Auftritt (art=auf) oder Wischen (art=wisch); Bilder in echter Zeit
module.exports = async (p, { out, name, f }) => {
  const q = '.bib', w = ms => p.waitForTimeout(ms); await p.evaluate(() => { window.__stage && __stage.hold(true); });
  const b0 = await p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: scrollY + r.top, w: r.width, h: r.height }; }, q); const vh = p.viewportSize().height;
  await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), b0.y - vh + 60); await w(500);
  const hin = () => p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), b0.y - 10); const cl = { x: Math.max(0, b0.x), y: 10, width: b0.w, height: Math.min(340, b0.h) };
  if (f.art === 'wisch') { await hin(); await w(5200); await p.evaluate(() => { const s = document.querySelector('.bib-s'); let t0 = 0; const g = t => { t0 = t0 || t; const q = Math.min(1, (t - t0) / 520), e = 1 - (1 - q) ** 2.2; s.scrollLeft = e * s.children[0].offsetWidth * 2.4; if (q < 1) requestAnimationFrame(g); }; requestAnimationFrame(g); }); } else await hin();
  const t0 = Date.now(); const Z = (f.z || '80,260,480,760,1150,1700,2600,3900').split(',').map(Number), L = [];
  for (let i = 0; i < Z.length; i++) { const r = Z[i] - (Date.now() - t0); if (r > 0) await w(r); L.push(Date.now() - t0); await p.screenshot({ path: `${out}/${name}-${i}.png`, clip: cl }); }
  console.log('   ', name, L.join(' '), await p.evaluate(() => [getComputedStyle(document.querySelector('.bib-s')).getPropertyValue('--sw'), document.querySelector('.bib').className, document.querySelector('.bib-bg').style.cssText].join(' | ')));
};
