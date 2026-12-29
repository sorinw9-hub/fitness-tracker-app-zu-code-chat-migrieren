// ---------- Diagramme (SVG von Hand, in echter Pixelgröße): Werte sind Scheiben, Zeit läuft über Linien ----------
let FIGS = [], ROS = [];
function fig(id, h, fn, opt = {}) { FIGS.push({ id, fn, opt }); return `<div class="fig${opt.auto ? ' auto' : ''}" id="${id}" data-play="play" style="${opt.auto ? 'height' : 'min-height'}:${h}px"></div>`; }
function mountFigs() {
  for (const o of ROS) o.disconnect(); ROS = [];
  for (const f of FIGS) {
    const el = document.getElementById(f.id); if (!el) continue;
    let lw = -1, lh = -1;
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (W === lw && (f.opt.auto || H === lh)) return; lw = W; lh = H; if (W < 40) return;
      try { f.fn(el, W, H); } catch (e) { console.error(e); el.innerHTML = '<p class="muted">Diagramm konnte nicht gezeichnet werden.</p>'; }
    };
    const ro = new ResizeObserver(draw); ro.observe(el); ROS.push(ro); draw();
  }
  FIGS = [];
}

// ----- Tooltip -----
const Tip = {
  el: null, owner: null,
  show(html, cx, cy, owner) {
    const el = this.el || (this.el = $('#tip')); this.owner = owner;
    el.innerHTML = html; el.hidden = false;
    const r = el.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    let x = cx + 16, y = cy - r.height - 16;
    if (x + r.width > vw - 8) x = cx - r.width - 16;
    if (x < 8) x = 8; if (y < 8) y = cy + 22; if (y + r.height > vh - 8) y = vh - r.height - 8;
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  },
  hide(owner) { if (owner && owner !== this.owner) return; if (this.el) this.el.hidden = true; this.owner = null; },
};
document.addEventListener('pointerdown', e => { if (!e.target.closest('.fig')) Tip.hide(); }, { passive: true });
window.addEventListener('scroll', () => Tip.hide(), { passive: true });
const tipRow = (color, val, name, line) => `<div class="tr"><i class="${line ? 'lk' : 'sq'}" style="background:${color}"></i><b>${esc(val)}</b><span>${esc(name)}</span></div>`;
const tipHead = t => `<div class="tth">${esc(t)}</div>`;

// ----- Skalen und Achsen -----
function nice(min, max, n = 5) {
  if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
  if (min === max) { const d = Math.abs(min) * 0.05 || 1; min -= d; max += d; }
  const raw = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  const step = (f > 5 ? 10 : f > 2.5 ? 5 : f > 2 ? 2.5 : f > 1 ? 2 : 1) * mag;
  const lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
  const ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(8));
  return { lo, hi, step, ticks };
}
const stellen = st => { let d = 0; while (d < 3 && Math.abs(st * 10 ** d - Math.round(st * 10 ** d)) > 1e-6) d++; return d; }; // Nachkommastellen, die eine Teilung braucht (2,5 zeigt 87,5 statt 88)
function dateTicks(x0, x1, W) {
  const span = x1 - x0, out = [];
  const maxN = Math.max(2, Math.floor(W / 74));
  const add = (s, label) => { const x = dnum(s); if (x >= x0 && x <= x1) out.push({ x, label }); };
  if (span <= 50) {
    let w = weekStart(fromDnum(x0)); if (dnum(w) < x0) w = addDays(w, 7);
    while (dnum(w) <= x1) { add(w, fDate(w)); w = addDays(w, 7); }
  } else {
    const stepM = span <= 230 ? 1 : span <= 500 ? 2 : span <= 1000 ? 3 : 12;
    let m = monthStart(fromDnum(x0)); if (dnum(m) < x0) m = addMonths(m, 1);
    if (stepM === 12) while (m.slice(5, 7) !== '01') m = addMonths(m, 1);
    else while ((pd(m).getMonth()) % stepM) m = addMonths(m, 1);
    while (dnum(m) <= x1) { const mo = pd(m).getMonth(); add(m, stepM === 12 ? m.slice(0, 4) : (mo === 0 ? m.slice(0, 4) : MON[mo])); m = addMonths(m, stepM); }
  }
  if (out.length > maxN) { const k = Math.ceil(out.length / maxN); return out.filter((_, i) => i % k === 0); }
  return out;
}
const textW = (s, px = 13) => String(s).length * px * 0.57 + 2;
// monotone kubische Interpolation (Fritsch-Carlson): weich, ohne über die Daten hinauszuschießen
function smoothPath(P) {
  const n = P.length; if (n < 2) return n ? `M${P[0][0]},${P[0][1]}` : '';
  if (n === 2) return `M${P[0][0]},${P[0][1]}L${P[1][0]},${P[1][1]}`;
  const dx = [], dy = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; dy[i] = P[i + 1][1] - P[i][1]; m[i] = dx[i] ? dy[i] / dx[i] : 0; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!m[i]) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
  const f = v => +v.toFixed(2);
  let d = `M${f(P[0][0])},${f(P[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${f(P[i][0] + h)},${f(P[i][1] + t[i] * h)} ${f(P[i + 1][0] - h)},${f(P[i + 1][1] - t[i + 1] * h)} ${f(P[i + 1][0])},${f(P[i + 1][1])}`; }
  return d;
}
let _gid = 0;
const gradDef = (id, color, top = .3) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:${top}"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></linearGradient>`;
// runde Scheibe als Datenpunkt: Rille ab 9 px, Loch ab 4 px Radius
const disc = (x, y, r, color, cls = 'pt', i = 0) => `<g class="${cls}" style="--i:${i}"><circle cx="${x}" cy="${y}" r="${r}" style="fill:${color}"/>${r >= 9 ? `<circle cx="${x}" cy="${y}" r="${(r * .66).toFixed(1)}" class="pr1" stroke-width="${(r * .1).toFixed(1)}"/><circle cx="${x}" cy="${y}" r="${(r * .75).toFixed(1)}" class="pr2" stroke-width="${(r * .06).toFixed(1)}"/>` : ''}${r >= 4 ? `<circle cx="${x}" cy="${y}" r="${(r * (r >= 9 ? .2 : .3)).toFixed(1)}" class="ph"/>` : ''}</g>`;

