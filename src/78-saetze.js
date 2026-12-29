// ---------- Kraft im Eingabe-Blatt: Übungen, Sätze, Rekordhinweis, Übungsauswahl ----------
function lastSetsFor(exId) {
  const R = getReal();
  for (let i = R.sessions.length - 1; i >= 0; i--) { const s = R.sessions[i]; if (s.id === E.id || !Array.isArray(s.ex)) continue; const x = s.ex.find(y => y.e === exId); if (x && x.s && x.s.length) return { d: s.d, s: x.s }; }
  return null;
}
function bestE1(exId) { const R = getReal(), recs = (R.exRecs[exId] || []).filter(x => x.sid !== E.id); return recs.reduce((b, x) => x.e1 != null && x.e1 > b ? x.e1 : b, 0); }
function liveE1(i) {
  const x = E.ex[i], ex = exById(x.e), bw = ex.bw ? getReal().bwAt(E.d) : 0; let b = null;
  if (ex.bw && bw == null) return null;
  for (const s of x.s) { const kg = parseNum(s.kg) || 0, r = parseNum(s.r) || 0; const e = e1rm(kg + (bw || 0), r); if (e != null && (b == null || e > b)) b = e; }
  return b;
}
// Hinweis unter der Stange: neuer Rekord, sonst ab wie vielen Wiederholungen es einer wäre (gleiche Formeln wie die Auswertung)
function e1Text(i) {
  const x = E.ex[i], ex = exById(x.e), R = getReal(), recs = (R.exRecs[x.e] || []).filter(r => r.sid !== E.id), kg = actKg(i);
  if (recs.length && R.exMetric[x.e] === 'reps') {
    const b = Math.max(0, ...recs.map(r => r.maxR)), v = Math.max(0, ...x.s.map(s => Math.round(parseNum(s.r) || 0)));
    return v > b ? `${lm3(1)}<span><b>Neue Bestleistung:</b> ${v}\u00a0Wiederholungen</span>` : `${lm3()}<span>Bestwert ${b}\u00a0Wiederholungen, Rekord ab <b>${b + 1}</b></span>`;
  }
  const v = liveE1(i), best = bestE1(x.e), bw = ex.bw ? R.bwAt(E.d) : 0; if (v == null) return best ? `${lm3()}<span>Bestwert: geschätztes 1RM ${fmtA(best, 1)}\u00a0kg</span>` : '';
  if (best && v > best + .05) return `${lm3(1)}<span><b>Neue Bestleistung:</b> geschätztes 1RM ${fmtA(v, 1)}\u00a0kg, ${fmtS(v - best, 1)}\u00a0kg</span>`;
  let r = 0; if (best && kg != null && bw != null) for (let n = 1; n <= 12; n++) if (e1rm(kg + (bw || 0), n) > best + .05) { r = n; break; }
  return `${lm3()}<span>Geschätztes 1RM <b>${fmtA(v, 1)}\u00a0kg</b>${r ? `, Rekord mit ${fmtA(kg, 2)}\u00a0kg ab <b>${r}</b>\u00a0Wdh.` : best ? `, Bestwert ${fmtA(best, 1)}\u00a0kg` : ''}</span>`;
}
function exSummary() {
  let sets = 0, vol = 0;
  E.ex.forEach(x => { const ex = exById(x.e), bw = ex.bw ? (getReal().bwAt(E.d) || 0) : 0; for (const s of x.s) { const r = parseNum(s.r) || 0; if (r > 0) { sets++; vol += ((parseNum(s.kg) || 0) + bw) * r; } } });
  if (!E.ex.length || !sets) return 'freiwillig';
  return `${E.ex.length} ${E.ex.length === 1 ? 'Übung' : 'Übungen'}, ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}` + (vol ? `, ${fmtA(vol / 1000, 2)}\u00a0t` : '');
}
const setTxt = s => s.r === '' && s.kg === '' ? '–' : `${s.kg === '' ? '0' : esc(String(s.kg))}\u00a0×\u00a0${s.r === '' ? '?' : esc(String(s.r))}`;
const addTxt = i => { const l = E.ex[i].s[E.ex[i].s.length - 1]; return `${ic('plus')}<span>${l && l.kg !== '' && l.r !== '' ? `Satz wiederholen <b>${setTxt(l)}</b>` : 'Satz hinzufügen'}</span>`; };
const sameSets = (a, b) => a.length === b.length && a.every((s, j) => (parseNum(s.kg) || 0) === b[j][0] && (parseNum(s.r) || 0) === b[j][1]);
const dcol = w => ({ white: 'var(--dw)', steel: 'var(--ds)' })[DISC[w][0]] || `var(--${DISC[w][0]})`;

