// ===== Bestleistungen: Stoppuhren an der Messingstange (Seite Ausdauer) =====
// Jede Uhr hält die Zeit einer Rekordeinheit. Maße in mm wie in render/stopp.py: Zifferblatt um (0,0), Stange 80 darüber.
const SU_L = { minkm: [42.195, 21.0975, 10, 5, 3], min100: [2, 1.5, 1, .5, .2], kmh: [100, 60, 40, 20, 10] };
const suSek = s => s.sec > 0 ? s.sec : s.min > 0 ? s.min * 60 : 0;
// Rekorde einer Art: längste Einheit, dazu die schnellste ab jeder Schwelle; dieselbe Einheit zählt nur bei der größten Schwelle
function suRekorde(t, all) {
  const L = all.filter(s => s.km > 0), T = L.filter(s => s.sec > 0), R = [], da = new Set(); if (!L.length) return R;
  const lang = L.slice().sort((a, b) => b.km - a.km || suSek(a) - suSek(b) || (a.d < b.d ? -1 : 1));
  for (const q of SU_L[t.pace] || SU_L.minkm) {
    const l = T.filter(s => s.km >= q * .998).sort((a, b) => a.sec / a.km - b.sec / b.km || (a.d < b.d ? -1 : 1)); if (!l.length || da.has(l[0].id) || R.length > 2) continue; da.add(l[0].id);
    const n = q === 42.195 ? 'Marathon' : q === 21.0975 ? 'Halbmarathon' : t.unit === 'm' ? fmtA(q * 1000, 0) + '\u00a0m' : fmtA(q, 0) + '\u00a0km'; R.unshift({ k: 'q' + q, n: `Schnellste ab ${n}`, l, v: s => paceFmt(t, paceVal(t, s)), z: s => `${distFmt(t, s.km)} in ${fmtDur(s.sec)}` });
  }
  R.unshift({ k: 'lang', n: 'Längste Einheit', l: lang, v: s => distFmt(t, s.km), z: s => suSek(s) ? `in ${fmtDur(suSek(s))}` + (s.sec > 0 ? `, ${paceFmt(t, paceVal(t, s))}` : '') : 'ohne Zeit' });
  return R;
}
let _su = null, _suK = null, _suG = null, _suO = null, _suR = 0;   // Daten der Karte, gewählte Uhr, zuletzt gezeigter Stand, Beobachter, laufende Bilder
const suStrich = (n, a, b, f) => { let d = ''; for (let i = 0; i < n; i++) { if (f && f(i)) continue; const w = i / n * Math.PI * 2, s = Math.sin(w), c = -Math.cos(w); d += `M${(a * s).toFixed(2)} ${(a * c).toFixed(2)}L${(b * s).toFixed(2)} ${(b * c).toFixed(2)}`; } return d; };
const SU_D = `<path d="${suStrich(300, 21.9, 21.05, i => i % 5 === 0)}" stroke-width=".13"/><path d="${suStrich(60, 21.9, 20.3, i => i % 5 === 0)}" stroke-width=".22"/><path d="${suStrich(12, 21.9, 19.7)}" stroke-width=".52"/>`
  + `<g class="su-zi">${Array.from({ length: 12 }, (_, i) => { const w = (i + 1) * Math.PI / 6; return `<text x="${(17.75 * Math.sin(w)).toFixed(2)}" y="${(-17.75 * Math.cos(w) + 1.12).toFixed(2)}">${(i + 1) * 5}</text>`; }).join('')}</g>`
  + [[-9.9, 60, 5, ['60', '15', '30', '45']], [9.9, 12, 3, ['12', '3', '6', '9']]].map(([y, n, k, Z]) => `<g transform="translate(0 ${y})"><path d="${suStrich(n, 5.95, 5.35, i => i % k === 0)}" stroke-width=".13"/><path d="${suStrich(n / k, 5.95, 4.95)}" stroke-width=".26"/><g class="su-zk">${Z.map((q, i) => `<text x="${[0, 3.55, 0, -3.55][i]}" y="${[-3.05, .68, 4.4, .68][i]}">${q}</text>`).join('')}</g></g>`).join('');