// Scheibe aus dem Foto-Bogen b/scheiben.webp (9 Farben x 2: glatt, mit Nabe); der Kreis darunter trägt, bis das Bild da ist
const foto = (x, y, r, color, hub = 1) => { const k = +((/--c(\d)/.exec(color) || [0, 8])[1]), q = +(r * 1.08).toFixed(2); return `<circle cx="${x}" cy="${+(y + r * .16).toFixed(1)}" r="${+(r * 1.12).toFixed(1)}" fill="url(#psh)"/><circle cx="${x}" cy="${y}" r="${+(r - .6).toFixed(1)}" style="fill:${color}"/><svg class="pfoto" x="${+(x - q).toFixed(2)}" y="${+(y - q).toFixed(2)}" width="${2 * q}" height="${2 * q}" viewBox="${k * 216} ${hub ? 216 : 0} 216 216"><image href="b/scheiben.webp" width="1944" height="432"/></svg>`; };

// ----- Zeitdiagramm: weiche Linien, Flächen, Punkte über Datum -----
// cfg: {x0,x1, series:[{name,color,line,smooth,area,dots,r,pts:[{x,y,tip}],width,step,end,dim}], yFmt, num, yZero, invert, refs:[{y,label}], hover:'x'|'xy', title}
function timeChart(el, W, H, cfg) {
  const all = cfg.series.flatMap(s => s.pts.map(p => p.y)).concat((cfg.refs || []).map(r => r.y)).filter(v => v != null && isFinite(v));
  if (!all.length) { el.innerHTML = ''; return; }
  let mn = Math.min(...all), mx = Math.max(...all);
  if (cfg.yZero) mn = Math.min(0, mn);
  const padv = (mx - mn) * 0.1 || Math.abs(mx) * 0.03 || 1; if (!cfg.yZero) mn -= padv; mx += padv;
  let sc = nice(mn, mx, H < 200 ? 3 : 4);
  if (cfg.intY && sc.step < 1) { const lo = Math.floor(mn), hi = Math.max(lo + 1, Math.ceil(mx)); sc = { lo, hi, step: 1, ticks: Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) }; }
  const yF = cfg.yFmt || (v => fmtA(v, 1));
  const eF = p => cfg.endFmt ? cfg.endFmt(p) : yF(p.y);
  const dec = stellen(sc.step);
  const tF = cfg.num ? (v => fmtA(v, dec)) : yF;
  const ml = Math.max(...sc.ticks.map(t => textW(tF(t)))) + 12;
  const endLab = cfg.series.find(s => s.end && s.pts.length);
  const refs = cfg.refs || [];
  const mr = Math.max(16, endLab ? textW(eF(endLab.pts[endLab.pts.length - 1]), 17) + 24 : 0, ...refs.map(r => textW(r.label, 14) + 12));
  const mt = 16, mb = 30, iw = W - ml - mr, ih = H - mt - mb;
  const x0 = cfg.x0, x1 = Math.max(cfg.x1, cfg.x0 + 1);
  const X = x => +(ml + (x - x0) / (x1 - x0) * iw).toFixed(2);
  const Y = v => +(cfg.invert ? mt + (v - sc.lo) / (sc.hi - sc.lo) * ih : mt + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih).toFixed(2);
  let defs = '', g = '';
  for (const t of sc.ticks) { const y = Y(t); g += `<line x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}" class="grid"/><text x="${ml - 10}" y="${y + 4.5}" text-anchor="end" class="ax">${esc(tF(t))}</text>`; }
  for (const t of dateTicks(x0, x1, iw)) g += `<text x="${X(t.x)}" y="${H - 7}" text-anchor="middle" class="ax">${esc(t.label)}</text>`;
  const endY = endLab ? Y(endLab.pts[endLab.pts.length - 1].y) : null;
  for (const r of refs) { const y = Y(r.y); let ly = y + 5; if (endY != null && Math.abs(endY - y) < 19) ly = endY > y ? endY - 16 : endY + 24; g += `<line x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}" class="ref"/><text x="${W - mr + 7}" y="${ly}" class="rlab">${esc(r.label)}</text>`; }
  let m = '', top = '';
  for (const s of cfg.series) {
    const pts = s.pts.filter(p => p.y != null && isFinite(p.y)), P = pts.map(p => [X(p.x), Y(p.y)]);
    if (s.line && P.length > 1) {
      const d = s.step ? P.map((p, i) => (i ? `H${p[0]}V${p[1]}` : `M${p[0]},${p[1]}`)).join('') : s.smooth === false ? P.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join('') : smoothPath(P);
      if (s.area) { const gid = 'g' + (++_gid); defs += gradDef(gid, s.color, cfg.invert ? .2 : .26); const base = cfg.invert ? mt : mt + ih; m += `<path d="${d}L${P[P.length - 1][0]},${base}L${P[0][0]},${base}Z" fill="url(#${gid})" class="ar"/>`; }
      m += s.dash ? `<path d="${d}" fill="none" style="stroke:${s.color}" stroke-width="${s.width || 2.5}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="2 7" class="fd"/>`
        : `<path d="${d}" fill="none" style="stroke:${s.color}" stroke-width="${s.width || 3}" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="ln"/>`;
    }
    if (s.dots) { const k = 30 / Math.max(30, P.length); P.forEach((p, i) => { m += `<circle cx="${p[0]}" cy="${p[1]}" r="${(s.r || 4) + 2}" class="ph"/>` + disc(p[0], p[1], s.r || 4, s.color, 'pt', (i * k).toFixed(1)); }); }
    if (s.end && P.length) { const p = P[P.length - 1]; top += `<circle cx="${p[0]}" cy="${p[1]}" r="12" class="ph"/>` + disc(p[0], p[1], 9.5, s.color, 'pt', 34) + `<text x="${p[0] + 17}" y="${p[1] + 6}" class="elab">${esc(eF(pts[pts.length - 1]))}</text>`; }
  }
  el.innerHTML = `<svg width="${W}" height="${H}" role="img"><defs>${defs}</defs>${g}<line class="xh" y1="${mt}" y2="${mt + ih}" x1="0" x2="0" visibility="hidden"/>${m}${top}<circle class="hl" r="8" cx="-999" cy="-999"/><rect x="${ml}" y="0" width="${iw}" height="${H}" fill="transparent"/></svg>`;
  const svg = el.firstChild, xh = svg.querySelector('.xh'), hl = svg.querySelector('.hl');
  const xs = [...new Set(cfg.series.flatMap(s => s.pts.filter(p => p.y != null).map(p => p.x)))].sort((a, b) => a - b);
  const put = (x, y, c) => { const off = +hl.getAttribute('cx') < 0; if (off) hl.style.transition = 'none'; hl.setAttribute('cx', x); hl.setAttribute('cy', y); hl.style.stroke = c; if (off) { void hl.getBoundingClientRect(); hl.style.transition = ''; } };
  const move = e => {
    const b = svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (cfg.hover === 'xy') {
      let best = null, bd = 1e9;
      for (const s of cfg.series) if (s.dots) for (const p of s.pts) { const d = Math.hypot(X(p.x) - px, Y(p.y) - py); if (d < bd) { bd = d; best = { s, p }; } }
      if (!best || bd > 48) { Tip.hide(el); hl.setAttribute("cx", -999); return; }
      put(X(best.p.x), Y(best.p.y), best.s.color);
      Tip.show(tipHead(cfg.title(best.p.x, best.p)) + (best.p.tip || tipRow(best.s.color, yF(best.p.y), best.s.name, false)), e.clientX, e.clientY, el);
      return;
    }
    if (!xs.length) return;
    const xv = x0 + (px - ml) / iw * (x1 - x0);
    let nx = xs[0]; for (const x of xs) if (Math.abs(x - xv) < Math.abs(nx - xv)) nx = x;
    xh.setAttribute('x1', X(nx)); xh.setAttribute('x2', X(nx)); xh.setAttribute('visibility', 'visible');
    let rows = '', hy = null, hc = null;
    for (const s of cfg.series) { const p = s.pts.find(q => q.x === nx && q.y != null); if (!p) continue; rows += p.tip || tipRow(s.color, yF(p.y), s.name, s.line); if (hy == null && !s.dim) { hy = Y(p.y); hc = s.color; } }
    if (hy != null) put(X(nx), hy, hc);
    Tip.show(tipHead(cfg.title(nx)) + rows, e.clientX, e.clientY, el);
  };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { Tip.hide(el); xh.setAttribute('visibility', 'hidden'); hl.setAttribute("cx", -999); } });
}

