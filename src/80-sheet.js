// ---------- Entry sheet ----------
let E = null; // editor state
let _R = null, _Rkey = -1;
function getReal() { if (_R && _Rkey === S.ver) return _R; _R = derive(S.months); _Rkey = S.ver; return _R; }
const str = v => v == null ? '' : String(v).replace('.', ',');
const saveDraftSoon = debounce(() => { if (E && !E.id && sheetHasContent()) Store.saveDraft({ ...E, picker: false, ts: Date.now() }); }, 1500);

function sheetHasContent() { return E && (E.ex.some(x => x.s.some(s => s.kg !== '' || s.r !== '')) || E.km || E.m || E.h || (E.min && !E.minAuto) || E.kg || E.n || E.rd || E.rp); }
function lastType() { const R = getReal(); return R.sessions.length ? R.sessions[R.sessions.length - 1].t : 'kraft'; }
function blankE(t) { return { mode: 'session', id: null, prevD: null, t: t || lastType(), d: today(), min: '', minAuto: false, minFrom: null, rpe: null, n: '', ex: [], km: '', h: '', m: '', s: '', hr: '', hm: '', rt: null, rd: '', rp: '', kg: '', bf: '', wc: '', confirmDel: false, nt: false, ntName: '', ntKind: 'session', ntReps: '', ntCap: '' }; }
function lastOfType(t) { const R = getReal(); for (let i = R.sessions.length - 1; i >= 0; i--) { const s = R.sessions[i]; if (s.t === t && s.id !== E.id) return s; } return null; }
// new entries start with the duration you logged last time for this type (or the WOD's time cap)
function applyDefaults() {
  if (!E || E.id || E.mode !== 'session') return;
  const t = typeById(E.t);
  if (t.kind === 'distance') { if (E.minAuto) { E.min = ''; E.minAuto = false; E.minFrom = null; } return; }
  if (E.min !== '' && !E.minAuto) return;
  const last = lastOfType(E.t), m = last ? durMin(last) : null;
  if (m) { E.min = String(Math.round(m)); E.minAuto = true; E.minFrom = last.d; }
  else if (t.kind === 'score' && t.wod && t.wod.cap) { E.min = String(t.wod.cap); E.minAuto = true; E.minFrom = 'cap'; }
  else { E.min = ''; E.minAuto = false; E.minFrom = null; }
}
function typesByUse() {
  const R = getReal(), since = addDays(today(), -90), cnt = {};
  for (const s of R.sessions) if (s.d >= since) cnt[s.t] = (cnt[s.t] || 0) + 1;
  return S.settings.types.map((x, i) => ({ x, i })).filter(o => !o.x.arch || o.x.id === E.t).sort((a, b) => (cnt[b.x.id] || 0) - (cnt[a.x.id] || 0) || a.i - b.i).map(o => o.x);
}

// erst öffnen, wenn die eigenen Trainingsarten da sind
let _want = null;
const whenLoaded = fn => { if (S.loaded) fn(); else _want = fn; };
function openNew(t) {
  if (!S.loaded) { whenLoaded(() => openNew(t)); toast('Lade noch deine Trainingsdaten …'); return; }
  const dr = Store.cloudDraft;
  if (!t && dr && dr.ts && Date.now() - dr.ts < 18 * 3600e3 && dr.mode === 'session') { E = { ...blankE(), ...clone(dr), id: null, confirmDel: false }; showSheet(); toast('Entwurf wiederhergestellt', { label: 'Verwerfen', fn: () => { Store.clearDraft(); E = blankE(); applyDefaults(); renderSheet(); } }); return; }
  E = blankE(t && S.settings.types.some(x => x.id === t) ? t : undefined); applyDefaults(); showSheet();
}
// Übung direkt eintragen (Muskeltafel, Rack), auf Wunsch mit geplantem Satz; ein angefangenes Krafttraining wird weitergeführt statt ersetzt
function uebungEintragen(id, satz) {
  if (!S.loaded) { whenLoaded(() => uebungEintragen(id, satz)); toast('Lade noch deine Trainingsdaten …'); return; }
  const dr = Store.cloudDraft, weiter = dr && dr.ts && Date.now() - dr.ts < 18 * 3600e3 && dr.mode === 'session' && typeById(dr.t).kind === 'strength', t = S.settings.types.find(x => x.kind === 'strength' && !x.arch) || typeById('kraft');
  openNew(weiter ? undefined : t.id); if (!E) return; const i = E.ex.findIndex(x => x.e === id);
  if (!satz) { if (i < 0) addExercise(id); else openEx(i); return; }
  if (i < 0) E.ex.push({ e: id, s: [satz] }); else E.ex[i].s = E.ex[i].s.filter(z => z.kg !== '' || z.r !== '').concat(satz); openEx(i < 0 ? E.ex.length - 1 : i); saveDraftSoon();
}
// Training für einen bestimmten Tag nachtragen (vom Kalender aus); danach bleibt die Seite beim Kalender stehen
let _vomTag = false;
function openDay(d) {
  if (!S.loaded) { whenLoaded(() => openDay(d)); return; }
  const dr = Store.cloudDraft;
  if (dr && dr.d === d && dr.ts && Date.now() - dr.ts < 18 * 3600e3 && dr.mode === 'session') openNew(); else { E = blankE(); E.d = d; applyDefaults(); showSheet(); }
  _vomTag = true;
}
function openBody(d) {
  const R = getReal(); E = blankE(); E.mode = 'body'; E.d = d || today();
  const b = R.body.find(x => x.d === E.d);
  if (b) { E.prevD = b.d; E.kg = str(b.kg); E.bf = str(b.bf); E.wc = str(b.wc); E.id = 'body'; }
  showSheet();
}
function openEdit(id) {
  if (S.demo) { toast('Beispieldaten lassen sich nicht bearbeiten'); return; }
  const s = getReal().sessions.find(x => x.id === id); if (!s) return;
  E = blankE(s.t); Object.assign(E, { id: s.id, prevD: s.d, d: s.d, min: str(s.min), rpe: s.rpe || null, n: s.n || '', rt: s.rt || null, km: '', hr: str(s.hr), hm: str(s.hm), rd: s.rd != null ? String(s.rd) : '', rp: s.rp != null ? String(s.rp) : '' });
  const t = typeById(s.t);
  if (Array.isArray(s.ex)) E.ex = s.ex.map(x => ({ e: x.e, s: (x.s || []).map(z => ({ kg: str(z[0]), r: str(z[1]) })) }));
  if (s.km != null) E.km = t.unit === 'm' ? String(Math.round(s.km * 1000)) : str(+s.km.toFixed(3));
  const secs = s.sec || (t.kind === 'distance' && s.min ? s.min * 60 : 0);
  if (secs) { E.h = secs >= 3600 ? String(Math.floor(secs / 3600)) : ''; E.m = String(Math.floor(secs % 3600 / 60)); E.s = String(Math.round(secs % 60)); }
  showSheet();
}
function editBodyDay(d) { if (S.demo) { toast('Beispieldaten lassen sich nicht bearbeiten'); return; } openBody(d); }

