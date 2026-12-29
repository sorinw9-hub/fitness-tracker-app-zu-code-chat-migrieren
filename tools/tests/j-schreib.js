// Gewichtsschreiber: Auftritt als Bildfolge, Ablesen, Tabelle, neuer Wert schreibt nur das neue Stück
module.exports = async (p, { out, name, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), t = ms => p.waitForTimeout(ms);
  await p.waitForFunction(() => document.querySelector('.sr-g b'), null, { timeout: 20000 }); await t(500);
  const st = () => p.evaluate(() => { const g = document.querySelector('.sr-g'), q = document.querySelector('.sr-p'); return { nr: g.innerText, y: +(new DOMMatrix(getComputedStyle(g).transform).f).toFixed(1), dx: +(new DOMMatrix(getComputedStyle(q).transform).e).toFixed(1) }; });
  log('vor dem Auftritt', await st()); await p.evaluate(() => document.querySelector('.swr').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const b = await p.locator('.swr').boundingBox();
  for (let i = 0; i < (+f.bilder || 6); i++) { await t(+f.dt || 300); if (f.film) await p.screenshot({ path: `${out}/${name}-${i}.png`, clip: { x: Math.max(0, b.x), y: Math.max(0, b.y), width: b.width, height: Math.min(b.height, 844) } }); log('t' + i, await st()); }
  await t(3200); log('Ende', await st());
  const w = await p.locator('.sr-w').boundingBox(); await p.mouse.move(w.x + w.width * .42, w.y + w.height * .5); await t(300); log('Ablesen', await p.evaluate(() => { const e = [...document.querySelectorAll('body > *')].find(x => /Messung/.test(x.innerText) && /Schnitt/.test(x.innerText) && getComputedStyle(x).position === 'fixed'); return { tip: e && e.innerText.replace(/\s+/g, ' '), kr: document.querySelector('.kr').getAttribute('cx') }; }));
  if (f.film) await p.screenshot({ path: `${out}/${name}-lies.png`, clip: { x: Math.max(0, b.x), y: Math.max(0, b.y), width: b.width, height: Math.min(b.height, 844) } });
  await p.mouse.move(5, 5); await p.evaluate(() => scrollTo(0, 0)); await t(400); await p.fill('#q-kg', '76,4'); await p.locator('[data-form=quick] button[type=submit]').click(); await t(900); log('gespeichert', await p.evaluate(() => document.querySelector('.find')?.innerText.replace(/\s+/g, ' ')));
  log('wartet', await st()); await p.evaluate(() => document.querySelector('.swr')?.scrollIntoView({ block: 'center', behavior: 'instant' })); await t(500); log('schreibt', await st()); await t(3000); log('fertig', await st());
  await p.locator('.swr .tgl').click(); await t(500); log('Tabelle', await p.evaluate(() => document.querySelector('.swr table')?.innerText.split('\n').slice(0, 5))); await p.locator('.swr .tgl').click(); await t(700); log('wieder Bild', await st());
  log('Karten', await p.evaluate(() => [...document.querySelectorAll('.wk li')].filter(e => e.offsetWidth).map(e => e.innerText.replace(/\s+/g, ' '))));
  await p.locator('.wk li button').first().click(); await t(900); log('Karte öffnet', await p.evaluate(() => document.querySelector('#sheet h2, #sheet [id*=title]')?.innerText));
};
