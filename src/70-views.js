// ---------- Ansichten ----------
const VIEWS = {};
const TABS = [['heute', 'Heute', 'home'], ['kraft', 'Kraft', 'dumbbell'], ['ausdauer', 'Ausdauer', 'run'], ['koerper', 'Körper', 'scale'], ['verlauf', 'Verlauf', 'list'], ['einstellungen', 'Einstellungen', 'sliders']];
const VIEW_TITLES = { heute: 'Heute', kraft: 'Kraft', ausdauer: 'Ausdauer', koerper: 'Körper', verlauf: 'Verlauf', einstellungen: 'Einstellungen' };
let _lastView = '', _frisch = false; // _frisch: Ansicht wird gerade neu geöffnet, Auftritte dürfen spielen
const NAVPL = '<span class="nav-pl" aria-hidden="true"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="25" fill="currentColor"/><circle cx="25" cy="25" r="20.5" fill="none" stroke="var(--bg)" stroke-opacity=".38" stroke-width="2.4" stroke-dasharray="26 38.4"/></svg></span>';
function renderNav() {
  const link = ([k, l, i]) => `<a href="#${k}" data-k="${k}">${ic(i)}<span>${l}</span></a>`;
  $('#tabs').innerHTML = NAVPL + TABS.map(link).join('');
  $('#tabbar').innerHTML = NAVPL + TABS.slice(0, 5).map(link).join('');
  $('#tb-set').innerHTML = ic('sliders'); $('#fab').innerHTML = ic('plus') + '<span>Training</span>'; $('#sh-x').innerHTML = ic('close');
}
const spinPlate = '<svg class="spin" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="currentColor"/><circle cx="24" cy="24" r="17" fill="none" stroke="var(--bg)" stroke-opacity=".45" stroke-width="2.4" stroke-dasharray="22 31.4"/><circle cx="24" cy="24" r="5.4" fill="var(--bg)"/></svg>';
function render() {
  Tip.hide();
  const v = S.view, base = v.startsWith('art-') ? 'art' : v;
  const at = base === 'art' ? typeById(v.slice(4)) : null, nk = at ? (at.kind === 'strength' ? 'kraft' : at.kind === 'distance' ? 'ausdauer' : 'heute') : v;
  for (const a of $$('#tabs a, #tabbar a')) a.setAttribute('aria-current', a.dataset.k === nk ? 'page' : 'false');
  const tt = $('#tb-title'); if (tt) tt.textContent = base === 'art' ? typeById(v.slice(4)).name : (VIEW_TITLES[v] || 'Trainingslog');
  if (!S.loaded) { if (_boot !== v) { _boot = v; $('#view').innerHTML = bootView(base, at); syncStage($('#view'), true); } rollNav(); return; }
  _stage = null; _dial = null;
  let html;
  try { html = base === 'art' ? vArt(v.slice(4)) : (VIEWS[v] || VIEWS.heute)(); }
  catch (e) { console.error(e); FIGS = []; html = `<div class="in top empty"><h1 class="find">Da ist etwas schiefgelaufen.</h1><p class="lead">${esc(e.message)}</p></div>`; }
  const el = $('#view'); if (Stage.slot && el.contains(Stage.slot)) Stage.cv.remove(); el.innerHTML = html;
  const fresh = _lastView !== v; _lastView = v;
  el.classList.toggle('booted', !!_boot); _boot = '';
  el.classList.remove('view-in'); if (fresh) void el.offsetWidth;
  _frisch = fresh || _anim; mountFigs(); _frisch = false; if (Steck.an && !$('#card-cal.holz')) Steck.weg(); afterRender(el, fresh);
}

// Solange die Daten laden, steht schon die Halle: Mondlicht, dann zünden die Lampen. Die Scheiben kommen mit den Daten.
let _boot = '';
const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend'; };
function bootView(base, at) {
  const ex = { ausdauer: 'track', koerper: 'waage' }[base], scene = ex && Stage.has(ex) ? ex : base === 'kraft' ? 'full' : 'sleeve';
  const o = base === 'heute' ? { hi: hello(), kick: fDayLong(today()) } : { kick: at ? at.name : VIEW_TITLES[base] || 'Trainingslog' };
  return `<section class="stage boot"${vorbild(scene)}>${stageSlot({ id: 'boot', boot: 1, scene, tint: 'c0', items: ghosts(2, 14), alt: () => '' })}<div class="stage-in"><header class="hh"><p class="hk">${o.hi ? `<span class="hi">${esc(o.hi)}\u00a0· </span>` : ''}${esc(dots(o.kick))}</p><p class="bt" role="status">${spinPlate}<span>Lade deine Trainingsdaten …</span></p></header></div></section>`;
}

function renderStatus() {
  let cls = 'ok', txt = 'Synchronisiert';
  if (S.mode === 'loading' || !S.loaded) { cls = 'wait'; txt = 'Verbinde …'; }
  else if (S.failed.length) { cls = 'bad'; txt = 'Nicht gespeichert'; }
  else if (S.err) { cls = 'bad'; txt = 'Keine Verbindung'; }
  else if (S.mode === 'local') { cls = 'loc'; txt = 'Nur auf diesem Gerät'; }
  else if (S.stale || S.fromCache) { cls = 'wait'; txt = 'Offline, evtl. veraltet'; }
  else if (Store.pending.length) { cls = 'wait'; txt = 'Speichert …'; }
  for (const id of ['sync', 'sync2']) { const el = $('#' + id); if (!el) continue; el.className = 'sync ' + cls; el.innerHTML = `<i></i><span>${esc(txt)}</span>`; el.title = txt; }
  const b = $('#banner'); let bh = '';
  if (S.failed.length) bh += `<div class="banner bad"><div><b>${S.failed.length} Änderung${S.failed.length > 1 ? 'en' : ''} nicht gespeichert.</b> Verbindung prüfen.</div><div class="bb"><button type="button" class="btn sm" id="retry2">Erneut speichern</button></div></div>`;
  if (S.demo) bh += `<div class="banner demo"><div><b>Beispieldaten.</b> So sieht dein Tracker nach ein paar Monaten aus. Nichts davon ist gespeichert, dein erster eigener Eintrag ersetzt sie.</div><div class="bb"><button type="button" class="btn sm" data-act="new">Erstes Training erfassen</button><button type="button" class="btn sm ghost" data-act="demo-off">Leer starten</button></div></div>`;
  if (S.err) bh += `<div class="banner bad"><div>${esc(S.err)}</div></div>`;
  else if (S.stale && S.mode === 'cloud') bh += `<div class="banner warn"><div>Die Datenbank antwortet gerade nicht. Angezeigt wird der letzte bekannte Stand.</div></div>`;
  if (S.readonly) bh += `<div class="banner warn"><div>Nur Lesezugriff: Änderungen werden nicht gespeichert.</div></div>`;
  if (b.innerHTML !== bh) b.innerHTML = bh;
}

