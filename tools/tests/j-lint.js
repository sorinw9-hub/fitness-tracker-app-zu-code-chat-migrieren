// Satzprüfung über alle Seiten: umbrechende Wörter, gekürzte, zu enge, zu kleine, übereinanderliegende Texte, seitliches Scrollen, kleine Tippflächen
module.exports = async (p, { out, name, f }) => {
  await p.waitForFunction(() => window.__feiern && !document.querySelector('.stage.boot'), null, { timeout: 25000 });
  const R = (f.seiten || 'heute,kraft,ausdauer,koerper,verlauf,einstellungen,art-kraft,art-lauf,art-schwimmen,art-cindy,art-judo').split(',');
  for (const h of R) {
    if (h.startsWith('+')) { // Eingabe-Blatt einer Art: +lauf, +cindy, +__body
      await p.evaluate(v => { window.__wurzel = '#sheet .sheet'; const b = document.createElement('button'); b.dataset.act = 'new'; if (v !== '__body') b.dataset.v = v; document.querySelector('#view').append(b); b.click(); b.remove(); }, h.slice(1)); await p.waitForTimeout(900);
      if (h === '+__body') { await p.evaluate(() => document.querySelector('#sheet .typesel [data-v=__body]').click()); } await p.waitForTimeout(1500);
    } else { await p.evaluate(h => { window.__wurzel = null; location.hash = h; }, h); await p.waitForTimeout(1500); }
    const r = await p.evaluate(async () => {
      const o = [], W = innerWidth, sicht = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .4) return false; } return true; };
      scrollTo(0, 0); if (document.documentElement.scrollWidth > W + 1) o.push('SEITLICH ' + document.documentElement.scrollWidth);
      const T = []; const main = document.querySelector(window.__wurzel || 'main'); const it = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n;
      while (n = it.nextNode()) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !e || /^(SCRIPT|STYLE|TITLE|OPTION)$/i.test(e.tagName) || !sicht(e) || e.closest('.sr,.vh,[aria-hidden=true].x')) continue;
        const g = document.createRange(); g.selectNodeContents(n); let q = [...g.getClientRects()].filter(b => b.width > .5 && b.height > .5).map(b => ({ left: b.left, right: b.right, top: b.top, bottom: b.bottom }));
        for (let x = e; x && x !== main; x = x.parentElement) { const d = getComputedStyle(x); if (d.overflowX === 'visible' && d.overflowY === 'visible' && d.clipPath === 'none') continue; const k = x.getBoundingClientRect(); q = q.map(b => ({ left: Math.max(b.left, k.left), right: Math.min(b.right, k.right), top: Math.max(b.top, k.top), bottom: Math.min(b.bottom, k.bottom) })).filter(b => b.right - b.left > 1.5 && b.bottom - b.top > 1.5); if (!q.length) break; }
        if (!q.length) continue; const c = getComputedStyle(e), svg = !!e.ownerSVGElement; let fs = parseFloat(c.fontSize); if (svg) { const m = e.getScreenCTM && e.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); }
        const ls = parseFloat(c.letterSpacing) || 0, k = t.replace(/\s+/g, ' ').slice(0, 26); if (ls < -.075 * parseFloat(c.fontSize)) o.push(`eng „${k}“ ${ls}/${c.fontSize}`); if (fs < 12.8) o.push(`klein „${k}“ ${fs.toFixed(1)}`);
        if (!svg) { const wo = t.split(/\s+/); if (wo.length === 1 && t.length > 3 && !/[-\u00ad–\/]/.test(t) && new Set(q.map(b => Math.round(b.top))).size > 1) o.push(`bricht „${k}“`); let x = e; for (let i = 0; i < 2 && x; i++, x = x.parentElement) { const d = getComputedStyle(x); if (d.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1) { o.push(`gekürzt „${k}“`); break; } } }
        const B = q.reduce((a, b) => ({ l: Math.min(a.l, b.left), r: Math.max(a.r, b.right), t: Math.min(a.t, b.top), b: Math.max(a.b, b.bottom) }), { l: 1e9, r: -1e9, t: 1e9, b: -1e9 });
        const cl = e.closest('.typesel,.chips,.seg,.hscroll,[data-hs],.dock,.stage') || null; if ((B.r > W + 1 || B.l < -1) && !cl && !(e.closest('[style*="overflow"]'))) { let sc = false; for (let x = e; x && x !== main; x = x.parentElement) { const d = getComputedStyle(x); if (/auto|scroll|clip|hidden/.test(d.overflowX)) { sc = true; break; } } if (!sc) o.push(`ragt raus „${k}“ ${B.l | 0}…${B.r | 0}`); }
        const pad = (B.b - B.t) * .22; T.push({ e, k, l: B.l, r: B.r, t: B.t + pad, b: B.b - pad, z: e.closest('.stage') ? 1 : 0 }); }
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (a.z !== b.z || a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 2 && h > 2) o.push(`übereinander „${a.k}“ / „${b.k}“ ${w.toFixed(0)}×${h.toFixed(0)}`); }
      for (const b of main.querySelectorAll('button,a[href],select,input:not([type=hidden])')) { if (!sicht(b)) continue; const r = b.getBoundingClientRect(); if (!r.width || b.closest('label')) continue; const a = getComputedStyle(b, '::after'), be = getComputedStyle(b, '::before'), gr = [a, be].some(s => s.content !== 'none' && s.position === 'absolute' && (parseFloat(s.height) >= 43 || parseFloat(s.top) < -3)); if (Math.min(r.width, r.height) < 39.5 && !gr) o.push(`tippfläche ${r.width | 0}×${r.height | 0} „${(b.getAttribute('aria-label') || b.textContent).trim().slice(0, 24)}“`); }
      const z = {}; for (const s of o) z[s] = (z[s] || 0) + 1; return Object.entries(z).map(([s, n]) => n > 1 ? `${s} (${n}×)` : s);
    });
    if (h.startsWith('+')) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
    console.log(`   ${h}: ${r.length ? r.slice(0, 12).join(' | ') + (r.length > 12 ? ` … +${r.length - 12}` : '') : 'ok'}`);
  }
};
