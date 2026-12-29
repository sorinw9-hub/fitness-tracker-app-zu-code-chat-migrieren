// Feier: Grafikkontext geht mitten in der Szene verloren; mit und ohne Rückkehr muss die App bedienbar bleiben
module.exports = async (p, { name, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), w = ms => p.waitForTimeout(ms);
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  await p.evaluate(() => { window.__q = .25; window.__stage._t.q = .25; window.__feiern('kraft', { bleib: 1, big: '117,5', unit: 'kg', sub: 'Bankdrücken (+2,5 kg)', was: 'Bankdrücken', wie: '', dv: '+2,5 kg', d: '2026-12-27', tag: '27. Dezember 2026' }); });
  await p.waitForFunction(() => window.__feier.z && window.__feier.z.T > 1.5, null, { timeout: 15000 });
  await p.evaluate(() => { window.__x = document.querySelector('.fei .stage-cv').getContext('webgl2').getExtension('WEBGL_lose_context'); window.__x.loseContext(); });
  const st = () => p.evaluate(() => ({ on: window.__feier.on, fei: document.querySelector('.fei')?.className, cele: !!document.querySelector('.cele'), cv: !!document.querySelector('.fei .stage-cv'), T: window.__feier.z && +window.__feier.z.T.toFixed(1), ok: !!window.__stage.ok, inert: [...document.body.children].filter(n => n.inert).length }));
  await w(f.part === 'back' ? 300 : 6500); log('weg', await st());
  if (f.part === 'back') { await p.evaluate(() => window.__x.restoreContext()); await w(4500); log('wieder da', await st()); }
  await p.keyboard.press('Escape'); await w(900); log('nach Escape', await st()); await p.click('#fab'); await w(500); log('Blatt', await p.evaluate(() => !document.querySelector('#sheet').hidden));
};
