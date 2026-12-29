// Feier bei reduzierter Bewegung oder ohne WebGL: öffnen, ansehen, Escape
module.exports = async (p, { out, name }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot'), null, { timeout: 25000 }); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__feiern('kraft', { bleib: 1, big: '117,5', unit: 'kg', sub: 'Bankdrücken (+2,5 kg)', html: 'Bankdrücken: <b>+2,5 kg</b>', was: 'Bankdrücken', wie: '', dv: '+2,5 kg', d: '2026-12-27', tag: '27. Dezember 2026' }); });
  await p.waitForTimeout(4500); console.log('   ' + name + ' ' + JSON.stringify(await p.evaluate(() => ({ fei: document.querySelector('.fei')?.className, cele: !!document.querySelector('.cele'), T: window.__feier.z && window.__feier.z.T }))));
  await p.screenshot({ path: `${out}/${name}-0.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  console.log('   nach Escape ' + JSON.stringify(await p.evaluate(() => ({ fei: !!document.querySelector('.fei'), cele: !!document.querySelector('.cele'), inert: [...document.body.children].filter(n => n.inert).length }))));
};
