// Finger auf dem Rack: Tippen wählt einen Tag, senkrechtes Wischen scrollt nur, seitliches Streichen fährt durch die Tage
const assert = (c, t) => { if (!c) throw new Error(t); };
module.exports = async (p, { name }) => {
  const w = ms => p.waitForTimeout(ms), cdp = await p.context().newCDPSession(p);
  const hin = () => p.evaluate(() => { window.__stage && __stage.hold(true); document.querySelector('#card-e1').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await hin(); await w(6500);
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8 }] });
  const st = () => p.evaluate(() => ({ v: document.querySelector('#gs-v').textContent, d: document.querySelector('#gs-d').textContent, y: Math.round(scrollY) }));
  const kr = () => p.evaluate(() => { const b = document.querySelector('.gs-f').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  let k = await kr(); const a = await st(); console.log('   ', name, 'Anfang', JSON.stringify(a), JSON.stringify(k));
  await t('touchStart', k.x + k.w * .16, k.y + k.h * .5); await w(60); await t('touchEnd'); await w(1600); const b = await st(); console.log('   ', name, 'getippt links', JSON.stringify(b)); assert(b.d !== a.d, 'Tippen wählt keinen Tag'); assert(Math.abs(b.y - a.y) < 3, 'Tippen scrollt');
  const X = k.x + k.w * .85, Y = k.y + k.h * .6; await t('touchStart', X, Y); for (let i = 1; i <= 12; i++) { await t('touchMove', X, Y - i * 14); await w(16); } await t('touchEnd'); await w(900); const c = await st(); console.log('   ', name, 'gewischt', JSON.stringify(c)); assert(c.d === b.d, 'Wischen wählt'); assert(c.y > b.y + 60, 'Wischen scrollt nicht');
  await hin(); await w(700); k = await kr(); const d0 = await st(), S = new Set(); const y = k.y + k.h * .5; await t('touchStart', k.x + k.w * .12, y); for (let i = 1; i <= 24; i++) { await t('touchMove', k.x + k.w * (.12 + i * .032), y); await w(40); S.add((await st()).d); } await t('touchEnd'); await w(1200); const e = await st(); console.log('   ', name, 'gestrichen', [...S].join(' > '), JSON.stringify(e)); assert(S.size >= 3, 'Streichen fährt nicht'); assert(Math.abs(e.y - d0.y) < 3, 'Streichen scrollt');
  console.log('   ', name, 'alles ok');
};
