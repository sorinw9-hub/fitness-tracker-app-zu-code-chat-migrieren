// Lichtmischung ausprobieren: DATEN in globalem Array V (Datei per f.v), je Eintrag {n, w:{lage:[r,g,b]|zahl}, ex, sf}
const fs = require('fs');
module.exports = async (p, { out, name, f }) => {
  const V = JSON.parse(fs.readFileSync(f.v, 'utf8')), d = f.z || '2027-02-01T21:00:00';
  await p.waitForFunction(() => window.__stage && window.__stage._t.ready, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(v => { location.hash = v; scrollTo(0, 0); }, f.seite || 'ausdauer'); await p.waitForTimeout(900);
  await p.evaluate(async d => { const S = window.__stage; S._t.now = () => new Date(d); S.theme(); for (let i = 0; i < 90 && !(S._t.ready && S._t.full && i > 6); i++) await new Promise(r => setTimeout(r, 90)); S.hold(true); S._t.settle(420); }, d);
  for (const v of V) {
    await p.evaluate(v => { const S = window.__stage, m = S._t.mo; m.__o = m.__o || { ex: m.ex, sf: m.sf, L: m.L.map(l => l.w), bl: m.bl, sat: m.sat }; m.ex = v.ex || m.__o.ex; m.sf = v.sf || m.__o.sf; m.bl = v.bl || m.__o.bl; m.sat = v.sat || m.__o.sat; m.L.forEach((l, i) => { const w = v.w && v.w[l.n]; l.w = w == null ? m.__o.L[i] : typeof w === 'number' ? [w, w, w] : w; }); S._t.q = window.__q = 1; S._t.settle(3); }, v);
    await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${name}-${v.n}.png` }); console.log('  ', v.n);
  }
};
