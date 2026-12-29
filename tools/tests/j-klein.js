// Bühne auf Winzmaße drücken und ein Bild absichtlich scheitern lassen: darf nicht anhalten. fehler=N: so viele Bilder scheitern
module.exports = async (p, { name, f }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  const r = await p.evaluate(async n => {
    const S = window.__stage, w = ms => new Promise(r => setTimeout(r, ms)), slot = S.cv.parentElement, L = []; S._t.q = window.__q = .3; const g = S.cv.getContext('webgl2'); let k = 0; const da = g.drawArrays; g.drawArrays = function () { k++; return da.apply(this, arguments); };
    for (const [b, h] of [[300, 26], [30, 300], [40, 40], [1, 1], [0, 0], [25, 25]]) { slot.style.cssText = `width:${b}px;height:${h}px;min-height:0;position:absolute;inset:auto`; await w(240); L.push([b, h, S.cv.width, S.cv.height]); }
    slot.style.cssText = ''; await w(400); k = 0; await w(500); const nach = k; let z = 0;
    if (n) { const bf = g.useProgram; let i = 0; g.useProgram = function () { if (i++ < n) { throw new Error('absichtlich'); } return bf.apply(this, arguments); }; S.wake && S.wake(); await w(2500); g.useProgram = bf; await w(500); k = 0; await w(500); z = k; }
    return { L, nach, cv: [S.cv.width, S.cv.height], nachFehler: z, svg: !!document.querySelector('.stage .nogl, .nogl'), err: g.getError() };
  }, +(f.fehler || 0));
  console.log('   ' + name + ' ' + JSON.stringify(r));
};
