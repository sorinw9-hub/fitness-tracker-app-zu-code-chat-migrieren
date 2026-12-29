// Feier: seq=Zeit,Zeit… (Sekunden), big=, unit=, typ=Kennung, sub=
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  const r0 = await p.evaluate(async ([k, big, unit, sub]) => {
    const S = window.__stage, w = ms => new Promise(r => setTimeout(r, ms)); await document.fonts.ready; const t0 = performance.now(); window.__feiern(k, { bleib: 1, steht: 1, big, unit, sub, was: 'Bankdrücken', wie: 'geschätztes 1RM', dv: '+2,5 kg', d: '2026-12-27', tag: '27. Dezember 2026', html: sub + ': <b>+2,5 kg</b>' }); await w(500); const E = S.cv.getContext('webgl2'); let n = 0; while (n++ < 90 && S.ok && !(S._t.ready && S._t.full && window.__feier.z)) await w(100);
    S.hold(true); return { ms: Math.round(performance.now() - t0), err: E.getError(), info: JSON.stringify({ ok: S.ok, full: S._t.full, z: !!window.__feier.z, on: window.__feier.on }) };
  }, [f.typ || 'kraft', f.big || '117,5', f.unit || 'kg', f.sub || 'Bankdrücken, geschätztes 1RM']);
  console.log('   ' + name + ' ' + JSON.stringify(r0));
  let last = 0;
  for (const t of (f.seq || '6.5').split(',').map(Number)) {
    const e = await p.evaluate(async ([t, last]) => { const S = window.__stage, Fz = window.__feier; S._t.q = window.__q = 1; const n = Math.round((t - last) / .02); const t0 = performance.now(); for (let i = 0; i < n; i++) S._t.step(.02); const t1 = performance.now(); S._t.draw(); const g = S.cv.getContext('webgl2'); g.finish(); await new Promise(r => setTimeout(r, 900)); S._t.draw(); return { T: Fz.z && Fz.z.T, step: Math.round(t1 - t0), err: g.getError() }; }, [t, last]); last = t;
    if (e.err || f.v) console.log('   t=' + t + ' ' + JSON.stringify(e)); await p.screenshot({ path: `${out}/${name}-${String(Math.round(t * 100)).padStart(4, '0')}.png` });
  }
};