// ----- Scheibenstapel je Woche oder Monat, optional mit Linie derselben Einheit -----
// cfg: {bks:[{label,a,b}], cats:[{k,name,color}], vals:[[..]], parts:[[{j,v}]] (einzelne Trainings), line:{name,color,vals}, yFmt, refs, title:i=>str, int, cap}
function barChart(el, W, H, cfg) {
  const n = cfg.bks.length; if (!n) { el.innerHTML = ''; return; }
  const totals = cfg.vals.map(v => sum(v));
  const lineV = cfg.line ? cfg.line.vals.filter(v => v != null) : [];
  const mx = Math.max(1e-9, ...totals, ...lineV, ...(cfg.refs || []).map(r => r.y));
  let sc = nice(0, mx, H < 200 ? 3 : 4);
  if (cfg.int) { const st = [1, 2, 5, 10, 20, 50, 100, 200].find(q => mx / q <= 5.5) || 500, k = Math.max(1, Math.ceil(mx / st - 1e-9)); sc = { lo: 0, hi: k * st, step: st, ticks: Array.from({ length: k + 1 }, (_, i) => i * st) }; }
  const yF = cfg.yFmt || (v => fmtA(v, Math.max(1, stellen(sc.step))));
  const ml = Math.max(...sc.ticks.map(t => textW(yF(t)))) + 12, mr = Math.max(8, ...(cfg.refs || []).map(r => textW(r.label, 14) + 12)), mt = 26, mb = 30;
  const iw = W - ml - mr, ih = H - mt - mb, slot = iw / n, bw = Math.round(Math.max(4, Math.min(44, slot * 0.7)));
  const Y = v => +(mt + ih - v / sc.hi * ih).toFixed(2);
  let g = '';
  for (const t of sc.ticks) { const y = Y(t); if (t) g += `<line x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}" class="grid"/>`; g += `<text x="${ml - 10}" y="${y + 4.5}" text-anchor="end" class="ax">${esc(yF(t))}</text>`; }
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 62))));
  cfg.bks.forEach((b, i) => { if ((n - 1 - i) % every === 0) g += `<text x="${(ml + slot * (i + .5)).toFixed(1)}" y="${H - 7}" text-anchor="middle" class="ax${i === n - 1 ? ' now' : ''}">${esc(b.label)}</text>`; });
  let m = '', k = 0; const kf = 60 / Math.max(60, sum(cfg.parts || cfg.vals, p => p.length));
  cfg.bks.forEach((b, i) => {
    const x = Math.round(ml + slot * (i + .5) - bw / 2); let acc = 0;
    let list = cfg.parts && cfg.parts[i]; if (!list || list.length * 5 > ih * totals[i] / sc.hi) list = cfg.cats.map((c, j) => ({ j, v: cfg.vals[i][j] || 0 }));
    for (const s of list) {
      if (!(s.v > 0)) continue; const yb = Y(acc) - (acc ? 2 : 1), h = Math.max(1.5, yb - Y(acc + s.v)); acc += s.v;
      const y = (yb - h).toFixed(2), r = Math.min(5, h / 2, bw / 4).toFixed(1), at = `x="${x}" y="${y}" width="${bw}" height="${h.toFixed(2)}" rx="${r}"`;
      m += `<g class="bar" style="--i:${(k++ * kf).toFixed(1)}"><rect ${at} style="fill:${cfg.cats[s.j].color}"/><rect ${at} fill="url(#plh)"/>${h > 7 && bw > 9 ? `<rect ${at} fill="url(#plr)"/>` : ''}</g>`;
    }
  });
  g += `<line x1="${ml}" x2="${W - mr}" y1="${mt + ih + 1}" y2="${mt + ih + 1}" class="base"/>`;
  if (cfg.line) {
    const P = []; cfg.line.vals.forEach((v, i) => { if (v != null) P.push([ml + slot * (i + .5), Y(v)]); });
    if (P.length > 1) m += `<path d="${smoothPath(P)}" fill="none" class="ph" style="stroke:var(--card);fill:none" stroke-width="7" stroke-linecap="round"/><path d="${smoothPath(P)}" fill="none" style="stroke:${cfg.line.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="ln"/>`;
  }
  for (const r of cfg.refs || []) { const y = Y(r.y); m += `<line x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}" class="ref"/><text x="${W - mr + 7}" y="${y + 5}" class="rlab">${esc(r.label)}</text>`; }
  if (cfg.cap !== false && slot > 15) { // nur die aktuelle und die höchste Säule tragen ihren Wert
    const hi = totals.indexOf(Math.max(...totals)), show = [n - 1]; if (hi >= 0 && n - 1 - hi > Math.ceil(46 / slot)) show.push(hi);
    for (const i of show) if (totals[i] > 0) m += `<text x="${(ml + slot * (i + .5)).toFixed(1)}" y="${Y(totals[i]) - 9}" text-anchor="middle" class="elab fd">${esc(yF(totals[i]))}</text>`;
  }
  el.innerHTML = `<svg width="${W}" height="${H}" role="img">${g}<rect class="hov" x="${ml}" y="${mt - 6}" width="${slot}" height="${ih + 6}" rx="${Math.min(12, slot / 3)}" visibility="hidden"/>${m}<rect x="${ml}" y="0" width="${iw}" height="${H}" fill="transparent"/></svg>`;
  const svg = el.firstChild, hov = svg.querySelector('.hov');
  const move = e => {
    const b = svg.getBoundingClientRect(), i = Math.floor((e.clientX - b.left - ml) / slot);
    if (i < 0 || i >= n) { Tip.hide(el); return; }
    hov.setAttribute('x', ml + slot * i); hov.setAttribute('visibility', 'visible');
    let rows = '';
    cfg.cats.forEach((c, j) => { const v = cfg.vals[i][j]; if (v) rows += tipRow(c.color, yF(v), c.name, false); });
    if (cfg.cats.length > 1) rows += `<div class="tr tot"><b>${esc(yF(totals[i]))}</b><span>gesamt</span></div>`;
    if (cfg.line && cfg.line.vals[i] != null) rows += tipRow(cfg.line.color, yF(cfg.line.vals[i]), cfg.line.name, true);
    if (!rows) rows = '<div class="tr"><span>nichts erfasst</span></div>';
    Tip.show(tipHead(cfg.title(i)) + rows, e.clientX, e.clientY, el);
  };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { Tip.hide(el); hov.setAttribute('visibility', 'hidden'); } });
}

