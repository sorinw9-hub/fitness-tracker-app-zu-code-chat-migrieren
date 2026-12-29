// Eingabe-Blatt je Trainingsart fotografieren: arten=kraft,lauf,cindy  (tief=1: auch ganz nach unten gescrollt)
module.exports = async (p, { out, name, f }) => {
  const t = ms => p.waitForTimeout(ms), log = (k, v) => console.log('   ', name, k, JSON.stringify(v));
  await p.waitForFunction(() => document.querySelector('#fab,[data-act=new]'), null, { timeout: 20000 }); await t(600);
  for (const a of (f.arten || 'kraft').split(',')) {
    await p.evaluate(v => { const b = document.createElement('button'); b.dataset.act = 'new'; if (v !== 'ohne') b.dataset.v = v; document.querySelector('#view').append(b); b.click(); b.remove(); }, a);
    await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(1500);
    log(a, await p.evaluate(() => { const s = document.querySelector('#sheet'), b = s.querySelector('.sb,.sheet-b,form') || s; return { titel: s.querySelector('h2')?.innerText, h: s.scrollHeight, k: b.className, bh: b.scrollHeight, bc: b.clientHeight }; }));
    await p.screenshot({ path: `${out}/${name}-${a}.png` });
    if (f.tief) { await p.evaluate(() => { const s = document.querySelector('#sheet'); for (const e of [s, ...s.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 9999; }); await t(500); await p.screenshot({ path: `${out}/${name}-${a}-u.png` }); }
    await p.keyboard.press('Escape'); await t(700);
    const zu = await p.evaluate(() => !document.querySelector('#sheet.on')); if (!zu) { log('noch offen', await p.evaluate(() => document.querySelector('#sheet').innerText.slice(0, 200))); break; }
  }
};
