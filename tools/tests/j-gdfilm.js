// Zielgerade: Filmstreifen des Auftritts beim Hinscrollen, danach Hinweisfenster und Tabelle. Optionen: z=Zeitpunkte in ms, v=<Artname>
module.exports = async (p, { out, name, f }) => {
  const q = '#card-ekm', w = ms => p.waitForTimeout(ms); await p.evaluate(() => { window.__stage && __stage.hold(true); });
  if (f.v) { await p.evaluate(v => { const b = [...document.querySelectorAll('[data-act="end"]')].find(b => b.textContent.trim().startsWith(v)); b.click(); }, f.v); await w(900); await p.evaluate(() => __stage.hold(true)); }
  const vh = p.viewportSize().height, b0 = await p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: scrollY + r.top, w: r.width, h: r.height }; }, q);
  const vor = await p.evaluate(() => document.querySelector('#f-ekm').className);
  await p.evaluate(y => scrollTo({ top: Math.max(0, y), behavior: 'instant' }), b0.y - 14); const t0 = Date.now(), L = [], K = [];
  const cl = { x: Math.max(0, b0.x), y: 14, width: b0.w, height: Math.min(vh - 14, b0.h) }, Z = (f.z || '60,320,640,960,1300,1800,2700').split(',').map(Number);
  for (let i = 0; i < Z.length; i++) { const r = Z[i] - (Date.now() - t0); if (r > 0) await w(r); L.push(Date.now() - t0); K.push(await p.evaluate(() => { const e = document.querySelector('#f-ekm'), S = [...e.querySelectorAll('.gd-st')]; return [e.className.replace('fig gd-f', '').trim(), S.length ? getComputedStyle(S[S.length - 1]).transform : '-'].join(' '); })); await p.screenshot({ path: `${out}/${name}-${i}.png`, clip: cl }); }
  console.log('   ', name, 'vorher', JSON.stringify(vor), '\n      ' + L.map((t, i) => t + ' ms ' + K[i]).join('\n      '));
  // Hinweisfenster über der höchsten und über einer leeren Bahn
  const P = await p.evaluate(() => { const e = document.querySelector('#f-ekm'), r = e.getBoundingClientRect(), S = [...e.querySelectorAll('.gd-st')].sort((a, b) => b.offsetHeight - a.offsetHeight)[0], s = S.getBoundingClientRect(), da = new Set([...e.querySelectorAll('.gd-st')].map(x => x.dataset.i)); return { x: s.left + s.width / 2, y: s.top + s.height * .5, lx: r.left + 90, ly: r.top + r.height * .5, r: r.height }; });
  await p.mouse.move(P.x, P.y); await w(450); const t1 = await p.evaluate(() => document.querySelector('#tip').innerText.replace(/\n/g, ' · ')); await p.screenshot({ path: `${out}/${name}-tip.png`, clip: cl });
  await p.mouse.move(P.lx, P.ly); await w(350); const t2 = await p.evaluate(() => document.querySelector('#tip').innerText.replace(/\n/g, ' · ')); await p.mouse.move(2, 2); await w(200);
  console.log('   ', name, 'Hinweis:', JSON.stringify(t1), '| leere Bahn:', JSON.stringify(t2), '| danach sichtbar:', await p.evaluate(() => { const t = document.querySelector('#tip'); return !t.hidden && getComputedStyle(t).opacity !== '0' && t.className; }));
  // Tabelle hin und zurück
  await p.evaluate(() => document.querySelector('#card-ekm [data-act=tbl]').click()); await w(700);
  const T = await p.evaluate(() => { const c = document.querySelector('#card-ekm'), t = c.querySelector('table'); return { art: c.className, kopf: t && [...t.querySelectorAll('th')].slice(0, 6).map(e => e.textContent), zeilen: t && t.querySelectorAll('tbody tr').length, erste: t && t.querySelector('tbody tr').innerText.replace(/\s+/g, ' '), breit: t && t.scrollWidth <= c.clientWidth }; }); await p.screenshot({ path: `${out}/${name}-tab.png` });
  await p.evaluate(() => document.querySelector('#card-ekm [data-act=tbl]').click()); await w(900); console.log('   ', name, 'Tabelle', JSON.stringify(T), 'zurück:', await p.evaluate(() => document.querySelector('#card-ekm').className + ' ' + document.querySelectorAll('.gd-st').length));
};
