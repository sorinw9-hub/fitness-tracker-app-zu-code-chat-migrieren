// Bild einer Karte: el=#card-ekm (mehrere mit |), v=<Artname> wählt vorher die Trainingsart, warte=ms, rand=px; meldet Text, der breiter ist als sein Kasten
const path = require('path');
module.exports = async (p, { out, name, f, h }) => {
  if (f.v) { await p.evaluate(v => { const b = [...document.querySelectorAll('[data-act=end]')].find(x => x.textContent.includes(v)); if (b) b.click(); }, f.v); await p.waitForTimeout(500); }
  for (const [i, s] of (f.el || '#card-ekm').split('|').entries()) {
    const e = await p.$(s); if (!e) { console.log(name, 'fehlt', s); continue; }
    await p.evaluate(([s, h]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); window.scrollBy(0, r.top - Math.max(8, (h - r.height) / 2)); }, [s, h]);
    await p.waitForTimeout(+(f.warte || 4200)); await p.evaluate(() => window.__stage && window.__stage.hold && window.__stage.hold(true));
    const m = await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), z = []; for (const q of e.querySelectorAll('*')) { if (q.children.length || !q.textContent.trim() || q.closest('svg')) continue; const g = document.createRange(); g.selectNodeContents(q); const a = g.getBoundingClientRect(), b = q.getBoundingClientRect(); if (a.width > b.width + 1.5 && b.width > 0) z.push(q.className + ' „' + q.textContent.slice(0, 24) + '“ ' + a.width.toFixed(0) + '>' + b.width.toFixed(0)); if (a.right > r.right + 1 || a.left < r.left - 1) z.push('ragt aus der Karte: ' + q.className + ' „' + q.textContent.slice(0, 24) + '“'); } return { b: r.width.toFixed(0), h: r.height.toFixed(0), z: z.slice(0, 8) }; }, s);
    console.log(name, s, m.b + '×' + m.h, m.z.length ? m.z.join(' | ') : 'passt');
    const b = await e.boundingBox(), r = +(f.rand || 0), v = p.viewportSize(); await p.screenshot({ path: path.join(out, `${name}-${i}.png`), clip: { x: Math.max(0, b.x - r), y: Math.max(0, b.y - r), width: Math.min(v.width, b.width + 2 * r), height: Math.min(v.height - Math.max(0, b.y - r), b.height + 2 * r) } });
  }
};
