// ---------- Felder des Eingabe-Blatts: Tag, Uhr, Anstrengung, Bahn, Kreidestriche, Waagenband, Pausentimer ----------
const WTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const dayWord = d => ({ '0': 'Heute', '-1': 'Gestern', '-2': 'Vorgestern', '1': 'Morgen' })[dayDiff(today(), d)] || WTAG[pd(d).getDay()];
const dayLong = d => { const w = dayWord(d), n = WTAG[pd(d).getDay()]; return (w === n ? '' : n + ', ') + fDateY(d); };
const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
const dateFld = () => `<div class="dat" role="group" aria-label="Datum"><button type="button" class="rb" data-act="day" data-v="-1" aria-label="Ein Tag früher">${ic('back')}</button><label class="dlab"><b id="d-a">${okDate(E.d) ? dayWord(E.d) : 'Datum'}</b><span id="d-b">${okDate(E.d) ? dayLong(E.d) : 'bitte wählen'}</span><input type="date" data-f="d" aria-label="Datum" value="${esc(E.d)}" max="${addDays(today(), 1)}"></label><button type="button" class="rb" data-act="day" data-v="1" aria-label="Ein Tag später"${E.d >= addDays(today(), 1) ? ' disabled' : ''}>${ic('chev')}</button></div>`;
function dateSync() { const ok = okDate(E.d), a = $('#d-a'), b = $('#d-b'); if (!a) return; a.textContent = ok ? dayWord(E.d) : 'Datum'; b.textContent = ok ? dayLong(E.d) : 'bitte wählen'; const n = $('#sh-body [data-act=day][data-v="1"]'); if (n) n.disabled = ok && E.d >= addDays(today(), 1); }