let _shT = 0, _exJ = {};
// Tageszeit fürs Blatt: Uhr, Kreidetafel, Bahn und Becken im selben Licht wie die Halle
function sheetLicht() { const m = fldMood(); $('#sheet').dataset.licht = m; SPR.uhr(m); }
function showSheet() {
  const w = $('#sheet'), sh = $('.sheet'); clearTimeout(_shT); SPR.load(); w.hidden = false; document.body.classList.add('noscroll');
  sh.style.setProperty('--dy', '0px'); sh.classList.remove('oben'); _fc = ''; _exJ = {}; _stk = {}; _open = null; _warm = null; _tal = null; _kz = ''; CK = null; sheetLicht();
  renderSheet(); $('#sh-body').scrollTop = 0; setTimeout(() => { if (E) for (const p of [0, 1]) if (S.settings.types.some(t => !t.arch && t.kind === 'distance' && isPool(t) === !!p)) fieldLoad(fldUrl(!!p)); }, 1200); void w.offsetWidth; w.classList.add('on', 'auf'); setTimeout(() => w.classList.remove('auf'), 1700);
  setTimeout(() => { if (E && Stage.ok) Stage.vor('feier'); }, 1900);
  setTimeout(() => { const f = $('#sh-body [data-autofocus]'); if (f && window.matchMedia('(pointer:fine)').matches) f.focus(); }, 60);
}
function closeSheet(keepDraft) {
  _vomTag = false;
  const w = $('#sheet'); w.classList.remove('on', 'auf'); document.body.classList.remove('noscroll');
  if (!keepDraft) { saveDraftSoon.cancel(); } else saveDraftSoon.flush();
  stopTimer(); $('#picker')?.remove(); clearTimeout(_shT); _shT = setTimeout(() => { w.hidden = true; $('#sh-body').innerHTML = ''; }, calm() ? 0 : 440); E = null;
}

// ----- Kopf: die Scheibe der gewählten Art rollt vom Regal in den Kopf -----
let _fc = '', _from = null;
const ciOf = t => t && t.slot >= 0 && t.slot < 8 ? t.slot : 8;
// lange Namen schmaler setzen, bis sie passen; erst danach kürzen
function einpassen(e) {
  e.style.fontStretch = ''; if (!e.clientWidth) { requestAnimationFrame(() => e.clientWidth && einpassen(e)); return; }
  for (const b of [106, 98, 90, 82, 74, 67, 62]) { if (e.scrollWidth <= e.clientWidth) return; e.style.fontStretch = b + '%'; }
}
window.addEventListener('resize', debounce(() => { if (E) einpassen($('#sh-name')); }, 180));
function paintHead(title, name, t) {
  $('#sh-title').textContent = title; $('#sh-name').textContent = name; $('#sh-name').style.setProperty('--nl', name.length); einpassen($('#sh-name'));
  const key = t ? t.id + ciOf(t) : '__body'; if (_fc === key) return; const first = !_fc, pl = $('#sh-plate'), sh = $('.sheet'), st = t ? tint(t) : '--tc:var(--cx);--ti:#fff'; _fc = key;
  st.split(';').forEach(x => { const [k, v] = x.split(':'); sh.style.setProperty(k, v); });
  pl.innerHTML = `<span class="av" style="${st};--ci:${ciOf(t)}">${ic(t ? typeIcon(t) : 'scale')}</span>`; const a = pl.firstElementChild, f = _from; _from = null; if (calm() || !a.animate) return;
  const b = pl.getBoundingClientRect(), d = b.width || 56;
  if (first || !f) { const dx = Math.max(180, $('#sh-head').getBoundingClientRect().right - b.left); a.animate([{ transform: `translateX(${dx}px) rotate(${(dx / (Math.PI * d) * 360).toFixed(0)}deg)`, easing: 'cubic-bezier(.2,.75,.3,1)' }, { transform: 'translateX(-9px) rotate(-18deg)', offset: .78, easing: 'ease-in-out' }, { transform: 'none' }], { duration: first ? 1050 : 800, delay: first ? 160 : 0, fill: 'backwards' }); return; }
  const dx = f.x - (b.left + d / 2), dy = f.y - (b.top + d / 2), s = f.w / d, turn = dx >= 0 ? 360 : -360; // hüpft aus dem Regal und rollt an seinen Platz
  a.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(${turn}deg)`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translate(${dx * .72}px,${dy * .1 - 14}px) scale(${1 + (s - 1) * .5}) rotate(${turn * .72}deg)`, offset: .42, easing: 'cubic-bezier(.4,.1,.3,1)' }, { transform: 'translate(-7px,0) rotate(-14deg)', offset: .86, easing: 'ease-out' }, { transform: 'none' }], { duration: 780 });
}

