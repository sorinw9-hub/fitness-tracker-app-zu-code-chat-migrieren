// ===== Pace je Einheit: das Zielfoto (Seite Ausdauer, nur Läufe in min/km) =====
// Wie bei einer echten Zielkamera ist jede Spalte des Bildes ein Moment auf der Ziellinie. Die Querachse ist also Zeit: rechts kam zuerst an.
// Gewertet wird die Brust: sie steht genau auf der Pace der Einheit. Läufer: render/laeufer.py, Bögen: render/lauf_pack.py
const ZF_S = { W: 386, H: 344, boden: 308, hoch: 298, brust: [221, 243, 236, 214, 220, 239, 214, 242], band: [56, 53, 52, 51, 53, 50, 52, 50] };
const ZF_P = [1, 3, 5, 2, 4, 7, 6]; // Schrittphasen der übrigen Läufer, der schnellste wirft sich ins Ziel (0)
let _zf = null, _zfK = '', _zfO = null, _zfB = {};
const zfSeg = v => `<div class="seg sm" role="group" aria-label="Darstellung der Pace">${[['foto', 'Zielfoto'], ['verlauf', 'Verlauf']].map(([k, l]) => `<button type="button" data-act="zf" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
function zielFoto(t, timed) {
  const S1 = s => s.sec / s.km, best = timed.reduce((b, s) => !b || S1(s) < S1(b) ? s : b, null); let L = timed.slice(-8); if (!L.includes(best)) L = [best, ...L.slice(1)];
  let k = 0; const R = L.map(s => ({ s, p: S1(s), b: s === best && L.length > 1 })).reverse().map(r => ({ ...r, f: r.b ? 0 : ZF_P[k++ % ZF_P.length] })).reverse(), key = R.map(r => r.s.id + r.p.toFixed(1)).join();
  _zf = { t, R, key, n: timed.length, i: _zf && _zf.key === key ? _zf.i : R.length - 1, p: _zf && _zf.key === key ? _zf.p : R[R.length - 1].p };
  FIGS.push({ id: 'f-pace', fn: zfBau, opt: { auto: true } });
  return `<section class="zf" id="card-pace" data-licht="${Stage.hour()}" data-jahr="${Stage.sea().s[0] > .5 ? 'winter' : 'sommer'}" style="--tc:var(--${slotKey(t)})" aria-labelledby="zf-h2">
<header class="zf-h"><div class="cht"><h2 id="zf-h2">Pace je Einheit</h2><p>Rechts ist schneller.<span> Jede Spalte ist ein Moment auf der Ziellinie, wie bei einer echten Zielkamera.</span></p></div><div class="zf-u">${zfSeg('foto')}<button type="button" class="tgl" data-act="tbl" data-v="pace" aria-pressed="false" aria-label="Als Tabelle" title="Tabelle">${ic('table')}</button></div></header>
<div class="fig zf-f" id="f-pace"></div>
<div class="zf-i"><p class="zf-p"><b id="zf-p"></b><span>/km</span></p><p class="zf-x" id="zf-x" aria-live="polite"></p><div class="zf-k"><button type="button" class="zf-b" data-act="zf-z">${ic('flag')}Als Ziel</button><button type="button" class="zf-b" id="zf-o" data-act="edit">${ic('edit')}Öffnen</button></div></div></section>`;
}
// Bögen einmal laden; g = tag | nacht
const zfLade = n => _zfB[n] || (_zfB[n] = new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = () => { delete _zfB[n]; nein(new Error('Bild ' + n)); }; i.src = `b/lauf-${n}.webp`; }));
function zfBau(el, W, H) {
  const z = _zf; if (!z) return; const { R, t } = z, n = R.length, eng = W < 620, Hr = eng ? 42 : 48, Hf = H - Hr, kopf = el.parentNode.querySelector('.zf-h').offsetHeight;
  const hr = clamp(Math.min(W * .15, (Hf - kopf) / 2.5), 84, 150), sc = hr / ZF_S.hoch, lb = eng ? 94 : 152;
  // acht Bahnen, hinten enger; Füße in der Bahnmitte
  const Y = [Hf - 7]; for (let i = 0, q = Math.min(hr * .235, (Hf - 7 - kopf - hr * .80) / 7.3); i < 8; i++) Y.push(Y[i] - q * (1 - i * .022));
  const frei = Math.floor((8 - n) / 2); R.forEach((r, i) => { const b = frei + n - 1 - i; r.b8 = b; r.y = (Y[b] + Y[b + 1]) / 2 + 2; r.sc = sc * (1 - b * .019); });
  let a = Math.min(...R.map(r => r.p)), b = Math.max(...R.map(r => r.p)); if (b - a < 40) { const m = (a + b) / 2; a = m - 20; b = m + 20; }
  const xr = W - 66 * sc - (eng ? 8 : 30), xl = lb + 128 * sc, X = p => xr - (p - a) / (b - a) * (xr - xl), P = x => a + (xr - x) / (xr - xl) * (b - a); R.forEach(r => { r.x = X(r.p); });
  const px = (xr - xl) / (b - a), st = [2, 5, 10, 15, 20, 30, 60, 120, 300, 600].find(q => q * px >= (eng ? 47 : 66)) || 1200, sub = { 2: 1, 5: 1, 10: 2, 15: 5, 20: 5, 30: 5, 60: 10, 120: 20, 300: 60, 600: 60 }[st] || 300;
  Object.assign(z, { el, W, H, Hf, Hr, kopf, lb, Y, X, P, st, sub, eng, lauf: 0, x0: lb - 8, x1: W - 6 });
  let m = ''; for (let q = Math.ceil(P(W - (eng ? 16 : 22)) / st) * st; X(q) > lb + (eng ? 4 : 12); q += st) m += `<span style="left:${X(q).toFixed(1)}px">${fmtDur(q)}</span>`;
  const jahr = new Set(R.map(r => r.s.d.slice(0, 4))).size > 1 && !eng;
  el.innerHTML = `<canvas class="zf-c" role="img" aria-label="Zielfoto der letzten ${n === 1 ? 'Einheit' : n + ' Einheiten'}. Am schnellsten ${paceFmt(t, Math.min(...R.map(r => r.p)))}, zuletzt ${paceFmt(t, R[n - 1].p)}."></canvas><i class="zf-sl" hidden></i>
<ol class="zf-l" style="width:${lb}px">${R.map((r, i) => `<li style="top:${((Y[r.b8] + Y[r.b8 + 1]) / 2).toFixed(1)}px"><button type="button" data-act="zf-r" data-v="${i}" aria-label="${esc(tagTab(r.s.d))}, ${esc(paceFmt(t, r.p))}${r.b ? ', am schnellsten' : ''}"><time>${jahr ? fDateY(r.s.d) : fDate(r.s.d)}</time><b>${fmtDur(r.p)}</b>${r.b ? '<i></i>' : ''}</button></li>`).join('')}</ol>
<div class="zf-m" style="height:${Hr}px" aria-hidden="true"><em style="width:${lb - 14}px">min/km</em>${m}</div>
<div class="zf-g" id="zf-g" style="--h:${Hr}px;--o:${kopf}px" tabindex="0" role="slider" aria-label="Pace auf dem Zielfoto" aria-valuemin="${Math.round(P(z.x1))}" aria-valuemax="${Math.round(P(z.x0))}"><i class="gl"></i><i class="ha"></i><b id="zf-t"></b><i class="kl"></i></div>`;
  z.cv = $('.zf-c', el); z.d = Math.min(2, window.devicePixelRatio || 1); z.cv.width = Math.round(W * z.d); z.cv.height = Math.round(H * z.d);
  zfBedien(z); zfMal(z); zfSetz(z.p, z.i);
}
// Bild zusammensetzen: Grund aus einer einzigen Spalte in die Breite gezogen, darauf die Läufer, darunter das Stahllineal
async function zfMal(z) {
  const dk = isDark(), g = dk ? 'nacht' : 'tag', nr = z.nr = (z.nr || 0) + 1; z.dk = dk; let B = null, M = null;
  const karte = z.el.closest('.zf'), neu = _zfK !== z.key && !calm() && window.IntersectionObserver; z.leer = zfGrund(z, dk, karte); const c = z.cv.getContext('2d'); c.drawImage(z.leer, 0, 0);
  if (neu) { z.el.classList.add('vor'); zfDunkel(z, c); }
  try { [B, M] = await Promise.all([zfLade(g), zfLade('maske')]); } catch (e) { karte.classList.add('ohne'); }
  if (_zf !== z || z.nr !== nr || !z.cv.isConnected) return;
  const v = z.voll = zfGrund(z, dk, karte), x = v.getContext('2d'), far = getComputedStyle(z.cv).color; x.imageSmoothingQuality = 'high';
  z.R.forEach((r, i) => {
    const s = r.sc * z.d, X = r.x * z.d, Y = r.y * z.d;
    if (!B) { x.beginPath(); x.arc(X - 14 * z.d, Y - 16 * z.d, 13 * z.d, 0, TAU2); x.fillStyle = far; x.globalAlpha = i === z.R.length - 1 ? 1 : .55; x.fill(); x.globalAlpha = 1; x.lineWidth = 2.5 * z.d; x.strokeStyle = r.b ? '#f0c24a' : '#fff'; x.stroke(); return; }
    x.drawImage(zfPuppe(B, M, r, far, i === z.R.length - 1), X - ZF_S.brust[r.f] * s, Y - ZF_S.boden * s, ZF_S.W * s, ZF_S.H * s);
  });
  zfLineal(z, x, dk);
  if (z.el.classList.contains('vor')) { if (z.da) zfLauf(z); } else { c.drawImage(v, 0, 0); }
}
const zfCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// Trikot in der Farbe der Trainingsart: die letzte Einheit satt, frühere blass; der schnellste trägt Gold am Kopf
function zfPuppe(B, M, r, far, jetzt) {
  const { W, H } = ZF_S, sx = r.f % 4 * W, sy = (r.f >> 2) * H, p = zfCv(W, H), x = p.getContext('2d'), q = zfCv(W, H), y = q.getContext('2d'), k = ZF_S.band[r.f]; x.drawImage(B, sx, sy, W, H, 0, 0, W, H);
  y.globalAlpha = jetzt ? 1 : .40; y.fillStyle = far; y.fillRect(0, k, W, H - k); y.globalAlpha = r.b ? 1 : jetzt ? 1 : .40; y.fillStyle = r.b ? '#f2b631' : far; y.fillRect(0, 0, W, k);
  y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.drawImage(M, sx, sy, W, H, 0, 0, W, H); x.globalCompositeOperation = 'multiply'; x.drawImage(q, 0, 0); return p;
}
const zfMix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
function zfGrund(z, dk, karte) {
  const { W, H, Hf, Y, d, kopf } = z, wi = karte.dataset.jahr === 'winter', li = dk ? 'nacht' : karte.dataset.licht, c = zfCv(W * d, H * d), x = c.getContext('2d'), h = Math.round(Hf * d), R = rng(4711);
  const F = dk ? { he: [[13, 18, 32], [5, 8, 14]], ba: [12, 20, 58], bw: [120, 128, 150], gr: wi ? [[84, 96, 126], [124, 136, 164]] : [[22, 44, 26], [40, 72, 38]], ka: [150, 156, 168], ta: [[88, 34, 31], [134, 54, 43]], wl: [186, 184, 186] }
    : { he: wi ? [[74, 86, 102], [38, 46, 58]] : [[52, 74, 58], [24, 40, 28]], ba: [20, 38, 96], bw: [226, 230, 236], gr: wi ? [[198, 209, 224], [236, 240, 247]] : [[74, 120, 42], [104, 156, 58]], ka: [222, 226, 230], ta: [[140, 53, 39], [178, 72, 51]], wl: [246, 242, 235] };
  const ton = { morgen: [1.03, .93, .82], tag: [1, 1, 1], abend: [1.02, .82, .68], nacht: [1, 1, 1] }[li] || [1, 1, 1], yk = Y[8] - 5, yg = yk - Math.max(14, (yk - kopf) * .34), yb = yg - Math.max(12, (yk - kopf) * .26);
  // Zuschauer hinter der Bande: jede Farbe in der Menge wird zu einem Streifen
  const bunt = [[196, 60, 52], [54, 92, 168], [226, 214, 190], [206, 152, 60], [70, 128, 104], [150, 160, 178], [236, 238, 240], [96, 62, 88]], St = []; for (let y = kopf * .30; y < yb - 2;) { const h = 1.2 + R() * 5.5; St.push([y, h, bunt[Math.floor(R() * bunt.length)], .10 + R() * .30]); y += h + R() * 5; }
  const farbe = y => {
    if (y < yb) { let q = zfMix(F.he[0], F.he[1], clamp(y / yb, 0, 1) ** .8); const t = clamp((y - kopf * .42) / (yb - kopf * .42), 0, 1); for (const [a, h, c, s] of St) if (y > a - 1 && y < a + h + 1) q = zfMix(q, c, s * t * (dk ? .34 : wi ? .80 : .74) * clamp(Math.min(y - a, a + h - y) + 1, 0, 1)); return q; } if (y < yg) { const f = (y - yb) / (yg - yb); return f < .10 || f > .90 ? F.bw : f > .42 && f < .56 ? zfMix(F.ba, F.bw, .72) : f > .66 && f < .74 ? zfMix(F.ba, [196, 40, 32], dk ? .35 : .8) : F.ba; }
    if (y < yk - 1) return zfMix(F.gr[0], F.gr[1], (y - yg) / (yk - yg)); if (y < yk + 3) return y < yk + 1.6 ? F.ka : [46, 16, 13];
    let q = zfMix(F.ta[0], F.ta[1], clamp((y - yk) / (Hf - yk), 0, 1)); for (let i = 0; i < 9; i++) { const b = 1.35 - i * .06, a = clamp(b - Math.abs(y - Y[i]) + .5, 0, 1); if (a > 0) q = zfMix(q, F.wl, a * .92); } return q;
  };
  // eine Spalte mit dem Eigenrauschen jeder Zeile, in die Breite gezogen: die Streifen eines echten Zielfotos
  const s = zfCv(1, h), sx = s.getContext('2d'), im = sx.createImageData(1, h); let lang = 0;
  for (let i = 0; i < h; i++) { lang = lang * .86 + (R() - .5) * .036; const y = (i + .5) / d, n = 1 + lang + (R() - .5) * (y > yk ? .085 : .05), q = farbe(y); for (let k = 0; k < 3; k++) im.data[i * 4 + k] = clamp(q[k] * ton[k] * n, 0, 255); im.data[i * 4 + 3] = 255; }
  sx.putImageData(im, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, 1, h, 0, 0, c.width, h);
  // Belichtung schwankt von Spalte zu Spalte, unter Flutlicht im Takt des Wechselstroms
  const w = c.width, u = zfCv(w, 1), ux = u.getContext('2d'), iu = ux.createImageData(w, 1); let l2 = 0;
  for (let i = 0; i < w; i++) { l2 = l2 * .7 + (R() - .5) * .02; const f = (dk ? Math.sin(i / d * .235) * .030 : 0) + l2 + (R() - .5) * (dk ? .028 : .016); iu.data[i * 4] = iu.data[i * 4 + 1] = iu.data[i * 4 + 2] = f > 0 ? 255 : 0; iu.data[i * 4 + 3] = clamp(Math.abs(f) * 255 * 1.5, 0, 255); }
  ux.putImageData(iu, 0, 0); x.drawImage(u, 0, 0, w, 1, 0, 0, w, h); x.imageSmoothingEnabled = true;
  const v = x.createLinearGradient(0, 0, 0, z.kopf * d * 1.25); v.addColorStop(0, 'rgba(4,8,14,.52)'); v.addColorStop(.7, 'rgba(4,8,14,.30)'); v.addColorStop(1, 'rgba(4,8,14,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  zfLineal(z, x, dk); return c;
}
// gebürstetes Stahllineal mit eingravierter Teilung
function zfLineal(z, x, dk) {
  const { W, Hf, Hr, d, X, P, st, sub, lb } = z, R = rng(99), h = Math.round(Hr * d), s = zfCv(1, h), sx = s.getContext('2d'), im = sx.createImageData(1, h), k = dk ? .80 : 1; let l = 0;
  for (let i = 0; i < h; i++) { const f = i / h; l = l * .5 + (R() - .5) * 15; let q = f < .045 ? 250 : f < .08 ? 232 : 214 - 34 * f + 10 * Math.sin(f * 9) + l + (R() - .5) * 9; if (f > .955) q = 92; for (let c = 0; c < 3; c++) im.data[i * 4 + c] = clamp((q + [-1, 0, 3][c]) * k * (dk ? [.94, .97, 1.06][c] : 1), 0, 255); im.data[i * 4 + 3] = 255; }
  sx.putImageData(im, 0, 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; const y0 = Math.round(Hf * d); x.drawImage(s, 0, 0, 1, h, 0, y0, W * d, h); x.imageSmoothingEnabled = true;
  const g = x.createLinearGradient(0, 0, W * d, 0); for (const [f, a] of [[0, .16], [.18, 0], [.36, .34], [.46, .05], [.66, 0], [.80, .28], [.92, 0], [1, .12]]) g.addColorStop(f, `rgba(255,255,255,${dk ? a * .45 : a})`); x.fillStyle = g; x.fillRect(0, y0, W * d, h);
  x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y0 - Math.round(1.5 * d), W * d, Math.round(1.5 * d));
  x.setTransform(d, 0, 0, d, 0, 0); for (let q = Math.ceil(P(W - 8) / sub) * sub; X(q) > lb - 4; q += sub) { const y = q % st === 0 ? 15 : 8, xx = Math.round(X(q) * d) / d; x.fillStyle = dk ? 'rgba(6,8,14,.92)' : 'rgba(16,18,24,.88)'; x.fillRect(xx - .7, Hf + 1, 1.4, y); x.fillStyle = `rgba(255,255,255,${dk ? .28 : .75})`; x.fillRect(xx + .7, Hf + 1, .9, y); }
  x.restore();
}
const zfDunkel = (z, c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(4,6,10,.74)'; c.fillRect(0, 0, z.cv.width, Math.round(z.Hf * z.d)); c.restore(); };
// Aufnahme: der Film läuft gleichmäßig, das Bild wächst von rechts nach links, wer durchs Ziel geht, bekommt seine Zeit
function zfLauf(z) {
  if (z.lauf || !z.voll) return; z.lauf = 1; _zfK = z.key; const c = z.cv.getContext('2d'), sl = $('.zf-sl', z.el), li = $$('.zf-l li', z.el), T = 3000, d = z.d, hf = Math.round(z.Hf * d); let t0 = 0, alt = z.cv.width; sl.hidden = false; sl.style.height = z.Hf + 'px';
  const ende = () => { z.el.classList.remove('vor'); sl.hidden = true; z.lauf = 0; c.drawImage(z.voll, 0, 0); zfSetz(z.P(z.W - 30), -1); zfGeh(z.R.length - 1, 900); };
  const bild = j => {
    if (_zf !== z || !z.cv.isConnected || !z.el.classList.contains('vor')) return; if (!t0) t0 = j; const f = Math.min(1, (j - t0) / T), x = Math.round(z.cv.width * (1 - f));
    if (alt > x) { c.drawImage(z.voll, x, 0, alt - x, hf, x, 0, alt - x, hf); alt = x; } sl.style.transform = `translateX(${(x / d).toFixed(1)}px)`;
    z.R.forEach((r, i) => { if (r.x >= x / d) li[i].classList.add('da'); }); $('#zf-p').textContent = fmtDur(clamp(z.P(x / d), Math.min(...z.R.map(r => r.p)), Math.max(...z.R.map(r => r.p)))); f < 1 ? requestAnimationFrame(bild) : ende();
  };
  requestAnimationFrame(bild);
}
// Haarlinie setzen: p = Pace, i = eingerasteter Läufer oder -1
function zfSetz(p, i) {
  const z = _zf; if (!z || !z.X) return; const x = clamp(z.X(p), z.x0, z.x1), g = $('#zf-g', z.el), r = z.R[i], best = Math.min(...z.R.map(q => q.p)); if (i < 0) p = z.P(x); z.p = p; z.i = i;
  g.style.transform = `translateX(${x.toFixed(1)}px)`; $('#zf-t', g).textContent = fmtDur(p); g.classList.toggle('fest', i >= 0); $('#zf-p').textContent = fmtDur(p);
  $$('.zf-l li', z.el).forEach((e, k) => e.classList.toggle('an', k === i));
  let h; const m = Math.round(1000 * (1 - best / p));
  if (r) h = `<b>${esc(fDate(r.s.d))} · ${esc(distFmt(z.t, r.s.km))} in ${fmtDur(r.s.sec)}</b><span>${r.p === best ? (z.R.length > 1 ? '<i></i>Dein schnellster im Zeitraum' : 'Deine einzige Einheit mit Zeit im Zeitraum') : `${r.p - best < 60 ? Math.round(r.p - best) + '\u00a0s' : fmtDur(r.p - best) + '\u00a0min'} hinter deinem schnellsten, ${m}\u00a0m auf 1\u00a0km`}</span>`;
  else { const vor = z.R.filter(q => p < q.p).length; h = `<b>5 km in ${fmtDur(p * 5)} · 10 km in ${fmtDur(p * 10)}</b><span>${vor === z.R.length ? 'schneller als alle hier' : vor ? `schneller als ${vor} von ${z.R.length} Einheiten` : 'langsamer als alle hier'}</span>`; }
  const o = $('#zf-o'); $('#zf-x').innerHTML = h; o.disabled = !r; if (r) o.dataset.id = r.s.id; else delete o.dataset.id;
  g.setAttribute('aria-valuenow', Math.round(p)); g.setAttribute('aria-valuetext', paceFmt(z.t, p) + (r ? ', ' + tagTab(r.s.d) : ''));
}
function zfGeh(i, ms = 420) {
  const z = _zf, r = z && z.R[i]; if (!r) return; const a = z.p, b = r.p; if (calm() || Math.abs(a - b) < .5 || z.lauf) { zfSetz(b, i); return; } let t0 = 0; const w = z.weg = {};
  const f = j => { if (_zf !== z || z.weg !== w || !z.cv.isConnected) return; if (!t0) t0 = j; const q = Math.min(1, (j - t0) / ms), e = 1 - (1 - q) ** 3; q < 1 ? (zfSetz(a + (b - a) * e, -1), requestAnimationFrame(f)) : zfSetz(b, i); }; requestAnimationFrame(f);
}
function zfBedien(z) {
  const { el } = z, g = $('#zf-g', el); let an = null;
  const geh = e => { const x = clamp(e.clientX - el.getBoundingClientRect().left - (an.dx || 0), z.x0, z.x1); let i = -1, q = z.eng ? 6 : 8; z.R.forEach((r, k) => { const d = Math.abs(r.x - x); if (d < q) { q = d; i = k; } }); z.weg = null; zfSetz(i < 0 ? z.P(x) : z.R[i].p, i); };
  el.onpointerdown = e => { if (e.target.closest('button') || z.lauf || e.button) return; an = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.target.closest('.zf-g') ? e.clientX - el.getBoundingClientRect().left - clamp(z.X(z.p), z.x0, z.x1) : 0, frei: e.pointerType === 'mouse' || !!e.target.closest('.zf-g') }; if (an.frei) { try { el.setPointerCapture(e.pointerId); } catch (_) { } g.classList.add('zieht'); geh(e); } };
  el.onpointermove = e => { if (!an || e.pointerId !== an.id) return; if (!an.frei) { if (Math.abs(e.clientX - an.x) < 5) return; an.frei = true; try { el.setPointerCapture(e.pointerId); } catch (_) { } g.classList.add('zieht'); } geh(e); };
  el.onpointerup = e => { if (!an || e.pointerId !== an.id) return; if (!an.frei) { an.dx = 0; geh(e); } an = null; g.classList.remove('zieht'); };
  el.onpointercancel = () => { an = null; g.classList.remove('zieht'); };
  g.onkeydown = e => {
    const S2 = z.R.map((r, i) => i).sort((a, b) => z.R[b].p - z.R[a].p), k = e.key, nah = d => { const l = d > 0 ? S2.filter(i => z.R[i].p < z.p - .01) : S2.filter(i => z.R[i].p > z.p + .01); return d > 0 ? l[0] : l[l.length - 1]; };
    if (k === 'ArrowRight' || k === 'ArrowLeft') { const p = Math.round(z.p) + (k === 'ArrowRight' ? -1 : 1), i = z.R.findIndex(r => Math.round(r.p) === p); zfSetz(i < 0 ? p : z.R[i].p, i); }
    else if (k === 'PageUp' || k === 'ArrowUp' || k === 'PageDown' || k === 'ArrowDown') { const i = nah(k === 'PageUp' || k === 'ArrowUp' ? 1 : -1); if (i != null) zfGeh(i); } else if (k === 'Home' || k === 'End') zfGeh(k === 'End' ? S2[S2.length - 1] : S2[0]); else return; e.preventDefault();
  };
}
// Aufnahme erst, wenn das Bild zu sehen ist, und nur einmal je Datenstand
function zfAuftritt(root) {
  if (_zfO) { _zfO.disconnect(); _zfO = null; } const el = $('.zf-f', root), z = _zf; if (!el || !z || z.el !== el || !el.classList.contains('vor')) return;
  _zfO = new IntersectionObserver(E => { if (!E[E.length - 1].isIntersecting) return; _zfO.disconnect(); _zfO = null; z.da = 1; zfLauf(z); }, { threshold: .45 }); _zfO.observe(el);
}
// Hell und Dunkel gewechselt
function zfLicht() { const z = _zf; if (z && z.cv && z.cv.isConnected && z.dk !== isDark() && !z.lauf) zfMal(z); }
// gewählte Pace als Ziel auf die Anzeigetafel
function zfZiel() {
  const z = _zf; if (!z || !_zt) return; const s = ztStand(), p = clamp(z.p, s.Z.lo, s.Z.hi); ztMerk(m => { m.z = m.z || {}; m.z[s.q.d] = Math.round(p * s.q.d); }); ztZeig(); const el = $('#card-ziel'); if (el) gleitZu(el);
}