// ----- Bausteine -----
const nb = t => String(t).replace(/(\d) (%|kg|km|t|cm|m|h|min|bpm|Hm|Wdh\.|Wochen|Monaten|Runden|\/km|\/100 m|min\/km|min\/100 m|km\/h)(?=[\s,.]|$)/g, (_, a, b) => a + '\u00a0' + b.replace(' ', '\u00a0')).replace(/\.\.$/, '.').replace(/noch (\d+) (Tage?)/, 'noch\u00a0$1\u00a0$2').replace(/ · /g, '\u00a0· ');
const dots = t => String(t).replace(/ · /g, '\u00a0· '); // der Punkt bleibt am Zeilenende
const sentence = t => /[.!?]$/.test(t) ? t : t + '.';
const ucfirst = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const rngTxt = r => `${fDateY(r.start)} – ${fDateY(r.end)}`;
function periodSeg(r, rng) {
  return `<div class="pbar">${rng ? `<span class="rng nowrap">${rngTxt(r)}</span>` : ''}<div class="seg" role="group" aria-label="Zeitraum">${PERIODS.map(([k, l]) => `<button type="button" data-act="period" data-v="${k}" aria-pressed="${S.period === k}">${l}</button>`).join('')}</div></div>`;
}
// Bildschirmfüllende Bühne für alle Bereiche: Aussage oben links, Zeitraum oben rechts, Bild, Glastafeln unten.
// o: {cls, spec, inner, hi, kick|kickH, num (große Zahl), title|titleH, sub, subH, note, dl, right, mid, dock:[[Klasse, HTML], …]}
const hud = (cls, html) => `<div class="glass ${cls}" data-glass>${html}</div>`;
const heroHead = o => `<header class="hh${o.num ? ' num' : ''}" data-head>${o.kick || o.kickH ? `<p class="hk">${o.hi ? `<span class="hi">${esc(o.hi)}\u00a0· </span>` : ''}${o.kickH || esc(dots(o.kick))}</p>` : ''}<h1 class="find">${o.titleH || esc(nb(o.title))}</h1>${o.sub || o.subH ? `<p class="lead">${o.subH || esc(nb(o.sub))}</p>` : ''}${o.dl ? `<div class="hd">${o.dl}</div>` : ''}${o.note ? `<p class="hn">${esc(nb(o.note))}</p>` : ''}</header>`;
// Vorbild: die eingebettete, winzige Aufnahme der Szene steht vom ersten Augenblick an da (und bleibt ohne WebGL stehen)
function vorbild(scene) {
  if (document.querySelector('.stage-cv.on')) return '';
  const m = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [0]).map(Number), hell = m[0] > (m[0] <= 1 && m[1] <= 1 ? .5 : 127), z = scene === 'sleeve' ? 'heute' : scene === 'full' ? (innerWidth > 760 && innerHeight >= 500 ? 'kraft' : 'heute') : scene;
  const b = (z === 'track' && Stage.sea().s[0] ? SCN.t[`track-winter-${hell ? 'tag' : 'nacht'}-sky`] : '') || SCN.t[`${z}-${hell ? 'tag' : 'nacht'}-sky`] || SCN.t[`heute-${hell ? 'tag' : 'nacht'}-sky`];
  return b ? ` style="--vor:url(data:image/webp;base64,${b})"` : '';
}
const heroStage = o => `<section class="stage ${o.cls || ''}"${vorbild(o.spec.scene)}>${stageSlot(o.spec, o.inner || '')}<div class="stage-in">${heroHead(o)}${o.mid || ''}<div class="dock ${o.dcls || ''}" data-dock>${o.right ? hud('hx', o.right) : ''}${(o.dock || []).filter(d => d && d[1]).map(d => hud(d[0], d[1])).join('')}</div></div></section>`;
const page = html => `<div class="page"><div class="in">${html}</div></div>`;
const viewHead = (title, sub, right = '') => `<div class="vh"><div class="t"><h1 class="vt">${esc(title)}</h1>${sub ? `<span class="sub">${sub}</span>` : ''}</div>${right}</div>`;
// Veränderung: {v, d (Nachkommastellen), unit, good: true/false/null, vs}
function deltaHTML(x) {
  if (!x || x.v == null || !isFinite(x.v)) return '';
  const r = +x.v.toFixed(x.d ?? 0); const dir = r > 0 ? 1 : r < 0 ? -1 : 0;
  const cls = dir === 0 || x.good == null ? 'neu' : ((dir > 0) === x.good ? 'up' : 'down');
  const ar = dir > 0 ? '▲ ' : dir < 0 ? '▼ ' : '';
  return `<span class="dl ${cls}"><span aria-hidden="true">${ar}</span>${fmtS(x.v, x.d ?? 0)}${x.unit ? '\u202f' + esc(x.unit) : ''}${x.vs ? ` <span class="vs">${esc(x.vs)}</span>` : ''}</span>`;
}
// Kennzahlenzeile: [Beschriftung, Wert als HTML]
const mstats = items => { const l = items.filter(Boolean); return l.length ? `<div class="mstats">${l.map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>` : ''; };
function card(id, title, note, bodyFn, table, extra = '') {
  const showT = !!S.tables[id] && table;
  return `<section class="card ${extra}" id="card-${id}"><div class="card-h"><div class="cht"><h2>${esc(title)}</h2>${note ? `<div class="note">${note}</div>` : ''}</div>`
    + (table ? `<button type="button" class="tgl" data-act="tbl" data-v="${id}" aria-pressed="${!!showT}" aria-label="${showT ? 'Als Diagramm' : 'Als Tabelle'}" title="${showT ? 'Diagramm' : 'Tabelle'}">${ic(showT ? 'chart' : 'table')}</button>` : '')
    + `</div>${showT ? (table.html ? table.html() : tableHTML(table)) : bodyFn()}</section>`;
}
function tableHTML(t) {
  return `<div class="scroll tblw"><table><thead><tr>${t.head.map((h, i) => `<th class="${t.num && t.num[i] ? 'num' : ''}">${esc(h)}</th>`).join('')}</tr></thead>`
    + `<tbody>${t.rows.map(r => `<tr>${r.map((c, i) => `<td class="${t.num && t.num[i] ? 'num' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const legend = items => `<div class="lg">${items.map(i => `<span><i class="${i.line ? 'lk' : 'sq'}" style="background:${i.color}"></i>${esc(i.name)}</span>`).join('')}</div>`;
const chip = (act, v, label, on, color, count, icon) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${icon ? `<span style="color:${on ? 'inherit' : color}">${ic(icon)}</span>` : color === 'ring' ? '<i class="sq ring"></i>' : color ? `<i class="sq" style="background:${color}"></i>` : ''}${esc(label)}${count != null ? `<span class="cnt">${count}</span>` : ''}</button>`;
const typeChip = (act, t, on, count) => chip(act, t.id, t.name, on, colorOf(t), count);
const metricSeg = hrs => `<div class="seg sm" role="group" aria-label="Messgröße">${[['n', 'Einheiten'], ['h', 'Stunden']].map(([k, l]) => `<button type="button" data-act="wkm" data-v="${k}" aria-pressed="${(hrs ? 'h' : 'n') === k}">${l}</button>`).join('')}</div>`;

// leere Zustände stehen auf derselben Bühne: leere Stange mit Kreideumrissen, leere Bahn, Waage
const ghosts = (n, t = 44, lab) => Array.from({ length: n }, (_, i) => ({ key: 'g' + i, ghost: 1, t, c: 'cx', l: lab && i === n - 1 ? { top: lab, bot: '' } : null }));
function emptyStage(spec, title, text, actions, kick = '', right = '') {
  return heroStage({ cls: 'e', spec: { alt: spec.items ? altBar(spec.items) : () => fieldSVG(), ...spec }, kick, title, sub: text, right, dcls: 'one', dock: [['db', `<div class="btns">${actions}</div>`]] });
}
function startEmpty() {
  return emptyStage({ id: 'leer', scene: 'sleeve', tint: 'c0', items: ghosts(4), onTap: () => openNew() }, 'Leg los: dein erstes Training.', 'Logge Gym, Läufe, Einsatztraining, Sportunterricht oder dein Gewicht. Nur die Trainingsart ist Pflicht. Jede Einheit kommt als Scheibe auf die Stange.',
    `<button type="button" class="btn" data-act="new">${ic('plus')}Training erfassen</button><button type="button" class="btn ghost" data-act="new-body">Gewicht eintragen</button><button type="button" class="btn ghost" data-act="go" data-v="einstellungen">Apple Health importieren</button><button type="button" class="btn ghost" data-act="demo-on">Beispieldaten ansehen</button>`, 'Willkommen · ' + fDayLong(today()));
}
const noData = () => { const D = getData(); return !D.sessions.length && !D.body.length; };
const pctTxt = (a, b) => { const p = pct(a, b); if (p == null) return null; return Math.abs(p) < 2 ? null : `${fmt(Math.abs(p), 0)} % ${p > 0 ? 'mehr' : 'weniger'}`; };
const WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const fDayLong = s => { const d = pd(s); return `${WDL[d.getDay()]}, ${d.getDate()}. ${MONL[d.getMonth()]}`; };
function relDay(d) {
  const n = dayDiff(d, today());
  if (n === 0) return 'heute'; if (n === 1) return 'gestern'; if (n > 1 && n < 7) return WDL[pd(d).getDay()].slice(0, 2) + '.'; return fDate(d);
}
const typesPresent = list => [...new Set(list.map(s => s.t))].map(typeById).sort((a, b) => (a.slot < 0 ? 99 : a.slot) - (b.slot < 0 ? 99 : b.slot));
// Wochenwerte der letzten n Wochen, älteste zuerst
function weekly(list, n, fn) { const w0 = addDays(weekStart(today()), -7 * (n - 1)); const out = Array(n).fill(0); for (const s of list) { if (s.d < w0) continue; const i = Math.floor(dayDiff(w0, s.d) / 7); if (i >= 0 && i < n) out[i] += fn(s); } return out; }

// ein Training als Scheibe: Farbe der Art, Dicke nach Dauer, Beschriftung wie eine Gewichtsangabe
function plateOf(s, top) {
  const t = typeById(s.t), m = durMin(s); let bot = '';
  if (s.km > 0) bot = distFmt(t, s.km); else if (hasScore(s)) bot = scoreFmt(s) + ' Runden'; else if (m) bot = m < 100 ? Math.round(m) + ' min' : fmtHM(m);
  return { key: s.id, sid: s.id, c: slotKey(t), t: clamp(20 + (m || 40) * .42, 24, 66), l: { top: (top || t.name).toUpperCase(), bot: (bot || WDL[pd(s.d).getDay()]).toUpperCase() } };
}
function fitPlates(items, room = 372) { const w = sum(items, p => p.t + 6); if (w > room) for (const p of items) p.t *= room / w; return items; }
const altBar = items => () => `<div class="bbpic">${barSVG(items.map(p => ({ c: `var(--${p.c})`, t: p.t, d: 450, ghost: p.ghost })), { box: '1560 -20 660 510' })}</div>`;
const inBk = (list, b) => list.filter(s => s.d >= b.a && s.d <= b.b);
const bkTitle = (bks, monthly) => i => monthly ? fMonth(bks[i].a) : `Woche ab ${fDayY(bks[i].a)}`;

// ===== Heute =====
VIEWS.heute = () => {
  if (noData()) return startEmpty();
  const D = getData(), g = S.settings.goals, td = today(), ws = weekStart(td);
  const wk = D.sessions.filter(s => s.d >= ws && s.d <= addDays(ws, 6));
  const goal = g.perWeek || 0, n = wk.length;
  const mins = sum(wk, s => durMin(s) || 0);
  const runT = S.settings.types.find(t => t.id === 'lauf') || S.settings.types.find(t => t.kind === 'distance' && t.pace === 'minkm');
  const isRun = s => { const t = typeById(s.t); return t.kind === 'distance' && t.pace === 'minkm'; };
  const km = sum(wk.filter(isRun), s => s.km || 0);
  // Vergleich für die Trainingszeit: Ziel, sonst Schnitt der vier Wochen davor
  const prev4 = D.sessions.filter(s => s.d >= addDays(ws, -28) && s.d < ws);
  const tracked4 = D.first && D.first <= addDays(ws, -28);
  const minRef = g.minWeek || (tracked4 && prev4.length ? sum(prev4, s => durMin(s) || 0) / 4 : null);
  const left = 6 - dayDiff(ws, td);
  const h1 = goal ? (n >= goal ? 'Wochenziel geschafft.' : `Noch ${goal - n} ${goal - n === 1 ? 'Training' : 'Trainings'} bis zum Wochenziel.`) : n ? `${fmtHM(mins)} Training diese Woche.` : 'Diese Woche noch kein Training.';
  let sub = goal ? `${n} von ${goal} Trainings` : `${n} ${n === 1 ? 'Training' : 'Trainings'}`;
  if (goal && n >= goal) sub = `${n} ${n === 1 ? 'Training' : 'Trainings'} bei einem Ziel von ${goal}`;
  if (km > 0) sub += ` · ${fmtA(km, 1)} km gelaufen`;
  if (goal && n < goal) sub += ` · ${left ? `noch ${left + 1} Tage` : 'letzter Tag'}`;
  const byT = {}; for (const s of wk) byT[s.t] = (byT[s.t] || 0) + (durMin(s) || 0);
  const meter = (label, now, ref, segs) => { const tot = Math.max(ref, sum(segs, x => x.v)); return `<div class="meter"><div><span>${label}</span><span>${now}</span></div><div class="tr">${segs.map(x => `<i style="width:${(x.v / tot * 100).toFixed(2)}%;background:${x.color}"></i>`).join('')}</div></div>`; };
  let bars = '';
  if (minRef) bars += meter('Trainingszeit', `<b>${fmtHM(mins)}</b> von ${g.minWeek ? '' : 'Ø '}${fmtHM(minRef)}`, minRef, Object.entries(byT).filter(x => x[1]).map(([t, m]) => ({ v: m, color: colorOf(typeById(t)) })));
  else if (mins) bars += meter('Trainingszeit', `<b>${fmtHM(mins)}</b>`, mins, Object.entries(byT).filter(x => x[1]).map(([t, m]) => ({ v: m, color: colorOf(typeById(t)) })));
  if (g.kmWeek && runT) bars += meter('Laufen', `<b>${fmtA(km, 1)}</b> von ${fmtA(g.kmWeek, 1)} km`, g.kmWeek, [{ v: km, color: colorOf(runT) }]);
  let di = 0;
  const strip = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i), l = D.sessions.filter(s => s.d === d);
    return `<div class="wd${d === td ? ' today' : ''}${d > td ? ' fut' : ''}" title="${esc(fDayY(d))}${l.length ? ': ' + esc(l.map(s => typeById(s.t).name).join(', ')) : ''}"><span class="l">${WD[pd(d).getDay()]}</span><span class="n">${pd(d).getDate()}</span><span class="dots">${l.slice(0, 4).map(s => `<i style="${tint(typeById(s.t))};--i:${di++}"></i>`).join('')}</span></div>`;
  }).join('');
  const items = fitPlates([...wk.map(s => plateOf(s)), ...ghosts(Math.max(0, goal - n), 14)]);
  // Ablage: die meistgenutzten Arten der letzten 90 Tage
  const since = addDays(td, -90), cnt = {};
  for (const s of D.sessions) if (s.d >= since) cnt[s.t] = (cnt[s.t] || 0) + 1;
  const quick = S.settings.types.filter(t => !t.arch).map((t, i) => ({ t, i, c: cnt[t.id] || 0 })).sort((a, b) => b.c - a.c || a.i - b.i).slice(0, 6).map(o => o.t);
  const rack = `<div class="rack" role="group" aria-label="Schnell erfassen">${quick.map((t, i) => { const l = [...D.sessions].reverse().find(s => s.t === t.id); return `<button type="button" class="tile" data-act="new" data-v="${esc(t.id)}" aria-label="${esc(t.name)} erfassen" style="${tint(t)};--i:${i}">${avatar(t)}<span class="tx"><b${t.name.length > 10 ? ` style="font-stretch:${t.name.length > 13 ? 62 : 68}%"` : ''}>${esc(t.name)}</b><span>${l ? esc(relDay(l.d)) : 'noch nie'}</span></span></button>`; }).join('')}</div>`;
  const hero = heroStage({
    spec: { id: 'heute', scene: 'sleeve', tint: n ? items[n - 1].c : 'c0', lock: !!goal && n >= goal, gold: true, items, alt: altBar(items), onTap: p => { if (p && p.sid) openEdit(p.sid); else if (p) openNew(); } },
    hi: hello(), kick: fDayLong(td), title: h1, sub, dock: [['dw', `<div class="week">${strip}</div>${bars}`], ['dt', rack]],
  });
  let html = bars ? `<div class="mm">${bars}</div>` : '';

  // Einsichten: [große Angabe, Satz dazu]
  const ins = [], sk = streaks(D.sessions, goal);
  const pr = D.prs.find(p => p.d > addDays(td, -14));
  if (sk && sk.cur >= 2) ins.push([`${sk.cur} Wochen`, `in Folge mindestens ${goal} Trainings.${sk.best > sk.cur ? ` Rekord: ${sk.best} Wochen.` : ' So lange wie noch nie.'}`]);
  if (pr) { const x = prText(pr); ins.push([x.val, `Neue Bestleistung ${esc(relDay(pr.d))}: <b>${esc(x.what)}</b>${x.sub ? ', ' + x.sub : ''}.`]); }
  const l7 = D.sessions.filter(s => s.d > addDays(td, -7)), p28 = D.sessions.filter(s => s.d <= addDays(td, -7) && s.d > addDays(td, -35));
  if (D.first && D.first <= addDays(td, -35) && p28.length) { const a = sum(l7, s => durMin(s) || 0), b = sum(p28, s => durMin(s) || 0) / 4, p = pct(a, b); if (p != null && Math.abs(p) >= 5) ins.push([fmtHM(a), `Training in den letzten 7 Tagen, ${fmt(Math.abs(p), 0)} % ${p > 0 ? 'über' : 'unter'} deinem Schnitt der 4 Wochen davor.`]); }
  const l30 = D.sessions.filter(s => s.d > addDays(td, -30));
  if (l30.length >= 4) { const c = {}; for (const s of l30) c[s.t] = (c[s.t] || 0) + 1; const [tid, k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; ins.push([`${k} von ${l30.length}`, `Einheiten in 30 Tagen waren <b>${esc(typeById(tid).name)}</b>, deine häufigste Trainingsart.`]); }
  if (D.first && dayDiff(D.first, td) >= 20) { const c = Array(7).fill(0), from = D.first > addDays(td, -84) ? D.first : addDays(td, -84); for (const s of D.sessions) if (s.d >= from) c[pd(s.d).getDay()]++; const wks = Math.max(1, dayDiff(from, td) / 7); const bi = c.indexOf(Math.max(...c)); if (c[bi] / wks >= 1) ins.push([WDL[bi], `ist dein Trainingstag: Ø ${fmtA(c[bi] / wks, 1)} Einheiten.`]); }
  if (ins.length) html += `<div class="ins">${ins.slice(0, 3).map(([b, t]) => `<div class="insight"><span class="ib">${esc(nb(b))}</span><p>${nb(t)}</p></div>`).join('')}</div>`;
  html += rueckCard();

  // Trends im gewählten Zeitraum
  const r = periodRange(S.period, D), ses = inR(D.sessions, r), prevS = r.prev ? inR(D.sessions, r.prev) : null;
  const st = sessStats(ses), pst = prevS ? sessStats(prevS) : null;
  const pw = st.n / r.weeks, vD = (v, p, o) => p == null ? '' : deltaHTML({ v, vs: 'vs. davor', ...o });
  // je Kennzahl ein Spind: zehn Schlitze = die letzten zehn Wochen (ab der ersten Woche mit Daten), innen dieselben Werte in Zahlen
  const wo = Array.from({ length: 10 }, (_, i) => addDays(weekStart(td), -7 * (9 - i))), w1 = D.first ? weekStart(D.first) : weekStart(td);
  const wochen = (list, fn, f, c, teile) => {
    const v = weekly(list, 10, fn), mx = Math.max(...v, 1e-9);
    return { c, kopf: 'letzte zehn Wochen', licht: v.map((x, i) => wo[i] < w1 || !x ? null : .08 + .88 * x / mx), zeilen: v.map((x, i) => ({ l: `KW ${isoKW(wo[i])}`, r: x ? f(x) : '–', q: x / mx, jetzt: i === 9, teile: teile && x ? teile(wo[i], mx) : null })).filter((_, i) => wo[i] >= w1).reverse() };
  };
  const k = [], spi = (key, name, zahl, einheit, d, sub, o, ding, ziel) => k.push({ k: key, name, wert: roll(zahl, einheit), len: +([...zahl].reduce((a, z) => a + (/\d/.test(z) ? .7 : .34), 0) + (einheit ? .09 + einheit.length * .275 : 0)).toFixed(2), d, sub, ding, ziel, ...o });
  spi('n', 'Trainings', fmt(st.n), '', pst ? vD(st.n - pst.n, 1, { good: true }) : '', `Ø\u00a0${fmt(pw, 1)} pro\u00a0Woche`, wochen(D.sessions, () => 1, x => String(x), 'var(--c0)', w => D.sessions.filter(s => weekStart(s.d) === w).map(s => colorOf(typeById(s.t)))), 0, ['go', 'verlauf', 'Zum Verlauf']);
  if (st.hasMin) spi('h', 'Trainingszeit', fmtA(st.min / 60, 1), 'h', pst && pst.min ? vD(pct(st.min, pst.min), 1, { unit: '%', good: true }) : '', `Ø\u00a0${fmtHM(st.min / Math.max(1, ses.filter(s => durMin(s)).length)).replace(/ /g, '\u00a0')} pro\u00a0Einheit`, wochen(D.sessions, s => (durMin(s) || 0) / 60, x => fmtHM(x * 60), 'var(--c6)'), 1, ['wkz', 'h', 'Im Diagramm']);
  const kmP = sum(ses.filter(isRun), s => s.km || 0), pkm = prevS ? sum(prevS.filter(isRun), s => s.km || 0) : null, nl = ses.filter(isRun).length;
  if (kmP > 0 || pkm > 0) spi('km', 'Laufen', fmtA(kmP, 1), 'km', pkm ? vD(pct(kmP, pkm), 1, { unit: '%', good: true }) : '', `${nl} ${nl === 1 ? 'Lauf' : 'Läufe'}`, wochen(D.sessions.filter(isRun), s => s.km || 0, x => fmtA(x, 1) + '\u00a0km', 'var(--c1)'), 2, ['go', 'ausdauer', 'Zur Ausdauer']);
  const vol = sum(ses, s => s._vol), pvol = prevS ? sum(prevS, s => s._vol) : null, saetze = sum(ses, s => s._sets || 0);
  if (vol > 0 || pvol > 0) spi('t', 'Kraftvolumen', fmtA(vol / 1000, 1), 't', pvol ? vD(pct(vol, pvol), 1, { unit: '%', good: true }) : '', `${fmtA(saetze, 0)} ${saetze === 1 ? 'Satz' : 'Sätze'}`, wochen(D.sessions, s => s._vol || 0, x => x < 950 ? fmt(x, 0) + '\u00a0kg' : fmtA(x / 1000, 1) + '\u00a0t', 'var(--c0)'), 3, ['go', 'kraft', 'Zur Kraft']);
  const wsx = weightStats(D, r);
  if (wsx && !wsx.none) {
    const l = inR(D.weights, r), j = l.length > 10 ? Array.from({ length: 10 }, (_, i) => l[Math.round(i * (l.length - 1) / 9)]) : l, a = Math.min(...j.map(w => w.tr)), b = Math.max(...j.map(w => w.tr)), q = x => b - a < .05 ? .5 : clamp((x - a) / (b - a), 0, 1);
    const z = D.weights.slice(-10), za = Math.min(...z.map(w => w.kg)), zb = Math.max(...z.map(w => w.kg));
    spi('kg', 'Gewicht', fmtA(wsx.last.tr, 1), 'kg', wsx.delta != null ? deltaHTML({ v: wsx.delta, d: 1, unit: 'kg', good: g.weight ? g.weight > wsx.startRef.tr : null }) : '', '7-Tage-Schnitt', { c: 'var(--c1)', punkt: true, kopf: 'letzte Messungen', licht: [...Array(10 - j.length).fill(null), ...j.map(w => .04 + .92 * q(w.tr))], zeilen: z.map((w, i) => ({ l: fDate(w.d), r: fmt(w.kg, 1) + '\u00a0kg', q: zb - za < .05 ? .5 : (w.kg - za) / (zb - za), punkt: true, jetzt: i === z.length - 1 })).reverse() }, 4, ['go', 'koerper', 'Zum Körper']);
  }
  if (sk) {
    const v = weekly(D.sessions, 10, () => 1);
    spi('s', 'Serie', String(sk.cur), sk.cur === 1 ? 'Woche' : 'Wochen', '', `Rekord\u00a0${sk.best}, Ziel\u00a0${goal} pro\u00a0Woche`, { c: 'var(--c0)', kopf: `letzte zehn Wochen, Ziel ${goal}`, licht: v.map((x, i) => wo[i] < w1 || !x ? null : Math.min(1, x / goal) * .96), zeilen: v.map((x, i) => ({ l: `KW ${isoKW(wo[i])}`, r: `${x}\u202f/\u202f${goal}`, q: Math.min(1, x / goal), ok: x >= goal, jetzt: i === 9 })).filter((_, i) => wo[i] >= w1).reverse() }, 5, ['ziel', 'perWeek', 'Ziel ändern']);
  }
  html += Spind.html(k, `<div class="sec-h"><h2>Trends</h2>${periodSeg(r, 1)}</div>`);
  if (!ses.length) return hero + page(html + `<section class="card"><p class="muted pad">Keine Trainings in diesem Zeitraum.</p></section>`);

  const byDay = new Map();
  for (const s of inR(D.sessions, { start: r.calStart, end: r.end })) { const t = typeById(s.t); if (!byDay.has(s.d)) byDay.set(s.d, []); byDay.get(s.d).push({ color: colorOf(t), name: t.name, title: sessionLine(s), id: s.id, t }); }
  const present = typesPresent(ses);
  const dist = present.map(t => { const l = ses.filter(s => s.t === t.id), mm = l.map(durMin).filter(v => v != null); return { t, n: l.length, min: mm.length ? sum(mm) : null }; }).sort((a, b) => b.n - a.n);
  html += `<div class="stack">` + card('cal', 'Trainingskalender', `${byDay.size} Trainingstage ${esc(r.label)}`, () => `<div class="calw" style="--cw:${40 + calCols(r.calStart, r.end) * 48}px">${fig('f-cal', 160, (el, W, H) => heatmap(el, W, H, { start: r.calStart, end: r.end, byDay, first: r.first }), { auto: true })}<div class="call">${dist.map(x => `<button type="button" data-act="go" data-v="art-${esc(x.t.id)}" data-icon="${esc(typeIcon(x.t))}">${avatar(x.t)}<span>${esc(x.t.name)}</span><b>${x.n}</b></button>`).join('')}</div></div>`, {
    head: ['Datum', 'Training', 'Details'], rows: ses.slice().reverse().map(s => [fDayY(s.d), typeById(s.t).name, sessionLine(s)]),
  }, Steck.geht && !S.tables.cal ? 'holz' : '') + '</div>';

  const bks = buckets(r), cats = present.map(t => ({ k: t.id, name: t.name, color: colorOf(t) })), cix = Object.fromEntries(cats.map((c, j) => [c.k, j]));
  const hrs = S.wkMetric === 'h' && st.hasMin, monthly = dayDiff(r.effStart, r.end) > 400;
  const vals = bks.map(b => cats.map(c => { const l = inBk(ses, b).filter(s => s.t === c.k); return hrs ? sum(l, s => durMin(s) || 0) / 60 : l.length; }));
  const parts = bks.map(b => inBk(ses, b).map(s => ({ j: cix[s.t], v: hrs ? (durMin(s) || 0) / 60 : 1 })).sort((x, y) => x.j - y.j));
  const goalRef = !hrs && goal ? [{ y: monthly ? goal * 4.35 : goal, label: `Ziel ${monthly ? fmt(goal * 4.35, 0) : goal}` }] : [];
  const wF = v => hrs ? fmtA(v, 1) + ' h' : fmtA(v, 1);
  const weeklyC = card('wk', (hrs ? 'Trainingszeit pro ' : 'Trainings pro ') + (monthly ? 'Monat' : 'Woche'), `<div class="cn">${st.hasMin ? metricSeg(hrs) : ''}${cats.length > 1 ? legend(cats) : ''}</div>`, () => fig('f-wk', 270, (el, W, H) => barChart(el, W, H, {
    bks, cats, vals, parts, refs: goalRef, yFmt: wF, int: !hrs, title: bkTitle(bks, monthly),
  })), cats.length > 3   // viele Arten: eine Textspalte statt einer Spalte je Art, sonst passt die Tabelle nie in die Karte
    ? { head: [monthly ? 'Monat' : 'Woche ab', 'Gesamt', 'Davon'], num: [0, 1, 0], rows: bks.map((b, i) => [monthly ? fMonth(b.a) : tagTab(b.a), wF(sum(vals[i])), cats.map((c, k) => [vals[i][k], c.name]).filter(x => x[0]).sort((x, y) => y[0] - x[0]).map(([v, n]) => `${hrs ? fmtA(v, 1) + '\u00a0h' : v}\u00a0${n}`).join(', ') || '–']).reverse() }
    : { head: [monthly ? 'Monat' : 'Woche ab', ...cats.map(c => c.name), 'Gesamt'], num: [0, ...cats.map(() => 1), 1], rows: bks.map((b, i) => [monthly ? fMonth(b.a) : fDateY(b.a), ...vals[i].map(v => hrs ? fmtA(v, 1) : String(v)), hrs ? fmtA(sum(vals[i]), 1) : String(sum(vals[i]))]).reverse() });
  const distC = card('dist', 'Trainingsarten', `Eine Scheibe je Einheit. Antippen für Details`, () => hbars(dist.map(x => ({ name: x.t.name, icon: avatar(x.t), color: colorOf(x.t), v: x.n, go: 'art-' + x.t.id, html: `<b>${x.min != null ? fmtH(x.min) : x.n}</b><span class="pc">${fmt(x.n / st.n * 100, 0)} %</span>`, label: '' })), { disc: Math.max(...dist.map(x => x.n)) <= 40, max: 12, two: true }), {
    head: ['Trainingsart', 'Einheiten', 'Stunden', 'Anteil'], num: [0, 1, 1, 1], rows: dist.map(x => [x.t.name, String(x.n), x.min != null ? fmtA(x.min / 60, 1) : '–', fmt(x.n / st.n * 100, 0) + ' %']),
  });
  html += `<div class="g2">${weeklyC}${distC}</div>`;
  const prs = D.prs.filter(p => p.d >= r.start && p.d <= r.end);
  const prC = prs.length ? card('prs', 'Neue Bestleistungen', `${prs.length} ${esc(r.label)}`, () => `<ul class="list">${prs.slice(0, 6).map(prItem).join('')}</ul>`, null) : '';
  const recC = card('rec', 'Zuletzt erfasst', '', () => `<ul class="list">${D.sessions.slice(prs.length > 5 ? -7 : -6).reverse().map(s => logRow(s)).join('')}</ul>`, null);
  return hero + page(html + recordWall() + `<div class="g2">${prC}${recC}</div>`);
};
VIEWS.uebersicht = VIEWS.heute;

function prText(p) {
  const t = typeById(p.t);
  if (p.kind === 'e1') return { what: exById(p.ex).name, val: `${fmtA(p.val, 1)} kg`, sub: 'geschätztes 1RM', dv: `${fmtS(p.val - p.prev, 1)} kg` };
  if (p.kind === 'reps') return { what: exById(p.ex).name, val: `${p.val} Wdh.`, dv: `+${p.val - p.prev}` };
  if (p.kind === 'long') return { what: `${t.name}: längste Einheit`, val: distFmt(t, p.val), dv: `+${distFmt(t, p.val - p.prev)}` };
  if (p.kind === 'score') return { what: t.name, val: `${p.txt} Runden`, dv: `+${fmtA((p.val - p.prev) * wodReps(t), 0)} Wdh.` };
  return { what: `${t.name}: schnellste ab ${p.kind === 'f5' ? 5 : 10} km`, val: fmtDur(p.val) + ' /km', dv: `${fmtDur(p.prev - p.val)} schneller` };
}
function prItem(p) {
  const t = typeById(p.t), x = prText(p);
  return `<li><button type="button" class="row" data-act="edit" data-id="${esc(p.sid)}">${avatar(t)}<span class="rm"><b>${esc(x.what)}</b><span class="muted">${esc(fDay(p.d))}${x.sub ? '\u00a0· ' + x.sub.replace(' ', '\u00a0') : ''}</span></span><span class="rv"><b>${esc(x.val)}</b><span class="dl up">${esc(x.dv)}</span></span></button></li>`;
}
function logRow(s) {
  const t = typeById(s.t), mb = sessionMetaBits(s), d = durMin(s); let ln = sessionLine(s);
  if (!mb.length && d != null) { mb.push(fmtHM(d)); ln = ln.split(' · ').filter(x => x !== fmtHM(d)).join(' · '); } // reine Dauer steht rechts als Wert
  return `<li><button type="button" class="row" data-act="edit" data-id="${esc(s.id)}"><span class="dd"><b>${pd(s.d).getDate()}</b><span>${WD[pd(s.d).getDay()]}</span></span>${avatar(t)}`
    + `<span class="rm"><b>${esc(t.name)}</b>${ln ? `<span class="muted">${esc(dots(ln))}</span>` : ''}</span>${metaHTML(mb)}</button></li>`;
}
function metaHTML(mb) {
  return `<span class="rv">${mb.length ? `<b>${esc(mb[0])}</b>${mb.length > 1 ? `<span>${esc(mb.slice(1).join(' · '))}</span>` : ''}` : ''}</span>`;
}

// ===== Trainingsart im Detail =====
const sideFit = (W, H) => W > H * 1.15 ? { cx: W * .665 } : null; // Scheiben weiter rechts, links steht die Zahl
function vArt(id) {
  const t = S.settings.types.find(x => x.id === id);
  const D = getData(), r = periodRange(S.period, D);
  if (!t) return emptyStage({ id: 'art0', scene: 'sleeve', tint: 'cx', items: [] }, 'Diese Trainingsart gibt es nicht mehr.', '', `<button type="button" class="btn" data-act="go" data-v="heute">Zu Heute</button>`);
  const all = D.sessions.filter(s => s.t === id), ses = inR(all, r), prev = r.prev ? inR(all, r.prev) : null;
  const st = sessStats(ses), pst = prev ? sessStats(prev) : null, withMin = ses.filter(s => durMin(s) != null);
  const last = all[all.length - 1], C = colorOf(t);
  const wodTxt = t.kind === 'score' && t.wod && wodReps(t) > 1 ? t.wod.mv.map(m => m[1] + ' ' + m[0]).join(' · ') + (t.wod.cap ? ` · ${t.wod.cap} min AMRAP` : '') : '';
  const stats = [['Einheiten', String(st.n)], ['pro Woche', fmtA(st.n / r.weeks, 1)]];
  if (st.hasMin) stats.push(['Trainingszeit', fmtHM(st.min)], ['Ø Dauer', fmtHM(st.min / withMin.length)]);
  if (last) stats.push(['Zuletzt', esc(relDay(last.d))]);
  let bigH, h1, lab;
  const scored = t.kind === 'score' ? all.filter(s => hasScore(s)) : [];
  if (t.kind === 'score' && scored.length) {
    const best = scored.reduce((b, s) => scoreVal(t, s) > scoreVal(t, b) ? s : b), lastS = scored[scored.length - 1];
    lab = 'Bestwert'; bigH = roll(scoreFmt(best), 'Runden');
    h1 = scored.length === 1 ? 'Dein erster gewerteter Versuch.' : best === lastS ? 'Neue Bestleistung beim letzten Versuch.' : `Zuletzt ${scoreFmt(lastS)} Runden am ${fDate(lastS.d)}.`;
    stats.unshift(['Bestwert am', fDate(best.d)]);
    if (wodReps(t) > 1) stats.splice(1, 0, ['Wiederholungen', fmtA(scoreReps(t, best), 0)]);
  } else {
    lab = r.kopf; bigH = roll(String(st.n), st.n === 1 ? 'Einheit' : 'Einheiten'); stats.shift();
    h1 = !all.length ? 'Noch keine Einheit erfasst.' : pst && pst.n ? (pctTxt(st.n, pst.n) ? sentence(`${pctTxt(st.n, pst.n)} als ${r.prevLabel}`.replace(/^./, c => c.toUpperCase())) : `So oft wie ${r.prevLabel}.`) : `Ø ${fmtA(st.n / r.weeks, 1)} pro Woche.`;
    const pwI = stats.findIndex(x => x[0] === 'pro Woche'); if (!(pst && pst.n) && pwI >= 0) stats.splice(pwI, 1);
  }
  // auf der Hülse liegen die letzten Einheiten dieser Art
  const items = fitPlates(all.slice(-7).map(s => plateOf(s, fDate(s.d) + (hasScore(s) || !durMin(s) || s.km ? '' : ' ' + t.name))));
  const hero = heroStage({
    cls: 'a', spec: { id: 'art-' + id, scene: 'sleeve', tint: slotKey(t), items, alt: altBar(items), fit: sideFit, onTap: p => { if (p && p.sid) openEdit(p.sid); } },
    kickH: `${avatar(t)}<b>${esc(t.name)}</b><span>${esc(lab)}${t.arch ? ' · archiviert' : ''}</span>`, num: true, titleH: bigH, sub: h1, note: wodTxt, right: periodSeg(r),
    dock: [['ds', mstats(stats)], ['db', `<div class="btns"><button type="button" class="btn" data-act="new" data-v="${esc(t.id)}" style="background:${floodOf(t)};color:${inkOn(t.slot)}">${ic('plus')}${esc(t.name)} erfassen</button>${t.kind === 'strength' ? `<a class="btn ghost" href="#kraft">Auswertung</a>` : t.kind === 'distance' ? `<a class="btn ghost" href="#ausdauer" data-act="end" data-v="${esc(t.id)}">Auswertung</a>` : ''}</div>`]],
  });
  if (!all.length) return hero;
  let html = '';
  const x0 = dnum(r.effStart), x1 = dnum(r.end);
  if (t.kind === 'score' && scored.length) {
    const sp = inR(scored, r);
    let run = -1; const prPts = [];
    for (const s of scored) { const v = scoreVal(t, s); if (v > run) { run = v; } if (s.d >= r.start) prPts.push({ x: dnum(s.d), y: run }); }
    const withPR = scored.length >= 3;
    const series = [...(withPR ? [{ name: 'Bestwert', color: 'var(--ink3)', line: true, step: true, width: 2, dash: true, pts: prPts, dim: true }] : []), { name: 'Runden', color: C, line: true, area: true, dots: true, r: 6, end: true, pts: sp.map(s => ({ x: dnum(s.d), y: scoreVal(t, s), lab: scoreFmt(s), tip: tipRow(C, scoreFmt(s) + ' Runden', (wodReps(t) > 1 ? fmtA(scoreReps(t, s), 0) + ' Wdh.' : '') + (durMin(s) ? ' · ' + fmtHM(durMin(s)) : ''), true) })) }];
    html += '<div class="stack">' + card('score', 'Runden pro Versuch', legend([{ name: 'Runden' + (wodReps(t) > 1 ? ' (angefangene Runde anteilig)' : ''), color: C, line: true }, ...(withPR ? [{ name: 'Bestwert bis dahin', color: 'var(--ink3)', line: true }] : [])]), () => sp.length ? fig('f-score', 300, (el, W, H) => timeChart(el, W, H, { x0, x1, series, num: true, intY: true, yFmt: v => fmtA(v, 1), endFmt: p => p.lab, hover: 'x', title: x => fDayY(fromDnum(x)) })) : '<p class="muted pad">Kein Versuch mit Runden im Zeitraum.</p>',
      { head: ['Datum', 'Runden', 'Wiederholungen', 'Dauer'], num: [0, 1, 1, 1], rows: sp.slice().reverse().map(s => [fDateY(s.d), scoreFmt(s), fmtA(scoreReps(t, s), 0), durMin(s) ? fmtHM(durMin(s)) : '–']) }) + '</div>';
  }
  const bks = buckets(r), monthly = dayDiff(r.effStart, r.end) > 400, hrs = S.wkMetric === 'h' && st.hasMin;
  const parts = bks.map(b => inBk(ses, b).map(s => ({ j: 0, v: hrs ? (durMin(s) || 0) / 60 : 1 }))), vals = parts.map(p => [sum(p, x => x.v)]);
  const wkC = card('awk', `${hrs ? 'Stunden' : 'Einheiten'} pro ${monthly ? 'Monat' : 'Woche'}`, st.hasMin ? `<div class="cn">${metricSeg(hrs)}</div>` : '', () => fig('f-awk', 250, (el, W, H) => barChart(el, W, H, { bks, cats: [{ k: 'x', name: t.name, color: C }], vals, parts, int: !hrs, yFmt: v => hrs ? fmtA(v, 1) + ' h' : fmtA(v, 1), title: bkTitle(bks, monthly) })),
    { head: [monthly ? 'Monat' : 'Woche ab', hrs ? 'Stunden' : 'Einheiten'], num: [0, 1], rows: bks.map((b, i) => [monthly ? fMonth(b.a) : fDateY(b.a), hrs ? fmtA(vals[i][0], 1) : String(vals[i][0])]).reverse() });
  const wdc = Array(7).fill(0); for (const s of ses) wdc[(pd(s.d).getDay() + 6) % 7]++;
  const wdC = card('awd', 'Wochentage', `Wann du ${esc(t.name)} machst, ${esc(r.label)}`, () => hbars(['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'].map((d, i) => ({ name: d, color: C, v: wdc[i], html: `<b>${wdc[i]}</b>`, label: '' })), { disc: Math.max(...wdc) <= 40, max: 16 }), null);
  html += `<div class="g2">${wkC}${wdC}</div>`;
  return hero + page(html + `<section id="card-alist" aria-label="Einträge"><div class="sec-h"><h2>Trainingsbuch</h2><span class="muted">${all.length} ${all.length === 1 ? 'Eintrag' : 'Einträge'}</span></div>${lbBuch(all.slice().reverse().map(s => ({ d: s.d, s })), { f: t.id, lim: 60, art: true })}</section>`);
}

// ===== Kraft =====
function setsOf(D, exId) {
  const ex = exById(exId), out = [];
  for (const s of D.sessions) if (Array.isArray(s.ex)) for (const x of s.ex) if (x.e === exId) {
    const bw = ex.bw ? D.bwAt(s.d) : 0;
    for (const st of x.s || []) if (+st[1] > 0) out.push({ d: s.d, kg: (+st[0] || 0) + (bw || 0), ext: +st[0] || 0, r: +st[1], sid: s.id });
  }
  return out;
}
// Scheibenliste in kg -> Bühnenobjekte in Wettkampffarben
const stagePlates = list => { const n = {}; return list.map(w => { const [c, t, d] = DISC[w]; n[w] = (n[w] || 0) + 1; return { key: w + '-' + n[w], kg: w, c, t, d, small: d < 450 ? 1 : 0, l: d === 450 ? { kg: fmtA(w, 2) + ' KG' } : null }; }); };
// die große Zahl steht auf der Stange: folgt der Projektion der 3D-Kamera
const pinToBar = (x, y, gx, gw, z) => {
  const el = $('#view [data-onbar]'), s = Stage.slot; if (!el || !s) return; const wide = window.innerWidth > 760 && window.innerHeight >= 500, k = wide ? Math.round(gw) : 0;
  if (el._k !== k) { el._k = k; const b = $('.big', el); b.style.fontSize = ''; const w = b.offsetWidth / (gw - 56); if (wide && w > 1) b.style.fontSize = (parseFloat(getComputedStyle(b).fontSize) / w).toFixed(1) + 'px'; }
  el.style.transform = wide ? `translate3d(${(gx - s.offsetWidth / 2).toFixed(1)}px,${(y + s.offsetTop).toFixed(1)}px,0) translateY(-100%)${z < 1 ? ` scale(${z.toFixed(4)})` : ''}` : '';
};
VIEWS.kraft = () => {
  const D = getData(), r = periodRange(S.period, D);
  const strAll = D.sessions.filter(s => typeById(s.t).kind === 'strength');
  const strType = S.settings.types.find(t => t.kind === 'strength' && !t.arch) || typeById('kraft');
  const newBtn = txt => `<button type="button" class="btn" data-act="new" data-v="${esc(strType.id)}">${ic('plus')}${txt}</button>`;
  if (!strAll.length) return emptyStage({ id: 'kraft0', scene: 'sleeve', tint: 'c0', items: ghosts(3, 54), onTap: () => openNew(strType.id) }, 'Noch keine Krafteinheiten.', 'Logge dein Gym-Training, gern nur mit Datum und Dauer. Mit Übungen und Sätzen kommen e1RM-Verläufe, Rekorde und die Muskel-Balance dazu.', newBtn('Krafttraining erfassen'), 'Kraft · ' + rngTxt(r), periodSeg(r));
  const strP = inR(strAll, r), strPrev = r.prev ? inR(strAll, r.prev) : null;
  const sst = sessStats(strP), spst = strPrev ? sessStats(strPrev) : null;
  const kb = buckets(r), kMonthly = dayDiff(r.effStart, r.end) > 400, detN = strP.filter(s => s._sets).length, mixed = detN > 0 && detN < strP.length;
  const kParts = kb.map(b => inBk(strP, b).map(s => ({ j: mixed && !s._sets ? 1 : 0, v: 1 })).sort((x, y) => x.j - y.j));
  const kCats = mixed ? [{ k: 'd', name: 'mit Übungen', color: 'var(--c0)' }, { k: 'o', name: 'nur Dauer', color: 'color-mix(in srgb,var(--c0) 42%,var(--card3))' }] : [{ k: 'a', name: 'Krafteinheiten', color: 'var(--c0)' }];
  const kVals = kParts.map(p => kCats.map((_, j) => p.filter(x => x.j === j).length));
  const sesC = card('kses', `Krafteinheiten pro ${kMonthly ? 'Monat' : 'Woche'}`, mixed ? legend(kCats) : '', () => fig('f-kses', 240, (el, W, H) => barChart(el, W, H, {
    bks: kb, cats: kCats, vals: kVals, parts: kParts, yFmt: v => fmtA(v, 1), int: true, title: bkTitle(kb, kMonthly),
  })), { head: [kMonthly ? 'Monat' : 'Woche ab', ...kCats.map(c => c.name)], num: [0, ...kCats.map(() => 1)], rows: kb.map((b, i) => [kMonthly ? fMonth(b.a) : fDateY(b.a), ...kVals[i].map(String)]).reverse() });
  const ids = Object.keys(D.exRecs);
  if (!ids.length) {
    const h1 = strP.length ? `Ø ${fmt(strP.length / r.weeks, 1)} Krafteinheiten pro Woche ${r.label}.` : `Keine Krafteinheit ${r.label}.`;
    const ks = [sst.hasMin ? ['Trainingszeit', fmtHM(sst.min)] : null, sst.hasMin ? ['Ø Dauer', fmtHM(sst.min / strP.filter(s => durMin(s) != null).length)] : null, strAll.length ? ['Zuletzt', esc(relDay(strAll[strAll.length - 1].d))] : null];
    const items = fitPlates(strAll.slice(-6).map(s => plateOf(s, fDate(s.d) + ' Kraft')));
    const recC = card('krec', 'Letzte Krafteinheiten', '', () => `<ul class="list">${strAll.slice(-8).reverse().map(logRow).join('')}</ul>`, null);
    return heroStage({
      cls: 'a', spec: { id: 'kraft1', scene: 'sleeve', tint: 'c0', items, alt: altBar(items), fit: sideFit, onTap: p => { if (p && p.sid) openEdit(p.sid); } },
      kick: 'Kraft · ' + rngTxt(r), num: true, titleH: roll(String(strP.length), strP.length === 1 ? 'Einheit' : 'Einheiten'), sub: h1, dl: spst ? deltaHTML({ v: strP.length - spst.n, good: true, vs: 'vs. davor' }) : '', right: periodSeg(r),
      dock: [['ds', mstats(ks)], ['db', `<p class="bbcap">Mit Übungen und Sätzen kommen hier e1RM-Verläufe, Rekorde und die Muskel-Balance dazu.</p><div class="btns">${newBtn('Mit Übungen erfassen')}</div>`]],
    }) + page(`<div class="g2">${sesC}${recC}</div>`);
  }
  const cnt = id => D.exRecs[id].filter(x => x.d >= r.start && x.d <= r.end).length;
  ids.sort((a, b) => cnt(b) - cnt(a) || D.exRecs[b].length - D.exRecs[a].length);
  if (!S.selEx || !D.exRecs[S.selEx]) S.selEx = ids[0];
  const id = S.selEx, ex = exById(id), recs = D.exRecs[id], metric = D.exMetric[id];
  const inP = recs.filter(x => x.d >= r.start && x.d <= r.end), before = recs.filter(x => x.d < r.start);
  const rel = S.relBW && metric === 'e1' && D.weights.length;
  const val = x => metric === 'e1' ? (rel ? x.e1 / D.bwAt(x.d) : x.e1) : x.maxR;
  const vF = v => metric === 'e1' ? (rel ? fmtA(v, 2) + ' × KG' : fmtA(v, 1) + ' kg') : fmt(v) + ' Wdh.';
  const bestOf = l => l.reduce((b, x) => (val(x) != null && (b == null || val(x) > val(b))) ? x : b, null);
  const bP = bestOf(inP), bB = bestOf(before), bAll = bestOf(recs);
  let h1, dl = '';
  if (!bP) h1 = `Keine Einheit ${r.label}.`;
  else if (bB) { const p = pct(val(bP), val(bB)); h1 = Math.abs(p) < 0.5 ? 'Auf Höhe deines alten Bestwerts.' : p > 0 ? 'Stärker als je zuvor.' : `Unter deinem Bestwert vom ${fDate(bB.d)}.`; dl = deltaHTML({ v: p, d: 1, unit: '%', good: true, vs: 'vs. Bestwert davor' }); }
  else if (inP.length >= 2 && val(inP[0]) != null) { const p = pct(val(bP), val(inP[0])); h1 = Math.abs(p) < 0.5 ? `Stabil seit dem ${fDate(inP[0].d)}.` : p > 0 ? `Steigend seit dem ${fDate(inP[0].d)}.` : `Gesunken seit dem ${fDate(inP[0].d)}.`; dl = deltaHTML({ v: p, d: 1, unit: '%', good: true, vs: 'seit erster Einheit' }); }
  else h1 = 'Erste Einheit dieser Übung im Zeitraum.';
  const chips = ids.map(x => chip('ex', x, exById(x).name, x === id, null, cnt(x) || null)).join('');
  const relT = metric === 'e1' && D.weights.length ? `<div class="seg sm" role="group" aria-label="Einheit">${[['0', 'kg'], ['1', '× Körpergewicht']].map(([k, l]) => `<button type="button" data-act="rel" data-v="${k}" aria-pressed="${(rel ? '1' : '0') === k}">${l}</button>`).join('')}</div>` : '';
  const last = recs[recs.length - 1];
  const exStats = [];
  if (last && last.top) exStats.push(['Letzter Top-Satz', ex.bw && !last.top.ext ? `KG × ${last.top.r}` : `${ex.bw ? '+' : ''}${fmtA(last.top.ext, 2)}<small> kg</small> × ${last.top.r}`]);
  if (bAll && (!bP || val(bAll) > val(bP) + 1e-9)) exStats.push([`Bestwert ${fDate(bAll.d)}`, esc(vF(val(bAll)))]);
  if (metric === 'e1' && !rel && bP && D.weights.length) exStats.push(['× Körpergewicht', fmtA(bP.e1 / D.bwAt(bP.d), 2)]);
  if (inP.length) exStats.push(['Sätze', `${sum(inP, x => x.sets)}<small> in ${inP.length} Einh.</small>`]);
  const labl = `${esc(ex.name)} · ${metric === 'e1' ? (rel ? 'relativ zum Körpergewicht' : 'geschätztes 1RM') : 'max. Wiederholungen'}`;
  const bigN = bP ? roll(vF(val(bP)).replace(/ (kg|Wdh\.|× KG)$/, ''), metric === 'e1' ? (rel ? '× KG' : 'kg') : 'Wdh.') : '–';
  const dock = [['dx', `<div class="chips scroll" role="group" aria-label="Übung">${chips}</div>`], ['ds', mstats(exStats)]];
  let hero;
  if (ex.bar && last && last.top && !ex.bw) {
    // Langhantel: beidseitig beladen mit dem letzten Top-Satz, die Zahl steht zwischen den Scheiben
    const b = loadBar(last.top.kg), cap = b.disc.length ? `Letzter Top-Satz, pro Seite ${b.disc.map(p => fmtA(p, 2)).join(' + ')} kg${b.rest ? `, Rest ${fmtA(b.rest, 2)} kg` : ''}` : 'Letzter Top-Satz: leere 20-kg-Stange';
    hero = heroStage({
      cls: 'k', spec: { id: 'kraft-' + id, scene: 'full', gold: recs.length > 1 && bAll === last, tint: b.disc.length ? DISC[b.disc[0]][0].replace(/white|steel/, 'cx') : 'c0', items: stagePlates(b.disc), onShaft: pinToBar, alt: () => `<div class="bbpic wide">${barSVG(discItems(b.disc))}</div>` },
      kick: 'Kraft · ' + rngTxt(r), title: h1, sub: cap, dl, right: periodSeg(r), dock,
      mid: `<div class="onbar" data-onbar><span class="klabel">${labl}</span><div class="big">${bigN}</div></div>`,
    });
  } else {
    // alle anderen Übungen: das Zusatz- oder Gerätegewicht als Scheiben auf einer Ladehülse
    const kg = last && last.top ? Math.max(0, last.top.ext) : 0, pl = loadBar(20 + kg * 2), items = stagePlates(pl.disc);
    const cap = kg ? `Letzter Top-Satz als Scheiben: ${pl.disc.map(p => fmtA(p, 2)).join(' + ')} kg${pl.rest ? `, Rest ${fmtA(pl.rest, 2)} kg` : ''}` : ex.bw ? 'Leere Hülse: reines Körpergewicht' : '';
    hero = heroStage({
      cls: 'a', spec: { id: 'kraft-' + id, scene: 'sleeve', tint: items[0] ? items[0].c.replace(/white|steel/, 'cx') : 'c0', items, lock: items.length > 0, fit: sideFit, alt: () => `<div class="bbpic">${barSVG(discItems(pl.disc), { box: '1560 -20 660 510' })}</div>` },
      kickH: `<b>${esc(ex.name)}</b><span>${metric === 'e1' ? (rel ? 'relativ zum Körpergewicht' : 'geschätztes 1RM') : 'max. Wiederholungen'}</span>`, num: true, titleH: bigN, sub: h1, dl, note: cap, right: periodSeg(r), dock,
    });
  }
  // Verlauf
  const topPts = metric === 'e1' ? recs.map(x => ({ x: dnum(x.d), y: x.top ? (rel ? x.top.kg / D.bwAt(x.d) : x.top.kg) : null, })) : [];
  const x0 = dnum(r.effStart), x1 = dnum(r.end);
  const titel = metric === 'e1' ? (rel ? 'e1RM relativ zum Körpergewicht' : 'e1RM-Verlauf') : 'Maximale Wiederholungen', e1Note = metric === 'e1' ? `e1RM nach Epley aus dem besten Satz bis 12 Wiederholungen${ex.bw ? ', inklusive Körpergewicht' : ''}.` : '';
  const e1Tab = { head: ['Datum', metric === 'e1' ? 'e1RM' : 'max. Wdh.', 'Top-Satz', 'Sätze', 'Volumen'], num: [0, 1, 0, 1, 1], rows: inP.slice().reverse().map(x => [tagTab(x.d), vF(val(x)), x.top ? `${fmtA(x.top.ext, 2)}\u00a0kg\u00a0×\u00a0${x.top.r}` : '–', String(x.sets), fmtA(x.vol, 0) + ' kg']) };
  const mainC = S.tables.e1 ? card('e1', titel, (e1Note ? `<div class="note">${e1Note}</div>` : '') + (relT ? `<div class="cn">${relT}</div>` : ''), () => '', e1Tab) : rackKarte({
    key: id + metric, id, name: ex.name, plan: metric === 'e1', kg0: ex.bw && metric === 'e1' && last ? D.bwAt(last.d) || 0 : 0,
    rm: Object.fromEntries(metric === 'e1' ? GS_R.map(n => [n, setsOf(D, id).filter(z => z.r >= n).reduce((q, z) => !q || z.kg > q.kg ? z : q, null)]).filter(x => x[1]) : []), titel, note: e1Note, rel: relT, x0, x1, bar: ex.bar && !ex.bw && metric === 'e1', ganz: metric !== 'e1', unit: metric === 'e1' ? (rel ? '× KG' : 'kg') : 'Wdh.',
    leg: `<div class="lg"><span><i class="lk"></i>${metric === 'e1' ? (rel ? 'e1RM relativ' : 'e1RM') : 'max. Wdh.'}</span>${topPts.length ? '<span><i class="sq" style="background:var(--cx)"></i>Top-Satz (Last)</span>' : ''}</div>`,
    num: v => metric === 'e1' ? fmtA(v, rel ? 2 : 1) : fmt(v), roh: v => rel ? nf(2).format(v) : fmt(v, 0),
    tops: topPts.filter(p => p.y != null && p.x >= x0 && p.x <= x1),
    pts: inP.filter(x => val(x) != null).map(x => {
      const vor = recs.filter(y => y.d < x.d && val(y) != null), alt = vor.length ? Math.max(...vor.map(val)) : null, w = val(x), rec = alt != null && w > alt + 1e-9, dt = pd(x.d), tag = `${dt.getDate()}. ${MONL[dt.getMonth()]}${x.d.slice(0, 4) !== today().slice(0, 4) ? ' ' + x.d.slice(0, 4) : ''}`, pl = metric === 'e1' ? loadBar(x.e1) : null, auf = pl ? 20 + 2 * sum(pl.disc) : 0;
      const saetze = `${x.sets} ${x.sets === 1 ? 'Satz' : 'Sätze'}${x.vol ? `, ${fmtA(x.vol / 1000, 2)}\u00a0t` : ''}`;
      const wort = t => alt == null ? `Erster Wert am ${t}` : rec ? `Rekord am ${t}` : t;
      return { x: dnum(x.d), y: w, d: x.d, kg: x.e1, rec, l1: wort(tag), k1: wort(alt != null && !rec ? tag : fDate(x.d)),
        r1: metric !== 'e1' || !x.top ? '' : ex.bw && !x.top.ext ? `KG × ${x.top.r}` : `${ex.bw ? '+' : ''}${fmtA(x.top.ext, 2)}\u00a0kg × ${x.top.r}`,
        l2: ex.bar && !ex.bw && pl ? (pl.disc.length ? `Auf der Stange ${fmtA(auf, 2)}\u00a0kg: je Seite ${pl.disc.map(q => fmtA(q, 2)).join(' + ')}` : 'Leere 20-kg-Stange') : saetze,
        r2: [rec ? `${vF(w - alt)} über dem alten Bestwert` : alt == null || !bAll ? '' : `${fmt(w / val(bAll) * 100)}\u00a0% vom Bestwert`, ex.bar && !ex.bw && pl ? saetze : ''].filter(Boolean).join(', ') };
    }) });
  // Rekorde
  const sets = setsOf(D, id);
  const rmAll = GS_R.filter(n => n !== 2).map(n => { const c = sets.filter(z => z.r >= n); if (!c.length) return null; const b = c.reduce((q, z) => z.kg > q.kg ? z : q); return [n, b]; }).filter(Boolean);
  const rm = rmAll.filter((x, i) => !rmAll[i + 1] || rmAll[i + 1][1] !== x[1]);
  const recC = S.tables.e1 && metric === 'e1' && rm.length ? card('rm', 'Rekorde', 'Schwerste Last mit mindestens so vielen Wiederholungen', () => `<div class="recs">${rm.map(([n, b]) => `<div class="rec"><span class="rl">≥ ${n} Wdh.</span><span class="rn">${fmtA(b.ext, 2)}${ex.bw ? '+' : ''}<small> kg</small></span><span class="rs">× ${b.r} · ${fDate(b.d)}</span></div>`).join('')}</div>`, null) : '';
  // Volumen
  const strS = inR(D.sessions, r).filter(s => typeById(s.t).kind === 'strength');
  const tParts = kb.map(b => inBk(strS, b).filter(s => s._vol > 0).map(s => ({ j: 0, v: s._vol / 1000 }))), tVals = tParts.map(p => [sum(p, x => x.v)]);
  const tonC = card('ton', kMonthly ? 'Volumen pro Monat' : 'Volumen pro Woche', 'Last × Wiederholungen aller erfassten Sätze, in Tonnen', () => fig('f-ton', 240, (el, W, H) => barChart(el, W, H, {
    bks: kb, cats: [{ k: 'v', name: 'Volumen', color: 'var(--c0)' }], vals: tVals, parts: tParts, yFmt: v => fmtA(v, 1) + ' t', title: bkTitle(kb, kMonthly),
  })), { head: [kMonthly ? 'Monat' : 'Woche ab', 'Volumen (t)'], num: [0, 1], rows: kb.map((b, i) => [kMonthly ? fMonth(b.a) : fDateY(b.a), fmtA(tVals[i][0], 2)]).reverse() });
  // Muskel-Balance: Wandkarte
  const grpC = wandKarte(D, r);
  // Übungstabelle
  const exRows = ids.filter(x => cnt(x)).map(x => {
    const rr = D.exRecs[x], p = rr.filter(y => y.d >= r.start && y.d <= r.end), bf = rr.filter(y => y.d < r.start), m = D.exMetric[x];
    const v = y => m === 'e1' ? y.e1 : y.maxR, bp = Math.max(...p.map(v).filter(z => z != null)), bb = bf.length ? Math.max(...bf.map(v).filter(z => z != null)) : null;
    const eX = exById(x), bx = p.find(y => v(y) === bp) || p[p.length - 1], zus = bx.top ? Math.max(0, bx.top.ext) : 0, dp = bb && isFinite(bb) ? pct(bp, bb) : null;
    return { x, n: p.length, best: m === 'e1' ? fmtA(bp, 1) + ' kg' : bp + ' Wdh.',
      baum: { id: x, name: eX.name, n: p.length, wert: m === 'e1' ? fmtA(bp, 1) : String(bp), einheit: m === 'e1' ? 'kg' : 'Wdh.', delta: dp == null ? '<span>neu dabei</span>' : `<span>${dp > .05 ? '▲ ' : dp < -.05 ? '▼ ' : ''}${fmtS(dp, 1)}\u00a0%<span class="lang"> zum alten Bestwert</span></span>`, dt: dp == null ? 'neu im Zeitraum' : `${fmtS(dp, 1)} % gegenüber dem Bestwert davor`, disc: m === 'e1' && eX.bar && !eX.bw ? loadBar(bp).disc : zus ? loadBar(20 + zus * 2).disc : [], vals: p.map(v) }, d: bb && isFinite(bb) ? fmtS(pct(bp, bb), 1) + ' %' : 'neu', last: fDate(p[p.length - 1].d), sp: spark(p.map(v), 'var(--c0)') };
  });
  const exC = !exRows.length ? '' : !S.tables.exs ? baumKarte(exRows.map(e => e.baum), id) : card('exs', 'Übungen im Zeitraum', 'Bestwert und Veränderung gegenüber dem Bestwert vor dem Zeitraum', () => '', { html: () => `<div class="scroll"><table class="click"><thead><tr><th>Übung</th><th class="c-sp">Verlauf</th><th class="num">Bestwert</th><th class="num">Δ davor</th></tr></thead><tbody>${exRows.map(e => `<tr data-act="ex" data-v="${esc(e.x)}" tabindex="0"><td><b>${esc(exById(e.x).name)}</b></td><td class="c-sp" style="width:96px">${e.sp}</td><td class="num nowrap"><b>${e.best}</b></td><td class="num nowrap">${e.d}</td></tr>`).join('')}</tbody></table></div>` });
  return hero + page(`${mainC}${recC}${exC}${grpC}<div class="g2">${sesC}${tonC}</div>`);
};

// ===== Ausdauer =====
const isPool = t => t.pace === 'min100' || typeIcon(t) === 'swim' || /schwimm|swim/i.test(t.name);
VIEWS.ausdauer = () => {
  const D = getData(), r = periodRange(S.period, D);
  const types = S.settings.types.filter(t => t.kind === 'distance' && D.sessions.some(s => s.t === t.id));
  if (!types.length) return emptyStage({ id: 'aus0', scene: 'track', tint: 'c1' }, 'Noch keine Einheiten.', 'Erfasse einen Lauf, eine Radfahrt oder Schwimmeinheit, mit Distanz und Zeit oder nur mit der Dauer. Hier erscheinen dann Kilometer pro Woche, Pace-Trend, Bestzeiten und Prognosen.', `<button type="button" class="btn" data-act="new" data-v="lauf">${ic('plus')}Lauf erfassen</button>`, 'Ausdauer · ' + rngTxt(r), periodSeg(r));
  const cnt = t => inR(D.sessions, r).filter(s => s.t === t.id).length;
  if (!S.selEnd || !types.find(t => t.id === S.selEnd)) S.selEnd = (types.find(t => t.id === 'lauf' && cnt(t)) || types.slice().sort((a, b) => cnt(b) - cnt(a))[0]).id;
  const t = typeById(S.selEnd), C = colorOf(t), all = D.sessions.filter(s => s.t === t.id), ses = inR(all, r), prev = r.prev ? inR(all, r.prev) : null;
  const km = sum(ses, s => s.km), pkm = prev ? sum(prev, s => s.km) : null;
  const timed = ses.filter(s => s.km > 0 && s.sec > 0), avgPace = timed.length ? paceVal(t, { km: sum(timed, s => s.km), sec: sum(timed, s => s.sec) }) : null;
  const ptimed = prev ? prev.filter(s => s.km > 0 && s.sec > 0) : [], pPace = ptimed.length ? paceVal(t, { km: sum(ptimed, s => s.km), sec: sum(ptimed, s => s.sec) }) : null;
  const longest = ses.filter(s => s.km > 0).reduce((b, s) => !b || s.km > b.km ? s : b, null);
  const mins = ses.map(durMin).filter(v => v != null), totMin = mins.length ? sum(mins) : null;
  // Gegner auf der Bahn: die in der Überschrift genannte Einheit, sonst die schnellste andere
  const allT = all.filter(s => s.km > 0 && s.sec > 0), zR = allT[allT.length - 1]; let aR = null;
  let h1;
  if (!ses.length) h1 = `${t.name}: keine Einheit ${r.label}.`;
  else if (prev && pkm) { const pt = pctTxt(km, pkm); h1 = `${distFmt(t, km)} ${r.label}, ${pt ? pt + ' als ' + r.prevLabel : 'so viel wie ' + r.prevLabel}.`; }
  else if (timed.length >= 2) {
    const a = timed[0], z = timed[timed.length - 1], pa = paceVal(t, a), pz = paceVal(t, z), diff = Math.abs(pz - pa), faster = t.pace === 'kmh' ? pz > pa : pz < pa;
    const dTxt = t.pace === 'kmh' ? fmtA(diff, 1) + ' km/h' : fmtDur(diff) + (t.pace === 'min100' ? ' min/100 m' : ' min/km'); aR = a;
    h1 = `Letzte Einheit ${paceFmt(t, pz)}, ` + ((t.pace === 'kmh' ? diff < 0.05 : diff < 1) ? `so schnell wie am ${fDate(a.d)}.` : `${dTxt} ${faster ? 'schneller' : 'langsamer'} als am ${fDate(a.d)}.`);
  }
  else if (km > 0) h1 = `Ø ${distFmt(t, km / r.weeks)} pro Woche ${r.label}.`;
  else h1 = `${ses.length} × ${t.name} ${r.label}` + (totMin ? `, ${fmtHM(totMin)}` : '') + '.';
  if (zR && !aR) aR = allT.filter(s => s !== zR).reduce((b, s) => !b || s.sec / s.km < b.sec / b.km ? s : b, null);
  // Zielzeit von der Anzeigetafel als Gegner
  const zb = S.zielB && S.zielB.t === t.id && zR ? S.zielB : null; if (zb) aR = zb;
  const chips = types.map(x => typeChip('end', x, x.id === t.id, cnt(x) || null)).join('');
  const bks = buckets(r), monthly = dayDiff(r.effStart, r.end) > 400;
  const disp = v => t.unit === 'm' ? v * 1000 : v, du = t.unit === 'm' ? 'm' : 'km';
  const vals = bks.map(b => [sum(inBk(ses, b), s => s.km)]);
  const roll4 = vals.map((_, i) => i < 3 ? null : sum(vals.slice(i - 3, i + 1), v => v[0]) / 4);
  const goal = t.id === 'lauf' && S.settings.goals.kmWeek && !monthly ? [{ y: S.settings.goals.kmWeek, label: `Ziel ${fmtA(S.settings.goals.kmWeek, 1)}` }] : [];
  const hm = ses.filter(s => s.hm > 0), hr = ses.filter(s => s.hr > 0);
  const es = [km > 0 ? ['pro Woche', esc(distFmt(t, km / r.weeks))] : null, avgPace != null ? [t.pace === 'kmh' ? 'Ø Tempo' : 'Ø Pace', esc(paceFmt(t, avgPace))] : null,
    longest ? ['Längste', esc(distFmt(t, longest.km))] : null, totMin ? ['Zeit', fmtHM(totMin)] : null, hm.length ? ['Höhenmeter', fmtA(sum(hm, s => s.hm), 0)] : null, hr.length ? ['Ø Puls', fmt(sum(hr, s => s.hr) / hr.length) + '<small> bpm</small>'] : null];
  const dls = [];
  if (pkm) dls.push(deltaHTML({ v: pct(km, pkm), unit: '%', good: true, vs: 'Distanz vs. davor' }));
  if (avgPace != null && pPace != null) dls.push(deltaHTML({ v: t.pace === 'kmh' ? avgPace - pPace : pPace - avgPace, d: t.pace === 'kmh' ? 1 : 0, unit: t.pace === 'kmh' ? 'km/h' : 's/km schneller', good: true }));
  const big = km > 0 ? roll(distFmt(t, km, false), t.unit) : roll(String(ses.length), ses.length === 1 ? 'Einheit' : 'Einheiten');
  const pool = isPool(t), lap = pool ? .1 : 1, secs = s => s.sec / s.km * lap;
  const race = zR ? { dist: pool ? 100 : 1000, a: { sec: secs(zR) }, b: aR ? { sec: secs(aR) } : null, dur: pool ? 13 : 11 } : null;
  const tag = (s, txt, b) => s ? `<div class="tagx${b ? ' b' : ''}" data-tag${b ? '' : ` style="--tg:var(--${slotKey(t)})"`}><span><i>${txt}</i><b>${esc(paceFmt(t, paceVal(t, s)))}</b></span></div>` : '';
  const rep = calm() ? '' : `<button type="button" class="icon-btn replay" data-act="replay" aria-label="${pool ? '100' : '1000'} Meter noch einmal abspielen" title="Noch einmal">${ic('repeat')}</button>`;
  const html = heroStage({ cls: 'a', num: true, kickH: `${avatar(t)}<b>${esc(t.name)}</b><span>${esc(r.kopf)}</span>`, titleH: big, sub: h1, dl: dls.join(''), right: periodSeg(r),
    spec: { id: 'aus-' + t.id + (zR ? zR.id : '') + (zb ? 'z' + Math.round(zb.sec / zb.km) : ''), scene: pool ? 'pool' : 'track', tint: slotKey(t), race, alt: () => fieldSVG(pool, `var(--${slotKey(t)})`), onTap: () => Stage.replay() },
    inner: race ? tag(zR, 'Zuletzt ' + fDate(zR.d)) + (aR ? tag(aR, zb ? zb.l || 'Ziel ' + zb.n : fDate(aR.d), 1) : '') : '', dock: [['dx', `<div class="chips scroll">${chips}</div>${race ? rep : ''}`], ['ds', mstats(es)]] });
  // Umfang pro Woche
  const hasRoll = !monthly && roll4.some(v => v != null);
  const hParts = bks.map(b => inBk(ses, b).map(s => ({ j: 0, v: (durMin(s) || 0) / 60 })));
  const unitT = monthly ? 'Monat' : 'Woche';
  const volZ = km > 0, volH = `${!volZ ? 'Stunden' : t.unit === 'm' ? 'Meter' : 'Kilometer'} pro ${unitT}`;
  const volT = volZ ? { head: [monthly ? 'Monat' : 'Woche ab', du, 'Einheiten'], num: [0, 1, 1], rows: bks.map((b, i) => [monthly ? fMonth(b.a) : fDateY(b.a), fmtA(disp(vals[i][0]), t.unit === 'm' ? 0 : 2), String(inBk(ses, b).length)]).reverse() }
    : { head: [monthly ? 'Monat' : 'Woche ab', 'Stunden'], num: [0, 1], rows: bks.map((b, i) => [monthly ? fMonth(b.a) : fDateY(b.a), fmtA(sum(hParts[i], x => x.v), 1)]).reverse() };
  const volE = volZ ? (t.unit === 'm' ? 'm' : 'km') : 'h', volF = v => fmtA(v, volE === 'm' ? 0 : 1) + '\u202f' + volE;
  const volC = S.tables.ekm ? card('ekm', volH, '', () => '', volT) : geradeKarte({
    t, titel: volH, bks, monthly, L: bks.map(b => inBk(ses, b)), wert: volZ ? s => disp(s.km || 0) : s => (durMin(s) || 0) / 60, vals: volZ ? vals.map(v => disp(v[0])) : hParts.map(p => sum(p, x => x.v)),
    roll: volZ && hasRoll ? roll4.map(v => v == null ? null : disp(v)) : null, ziel: volZ && goal[0] ? goal[0] : null, yFmt: volF, eh: volE,
    achse: (v, eng) => eng ? fmtA(v, volE === 'm' ? 0 : 1) : volF(v), txt: volZ ? s => distFmt(t, s.km) : s => fmtHM(durMin(s) || 0),
    tip: s => (s.km > 0 && s.sec > 0 ? ' · ' + paceFmt(t, paceVal(t, s)) : ''),
  });
  // Pace je Einheit mit Trend
  const pp = timed.map(s => ({ x: dnum(s.d), y: paceVal(t, s), s }));
  const lr = linreg(pp.map(p => [p.x, p.y]));
  const x0 = dnum(r.effStart), x1 = dnum(r.end);
  const trend = lr && pp.length >= 4 ? [{ x: pp[0].x, y: lr.m * pp[0].x + lr.b }, { x: pp[pp.length - 1].x, y: lr.m * pp[pp.length - 1].x + lr.b }] : null;
  const foto = timed.length && t.pace === 'minkm' && !pool;
  const paceC = foto && S.zf !== 'verlauf' && !S.tables.pace ? zielFoto(t, timed) : timed.length ? card('pace', t.pace === 'kmh' ? 'Tempo je Einheit' : 'Pace je Einheit', (foto && !S.tables.pace ? `<div class="cn">${zfSeg('verlauf')}</div>` : '') + legend([{ name: paceUnit(t), color: C }, ...(trend ? [{ name: 'Trend', color: 'var(--ink)', line: true }] : [])]) + (t.pace !== 'kmh' ? '<div class="note">Schneller ist oben.</div>' : ''), () => fig('f-pace', 260, (el, W, H) => timeChart(el, W, H, {
    x0, x1, invert: t.pace !== 'kmh', hover: 'xy', yFmt: v => t.pace === 'kmh' ? fmtA(v, 1) : fmtDur(v),
    series: [...(trend ? [{ name: 'Trend', color: 'var(--ink)', line: true, smooth: false, width: 2.5, dash: true, pts: trend }] : []), { name: paceUnit(t), color: C, dots: true, r: 9, pts: pp.map(p => ({ x: p.x, y: p.y, tip: tipRow(C, paceFmt(t, p.y), distFmt(t, p.s.km) + ' · ' + fmtDur(p.s.sec), false) })) }],
    title: x => fDayY(fromDnum(x)),
  })), { head: ['Datum', 'Distanz', 'Zeit', paceUnit(t), 'HF'], num: [0, 1, 1, 1, 1], rows: timed.slice().reverse().map(s => [tagTab(s.d), distFmt(t, s.km), fmtDur(s.sec), paceFmt(t, paceVal(t, s)), s.hr ? String(s.hr) : '–']) }) : '';
  const ms = {}; for (const s of all) { const m = s.d.slice(0, 7); (ms[m] = ms[m] || []).push(s); }
  const mrows = Object.keys(ms).sort().reverse().slice(0, 12).map(m => { const l = ms[m], tt = l.filter(s => s.sec > 0 && s.km > 0); return [window.innerWidth <= 480 ? MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4) : fMonth(m + '-01'), String(l.length), sum(l, s => s.km) > 0 ? distFmt(t, sum(l, s => s.km)) : '–', tt.length ? paceFmt(t, paceVal(t, { km: sum(tt, s => s.km), sec: sum(tt, s => s.sec) })) : '–']; });
  const monC = S.tables.mon ? card('mon', 'Monate', 'Die letzten 12 Monate mit Einheiten', () => '', { head: ['Monat', window.innerWidth <= 480 ? 'Einh.' : 'Einheiten', 'Distanz', t.pace === 'kmh' ? 'Ø Tempo' : 'Ø Pace'], num: [0, 1, 1, 1], rows: mrows }) : medaillenKarte(t, all);
  return html + page(`${volC}${paceC}${zielTafel(t, all, r.end)}${stoppKarte(t, all)}${leinenKarte(t, all)}${S.tables.mon ? `<div class="stack">${monC}</div>` : monC}`);
};