// ----- rendering -----
function typeGrid() {
  const tile = (x, on, k) => `<button type="button" class="tt" data-act="type" data-v="${esc(x.id)}" aria-pressed="${on}" style="${tint(x)};--ci:${ciOf(x)};--k:${k};--wl:${Math.max(...x.name.split(/[\s-]+/).map(w => w.length))}"><span class="av">${ic(typeIcon(x))}</span><span>${esc(x.name)}</span></button>`, L = typesByUse();
  return `<div class="typesel" role="group" aria-label="Trainingsart">${L.map((x, k) => tile(x, E.mode === 'session' && x.id === E.t, k)).join('')}`
    + `<button type="button" class="tt" data-act="type" data-v="__body" aria-pressed="${E.mode === 'body'}" style="--tc:var(--cx);--ti:#fff;--ci:8;--k:${L.length}"><span class="av">${ic('scale')}</span><span>Körperwerte</span></button>`
    + `<button type="button" class="tt add" data-act="nt-open" aria-expanded="${!!E.nt}" style="--k:${L.length + 1}"><span class="av">${ic('plus')}</span><span>Neue Art</span></button></div>`;
}
function ntForm() {
  const kinds = [['session', 'Nur Dauer'], ['distance', 'Distanz und Zeit'], ['strength', 'Übungen und Sätze'], ['score', 'Runden (AMRAP)']];
  let h = `<div class="ntype"><div class="nth"><span class="av" id="nt-av" style="--tc:var(--brand)">${ic(guessIcon(E.ntName, E.ntKind))}</span><b>Neue Trainingsart</b></div>`
    + `<label class="fld"><span>Name</span><input data-f="ntName" id="nt2-name" autocomplete="off" value="${esc(E.ntName)}" placeholder="z. B. Einsatztraining, SV AG, Cindy"></label>`
    + `<div class="fld"><span>Was willst du dabei erfassen?</span><div class="seg" role="group">${kinds.map(([k, l]) => `<button type="button" data-act="nt-kind" data-v="${k}" aria-pressed="${E.ntKind === k}">${l}</button>`).join('')}</div></div>`;
  if (E.ntKind === 'score') h += `<div class="frow"><label class="fld"><span>Wiederholungen pro Runde</span><input data-f="ntReps" inputmode="numeric" pattern="[0-9]*" value="${esc(E.ntReps)}" placeholder="z. B. 30"></label><label class="fld"><span>Zeitlimit</span><span class="iu"><input data-f="ntCap" inputmode="numeric" pattern="[0-9]*" value="${esc(E.ntCap)}" placeholder="z. B. 20"><i>min</i></span></label></div><p class="hint mt">Heißt die Art „Cindy“, ist das Workout schon hinterlegt. Bewegungen lassen sich später in den Einstellungen anpassen.</p>`;
  return h + `<div class="btns"><button type="button" class="btn" data-act="nt-save">Anlegen</button><button type="button" class="btn ghost" data-act="nt-cancel">Abbrechen</button></div></div>`;
}
function minHint() {
  if (E.minAuto && E.minFrom === 'cap') return 'Wie das Zeitlimit des Workouts.';
  if (E.minAuto && E.minFrom) return `Wie zuletzt am ${esc(fDate(E.minFrom))}`;
  return E.id || E.min !== '' ? '' : 'Freiwillig, wie alles außer der Art.';
}
const noteHTML = () => `<section class="blk note"><h3><label for="sh-n">Notiz</label></h3><textarea id="sh-n" data-f="n" rows="3" placeholder="Wie lief es?">${esc(E.n)}</textarea></section>`;
const efHTML = (k, l, v, u, ph, mode = 'numeric', extra = '') => `<label class="ef"><span>${l}</span><span class="efi"><input data-f="${k}" inputmode="${mode}"${mode === 'numeric' ? ' pattern="[0-9]*"' : ''} autocomplete="off" value="${esc(v)}" placeholder="${ph}"><i>${u}</i></span>${extra}</label>`;
function distHTML(t) {
  const hm = (k, l, ph, v) => `<span class="hm"><input data-f="${k}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(v)}" placeholder="${ph}" aria-label="${l}"><i>${{ h: 'h', m: 'min', s: 's' }[k]}</i></span>`;
  return `<section class="rnn"><div class="rin"><label class="ef lg"><span>Distanz</span><span class="efi"><input data-f="km" inputmode="decimal" autocomplete="off" value="${esc(E.km)}" placeholder="${t.unit === 'm' ? '1500' : '5,0'}"><i>${t.unit}</i></span></label><div class="ef lg"><span>Zeit</span><span class="hmsx">${hm('h', 'Stunden', '0', E.h)}${hm('m', 'Minuten', '00', E.m)}${hm('s', 'Sekunden', '00', E.s)}</span></div></div>`
    + `<div class="trk${isPool(t) ? ' pool' : ''}"><div id="tk-s"></div><div class="tkb" id="tk-b"></div></div><div class="e1" id="tk-e"></div><ul class="cmp" id="tk-c"></ul></section>`;
}
const bodyPh = () => { const p = getReal().body.filter(b => b.d < E.d && b.kg > 0).pop(); return p ? fmtA(p.kg, 1) : '0,0'; };
function bodyHTML() {
  return `<section class="bdy"><label class="bkg"><span class="vh-only">Gewicht in kg</span><input data-f="kg" inputmode="decimal" autocomplete="off" value="${esc(E.kg)}" data-autofocus placeholder="${bodyPh()}"><i>kg</i></label><p class="bdl" id="bd-kg">${bodyDelta('kg')}</p>`
    + `<div class="tpw"><button type="button" class="rb" data-act="kg-add" data-v="-0.1" aria-label="0,1 kg weniger">${ic('minus')}</button><div class="tpf">${tapeHTML(parseNum(E.kg) ?? getReal().weights.filter(w => !okDate(E.d) || w.d <= E.d).pop()?.kg ?? 75)}</div><button type="button" class="rb" data-act="kg-add" data-v="0.1" aria-label="0,1 kg mehr">${ic('plus')}</button></div><p class="hint bgo" id="bd-goal">${goalTxt()}</p></section>`;
}
function renderSheet() {
  if (!E) return;
  const body = $('#sh-body'), t = typeById(E.t), isB = E.mode === 'body', kind = isB ? 'body' : t.kind;
  if (isB) paintHead(E.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag', 'Körperwerte', null); else paintHead(E.id ? 'Eintrag bearbeiten' : 'Neues Training', t.name, t);
  let m = '', s = '';
  if (isB) { m = bodyHTML(); s = `<section class="blk">${efHTML('bf', 'Körperfett', E.bf, '%', 'optional', 'decimal', `<em id="bd-bf">${bodyDelta('bf')}</em>`)}${efHTML('wc', 'Bauchumfang', E.wc, 'cm', 'optional', 'decimal', `<em id="bd-wc">${bodyDelta('wc')}</em>`)}</section>`; }
  else if (kind === 'distance') { m = distHTML(t); s = (t.pace === 'minkm' ? `<section class="blk"><h3>Art des Laufs</h3><div class="chips">${RUNTYPES.map(([k, l]) => `<button type="button" class="chip" data-act="rt" data-v="${k}" aria-pressed="${E.rt === k}">${l}</button>`).join('')}</div></section>` : '') + rpeHTML(t) + `<section class="blk duo">${efHTML('hr', 'Ø Herzfrequenz', E.hr, 'bpm', 'optional')}${efHTML('hm', 'Höhenmeter', E.hm, 'm', 'optional')}</section>` + noteHTML(); }
  else if (kind === 'strength') { m = strengthHTML(); s = timerHTML() + durHTML() + rpeHTML(t) + noteHTML(); }
  else if (kind === 'score') { m = scoreHTML(t); s = durHTML() + rpeHTML(t) + noteHTML(); }
  else { m = durHTML(true) + noteHTML(); s = rpeHTML(t); }
  const y = body.scrollTop; body.innerHTML = typeGrid() + `<div class="sh-page"><p class="sh-err" id="sh-err" role="alert" hidden></p>${E.nt ? ntForm() : ''}<div class="sh-grid k-${kind}${_swap ? ' neu' : ''}"><div class="a-d">${dateFld()}</div><div class="a-m">${m}</div><div class="a-s">${s}</div></div>${E.id ? delBtn() : ''}<div class="sh-foot"><button type="button" class="btn wide" data-act="save">Speichern</button></div></div>`;
  _swap = false; body.scrollTop = y; afterSheet(body); if (E.picker) renderPicker();
}
function afterSheet(body) {
  const ts = $('.typesel', body), on = $('[aria-pressed=true]', ts); runSegs($('.sh-page', body)); clockSync(); runSync(true); tapeWire(); const o = openIx(); if (o >= 0 && $('#exb-' + o)) { $('#lk-' + o).dataset.n = actKg(o) || 0; ldrSync(o, { quick: !_ldFresh }); updE1(o); _ldFresh = false; }
  if (_tE > Date.now()) $$('[data-act=timer]', body).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === _tL)));
  if (on && ts.scrollWidth > ts.clientWidth + 4) ts.scrollLeft = on.offsetLeft - (ts.clientWidth - on.offsetWidth) / 2;
}
let _ldFresh = true;
const RPE_T = ['', 'sehr leicht', 'leicht', 'leicht', 'moderat', 'moderat', 'spürbar anstrengend', 'anstrengend', 'hart', 'sehr hart', 'maximal, nichts mehr übrig'];
function rpeText() { const n = E.rpe; if (!n) return 'Wie schwer war es?'; const left = 10 - n; return `<b>${n}</b> · ${RPE_T[n]}${typeById(E.t).kind === 'strength' && left >= 1 && left <= 3 ? `, noch etwa ${left} ${left === 1 ? 'Wiederholung' : 'Wiederholungen'} möglich` : ''}`; }
const delBtn = () => `<div class="delrow">${E.confirmDel ? `<span>Wirklich löschen?</span><button type="button" class="btn danger sm" data-act="del-yes">Löschen</button><button type="button" class="btn ghost sm" data-act="del-no">Abbrechen</button>` : `<button type="button" class="linkbtn danger" data-act="del">${ic('trash')} Eintrag löschen</button>`}</div>`;