// ----- Kalender als Lochwand: ein Stift je Tag, eine Scheibe je Trainingstag, mehrere Arten liegen ineinander -----
// cfg: {start, end, byDay: Map(date -> [{color,name,title}]), first}
const calCols = (a, b) => dayDiff(weekStart(a), weekStart(b)) / 7 + 1;
// Raster des Trainingskalenders. Lange Zeiträume stehen in mehreren Reihen untereinander, statt seitlich zu scrollen.
function kalMasse(W, cols) {
  const left = W < 420 ? 28 : 34, top = 26; let n = 1, je = cols; while ((W - left) / je < (n < 2 ? 17 : n < 7 ? 16 : 12) && n < 40) { n++; je = Math.ceil(cols / n); }
  const p = clamp(Math.floor((W - left) / je * 4) / 4, 8, 48); return { left, top, n, je, p, bh: Math.ceil(7 * p) + top + 10 };
}
function heatmap(el, W, H, cfg) {
  const ws = weekStart(cfg.start), cols = calCols(cfg.start, cfg.end), { left, top, n, je, p, bh } = kalMasse(W, cols), R = p / 2 - (p > 30 ? 2.6 : 1.4);
  const width = Math.ceil(left + je * p), height = Math.ceil(n * bh - 6), td = today(), card = el.closest('.card'); el.style.height = height + 'px';
  const X = c => left + (c % je + .5) * p, Y = (c, r) => Math.floor(c / je) * bh + top + (r + .5) * p, day = (c, r) => addDays(ws, c * 7 + r);
  Kaltag.zu(); let g = '';
  // Beschriftung: Wochentage links, Monate über ihrem ersten Montag, rechts neben der Fuge
  for (let k = 0; k < n; k++) {
    ['Mo', '', 'Mi', '', 'Fr', '', 'So'].forEach((l, i) => { if (l) g += `<text x="0" y="${k * bh + top + (i + .5) * p + 4.5}" class="ax">${l}</text>`; }); const L = [];
    for (let c = k * je; c < Math.min(cols, (k + 1) * je); c++) {
      const m = day(c, 0); if (c > k * je && m.slice(5, 7) === day(c - 1, 0).slice(5, 7)) continue;
      const x = X(c) - p / 2 + 2; while (L.length && x - L[L.length - 1].x < 38) L.pop(); L.push({ x, t: m.slice(5, 7) === '01' ? m.slice(0, 4) : MON[+m.slice(5, 7) - 1] });
    }
    g += L.map(l => `<text x="${l.x.toFixed(1)}" y="${k * bh + 14}" class="ax mo">${l.t}</text>`).join('');
  }
  const Z = [], slot = c => +((/--c(\d)/.exec(c) || [0, 8])[1]);
  for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
    const d = day(c, r); if (d > cfg.end) { Z.push(d <= addDays(weekStart(cfg.end), 6) ? { f: [], a: 2 | (+d.slice(5, 7) % 3 + 1) << 2, d } : null); continue; }
    const list = cfg.byDay.get(d), out = d < cfg.start || d > td || (cfg.first && d < cfg.first), cs = list ? [...new Map(list.map(l => [l.color, l])).values()].slice(0, 3) : [];
    Z.push({ f: cs.map(l => slot(l.color)), a: (out && !cs.length ? 2 : 1) | (+d.slice(5, 7) % 3 + 1) << 2, d, cs });
  }
  const holz = Steck.geht && card && card.id === 'card-cal' && Steck.mount(card, {
    key: cfg.start + cfg.end, zellen: Z, cols, je, bh, p, R, frisch: _frisch, heute: null, legend: [], ersatz: () => { el.innerHTML = ''; heatmap(el, el.clientWidth, H, cfg); },
    mess(o) {
      const b = card.getBoundingClientRect(), e = el.getBoundingClientRect(), t = dayDiff(ws, td); o.x0 = e.left - b.left + left; o.y0 = e.top - b.top + top; o.heute = t >= 0 && t < cols * 7 ? [o.x0 + X(Math.floor(t / 7)) - left, o.y0 + Y(Math.floor(t / 7), t % 7) - top] : null;
      o.legend = $$('.call button', card).map(q => { const a = $('.av', q), z = a.getBoundingClientRect(); return { x: z.left - b.left + z.width / 2, y: z.top - b.top + z.height / 2, r: z.width / 2 - .5, c: slot(a.getAttribute('style')), icon: q.dataset.icon }; });
    },
  });
  if (!holz) {
    if (card) card.classList.remove('holz');
    Z.forEach((z, i) => {
      if (!z || z.d > cfg.end) return; const c = Math.floor(i / 7), r = i % 7, x = X(c), y = Y(c, r), m = z.cs.length;
      g += m ? `<g class="pt" style="--i:${c % je + r}">${z.cs.map((l, j) => foto(x, y, R * (m === 1 ? 1 : m === 2 ? [1, .62][j] : [1, .72, .46][j]), l.color, j === m - 1)).join('')}</g>` : `<circle cx="${x}" cy="${y}" r="${z.a & 2 ? 1.6 : p > 30 ? 3.2 : 2.2}" class="peg${z.a & 2 ? ' out' : ''}"/>`;
      if (z.d === td) g += `<circle cx="${x}" cy="${y}" r="${p / 2 - .4}" class="c-today"/>`;
    });
  }
  el.innerHTML = `<svg width="${width}" height="${height}" role="application" tabindex="0" aria-label="Trainingskalender. Pfeiltasten wählen einen Tag, Eingabe öffnet ihn.">${g}<circle class="c-hov" r="${p / 2}" cx="-99" cy="0"/></svg>`;
  const svg = el.firstChild, hv = svg.querySelector('.c-hov'); let cur = null, ab = null;
  const zelle = e => { const b = svg.getBoundingClientRect(), x = e.clientX - b.left - left, y = e.clientY - b.top, k = Math.floor(y / bh), r = Math.floor((y - k * bh - top) / p), q = Math.floor(x / p); return q < 0 || q >= je || r < 0 || r > 6 || k < 0 || k >= n || k * je + q >= cols ? null : { c: k * je + q, r }; };
  const weg = () => { Tip.hide(el); hv.setAttribute('cx', -99); if (holz) Steck.ruhen(); };
  const zeig = (z, cx, cy, nurHeben) => {
    const d = z && day(z.c, z.r); if (!z || d > td || d > cfg.end) { weg(); return; }
    if (holz) Steck.heb({ p: [z.c, z.r] }); if (!holz || svg.classList.contains('tast')) { hv.setAttribute('cx', X(z.c)); hv.setAttribute('cy', Y(z.c, z.r)); }
    if (nurHeben || Kaltag.offen === d) { Tip.hide(el); return; }
    const list = cfg.byDay.get(d) || []; Tip.show(tipHead(fDayY(d)) + (list.length ? list.map(l => tipRow(l.color, l.name, l.title, false)).join('') : '<div class="tr"><span>kein Training</span></div>'), cx, cy, el);
  };
  const auf = z => { const d = z && day(z.c, z.r); if (!z || d > td || d > cfg.end) { Kaltag.zu(); return; } weg(); Kaltag.auf(d, z.c * 7 + z.r, cfg.byDay.get(d) || [], el, X(z.c), Y(z.c, z.r), p); };
  // Maus: Hinweis beim Zeigen. Finger: Scheiben heben sich, der Hinweis erscheint erst beim Entlangstreichen, Tippen öffnet den Tag
  svg.addEventListener('pointermove', e => { svg.classList.remove('tast'); if (e.pointerType !== 'mouse' && ab && Math.hypot(e.clientX - ab.x, e.clientY - ab.y) < 9) return; zeig(zelle(e), e.clientX, e.clientY); });
  svg.addEventListener('pointerdown', e => { svg.classList.remove('tast'); ab = { x: e.clientX, y: e.clientY }; zeig(zelle(e), e.clientX, e.clientY, e.pointerType !== 'mouse'); });
  svg.addEventListener('pointerleave', weg); svg.addEventListener('pointercancel', weg); svg.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(weg, 60); });
  svg.addEventListener('click', e => auf(zelle(e)));
  svg.addEventListener('keydown', e => {
    const m = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]; const h = dayDiff(ws, td < cfg.end ? td : cfg.end);
    if (m) { e.preventDefault(); cur = cur == null ? h : clamp(cur + m, 0, h); svg.classList.add('tast'); const z = { c: Math.floor(cur / 7), r: cur % 7 }, b = svg.getBoundingClientRect(); zeig(z, b.left + X(z.c), b.top + Y(z.c, z.r)); }
    else if ((e.key === 'Enter' || e.key === ' ') && cur != null) { e.preventDefault(); auf({ c: Math.floor(cur / 7), r: cur % 7 }); }
  });
  svg.addEventListener('blur', () => { if (svg.classList.contains('tast')) weg(); });
}

