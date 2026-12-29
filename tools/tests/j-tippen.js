// Finger auf dem Kalender: Tippen öffnet den Tag, senkrechtes Wischen scrollt nur, Streichen zeigt Hinweise
const assert = (c, t) => { if (!c) throw new Error(t); };
module.exports = async (p, { name }) => {
  const w = ms => p.waitForTimeout(ms), cdp = await p.context().newCDPSession(p); await p.evaluate(() => { __stage.hold(true); document.querySelector('#card-cal').scrollIntoView({ block: 'center' }); }); await w(3500);
  const q = await p.evaluate(() => { const s = document.querySelector('#f-cal svg').getBoundingClientRect(), C = __steck._t.C; const c = Math.floor((C.cols * 7 - 14) / 7), r = 2, L = s.width < 420 ? 28 : 34; return { x: s.left + (document.querySelector('#f-cal').clientWidth < 420 ? 28 : 34) + (c % C.je + .5) * C.p, y: s.top + Math.floor(c / C.je) * C.bh + 26 + (r + .5) * C.p, p: C.p }; });
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8 }] });
  const st = () => p.evaluate(() => ({ tag: __tag.offen, tip: !document.querySelector('#tip').hidden, y: Math.round(scrollY), heb: Math.max(...__steck._t.C.z.map(z => z.x)).toFixed(2) }));
  await t('touchStart', q.x, q.y); await w(700); const a = await st(); await t('touchEnd'); await w(700); const b = await st(); console.log('   ', name, 'halten', JSON.stringify(a), 'los', JSON.stringify(b)); assert(!a.tip && +a.heb > .5, 'Heben unter dem Finger'); assert(b.tag, 'Tippen öffnet nicht');
  await p.tap('.bk-t [data-act=day-x]'); await w(500); assert(!(await st()).tag, 'Schließen');
  const y0 = (await st()).y; await t('touchStart', q.x, q.y); for (let i = 1; i <= 12; i++) { await t('touchMove', q.x, q.y - i * 14); await w(16); } await t('touchEnd'); await w(900); const c = await st(); console.log('   ', name, 'wischen', JSON.stringify(c), 'gescrollt', c.y - y0); assert(!c.tag && !c.tip && c.y !== y0, 'Wischen');
  await p.evaluate(() => document.querySelector('#card-cal').scrollIntoView({ block: 'center' })); await w(900); await t('touchStart', q.x, q.y); for (let i = 1; i <= 8; i++) { await t('touchMove', q.x - i * q.p * .45, q.y); await w(30); } await w(300); const d = await st(); await t('touchEnd'); await w(600); const e = await st(); console.log('   ', name, 'streichen', JSON.stringify(d), 'danach', JSON.stringify(e)); assert(d.tip && !e.tip && !e.tag, 'Streichen');
};
