// Rekordwand: Tafel antippen -> Moment, Bild, Training öffnen
const fs = require('fs');
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__feiern && document.querySelector('.wand li button'), null, { timeout: 25000 });
  const w = p.locator('.wand'); await w.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await w.screenshot({ path: `${out}/${name}-wand.png` });
  await p.evaluate(() => { window.__q = .3; window.__stage._t.q = .3; }); await p.locator('.wand li button').nth(+(f.n || 0)).click(); await p.waitForTimeout(300);
  console.log('   ' + JSON.stringify(await p.evaluate(() => ({ on: window.__feier.on, l: document.querySelector('.fei')?.getAttribute('aria-label'), y: window.scrollY }))));
  await p.waitForFunction(() => window.__feier.z && window.__stage._t.ready && window.__stage._t.full, null, { timeout: 20000 });
  const r = await p.evaluate(async () => { const S = window.__stage, F = window.__feier; S.hold(true); const n = Math.round((F.z.fertig + 1 - F.z.T) / .02); for (let i = 0; i < n; i++) S._t.step(.02); S._t.q = window.__q = 1; S._t.draw(); const t = performance.now(); await F.vorrat(); const b = F.bild && F.bild.b; if (!b) return { b: null }; const u = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); return { ms: Math.round(performance.now() - t), kb: b.size >> 10, u, T: F.z.T }; });
  if (r.u) fs.writeFileSync(`${out}/${name}-bild.png`, Buffer.from(r.u.split(',')[1], 'base64')); delete r.u; console.log('   Bild ' + JSON.stringify(r)); await p.evaluate(() => window.__stage._t.draw()); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${name}-moment.png` });
  await p.click('.fei [data-fei=auf]'); await p.waitForTimeout(700); console.log('   ' + JSON.stringify(await p.evaluate(() => ({ on: window.__feier.on, sheet: document.querySelector('#sheet').className, t: document.querySelector('#sh-title').textContent, y: window.scrollY })))); await p.screenshot({ path: `${out}/${name}-blatt.png` });
};
