// Ausgeruhte Standbilder der Bühne in voller Auflösung: seiten=a,b  z=ISO-Zeit;ISO-Zeit  -> name-<seite>-<n>.png
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__stage && window.__stage._t.ready, null, { timeout: 30000 }).catch(() => {});
  const Z = String(f.z || '').split(',').filter(Boolean); if (!Z.length) Z.push('');
  for (const v of (f.seiten || 'heute').split(',')) {
    await p.evaluate(v => { const S = window.__stage; S.hold(false); location.hash = v; scrollTo(0, 0); }, v); await p.waitForTimeout(900);
    for (let k = 0; k < Z.length; k++) {
      const t0 = Date.now(), i = await p.evaluate(async d => { const S = window.__stage; S.hold(false); if (d) { S._t.now = () => new Date(d); S.theme(); } window.__q = .22; for (let i = 0; i < 80 && !(S._t.ready && S._t.full && i > 6); i++) await new Promise(r => setTimeout(r, 90)); S.hold(true); S._t.q = window.__q = 1; S._t.settle(420); const o = S._t.info; return { full: o.fullOk, mood: o.mood, w: o.w }; }, Z[k]);
      await p.waitForTimeout(+(f.nach || 3800)); await p.screenshot({ path: `${out}/${name}-${v}-${k}.png` }); console.log('   ', name, v, k, JSON.stringify(i), Date.now() - t0, 'ms');
    }
  }
};
