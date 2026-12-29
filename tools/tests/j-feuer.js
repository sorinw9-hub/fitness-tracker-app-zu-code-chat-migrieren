// Feuerwerk: Bildfolge in Schritten von dt Sekunden; f.z Zeitpunkt, f.n Bilder, f.seite
module.exports = async (p, { out, name, f }) => {
  const d = f.z || '2026-12-31T22:00:00', n = +(f.n || 6), dt = +(f.dt || .5);
  await p.waitForFunction(() => window.__stage && window.__stage._t.ready, null, { timeout: 30000 }).catch(() => {});
  await p.evaluate(v => { location.hash = v; scrollTo(0, 0); }, f.seite || 'ausdauer'); await p.waitForTimeout(900);
  await p.evaluate(async d => { const S = window.__stage; S._t.now = () => new Date(d); S.theme(); for (let i = 0; i < 90 && !(S._t.ready && S._t.full && i > 6); i++) await new Promise(r => setTimeout(r, 90)); S.hold(true); S._t.q = 1; S._t.settle(420); }, d);
  for (let k = 0; k < n; k++) { await p.evaluate(dt => { window.__stage._t.q = 1; window.__stage._t.settle(Math.round(dt / .02)); }, dt); await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${name}-${k}.png` }); }
};
