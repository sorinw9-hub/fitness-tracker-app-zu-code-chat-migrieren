// Rückblick: seq=1:9,2:9 (Kapitel:Zeit), from=N (Kapitel davor), key=2026 oder 2026-12
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__rueck && !document.querySelector('.stage.boot'), null, { timeout: 25000 });
  const key = f.key || '2026';
  await p.evaluate(k => { window.__rueck.open(k); }, key);
  await p.waitForFunction(() => window.__rueck._t.i >= 0, null, { timeout: 8000 });
  const ids = await p.evaluate(() => window.__rueck._t.list.map(c => c.id)); console.log('   Kapitel: ' + ids.join(' '));
  for (const s of (f.seq || ids.map((_, i) => i + ':9').join(',')).split(',')) {
    let [a, t] = s.split(':'); const i = isNaN(a) ? ids.indexOf(a) : +a; if (i < 0) { console.log('   fehlt: ' + a); continue; }
    const r = await p.evaluate(async ([i, t, from]) => {
      const R = window.__rueck, S = window.__stage, T = R._t, w = ms => new Promise(r => setTimeout(r, ms)); T.t = 0;
      if (from != null) { T.go(+from); T.t = 30; if (!T.list[+from].hall) S._t.draw(); }
      T.go(i); T.t = t; const hall = !!T.list[i].hall; if (hall) { for (let k = 0; k < 120 && !(S._t.ready && S._t.full); k++) await w(100); }
      window.__q = 0; S._t.q = 1; const t0 = performance.now(); if (hall) { S.hold(true); S._t.settle(300); S._t.draw(); } else { S.hold(true); S._t.settle(2); S._t.draw(); } await w(hall ? 2600 : 1700); S._t.draw(); const g = S.cv.getContext('webgl2'); return { ms: Math.round(performance.now() - t0), err: g ? g.getError() : 'kein GL' };
    }, [i, +(t || 9), f.from ?? null]);
    await p.screenshot({ path: `${out}/${name}-${String(i).padStart(2, '0')}${f.many ? '-' + String(Math.round(t * 100)).padStart(4, '0') : ''}.png` }); if (r.err) console.log('   GL-Fehler ' + r.err + ' in ' + ids[i]);
    await p.evaluate(() => { window.__stage.hold(false); window.__q = .22; window.__stage._t.q = .22; });
  }
};