// ----- AMRAP score -----
function scoreNow() {
  const t = typeById(E.t), n = wodReps(t), rd = parseNum(E.rd), rp = parseNum(E.rp);
  if (rd == null && rp == null) return null;
  const s = { rd: Math.max(0, Math.round(rd || 0)), rp: Math.max(0, Math.round(rp || 0)) };
  if (n > 1 && s.rp >= n) { s.rd += Math.floor(s.rp / n); s.rp %= n; }
  if (n <= 1) { s.rd += s.rp; s.rp = 0; }
  return s;
}
function bestScore(t) {
  let b = null;
  for (const s of getReal().sessions) if (s.t === t.id && s.id !== E.id && hasScore(s)) { const v = scoreVal(t, s); if (b == null || v > b.v) b = { v, s }; }
  return b;
}
function scoreBox() {
  const t = typeById(E.t), x = scoreNow(), best = bestScore(t), n = wodReps(t);
  const bestTxt = best ? `Bestwert ${esc(scoreFmt(best.s))} am ${fDate(best.s.d)}` : '';
  if (!x) { _kz = ''; return best ? `<span class="sv alt" role="img" aria-label="${esc(scoreFmt(best.s))}">${kreideZahl(scoreFmt(best.s), true)}</span><span class="sm">Dein Bestwert vom ${fDate(best.s.d)}</span>` : '<span class="sm">Runden eintragen, die du geschafft hast.</span>'; }
  const v = x.rd + x.rp / n, reps = x.rd * n + x.rp, pr = best && v > best.v + 1e-9;
  let part = '';
  if (x.rp && t.wod && t.wod.mv.length > 1) { let left = x.rp; const bits = []; for (const [name, k] of t.wod.mv) { if (left <= 0) break; const d = Math.min(left, k); bits.push(`${name}\u00a0${d}`); left -= d; } part = `<br>Angefangene Runde: ${esc(bits.join(', '))}`; }
  return `<span class="sv" role="img" aria-label="${esc(scoreFmt(x))}">${kreideZahl(scoreFmt(x))}</span><span class="sm">${n > 1 ? `= <b>${fmtA(reps, 0)}</b> Wiederholungen` : `<b>${x.rd}</b> ${x.rd === 1 ? 'Runde' : 'Runden'}`}${part}${best ? `<br>${pr ? '<b class="pr" style="margin:0">Neue Bestleistung</b> · vorher ' + esc(scoreFmt(best.s)) : bestTxt}` : ''}</span>`;
}
const stepper = (k, label, val, ph) => `<div class="stp"><span>${label}</span><div class="stepper"><button type="button" data-act="step" data-k="${k}" data-v="-1" aria-label="${label} minus eins">${ic('minus')}</button><input data-f="${k}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(val)}" placeholder="${ph}" aria-label="${label}"><button type="button" data-act="step" data-k="${k}" data-v="1" aria-label="${label} plus eins">${ic('plus')}</button></div></div>`;
function repBar(t) {
  const mv = t.wod ? t.wod.mv : [], n = wodReps(t); if (n <= 1) return ''; const rp = clamp(Math.round(parseNum(E.rp) || 0), 0, n); let c = 0;
  return `<div class="rpbar" role="group" aria-label="Angefangene Runde">${mv.map(([name, k]) => { const a = c; c += k; const f = clamp((rp - a) / k, 0, 1); return `<button type="button" data-act="rep-to" data-v="${c}" style="flex:${k};--p:${(f * 100).toFixed(1)}%"><i></i><b>${k}</b><span>${esc(name)}</span></button>`; }).join('')}</div>`;
}
function scoreHTML(t) {
  const w = t.wod || { cap: null, mv: [] }, n = wodReps(t);
  const li = [...(w.mv.length && n > 1 ? w.mv.map(m => [m[1], m[0]]) : []), ...(w.cap ? [[w.cap, 'min AMRAP']] : [])];
  return `<section class="scr"><div class="board">${li.length ? `<ul class="sfl">${li.map(([k, l]) => `<li><b>${k}</b> ${esc(l)}</li>`).join('')}</ul>` : ''}<div class="brd" id="sc-t">${tallyHTML(Math.max(0, Math.round(parseNum(E.rd) || 0)))}</div><div class="scorebox" id="sc-box">${scoreBox()}</div></div><div class="score">${stepper('rd', 'Runden', E.rd, '0')}${n > 1 ? stepper('rp', 'Extra-Wiederholungen', E.rp, '0') : ''}</div><div id="sc-r">${repBar(t)}</div></section>`;
}
function refreshScore() { const b = $('#sc-box'); if (!b) return; b.innerHTML = scoreBox(); const x = scoreNow(), n = x ? x.rd : 0; if (n !== _tal) $('#sc-t').innerHTML = tallyHTML(n); $('#sc-r').innerHTML = repBar(typeById(E.t)); }

