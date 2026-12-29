// Zielfoto bedienen: teil=film (Aufnahme in Einzelbildern) | bedien (Ziehen, Liste, Tasten, Ziel, Öffnen, Verlauf)
const path = require('path');
module.exports = async (p, { out, name, f, h }) => {
  const hin = s => p.evaluate(([s, h]) => { const r = document.querySelector(s).getBoundingClientRect(); window.scrollBy(0, r.top - (h - r.height) / 2); }, [s, h]);
  if ((f.teil || 'film') === 'film') {
    await hin('#card-pace'); const b = await (await p.$('#card-pace')).boundingBox(), t0 = Date.now();
    for (let i = 0; i < 9; i++) { const t = Date.now() - t0; await p.screenshot({ path: path.join(out, `${name}-${i}.png`), clip: { x: b.x, y: Math.max(0, b.y), width: b.width, height: Math.min(b.height, h - Math.max(0, b.y)) } }); console.log(i, t + ' ms', await p.evaluate(() => document.querySelector('#zf-p').textContent + ' ' + document.querySelectorAll('.zf-l li.da').length + (document.querySelector('.zf-f').classList.contains('vor') ? ' läuft' : ' fertig'))); await p.waitForTimeout(Math.max(0, 480 * (i + 1) - (Date.now() - t0))); }
    return;
  }
  await hin('#card-pace'); await p.waitForFunction(() => !document.querySelector('.zf-f').classList.contains('vor'), null, { timeout: 20000 }); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => ({ p: document.querySelector('#zf-p').textContent, t: document.querySelector('#zf-x').innerText.replace(/\s+/g, ' '), an: [...document.querySelectorAll('.zf-l li')].findIndex(e => e.classList.contains('an')), zu: document.querySelector('#zf-o').disabled, v: document.querySelector('#zf-g').getAttribute('aria-valuetext') })), sag = async w => console.log(w.padEnd(20), JSON.stringify(await st()));
  await sag('Anfang'); const b = await (await p.$('#f-pace')).boundingBox(), g = await (await p.$('.zf-g .kl')).boundingBox();
  await p.mouse.move(g.x + g.width / 2, g.y + 6); await p.mouse.down(); await p.mouse.move(b.x + b.width * .62, g.y + 6, { steps: 8 }); await sag('gezogen'); await p.mouse.move(b.x + b.width * .3, g.y - 40, { steps: 8 }); await p.mouse.up(); await sag('losgelassen');
  await p.mouse.click(b.x + b.width * .8, b.y + b.height * .6); await sag('ins Bild getippt');
  const L = await p.$$('.zf-l button'); await L[0].click(); await p.waitForTimeout(700); await sag('erste Zeile'); await p.focus('#zf-g'); for (const k of ['ArrowRight', 'ArrowRight', 'PageUp', 'PageUp', 'End', 'Home']) { await p.keyboard.press(k); await p.waitForTimeout(k.startsWith('Arrow') ? 60 : 620); await sag(k); }
  await p.click('.zf [data-act=zf-z]'); await p.waitForTimeout(2600); console.log('Ziel', await p.evaluate(() => [document.querySelector('#zt-z').getAttribute('aria-label'), document.querySelector('#zt-p').getAttribute('aria-label'), Math.round(document.querySelector('#card-ziel').getBoundingClientRect().top)].join(' | ')));
  await hin('#card-pace'); await p.click('.zf [data-act=zf][data-v=verlauf]'); await p.waitForTimeout(700); console.log('Verlauf', await p.evaluate(() => !!document.querySelector('#card-pace .cn [data-v=foto]') + ' ' + document.querySelectorAll('#f-pace svg').length)); await p.click('[data-act=zf][data-v=foto]'); await p.waitForTimeout(900); await sag('zurück');
  await p.click('.zf [data-act=tbl]'); await p.waitForTimeout(400); console.log('Tabelle', await p.evaluate(() => document.querySelectorAll('#card-pace tbody tr').length)); await p.click('#card-pace [data-act=tbl]'); await p.waitForTimeout(900); await sag('Foto');
  await p.click('#zf-o'); await p.waitForTimeout(900); console.log('Öffnen', await p.evaluate(() => document.querySelector('#sheet').className + ' ' + (document.querySelector('#sheet h2')?.textContent || '')));
};
