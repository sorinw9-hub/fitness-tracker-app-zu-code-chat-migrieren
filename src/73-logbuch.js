// ---------- Trainingsbuch auf der Verlauf-Seite: je Monat ein Blatt in der Drahtbindung, Monatsregister zum Springen,
//            Wochenzeilen mit Strichliste, Stempel für Bestleistungen, Summenzeile. Antippen einer Zeile öffnet den Eintrag ----------
const isoKW = d => { const t = pd(addDays(weekStart(d), 3)); return 1 + Math.floor(Math.round((t - new Date(t.getFullYear(), 0, 1)) / 864e5) / 7); };
// Suchtreffer wie mit dem Textmarker angestrichen
function lbMark(txt, q) {
  if (!q) return esc(txt); const l = txt.toLowerCase(); let h = '', i = 0, k;
  while ((k = l.indexOf(q, i)) >= 0) { h += esc(txt.slice(i, k)) + `<mark>${esc(txt.slice(k, k + q.length))}</mark>`; i = k + q.length; }
  return h + esc(txt.slice(i));
}
const lbTag = (d, neu) => `<span class="dd${neu ? '' : ' w'}"><b>${pd(d).getDate()}</b><span>${WD[pd(d).getDay()]}</span></span>`;
const lbStempel = (style, icon, i) => `<span class="lb-st" style="${style};--i:${i};--w:${((i * 41 + 3) % 13 - 6) * 1.6}deg" aria-hidden="true">${ic(icon)}</span>`;
function lbRow(s, o) {
  const t = typeById(s.t), mb = sessionMetaBits(s), d = durMin(s), dist = t.kind === 'distance' && s.km > 0, pr = o.prs[s.id];
  let ln = sessionLine(s), kurz = mb;
  if (!mb.length && d != null) { kurz = [fmtHM(d)]; ln = ln.split(' · ').filter(x => x !== fmtHM(d)).join(' · '); } // reine Dauer steht rechts als Wert
  // breites Blatt: eigene Spalten für Dauer, Strecke oder Last und Puls, die Einzelheiten ohne diese Werte
  const zeit = dist && s.sec ? fmtDur(s.sec) : d ? fmtHM(d) : '', menge = dist ? distFmt(t, s.km) : s._vol ? `${fmtA(s._vol / 1000, 1)} t` : '', rt = dist && RUNTYPES.find(x => x[0] === s.rt);
  const erg = t.kind === 'score' && hasScore(s) ? `${scoreFmt(s)} Runden` : mb.length && !/^RPE/.test(mb[0]) ? mb[0] : '';
  const det = [t.kind === 'strength' && s.ex && s.ex.length ? sessionTitle(s) : '', rt ? rt[1] : '', dist && s.hm ? `${fmtA(s.hm, 0)} Hm` : '', s.rpe ? 'RPE ' + s.rpe : '', s.n].filter(Boolean).join(' · ');
  const haupt = o.art ? det || t.name : t.name; // auf der Seite einer Trainingsart steht statt des Namens gleich die Einzelheit
  const x = pr && prText(pr[0]), st = pr ? `<span class="lb-pr" style="--w:${(o.i * 7) % 5 - 8}deg"><b>${pr.length > 1 ? pr.length + ' Bestleistungen' : 'Bestleistung'}</b><span>${esc(x.val)}</span></span>` : '';
  return `<li><button type="button" class="row${pr ? ' pr' : ''}" data-act="edit" data-id="${esc(s.id)}">${lbTag(s.d, o.neu)}${lbStempel(tint(t), typeIcon(t), o.i)}`
    + `<span class="rm"><b>${lbMark(haupt, o.q)}</b>${ln && !(o.art && ln === haupt) ? `<span class="muted lb-l">${lbMark(dots(ln), o.q)}</span>` : ''}${det && !o.art ? `<span class="muted lb-d">${lbMark(dots(det), o.q)}</span>` : ''}${st}</span>`
    + `<span class="lb-k">${zeit}</span><span class="lb-k">${menge}</span><span class="lb-k">${s.hr || ''}</span><span class="lb-k e">${esc(erg)}</span>${metaHTML(kurz)}</button></li>`;
}
function lbBody(b, o) {
  const bits = [b.bf ? `Körperfett ${fmtA(b.bf, 1)} %` : '', b.wc ? `Bauch ${fmtA(b.wc, 1)} cm` : '', b.tr ? `7-Tage-Schnitt ${fmtA(b.tr, 1)} kg` : ''].filter(Boolean).join(' · ');
  return `<li><button type="button" class="row" data-act="edit-body" data-d="${esc(b.d)}">${lbTag(b.d, o.neu)}${lbStempel('--tc:var(--cx)', 'scale', o.i)}<span class="rm"><b>Körperwerte</b>${bits ? `<span class="muted">${esc(dots(bits))}</span>` : ''}</span><span class="lb-k"></span><span class="lb-k"></span><span class="lb-k"></span><span class="lb-k e">${b.kg ? fmtA(b.kg, 1) + ' kg' : ''}</span>${metaHTML(b.kg ? [fmtA(b.kg, 1) + ' kg'] : [])}</button></li>`;
}
// Wochenzeile: Strichliste gegen das Wochenziel; nur ohne Filter und Suche, sonst stimmt der Vergleich nicht
function lbWoche(w, n, ziel) {
  const e = addDays(w, 6), a = pd(w), z = pd(e), voll = ziel > 0 && n >= ziel, von = a.getMonth() === z.getMonth() ? `${a.getDate()}.` : `${a.getDate()}. ${MONL[a.getMonth()]}`;
  return `<li class="lb-w${voll ? ' ok' : ''}"><b>KW ${isoKW(w)}</b><span class="z">${von} bis ${z.getDate()}. ${MONL[z.getMonth()]}</span><span class="g">${ktStriche(n, Math.max(5, n > 5 ? 10 : 5, n > 10 ? 20 : 0))}<span>${ziel > 0 ? `<b>${n}</b> von ${ziel}` : `<b>${n}</b> ${n === 1 ? 'Training' : 'Trainings'}`}${voll ? '<svg viewBox="0 0 24 20" aria-hidden="true"><path pathLength="1" d="M2.5 11.2c1.8 1.3 3.6 3.6 5 6.3C10.300 10.600 15.200 5.200 21.800 1.800"/></svg><span class="vh-only">, Wochenziel erreicht</span>' : ''}</span></span></li>`;
}
const logList = () => lbBuch(logItems(), { q: S.logQuery.trim().toLowerCase(), f: S.logFilter, lim: S.logLimit || 200 });
// items: neueste zuerst, {d, s} für Trainings, {d, b} für Körperwerte; art: Buch einer einzelnen Trainingsart
function lbBuch(items, { q = '', f = 'train', lim = 200, art = false }) {
  const shown = items.slice(0, lim), D = getData(), per = {}, wo = {}, prs = {}, ziel = S.settings.goals.perWeek;
  if (!items.length) return `<div class="lbuch leer"><div class="lb-c"><section class="lb-s"><div class="lb-0"><h3 class="mh">Nichts gefunden</h3><p>${q ? `Kein Eintrag passt zu „${esc(S.logQuery.trim())}“${f !== 'train' && f !== 'all' ? ' in dieser Auswahl' : ''}.` : 'In dieser Auswahl steht noch nichts.'}</p><button type="button" class="btn ghost" data-act="logx">Alle Trainings zeigen</button></div></section></div></div>`;
  for (const it of items) { const m = it.d.slice(0, 7), p = per[m] = per[m] || { n: 0, tr: 0, min: 0, km: 0, vol: 0, hr: [] }; p.n++; if (it.s) { const s = it.s, t = typeById(s.t); p.tr++; p.min += durMin(s) || 0; p.vol += s._vol || 0; if (t.kind === 'distance' && s.km) p.km += s.km; if (s.hr) p.hr.push(s.hr); } }
  for (const p of D.prs) (prs[p.sid] = prs[p.sid] || []).push(p);
  const zeigW = !q && (f === 'train' || f === 'all'); if (zeigW) for (const s of D.sessions) { const w = weekStart(s.d); wo[w] = (wo[w] || 0) + 1; }
  const breit = shown.some(it => it.s), ms = Object.keys(per).sort().reverse();
  let html = '', cur = '', wk = '', tag = '', i = 0;
  const zu = m => { const p = per[m]; return '</ul>' + (p.tr > 1 ? `<p class="lb-f"><span class="s">Summe</span><span class="lb-k">${p.min ? fmtHM(p.min) : ''}</span><span class="lb-k">${[p.km ? fmtA(p.km, 1) + '\u00a0km' : '', p.vol ? fmtA(p.vol / 1000, 1) + '\u00a0t' : ''].filter(Boolean).map(x => `<i>${x}</i>`).join(' ')}</span><span class="lb-k">${p.hr.length > 1 ? 'Ø\u00a0' + Math.round(sum(p.hr, x => x) / p.hr.length) : ''}</span><span class="lb-k e">${p.tr} Trainings</span></p>` : '') + '</section>'; };
  for (const it of shown) {
    const m = it.d.slice(0, 7), w = weekStart(it.d);
    if (m !== cur) {
      if (cur) html += zu(cur); const [M, J] = fMonth(it.d).split(' '); cur = m; wk = tag = ''; i = 0;
      html += `<section class="lb-s" id="m-${m}" data-m="${m}" data-play="play" aria-labelledby="mh-${m}"><header><h3 class="mh" id="mh-${m}">${M} <span>${J}</span></h3><span class="lb-n">${per[m].n} ${per[m].n === 1 ? 'Eintrag' : 'Einträge'}${per[m].min ? ' · ' + fmtHM(per[m].min) : ''}</span></header>`
        + (breit ? '<div class="lb-th" aria-hidden="true"><span>Tag</span><span></span><span>Training</span><span>Dauer</span><span>Umfang</span><span>Puls</span><span>Ergebnis</span></div>' : '') + '<ul class="list">';
    }
    if (zeigW && w !== wk) { html += lbWoche(w, wo[w] || 0, ziel); wk = w; }
    const o = { q, prs, art, i: i++, neu: it.d !== tag }; tag = it.d; html += it.s ? lbRow(it.s, o) : lbBody(it.b, o);
  }
  if (cur) html += zu(cur); let j = '';
  const reg = ms.length > 1 ? `<nav class="lb-r" aria-label="Zu einem Monat springen"><div>${ms.map(m => { const y = m.slice(0, 4), nj = y !== j; j = y; return `${nj && (ms[0].slice(0, 4) !== ms[ms.length - 1].slice(0, 4)) ? `<span>${y}</span>` : ''}<button type="button" data-act="mon" data-v="${m}" aria-label="${fMonth(m + '-01')}, ${per[m].n} ${per[m].n === 1 ? 'Eintrag' : 'Einträge'}">${MON[+m.slice(5) - 1]}</button>`; }).join('')}</div></nav>` : '';
  return `<div class="lbuch${reg ? '' : ' solo'}"><div class="lb-c">${html}${items.length > lim ? `<div class="more">${art ? `<button type="button" class="btn ghost" data-act="logt" data-v="${esc(f)}">Alle ${items.length} im Verlauf zeigen</button>` : `<button type="button" class="btn ghost" data-act="more">Weitere ${Math.min(200, items.length - lim)} anzeigen</button>`}</div>` : ''}</div>${reg}</div>`;
}
// Register folgt dem Blatt, das gerade gelesen wird
let _lbo = null;
function lbFolgen() {
  if (_lbo) { _lbo.disconnect(); _lbo = null; }
  const L = $$('.lb-s[data-m]'), R = $('.lb-r'); if (!R || !L.length || !window.IntersectionObserver) return;
  const an = m => $$('button', R).forEach(b => { const j = b.dataset.v === m; if (j === (b.getAttribute('aria-current') === 'true')) return; if (j) { b.setAttribute('aria-current', 'true'); const x = b.offsetLeft - R.clientWidth / 2 + b.offsetWidth / 2, d = R.firstElementChild; if (R.scrollWidth > R.clientWidth + 4) R.scrollTo({ left: x, behavior: calm() ? 'auto' : 'smooth' }); else if (d.scrollHeight > d.clientHeight + 4) d.scrollTo({ top: b.offsetTop - d.clientHeight / 2, behavior: calm() ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); });
  an(L[0].dataset.m);
  _lbo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) an(e.target.dataset.m); }), { rootMargin: '-28% 0px -70% 0px' });
  L.forEach(s => _lbo.observe(s));
}
// Register: weit entfernte Monate erst anfahren, dann das letzte Stück gleiten
function lbSprung(m) {
  if (!$('#m-' + m)) { S.logLimit = 1e5; lbNeu(); }
  const el = $('#m-' + m); if (el) gleitZu(el);
}
function gleitZu(el) {
  if (calm()) return el.scrollIntoView({ block: 'start', behavior: 'instant' });
  const rand = parseFloat(getComputedStyle(el).scrollMarginTop) || 0, y = () => el.getBoundingClientRect().top - rand, nah = innerHeight * .8, um = v => scrollBy({ top: v, behavior: 'instant' });
  if (Math.abs(y()) > nah * 2.5) um(y() - Math.sign(y()) * nah);
  // eigenes Gleiten: endet auch dann genau am Blatt, wenn der Browser sein sanftes Scrollen fallen lässt; Wischen bricht ab
  const y0 = y(), t0 = performance.now(), aus = new AbortController(); let ab = false;
  for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { ab = true; }, { passive: true, once: true, signal: aus.signal });
  const schritt = t => { if (ab || !el.isConnected) return aus.abort(); const k = Math.min(1, Math.max(0, t - t0) / 560); um(y() - y0 * Math.pow(1 - k, 4)); if (k < 1) requestAnimationFrame(schritt); else aus.abort(); };
  requestAnimationFrame(schritt);
}
function lbNeu() { const el = $('#log-list'); if (!el) return; el.innerHTML = logList(); lbFolgen(); }
