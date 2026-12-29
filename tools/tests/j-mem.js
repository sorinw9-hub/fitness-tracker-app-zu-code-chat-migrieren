// Grafikspeicher je Ansicht: zählt Texturen und Puffer beim Rundgang durch alle Reiter (dpr=2, q=1 wie auf dem iPad)
module.exports = async (p, { name, f }) => {
  await p.context().addInitScript(() => {
    const C = WebGL2RenderingContext.prototype, B = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x822D: 2, 0x822F: 4, 0x8229: 1, 0x822B: 2, 0x1908: 4, 0x1903: 1, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8C3A: 4, 0x8CAC: 4, 0x822E: 4, 0x8814: 16 }, M = window.__mem = new Map();
    const wrap = (n, fn) => { const o = C[n]; C[n] = function (...a) { const r = o.apply(this, a); try { fn.call(this, a, r); } catch (e) { } return r; }; };
    const tex = (g, t) => g.getParameter(t === g.TEXTURE_2D_ARRAY ? g.TEXTURE_BINDING_2D_ARRAY : g.TEXTURE_BINDING_2D);
    wrap('texImage2D', function (a) { if (a[1] !== 0) return; const [w, h] = a.length >= 9 ? [a[3], a[4]] : [a[5].width || a[5].videoWidth, a[5].height]; M.set(tex(this, a[0]), { b: w * h * (B[a[2]] || 4), w, h, k: 'T' }); });
    wrap('texStorage2D', function (a) { let b = 0, w = a[3], h = a[4]; for (let i = 0; i < a[1]; i++) { b += w * h * (B[a[2]] || 4); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } M.set(tex(this, a[0]), { b, w: a[3], h: a[4], k: 'T' }); });
    wrap('texStorage3D', function (a) { M.set(tex(this, a[0]), { b: a[3] * a[4] * a[5] * (B[a[2]] || 4) * (a[1] > 1 ? 1.333 : 1), w: a[3], h: a[4], k: 'T' }); });
    wrap('texImage3D', function (a) { if (!a[1]) M.set(tex(this, a[0]), { b: a[3] * a[4] * a[5] * (B[a[2]] || 4), w: a[3], h: a[4], k: 'T' }); });
    wrap('generateMipmap', function (a) { const e = M.get(tex(this, a[0])); if (e && !e.m) { e.m = 1; e.b *= 1.333; } });
    wrap('renderbufferStorage', function (a) { M.set(this.getParameter(this.RENDERBUFFER_BINDING), { b: a[2] * a[3] * (B[a[1]] || 4), w: a[2], h: a[3], k: 'R' }); });
    wrap('renderbufferStorageMultisample', function (a) { M.set(this.getParameter(this.RENDERBUFFER_BINDING), { b: a[1] * a[3] * a[4] * (B[a[2]] || 4), w: a[3], h: a[4], k: 'M' + a[1] }); });
    for (const n of ['deleteTexture', 'deleteRenderbuffer']) wrap(n, function (a) { M.delete(a[0]); });
  });
  await p.goto('about:blank'); await p.goto('http://app.local/#heute', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot') && window.__stage._t.ready, null, { timeout: 25000 });
  const mb = n => p.evaluate(async n => { const S = window.__stage; for (let i = 0; i < 50 && !S._t.full; i++) await new Promise(r => setTimeout(r, 100)); S._t.q = window.__q = 1; S._t.draw(); S._t.q = window.__q = .22; let t = 0, r = 0, m = 0, big = []; for (const e of window.__mem.values()) { t += e.b; if (e.k !== 'T') m += e.b; big.push(e); } big.sort((a, b) => b.b - a.b); return `${n.padEnd(10)} gesamt ${Math.round(t / 1048576)} MB, davon Tiefe/MSAA ${Math.round(m / 1048576)}, Stücke ${big.length}, größte: ${big.slice(0, 7).map(e => `${e.k} ${e.w}x${e.h} ${Math.round(e.b / 1048576)}`).join(' | ')}`; }, n);
  console.log('   ' + await mb('heute'));
  for (const h of (f.tour || 'kraft,ausdauer,koerper,art-schwimmen,heute').split(',')) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(700); await p.waitForFunction(() => window.__stage._t.ready, null, { timeout: 9000 }).catch(() => {}); console.log('   ' + await mb(h)); }
  if (f.feier) { await p.evaluate(() => window.__feiern('kraft', { bleib: 1, steht: 1, big: '117,5', unit: 'kg', sub: 'x', was: 'x', wie: '', dv: '', d: '2026-12-27', tag: 'x' })); await p.waitForFunction(() => window.__feier.z && window.__feier.z.T > .5, null, { timeout: 9000 }); console.log('   ' + await mb('feier')); await p.evaluate(() => window.__feier.close()); await p.waitForTimeout(600); console.log('   ' + await mb('danach')); }
};
