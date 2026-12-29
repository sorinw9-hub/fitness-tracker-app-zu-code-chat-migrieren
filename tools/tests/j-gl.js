// Prüft jeden einzelnen Zeichenaufruf auf GL-Fehler, während die großen Bilder verspätet eintreffen; danach Wechsel von Ansicht, Tageszeit und Thema.
// Option h=heute (Startseite), spaet=2500 (Verspätung der großen Bilder in ms), wege=kraft,ausdauer,…
module.exports = async (p, { name, f }) => {
  const spaet = +(f.spaet || 2500), t0 = Date.now(); let los = false;
  await p.route('**/b/*', async r => { if (/\/(env-|halle-|arten|scheiben|bohle|abrieb|bahn|becken|last-)/.test(r.request().url()) || los) return r.fallback(); await new Promise(q => setTimeout(q, spaet)); return r.fallback().catch(() => { }); });
  await p.addInitScript(() => {
    window.__q = .2; const L = window.__glf = { n: 0, bad: {} }, get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      const g = get.call(this, t, ...a); if (t !== 'webgl2' || !g || g.__w) return g; g.__w = 1;
      for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer', 'generateMipmap']) {
        const o = g[k].bind(g); g[k] = (...x) => {
          const v = g.getError(); if (v) { L.bad['davor ' + v] = (L.bad['davor ' + v] || 0) + 1; } o(...x); L.n++; const e = g.getError(); if (!e) return;
          let s = k + ' ' + e; if (/draw/.test(k)) {
            const pr = g.getParameter(g.CURRENT_PROGRAM), fb = g.getParameter(g.DRAW_FRAMEBUFFER_BINDING), at = fb && g.getFramebufferAttachmentParameter(g.DRAW_FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME), U = [], ac = g.getParameter(g.ACTIVE_TEXTURE), M = [];
            for (let i = 0, n = g.getProgramParameter(pr, g.ACTIVE_UNIFORMS); i < n; i++) { const u = g.getActiveUniform(pr, i); if (U.length < 5) U.push(u.name); if (![g.SAMPLER_2D].includes(u.type)) continue; for (let j = 0; j < u.size; j++) { const nm = u.size > 1 ? u.name.replace('[0]', `[${j}]`) : u.name, un = g.getUniform(pr, g.getUniformLocation(pr, nm)); g.activeTexture(g.TEXTURE0 + un); if (at && g.getParameter(g.TEXTURE_BINDING_2D) === at) M.push(nm + '@' + un); } }
            g.activeTexture(ac); s += ' | Programm ' + U.join(',') + ' | Rückkopplung ' + M.join(' ');
          }
          const y = window.__stage && window.__stage._t.info; s += y ? ` | ${y.mood} scharf ${y.sharp > 0 ? 'ja' : 'nein'}` : ''; L.bad[s] = (L.bad[s] || 0) + 1;
        };
      } return g;
    };
  });
  const rep = async w => { const r = await p.evaluate(() => { const L = window.__glf, o = { n: L.n, bad: L.bad }; L.n = 0; L.bad = {}; return o; }); const k = Object.entries(r.bad); console.log(`   ${name} ${w}: ${r.n} Aufrufe, ${k.length ? k.map(([a, b]) => b + '× ' + a).join('\n        ') : 'keine Fehler'}`); };
  await p.goto('about:blank'); await p.goto('http://app.local/#' + (f.h || 'heute'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__stage && window.__stage._t.info.ready, null, { timeout: 25000 }); await p.waitForTimeout(spaet + 1200); await rep('Laden');
  for (const w of (f.wege || 'kraft,ausdauer,koerper,heute').split(',')) { await p.evaluate(w => { location.hash = '#' + w; }, w); await p.waitForTimeout(spaet + 900); await rep('→ ' + w); if (Date.now() - t0 > 40000) break; }
  if (f.dreh) for (const w of (f.dreh === 1 ? 'heute,kraft,ausdauer,koerper' : f.dreh).split(',')) { // Drehen, solange nur die Miniatur da ist: jede Seite frisch laden
    await p.goto('about:blank'); await p.goto('http://app.local/#' + w, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__stage && window.__stage._t.info.ready, null, { timeout: 25000 }); const v = p.viewportSize();
    for (const [a, b] of [[v.height, v.width], [v.width, v.height]]) { await p.waitForTimeout(350); await p.setViewportSize({ width: a, height: b }); } await p.waitForTimeout(700); await rep('drehen ' + w); }
  if (f.zeit) for (const d of ['2026-10-20T12:30', '2026-12-27T17:30']) { await p.evaluate(d => { const S = window.__stage; S._t.now = () => new Date(d); S.theme(); }, d); await p.waitForTimeout(spaet + 700); await rep('Zeit ' + d.slice(5)); }
  los = true;
};
