// Anzeigetafel: Auftritt als Bildfolge (part=film), Bedienung (part=tun)
module.exports = async (p, { out, name, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), t = ms => p.waitForTimeout(ms);
  await p.waitForFunction(() => document.querySelector('#card-ziel'), null, { timeout: 20000 }); await t(600);
  const stand = () => p.evaluate(() => ({ z: document.querySelector('#zt-z').getAttribute('aria-label'), m: [...document.querySelectorAll('#zt-z .fb')].map(e => e.dataset.z).join(''), p: document.querySelector('#zt-p').getAttribute('aria-label'), i: document.querySelector('#zt-i').innerText.replace(/\s+/g, ' '), t: [...document.querySelectorAll('#zt-t > div')].map(e => e.firstChild.textContent + ' ' + e.lastChild.dataset.z).join(' | '), sicht: [...document.querySelectorAll('#zt-z .fb')].map(e => e.children[0].textContent + e.children[1].textContent).join(' '), ls: JSON.parse(localStorage.getItem('trainingslog-ui') || '{}').ziel }));
  const el = p.locator('#card-ziel');
  if (f.part === 'film') {
    await p.evaluate(() => document.querySelector('#card-ziel').scrollIntoView({ block: 'center', behavior: 'instant' })); const b = await el.boundingBox(); let i = 0;
    for (const w of (f.t || '40,140,160,180,220,260,300').split(',')) { await t(+w); await p.screenshot({ path: `${out}/${name}-${i++}.png`, clip: { x: b.x, y: Math.max(0, b.y), width: b.width, height: Math.min(b.height, (f.h ? +f.h : 1e4)) } }); }
    return;
  }
  await el.scrollIntoViewIfNeeded(); await t(2600); log('Start', await stand());
  const kl = async s => { await p.locator(s).first().click(); await t(1500); };
  await kl('[data-act=ziel-d][data-v="2"]'); log('10 km', await stand());
  await kl('[data-act=ziel-p][data-v="t-1"]'); log('Zeit minus', await stand());
  await kl('[data-act=ziel-p][data-v="p1"]'); log('Pace plus', await stand());
  const m = await p.locator('[data-act=ziel-p][data-v="t-1"]').boundingBox(); await p.mouse.move(m.x + 20, m.y + 20); await p.mouse.down(); await t(1500); await p.mouse.up(); await t(1200); log('gehalten', await stand());
  await kl('[data-act=ziel-d][data-v="4"]'); log('Marathon', await stand());
  await kl('[data-act=ziel-d][data-v="2"]'); await kl('[data-act=ziel-b]'); await t(1500); log('Bahn', await p.evaluate(() => ({ y: scrollY, tags: [...document.querySelectorAll('[data-tag]')].map(e => e.innerText.replace(/\s+/g, ' ')) }))); if (f.bild) await p.screenshot({ path: `${out}/${name}-bahn.png` });
  await p.evaluate(() => { location.hash = '#heute'; }); await t(900); await p.evaluate(() => { location.hash = '#ausdauer'; }); await t(1500); log('zurück', { tags: await p.evaluate(() => [...document.querySelectorAll('[data-tag]')].map(e => e.innerText.replace(/\s+/g, ' '))), ...(await stand()) });
  await el.scrollIntoViewIfNeeded(); await kl('[data-act=ziel-r]'); log('Prognose', await stand());
  await p.reload(); await p.waitForFunction(() => document.querySelector('#card-ziel'), null, { timeout: 20000 }); await t(800); log('nach Neuladen', await stand());
};