function setsHTML(i) {
  const x = E.ex[i], ex = exById(x.e), on = actJ(i), at = j => `data-i="${i}" data-j="${j}"`;
  let h = `<div class="sr sh" aria-hidden="true"><span>Satz</span><span>${ex.bw ? 'Zusatz in kg' : 'Gewicht in kg'}</span><span>Wiederholungen</span><span></span></div>`;
  x.s.forEach((s, j) => {
    const n = j + 1;
    h += `<div class="sr${j === on ? ' on' : ''}" ${at(j)}><button type="button" class="sn" data-act="set-on" ${at(j)} aria-pressed="${j === on}" aria-label="Satz ${n} auf der Stange zeigen">${n}</button>`
      + `<input data-f="kg" ${at(j)} inputmode="decimal" autocomplete="off" value="${esc(s.kg)}" placeholder="0" aria-label="Satz ${n} Gewicht">`
      + `<span class="rc"><button type="button" data-act="rep" ${at(j)} data-v="-1" aria-label="Satz ${n}, eine Wiederholung weniger">${ic('minus')}</button><input data-f="r" ${at(j)} inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(s.r)}" placeholder="0" aria-label="Satz ${n} Wiederholungen"><button type="button" data-act="rep" ${at(j)} data-v="1" aria-label="Satz ${n}, eine Wiederholung mehr">${ic('plus')}</button></span>`
      + `<button type="button" class="sx" data-act="del-set" ${at(j)} aria-label="Satz ${n} löschen">${ic('close')}</button></div>`;
  });
  return h + `<button type="button" class="adds" id="add-${i}" data-act="add-set" data-i="${i}">${addTxt(i)}</button><div id="sf-${i}">${footHTML(i)}</div>`;
}
// unter den Sätzen: alle ändern, Aufwärmsätze, letztes Mal; passt sich beim Tippen an
function footHTML(i) {
  const x = E.ex[i], last = lastSetsFor(x.e); let h = '';
  const all = x.s.length > 1 ? `<span class="bmp"><span>Alle Sätze</span><button type="button" class="mini" data-act="bump" data-i="${i}" data-v="-2.5" aria-label="Alle Sätze minus 2,5 kg">−2,5</button><button type="button" class="mini" data-act="bump" data-i="${i}" data-v="2.5" aria-label="Alle Sätze plus 2,5 kg">+2,5</button></span>` : '';
  const warm = warmSets(i).length ? `<button type="button" class="mini" data-act="warm" data-i="${i}" aria-expanded="${_warm === i}">Aufwärmsätze</button>` : '';
  if (all || warm) h += `<div class="exf">${all}${warm}</div>${warmHTML(i)}`;
  return h + `<p class="lastt">${last ? `<span>Letztes Mal am ${fDate(last.d)}: ${last.s.map(z => `${fmtA(z[0], 2)}\u00a0×\u00a0${z[1]}`).join(', ')}</span>${sameSets(x.s, last.s) ? '' : `<button type="button" class="mini" data-act="take-last" data-i="${i}">Übernehmen</button>`}` : '<span>Erste Einheit dieser Übung.</span>'}</p>`;
}
function footSync(i) { const f = $('#sf-' + i); if (!f) return; const h = footHTML(i); if (f._h !== h) { f._h = h; f.innerHTML = h; } }
function renderSets(i, focus) {
  const h = $('#sets-' + i); if (!h) return; h.innerHTML = setsHTML(i); updExBar(i);
  if (focus != null) $(`input[data-j="${focus}"][data-f="kg"]`, h)?.focus();
}
// eingeklappte Übung: Scheiben des schwersten Satzes und alle Sätze in einer Zeile
function exRow(x, i) {
  const ex = exById(x.e), top = Math.max(0, ...x.s.map(s => parseNum(s.kg) || 0)), l = top ? loadFor(top, barOf(x.e)).disc.slice(0, 7) : [];
  const mini = l.map(w => `<i style="--c:${dcol(w)};--h:${(DISC[w][2] / 450).toFixed(2)};--w:${(DISC[w][1] / 64).toFixed(2)}"></i>`).join('');
  return `<div class="exr"><button type="button" data-act="ex-open" data-i="${i}" aria-expanded="false"><span class="exm" aria-hidden="true">${mini}</span><span class="exn"><b>${esc(ex.name)}</b><span>${x.s.map(setTxt).join(', ')}</span></span>${ic('chev')}</button><button type="button" class="sx" data-act="del-ex" data-i="${i}" aria-label="${esc(ex.name)} entfernen">${ic('close')}</button></div>`;
}
function strengthHTML() {
  let h = `<section class="exs"><h3 class="exsh">Übungen und Sätze <span class="muted" id="ex-sum">${esc(exSummary())}</span></h3>`; const o = openIx();
  if (!E.ex.length) {
    const tpl = getReal().sessions.filter(s => typeById(s.t).kind === 'strength' && Array.isArray(s.ex) && s.ex.length && s.id !== E.id).slice(-4).reverse();
    h += '<div class="ldr leer" aria-hidden="true"><i class="lb"></i><div class="ls"><i class="lbar"></i><i class="lend"></i></div><div class="ldn"><p class="lcap">Wähle eine Übung, dann belädt sich die Stange.</p></div></div>';
    if (tpl.length) h += `<h4>Wie ein früheres Training</h4><div class="tpls">${tpl.map(s => `<button type="button" class="tpl" data-act="tpl" data-v="${esc(s.id)}"><b>${esc(fDay(s.d))}</b><span>${esc(sessionTitle(s))}</span></button>`).join('')}</div>`;
  }
  E.ex.forEach((x, i) => {
    if (i !== o) { h += exRow(x, i); return; } const ex = exById(x.e);
    h += `<article class="exc" data-i="${i}"><div class="exh"><b>${esc(ex.name)}</b><button type="button" class="sx" data-act="del-ex" data-i="${i}" aria-label="${esc(ex.name)} entfernen">${ic('trash')}</button></div>${ldrHTML(i)}<div class="e1" id="e1-${i}">${e1Text(i)}</div><div class="sets" id="sets-${i}">${setsHTML(i)}</div></article>`;
  });
  return h + `<button type="button" class="btn ghost wide addx" data-act="add-ex">${ic('plus')}Übung hinzufügen</button></section>`;
}

