// jede Achsenbeschriftung muss genau zum gezeichneten Wert passen: gleiche Abstände zwischen gleichen Differenzen
module.exports = async (p, { name, f }) => {
  for (const [v, per] of [['kraft', '3m'], ['kraft', 'all'], ['ausdauer', 'all'], ['koerper', 'all'], ['heute', 'all'], ['art-kraft', 'all'], ['verlauf', 'all']]) {
    await p.evaluate(v => { location.hash = v; }, v); await p.waitForTimeout(700); await p.evaluate(per => { const b = [...document.querySelectorAll('[data-act=period]')].find(b => b.dataset.v === per); b && b.click(); }, per); await p.waitForTimeout(1300);
    const r = await p.evaluate(() => [...document.querySelectorAll('.fig')].map(el => { const t = [...el.querySelectorAll('text.ax[text-anchor=end], .sr-sk text')].map(e => ({ v: e.textContent.trim(), y: +e.getAttribute('y') })); if (t.length < 3 || t.some(x => /:/.test(x.v))) return null; const n = t.map(x => parseFloat(x.v.replace(/\./g, '').replace(',', '.').replace('−', '-'))); const q = []; for (let i = 1; i < n.length; i++) q.push((n[i] - n[i - 1]) / (t[i].y - t[i - 1].y)); const m = q.reduce((a, b) => a + b) / q.length; return { id: el.id || el.dataset.fig || '?', w: t.map(x => x.v).join(' '), schief: q.some(x => Math.abs(x / m - 1) > .03) }; }).filter(Boolean));
    console.log('   ', name, v, per, r.map(x => `${x.schief ? 'SCHIEF ' : ''}${x.id}[${x.w}]`).join(' '));
  }
};
