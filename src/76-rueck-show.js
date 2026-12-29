// ---------- Rückblick: Ablauf, Bedienung und der Flug der Scheiben von Kapitel zu Kapitel ----------
/* Alles hängt nur an der Kapitelzeit t: aus dem Stand beim Wechsel (prev), dem Kapitel und t folgt das ganze Bild. So kann man anhalten, zurückgehen und jeden Moment einzeln prüfen. */
const Rueck = (() => {
  const { V, Q, eo, eio, sm, mx, rnd, qX, TAU } = RK, c01 = v => clamp(v, 0, 1);
  const SPEC = { id: 'rk-studio', scene: 'rueck', mood: 'nacht', tint: 'c0' }, UP = [0, 1, 0];
  let el = null, slot = null, r = null, ch = null, i = -1, t = 0, cur = null, prev = null, act = [], tx = null, asp = 1.4, side = 0, raf = 0, last = 0, paused = false, hold = false, flat = false, back = null, frozen = false, kd = null, scale = 1;
  const at0 = { p: null };

  /* ---- Stand beim Wechsel merken ---- */
  function freeze() { const m = new Map(); for (let j = 0; j < act.length; j++) { const O = {}; place(j, O); if (O.p) m.set(act[j].key, { ...O }); } return { pl: m, cam: camera(), look: look(), txt: tx && tx.fade !== 0 ? tx : null }; }
  function cast() {/* welche Scheibe spielt im neuen Kapitel welche Rolle */
    const c = cur, N = typeof c.n === 'function' ? c.n(asp) : c.n || 0, used = new Set(), P = ch.P; act = [];
    for (let j = 0; j < N; j++) { const src = c.kg ? null : c.own ? c.own[j] : P[j]; let k = c.kg ? 'k' + j : 'p' + (c.own ? P.indexOf(src) : j); while (used.has(k)) k += '+'; used.add(k); act.push({ j, key: k, src, from: prev && prev.pl.get(k) || null, r: rnd(j + 21) }); }
    if (prev) { let q = 0; for (const [k, st] of prev.pl) if (!used.has(k)) act.push({ leave: 1, key: k, from: st, d: .02 + rnd(q++) * .35 }); }
  }
  /* Warteplatz über, neben oder vor der neuen Ordnung, von dort landet jede Scheibe zu ihrer Zeit */
  function entry(w, T, r_) { const p = T.p; switch (w) { case 'slide': return [p[0] + 15 + r_ * 3, 1, 0]; case 'drop': return [p[0] * 1.02, 15 + r_ * 2, p[2] * 1.02]; case 'wall': return [p[0] * 1.15, p[1] + 2.5 + r_, 17 + r_ * 4]; case 'roll': return [p[0] + 17, 1, p[2] + 1.2]; case 'arc': return [-24 - r_ * 4, 2 + r_ * 3, 14]; default: return [p[0] + (r_ - .5) * .7, 15 + r_ * 2, p[2] + (r_ - .5) * .5]; } }
  function place(n, O) {
    const A = act[n], c = cur; O.p = null; O.i = null; if (!A || !c) return;
    if (A.leave) { const k = c01((t - A.d) / .75), f = A.from; if (k >= 1) return; const e = k * k, dx = f.p[0] || .1, dz = f.p[2] || .1, l = Math.hypot(dx, dz) || 1; O.p = [f.p[0] + dx / l * e * 9, f.p[1] + e * 5, f.p[2] + (dz / l * .5 + .5) * e * 7]; O.q = Q.mul(Q.ax([.6, 0, .8], e * 2.2), f.q); O.s = f.s * (1 - e * e); O.h = f.h; O.c = f.c; O.i = f.i; O.l = f.l; O.la = f.la; O.ga = O.gb = 9; O.e = 0; return; }
    const T = c.at(A.j, t, asp); if (!T) return; const src = A.src, del = c.delay(A.j), D = c.D, k = (t - del) / D, f = A.from, w = c.way; let p = T.p, q = T.q, h = T.h, u = 1;
    if (k < 1) {
      const E = w === 'arc' && f ? f.p : entry(w, T, A.r); let eq = w === 'arc' && f ? f.q : w === 'fall' ? Q.mul(Q.ax(V.nrm([A.r - .5, .1, rnd(A.j + 77) - .5]), .9), T.q) : T.q;
      if (k <= 0) { if (!f || w === 'arc') { if (!f) return; p = f.p; q = f.q; h = f.h; } else { const k1 = c01(t / clamp(del, .35, 1.0)), e = eio(k1); u = e; p = V.add(V.mix(f.p, E, e), UP, 2.2 * k1 * (1 - k1)); q = Q.mix(f.q, eq, e); h = mx(f.h, T.h, e); if (k1 >= 1 && w !== 'slide' && w !== 'roll') { O.p = null; return; } } }
      else { let x, y, z; const kk = c01(k); switch (w) {
        case 'slide': x = 1 - Math.pow(1 - kk, 1.8); p = V.mix(E, T.p, x); q = Q.mul(T.q, qX((1 - kk) * (1 - kk) * 9)); break;
        case 'roll': x = 1 - Math.pow(1 - kk, 1.6); p = V.mix(E, T.p, x); q = Q.mul(Q.mul(T.q, Q.ax([0, 1, 0], 0)), qX(-(E[0] - T.p[0]) * (1 - x))); break;
        case 'wall': x = Math.pow(kk, 2.1); y = eo(kk); p = [mx(E[0], T.p[0], y), mx(E[1], T.p[1], y), mx(E[2], T.p[2], x)]; q = Q.mul(T.q, qX((1 - kk) * 5)); break;
        case 'arc': x = eio(kk); p = V.add(V.mix(E, T.p, x), UP, 5 * kk * (1 - kk)); q = Q.mix(eq, T.q, x); break;
        case 'drop': x = kk * kk; p = [mx(E[0], T.p[0], kk), mx(E[1], T.p[1], x), mx(E[2], T.p[2], kk)]; break;
        default: x = kk * kk; y = eo(kk); p = [mx(E[0], T.p[0], y), mx(E[1], T.p[1], x), mx(E[2], T.p[2], y)]; q = Q.mix(eq, T.q, Math.pow(kk, 1.6)); }
        if (w === 'arc' && f) { u = c01(kk * 2); h = mx(f.h, T.h, u); } }
    } else if (!T.move || w === 'wall') {/* nachfedern */
      const a = t - del - D; if (a < 1.1) { if (w === 'fall' || w === 'drop') { const b = Math.abs(Math.sin(a * 11)) * Math.exp(-a * 7) * (w === 'drop' ? .34 : .16); p = [p[0], p[1] + b, p[2]]; } else if (w === 'wall') { q = Q.mul(q, qX(Math.sin(a * 15) * Math.exp(-a * 5) * .16)); } else if (w === 'slide') p = [p[0] + Math.sin(a * 22) * Math.exp(-a * 9) * .05, p[1], p[2]]; }
    }
    if (T.yaw) q = Q.mul(Q.ax(UP, T.yaw * sm(k * 1.2 - .1)), q);
    O.p = p; O.q = q; O.h = h; O.s = T.s ?? 1; O.c = T.c || src.c; O.i = T.i || src.i; O.l = T.l ?? src.l; O.la = 1; O.e = T.e || 0; O.ga = k >= 1 ? T.ga ?? 9 : 9; O.gb = T.gb ?? 9; if (T.dim != null && T.dim < 1) O.c = O.c.map(v => v * T.dim);
    if (O.l >= 12 && !c.kg || O.l < 0) O.l = -1;
  }
  /* ---- Licht, Farbe und Kamera gleiten hinüber ---- */
  const LK = ['top', 'sky', 'gnd', 'gloss', 'zw', 'cove', 'ex', 'bl', 'vg', 'sat', 'dust', 'beam', 'dof'], mm = (a, b, u) => Array.isArray(a) ? V.mix(a, b, u) : mx(a, b, u);
  function look() {
    const B = cur.look, A = prev && prev.look, u = A ? sm(t / .85) : 1, o = { ...B, key: { ...B.key, view: B.key.view }, hf: { ...B.hf }, fall: B.fall.slice() };
    if (A && u < 1) { for (const k of LK) o[k] = mm(A[k], B[k], u); const a = A.key, b = B.key; o.key = { d: V.nrm(V.mix(a.d, b.d, u)), c: V.mix(a.c, b.c, u), pool: V.mix(a.pool, b.pool, u), soft: mx(a.soft, b.soft, u), reach: mx(a.reach, b.reach, u), view: [V.mix(a.view[0], b.view[0], u), mx(a.view[1], b.view[1], u), mx(a.view[2], b.view[2], u)] }; const fa = A.fall[3] ? A.fall : [...A.fall.slice(0, 3), 90], fb = B.fall[3] ? B.fall : [...B.fall.slice(0, 3), 90]; o.fall = V.mix(fa, fb, u); o.hf.k = B.hf.k * sm((t - .5) / .5); }
    if (cur.live) cur.live(t, o, asp); return o;
  }
  function camera() {
    const c = cur.cam(t, asp); let e = c.e, g = c.t, f = c.fov, ro = 0, sx = c.sx || 0, sy = c.sy || 0; if (prev && prev.cam && t < 1.25) { const u = eio(t / 1.25), a = prev.cam; e = V.add(V.mix(a.e, e, u), UP, Math.sin(u * Math.PI) * 1.2); g = V.mix(a.t, g, u); f = mx(a.fov, f, u); ro = (a.roll || 0) * (1 - u); sx = mx(a.sx, sx, u); sy = mx(a.sy, sy, u); }
    if (!calm()) { const d = Math.hypot(...V.sub(e, g)) * .0035, s = quake(); e = [e[0] + Math.sin(t * .61 + i) * d * 1.6, e[1] + Math.sin(t * .47 + 2) * d, e[2]]; g = [g[0] + s * .05 * Math.sin(t * 71), g[1] + s * .07 * Math.sin(t * 83), g[2]]; }
    return { e, t: g, fov: f, roll: ro, sx, sy };
  }
  const HIT = { fall: .5, drop: .6, wall: .8, slide: .35 };
  function quake() { const a = HIT[cur.way]; if (!a) return 0; let s = 0; for (const A of act) if (!A.leave) { const x = t - cur.delay(A.j) - cur.D; if (x >= 0 && x < .5) s += Math.exp(-x * 10); } return Math.min(1.4, s) * a * scale * .5; }
  /* Magnesia, wo eine Scheibe aufschlägt */
  function puffs() {
    const o = [], w = cur.way; if (!HIT[w] || calm()) return o; let n = 0; for (let j = act.length - 1; j >= 0 && n < 9; j--) { const A = act[j]; if (A.leave) continue; const a = t - cur.delay(A.j) - cur.D; if (a < 0 || a > 1.15) continue; n++; const T = cur.at(A.j, t, asp); if (!T) continue;
      for (let k = 0; k < 7; k++) { const h1 = rnd(A.j * 9 + k), h2 = rnd(A.j * 5 + k * 3 + 1), an = h1 * TAU, v = (.5 + h2 * 1.3) * (1 - Math.exp(-a * 3.2)) / 3.2 * 2.1; let p; const R = .95 + v; if (w === 'fall') p = [T.p[0] + Math.cos(an) * R, Math.max(.05, T.p[1] - .08 + a * .16), T.p[2] + Math.sin(an) * R]; else if (w === 'drop') p = [T.p[0] + Math.cos(an) * v * 1.4, .1 + h2 * .35 * a, T.p[2] + Math.sin(an) * v * 1.4]; else if (w === 'wall') p = [T.p[0] + Math.cos(an) * R, T.p[1] + Math.sin(an) * R - a * a * .35, T.p[2]]; else p = [T.p[0] + (h2 - .5) * .3, 1 + Math.cos(an) * R, Math.sin(an) * R]; o.push(...p, .30 + h2 * .55 + a * .8, (w === 'slide' ? .030 : .046) * (1 - a / 1.15) * Math.min(1, a * 14), h1 * 9, 0, 0); } }
    return o;
  }
  /* ---- Ein Bild ---- */
  function picture() {
    const o = look(), A = prev && prev.look, Z = { ...o, cam: camera(), n: act.length, at: place, bars: cur.bars ? cur.bars(asp) : [], cb: o.ca, puff: puffs() };
    if (A && t < 1.3) { Z.cb = cur.look.ca; Z.ca = A.ca; const g = Z.cam.t; Z.wave = [g[0], cur.wall ? g[1] : 0, cur.wall ? 0 : -1, eio(t / 1.25) * 70]; } else { Z.ca = Z.cb = cur.look.ca; }
    const txt = [null, null], v = cur.text ? cur.text(t, asp) : null;
    if (v) { const s = v.glass ? 1 : side, a = sm((t - .1) / .45); const b = RK.board(s, cur.id + '|' + v.k, v.r, v.f); tx = txt[s] = { v: b.v, cv: b.cv, pl: v.pl || 0, r: v.r, ink: v.ink, a: (v.a ?? 1) * a, em: v.glass ? -1 : 0, slot: s }; } else tx = null;
    const pt = prev && prev.txt; if (pt && t < .3 && !txt[pt.slot]) txt[pt.slot] = { ...pt, a: pt.a * (1 - t / .3) }; Z.txt = txt; Z.dim = 1; return Z;
  }
  function tick() { if (!cur || cur.hall) return false; const s = slot; if (s && s.clientHeight) { const a = s.clientWidth / s.clientHeight, n = typeof cur.n === 'function'; if ((a < 1) !== (asp < 1) && n) { asp = a; cast(); } asp = a; } RK3.Z = picture(); return !(paused || hold || calm()) || frozen; }

  /* ---- Halle: Titel und Abschluss ---- */
  function hall(c) {
    const wide = slot.clientWidth > 760 && slot.clientWidth > slot.clientHeight, P = r.L.slice(-(wide ? 40 : 30)), all = P.map(s => { const p = plateOf(s); p.l = { top: p.l.top, bot: fDate(s.d).toUpperCase() }; return p; });
    const items = wide ? (() => { const n = all.length, A = [], w = [0, 0]; all.forEach((p, j) => { const s = w[0] <= w[1] ? 0 : 1; w[s] += p.t + 6; p.sd = s ? -1 : 1; A.push(p); }); const m = Math.max(...w), k = Math.min(1, 396 / m); A.forEach(p => { p.t *= k; }); return A; })() : fitPlates(all, 396);
    if (items.length > 14) items.forEach((p, j) => { if (j > 2 && j < items.length - 4) p.l = null; });
    const end = c.hall === 2;
    return { id: 'rk-' + c.id + (wide ? 'w' : 'h'), scene: wide ? 'full' : 'sleeve', wide, mood: 'nacht', tint: items[items.length - 1].c, fire: !end, lock: true, chalk: .22, items, back: end ? null : titleType(wide), fit: wide ? (W, H) => ({ size: Math.min(W * .80, H * 1.25), cx: W / 2, cy: H * .74 }) : (W, H) => ({ size: Math.min(W * .50, H * .30), cx: W * .54, cy: H * (W < H * .6 ? .755 : .795) }) };
  }
  function titleType(wide) { const L = r.yr ? (wide ? [r.key] : [r.key.slice(0, 2), r.key.slice(2)]) : [wide ? MONL[+r.key.slice(5) - 1].toUpperCase() : MONL[+r.key.slice(5) - 1].slice(0, 3).toUpperCase()]; return { k: 'T' + r.key + wide, base: wide ? .30 : .30, a: .96, draw: (x, w, h) => bigType(x, L, w * (wide ? .055 : .05), wide ? h * .10 : h * (r.yr ? .085 : .13), w * (wide ? .89 : .90), wide ? h * .56 : h * (r.yr ? .47 : .30)) }; }
  /* Zeilen so groß wie möglich in ein Feld setzen; lange Wörter werden schmaler */
  function bigType(x, L, x0, y0, w, h) {
    x.save(); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; let f = h / L.length / .74, wd = 'expanded'; const set = () => { x.font = `900 ${wd} ${f}px Archivo, "Arial Black", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = ((/[A-Z]/.test(L[0]) ? -.012 : -.05) * f).toFixed(1) + 'px'; return Math.max(...L.map(s => x.measureText(s).width)); };
    for (const k of ['expanded', 'semi-expanded', 'normal', 'semi-condensed', 'condensed', 'extra-condensed']) { wd = k; if (set() <= w) break; } let m = set(); if (m > w) { f *= w / m; m = set(); } const lh = f * .74 + f * .07; L.forEach((s, j) => x.fillText(s, x0 + w / 2 - f * .025, y0 + (h - (lh * L.length - f * .07)) / 2 + f * .715 + j * lh)); x.restore(); return f;
  }

  /* ---- Kapitelwechsel ---- */
  function go(n) {
    if (!el) return; n = clamp(n, 0, ch.list.length - 1); if (n === i && cur) { return; }
    const was = cur; if (was && !was.hall && !flat && !calm()) prev = freeze(); else prev = null; if (was && tx) side = 1 - tx.slot;
    i = n; cur = ch.list[n]; t = calm() ? 60 : 0; el.dataset.c = cur.id; el.classList.toggle('dk', /class="rk-t dk/.test(cur.html)); el.classList.toggle('end', cur.id === 'ende');
    const x = $('.rk-x', el); for (const o of $$('.rk-c', x)) { if (o.classList.contains('off')) o.remove(); else { o.classList.add('off'); o.setAttribute('aria-hidden', 'true'); setTimeout(() => o.remove(), calm() ? 0 : 320); } }/* auch bei schnellem Tippen bleibt nur ein Text stehen */
    const d = document.createElement('div'); d.className = 'rk-c ' + cur.id; d.innerHTML = cur.id === 'ende' ? Plakat.panel(r) : `<p class="rk-big">${cur.id === 'titel' ? '' : `<b>${esc(cur.big)}</b> ${esc(cur.unit || '')}`}</p>${cur.html}`; x.appendChild(d);
    if (cur.hall) { act = []; if (!flat) { flat = Stage.attach(slot, hall(cur), true) === false; } } else { cast(); if (!flat) { if (!was || was.hall) { asp = slot.clientWidth / Math.max(1, slot.clientHeight); cast(); RK3.labels = ch.labels; RK3.Z = picture(); flat = Stage.attach(slot, SPEC, true) === false; } else { RK3.Z = picture(); RK3.wake(); } } }
    el.classList.toggle('flat', flat); if (flat) el.style.setProperty('--fl', cur.look ? `rgb(${cur.look.ca.map(v => Math.round(Math.pow(v, 1 / 2.2) * 255)).join(' ')})` : '#15110f');
    $$('.rk-bar i', el).forEach((b, j) => { b.className = j < n ? 'on' : j === n ? 'now' : ''; b.firstElementChild.style.transform = j < n || calm() && j === n ? 'none' : ''; });
    $('[data-r=prev]', el).disabled = !n; $('[data-r=next]', el).disabled = n === ch.list.length - 1; $('[data-r=pause]', el).hidden = calm() || cur.id === 'ende';
    if (cur.id === 'ende') Plakat.make(r, el);
  }
  function loop(now) {
    if (!el) return; raf = requestAnimationFrame(loop); const dt = Math.min(.06, last ? (now - last) / 1000 : 0); last = now; if (frozen) return;
    if (!(paused || hold || calm() || document.hidden) && (flat || !cur.hall || Stage._t.ready)) { t += dt; if (!flat && !cur.hall) RK3.wake(); }
    const b = $('.rk-bar i.now b', el); if (b) b.style.transform = `scaleX(${calm() || cur.id === 'ende' ? 1 : c01(t / cur.dur).toFixed(4)})`;
    if (!calm() && t >= cur.dur && i < ch.list.length - 1 && !paused && !hold) go(i + 1);
  }
  function pause(v) { paused = v; const b = $('[data-r=pause]', el); b.setAttribute('aria-label', v ? 'Weiterlaufen lassen' : 'Anhalten'); b.innerHTML = RI[v ? 'play' : 'pause']; el.classList.toggle('pau', v); if (!v) RK3.wake(); }
  const RI = { x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>', prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg>', next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5 18 12l-9.5 6.5z" fill="currentColor"/></svg>' };

  function open(key) {
    if (el) return; r = RK.calc(key); if (!r.n) { toast('In diesem Zeitraum gibt es noch kein Training'); return; }
    ch = RK.chapters(r); back = document.activeElement; i = -1; cur = prev = null; act = []; side = 0; tx = null; paused = hold = flat = frozen = false; last = 0; RK.board.s = []; RK3.tick = tick;
    el = document.createElement('div'); el.className = 'rk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Rückblick ' + r.name); el.tabIndex = -1;
    el.innerHTML = `<div class="rk-s"></div><i class="rk-v" aria-hidden="true"></i><div class="rk-x" aria-live="polite"></div><div class="rk-top"><div class="rk-bar" aria-hidden="true">${ch.list.map(() => '<i><b></b></i>').join('')}</div><button type="button" class="rk-b" data-r="x" aria-label="Rückblick schließen">${RI.x}</button></div><div class="rk-nav"><button type="button" class="rk-b" data-r="prev" aria-label="Voriges Bild">${RI.prev}</button><button type="button" class="rk-b" data-r="pause" aria-label="Anhalten">${RI.pause}</button><button type="button" class="rk-b" data-r="next" aria-label="Nächstes Bild">${RI.next}</button></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('rk-on'); for (const n of document.body.children) if (n !== el && n.id !== 'toast' && !n.inert) { n.inert = true; n.dataset.rkI = '1'; }
    slot = $('.rk-s', el); el.addEventListener('click', click); el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { kd && clearTimeout(kd.h); kd = null; holdOn(false); }); el.addEventListener('contextmenu', e => { if (!e.target.closest('.rk-pic')) e.preventDefault(); }); document.addEventListener('keydown', keys, true);
    const boot = () => { if (el && i < 0) { go(0); el.focus({ preventScroll: true }); raf = requestAnimationFrame(loop); } }; let ok = false; try { document.fonts.load('900 expanded 120px Archivo').then(() => { ok || (ok = true, boot()); }, () => { ok || (ok = true, boot()); }); } catch (e) { } setTimeout(() => { ok || (ok = true, boot()); }, 400);
  }
  function close() {
    if (!el) return; const o = el; el = null; cancelAnimationFrame(raf); document.removeEventListener('keydown', keys, true); Plakat.drop(); for (const n of document.body.children) if (n.dataset.rkI) { n.inert = false; delete n.dataset.rkI; } document.documentElement.classList.remove('rk-on'); cur = null; RK3.Z = RK3.tick = null; syncStage($('#view'), true); slot = null; o.classList.add('out'); setTimeout(() => o.remove(), calm() ? 0 : 380); if (back && back.isConnected) back.focus({ preventScroll: true }); else { const b = $('[data-act=rueck]'); b && b.focus({ preventScroll: true }); }
  }
  function holdOn(v) { if (hold === v) return; hold = v; el && el.classList.toggle('hold', v); if (!v) RK3.wake(); }
  function click(e) { const b = e.target.closest('[data-r]'); if (!b) return; const a = b.dataset.r; e.stopPropagation(); if (a === 'x') close(); else if (a === 'prev') go(i - 1); else if (a === 'next') go(i + 1); else if (a === 'pause') pause(!paused); else if (a === 'again') { paused && pause(false); go(0); } else Plakat.act(a, r, el); }
  function down(e) { if (e.button || e.target.closest('button,a,.rk-end')) return; kd = { x: e.clientX, y: e.clientY, t: performance.now(), h: setTimeout(() => { if (kd) { kd.held = 1; holdOn(true); } }, 220) }; }
  function up(e) {
    if (!kd) return; const k = kd, dx = e.clientX - k.x, dy = e.clientY - k.y; kd = null; clearTimeout(k.h); holdOn(false); if (dy > 90 && dy > Math.abs(dx) * 1.4) { close(); return; } if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) { go(i + (dx < 0 ? 1 : -1)); return; } if (k.held || Math.hypot(dx, dy) > 14) return; go(i + (e.clientX < window.innerWidth * .3 ? -1 : 1));
  }
  function keys(e) {
    if (!el) return; const k = e.key; if (k === 'Tab') return; const m = { ArrowRight: () => go(i + 1), ArrowLeft: () => go(i - 1), Escape: close, Home: () => go(0), End: () => go(ch.list.length - 1) }[k]; if (m) { e.preventDefault(); e.stopPropagation(); m(); return; } if (k === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); if (!calm() && cur.id !== 'ende') pause(!paused); } e.stopPropagation();
  }
  window.addEventListener('hashchange', () => close()); window.addEventListener('resize', debounce(() => { if (el && cur && cur.hall && !flat) Stage.attach(slot, hall(cur), false); }, 220));
  return { open, close, bigType, get on() { return !!el; }, _t: { go, get list() { return ch.list; }, get i() { return i; }, get t() { return t; }, set t(v) { t = v; frozen = true; }, run() { frozen = false; }, get r() { return r; }, tick, get cam() { return RK3.Z && RK3.Z.cam; } } };
})();
