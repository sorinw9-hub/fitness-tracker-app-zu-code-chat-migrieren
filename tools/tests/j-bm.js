// Scheibenbaum: Bild nach dem Auftritt; r=Wdh. im Rack; tipp=ID
module.exports = async (p, { out, name, f }) => {
  await p.evaluate(() => window.__stage && __stage.hold(true)); await p.waitForSelector('.bm-f');
  const zu = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 20, behavior: 'instant' }); }, s); await zu('#card-exs'); await p.waitForTimeout(+(f.w || 3400));
  await p.screenshot({ path: `${out}/${name}.png` });
  if (f.tipp) { await p.click(`.bm-a[data-v="${f.tipp}"]`); await p.waitForTimeout(5200); await p.screenshot({ path: `${out}/${name}-t.png` }); console.log('Rack:', await p.evaluate(() => [scrollY, document.querySelector('#gs-v').textContent, document.querySelector('.gs-s b').textContent, Math.round(document.querySelector('#card-e1').getBoundingClientRect().top)].join(' | '))); }
};