// ----- Hallenuhr: Dauer am Zifferblatt ziehen, tippen oder eintragen -----
const polar = (r, a) => { const w = (a - 90) * Math.PI / 180; return [120 + r * Math.cos(w), 120 + r * Math.sin(w)].map(v => v.toFixed(2)); };
function sector(r0, r1, a) { if (a <= 0) return ''; if (a >= 359.9) return [[r1, 1], [r0, 0]].map(([r, w]) => `M120 ${120 - r}A${r} ${r} 0 1 ${w} 120 ${120 + r}A${r} ${r} 0 1 ${w} 120 ${120 - r}z`).join(''); const [x1, y1] = polar(r1, 0), [x2, y2] = polar(r1, a), [x3, y3] = polar(r0, a), [x4, y4] = polar(r0, 0), L = a > 180 ? 1 : 0; return `M${x1} ${y1}A${r1} ${r1} 0 ${L} 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 ${L} 0 ${x4} ${y4}z`; }
const CKT = (() => { let s = '', l = ''; for (let i = 0; i < 60; i++) { const [a, b] = polar(107.5, i * 6), [c, d] = polar(i % 5 ? 103 : 99.5, i * 6); if (i % 5) s += `M${a} ${b}L${c} ${d}`; else l += `M${a} ${b}L${c} ${d}`; } return [s, l]; })();
// Hallenuhr: gerendertes Bild (Wand, Gehäuse, leeres Blatt), darüber live Scheibe, Druck und Zeiger, zuletzt Schatten und Glas als Schleier
function clockHTML(big) {
  const r = big ? 80.5 : 77, zahl = big ? 15 : 19, n = big ? Array.from({ length: 12 }, (_, i) => i * 5 + 5) : [15, 30, 45, 60];
  return `<div class="ck${big ? ' xl' : ''}" id="ck"><div class="ckf"><i class="ckw"></i><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="ck0" cx="120" cy="120" r="132"/><circle class="ck1" cx="120" cy="120" r="113"/><path class="ckh" id="ck-h"/><path class="cks" id="ck-s"/><path class="ckt" d="${CKT[0]}"/><path class="ckt l" d="${CKT[1]}"/>${n.map(v => { const [x, y] = polar(r, v * 6); return `<text x="${x}" y="${(+y + zahl * .35).toFixed(1)}" font-size="${zahl}">${v}</text>`; }).join('')}`
    + `<g class="cku"><g id="ck-ks"><image href="b/uhr-zeiger-schatten.webp" x="96.7" y="3.6" width="46.6" height="155.2"/></g></g><g id="ck-k"><path class="ckz0" d="M117.6 146L118 60L118.6 30H121.4L122 60L122.4 146z"/><circle class="ckk" cx="120" cy="24" r="9.6"/><image href="b/uhr-zeiger.webp" x="100.6" y="7.48" width="38.8" height="147.4"/><circle class="ckd" cx="120" cy="24" r="5.4"/></g></svg><i class="ckl"></i><i class="ckr" data-act="ck-tap"></i><i class="ckb"></i></div></div>`;
}
const ckUnit = m => m != null && m >= 60 ? fmtHM(m) : 'Minuten';
let CK = null; // gezeigte Minuten des Zeigers, überdauert neu gezeichnete Blätter
function ckPaint(v) {
  const g = $('#ck'); if (!g) return; v = Math.max(0, v); const r = g.classList.contains('xl') ? 67 : 61, a = v < .02 ? 0 : Math.abs(v / 60 - Math.round(v / 60)) < .0004 ? 360 : v % 60 * 6, q = `rotate(${(a % 360).toFixed(2)} 120 120)`;
  $('#ck-s').setAttribute('d', sector(0, r, a)); $('#ck-h').setAttribute('d', v > 60.03 ? sector(0, r, 360) : ''); $('#ck-k').setAttribute('transform', q); $('#ck-ks').setAttribute('transform', q); g.style.setProperty('--zw', (a % 360).toFixed(2) + 'deg');
}
function clockSync() {
  const g = $('#ck'); if (!g) return; const m = clamp(parseNum(E.min) || 0, 0, 1440); $('#ck-u').textContent = ckUnit(m || null); g.classList.toggle('leer', !m);
  const el = $('#sh-body .ckz input'); if (el) el.style.setProperty('--n', Math.max(2, String(E.min || '').length));
  const auf = !CK; CK ||= { v: 0 }; cancelAnimationFrame(CK.raf); const v0 = CK.v, d = m - v0; if (calm() || g.classList.contains('zieht') || Math.abs(d) < .01) { CK.v = m; ckPaint(m); return; }
  // Zeiger läuft mit kleinem Nachschwingen, aber nie über eine volle Stunde hinaus
  const c = m % 60 ? 1.15 : 0, dur = clamp(420 + Math.abs(d) * 8, 460, 1150), t0 = performance.now() + (auf ? 340 : 0), K = CK;
  const f = t => { if (K !== CK || !g.isConnected) return; const p = clamp((t - t0) / dur, 0, 1), q = p - 1, e = 1 + (c + 1) * q ** 3 + c * q * q; K.v = p < 1 ? v0 + d * (p > 0 ? e : 0) : m; ckPaint(K.v); if (p < 1) K.raf = requestAnimationFrame(f); }; ckPaint(v0); K.raf = requestAnimationFrame(f);
}
const ckAng = (x, y) => { const r = $('#ck .ckf').getBoundingClientRect(), a = Math.atan2(x - r.left - r.width / 2, r.top + r.height / 2 - y) * 180 / Math.PI; return (a + 360) % 360; };
function ckAt(x, y) { const m = Math.round(ckAng(x, y) / 30) * 5, h = Math.floor(Math.max(0, (parseNum(E.min) || 0) - 1) / 60); setMin(clamp((m || 60) + (h > 0 ? h * 60 : 0), 5, 1440)); }
// Griff ziehen: rastet alle fünf Minuten, über die Zwölf zählt es die nächste Stunde
function ckDrag(e, kn) {
  let acc = parseNum(E.min) || 0, last = ckAng(e.clientX, e.clientY); try { kn.setPointerCapture(e.pointerId); } catch (x) { } $('#ck').classList.add('zieht');
  const mv = m => { const a = ckAng(m.clientX, m.clientY); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; acc = clamp(acc + d / 6, 0, 1440); const v = Math.round(acc / 5) * 5; if (String(v || '') !== E.min) setMin(v || null); CK.v = acc; ckPaint(acc); };
  const up = () => { kn.removeEventListener('pointermove', mv); $('#ck')?.classList.remove('zieht'); if (E) clockSync(); }; kn.addEventListener('pointermove', mv); kn.addEventListener('pointerup', up, { once: true }); kn.addEventListener('pointercancel', up, { once: true });
}
function setMin(v) { E.min = v == null ? '' : String(v); E.minAuto = false; E.minFrom = null; const el = $('#sh-body input[data-f=min]'); if (el) el.value = E.min; clockSync(); minHintSync(); saveDraftSoon(); }
function durHTML(big) {
  return `<section class="blk dur"><h3>Dauer</h3><div class="durg">${clockHTML(big)}<div class="durb"><label class="ckz"><input data-f="min" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Dauer in Minuten" value="${esc(E.min)}" placeholder="0"><span id="ck-u">${ckUnit(parseNum(E.min))}</span></label><div class="pm"><button type="button" data-act="min-add" data-v="-5" aria-label="Fünf Minuten weniger">−5</button><button type="button" data-act="min-add" data-v="5" aria-label="Fünf Minuten mehr">+5</button></div><div class="qk">${[30, 45, 60, 90].map(v => `<button type="button" class="mini" data-act="min-set" data-v="${v}">${v}</button>`).join('')}</div></div><p class="hint" id="min-h">${minHint()}</p></div></section>`;
}
function minHintSync() { const h = $('#min-h'); if (h) h.innerHTML = minHint(); }