const SU_H = '<path d="M-.36 5.6L-.2 -20.7L.2 -20.7L.36 5.6Z"/><circle cy="5.6" r="1.25"/>', SU_H2 = '<path d="M-.42 1.2L-.52 -2.4L0 -5.25L.52 -2.4L.42 1.2Z"/>', SU_H3 = '<path d="M-.5 1.1L-.62 -2L0 -4.35L.62 -2L.5 1.1Z"/>';
const suBlatt = (t, s) => { const [a, b] = distFmt(t, s.km).split(/[\s\u00a0\u202f]/); return `<svg class="su-z" viewBox="-23 -23 46 46" aria-hidden="true"><g class="su-d">${SU_D}<g class="su-e"><text x="10.3" y=".6" font-size="${a.length > 4 ? 3.1 : 3.7}">${a}</text><text x="10.3" y="3.4" font-size="2.3">${b || ''}</text></g></g><g class="su-i" transform="translate(-13 -2.7)">${ic(typeIcon(t)).replace('<svg ', '<svg width="5.4" height="5.4" ')}</g>`
  + `<g class="su-hs"><g transform="translate(0 -9.9)"><g data-h="m">${SU_H2}</g></g><g transform="translate(0 9.9)"><g data-h="h">${SU_H3}</g></g><g data-h="s">${SU_H}</g></g>`
  + `<g class="su-h"><g transform="translate(0 -9.9)"><g data-h="m">${SU_H2}</g><circle r=".62"/></g><g transform="translate(0 9.9)"><g data-h="h">${SU_H3}</g><circle r=".62"/></g><g class="su-gh">${[1, 2, 3, 4, 5].map(k => `<g data-g="${k}">${SU_H}</g>`).join('')}</g><g data-h="s">${SU_H}</g><circle r="1.15"/><circle r=".5" class="su-na"/></g></svg>`; };
