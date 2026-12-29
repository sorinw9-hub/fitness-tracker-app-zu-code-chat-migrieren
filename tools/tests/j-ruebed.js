// Rückblick bedienen: Banner antippen, vor/zurück tippen, wischen, halten, anhalten, Tasten, Bild sichern, schließen
module.exports = async (p, { out, name, w, h, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), wt = ms => p.waitForTimeout(ms), ev = (fn, a) => p.evaluate(fn, a);
  await p.waitForFunction(() => window.__rueck && !document.querySelector('.stage.boot'), null, { timeout: 25000 });
  await ev(() => { window.__dl = []; const o = URL.createObjectURL; URL.createObjectURL = b => { if (b && b.type === 'image/png') window.__dl.push([b.type, b.size]); return o(b); }; });
  const b = p.locator('[data-act=rueck]').first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForFunction(() => window.__rueck._t.i >= 0, null, { timeout: 8000 });
  const i = () => ev(() => window.__rueck._t.i), T = () => ev(() => +window.__rueck._t.t.toFixed(2));
  log('offen', { i: await i(), inert: await ev(() => document.querySelector('#view').closest('[inert]') !== null), fokus: await ev(() => document.activeElement.className) });
  await wt(300); const mid = [w * .7, h * .45];
  const tap = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await wt(40); await p.mouse.up(); await wt(260); };
  await tap(...mid); const a = await i(); await tap(...mid); const b2 = await i(); await tap(w * .1, h * .45); log('tippen rechts, rechts, links', [a, b2, await i()]);
  await p.mouse.move(w * .7, h * .45); await p.mouse.down(); await p.mouse.move(w * .3, h * .46, { steps: 5 }); await p.mouse.up(); await wt(260); log('wischen', await i());
  await p.mouse.move(...mid); await p.mouse.down(); await wt(420); const t1 = await T(); await wt(500); const t2 = await T(); await p.mouse.up(); await wt(700); log('halten steht, danach läuft', [t1 === t2, (await T()) > t2, await i()]);
  await p.click('[data-r=pause]'); await wt(120); const t3 = await T(); await wt(400); log('Anhalten', [t3 === await T(), await ev(() => document.querySelector('[data-r=pause]').getAttribute('aria-label'))]); await p.keyboard.press('Space').catch(() => {}); await wt(300);
  await p.keyboard.press('End'); await wt(600); log('Ende', { i: await i(), knoepfe: await ev(() => [...document.querySelectorAll('.rk-end button, .rk-c.ende button')].map(x => x.textContent.trim() + '|' + x.dataset.r)) });
  await p.waitForFunction(() => { const q = document.querySelector('.rk-pic img, .rk-pic canvas'); return q && (q.complete === undefined || q.complete); }, null, { timeout: 45000 }).then(() => log('Bild fertig', true), () => log('Bild fertig', false));
  await p.screenshot({ path: `${out}/${name}-ende.png` });
  const sv = p.locator('[data-r=save]').first(); if (await sv.count()) { const d = p.waitForEvent('download', { timeout: 9000 }).catch(() => null); await sv.click(); const q = await d; log('sichern', q ? q.suggestedFilename() : await ev(() => [window.__dl, document.querySelector('#toast')?.innerText])); }
  await p.keyboard.press('Escape'); await wt(900); log('zu', { on: await ev(() => window.__rueck.on), inert: await ev(() => !!document.querySelector('[inert]')), cv: await ev(() => !!document.querySelector('#view .stage-cv')), fokus: await ev(() => document.activeElement.dataset.act || document.activeElement.tagName) });
};