// ----- Anstrengung: eins bis zehn Scheiben auf der Hülse -----
const rpeHTML = t => `<section class="blk rpb"><h3>Anstrengung</h3><div class="rpe" role="group" aria-label="Anstrengung von 1 bis 10" style="${tint(t)}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" data-act="rpe" data-v="${n}" aria-pressed="${E.rpe === n}" class="${E.rpe >= n ? 'on' : ''}" style="--n:${n}" aria-label="${n}, ${RPE_T[n].split(',')[0]}"><i></i><b>${n}</b></button>`).join('')}</div><div class="rpe-t" id="rpe-t">${rpeText()}</div></section>`;
function setRpe(v) { if (v === E.rpe) return; E.rpe = v; rpeSync(); saveDraftSoon(); }
function rpeSync() { $$('#sh-body .rpe button').forEach(x => { const n = +x.dataset.v; x.setAttribute('aria-pressed', String(n === E.rpe)); x.classList.toggle('on', n <= (E.rpe || 0)); }); $('#rpe-t').innerHTML = rpeText(); }

// ----- Laufbahn und Becken: die gerenderte Anlage von oben. Darauf läuft das Licht deiner Strecke, daneben letztes und schnellstes Mal zur selben Zeit -----
function trkCam3(W, H, C, T, fov) {
  const s = (a, b) => a.map((v, i) => v - b[i]), n = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = n(s(T, C)), r = n(x(f, [0, 0, 1])), u = x(r, f), k = W / 2 / Math.tan(fov / 2); return (X, Y, Z = 0) => { const v = s([X, Y, Z], C), w = d(v, f); return [W / 2 + d(v, r) / w * k, H / 2 - d(v, u) / w * k, k / w]; };
}
// Kameras und Maße wie in tools/halle/ueber.py, damit das Licht genau auf den Bahnen liegt
const FCAM = { t: trkCam3(640, 260, [40, -118, 44], [4.49, 3.17, 4.81], 1.1609), p: trkCam3(640, 260, [13, -19, 6.3], [.93, .61, -.04], 1.1734) };
const BA = { A: 36, R: 25, M: 26.025, L: 2.05 }, BCU = Math.PI * BA.M, BTO = 2 * BCU + 4 * BA.A;
function bahnAt(m, r) {
  let s = ((m % 400) + 400) % 400 / 400 * BTO; const q = BA.R + r; if (s < BCU) return [BA.A + Math.sin(s / BA.M) * q, -Math.cos(s / BA.M) * q]; s -= BCU; if (s < 2 * BA.A) return [BA.A - s, q]; s -= 2 * BA.A;
  if (s < BCU) return [-BA.A - Math.sin(s / BA.M) * q, Math.cos(s / BA.M) * q]; return [-BA.A + s - BCU, -q];
}
const beckenAt = (m, y) => { m = ((m % 50) + 50) % 50; return [12.5 - (m < 25 ? m : 50 - m), y]; };
const pth = (P, pts, close) => pts.map((p, i) => { const q = P(...p); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + (close ? 'z' : '');
// Bild nach Design, Tageszeit und Jahreszeit; bis es da ist (oder ohne Bilder) gilt die Zeichnung mit derselben Kamera
const fldMood = () => isDark() ? 'nacht' : Stage.hour(), fldUrl = pool => `b/feld-${pool ? 'becken' : Stage.sea().s[0] > .5 ? 'schnee' : 'bahn'}-${fldMood()}.webp`, _fi = {};
function fieldLoad(u, cb) { const f = _fi[u] = _fi[u] || { ok: 0, cb: [] }; if (f.ok) { cb && cb(); return; } cb && f.cb.push(cb); if (f.i) return; f.i = new Image(); f.i.onload = () => { const z = () => { f.ok = 1; f.cb.splice(0).forEach(c => c()); }; f.i.decode ? f.i.decode().then(z, z) : z(); }; f.i.onerror = () => { f.i = null; f.cb = []; }; f.i.src = u; }
const _fz = {};
function fieldDraw(pool) {
  const k = pool ? 'p' : 't', P = FCAM[k]; if (_fz[k]) return _fz[k]; let h = '';
  if (pool) { const L = 12.5, B = 5; h += `<path class="pw" d="${pth(P, [[-L, -B], [L, -B], [L, B], [-L, B]], 1)}"/>`; for (let i = 0; i <= 4; i++) h += `<path class="${i % 4 ? 'pl2' : 'pe'}" d="${pth(P, [[-L, -B + i * 2.5], [L, -B + i * 2.5]])}"/>`; h += `<path class="pe" d="${pth(P, [[-L, -B], [-L, B]])}"/><path class="pe" d="${pth(P, [[L, -B], [L, B]])}"/>`; }
  else { const ov = o => Array.from({ length: 121 }, (_, i) => bahnAt(i / 120 * 400, o)); h += `<path class="to" d="${pth(P, ov(17), 1)}"/><path class="tt2" d="${pth(P, ov(12.3), 1)}"/><path class="ti" d="${pth(P, ov(-.2), 1)}"/>`; for (let i = 0; i <= 6; i++) h += `<path class="tl${i % 6 ? '' : ' r'}" d="${pth(P, ov(i * BA.L), 1)}"/>`; h += `<path class="tz" d="${pth(P, [[BA.A, -BA.R], [BA.A, -BA.R - 12.3]])}"/>`; }
  return _fz[k] = h;
}
// Anzeigetafel im Bild als Zieluhr: Ecken oben links, oben rechts, unten links in Metern
const FTAF = { t: [[-2.8, 52.55, 17.2], [26.82, 57.33, 17.2], [-2.8, 52.55, 4]], p: [[5.6, 5.95, 6.8], [9.6, 7.55, 6.8], [5.6, 5.95, 4.8]] };
const RSEG = 9, RLIC = [['be', 3.08, 3.75], ['la', 7.18, 1.25], ['me', 5.13, -1.25]]; // Bahn im Stadion, Bahn im Becken
let RN = null;
function tafM(k) { const [a, b, c] = FTAF[k].map(p => FCAM[k](...p)); return `matrix(${[(b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 44, (c[1] - a[1]) / 44, a[0], a[1]].map(v => v.toFixed(4)).join(' ')})`; }
function fieldMount() {
  const a = $('#tk-s'), t = typeById(E.t), pool = isPool(t), u = fldUrl(pool); if (a.dataset.u === u && a.firstElementChild) return; const w = a.dataset.u && a.dataset.p === String(pool) ? RN : null; a.dataset.u = u; a.dataset.p = pool; a.parentNode.dataset.m = fldMood(); const da = _fi[u] && _fi[u].ok;
  a.innerHTML = `<img class="fd-b${da ? ' da' : ''}" alt="" draggable="false"${da ? ` src="${u}"` : ''}><svg class="tk" viewBox="0 0 640 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>${[['me', 'var(--tc)'], ['la', '#ffb545'], ['be', '#5cb6ff']].map(([k, c]) => `<radialGradient id="rn-${k}"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".26" stop-color="${c}" stop-opacity=".62"/><stop offset=".55" stop-color="${c}" stop-opacity=".2"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><g class="fd-z">${fieldDraw(pool)}</g><path class="fd-o"/><g class="fd-t la">${'<path/>'.repeat(RSEG)}</g><path class="fd-h"/><g class="fd-t me">${'<path/>'.repeat(RSEG)}</g><g class="fd-t kern">${'<path/>'.repeat(RSEG)}</g>${RLIC.map(([k]) => `<g class="fd-l ${k}"><ellipse class="fd-s" rx="2.1" ry=".85"/><circle class="fd-g" cy="-1.5" r="6.4" fill="url(#rn-${k})"/><circle class="fd-k" cy="-1.5" r="1.45"/></g>`).join('')}<text class="fd-a" transform="${tafM(pool ? 'p' : 't')}" x="50" y="22" text-anchor="middle" dominant-baseline="central"></text></svg>`;
  if (!da) fieldLoad(u, () => { const im = $('.fd-b', a); if (im && a.dataset.u === u) { im.src = u; requestAnimationFrame(() => im.classList.add('da')); } });
  RN = { pool, P: FCAM[pool ? 'p' : 't'], el: $('.tk', a), von: 0, x: { me: 0, la: 0, be: 0 }, o: { me: 0, la: 0, be: 0, gh: 0, old: 0 }, sek: 0, gelb: 0, g: clamp(640 / (a.clientWidth || 640), 1, 1.4), t: null, raf: 0, ...(w ? { von: w.von, x: w.x, o: w.o, sek: w.sek, gelb: w.gelb } : {}) };
}
const rnAt = (m, bahn) => RN.pool ? beckenAt(m, bahn) : bahnAt(m, bahn);
// Lichtband auf der Bahn: echte Breite in Metern, dadurch vorn breit und hinten schmal
function rnBand(a, b, bahn, w) {
  if (b - a < .05) return ''; const n = Math.max(1, Math.ceil((b - a) / (RN.pool ? 25 : 5))), l = [], r = [], z = RN.pool ? .02 : .03; for (let i = 0; i <= n; i++) { const m = a + (b - a) * i / n; for (const [s, q] of [[-w, l], [w, r]]) { const p = rnAt(m, bahn + s), v = RN.P(p[0], p[1], z); q.push(v[0].toFixed(1) + ' ' + v[1].toFixed(1)); } } return 'M' + l.join('L') + 'L' + r.reverse().join('L') + 'z';
}
function rnPaint() {
  const R = RN, S = R.el, bahn = Object.fromEntries(RLIC.map(([k, a, b]) => [k, R.pool ? b : a])), w = R.pool ? .42 : .74, set = (e, d) => e.setAttribute('d', d), op = (e, v) => { e.style.opacity = v.toFixed(3); };
  const teile = (g, k, a, b, bw, ab = 0) => { const l = $(g, S).children; for (let i = 0; i < RSEG; i++) { set(l[i], rnBand(a + (b - a) * i / RSEG, a + (b - a) * (i + 1.02) / RSEG, bahn[k], bw)); l[i].style.opacity = (ab + (1 - ab) * ((i + 1) / RSEG) ** 1.5).toFixed(2); } };
  const an = R.o.me > .01, gh = R.o.gh > .01; $('.fd-t.me', S).style.display = $('.fd-t.kern', S).style.display = $('.fd-h', S).style.display = an ? '' : 'none'; $('.fd-t.la', S).style.display = gh ? '' : 'none';
  if (an) { teile('.fd-t.me', 'me', R.von, R.von + R.x.me, w, .3); teile('.fd-t.kern', 'me', R.von, R.von + R.x.me, w * (R.pool ? .42 : .3), R.pool ? .3 : .12); set($('.fd-h', S), rnBand(R.von, R.von + R.x.me, bahn.me, w * 2.6)); op($('.fd-t.me', S), R.o.me); op($('.fd-t.kern', S), R.o.me); op($('.fd-h', S), R.o.me); }
  if (gh) { teile('.fd-t.la', 'la', R.von, R.von + R.x.la, w * .62); op($('.fd-t.la', S), R.o.gh); }
  const ta = $('.fd-a', S), tx = R.sek > 0 ? fmtDur(Math.round(R.sek)) : ''; if (ta.textContent !== tx) { ta.textContent = tx; ta.style.fontSize = Math.min(32, 142 / Math.max(4, tx.length)) + 'px'; } ta.classList.toggle('la', !!R.gelb);
  const old = $('.fd-o', S); if (R.o.old > .01 && !R.pool) { if (!old.getAttribute('d')) { const e = q => Array.from({ length: 81 }, (_, i) => bahnAt(i * 5, q)); old.setAttribute('d', pth(R.P, e(bahn.me + w * .5), 1) + pth(R.P, e(bahn.me - w * .5), 1)); } } op(old, R.pool ? 0 : R.o.old);
  for (const [k] of RLIC) { const g = $('.fd-l.' + k, S), p = rnAt(R.von + R.x[k], bahn[k]), v = R.P(p[0], p[1], 0), s = Math.max(R.pool ? 4.4 : 3.6, v[2] * (R.pool ? .24 : 1)); g.setAttribute('transform', `translate(${v[0].toFixed(2)} ${v[1].toFixed(2)}) scale(${(s * R.g).toFixed(3)})`); op(g, R.o[k]); g.style.display = R.o[k] > .01 ? '' : 'none'; }
}
// Ziele aus den Eingaben: ohne eigene Strecke läuft das letzte Mal allein, sonst alle drei bis zur selben Zeit
function rnZiel() {
  const R = RN, km = kmOf(), sec = secOf(), c = runCmp(), lap = R.pool ? 25 : 400, teil = d => { const m = d % lap || lap; return [d - m, m]; }, Z = { von: R.von, x: { ...R.x }, o: { me: 0, la: 0, be: 0, gh: 0, old: 0 }, sek: sec || 0, gelb: 0 };
  if (km > 0) {
    const [von, m] = teil(km * 1000); Z.von = von; Z.x.me = m; Z.o.me = 1; Z.o.old = von > 0 ? 1 : 0;
    if (sec) for (const [r, k] of [[c.last, 'la'], [c.best, 'be']]) if (r && !(k === 'be' && c.last === c.best)) { const x = sec / (r.sec / r.km) * 1000; if (x > 0 && Math.abs(x - km * 1000) < lap * .92) { Z.x[k] = x - von; Z.o[k] = 1; } }
  } else if (c.last) { const [von, m] = teil(c.last.km * 1000); Z.von = von; Z.x.la = m; Z.o.la = 1; Z.o.gh = 1; if (!sec) { Z.sek = c.last.sec; Z.gelb = 1; } }
  return Z;
}
function rnGo(now) {
  const R = RN; if (!R) return; const Z = rnZiel(), leer = !R.t, par = Math.round(Z.von / 25) % 2 !== Math.round(R.von / 25) % 2; cancelAnimationFrame(R.raf);
  if (R.pool && par) R.x = { me: 0, la: 0, be: 0 }; if (!R.o.me && Z.o.me) R.x.me = 0; if (!R.o.la && Z.o.la) R.x.la = Z.o.gh ? 0 : R.x.me; if (!R.o.be && Z.o.be) R.x.be = R.x.me; R.von = Z.von; R.t = Z; if (R.gelb !== Z.gelb) { R.sek = 0; R.gelb = Z.gelb; }
  if (calm()) { R.x = { ...Z.x }; R.o = { ...Z.o }; R.sek = Z.sek; rnPaint(); return; }
  const a = { x: { ...R.x }, o: { ...R.o }, s: R.sek }, weg = Math.max(...['me', 'la', 'be'].map(k => Z.o[k] ? Math.abs(Z.x[k] - a.x[k]) : 0)) / (R.pool ? 25 : 400), dur = weg < .002 ? (Z.sek === R.sek ? 260 : 700) : 420 + 1500 * Math.min(1, weg) ** .7, t0 = performance.now() + (leer ? 420 : 0);
  const f = t => { if (RN !== R || !R.el.isConnected) return; const p = clamp((t - t0) / dur, 0, 1), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, q = Math.min(1, p * 4); for (const k in R.x) R.x[k] = a.x[k] + (Z.x[k] - a.x[k]) * e; for (const k in R.o) R.o[k] = a.o[k] + (Z.o[k] - a.o[k]) * q; R.sek = a.s + (Z.sek - a.s) * e; rnPaint(); if (p < 1) R.raf = requestAnimationFrame(f); };
  rnPaint(); R.raf = requestAnimationFrame(f);
}
function runCmp() {
  const t = typeById(E.t), km = kmOf(), all = getReal().sessions.filter(s => s.t === E.t && s.id !== E.id && s.km > 0 && s.sec > 0 && (!okDate(E.d) || s.d <= E.d)), lim = km > 0 ? km * .9 : 0, l = all.filter(s => s.km >= lim), v = s => paceVal(t, s), hi = t.pace === 'kmh';
  return { last: all[all.length - 1] || null, best: l.reduce((b, s) => !b || (hi ? v(s) > v(b) : v(s) < v(b)) ? s : b, null), lim, any: all.length };
}
function paceDiff(t, v, s) { const w = paceVal(t, s), d = t.pace === 'kmh' ? v - w : w - v, a = Math.abs(d), eq = t.pace === 'kmh' ? a < .05 : a < .5; return [eq ? 0 : Math.sign(d), eq ? 'gleich schnell' : (t.pace === 'kmh' ? fmt(a, 1) + '\u00a0km/h' : a >= 60 ? fmtDur(a) + '\u00a0min' : Math.round(a) + '\u00a0s') + (d > 0 ? ' schneller' : ' langsamer')]; }
// große Zahl, kleine Einheit; ohne Werte eine leise Vorlage
function paceBig(t, v) { const w = v == null ? { kmh: '0,0\u00a0km/h', minkm: '0:00\u00a0/km' }[t.pace] || '0:00\u00a0/100\u00a0m' : paceFmt(t, v), i = w.search(/[\u00a0 \u202f]/); return i < 0 ? esc(w) : `${esc(w.slice(0, i))}<i>${esc(w.slice(i + 1))}</i>`; }
function runBox() {
  const t = typeById(E.t), km = kmOf(), sec = secOf(), v = paceVal(t, { km, sec }), c = runCmp(), pool = isPool(t), rows = [];
  const row = (r, cls, l) => { const d = v != null ? paceDiff(t, v, r) : null; rows.push(`<li><i class="cd ${cls}"></i><span><b>${l}</b>${distFmt(t, r.km)}, ${esc(paceFmt(t, paceVal(t, r)))}</span>${d ? `<em class="${d[0] > 0 ? 'up' : d[0] < 0 ? 'dn' : ''}">${d[1]}</em>` : ''}</li>`); };
  if (c.last) row(c.last, 'la', `Letztes Mal, ${fDate(c.last.d)}`); if (c.best && c.best !== c.last) row(c.best, 'be', c.lim ? `Schnellstes Mal ab ${distFmt(t, c.lim)}` : 'Schnellstes Mal');
  const lap = pool ? 25 : 400, m = km > 0 ? Math.round(km * 1000) : 0, n = Math.floor(m / lap), r = m % lap, laps = t.pace === 'kmh' || !n ? '' : pool ? `${n} ${n === 1 ? 'Bahn' : 'Bahnen'}${r ? ` und ${r}\u00a0m` : ''} im 25-m-Becken` : `${n} ${n === 1 ? 'Stadionrunde' : 'Stadionrunden'}${r ? ` und ${r}\u00a0m` : ''}`;
  const alt = v == null ? '' : t.pace === 'minkm' ? fmt(3600 / v, 1) + '\u00a0km/h' : t.pace === 'kmh' ? fmtDur(3600 / v) + '\u00a0/km' : '', pr = hintPR();
  return `<div class="tkp${v == null ? ' leer' : ''}"><span>${t.pace === 'kmh' ? 'Tempo' : 'Pace'}</span><b id="sh-pace">${paceBig(t, v)}</b><small>${[alt, laps].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</small></div><!--|-->${pr ? lm3(1) + pr : ''}<!--|-->${rows.join('')}`;
}
const lm3 = on => `<span class="lm3${on ? ' an' : ''}" aria-hidden="true"><i></i><i></i><i></i></span>`;
let _rt = 0;
function runSync(now) { const go = () => { if (!E || !$('#tk-s')) return; fieldMount(); rnGo(); const [x, r, y] = runBox().split('<!--|-->'); $('#tk-b').innerHTML = x; $('#tk-e').innerHTML = r; $('#tk-c').innerHTML = y; }; clearTimeout(_rt); if (now) go(); else { const p = $('#sh-pace'); if (p) { const t = typeById(E.t); p.innerHTML = paceBig(t, paceVal(t, { km: kmOf(), sec: secOf() })); } _rt = setTimeout(go, 160); } }
// wäre dieser Eintrag ein Rekord? Rechnet ihn mit denselben Formeln wie die Auswertung probeweise mit
function hintPR() {
  if (!okDate(E.d)) return ''; const t = typeById(E.t), pid = '_probe', id = E.id, ms = {}; for (const [k, m] of Object.entries(S.months)) ms[k] = id && m.s && m.s[id] ? { ...m, s: { ...m.s, [id]: { del: true } } } : m;
  const e = { d: E.d, t: E.t, u: Date.now() }; if (t.kind === 'distance') { e.km = kmOf(); e.sec = secOf(); if (!(e.km > 0)) return ''; } else if (t.kind === 'score') { const x = scoreNow(); if (!x) return ''; Object.assign(e, x); } else return '';
  ms._p = { s: { [pid]: e } }; const p = derive(ms).prs.filter(x => x.sid === pid); if (!p.length) return ''; const x = prText(p[0]); return `<span><b>Neue Bestleistung:</b> ${esc(x.what)} ${esc(x.val)}</span>`;
}

// ----- Kreide: eine Runde, ein Strich; Ziffern als Handschrift aus Mittellinien -----
const KZ = { 0: [60, 'M31 6C13 7 7 32 7 54C8 81 18 97 31 96C48 95 55 71 53 46C51 20 42 1 25 8'], 1: [44, 'M8 29C17 22 25 13 30 5C30 35 29 66 30 97'], 2: [60, 'M9 27C11 10 24 3 36 6C49 10 51 27 43 42C34 60 18 79 7 94C22 91 40 91 56 93'], 3: [58, 'M9 14C18 4 35 2 43 11C52 21 46 39 26 46C44 46 55 57 52 73C49 91 29 101 8 89'],
  4: [62, 'M35 5C28 26 18 48 7 65C24 64 42 63 58 62', 'M44 39C43 60 42 80 42 98'], 5: [58, 'M18 8C16 20 14 32 13 45C25 37 43 38 50 52C57 70 45 94 26 96C17 97 11 94 6 89', 'M18 8C28 8 39 7 50 6'], 6: [57, 'M45 6C27 16 11 41 9 65C8 85 19 97 32 96C46 94 53 80 50 67C47 54 33 50 21 58C15 62 11 69 10 77'],
  7: [58, 'M7 9C24 8 40 8 55 7C43 34 33 64 26 97', 'M17 53C27 52 37 51 47 50'], 8: [57, 'M43 14C35 3 17 5 14 19C12 35 29 42 38 51C52 63 51 87 34 94C19 100 5 88 10 71C14 54 36 46 43 31C46 23 46 17 40 11'], 9: [57, 'M47 25C42 9 26 3 16 14C6 26 10 46 24 49C38 50 47 37 48 22C49 48 42 76 25 97'], '+': [58, 'M29 32C29 47 29 61 28 76', 'M7 54C21 53 36 53 51 52'], ' ': [22], '\u202f': [14] };
let _kz = '';
function kreideZahl(txt, alt) {
  let x = 6, h = '', k = 0; const R = rng(7), neu = !alt && _kz !== txt ? _kz : null;
  [...txt].forEach((c, i) => { const [w, ...st] = KZ[c] || KZ[' ']; const jx = (R() - .5) * 3, jy = (R() - .5) * 5, da = neu != null && neu[i] !== c; st.forEach(d => { const a = da ? ` neu" style="--i:${k++}` : ''; h += `<g transform="translate(${(x + jx).toFixed(1)} ${jy.toFixed(1)})"><path class="kz a${a}" pathLength="1" d="${d}"/><path class="kz b${a}" pathLength="1" d="${d}" transform="translate(${(R() * 2.6 - .4).toFixed(1)} ${(R() * 2 - 1.4).toFixed(1)})"/></g>`; }); x += w + 5; });
  if (!alt) _kz = txt; return `<svg class="kza" viewBox="0 -4 ${x + 4} 108" style="--w:${((x + 4) / 108).toFixed(3)}" aria-hidden="true">${h}</svg>`;
}
function tallyHTML(n) {
  const c = Math.min(n, 60), gs = Math.ceil(c / 5), R = rng(41); let h = ''; const st = (x1, y1, x2, y2, k) => { const j = () => (R() - .5) * 3.4, d = `M${(x1 + j()).toFixed(1)} ${(y1 + j()).toFixed(1)}Q${((x1 + x2) / 2 + j() * 1.4).toFixed(1)} ${((y1 + y2) / 2 + j()).toFixed(1)} ${(x2 + j()).toFixed(1)} ${(y2 + j()).toFixed(1)}`, w = k === c - 1 && _tal != null && c > _tal ? ' neu' : ''; return `<path class="kr a${w}" pathLength="100" d="${d}"/><path class="kr b${w}" pathLength="100" d="${d}" transform="translate(${(R() * 1.8 - .4).toFixed(1)} ${(R() - .5).toFixed(1)})"/>`; };
  for (let g = 0; g < gs; g++) { let s = ''; for (let i = 0; i < 5 && g * 5 + i < c; i++) s += i < 4 ? st(12 + i * 13, 8, 10 + i * 13, 58, g * 5 + i) : st(2, 46, 60, 18, g * 5 + 4); h += `<svg viewBox="0 0 64 66" aria-hidden="true">${s}</svg>`; }
  _tal = n; const b = $('#sc-t'); if (b) b.style.setProperty('--tg', gs > 10 ? .62 : gs > 5 ? .78 : 1); return h + (n > 60 ? `<span class="tmore">+${n - 60}</span>` : '');
}
let _tal = null;

// ----- Körpergewicht: Skalenband zum Schieben -----
const TP = 11; // Pixel je 0,1 kg
function tapeHTML(base) { const a = Math.round(base) - 9, n = 18; return `<div class="tape" id="tape" data-a="${a}" aria-hidden="true"><div class="tpi" style="width:calc(100% + ${n * 10 * TP}px)"><div class="tpt" style="left:calc(50% - ${n * 5 * TP}px);width:${n * 10 * TP + 3}px">${Array.from({ length: n + 1 }, (_, i) => `<b style="left:${i * 10 * TP}px">${a + i}</b>`).join('')}</div></div></div><i class="tpn" aria-hidden="true"></i><i class="tpr" aria-hidden="true"></i>`; }
function tapeTo(v, smooth) { const t = $('#tape'); if (!t || v == null) return; const x = (v - +t.dataset.a) * 10 * TP; t._own = performance.now(); if (x < 0 || x > 180 * TP) { t.parentNode.innerHTML = tapeHTML(v); tapeWire(v); return; } if (smooth && !calm()) t.scrollTo({ left: x, behavior: 'smooth' }); else t.scrollLeft = x; }
function tapeWire(at) {
  const t = $('#tape'); if (!t) return; const lw = getReal().weights.filter(w => !okDate(E.d) || w.d <= E.d).pop(), v = parseNum(E.kg); tapeTo(at ?? v ?? (lw ? lw.kg : 75)); let hand = false; const on = () => { hand = true; }; t.addEventListener('pointerdown', on); t.addEventListener('touchstart', on, { passive: true }); t.addEventListener('wheel', on, { passive: true });
  t.addEventListener('scroll', () => { if (!hand || !E) return; const v = clamp(+t.dataset.a + t.scrollLeft / TP / 10, 25, 350), s = str(+v.toFixed(1)); if (s === E.kg) return; E.kg = s; const el = $('#sh-body input[data-f=kg]'); if (el) el.value = s; bodySync(); saveDraftSoon(); }, { passive: true });
  // mit der Maus ziehen (Finger scrollen von selbst)
  t.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; const x0 = e.clientX, s0 = t.scrollLeft; t.setPointerCapture(e.pointerId); t.style.cursor = 'grabbing'; const mv = m => { t.scrollLeft = s0 - (m.clientX - x0); }, up = () => { t.removeEventListener('pointermove', mv); t.style.cursor = ''; }; t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up, { once: true }); t.addEventListener('pointercancel', up, { once: true }); });
}
const BODY = { kg: ['kg', 1, 'Gewicht'], bf: ['%', 1, 'Körperfett'], wc: ['cm', 1, 'Bauchumfang'] };
function bodyDelta(k) {
  const v = parseNum(E[k]), p = getReal().body.filter(b => b.d < E.d && b[k] > 0).pop(), [u, n] = BODY[k]; if (!p) return v == null ? '' : 'Erste Messung';
  if (v == null) return `zuletzt ${fmtA(p[k], 2)}\u00a0${u} am ${fDate(p.d)}`; const d = v - p[k]; return Math.abs(d) < .05 ? `unverändert seit ${fDate(p.d)}` : `<b>${fmtS(d, n)}\u00a0${u}</b> seit ${fDate(p.d)}`;
}
function bodySync() { for (const k of ['kg', 'bf', 'wc']) { const o = $('#bd-' + k); if (o) o.innerHTML = bodyDelta(k); } const g = $('#bd-goal'); if (g) g.innerHTML = goalTxt(); }
function goalTxt() { const g = S.settings.goals.weight, v = parseNum(E.kg); if (!g || v == null) return ''; const d = v - g; return Math.abs(d) < .05 ? 'Genau dein Zielgewicht.' : `Noch ${fmtA(Math.abs(d), 1)}\u00a0kg bis zu deinem Ziel (${fmtA(g, 1)}\u00a0kg).`; }

