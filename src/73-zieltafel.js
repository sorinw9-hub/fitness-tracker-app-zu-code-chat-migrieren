// ---------- Anzeigetafel: Fallblätter mit Zielzeit, Pace und Durchgangszeiten; Regler für die Strecke. Bilder: b/zt-*.webp ----------
const ztS = (d, n, s, z, k = n) => ({ d, n, s, z, k }); // Strecke in km, Name, Abstand der Durchgangszeiten, Schritt der Zielzeit in Sekunden, Kurzname
const ZT = {
  minkm: { D: [ztS(3, '3 km', .5, 5), ztS(5, '5 km', 1, 10), ztS(10, '10 km', 1, 30), ztS(21.0975, 'Halbmarathon', 5, 60, 'Halb'), ztS(42.195, 'Marathon', 5, 60)], i: 1, lo: 140, hi: 1500, ps: 1, cap: 'Pace pro km' },
  min100: { D: [ztS(.1, '100 m', .025, 1), ztS(.2, '200 m', .05, 2), ztS(.4, '400 m', .1, 5), ztS(1, '1000 m', .2, 10), ztS(1.5, '1500 m', .3, 15)], i: 2, lo: 40, hi: 540, ps: 1, cap: 'Pace pro 100 m' },
  kmh: { D: [ztS(20, '20 km', 5, 30), ztS(40, '40 km', 10, 60), ztS(60, '60 km', 10, 60), ztS(100, '100 km', 20, 300)], i: 1, lo: 8, hi: 65, ps: .5, cap: 'Tempo in km/h' },
};
let _zt = null;
// Prognose: Läufe nach der Riegel-Formel aus dem dafür stärksten Lauf der letzten 90 Tage, sonst das Tempo der letzten Einheit
function ztPrognose(t, all, end, d) {
  const L = all.filter(s => s.km > 0 && s.sec > 0 && s.d <= end); if (!L.length) return null;
  if (t.pace === 'minkm') {
    const von = addDays(end, -90), N = L.filter(s => s.d >= von), f = s => s.sec * Math.pow(d / s.km, 1.06), best = l => l.reduce((b, s) => !b || f(s) < f(b) ? s : b, null);
    const ab = d < 5 ? 2 : Math.max(3, d * .3), s = best(N.filter(x => x.km >= ab)), g = s || best(N.filter(x => x.km >= 3));
    if (g) return { sec: Math.round(f(g)), s: g, art: s ? 'riegel' : 'grob', lang: Math.max(...N.map(x => x.km)) };
  }
  const s = L[L.length - 1]; return { sec: Math.round(s.sec / s.km * d), s, art: 'tempo' };
}
const ztWert = (t, sec, d) => paceVal(t, { km: d, sec }); // Pace oder Tempo zur Zeit
const ztZeit = (t, v, d) => t.pace === 'kmh' ? d / v * 3600 : t.pace === 'min100' ? v * d * 10 : v * d;
const ztUhr = s => { s = Math.min(35999, Math.round(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const ztPace = (t, v) => t.pace === 'kmh' ? nf(1).format(v) : fmtDur(v);
// aktueller Stand der Tafel: Strecke, Prognose, eigenes Ziel
function ztStand() {
  const { t, all, end } = _zt, Z = ZT[t.pace] || ZT.minkm, m = S.ziel[t.id] || {}, i = clamp(m.i ?? Z.i, 0, Z.D.length - 1), q = Z.D[i], p = ztPrognose(t, all, end, q.d), own = m.z && m.z[q.d], sec = own || p.sec;
  return { t, Z, i, q, p, own: own && own !== p.sec ? own : null, sec, v: ztWert(t, sec, q.d) };
}
function ztText(s) {
  const { t, q, p, own, sec } = s, src = `${esc(distFmt(t, p.s.km))} in ${fmtDur(p.s.sec)}`, am = fDate(p.s.d).replace(/\.$/, '');
  let h;
  if (own) { const d = Math.abs(sec - p.sec), f = sec < p.sec; h = `<b>${d >= 60 ? fmtDur(d) + '\u00a0min' : d + '\u00a0s'} ${f ? 'schneller' : 'langsamer'}</b> als deine Prognose (${fmtDur(p.sec)}).`; }
  else if (p.art === 'riegel') h = `<b>Deine Prognose</b> aus ${src} vom ${am}. nach der Riegel-Formel, aus Trainingsläufen eher vorsichtig.`;
  else if (p.art === 'grob') h = `<b>Grobe Schätzung:</b> für diese Strecke war dein längster Lauf der letzten 90 Tage mit ${esc(distFmt(t, p.lang))} zu kurz.`;
  else h = `<b>Beim Tempo deiner letzten Einheit</b> vom ${am}. (${src}).`;
  return `<p>${h}</p><div class="zt-x">${own ? `<button type="button" class="zt-c" data-act="ziel-r">${ic('repeat')}Zur Prognose</button>` : ''}<button type="button" class="zt-c" data-act="ziel-b">${ic(isPool(t) ? 'swim' : 'flag')}${isPool(t) ? 'Im Becken ansehen' : 'Auf der Bahn ansehen'}</button></div>`;
}
const ztTeile = s => { const { q, t, sec } = s, n = Math.ceil(q.d / q.s - 1e-6), m = t.unit === 'm'; return Array.from({ length: n }, (_, k) => { const d = Math.min(q.d, (k + 1) * q.s), z = k === n - 1; return { l: z ? 'Ziel' : m ? fmtA(d * 1000, 0) + '\u00a0m' : fmtA(d, 1) + '\u00a0km', t: fmtDur(sec * d / q.d) }; }); };
// Fallblatt: obere und untere Hälfte stehen, zwei weitere klappen
const fbHTML = (z, cls = '') => `<span class="fb${cls}" data-z="${esc(z)}"><i class="o"><b>${esc(z)}</b></i><i class="u"><b>${esc(z)}</b><em></em></i><i class="o k"><b></b><em></em></i><i class="u k"><b></b><em></em></i></span>`;
const fbReihe = str => [...str].map(c => c === ':' ? '<i class="fb-p"></i>' : c === ',' ? '<i class="fb-p k"></i>' : fbHTML(c)).join('');
const ztForm = str => str.replace(/\d/g, '0');
function zielTafel(t, all, end) {
  _zt = null; if (!all.some(s => s.km > 0 && s.sec > 0 && s.d <= end)) return '';
  _zt = { t, all, end }; const s = ztStand(), { Z, i } = s, uhr = ztUhr(s.sec), pc = ztPace(t, s.v), T = ztTeile(s);
  const wippe = (k, was) => `<div class="zt-b">${[1, -1].map(r => `<button type="button" data-act="ziel-p" data-v="${k}${r}" aria-label="${was} ${r > 0 ? 'erhöhen' : 'senken'}"><i>${ic(r > 0 ? 'plus' : 'minus')}</i></button>`).join('')}</div>`;
  return `<section class="wand zt" id="card-ziel" style="--ztc:var(--${slotKey(t)})" aria-labelledby="zt-h2"><div class="zt-w"><i class="zt-l l"></i><i class="zt-l r"></i><div class="zt-g"><i class="zt-r"></i>
<header><h2 id="zt-h2">Zielzeit</h2><div class="zt-s" role="group" aria-label="Strecke" style="--i:${i};--n:${Z.D.length}"><i class="zt-n"></i><i class="zt-h"><i></i></i>${Z.D.map((q, k) => `<button type="button" data-act="ziel-d" data-v="${k}" aria-pressed="${k === i}"${q.k !== q.n ? ` aria-label="${esc(q.n)}"` : ''}><span class="lang">${esc(q.n)}</span><span class="kurz">${esc(q.k)}</span></button>`).join('')}</div></header>
<div class="zt-m"><div class="zt-a z"><span class="zt-k">Zeit</span><div class="zt-f" id="zt-z" role="img" aria-label="Zielzeit ${fmtDur(s.sec, true)}" data-f="${ztForm(uhr)}">${fbReihe(uhr)}</div>${wippe('t', 'Zielzeit')}</div>
<div class="zt-a p"><span class="zt-k">${Z.cap}</span><div class="zt-f" id="zt-p" role="img" aria-label="${esc(paceFmt(t, s.v))}" data-f="${ztForm(pc)}">${fbReihe(pc)}</div>${wippe('p', t.pace === 'kmh' ? 'Tempo' : 'Pace')}</div></div>
<div class="zt-i" id="zt-i" aria-live="polite">${ztText(s)}</div>
<div class="zt-t" id="zt-t" role="list" aria-label="Durchgangszeiten" style="--n:${T.length};--np:${ztSp(T.length)};--l:${ztL(T)}">${ztZellen(T)}</div></div></div></section>`;
}
const ztSp = n => n < 6 ? n : n === 9 || n === 6 ? 3 : Math.ceil(n / 2); // Spalten auf dem Handy
const ztL = T => Math.max(4, ...T.map(x => x.t.length));
const ztZellen = T => T.map(x => `<div role="listitem"><span>${x.l}</span>${fbHTML(x.t, ' w')}</div>`).join('');
// Stand auf die Tafel bringen; die Blätter laufen, der Regler gleitet
function ztZeig(schnell) {
  const el = $('#card-ziel'); if (!el || !_zt) return; const s = ztStand(), T = ztTeile(s), uhr = ztUhr(s.sec), pc = ztPace(s.t, s.v);
  $('.zt-s', el).style.setProperty('--i', s.i); $$('.zt-s button', el).forEach((b, k) => b.setAttribute('aria-pressed', k === s.i));
  ztFeld($('#zt-z'), uhr, schnell); ztFeld($('#zt-p'), pc, schnell); $('#zt-z').setAttribute('aria-label', 'Zielzeit ' + fmtDur(s.sec, true)); $('#zt-p').setAttribute('aria-label', paceFmt(s.t, s.v));
  const i = $('#zt-i'), h = ztText(s); if (i.innerHTML !== h) { const k = i._h; if (k !== h) { i.innerHTML = h; i._h = h; } }
  const c = $('#zt-t'), Q = $$('.fb', c);
  c.style.setProperty('--l', ztL(T));
  if (Q.length !== T.length) { c.style.setProperty('--n', T.length); c.style.setProperty('--np', ztSp(T.length)); c.innerHTML = ztZellen(T.map(x => ({ ...x, t: calm() ? x.t : ' ' }))); }
  $$('[role=listitem]', c).forEach((e, k) => { e.firstChild.textContent = T[k].l; fbZiel($('.fb', e), T[k].t, { d: schnell ? 0 : 60 + k * 45 }); });
}
function ztFeld(el, str, schnell) {
  const f = ztForm(str); if (el.dataset.f !== f) { el.dataset.f = f; el.innerHTML = fbReihe(calm() ? str : f.replace(/0/g, ' ')); }
  const Q = $$('.fb', el), Z = str.replace(/\D/g, ''); Q.forEach((e, k) => fbZiel(e, Z[k], { d: schnell ? 0 : (Q.length - 1 - k) * 34 }));
}
// ----- Mechanik: jedes Modul blättert Ziffer für Ziffer weiter, kurze Wege auch zurück -----
const FBZ = ' 0123456789', _fb = new Set(); let _fbR = 0, _fbT = 0;
function fbZiel(el, z, o = {}) {
  if (!el) return; const [O, U, K, L] = el.children, m = el._m || (el._m = { el, O: O.firstChild, U: U.firstChild, s: U.lastChild, K, Kb: K.firstChild, Ks: K.lastChild, L, Lb: L.firstChild, Ls: L.lastChild, c: el.dataset.z, p: -1 });
  m.z = z; m.w = o.d || 0; el.dataset.z = z;
  if (calm() || o.fest) { _fb.delete(m); m.p = -1; m.c = z; m.O.textContent = m.U.textContent = z; m.K.style.visibility = m.L.style.visibility = 'hidden'; m.s.style.opacity = 0; return; }
  if (m.c === z && m.p < 0) return; _fb.add(m); if (!_fbR) { _fbT = 0; _fbR = requestAnimationFrame(fbBild); }
}
function fbWeg(m) { // nächstes Blatt
  if (m.c.length !== 1 || m.z.length !== 1 || FBZ.indexOf(m.c) < 0 || FBZ.indexOf(m.z) < 0) { m.n = m.z; m.r = false; m.e = true; return; }
  const a = FBZ.indexOf(m.c), b = FBZ.indexOf(m.z), v = (b - a + 11) % 11; m.r = v > 7; m.n = FBZ[(a + (m.r ? 10 : 1)) % 11]; m.e = m.n === m.z;
}
function fbBild(t) {
  const dt = _fbT ? Math.min(400, t - _fbT) : 16; _fbT = t;
  for (const m of _fb) {
    if (!m.el.isConnected) { _fb.delete(m); continue; }
    let r = dt; // auch bei wenigen Bildern je Sekunde dauert der Lauf gleich lang: mehrere Blätter je Bild
    while (r > 0) {
      if (m.p < 0) {
        if (m.w > 0) { const q = Math.min(m.w, r); m.w -= q; r -= q; continue; }
        if (m.c === m.z) { _fb.delete(m); break; }
        fbWeg(m); m.p = 0; m.ms = m.e ? 190 : 72; const [vor, nach] = [m.c, m.n];
        if (m.r) { m.O.textContent = vor; m.U.textContent = nach; m.Kb.textContent = nach; m.Lb.textContent = vor; } else { m.O.textContent = nach; m.U.textContent = vor; m.Kb.textContent = vor; m.Lb.textContent = nach; }
      }
      const ende = m.e ? 1.55 : 1, q = Math.min(r, (ende - m.p) * m.ms + .01); m.p += q / m.ms; r -= q;
      if (m.p >= ende) { m.c = m.n; m.p = -1; m.O.textContent = m.U.textContent = m.c; }
    }
    if (m.p < 0) { m.K.style.visibility = m.L.style.visibility = 'hidden'; m.s.style.opacity = 0; if (m.c === m.z) _fb.delete(m); continue; }
    // Fallwinkel 0…180°, danach ein kleiner Rückprall
    const nach = m.p < 1 ? 0 : 13 * Math.sin((m.p - 1) / .55 * Math.PI) * (1.55 - m.p) / .55; let a = m.p < 1 ? 180 * (m.e ? Math.pow(m.p, 1.75) : m.p) : 180 - nach; if (m.r) a = 180 - a;
    const o = a < 90; m.K.style.visibility = o ? 'visible' : 'hidden'; m.L.style.visibility = o ? 'hidden' : 'visible';
    if (o) { m.K.style.transform = `rotateX(${-a}deg)`; m.Ks.style.opacity = (a / 90 * .62).toFixed(3); } else { m.L.style.transform = `rotateX(${180 - a}deg)`; m.Ls.style.opacity = ((180 - a) / 90 * .55).toFixed(3); }
    m.s.style.opacity = (a > 20 && a < 178 ? Math.sin((a - 20) / 160 * Math.PI) * .5 : 0).toFixed(3);
  }
  _fbR = _fb.size ? requestAnimationFrame(fbBild) : 0;
}
// Auftritt: leere Tafel, die Blätter laufen los, sobald sie ins Bild kommt
let _ztO = null;
function ztAuftritt(root) {
  if (_ztO) { _ztO.disconnect(); _ztO = null; } const el = $('#card-ziel', root); if (!el || calm() || !window.IntersectionObserver) return;
  $$('.fb', el).forEach(e => { fbZiel(e, ' ', { fest: true }); }); el.classList.add('aus');
  _ztO = new IntersectionObserver(E => { if (!E.some(e => e.isIntersecting)) return; _ztO.disconnect(); _ztO = null; el.classList.remove('aus'); ztZeig(); }, { threshold: .3, rootMargin: '0px 0px -6% 0px' }); _ztO.observe($('.zt-m', el));
}
// ----- Bedienung -----
function ztMerk(f) { const { t } = _zt, m = S.ziel[t.id] = S.ziel[t.id] || {}; f(m); saveUI(); }
function ztAct(a, v) {
  if (!_zt) return; const s = ztStand(), { t, Z, q } = s;
  if (a === 'ziel-d') { if (+v === s.i) return; ztMerk(m => { m.i = +v; }); ztZeig(); }
  else if (a === 'ziel-r') { ztMerk(m => { if (m.z) delete m.z[q.d]; }); ztZeig(); $('#zt-i .zt-c')?.focus({ preventScroll: true }); }
  else if (a === 'ziel-b') { S.zielB = { t: t.id, km: q.d, sec: s.sec, n: q.n }; _anim = true; render(); window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
  else { const r = +v.slice(1); let sec;
    if (v[0] === 't') { const x = s.sec / q.z; sec = (r > 0 ? Math.floor(x + 1e-6) + 1 : Math.ceil(x - 1e-6) - 1) * q.z; }
    else { const x = (t.pace === 'kmh' ? s.v : Math.round(s.v)) / Z.ps, w = (r > 0 ? Math.floor(x + 1e-3) + 1 : Math.ceil(x - 1e-3) - 1) * Z.ps; sec = Math.round(ztZeit(t, w, q.d)); }
    const w = ztWert(t, sec, q.d); if (!(w >= Z.lo && w <= Z.hi) || sec > 35999) return; ztMerk(m => { (m.z = m.z || {})[q.d] = sec; }); ztZeig(true); }
}
// Gedrückt halten zählt weiter, nach einer Weile schneller
{ let h = 0, n = 0; const aus = () => { clearTimeout(h); h = 0; };
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-act="ziel-p"]'); aus(); n = 0; if (!b || e.button) return; const lauf = () => { n++; ztAct('ziel-p', b.dataset.v); h = setTimeout(lauf, n > 14 ? 60 : 120); }; h = setTimeout(lauf, 430); });
  for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, aus);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-act="ziel-p"]')) e.preventDefault(); });
  document.addEventListener('click', e => { if (n && e.target.closest && e.target.closest('[data-act="ziel-p"]')) { e.stopPropagation(); n = 0; } }, true); }
