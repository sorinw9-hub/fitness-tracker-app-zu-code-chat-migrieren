#!/bin/bash
# uhren.sh: Uhr und Tafel in allen vier Stimmungen fotografieren -> z5/U1.png (Uhr) und z5/U2.png (Tafel)
. "$(dirname "$0")/pfade.sh"; mkdir -p $S/z5; cat > $S/j-stimm.js <<'J'
let st0 = 0; module.exports = async (p, { out, name, f }) => {
  const t = ms => p.waitForTimeout(ms); await p.waitForFunction(() => document.querySelector('#fab,[data-act=new]'), null, { timeout: 20000 }); await t(500);
  const auf = v => p.evaluate(v => { const b = document.createElement('button'); b.dataset.act = 'new'; b.dataset.v = v; document.querySelector('#view').append(b); b.click(); b.remove(); }, v), licht = m => p.evaluate(async m => { const s = document.querySelector('#sheet'); s.dataset.licht = m; const one = u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; }); await Promise.all(['uhr-', 'uhr-licht-', 'schiefer-'].map(n => one(`b/${n}${m}.webp`))); }, m);
  for (const m of f.st.split(',')) {
    await t(st0 ? 0 : 3500); st0 = 1; await auf('sport'); await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(600); await licht(m); await p.locator('#sheet .qk [data-act]').nth(f.z ? +f.z : 1).click(); await t(1500); await p.locator('#sheet .dur').screenshot({ path: `${out}/${name}-${m}-uhr.png` }); await p.keyboard.press('Escape'); await t(500); await p.evaluate(() => { const b = [...document.querySelectorAll('#sheet.on button')].find(b => /verwerf/i.test(b.innerText)); if (b) b.click(); }); await t(500);
    await auf('cindy'); await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(600); await licht(m); const r = p.locator('#sheet .stepper input'); await r.nth(0).fill('17'); await r.nth(1).fill('8'); await t(2300); await p.locator('#sheet .board').screenshot({ path: `${out}/${name}-${m}-taf.png` }); await p.keyboard.press('Escape'); await t(500); await p.evaluate(() => { const b = [...document.querySelectorAll('#sheet.on button')].find(b => /verwerf/i.test(b.innerText)); if (b) b.click(); }); await t(500);
  }
};
J
(timeout 110 $T/lk.sh z5 "v1~heute~1180x820~light~nogl+dpr=2+js=$S/j-stimm.js+st=morgen,tag,abend+noshot" 2>&1 | grep "FEHLER\|js:\|mit Fehlern") & (timeout 110 $T/lk.sh z5 "v1~heute~1180x820~dark~nogl+dpr=2+js=$S/j-stimm.js+st=nacht+noshot" 2>&1 | grep "FEHLER\|js:\|mit Fehlern") & wait
python3 - <<'P'
import os
from PIL import Image
D=os.environ['S']+'/z5/'
for k,z in (('uhr','U1'),('taf','U2')):
    a=[Image.open(D+f'v1-{m}-{k}.png').convert('RGB') for m in ('morgen','tag','abend','nacht')]; w=max(i.width for i in a); h=max(i.height for i in a); o=Image.new('RGB',(2*w+10,2*h+10),(255,0,255))
    for i,im in enumerate(a): o.paste(im,((i%2)*(w+10),(i//2)*(h+10)))
    o.save(D+z+'.png'); print(z,o.size)
P