// ----- live derived values -----
function secOf() { const h = parseNum(E.h) || 0, m = parseNum(E.m) || 0, s = parseNum(E.s) || 0; const t = h * 3600 + m * 60 + s; return t > 0 ? t : null; }
function kmOf() { const t = typeById(E.t), v = parseNum(E.km); return v == null ? null : t.unit === 'm' ? v / 1000 : v; }
function livePace() { const t = typeById(E.t), v = paceVal(t, { km: kmOf(), sec: secOf() }); return v == null ? '–' : paceFmt(t, v); }

// ----- save -----
function sheetError(msg) { const el = $('#sh-err'); if (!el) return; el.textContent = msg; el.hidden = !msg; if (msg) { const b = $('#sh-body'), d = el.getBoundingClientRect().top - $('#sh-head').getBoundingClientRect().bottom; if (d < 0) b.scrollTo({ top: Math.max(0, b.scrollTop + d - 12), behavior: calm() ? 'auto' : 'smooth' }); } }
async function saveSheet() {
  if (!E) return;
  if (S.readonly) { sheetError('Nur Lesezugriff: Speichern nicht möglich.'); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(E.d)) { sheetError('Bitte ein Datum wählen.'); return; }
  if (E.mode === 'body') {
    const kg = parseNum(E.kg), bf = parseNum(E.bf), wc = parseNum(E.wc);
    if (kg == null && bf == null && wc == null) { sheetError('Mindestens einen Wert eintragen.'); return; }
    if (kg != null && (kg < 25 || kg > 350)) { sheetError('Gewicht zwischen 25 und 350 kg eintragen.'); return; }
    if (bf != null && (bf < 2 || bf > 70)) { sheetError('Körperfett zwischen 2 und 70 % eintragen.'); return; }
    if (wc != null && (wc < 40 || wc > 200)) { sheetError('Bauchumfang zwischen 40 und 200 cm eintragen.'); return; }
    saveBody(E.d, { kg, bf, wc }, E.prevD); markReal(); closeSheet(); toast('Körperwerte gespeichert', null, true); return;
  }
  if (E.nt) { sheetError('Lege die neue Art erst an oder brich ab.'); return; }
  const t = typeById(E.t), entry = { d: E.d, t: E.t, rpe: E.rpe, n: E.n.trim() || null, min: parseNum(E.min) };
  if (entry.min != null && !(entry.min > 0 && entry.min <= 1440)) { sheetError('Dauer zwischen 1 und 1440 Minuten eintragen oder leer lassen.'); return; }
  let prs = [];
  if (t.kind === 'strength') {
    const ex = E.ex.map(x => ({ e: x.e, s: x.s.map(s => [parseNum(s.kg) || 0, Math.round(parseNum(s.r) || 0)]).filter(s => s[1] > 0) })).filter(x => x.s.length);
    if (ex.some(x => x.s.some(s => s[0] < 0 || s[0] > 600 || s[1] > 200))) { sheetError('Bitte Gewicht (0–600 kg) und Wiederholungen prüfen.'); return; }
    entry.ex = ex;
    prs = ex.filter(x => { const v = liveE1(E.ex.findIndex(y => y.e === x.e)), b = bestE1(x.e); return v != null && b && v > b + 0.05; }).map(x => exById(x.e).name);
  } else if (t.kind === 'distance') {
    entry.km = kmOf(); entry.sec = secOf(); entry.hr = parseNum(E.hr); entry.hm = parseNum(E.hm); entry.rt = E.rt;
    if (entry.km != null && !(entry.km > 0 && entry.km <= 1000)) { sheetError('Distanz prüfen oder leer lassen.'); return; }
    if (entry.sec != null && entry.sec > 86400) { sheetError('Zeit prüfen.'); return; }
    entry.min = entry.sec ? Math.round(entry.sec / 60) : null;
  } else if (t.kind === 'score') {
    const rd = parseNum(E.rd), rp = parseNum(E.rp);
    if ((rd != null && !(rd >= 0 && rd <= 999 && Number.isInteger(rd))) || (rp != null && !(rp >= 0 && rp <= 9999 && Number.isInteger(rp)))) { sheetError('Runden und Wiederholungen als ganze Zahlen eintragen.'); return; }
    const x = scoreNow(); entry.rd = x ? x.rd : null; entry.rp = x ? x.rp : null;
    if (x) { const b = bestScore(t); if (b && scoreVal(t, x) > b.v + 1e-9) prs = [`${t.name} ${scoreFmt(x)} Runden`]; }
  }
  const isNew = !E.id, id = E.id || uid();
  holdStage(480); saveSession(id, entry, E.prevD); markReal();
  if (isNew) Store.clearDraft();
  const won = getReal().prs.filter(p => p.sid === id), hier = _vomTag;
  closeSheet();
  if (isNew && !hier && S.view === 'heute' && window.scrollY > 0) window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (won.length && (isNew || prs.length)) {
    const x = prText(won[0]), cut = x.val.lastIndexOf(' '), more = won.length - 1;
    feiern({ type: t, datum: fDate(entry.d), was: x.what, wie: x.sub || '', dv: x.dv, d: entry.d, tag: tagLang(entry.d), style: `--fc:${floodOf(t)};${tint(t)}`, title: 'Neue Bestleistung', big: x.val.slice(0, cut), unit: x.val.slice(cut + 1), sub: `${x.what}${x.sub ? ', ' + x.sub : ''} (${x.dv})${more ? ` und ${more} weitere` : ''}`, html: `${esc(x.what)}${x.sub ? ', ' + esc(x.sub).replace(/ /g, '\u00a0') : ''}: <b>${esc(x.dv).replace(/ /g, '\u00a0')}</b>${more ? `<br>und ${more} weitere ${more === 1 ? 'Bestleistung' : 'Bestleistungen'}` : ''}` });
  } else toast(prs.length ? `Gespeichert. Neue Bestleistung: ${prs.join(', ')}` : 'Gespeichert', null, true);
}
function markReal() { if (!S.settings.demoOff) Store.saveSettings({ ...S.settings, demoOff: true }); onData(); }

