// Kreidetafel (Score-Arten): leer und mit Runden; rd=17 rp=8, danach Körperwerte-Blatt
module.exports = async (p, { out, name, f }) => {
  const t = ms => p.waitForTimeout(ms), log = (k, v) => console.log('   ', name, k, JSON.stringify(v));
  await p.waitForFunction(() => document.querySelector('#fab,[data-act=new]'), null, { timeout: 20000 }); await t(500);
  const auf = async a => { await p.evaluate(v => { const b = document.createElement('button'); b.dataset.act = v === 'body' ? 'new-body' : 'new'; b.dataset.v = v; document.querySelector('#view').append(b); b.click(); b.remove(); }, a); await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(1400); };
  await auf('cindy'); await p.screenshot({ path: `${out}/${name}-leer.png` });
  await p.locator('#sheet input[data-f=rd]').fill(f.rd || '17'); if (await p.locator('#sheet input[data-f=rp]').count()) await p.locator('#sheet input[data-f=rp]').fill(f.rp || '8'); await t(1500);
  await p.screenshot({ path: `${out}/${name}-voll.png` }); log('Tafel', await p.evaluate(() => document.querySelector('.board').innerText.replace(/\s+/g, ' ')));
  await p.keyboard.press('Escape'); await t(600); const nochmal = await p.evaluate(() => { const b = [...document.querySelectorAll('#sheet.on button')].find(b => /verwerf/i.test(b.innerText)); if (b) b.click(); return !!b; }); if (nochmal) await t(600);
  await auf('body'); await p.screenshot({ path: `${out}/${name}-koerper.png` });
};
