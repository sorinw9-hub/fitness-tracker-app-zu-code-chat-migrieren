// Wandkarte: part=wahl (antippen, Übung eintragen), part=film (Abrollen als Filmstreifen), part=tab (Tabelle)
module.exports = async (p, { out, name, w, f }) => {
  const L = (...a) => console.log('   ' + a.join(' ')), k = p.locator('#card-grp'); await p.waitForSelector('#card-grp', { timeout: 20000 });
  if (f.part === 'film') {
    await p.evaluate(() => { const e = document.querySelector('#card-grp'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); }); await p.waitForFunction(() => { const e = document.querySelector('#card-grp'); return e.classList.contains('play') && !e.classList.contains('hold'); }, null, { timeout: 8000 });
    await p.evaluate(() => { window.__an = document.querySelector('#card-grp').getAnimations({ subtree: true }); window.__an.forEach(a => a.pause()); });
    for (const t of (f.t || '0,300,600,800,980,1250,1500,1800,2100,2900').split(',')) { await p.evaluate(t => window.__an.forEach(a => { a.currentTime = +t; }), t); await k.screenshot({ path: `${out}/${name}-${String(t).padStart(4, '0')}.png` }); }
    return;
  }
  await k.scrollIntoViewIfNeeded(); await p.waitForTimeout(3600);
  if (f.part === 'tab') { await p.click('#card-grp .tgl'); await p.waitForTimeout(400); await p.locator('#card-grp').screenshot({ path: `${out}/${name}.png` }); L(await p.evaluate(() => document.querySelector('#card-grp table').innerText.replace(/\s+/g, ' '))); return; }
  const d = () => p.evaluate(() => ({ t: document.querySelector('#kt-d').innerText.replace(/\s+/g, ' '), on: [...document.querySelectorAll('.kt-m[aria-pressed=true]')].map(b => b.dataset.v).join(), g: [...document.querySelectorAll('.kt-r g.on')].map(b => b.dataset.v).join() }));
  for (const g of (f.g || 'Schultern,Beine').split(',')) { await p.click(`.kt-m[data-v="${g}"]`); await p.waitForTimeout(600); L(JSON.stringify(await d())); await k.screenshot({ path: `${out}/${name}-${g.replace('ü', 'ue')}.png` }); }
  // Muskel selbst antippen: Mitte des linken Brustmuskels
  await p.evaluate(() => document.querySelector('.kt-r').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(500);
  const pt = await p.evaluate(() => { const r = document.querySelector('.kt-r').getBoundingClientRect(), z = r.width / 1000; return [r.left + 205 * z, r.top + 235 * z]; }); await p.mouse.click(...pt); await p.waitForTimeout(500); L('Brust angetippt', JSON.stringify(await d()));
  // Überdeckungen: Beschriftung gegen Figur und Blattrand
  L('Lage', JSON.stringify(await p.evaluate(() => { const v = document.querySelector('.kt-v').getBoundingClientRect(), o = []; for (const b of document.querySelectorAll('.kt-m')) { const r = b.getBoundingClientRect(); if (r.left < v.left + 8 || r.right > v.right - 8) o.push(b.dataset.v + ' am Rand'); for (const c of b.children) if (c.scrollWidth > b.clientWidth + 1) o.push(b.dataset.v + ' läuft über'); } return o; })));
  const n = await p.evaluate(() => { const b = document.querySelector('.kt-c'); return b ? [b.textContent, b.getBoundingClientRect().height] : null; }); L('Knopf', JSON.stringify(n));
  if (n) { await p.click('.kt-c'); await p.waitForTimeout(900); L('Blatt', JSON.stringify(await p.evaluate(() => ({ offen: document.querySelector('#sheet').className, titel: document.querySelector('#sh-title')?.textContent, ueb: [...document.querySelectorAll('#sh-body .exc')].map(x => x.innerText.replace(/\s+/g, ' ').slice(0, 60)) })))); await p.screenshot({ path: `${out}/${name}-blatt.png` }); }
};
