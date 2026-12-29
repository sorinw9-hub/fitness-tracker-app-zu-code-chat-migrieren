// Stecktafel (Trainingskalender) fotografieren. Optionen: z=2026-12-27T10:15:00 (Uhrzeit), was=heb|typ|tag|leer|nah, fx/fy Lage im Raster, auftritt=1 (Auftritt abwarten)
module.exports = async (p, { out, name, f }) => {
  const w = ms => p.waitForTimeout(ms);
  await p.evaluate(z => { if (z) { __stage._t.now = () => new Date(z); __stage.theme(); } __stage.hold(true); document.querySelector('#card-cal').scrollIntoView({ block: 'center' }); }, f.z || '');
  await w(500); if (!f.auftritt) await p.evaluate(() => { const T = __steck._t; T.ein = null; if (T.C) T.C.ein = false; __steck.wach(); });
  await p.waitForFunction(() => { const c = document.querySelector('.st-cv'); return !c || c.classList.contains('da'); }, null, { timeout: 40000 }).catch(() => console.log('   ', name, 'Brett kommt nicht')); await w(+(f.warte || 1800));
  const c = await p.$('#card-cal'), s = await p.$('#f-cal svg'), q = await s.boundingBox(), t = f.was;
  if (t === 'heb') { await p.mouse.move(q.x + q.width * +(f.fx || .80), q.y + q.height * +(f.fy || .5), { steps: 2 }); await w(3500); }
  if (t === 'typ') { const b = await p.$$('#card-cal .call button'); await b[+(f.n || 1)].hover(); await w(3500); }
  if (t === 'tag' || t === 'leer') { await p.mouse.click(q.x + q.width * +(f.fx || .92), q.y + q.height * +(f.fy || .22)); await w(3000); await p.mouse.move(2, 2); await w(2500); }
  await c.screenshot({ path: `${out}/${name}-st.png` });
  console.log('   ', name, JSON.stringify(await p.evaluate(() => { const c = document.querySelector('#card-cal'), T = __steck._t; return { kl: c.className, cv: T.cv && [T.cv.width, T.cv.height], p: T.C && T.C.p, je: T.C && T.C.je, cols: T.C && T.C.cols, leg: T.C && T.C.legend.length }; })));
};