// ----- Pausentimer: großer Ring, läuft beim Scrollen weiter -----
let _tmr = null, _actx = null, _tE = 0, _tL = 0;
function startTimer(sec) {
  try { _actx = _actx || new (window.AudioContext || window.webkitAudioContext)(); _actx.resume && _actx.resume(); } catch (e) { _actx = null; }
  _tE = Date.now() + sec * 1000; _tL = sec; clearInterval(_tmr); clearTimeout(_tmr); const el = $('#tmr'); el.hidden = false; el.classList.remove('done'); $('.sheet').classList.add('tmon'); $$('#sh-body [data-act=timer]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === sec))); tickTimer(); _tmr = setInterval(tickTimer, 200);
}
// Der Timer weicht dem Speichern-Knopf am Ende des Blatts nach oben aus, er verdeckt ihn nie
function tmrDock() {
  const el = $('#tmr'); if (!el || el.hidden) return; const s = $('.sheet').getBoundingClientRect().bottom, b = $('#sh-body .sh-foot .btn'), r = b && b.getBoundingClientRect();
  el.style.setProperty('--tb', r && r.top < s && s - r.bottom < el.offsetHeight + 34 ? `${Math.round(s - r.top + 14)}px` : '0px');
}
function tickTimer() {
  tmrDock();
  const ms = _tE - Date.now(), left = Math.ceil(ms / 1000), el = $('#tmr'), t = $('#tmr-t');
  if (ms <= 0) { t.textContent = 'Weiter!'; el.classList.add('done'); $('#tmr-c').style.strokeDashoffset = 0; clearInterval(_tmr); beep(); _tmr = setTimeout(stopTimer, 6000); return; }
  t.textContent = fmtDur(left); el.classList.toggle('last', left <= 10); $('#tmr-c').style.strokeDashoffset = clamp(1 - ms / 1000 / _tL, 0, 1).toFixed(4);
}
function adjTimer(d) { if (!$('#tmr') || $('#tmr').hidden) return; const left = Math.max(0, _tE - Date.now()) / 1000 + d; if ($('#tmr').classList.contains('done')) { if (d > 0) startTimer(d); return; } if (left < 1) { _tE = Date.now(); tickTimer(); return; } _tE = Date.now() + left * 1000; _tL = Math.max(_tL, left); tickTimer(); }
function stopTimer() { clearInterval(_tmr); clearTimeout(_tmr); const el = $('#tmr'); if (el) { el.hidden = true; el.classList.remove('done', 'last'); } $('.sheet')?.classList.remove('tmon'); $$('#sh-body [data-act=timer]').forEach(b => b.setAttribute('aria-pressed', 'false')); }
function beep() {
  try { if (!_actx) return; [0, .22].forEach((d, i) => { const o = _actx.createOscillator(), g = _actx.createGain(), t = _actx.currentTime + d; o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(_actx.destination); o.start(t); o.stop(t + .55); }); } catch (e) { }
}
const timerHTML = () => `<section class="blk tim"><h3>Pause</h3><div class="tpre">${[60, 90, 120, 180].map(s => `<button type="button" class="tp" data-act="timer" data-v="${s}" aria-pressed="false"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" pathLength="240" stroke-dasharray="${s} 240"/></svg><b>${fmtDur(s)}</b></button>`).join('')}</div></section>`;