// ===== Körper =====
VIEWS.koerper = () => {
  const D = getData(), r = periodRange(S.period, D), g = S.settings.goals;
  const RB = getReal().body, todayB = RB.find(b => b.d === today()), letzt = RB.filter(b => b.kg).slice(-1)[0];
  const quick = `<form class="quick" data-form="quick"><div class="qr"><label for="q-kg">Heute</label><span class="iu"><input id="q-kg" name="kg" inputmode="decimal" autocomplete="off" placeholder="${letzt ? esc(fmtA(letzt.kg, 1)) : '80,0'}" value="${todayB && todayB.kg ? esc(fmtA(todayB.kg, 2)) : ''}"><i>kg</i></span><button class="btn" type="submit">${todayB && todayB.kg ? 'Ändern' : 'Speichern'}</button></div><button type="button" class="linkbtn" data-act="new-body">mit Körperfett und Bauchumfang</button></form>`;
  const pick = kg => { const i = $('#q-kg'); if (!i) return; i.value = nf(1).format(kg); i.closest('.qr').classList.add('hot'); };
  const waage = o => ({ id: 'koerper', scene: 'waage', onPick: pick, alt: () => dialSlot({ dots: [], onPick: pick, ...o, kg: o.kg ?? 80 }), ...o });
  if (!D.body.length) return heroStage({
    cls: 'b', dcls: 'one', spec: waage({}), kick: 'Körper', title: 'Noch keine Körperwerte.',
    sub: 'Zieh den Zeiger auf dein Gewicht oder tippe es ein. Am besten morgens nach dem Aufstehen, der 7-Tage-Schnitt glättet Wasser- und Salzschwankungen.',
    dock: [['dq', quick]],
  });
  const ws = weightStats(D, r), has = ws && !ws.none, lastW = D.weights[D.weights.length - 1];
  let h1 = 'Keine Gewichtsdaten im Zeitraum.';
  if (has) h1 = ws.rate == null ? 'Für einen Trend braucht es mindestens 4 Messungen über 10 Tage.' : Math.abs(ws.rate) < 0.05 ? 'Dein Gewicht ist stabil.' : ws.rate < 0 ? `Du verlierst etwa ${fmtA(-ws.rate, 2)} kg pro Woche.` : `Du nimmst etwa ${fmtA(ws.rate, 2)} kg pro Woche zu.`;
  const bs = has ? [[`Messung ${relDay(ws.last.d)}`, srKg(ws.last.kg) + '<small> kg</small>'], ['Messungen', String(ws.n)], ws.n > 1 ? ['Spanne', `${sr1(ws.min)}–${sr1(ws.max)}`] : null].filter(Boolean) : [];
  let goalH = '';
  if (g.weight && has) {
    const from = ws.startRef.tr, to = g.weight, now = ws.last.tr, prog = from === to ? 1 : clamp((from - now) / (from - to), 0, 1);
    goalH = `<div class="meter" style="width:100%"><div><span>Ziel ${fmtA(to, 1)} kg · noch <b>${fmtA(Math.abs(to - now), 1)} kg</b></span><span>${ws.eta ? 'ca. ' + esc(fMonth(ws.eta)) : 'Prognose erst mit Trend'}</span></div><div class="tr"><i style="width:${(prog * 100).toFixed(1)}%;background:var(--c1)"></i></div></div>`;
  }
  const inW = inR(D.weights, r), x0 = dnum(r.effStart), x1 = dnum(r.end);
  const spec = waage({ kg: has ? ws.last.tr : lastW ? lastW.tr : 80, goal: g.weight || null, dots: inW.slice(-14).map(w => w.kg), last: lastW && lastW.d + lastW.kg });
  const ext = (f, n) => { const w = inW.reduce((a, b) => (f(b.kg, a.kg) ? b : a)); return [`${n} Wert, ${fDate(w.d)}`, fmtA(w.kg, 1) + '<small> kg</small>']; };
  const span = inW.length > 1 ? mstats([ext((a, b) => a <= b, 'Tiefster'), ext((a, b) => a >= b, 'Höchster')]) : '';
  const hero = heroStage({
    cls: 'b', spec, kick: 'Körper · ' + rngTxt(r), num: has, titleH: has ? roll(fmtA(ws.last.tr, 1), 'kg') : null, title: h1, sub: has ? h1 : 'Wähle einen größeren Zeitraum oder trag dein heutiges Gewicht ein.',
    dl: ws && ws.delta != null ? deltaHTML({ v: ws.delta, d: 1, unit: 'kg', good: g.weight ? g.weight > ws.startRef.tr : null, vs: 'seit ' + fDate(ws.startRef.d) }) : '',
    note: has ? `7-Tage-Schnitt, zuletzt gewogen ${relDay(ws.last.d)}: ${fmtA(ws.last.kg, 1)}\u00a0kg` : '',
    right: periodSeg(r), dcls: goalH || span ? 'zwei' : 'one', dock: [['dq', quick], [goalH ? 'dz' : 'ds', goalH || span]],
  });
  // Schreiber: das Papier beginnt mit der ersten Messung im Zeitraum, die Feder steht auf der letzten
  const chartC = schreiber({ x0: inW.length ? dnum(inW[0].d) : x0, x1: inW.length ? dnum(inW[inW.length - 1].d) : x1, pts: inW.map(w => ({ x: dnum(w.d), kg: w.kg, tr: w.tr })), goal: g.weight || null, fuss: bs.length ? mstats(bs) : '',
    table: inW.length ? { head: ['Datum', 'Gewicht', '7-Tage-Ø'], num: [0, 1, 1], rows: inW.slice().reverse().map(w => [fDateY(w.d), fmtA(w.kg, 2), fmtA(w.tr, 2)]) } : null });
  const listC = wiegeKarten(RB.slice(-8).reverse(), RB, D);
  const small = (id, title, key, unit, d) => {
    const l = inR(D.body, r).filter(b => b[key] > 0); if (l.length < 2) return '';
    const a = l[0][key], z = l[l.length - 1][key];
    return card(id, title, `${fmtA(z, 1)} ${unit} zuletzt, ${fmtS(z - a, 1)} ${unit} seit ${fDate(l[0].d)}`, () => fig('f-' + id, 220, (el, W, H) => timeChart(el, W, H, {
      x0, x1, hover: 'x', num: true, yFmt: v => fmtA(v, d), series: [{ name: title, color: 'var(--c1)', line: true, area: true, dots: true, r: 5, end: true, pts: l.map(b => ({ x: dnum(b.d), y: b[key] })) }], title: x => fDayY(fromDnum(x)),
    })), { head: ['Datum', title], num: [0, 1], rows: l.slice().reverse().map(b => [fDateY(b.d), fmtA(b[key], 1) + ' ' + unit]) });
  };
  const bfC = small('bf', 'Körperfett', 'bf', '%', 1), wcC = small('wc', 'Bauchumfang', 'wc', 'cm', 1);
  return hero + page(`${goalH ? `<div class="mm">${goalH}</div>` : ''}${chartC}${listC}${bfC || wcC ? `<div class="${bfC && wcC ? 'g2' : 'stack'}">${bfC}${wcC}</div>` : ''}`);
};

