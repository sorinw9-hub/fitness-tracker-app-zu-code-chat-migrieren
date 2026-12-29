// Zählt je Shader-Programm die Texturen und Uniform-Vektoren: iPad/iPhone erlauben 16 Texturen im Fragment-Shader
module.exports = async (p, { name }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  const r = await p.evaluate(async () => {
    const g = window.__stage.cv.getContext('webgl2'), S = window.__stage, w = ms => new Promise(r => setTimeout(r, ms)), out = [];
    window.__feiern('kraft', { bleib: 1, steht: 1, big: '117,5', unit: 'kg', sub: 'x', was: 'x', wie: '', dv: '', d: '2026-12-27', tag: 'x' }); await w(3500); window.__feier.close();
    for (const h of ['kraft', 'ausdauer', 'koerper', 'art-schwimmen', 'heute']) { location.hash = h; await w(1300); }
    window.__rueck.open('2026'); await w(1500); for (let i = 0; i < window.__rueck._t.list.length; i++) { window.__rueck._t.go(i); await w(350); } window.__rueck.close(); await w(400);
    return { max: g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS), fu: g.getParameter(g.MAX_FRAGMENT_UNIFORM_VECTORS), va: g.getParameter(g.MAX_VARYING_VECTORS), P: window.__progs.map(([q, fs]) => { if (!g.getProgramParameter(q, g.LINK_STATUS)) return { fehler: 1 }; const n = g.getProgramParameter(q, g.ACTIVE_UNIFORMS); let t = 0, u = 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(q, i); if ([g.SAMPLER_2D, g.SAMPLER_2D_ARRAY, g.SAMPLER_CUBE, g.SAMPLER_3D].includes(a.type)) t += a.size; else u += a.size * ({ [g.FLOAT_MAT4]: 4, [g.FLOAT_MAT3]: 3 }[a.type] || 1); } return { t, u, k: fs }; }) };
  });
  if (r.P.some(x => x.fehler)) console.log('   Programme mit Fehler: ' + r.P.filter(x => x.fehler).length); const b = r.P.filter(x => x.t > 16).length; console.log(`   ${r.P.length} Programme, ${b} über 16 Texturen`); console.log('   Grenze hier: ' + r.max + ' Texturen, ' + r.fu + ' Uniforms'); for (const x of r.P.sort((a, b) => b.t - a.t).slice(0, 5)) console.log('   ' + (x.t > 16 ? 'ZU VIEL ' : 'ok      ') + JSON.stringify(x));
};
