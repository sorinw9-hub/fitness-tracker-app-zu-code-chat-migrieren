// Bedienung: ziehen dreht, tippen öffnet den Eintrag, Scheibe auf der Waage ziehen füllt das Feld, Monatsregal springt, Bestätigen
module.exports = async (p, { out, name }) => {
  const shot = n => p.screenshot({ path: `${out}/${name}-${n}.png` }), log = (k, v) => console.log('   ', name, k, JSON.stringify(v));
  await p.waitForTimeout(2600);
  const box = await p.locator('.stage-cv').boundingBox(), cx = box.x + box.width * .68, cy = box.y + box.height * .5;
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx - 90, cy + 10, { steps: 6 }); await p.waitForTimeout(150); await shot('1ziehen'); await p.mouse.up(); await p.waitForTimeout(1800);
  await p.mouse.click(cx - 20, cy - 60); await p.waitForTimeout(900); log('tippen öffnet', await p.evaluate(() => ({ sheet: !document.querySelector('#sheet').hidden, kopf: document.querySelector('#sh-title').textContent + ' / ' + document.querySelector('#sh-name').textContent }))); await shot('2tippen');
  // Blatt am Kopf herunterziehen
  const h = await p.locator('#sh-head').boundingBox(); await p.mouse.move(h.x + h.width / 2, h.y + 20); await p.mouse.down(); await p.mouse.move(h.x + h.width / 2, h.y + 260, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(700); log('Ziehen schließt', await p.evaluate(() => document.querySelector('#sheet').hidden));
  await p.evaluate(() => { location.hash = 'koerper'; }); await p.waitForTimeout(1900);
  // Waage: seitlich über das Blatt ziehen (neue Szene: .wz, gezeichnetes Ersatzbild: .dial)
  const before = await p.inputValue('#q-kg'), d = await p.locator(await p.locator('.wz').count() ? '.wz' : '.dial').first().boundingBox(), my = Math.min(d.y + d.height * .30, 560); await p.mouse.move(d.x + d.width * .5, my); await p.mouse.down(); await p.mouse.move(d.x + d.width * .5 - 120, my, { steps: 8 }); await p.waitForTimeout(120); await shot('3ziehen'); await p.mouse.up(); await p.waitForTimeout(600);
  log('Waage', { vorher: before, nachher: await p.inputValue('#q-kg') }); await shot('3waage');
  if (await p.locator('.wz-tip').count()) { await p.locator('.wz-tip').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('PageUp'); await p.waitForTimeout(200); log('Tasten', { nachher: await p.inputValue('#q-kg'), sagt: await p.locator('.wz-tip').getAttribute('aria-valuetext') }); }
  await p.click('.quick .btn'); await p.waitForTimeout(700); await shot('4gespeichert'); log('Trend', await p.evaluate(() => (document.querySelector('.stage.w .big') || document.querySelector('.stage .big') || document.querySelector('.stage h1')).innerText));
  await p.evaluate(() => { location.hash = 'verlauf'; }); await p.waitForTimeout(900); const mo = () => p.evaluate(() => document.querySelector('.stage .hk, .stage h1')?.textContent + ' | ' + (document.querySelector('[data-act=hist][aria-pressed=true]')?.dataset.v || '')); const m0 = await mo(); await p.evaluate(() => document.querySelector('[data-act=hist][aria-pressed=false]').click()); await p.waitForTimeout(1500); log('Monat gewechselt', [m0, await mo()]); await shot('5monat');
  await p.evaluate(() => { location.hash = 'art-einsatz'; }); await p.waitForTimeout(500);
};
