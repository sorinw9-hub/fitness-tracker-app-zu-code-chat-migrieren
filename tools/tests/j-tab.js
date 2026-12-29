// Alle Tabellen einer Seite einschalten und prüfen, ob sie in ihre Karte passen (Handy); Bild je Seite mit foto=1
module.exports = async (p, { out, name, f }) => {
  const w = ms => p.waitForTimeout(ms), L = [];
  await w(600);
  for (const v of (f.seiten || 'heute,kraft,ausdauer,koerper').split(',')) {
    await p.evaluate(h => { location.hash = h; }, v); await w(1300);
    const n = await p.$$eval('.page [data-act="tbl"]', b => b.map(e => e.dataset.v));
    for (const k of n) { await p.evaluate(k => { const e = document.querySelector('.page [data-act="tbl"][data-v="' + k + '"]'); if (e && e.getAttribute('aria-pressed') !== 'true') e.click(); }, k); await w(350); }
    await w(600);
    const r = await p.evaluate(() => [...document.querySelectorAll('.page .scroll')].filter(e => e.querySelector('table')).map(e => { const c = e.closest('section,.card'), h = c && c.querySelector('h2,h3'); return [(h ? h.textContent : '?').trim(), e.scrollWidth - e.clientWidth, e.querySelectorAll('tbody tr').length]; }));
    L.push(v + ': ' + r.map(([t, d, z]) => (d > 1 ? 'ZU BREIT ' + d + ' ' : '') + t + ' (' + z + ')').join(' | '));
    if (f.foto) await p.screenshot({ path: `${out}/${name}-${v}.png`, fullPage: true });
    for (const k of n) { await p.evaluate(k => { const e = document.querySelector('.page [data-act="tbl"][data-v="' + k + '"]'); if (e && e.getAttribute('aria-pressed') === 'true') e.click(); }, k); await w(120); }
  }
  console.log('   ', name, '\n      ' + L.join('\n      '));
};