// ----- liegende Stangen: disc = eine Scheibe je Satz oder Einheit, sonst ein Zylinder in der Länge des Werts -----
// rows: [{name, v, label, color, icon, go}], opt: {max, disc, refs:[{v,label}]}
function hbars(rows, opt = {}) {
  const refs = opt.refs || [], mx = Math.max(1e-9, ...rows.map(r => r.v), opt.max || 0, ...refs.map(r => r.v * 1.06));
  const head = refs.length ? `<div class="hb-rh">${refs.map(r => `<span style="left:${r.v / mx * 100}%">${esc(r.label)}</span>`).join('')}</div><span></span>` : '';
  const lines = refs.map(r => `<span class="hb-ref" style="left:${r.v / mx * 100}%"></span>`).join('');
  const body = (r, k) => {
    if (!opt.disc) return `<span class="hb-b" style="width:${r.v / mx * 100}%;--r:${k}"${r.v > 0 ? '' : ' hidden'}></span>`;
    const n = Math.floor(r.v + 1e-6), f = r.v - n; let h = '';
    for (let i = 0; i < n; i++) h += `<i style="--i:${i}"></i>`; if (f > .15) h += `<i style="--i:${n};--fr:${f.toFixed(2)}"></i>`;
    return `<span class="hb-p" style="--u:${(100 / mx).toFixed(4)}%;--r:${k}">${h}</span>`;
  };
  return `<div class="hb${opt.two ? ' two' : ''}" data-play="play-in">${head}${rows.map((r, k) => `<div class="hb-r"><div class="hb-n${r.go ? ' link' : ''}"${r.go ? ` data-act="go" data-v="${esc(r.go)}" role="link" tabindex="0"` : ''}>${r.icon || (r.color && !opt.disc ? `<i class="sq" style="background:${r.color}"></i>` : '')}<span>${esc(r.name)}</span></div>`
    + `<div class="hb-t" style="--bc:${r.color || 'var(--brand)'}">${body(r, k)}${lines}</div>`
    + `<div class="hb-v">${r.html || esc(r.label)}</div></div>`).join('')}</div>`;
}

