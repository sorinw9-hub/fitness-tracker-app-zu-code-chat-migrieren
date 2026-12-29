// Rekord über das Eingabe-Blatt: Speichern -> Feier -> Weiter -> neue Scheibe auf der Stange
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  await p.evaluate(() => { window.__q = .3; window.__stage._t.q = .3; });
  const ids = () => p.evaluate(() => window.__stage._t.items.map(i => `${i.k}:${(i.x ?? 0).toFixed(1)}`).join(' '));
  console.log('   vorher: ' + await ids());
  await p.click('#fab'); await p.waitForTimeout(500); await p.click('#sh-body .tt[data-v="kraft"]'); await p.waitForTimeout(500); await p.click('#sh-body [data-act="add-ex"]'); await p.waitForTimeout(400); await p.click('#picker .pk >> nth=0'); await p.waitForTimeout(500);
  await p.locator('#sh-body input[data-f="kg"]').first().fill('142,5'); await p.locator('#sh-body input[data-f="r"]').first().fill('5'); await p.waitForTimeout(400);
  await p.click('#sheet [data-act="save"]'); await p.waitForTimeout(200);
  console.log('   Feier: ' + JSON.stringify(await p.evaluate(() => ({ on: window.__feier.on, html: document.querySelector('.fei')?.getAttribute('aria-label'), sheet: document.querySelector('#sheet').className, fokus: document.activeElement.className, inert: [...document.body.children].filter(n => n.inert).length }))));
  const t0 = Date.now(); await p.waitForFunction(() => window.__feier.z && window.__feier.z.T > 1, null, { timeout: 15000 }).catch(() => console.log('   Szene läuft nicht')); console.log('   Szene bei 1 s nach ' + (Date.now() - t0) + ' ms');
  await p.mouse.click(300, 200); await p.waitForTimeout(500); console.log('   nach Antippen: ' + JSON.stringify(await p.evaluate(() => ({ T: +window.__feier.z.T.toFixed(2), da: document.querySelector('.fei').className }))));
  if (f.feier) { await p.evaluate(async () => { window.__q = 1; window.__stage._t.q = 1; window.__stage._t.draw(); }); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${name}-0.png` }); await p.evaluate(() => { window.__q = .3; window.__stage._t.q = .3; }); }
  if (f.taste) await p.keyboard.press('Escape'); else await p.click('.fei [data-fei=zu]');
  await p.waitForTimeout(60); console.log('   danach: ' + JSON.stringify(await p.evaluate(() => ({ on: window.__feier.on, fei: !!document.querySelector('.fei:not(.out)'), inert: [...document.body.children].filter(n => n.inert).length, fokus: document.activeElement.id || document.activeElement.className, spec: !!window.__stage.slot, i: JSON.stringify(window.__stage._t.info).slice(0, 160) })))); console.log('   Stange: ' + await ids());
  const st = await p.evaluate(async () => { const S = window.__stage, w = ms => new Promise(r => setTimeout(r, ms)); S.hold(true); window.__log = []; return 1; });
  for (const t of (f.seq || '.25,.6,1.1,3').split(',').map(Number)) { await p.evaluate(async t => { const S = window.__stage; S._t.q = window.__q = 1; window.__t = window.__t || 0; const n = Math.round((t - window.__t) / .02); window.__t = t; for (let i = 0; i < n; i++) S._t.step(.02); S._t.draw(); await new Promise(r => setTimeout(r, 500)); S._t.draw(); }, t); await p.screenshot({ path: `${out}/${name}-r${String(Math.round(t * 100)).padStart(3, '0')}.png` }); }
  console.log('   nachher: ' + await ids());
};