// ===== Verlauf =====
function logItems() {
  const D = getData(), f = S.logFilter, q = S.logQuery.trim().toLowerCase();
  let items = [];
  if (f !== 'body') for (const s of D.sessions) if (f === 'all' || f === 'train' || s.t === f) items.push({ d: s.d, s });
  if (f === 'all' || f === 'body') for (const b of D.body) items.push({ d: b.d, b });
  if (q) items = items.filter(it => it.s ? (typeById(it.s.t).name + ' ' + sessionTitle(it.s) + ' ' + (it.s.n || '')).toLowerCase().includes(q) : 'körperwerte gewicht'.includes(q));
  return items.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
}
// Der gewählte Monat hängt komplett auf der Stange, je Training eine Scheibe, nach Arten sortiert; die Stapel unten wechseln den Monat
VIEWS.verlauf = () => {
  const D = getData();
  if (noData()) return startEmpty();
  const used = typesPresent(D.sessions), f = S.logFilter, only = used.some(t => t.id === f) ? f : null;
  const per = {}; for (const s of D.sessions) if (!only || s.t === only) { const m = s.d.slice(0, 7); (per[m] = per[m] || []).push(s); }
  const now = today().slice(0, 7), from = D.first ? D.first.slice(0, 7) : now, ms = [];
  for (let m = from; m <= now; m = addDays(m + '-28', 7).slice(0, 7)) ms.push(m); ms.splice(0, Math.max(0, ms.length - 24));
  const has = Object.keys(per).sort(), cur = ms.includes(S.histM) ? S.histM : has.length ? has[has.length - 1] : now, L = per[cur] || [], i = ms.indexOf(cur), pv = i > 0 ? (per[ms[i - 1]] || []).length : null;
  const cnt = {}; for (const s of L) cnt[s.t] = (cnt[s.t] || 0) + 1;
  const items = fitPlates(L.slice().sort((x, y) => cnt[y.t] - cnt[x.t] || (x.t < y.t ? -1 : x.t > y.t ? 1 : 0) || (x.d < y.d ? -1 : 1)).map(s => plateOf(s, fDate(s.d) + ' ' + typeById(s.t).name)), 396);
  if (items.length > 14) items.forEach((p, j) => { if (j > 1 && j < items.length - 3) p.l = null; }); // Schrift nur dort, wo man sie sieht
  const MN = fMonth(cur + '-01').split(' ')[0], min = sum(L, s => durMin(s) || 0), km = sum(L, s => typeById(s.t).kind === 'distance' && typeById(s.t).pace !== 'min100' ? s.km || 0 : 0), vol = sum(L, s => s._vol || 0), days = new Set(L.map(s => s.d)).size;
  const mx = Math.max(6, ...ms.map(m => (per[m] || []).length)); let k = 0;
  const stacks = `<div class="mst" role="group" aria-label="Monat wählen">${ms.map(m => { const l = (per[m] || []).slice().sort((x, y) => x.t < y.t ? -1 : x.t > y.t ? 1 : 0); return `<button type="button" data-act="hist" data-v="${m}" aria-pressed="${m === cur}" aria-label="${fMonth(m + '-01')}, ${l.length} ${l.length === 1 ? 'Training' : 'Trainings'}"><span class="stk" style="--n:${mx}">${l.map(s => `<i style="--tc:${colorOf(typeById(s.t))};--i:${Math.min(60, k++)}"></i>`).join('')}</span><span class="ml">${MON[+m.slice(5) - 1]}${m.slice(5) === '01' || m === ms[0] && ms.length > 12 ? ' ' + m.slice(2, 4) : ''}</span><b>${l.length || '–'}</b></button>`; }).join('')}</div>`;
  const dl = pv && (L.length >= pv || cur < now) ? { v: L.length - pv, d: 0, good: true, vs: `vs. ${fMonth(ms[i - 1] + '-01').split(' ')[0]}` } : null;
  const stats = mstats([min ? ['Trainingszeit', fmtHM(min)] : null, ['Trainingstage', String(days)], km ? ['Strecke', `${fmtA(km, 1)} <small>km</small>`] : null, !km && vol ? ['Volumen', `${fmtA(vol / 1000, 1)} <small>t</small>`] : null]);
  const hero = heroStage({
    num: 1, spec: { id: 'verlauf', scene: 'sleeve', tint: items.length ? items[items.length - 1].c : 'c0', items: items.length ? items : ghosts(2), alt: altBar(items.length ? items : ghosts(2)), onTap: p => { if (p && p.sid) openEdit(p.sid); } },
    kick: `Verlauf · ${D.sessions.length} ${D.sessions.length === 1 ? 'Training' : 'Trainings'} seit ${fDateY(D.first)}`, titleH: roll(String(L.length), L.length === 1 ? 'Training' : 'Trainings'), title: '', sub: `im ${MN}${cur.slice(0, 4) !== now.slice(0, 4) ? ' ' + cur.slice(0, 4) : ''}${only ? ', nur ' + typeById(only).name : ''}`, dl: deltaHTML(dl),
    dcls: 'dv', dock: [['ds', `${L.length ? stats : '<p class="note">Kein Training in diesem Monat.</p>'}${L.length ? `<button type="button" class="btn ghost sm" data-act="mon" data-v="${cur}">${ic('list')}Zur Liste</button><button type="button" class="btn ghost sm" data-act="rueck" data-v="${cur}" aria-label="Rückblick auf ${fMonth(cur + '-01')} ansehen">${ic('play')}Rückblick</button>` : ''}`], ms.length > 1 ? ['dm', stacks] : null],
  });
  const chips = chip('logf', 'train', 'Alle Trainings', f === 'train') + used.map(t => typeChip('logf', t, f === t.id)).join('') + (D.body.length ? chip('logf', 'body', 'Körperwerte', f === 'body', 'var(--cx)') : '') + chip('logf', 'all', 'Alles', f === 'all');
  return hero + page(`<div class="sec-h"><h2>Trainingsbuch</h2><span class="iu search"><input type="search" id="logq" placeholder="Suchen: Übung, Notiz …" value="${esc(S.logQuery)}" aria-label="Verlauf durchsuchen" enterkeyhint="search"></span></div><div class="chips scroll" style="margin-bottom:14px">${chips}</div><section id="log-list" aria-label="Trainingsbuch">${logList()}</section>`);
};
