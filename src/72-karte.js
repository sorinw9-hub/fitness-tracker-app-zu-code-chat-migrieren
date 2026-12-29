// ---------- Wandkarte: Muskeln vorn und hinten als Kupferstich, rote Farbe nach Sätzen. Umrisse: 71-karte-d.js, Tinte: b/karte.webp ----------
// Lage der Beschriftung (Seite, Höhe der Linie) und Ziel im Bild, beides in Einheiten von KARTE (1000 breit)
const KT = {
  Brust: ['l', 84, 203, 209], 'Rücken': ['r', 84, 793, 162],
  Schultern: ['l', 312, 121, 212], Arme: ['r', 312, 889, 268],
  Rumpf: ['l', 540, 193, 362], Beine: ['r', 540, 836, 545],
};
const KTG = Object.keys(KT);
let _kt = null;
// Zahlen je Gruppe: Sätze im Zeitraum, Einheiten, letzter Satz überhaupt
function ktDaten(D, r) {
  const g = {}; for (const n of GROUPS) g[n] = { n, sets: 0, eh: 0, last: null };
  for (const s of D.sessions) { const im = s.d >= r.start && s.d <= r.end, da = new Set(); for (const x of s.ex || []) { const c = (x.s || []).filter(z => +z[1] > 0).length; if (!c) continue; const q = g[exById(x.e).group] || g['Ganzkörper']; if (!q.last || s.d > q.last) q.last = s.d; if (im) { q.sets += c; da.add(q); } } da.forEach(q => q.eh++); }
  const L = Object.values(g); L.forEach(q => { q.v = q.sets / r.weeks; }); const max = Math.max(...KTG.map(n => g[n].v));
  return { g, max, r, je: L.some(q => q.last), sum: sum(L, q => q.sets) };
}
// Strichliste: je Satz ein Strich, jeder fünfte liegt quer; bis 10, bei mehr bis 20
function ktStriche(v, n = v > 10 ? 20 : 10) {
  let a = '', b = '';
  for (let i = 0; i < n; i++) {
    const k = i % 5, p = Math.floor(i / 5), x = 3 + (p % 2) * 37, y = 2 + (p >> 1) * 25, j = ((i * 53) % 7 - 3) * .22, f = clamp(v - i, 0, 1);
    const d = k < 4 ? `M${(x + k * 7.2 + j).toFixed(1)} ${(y + 1 + Math.abs(j)).toFixed(1)}l${(-j * 1.6 - .5).toFixed(1)} 18.6` : `M${x - 3} ${y + 15.5 + j}l29.6-10.5`;
    a += d; if (f > .02) b += `<path d="${d}" pathLength="1" stroke-dasharray="${f.toFixed(2)} 2" style="--i:${i}"/>`;
  }
  return `<svg class="kt-t" viewBox="0 0 ${n > 5 ? 74 : 34} ${n > 10 ? 48 : 23}" aria-hidden="true"><path d="${a}"/><g>${b}</g></svg>`;
}
const ktListe = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
const ktZahl = v => fmtA(v, v < .1 && v > 0 ? 2 : 1);
// Zeilen unter dem Titel: ohne Auswahl die Bilanz und die Legende, sonst die gewählte Gruppe mit ihren Übungen zum Eintragen
function ktInfo(sel) {
  const { g, max, r } = _kt, wann = d => dayDiff(d, today()) < 7 ? ({ 0: 'heute', 1: 'gestern' })[dayDiff(d, today())] || 'am ' + WDL[pd(d).getDay()] : 'am ' + fDate(d);
  if (sel) {
    const q = g[sel], ex = S.settings.exercises.filter(e => !e.arch && e.group === sel);
    const t = (q.sets ? `${q.sets} ${q.sets === 1 ? 'Satz' : 'Sätze'} in ${q.eh} ${q.eh === 1 ? 'Einheit' : 'Einheiten'}, zuletzt ${wann(q.last)}` : q.last ? `in diesem Zeitraum kein Satz, zuletzt ${wann(q.last)}` : 'noch kein Satz erfasst').replace(/\.?$/, '.');
    return `<p><b>${esc(sel)}:</b> ${t}</p><div class="kt-x">${ex.length ? `${ex.map(e => `<button type="button" class="kt-c" data-act="mus-ex" data-v="${esc(e.id)}" aria-label="${esc(e.name)} eintragen">${ic('plus')}${esc(e.name)}</button>`).join('')}` : `<span>Übungen für ${esc(sel)} legst du in den Einstellungen an.</span>`}</div>`;
  }
  const off = KTG.filter(n => !g[n].sets), on = KTG.filter(n => g[n].sets).sort((a, b) => g[b].v - g[a].v), gk = g['Ganzkörper'];
  let t = !_kt.sum ? `In diesem Zeitraum sind keine Sätze erfasst.` : !on.length ? '' : off.length ? `Ohne Satz in diesem Zeitraum: <b>${ktListe(off)}</b>.` : `Am meisten trainiert: <b>${on[0]}</b>, am wenigsten: <b>${on[on.length - 1]}</b>.`;
  if (gk.sets) t += ` ${on.length ? 'Dazu' : 'Nur'} ${ktZahl(gk.v)} Sätze pro Woche für den ganzen Körper.`;
  return `<p>${t}</p><div class="kt-x">${max > 0 ? `<span class="kt-g">0<i></i>${ktZahl(max)} Sätze pro Woche</span>` : ''}<span class="kt-e">${ktStriche(0, 5)}ein Strich je Satz pro Woche, 10 bis 20 sind ein häufiger Richtwert</span></div>`;
}
function ktBild() {
  const { g, max } = _kt, sel = S.mus, P = KARTE.m;
  const rot = KTG.map(n => { const q = g[n], [, , zx, zy] = KT[n], w = P[n].map(m => Math.hypot(m[1] - zx, m[2] - zy)), wm = Math.max(...w); return `<g data-act="mus" data-v="${n}" class="${q.sets ? '' : 'z'}${sel === n ? ' on' : ''}" style="--kta:${q.sets ? (.30 + .70 * Math.pow(q.v / max, .8)).toFixed(2) : 0};--ktg:${KTG.indexOf(n)}">${P[n].map((m, i) => `<path d="${m[0]}" style="--ktw:${(w[i] / wm).toFixed(2)}"/>`).join('')}</g>`; }).join('');
  const lin = KTG.map(n => { const [s, y, zx, zy] = KT[n], x = s === 'l' ? 6 : 994; return `<g class="${sel === n ? 'on' : ''}" data-l="${n}" style="--ktg:${KTG.indexOf(n)}"><path d="M${x} ${y}L${zx} ${zy}" pathLength="1"/><circle cx="${zx}" cy="${zy}" r="5"/></g>`; }).join('');
  const lab = KTG.map(n => { const q = g[n], [s, y] = KT[n]; return `<button type="button" class="kt-m ${s}${q.sets ? '' : ' z'}" data-act="mus" data-v="${n}" aria-pressed="${sel === n}" aria-label="${n}: ${ktZahl(q.v)} Sätze pro Woche${q.last ? ', zuletzt ' + fDate(q.last) : ', noch nie'}" style="--kty:${(y / KARTE.h * 100).toFixed(2)}%;--ktg:${KTG.indexOf(n)}"><span class="kt-h">${n}</span><span class="kt-z"><b>${ktZahl(q.v)}</b>${ktStriche(q.v)}</span><span class="kt-q">${q.last ? 'zuletzt ' + fDate(q.last) : 'noch nie'}</span></button>`; }).join('');
  return `<div class="kt-f${sel ? ' wahl' : ''}"><svg class="kt-r" viewBox="0 0 ${KARTE.w} ${KARTE.h}" aria-hidden="true">${KARTE.k.map(d => `<path class="kt-k" d="${d}"/>`).join('')}${rot}</svg><img src="b/karte.webp" alt="" width="1361" height="1264" fetchpriority="low" decoding="async"><svg class="kt-li" viewBox="0 0 ${KARTE.w} ${KARTE.h}" aria-hidden="true">${lin}</svg><span class="kt-n v" aria-hidden="true">Vorderseite</span><span class="kt-n h" aria-hidden="true">Rückseite</span><div class="kt-b" role="group" aria-label="Muskelgruppen">${lab}</div></div>`;
}
function wandKarte(D, r) {
  _kt = ktDaten(D, r); if (!_kt.je) return ''; if (S.mus && !KT[S.mus]) S.mus = null;
  const tab = !!S.tables.grp, { g } = _kt;
  const T = { head: window.innerWidth <= 480 ? ['Muskel', 'je Woche', 'Sätze', 'Zuletzt'] : ['Muskelgruppe', 'Sätze/Woche', 'Sätze gesamt', 'Zuletzt'], num: [0, 1, 1, 1], rows: GROUPS.filter(n => g[n].last || KT[n]).map(n => [n, ktZahl(g[n].v), String(g[n].sets), g[n].last ? fDateY(g[n].last) : 'noch nie']) };
  return `<section class="wand kt" id="card-grp" data-play="play" aria-labelledby="kt-h2"><svg class="kt-o" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="s" d="M0 100L50 0L100 100"/><path d="M0 100L50 0L100 100"/><path class="d" d="M0 100L50 0L100 100"/><path class="e" d="M0 100L50 0L100 100"/></svg><i class="kt-na"></i>
<div class="kt-w"><i class="kt-sh"></i><div class="kt-v"><div class="kt-p"><header><h2 id="kt-h2">Muskel-Balance</h2><button type="button" class="tgl" data-act="tbl" data-v="grp" aria-pressed="${tab}" aria-label="${tab ? 'Als Karte' : 'Als Tabelle'}" title="${tab ? 'Karte' : 'Tabelle'}">${ic(tab ? 'chart' : 'table')}</button></header>${tab ? tableHTML(T) : `<div class="kt-d" id="kt-d" aria-live="polite">${ktInfo(S.mus)}</div>${ktBild()}`}</div></div>
<i class="kt-s"><i class="l"></i><i class="r"></i></i><div class="kt-u"><i class="kt-ro"></i><i class="kt-s"></i></div></div></section>`;
}
function ktWahl(n) {
  const el = $('#card-grp'); if (!el || !_kt) return; S.mus = S.mus === n ? null : n; const s = S.mus;
  $('.kt-f', el)?.classList.toggle('wahl', !!s); $$('.kt-m', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === s));
  $$('.kt-r g', el).forEach(x => x.classList.toggle('on', x.dataset.v === s)); $$('.kt-li g', el).forEach(x => x.classList.toggle('on', x.dataset.l === s)); const d = $('#kt-d'); if (!d) return; d.innerHTML = ktInfo(s); if (s) d.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