// ----- kleiner Verlauf unter einer Kennzahl (Schmuck, die Zahl steht daneben) -----
function spark(vals, color) {
  const v = vals.map(x => x == null ? null : +x); const ok = v.filter(x => x != null);
  if (ok.length < 2) return '';
  const W = 300, H = 74, mn = Math.min(...ok), mx = Math.max(...ok), sp = mx - mn || 1;
  const P = []; v.forEach((y, i) => { if (y != null) P.push([i / (v.length - 1) * W, H - 9 - (y - mn) / sp * (H - 24)]); });
  const gid = 'sp' + (++_gid), d = smoothPath(P);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${gradDef(gid, color, .3)}</defs><path d="${d}L${P[P.length - 1][0]},${H}L${P[0][0]},${H}Z" fill="url(#${gid})" class="ar"/><path d="${d}" fill="none" style="stroke:${color}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" class="spl"/></svg>`;
}

// ----- Langhantel in echten Maßen (viewBox in Millimetern): Eingabe-Dialog und Ersatz ohne 3D -----
const DISC = { 25: ['c0', 64, 450], 20: ['c1', 54, 450], 15: ['c2', 42, 450], 10: ['c4', 33, 450], 5: ['white', 26, 228], 2.5: ['c0', 19, 210], 1.25: ['steel', 18, 160] };
const discCol = k => k === 'white' ? 'var(--plw)' : k === 'steel' ? 'var(--plc)' : `var(--${k})`;
function loadBar(kg) { let side = Math.max(0, (kg - 20) / 2); const out = []; for (const w of [25, 20, 15, 10, 5, 2.5, 1.25]) while (side >= w - 1e-6) { out.push(w); side -= w; } return { disc: out, rest: Math.round(side * 200) / 100 }; }
const discItems = list => list.map(w => ({ c: discCol(DISC[w][0]), t: DISC[w][1], d: DISC[w][2] }));
function barHalf(items, from = items.length) {
  const f = Math.min(1, 398 / Math.max(1, sum(items, p => p.t + 3))); let x = 1757, h = '';
  items.forEach((p, i) => { const w = p.t * f, y = 235 - p.d / 2; h += `<g class="pg${i >= from ? ' in' : ''}" style="--i:${Math.max(0, i - from)};--r:0">` + (p.ghost ? `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${p.d - 4}" rx="9" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="5" stroke-dasharray="4 15" stroke-linecap="round"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${p.d}" rx="10" style="fill:${p.c}"/><rect x="${x}" y="${y}" width="${w}" height="${p.d}" rx="10" fill="url(#plv)"/><rect x="${x + w * .16}" y="${y + 5}" width="${w * .1}" height="${p.d - 10}" fill="#fff" opacity=".2"/><rect x="${x + w * .84}" y="${y + 5}" width="${w * .1}" height="${p.d - 10}" opacity=".22"/>`) + '</g>'; x += w + 3 * f; });
  return h + `<g class="pg" style="transform:translateX(${x.toFixed(1)}px)"><rect x="2" y="191" width="34" height="88" rx="6" fill="url(#stl)"/></g>`;
}
// Ersatzbild ohne WebGL: Bahn oder Becken von oben
function fieldSVG(pool, c = 'var(--c1)') {
  const L = 'fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"';
  return `<div class="bbpic fld"><svg viewBox="0 0 520 ${pool ? 230 : 280}" role="img" aria-label="${pool ? 'Becken' : 'Laufbahn'}">${pool
    ? `<rect x="10" y="10" width="500" height="210" rx="10" fill="${c}"/>${[1, 2, 3, 4, 5].map(i => `<path d="M10 ${10 + i * 35}H510" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-dasharray="9 5"/>`).join('')}`
    : `<rect x="8" y="8" width="504" height="264" rx="132" fill="${c}"/>${[1, 2, 3, 4, 5].map(i => `<rect x="${8 + i * 11}" y="${8 + i * 11}" width="${504 - i * 22}" height="${264 - i * 22}" rx="${132 - i * 11}" ${L}/>`).join('')}<rect x="74" y="74" width="372" height="132" rx="66" fill="var(--c4)"/><rect x="150" y="84" width="220" height="112" ${L}/><path d="M260 84v112" ${L}/><circle cx="260" cy="140" r="20" ${L}/><path d="M170 206v66" stroke="#fff" stroke-width="4"/>`}</svg></div>`;
}
function barSVG(items, opt = {}) {
  const half = barHalf(items, opt.from), sl = '<rect x="1725" y="194" width="30" height="82" rx="5" fill="url(#stl)"/><rect x="1755" y="210" width="418" height="50" rx="7" fill="url(#stl)"/>';
  return `<svg viewBox="${opt.box || '0 0 2200 470'}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(opt.label || 'Langhantel')}"><rect x="440" y="221" width="1320" height="28" fill="url(#stl)"/><g transform="translate(2200,0) scale(-1,1)">${sl}<g data-half>${half}</g></g>${sl}<g data-half>${half}</g></svg>`;
}