// ----- events -----
let _swap = false, _rpD = false;
function sheetInput(e) {
  const el = e.target, f = el.getAttribute('data-f'); if (!E) return;
  if (el.id === 'pk-q') { E.pq = el.value; renderPickerList(); return; }
  if (!f) return;
  if (el.hasAttribute('data-j')) { const i = +el.dataset.i, j = +el.dataset.j; E.ex[i].s[j][f] = el.value; _exJ[i] = j; if (f === 'kg') updExBar(i, { typed: true }); else updE1(i); }
  else E[f] = el.value;
  if (f === 'min') { E.minAuto = false; E.minFrom = null; clockSync(); minHintSync(); }
  if (f === 'd') { dateSync(); if (E.mode === 'body') bodySync(); else { runSync(); const o = openIx(); if (o >= 0) updExBar(o); } }
  if (E.mode === 'body' && ['kg', 'bf', 'wc'].includes(f)) { bodySync(); if (f === 'kg') { const v = parseNum(E.kg); if (v >= 25 && v <= 350) tapeTo(v, true); } }
  if (['km', 'h', 'm', 's'].includes(f)) runSync();
  if (f === 'rd' || f === 'rp') refreshScore();
  if (f === 'ntName') { const a = $('#nt-av'); if (a) a.innerHTML = ic(guessIcon(E.ntName, E.ntKind)); return; }
  if (f.startsWith('nt')) return;
  saveDraftSoon();
}
function sheetClick(e) {
  if (!E) return; const lh = e.target.closest('.ldr:not(.leer) .ls'); if (lh && !e.target.closest('.pl[data-act]')) { const h = plateHit(lh.closest('.ldr'), e.clientX, e.clientY); if (h) plateDel(h.i, h.n); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v, i = +b.dataset.i, j = +b.dataset.j;
  if (a === 'close') { closeSheet(true); return; }
  if (a === 'save') { saveSheet(); return; }
  if (a === 'type') {
    const q = $('.av', b).getBoundingClientRect(); if (v === (E.mode === 'body' ? '__body' : E.t)) return; _from = { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width }; _swap = true;
    if (v === '__body') { const d = E.d; openBody(d); return; }
    const ta = E.mode === 'body' ? null : typeById(E.t), tn = typeById(v), k0 = parseNum(E.km); if (ta && tn && k0 > 0 && ta.kind === 'distance' && tn.kind === 'distance' && ta.unit !== tn.unit) E.km = str(tn.unit === 'm' ? Math.round(k0 * 1000) : +(k0 / 1000).toFixed(3)); // 3,3 km bleiben 3300 m
    E.mode = 'session'; E.t = v; if (E.id === 'body') { E.id = null; E.prevD = null; }
    applyDefaults(); renderSheet(); saveDraftSoon(); return;
  }
  if (a === 'nt-open') { E.nt = !E.nt; renderSheet(); if (E.nt) setTimeout(() => $('#nt2-name')?.focus(), 30); return; }
  if (a === 'nt-cancel') { E.nt = false; E.ntName = ''; renderSheet(); return; }
  if (a === 'nt-kind') { E.ntKind = v; renderSheet(); return; }
  if (a === 'nt-save') {
    const name = (E.ntName || '').trim(); if (!name) { sheetError('Bitte einen Namen eingeben.'); return; }
    const t = createType(name, E.ntKind, { reps: Math.round(parseNum(E.ntReps) || 0) || null, cap: parseNum(E.ntCap) });
    E.nt = false; E.ntName = ''; E.ntReps = ''; E.ntCap = ''; E.mode = 'session'; E.t = t.id; if (E.id === 'body') { E.id = null; E.prevD = null; }
    E.minAuto = E.minAuto || E.min === ''; applyDefaults(); renderSheet(); sheetError(''); toast(t.existed ? `„${t.name}“ gibt es schon, ausgewählt` : `„${t.name}“ angelegt`); return;
  }
  if (a === 'step') {
    const k = b.dataset.k, n = wodReps(typeById(E.t)), d = +v;
    let rd = Math.round(parseNum(E.rd) || 0), rp = Math.round(parseNum(E.rp) || 0);
    if (k === 'rd') rd = Math.max(0, rd + d);
    else { rp = Math.max(0, rp + d); if (n > 1 && rp >= n) { rd += Math.floor(rp / n); rp %= n; } }
    E.rd = String(rd); if (k === 'rp' || E.rp !== '') E.rp = String(rp);
    const ri = $('#sh-body input[data-f=rd]'), pi = $('#sh-body input[data-f=rp]');
    if (ri) ri.value = E.rd; if (pi) pi.value = E.rp;
    refreshScore(); saveDraftSoon(); return;
  }
  if (a === 'rpe') { if (_rpD) { _rpD = false; return; } setRpe(E.rpe === +v ? null : +v); return; }
  if (a === 'rt') { E.rt = E.rt === v ? null : v; $$('#sh-body [data-act=rt]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === E.rt))); saveDraftSoon(); return; }
  if (a === 'add-set') { const l = E.ex[i].s[E.ex[i].s.length - 1]; E.ex[i].s.push(l ? { ...l } : { kg: '', r: '' }); const n = _exJ[i] = E.ex[i].s.length - 1; renderSets(i, window.matchMedia('(pointer:fine)').matches || !l || l.kg === '' ? n : null); $$('#sets-' + i + ' .sr.on')[0]?.animate?.([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: calm() ? 0 : 320, easing: 'cubic-bezier(.2,.8,.3,1)' }); saveDraftSoon(); return; }
  if (a === 'del-set') { E.ex[i].s.splice(j, 1); if (_exJ[i] === j) delete _exJ[i]; else if (_exJ[i] > j) _exJ[i]--; if (!E.ex[i].s.length) E.ex[i].s.push({ kg: '', r: '' }); renderSets(i); saveDraftSoon(); return; }
  if (a === 'del-ex') { E.ex.splice(i, 1); const o = _open; _exJ = {}; _stk = {}; _warm = null; if (o != null && i < o) _open = o - 1; else if (o === i) _open = Math.max(0, i - 1); renderSheet(); saveDraftSoon(); return; }
  if (a === 'bump') { for (const s of E.ex[i].s) { const kg = parseNum(s.kg); if (kg != null) s.kg = str(Math.max(0, +(kg + +v).toFixed(2))); }
    $$(`#sh-body input[data-i="${i}"][data-f="kg"]`).forEach(el => { el.value = E.ex[i].s[+el.dataset.j].kg; }); updExBar(i); saveDraftSoon(); return; }
  if (a === 'rep') { const s = E.ex[i].s[j], r = Math.max(0, Math.round(parseNum(s.r) || 0) + +v); s.r = r ? String(r) : ''; const el = $(`#sh-body input[data-i="${i}"][data-j="${j}"][data-f="r"]`); if (el) el.value = s.r; _exJ[i] = j; updExBar(i); saveDraftSoon(); return; }
  if (a === 'set-on') { _exJ[i] = j; updExBar(i); return; }
  if (a === 'ex-open') { openEx(i); return; }
  if (a === 'nudge') { setKg(i, Math.max(0, (actKg(i) ?? barOf(E.ex[i].e)) + +v)); return; }
  if (a === 'fit') { setKg(i, +v); return; }
  if (a === 'pl-add') { plateAdd(i, +v, b); return; }
  if (a === 'pl-del') { const n = b.style.zIndex - 1, k = $$('.pl[data-k]', b.parentNode), next = k[k.indexOf(b) - 1] || k[k.indexOf(b) + 1]; plateDel(i, n); (next && next.dataset.k ? next : $(`#sh-body .rk [data-v="${v}"]`))?.focus(); return; }
  if (a === 'warm') { _warm = _warm === i ? null : i; renderSets(i); return; }
  if (a === 'warm-no') { _warm = null; renderSets(i); return; }
  if (a === 'warm-yes') { E.ex[i].s.unshift(...warmSets(i).map(s => ({ kg: str(s.kg), r: String(s.r) }))); _warm = null; _exJ[i] = 0; renderSets(i); saveDraftSoon(); return; }
  if (a === 'take-last') { const l = lastSetsFor(E.ex[i].e); if (l) { E.ex[i].s = l.s.map(z => ({ kg: str(z[0]), r: str(z[1]) })); delete _exJ[i]; delete _stk[i]; renderSets(i); saveDraftSoon(); } return; }
  if (a === 'day') { E.d = addDays(okDate(E.d) ? E.d : today(), +v); if (E.d > addDays(today(), 1)) E.d = addDays(today(), 1); const el = $('#sh-body input[data-f=d]'); if (el) { el.value = E.d; sheetInput({ target: el }); } return; }
  if (a === 'min-add') { const m = Math.min(1440, (parseNum(E.min) || 0) + +v); setMin(m > 0 ? Math.round(m) : null); return; }
  if (a === 'min-set') { setMin(+v); return; }
  if (a === 'ck-tap') { ckAt(e.clientX, e.clientY); return; }
  if (a === 'kg-add') { const l = getReal().weights.filter(w => !okDate(E.d) || w.d <= E.d).pop(), k = clamp((parseNum(E.kg) ?? (l ? l.kg : 75)) + +v, 25, 350); E.kg = str(+k.toFixed(1)); const el = $('#sh-body input[data-f=kg]'); if (el) el.value = E.kg; tapeTo(k, true); bodySync(); saveDraftSoon(); return; }
  if (a === 'rep-to') { const n = wodReps(typeById(E.t)), rp = Math.round(parseNum(E.rp) || 0); let x = +v; if (rp === x) x = +(b.previousElementSibling?.dataset.v || 0); let rd = Math.round(parseNum(E.rd) || 0); if (x >= n) { rd++; x = 0; } E.rd = String(rd); E.rp = String(x); const ri = $('#sh-body input[data-f=rd]'), pi = $('#sh-body input[data-f=rp]'); if (ri) ri.value = E.rd; if (pi) pi.value = E.rp; refreshScore(); saveDraftSoon(); return; }
  if (a === 'add-ex') { E.picker = true; E.pq = ''; renderPicker(); setTimeout(() => $('#pk-q')?.focus(), 50); return; }
  if (a === 'pk-close') { E.picker = false; $('#picker')?.remove(); return; }
  if (a === 'pick') { addExercise(v); return; }
  if (a === 'new-ex') {
    const name = (E.pq || '').trim(); if (!name) return;
    const id = 'x' + uid().slice(-7), ex = { id, name, group: $('#nx-g').value, bw: $('#nx-bw').checked, bar: $('#nx-bar').checked };
    Store.saveSettings({ ...S.settings, exercises: [...S.settings.exercises, ex] }); addExercise(id); return;
  }
  if (a === 'tpl') { const s = getReal().sessions.find(x => x.id === v); if (s) { E.ex = s.ex.map(x => ({ e: x.e, s: x.s.map(z => ({ kg: str(z[0]), r: str(z[1]) })) })); if ((!E.min || E.minAuto) && s.min) { E.min = str(s.min); E.minAuto = false; E.minFrom = null; } _open = 0; _exJ = {}; _stk = {}; _ldFresh = true; renderSheet(); saveDraftSoon(); } return; }
  if (a === 'timer') { startTimer(+v); return; }
  if (a === 'timer-off') { stopTimer(); return; }
  if (a === 'tmr-add') { adjTimer(+v); return; }
  if (a === 'del') { E.confirmDel = true; renderSheet(); return; }
  if (a === 'del-no') { E.confirmDel = false; renderSheet(); return; }
  if (a === 'del-yes') {
    if (E.mode === 'body') deleteBody(E.prevD); else deleteSession(E.id, E.prevD);
    closeSheet(); return;
  }
}


// ----- Ziehen, Fokus und Tasten im Blatt -----
(() => {
  const w = $('#sheet'), body = $('#sh-body');
  body.addEventListener('scroll', () => { tmrDock(); const y = body.scrollTop, r = $('.typesel', body); $('.sheet').classList.toggle('oben', !!r && y > 5); }, { passive: true });
  w.addEventListener('change', e => { const i = e.target.getAttribute('data-bar'); if (i == null || !E || !E.ex[+i]) return; setBar(E.ex[+i].e, +e.target.value); delete _stk[+i]; $('.ls', $('#exb-' + i)).classList.toggle('pin', !+e.target.value); $('.rgl', w).setAttribute('aria-label', +e.target.value ? 'Scheibe auf beide Seiten stecken' : 'Scheibe dazustecken'); renderSets(+i); });
  // Satz antippen heißt: dieser Satz liegt auf der Stange; Inhalt markieren, damit Tippen ihn ersetzt
  w.addEventListener('focusin', e => { const t = e.target; if (!E || !t.matches || !t.matches('input[data-j]')) return; const i = +t.dataset.i, j = +t.dataset.j; if (_exJ[i] !== j && E.ex[i]) { _exJ[i] = j; updExBar(i); } setTimeout(() => { if (document.activeElement === t) try { t.setSelectionRange(0, 99); } catch (x) { } }, 0); });
  w.addEventListener('keydown', e => {
    if (!E || e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; if (e.metaKey || e.ctrlKey) { e.preventDefault(); saveSheet(); return; } if (e.target.id === 'pk-q') return;
    const l = $$('#sh-body input:not([type=date])'), n = l[l.indexOf(e.target) + 1]; if (n) { e.preventDefault(); n.focus(); }
  });
  w.addEventListener('pointerdown', e => {
    if (!E) return; const kn = e.target.closest('.ckb'), rp = e.target.closest('.rpe');
    if (kn) { e.preventDefault(); ckDrag(e, kn); return; }
    if (!rp) return; const x0 = e.clientX; let on = false; _rpD = false; // über die Scheiben wischen
    const mv = m => { if (!on && Math.abs(m.clientX - x0) < 10) return; on = true; _rpD = true; const r = rp.getBoundingClientRect(); setRpe(clamp(Math.ceil((m.clientX - r.left) / r.width * 10), 1, 10)); }, up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); setTimeout(() => { _rpD = false; }, 60); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
})();