// Datum kurz, bei anderen Jahren mit Jahreszahl
const tagTab = d => window.innerWidth <= 480 ? tagKurz(d) : fDateY(d);   // Datum in Tabellen, auf dem Handy ohne laufendes Jahr
const tagKurz = (d, wt) => d.slice(0, 4) === today().slice(0, 4) ? wt ? fDay(d) : fDate(d) : fDate(d) + d.slice(2, 4);
const suReihen = (t, r) => r.l.slice(0, 5).map((s, i) => `<li><button type="button" data-act="edit" data-id="${esc(s.id)}" aria-label="${i + 1}. ${esc(r.v(s))}, ${esc(r.z(s))}, ${esc(tagKurz(s.d, 1))}, öffnen"><i class="su-m p${i}">${i + 1}</i><b>${esc(r.v(s))}</b><span>${esc(r.z(s))}</span><time>${tagKurz(s.d)}</time></button></li>`).join('');
// Gegner auf der Bahn: der Rekord; ist die letzte Einheit selbst der Rekord, dann der zweite Platz
const suGegner = r => { const T = _su.all.filter(s => s.km > 0 && s.sec > 0), z = T[T.length - 1]; return z ? r.l.find(s => s.sec > 0 && s.id !== z.id) : null; };
const suKnopf = r => { const g = suGegner(r); return g ? `<button type="button" class="su-j" data-act="su-b">${ic('play')}<span>Rennen gegen ${g === r.l[0] ? 'den Rekord' : 'Platz ' + (r.l.indexOf(g) + 1)}</span></button>` : ''; };
function stoppKarte(t, all) {
  const R = suRekorde(t, all); _su = null; if (!R.length) return ''; const i = Math.max(0, R.findIndex(r => t.id + r.k === _suK)); _su = { t, all, R, i }; const n = all.filter(s => s.km > 0).length;
  return `<section class="su${R.length > 3 ? ' vier' : ''}${R.some(r => r.n.length > 22) || R.length > 3 ? ' hoch' : ''}" id="card-best" data-licht="${Stage.hour()}" style="--n:${R.length};--tc:var(--${slotKey(t)})" aria-labelledby="su-h2"><div class="su-a"><i class="su-wa"></i>
<header><h2 id="su-h2">Bestleistungen</h2><p>${n === 1 ? 'Aus einer Einheit vom' : `Aus allen ${n} Einheiten seit`} ${fDateY(all.find(s => s.km > 0).d)}</p></header>
<div class="su-w"><i class="su-rs"></i><i class="su-r"></i><ul>${R.map((r, k) => { const s = r.l[0]; return `<li><button type="button" class="su-b" data-act="su" data-v="${k}" aria-pressed="${k === i}" aria-label="${esc(r.n)}: ${esc(r.v(s))}, ${esc(r.z(s))}, ${esc(tagKurz(s.d, 1))}"><span class="su-u" data-sek="${suSek(s)}"><i class="su-sh"></i><span class="su-k"><i class="su-c"></i><i class="su-kr"></i>${suBlatt(t, s)}<i class="su-gl"></i></span></span><span class="su-t"><span>${esc(r.n)}</span><b>${(q => { const m = /^(\S+)\s(.+)$/.exec(q.replace(/\u00a0|\u202f/g, ' ')); return m ? `${esc(m[1])}<small>${esc(m[2])}</small>` : esc(q); })(r.v(s))}</b><i>${suSek(s) ? `${r.k === 'lang' ? '' : esc(distFmt(t, s.km)) + ' '}in <u>${fmtDur(suSek(s))}</u>` : 'ohne Zeit'}</i></span></button></li>`; }).join('')}</ul></div>
<div class="su-l"><h3 id="su-h3">${esc(R[i].n)}</h3><ol aria-labelledby="su-h3">${suReihen(t, R[i])}</ol><div class="su-f">${suKnopf(R[i])}</div></div></div></section>`;
}
// Zeiger stellen: q Sekunden, w Grad je Bild für die Bewegungsunschärfe
function suStell(u, q, w = 0) {
  const a = q * 6, st = (k, g) => { for (const e of u._h[k]) e.style.transform = `rotate(${g}deg)`; };
  if (!u._h) return; st('s', a % 360); st('m', q / 10 % 360); st('h', q / 120 % 360);
  const sp = Math.min(76, Math.abs(w) * 1.3), on = sp > 5; u._gh.style.opacity = on ? 1 : 0; if (on) u._g.forEach((e, k) => { e.style.transform = `rotate(${(a - Math.sign(w) * sp * (k + 1) / 5) % 360}deg)`; e.style.opacity = .34 * (1 - k / 5.6); });
  for (const e of u._h.s) if (e.parentNode.classList.contains('su-h')) e.style.opacity = on ? Math.max(.42, 1 - sp / 110) : 1;
}
function suBau(u) { if (u._h) return; u._h = { s: $$('[data-h=s]', u), m: $$('[data-h=m]', u), h: $$('[data-h=h]', u) }; u._gh = $('.su-gh', u); u._g = $$('[data-g]', u); u._x = $('u', u.closest('.su-b')); }
// gedämpftes Pendeln um die Stange
function suPendel(u, A, ab) {
  if (calm() || !u.animate) return; const K = [], N = 44; for (let i = 0; i <= N; i++) { const s = i / N * 4.4; K.push({ rotate: `${(A * Math.exp(-.85 * s) * (ab ? Math.sin(s * 6.1) : Math.cos(s * 6.1)) * (1 - i / N)).toFixed(3)}deg` }); }
  for (const e of [$('.su-k', u), $('.su-sh', u)]) { if (e._p) e._p.cancel(); e._p = e.animate(K, { duration: 4400, easing: 'linear' }); }
}
function suLauf(u, warte) { u._r = { t0: performance.now() + (warte || 0), S: +u.dataset.sek, d: 1500 + 420 * Math.log(1 + (+u.dataset.sek) / 60) }; if (u._x) u._x.textContent = fmtDur(0); suStell(u, 0); if (!_suR) _suR = requestAnimationFrame(suBild); }
function suBild(j) {
  _suR = 0; let an = false; for (const u of $$('.su-u')) {
    const r = u._r; if (!r) continue; an = true; if (j < r.t0) continue;
    if (r.von != null) { const p = Math.min(1, (j - r.t0) / 190), e = 1 - (1 - p) ** 3; suStell(u, 0); for (const k of ['s', 'm', 'h']) for (const h of u._h[k]) h.style.transform = `rotate(${r.von[k] * (1 - e)}deg)`; if (p === 1) suLauf(u, 210); continue; }
    const p = Math.min(1, (j - r.t0) / r.d), q = r.S * (1 - (1 - p) ** 2.7); suStell(u, q, r.q == null ? 0 : (q - r.q) * 6); r.q = q; if (u._x) u._x.textContent = fmtDur(Math.floor(q + 1e-6)); if (p === 1) { u._r = null; suStell(u, r.S); if (u._x) u._x.textContent = fmtDur(r.S); }
  }
  if (an) _suR = requestAnimationFrame(suBild);
}
function suWahl(i) {
  if (!_su || !_su.R[i]) return; const r = _su.R[i], c = $('#card-best'), B = $$('.su-b', c); _su.i = i; _suK = _su.t.id + r.k; B.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#su-h3').textContent = r.n; const ol = $('.su-l ol', c); ol.innerHTML = suReihen(_su.t, r); $('.su-f', c).innerHTML = suKnopf(r);
  const u = $('.su-u', B[i]); if (calm()) return; ol.classList.remove('neu'); void ol.offsetWidth; ol.classList.add('neu'); if (!(+u.dataset.sek)) return suPendel(u, 2.2, 1);
  const k = $('.su-kr', u); if (k.animate) k.animate([{ translate: '0 0' }, { translate: '0 10%', offset: .3 }, { translate: '0 0' }], { duration: 260, easing: 'ease-out' }); suPendel(u, 2.4, 1);
  const g = q => { const w = q % 360; return w > 180 ? w - 360 : w; }, S = u._r ? u._r.q || 0 : +u.dataset.sek; u._r = { t0: performance.now() + 60, von: { s: g(S * 6), m: g(S / 10), h: g(S / 120) } }; if (!_suR) _suR = requestAnimationFrame(suBild);
}
function suJagd() { if (!_su) return; const r = _su.R[_su.i], g = suGegner(r); if (!g) return; S.zielB = { t: _su.t.id, km: g.km, sec: g.sec, n: tagKurz(g.d), l: `${g === r.l[0] ? 'Rekord' : 'Platz ' + (r.l.indexOf(g) + 1)} ${tagKurz(g.d)}` }; _anim = true; render(); window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
function suAuftritt(root) {
  if (_suO) { _suO.disconnect(); _suO = null; } if (_suR) cancelAnimationFrame(_suR); _suR = 0; const c = $('#card-best', root); if (!c || !_su) return; const U = $$('.su-u', c), key = _su.t.id + U.map(u => u.dataset.sek).join(); U.forEach(suBau);
  if (calm() || !window.IntersectionObserver || _suG === key) { _suG = key; U.forEach(u => suStell(u, +u.dataset.sek)); return; }
  U.forEach(u => { suStell(u, 0); if (u._x && +u.dataset.sek) u._x.textContent = fmtDur(0); }); _suO = new IntersectionObserver(E => { if (!E.some(e => e.isIntersecting)) return; _suO.disconnect(); _suO = null; _suG = key; U.forEach((u, i) => { suPendel(u, i % 2 ? -4.2 : 5, 0); if (+u.dataset.sek) suLauf(u, 420 + i * 260); }); }, { threshold: .5 }); _suO.observe($('.su-w', c));
}
