// Auftritt der Stecktafel als Filmstreifen (braucht clock): js=…+clock  Optionen: zt=0,200,400,… (ms), z=Uhrzeit, was=auftritt|heben|licht
const { execFileSync } = require('child_process');
module.exports = async (p, { out, name, f }) => {
  const ro = ms => p.clock.runFor(ms), w = ms => p.waitForTimeout(ms), T = (f.zt || '60,350,650,950,1250,1600,2000,2700').split(',').map(Number), L = [];
  await p.evaluate(z => { __stage.hold(true); if (z) { __stage._t.now = () => new Date(z); __stage.theme(); } }, f.z || ''); await p.evaluate(() => document.querySelector('#card-cal').scrollIntoView({ block: 'center' })); await w(400);
  const c = await p.$('#card-cal'); let t = 0;
  if (f.was === 'heben' || f.was === 'licht') { await p.evaluate(() => { const T = __steck._t; T.ein = null; T.C.ein = false; __steck.wach(); }); await ro(400); }
  const s = await p.$('#f-cal svg'), q = await s.boundingBox(); if (f.was === 'heben') await p.mouse.move(q.x + q.width * .86, q.y + q.height * .36);
  for (const z of T) {
    while (t < z) { await ro(16); t += 16; } if (f.was === 'heben' && z > T[3]) await p.mouse.move(q.x + q.width * (.86 - .2 * (z - T[3]) / 600), q.y + q.height * .36);
    const n = `${out}/${name}-${L.length}.png`; await c.screenshot({ path: n }); L.push(n);
  }
  execFileSync('python3', ['-c', `
from PIL import Image
import sys
a=[Image.open(x).convert('RGB') for x in sys.argv[2:]]; w,h=a[0].size; k=2; r=(len(a)+k-1)//k; s=900/w; W,H=900,round(h*s); o=Image.new('RGB',(k*(W+8),r*(H+8)),(90,90,90))
for i,x in enumerate(a): o.paste(x.resize((W,H),Image.LANCZOS),((i%k)*(W+8),(i//k)*(H+8)))
o.save(sys.argv[1]); print(o.size)`, `${out}/${name}-film.png`, ...L]);
};