// ----- Übungsauswahl -----
function renderPicker() {
  let p = $('#picker');
  if (!p) {
    p = document.createElement('div'); p.id = 'picker'; p.className = 'picker';
    p.innerHTML = `<div class="pk-h"><button type="button" class="icon-btn" data-act="pk-close" aria-label="Zurück">${ic('back')}</button><span class="iu search" style="flex:1;max-width:none"><input type="search" id="pk-q" placeholder="Übung suchen oder neu anlegen" autocomplete="off" enterkeyhint="search"></span></div><div class="pk-b" id="pk-b"></div>`;
    $('.sheet').appendChild(p); $('#pk-q').value = E.pq || '';
  }
  renderPickerList();
}
const pkInfo = e => { const l = lastSetsFor(e.id); if (!l) return `${esc(e.group)}${e.bw ? ', Körpergewicht' : ''}`; const t = l.s.reduce((a, b) => b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a); return `${fmtA(t[0], 2)}\u00a0×\u00a0${t[1]} am ${fDate(l.d)}`; };
function renderPickerList() {
  const q = (E.pq || '').trim().toLowerCase(), R = getReal();
  const recent = []; for (let i = R.sessions.length - 1; i >= 0 && recent.length < 6; i--) for (const x of R.sessions[i].ex || []) if (!recent.includes(x.e) && S.settings.exercises.some(e => e.id === x.e && !e.arch)) recent.push(x.e);
  const list = S.settings.exercises.filter(e => !e.arch && (!q || e.name.toLowerCase().includes(q)));
  const item = e => `<button type="button" class="pk" data-act="pick" data-v="${esc(e.id)}"><b>${esc(e.name)}</b><span class="muted">${pkInfo(e)}</span></button>`, grp = (n, l) => `<h3 class="h3">${n}</h3><div class="pkg">${l.map(item).join('')}</div>`;
  let h = '';
  if (!q && recent.length) h += grp('Zuletzt', recent.map(exById));
  for (const g of GROUPS) { const l = list.filter(e => e.group === g); if (l.length) h += grp(g, l); }
  if (q && !list.some(e => e.name.toLowerCase() === q)) h += `<div class="newex"><h3 class="h3">Neue Übung „${esc(E.pq.trim())}“</h3><div class="frow"><label class="fld"><span>Muskelgruppe</span><select id="nx-g">${GROUPS.map(g => `<option>${g}</option>`).join('')}</select></label></div><label class="cb"><input type="checkbox" id="nx-bw"> Körpergewichtsübung (Last = Zusatzgewicht)</label><label class="cb"><input type="checkbox" id="nx-bar"> Langhantel (Scheiben-Grafik)</label><button type="button" class="btn" data-act="new-ex">Anlegen und hinzufügen</button></div>`;
  if (!h) h = '<p class="muted pad">Keine Übung gefunden.</p>';
  $('#pk-b').innerHTML = h;
}
function openEx(i) {
  _open = i; _warm = null; _ldFresh = true; renderSheet(); const c = $('#sh-body .exc'); if (!c) return;
  const b = $('#sh-body'), y = c.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - $('#sh-head').offsetHeight - 14; b.scrollTo({ top: Math.max(0, y), behavior: calm() ? 'auto' : 'smooth' });
}
function addExercise(id) {
  const last = lastSetsFor(id);
  E.ex.push({ e: id, s: last ? last.s.map(z => ({ kg: str(z[0]), r: str(z[1]) })) : [{ kg: '', r: '' }] });
  E.picker = false; E.pq = ''; const p = $('#picker'); if (p) p.remove(); openEx(E.ex.length - 1); saveDraftSoon();
}
