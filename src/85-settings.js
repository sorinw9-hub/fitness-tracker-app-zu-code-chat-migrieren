// ---------- Einstellungen, Backup, Export, Apple Health ----------
const IO = { html: '', cls: '' };
const AH = { state: 'idle', res: null, p: 0, msg: '', map: {}, body: { kg: true, bf: true, wc: true }, from: '', dupes: true, writing: null };
const AH_NAMES = { Running: 'Laufen', Cycling: 'Radfahren', Swimming: 'Schwimmen', MartialArts: 'Kampfsport', TraditionalStrengthTraining: 'Krafttraining', FunctionalStrengthTraining: 'Funktionelles Krafttraining', Yoga: 'Yoga', Flexibility: 'Beweglichkeit', Pilates: 'Pilates', MindAndBody: 'Mind & Body', Cooldown: 'Cooldown', CoreTraining: 'Core-Training', HighIntensityIntervalTraining: 'HIIT', CrossTraining: 'Cross-Training', MixedCardio: 'Gemischtes Cardio', Walking: 'Gehen', Hiking: 'Wandern', Elliptical: 'Crosstrainer', Rowing: 'Rudern', StairClimbing: 'Treppensteigen', Boxing: 'Boxen', Kickboxing: 'Kickboxen', Wrestling: 'Ringen', DownhillSkiing: 'Ski Alpin', SnowSports: 'Schneesport', Soccer: 'Fußball', Other: 'Sonstiges' };
const AH_DEFAULT = { Running: 'lauf', Cycling: 'rad', Swimming: 'schwimmen', MartialArts: 'judo', Wrestling: 'judo', Yoga: 'mobility', Flexibility: 'mobility', Pilates: 'mobility', MindAndBody: 'mobility', Cooldown: 'mobility' };

const ICON_NAMES = { dumbbell: 'Hantel', kettlebell: 'Kettlebell', run: 'Laufen', bike: 'Rad', swim: 'Schwimmen', shield: 'Schild', fist: 'Faust', whistle: 'Pfeife', timer: 'Stoppuhr', belt: 'Gürtel', lotus: 'Yoga', mountain: 'Berg', ball: 'Ball', bolt: 'Blitz', heart: 'Herz', target: 'Ziel', spark: 'Stern' };
const THEMES = [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']];
function applyTheme() {
  const t = S.theme || 'auto', root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0b0b0c' : '#f1f1ef';
  Stage.theme(); Dial.resize(); Steck.licht(); zfLicht(); sheetLicht(); if (E && $('#tk-s')) runSync(true);
}

function typeEditor(t, st) {
  const id = esc(t.id), used = {};
  for (const o of st.types) if (!o.arch && o !== t && o.slot >= 0) used[o.slot] = o.name;
  const sw = SLOT_NAMES.map(([v, l]) => { const u = used[v] && !t.arch ? `, getauscht mit „${used[v]}“` : ''; return `<button type="button" class="sw" data-act="ty-slot" data-ty="${id}" data-v="${v}" aria-pressed="${t.slot === v}" style="--tc:${v < 0 ? 'var(--cx)' : `var(--c${v})`}" title="${esc(l + (used[v] ? ' · ' + used[v] : ''))}" aria-label="${esc(l + u)}">${used[v] ? '<i></i>' : ''}</button>`; }).join('');
  const icons = TYPE_ICONS.map(k => `<button type="button" data-act="ty-icon" data-ty="${id}" data-v="${k}" aria-pressed="${typeIcon(t) === k}" aria-label="Symbol ${esc(ICON_NAMES[k] || k)}" title="${esc(ICON_NAMES[k] || k)}">${ic(k)}</button>`).join('');
  const kindOpts = Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${t.kind === k ? 'selected' : ''}>${l}</option>`).join('');
  let h = `<div class="editor" style="${tint(t)}"><div class="frow"><label class="fld"><span>Name</span><input data-ty="${id}" data-k="name" value="${esc(t.name)}" autocomplete="off"></label><label class="fld"><span>Erfassung</span><select data-ty="${id}" data-k="kind">${kindOpts}</select></label></div>`;
  if (t.kind === 'distance') h += `<div class="frow"><label class="fld"><span>Einheit</span><select data-ty="${id}" data-k="unit"><option value="km" ${t.unit === 'km' ? 'selected' : ''}>Kilometer</option><option value="m" ${t.unit === 'm' ? 'selected' : ''}>Meter</option></select></label><label class="fld"><span>Tempo</span><select data-ty="${id}" data-k="pace"><option value="minkm" ${t.pace === 'minkm' ? 'selected' : ''}>Pace in min/km</option><option value="kmh" ${t.pace === 'kmh' ? 'selected' : ''}>km/h</option><option value="min100" ${t.pace === 'min100' ? 'selected' : ''}>min/100 m</option></select></label></div>`;
  if (t.kind === 'score') {
    const w = t.wod || { cap: null, mv: [] };
    h += `<div class="fld"><span>Workout pro Runde</span><div>${w.mv.map((m, i) => `<div class="wodr"><input data-wod="${id}" data-i="${i}" data-k="name" value="${esc(m[0])}" aria-label="Bewegung ${i + 1}" autocomplete="off"><span class="iu"><input data-wod="${id}" data-i="${i}" data-k="reps" inputmode="numeric" pattern="[0-9]*" value="${m[1]}" aria-label="Wiederholungen Bewegung ${i + 1}"><i>Wdh.</i></span><button type="button" class="mini x" data-act="wod-del" data-ty="${id}" data-i="${i}" aria-label="Bewegung entfernen"${w.mv.length < 2 ? ' disabled' : ''}>${ic('close')}</button></div>`).join('')}</div><div><button type="button" class="linkbtn" data-act="wod-add" data-ty="${id}">+ Bewegung</button></div></div>`
      + `<div class="frow"><label class="fld"><span>Zeitlimit</span><span class="iu"><input data-wod="${id}" data-k="cap" inputmode="numeric" pattern="[0-9]*" value="${w.cap ?? ''}" placeholder="optional"><i>min</i></span></label><div class="fld out"><span>Wiederholungen pro Runde</span><b>${wodReps(t)}</b></div></div>`;
  }
  h += `<div class="fld"><span>Farbe</span><div class="swatches">${sw}</div><span class="hint">Belegte Farben sind markiert. Wählst du eine, tauschen die beiden Arten ihre Farben.</span></div>`;
  h += `<div class="fld"><span>Symbol</span><div class="icongrid">${icons}</div></div>`;
  h += `<label class="cb"><input type="checkbox" data-ty="${id}" data-k="arch" ${t.arch ? 'checked' : ''}> Archivieren: aus der Auswahl ausblenden, Einträge bleiben</label>`;
  return h + `<div class="btns"><a class="btn ghost sm" href="#art-${encodeURIComponent(t.id)}">${ic('chart')}Auswertung öffnen</a></div></div>`;
}
function exEditor(e) {
  const id = esc(e.id);
  return `<div class="editor"><div class="frow"><label class="fld"><span>Name</span><input data-xe="${id}" data-k="name" value="${esc(e.name)}" autocomplete="off"></label><label class="fld"><span>Muskelgruppe</span><select data-xe="${id}" data-k="group">${GROUPS.map(x => `<option ${x === e.group ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>`
    + `<div class="cbs"><label class="cb"><input type="checkbox" data-xe="${id}" data-k="bw" ${e.bw ? 'checked' : ''}> Körpergewicht zählt mit</label><label class="cb"><input type="checkbox" data-xe="${id}" data-k="bar" ${e.bar ? 'checked' : ''}> Langhantel (Scheiben-Grafik)</label><label class="cb"><input type="checkbox" data-xe="${id}" data-k="arch" ${e.arch ? 'checked' : ''}> Archivieren</label></div></div>`;
}

VIEWS.einstellungen = () => {
  const st = S.settings, g = st.goals, R = getReal();
  const cnt = { s: R.sessions.length, b: R.body.length };
  const srow = (key, icon, label, note, val, unit, ph, dec) => `<label class="srow"><span class="av sm" style="--tc:var(--brand)">${ic(icon)}</span><span class="cm"><b>${label}</b><span>${note}</span></span><span class="iu"><input data-s="${key}" inputmode="${dec ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(val)}" placeholder="${ph}" aria-label="${label}">${unit ? `<i>${unit}</i>` : ''}</span></label>`;
  const goals = `<section class="group" id="sec-goals"><h2>Ziele</h2><p class="note">Ziele bestimmen, wie voll die Stange auf „Heute“ wird, und erscheinen als Linien in den Diagrammen.</p>`
    + srow('perWeek', 'calendar', 'Trainings pro Woche', 'Freie Plätze auf der Stange und Wochenserie', g.perWeek ?? '', '', '4')
    + srow('minWeek', 'clock', 'Trainingszeit pro Woche', 'Zeitbalken auf „Heute“, sonst Ø der 4 Wochen davor', g.minWeek != null ? str(+(g.minWeek / 60).toFixed(2)) : '', 'h', '–', true)
    + srow('kmWeek', 'route', 'Laufkilometer pro Woche', 'Laufbalken auf „Heute“ und Ausdauer-Diagramm', g.kmWeek != null ? str(g.kmWeek) : '', 'km', '–', true)
    + srow('weight', 'scale', 'Zielgewicht', 'Marke auf der Waage und Linie im Gewichtsverlauf mit Prognose', g.weight != null ? str(g.weight) : '', 'kg', '–', true) + `</section>`;
  const typeCells = st.types.map(t => {
    const n = R.sessions.filter(s => s.t === t.id).length, open = S.editType === t.id;
    const dupe = !t.arch && t.slot >= 0 && st.types.some(o => o !== t && !o.arch && o.slot === t.slot);
    return `<button type="button" class="cell${t.arch ? ' arch' : ''}" data-act="ty-open" data-v="${esc(t.id)}" aria-expanded="${open}">${avatar(t)}<span class="cm"><b>${esc(t.name)}</b><span>${esc(KINDS[t.kind])} · ${n} ${n === 1 ? 'Eintrag' : 'Einträge'}${t.arch ? ' · archiviert' : ''}${dupe ? ' · <span class="warnc">Farbe doppelt</span>' : ''}</span></span>${ic('chev', 'chev')}</button>` + (open ? typeEditor(t, st) : '');
  }).join('');
  const kindOpts = Object.entries(KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  const types = `<section class="group" id="sec-types"><h2>Trainingsarten</h2><p class="note">Antippen für Name, Farbe, Symbol und Erfassung. Neue Arten legst du am schnellsten direkt beim Erfassen an.</p>${typeCells}`
    + `<div class="inrow"><div class="addrow"><input id="nt-name" placeholder="Neue Trainingsart, z. B. Sport" aria-label="Name der neuen Trainingsart" autocomplete="off"><select id="nt-kind" aria-label="Erfassung">${kindOpts}</select><button type="button" class="btn" data-act="add-type">${ic('plus')}Hinzufügen</button></div></div></section>`;
  const exUse = {}; for (const s of R.sessions) for (const x of s.ex || []) exUse[x.e] = (exUse[x.e] || 0) + 1;
  const exCells = GROUPS.map(gname => {
    const l = st.exercises.filter(e => e.group === gname).sort((a, b) => a.name.localeCompare(b.name, 'de')); if (!l.length) return '';
    return `<h3 class="h3">${gname}</h3>` + l.map(e => { const open = S.editEx === e.id, bits = [e.bar ? 'Langhantel' : '', e.bw ? 'Körpergewicht' : '', exUse[e.id] ? `${exUse[e.id]} ${exUse[e.id] === 1 ? 'Einheit' : 'Einheiten'}` : '', e.arch ? 'archiviert' : ''].filter(Boolean); return `<button type="button" class="cell${e.arch ? ' arch' : ''}" data-act="ex-open" data-v="${esc(e.id)}" aria-expanded="${open}"><span class="cm"><b>${esc(e.name)}</b>${bits.length ? `<span>${esc(bits.join(' · '))}</span>` : ''}</span>${ic('chev', 'chev')}</button>` + (open ? exEditor(e) : ''); }).join('');
  }).join('');
  const exs = `<section class="group" id="sec-ex"><h2>Übungen</h2><p class="note">„Körpergewicht“ rechnet dein Gewicht in e1RM und Volumen ein. „Langhantel“ zeigt die beladene Stange.</p>${exCells}`
    + `<div class="inrow"><div class="addrow"><input id="ne-name" placeholder="Neue Übung, z. B. Frontkniebeuge" aria-label="Name der neuen Übung" autocomplete="off"><select id="ne-group" aria-label="Muskelgruppe">${GROUPS.map(x => `<option>${x}</option>`).join('')}</select><button type="button" class="btn" data-act="add-ex2">${ic('plus')}Hinzufügen</button></div></div></section>`;
  const look = `<section class="group" id="sec-look"><h2>Darstellung</h2><div class="inrow" style="border-top:0;padding-top:6px"><div class="seg" role="group" aria-label="Erscheinungsbild">${THEMES.map(([k, l]) => `<button type="button" data-act="theme" data-v="${k}" aria-pressed="${(S.theme || 'auto') === k}">${k === 'light' ? ic('sun') : k === 'dark' ? ic('moon') : ''}${l}</button>`).join('')}</div><p class="note">Gilt für dieses Gerät. „Automatisch“ folgt der Einstellung von iPadOS.</p></div></section>`;
  const where = S.mode === 'cloud' ? 'Deine Einträge liegen privat in der Datenbank dieses Artefakts unter deinem Claude-Konto und sind auf iPhone, iPad und Mac gleich. Nur du siehst sie, auch wenn du den Tracker teilst.' : 'Diese Ansicht speichert nur im Browser dieses Geräts. Öffne den Tracker in Claude, damit deine Einträge zwischen Geräten synchronisieren.';
  const data = `<section class="group" id="sec-data"><h2>Daten</h2><p class="note">${esc(where)}</p><p class="note">${cnt.s} Trainings · ${cnt.b} Körpermessungen${R.first ? ' · seit ' + fDateY(R.first) : ''}</p><div class="inrow">`
    + `<div class="btns" style="margin-top:0"><button type="button" class="btn" data-act="backup">${ic('download')}Backup speichern</button><label class="btn ghost file">${ic('upload')}Backup einspielen<input type="file" id="bk-file" accept=".json,application/json"></label></div>`
    + `<div class="btns"><button type="button" class="btn ghost sm" data-act="csv" data-v="trainings">${ic('table')}CSV Trainings</button><button type="button" class="btn ghost sm" data-act="csv" data-v="saetze">${ic('table')}CSV Sätze</button><button type="button" class="btn ghost sm" data-act="csv" data-v="koerper">${ic('table')}CSV Körperwerte</button></div>`
    + `<div id="io-msg" class="iomsg ${IO.cls}" ${IO.html ? '' : 'hidden'}>${IO.html}</div>`
    + `<details class="danger-z"><summary>Alle Trainings und Körperwerte löschen</summary><p class="note" style="padding:0">Speichere vorher ein Backup. Einstellungen, Übungen und Ziele bleiben erhalten.</p><div class="addrow"><input id="wipe-c" placeholder="LÖSCHEN eintippen" autocomplete="off" aria-label="Bestätigung"><button type="button" class="btn danger" data-act="wipe">Endgültig löschen</button></div></details></div></section>`;
  const health = `<section class="group" id="sec-ah"><h2>Apple Health importieren</h2><p class="note">Holt Läufe, Radfahrten, Schwimmen und weitere Workouts deiner Apple Watch sowie Gewicht, Körperfett und Bauchumfang. Mehrfaches Importieren erzeugt keine Doppelungen.</p><div class="inrow">`
    + `<ol class="steps"><li>Health-App öffnen, oben rechts auf dein Profilbild tippen.</li><li>„Alle Gesundheitsdaten exportieren“ wählen und „In Dateien sichern“.</li><li>Hier die Datei <b>export.zip</b> auswählen (oder die entpackte export.xml).</li></ol>`
    + `<label class="btn file">${ic('watch')}Export-Datei auswählen<input type="file" id="ah-file" accept=".zip,.xml,application/zip,text/xml"></label><div id="ah-box">${ahBox()}</div></div></section>`;
  const install = `<section class="group" id="sec-install"><h2>Als App auf dem iPad</h2><div class="inrow"><ol class="steps"><li>Den Link dieses Trackers in Safari öffnen.</li><li>Teilen-Symbol, dann „Zum Home-Bildschirm“. Falls angeboten, „Als Web-App öffnen“ aktiv lassen, dann „Hinzufügen“.</li><li>Beim ersten Start einmal mit deinem Claude-Konto anmelden. Danach startet der Tracker vom Home-Bildschirm wie eine App.</li></ol></div></section>`;
  const demo = !cnt.s && !cnt.b ? `<section class="group"><h2>Beispieldaten</h2><p class="note">Zeigt den Tracker mit erfundenen Trainings, solange du nichts eingetragen hast.</p><div class="inrow"><button type="button" class="btn ghost" data-act="${S.demo ? 'demo-off' : 'demo-on'}">${S.demo ? 'Beispieldaten ausblenden' : 'Beispieldaten anzeigen'}</button></div></section>` : '';
  // Auf der Stange: je Trainingsart eine Scheibe, antippen öffnet sie zum Bearbeiten; das Licht der Halle ist der Schalter für Hell und Dunkel
  const act = st.types.filter(t => !t.arch), used = id => R.sessions.filter(s => s.t === id).length;
  const items = fitPlates(act.map(t => ({ t, n: used(t.id) })).sort((a, b) => b.n - a.n).map(({ t, n }) => ({ key: 't' + t.id, tid: t.id, c: slotKey(t), t: 40, l: { top: t.name.toUpperCase(), bot: n + (n === 1 ? ' EINTRAG' : ' EINTRÄGE') } })), 396);
  const th = S.theme || 'auto', lamp = `<div class="lamp"><span class="klabel">Licht in der Halle</span><div class="seg" role="group" aria-label="Erscheinungsbild">${THEMES.map(([k, l]) => `<button type="button" data-act="theme" data-v="${k}" aria-pressed="${th === k}">${k === 'light' ? ic('sun') : k === 'dark' ? ic('moon') : ''}${l}</button>`).join('')}</div></div>`;
  const jump = `<div class="chips">${[['sec-goals', 'Ziele'], ['sec-types', 'Trainingsarten'], ['sec-ex', 'Übungen'], ['sec-ah', 'Apple Health'], ['sec-data', 'Daten']].map(([v, l]) => `<button type="button" class="chip" data-act="jump" data-v="${v}">${l}</button>`).join('')}</div>`;
  const hero = heroStage({
    spec: { id: 'einstellungen', scene: 'sleeve', tint: items.length ? items[items.length - 1].c : 'c0', items: items.length ? items : ghosts(3), alt: altBar(items), onTap: p => { if (p && p.tid) { S.editType = p.tid; render(); $('.cell[aria-expanded=true]', $('#sec-types'))?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); } } },
    kick: { ok: 'Synchronisiert', loc: 'Nur auf diesem Gerät gespeichert' }[S.mode === 'cloud' ? 'ok' : 'loc'], title: 'Einstellungen', sub: `${act.length} Trainingsarten · ${st.exercises.filter(e => !e.arch).length} Übungen · ${cnt.s} Trainings`, dcls: 'dset', dock: [['ds', lamp], ['dx', jump]],
  });
  return hero + page(`<div class="cols"><div class="col">${goals}${types}${health}${install}</div><div class="col">${look}${data}${demo}${exs}</div></div>`);
};

function settingsChange(el) {
  const st = clone(S.settings);
  if (el.dataset.s) {
    const k = el.dataset.s, v = parseNum(el.value);
    st.goals[k] = k === 'perWeek' ? (v != null && v >= 0 ? Math.round(v) : null) : k === 'minWeek' ? (v > 0 ? Math.round(v * 60) : null) : (v > 0 ? v : null);
    Store.saveSettings(st); toast('Ziel gespeichert'); onData(); return;
  }
  if (el.dataset.wod) {
    const t = st.types.find(x => x.id === el.dataset.wod); if (!t) return;
    const w = t.wod = normWod(t.wod) || { cap: null, mv: [['Wiederholungen', 1]] };
    if (el.dataset.k === 'cap') { const v = parseNum(el.value); w.cap = v > 0 ? Math.round(v) : null; }
    else { const m = w.mv[+el.dataset.i]; if (!m) return; if (el.dataset.k === 'name') { if (!el.value.trim()) return; m[0] = el.value.trim(); } else { const v = Math.round(parseNum(el.value) || 0); if (v < 1 || v > 999) { toast('Wiederholungen zwischen 1 und 999'); return; } m[1] = v; } }
    Store.saveSettings(st); onData(); return;
  }
  if (el.dataset.ty) {
    const t = st.types.find(x => x.id === el.dataset.ty); if (!t) return; const k = el.dataset.k;
    if (k === 'name') { if (!el.value.trim()) return; t.name = el.value.trim(); }
    else if (k === 'kind') { t.kind = el.value; if (t.kind === 'score' && !t.wod) t.wod = /^cindy$/i.test(t.name.trim()) ? clone(CINDY) : null; }
    else if (k === 'unit' || k === 'pace') t[k] = el.value;
    else { t.arch = el.checked; if (!t.arch && t.slot >= 0 && st.types.some(o => o !== t && !o.arch && o.slot === t.slot)) t.slot = freeSlot(st.types, t); }
    Store.saveSettings(st); onData(); return;
  }
  if (el.dataset.xe) { const e = st.exercises.find(x => x.id === el.dataset.xe); if (!e) return; const k = el.dataset.k; if (k === 'name') { if (!el.value.trim()) return; e.name = el.value.trim(); } else if (k === 'group') e.group = el.value; else e[k] = el.checked; Store.saveSettings(st); onData(); }
}
function updType(id, fn) { const st = clone(S.settings), t = st.types.find(x => x.id === id); if (!t) return; fn(t, st); Store.saveSettings(st); onData(); }
// picking a colour another active type uses swaps the two, so colours stay unique
function setSlot(id, v) {
  updType(id, (t, st) => { if (v >= 0 && !t.arch) { const o = st.types.find(x => x !== t && !x.arch && x.slot === v); if (o) o.slot = t.slot; } t.slot = v; });
}
function addType() {
  const name = $('#nt-name').value.trim(), kind = $('#nt-kind').value; if (!name) return;
  const t = createType(name, kind); S.editType = t.id; onData(); toast(t.existed ? `„${t.name}“ gibt es schon` : `„${t.name}“ hinzugefügt`);
}
function addEx2() {
  const name = $('#ne-name').value.trim(); if (!name) return;
  const id = 'x' + uid().slice(-7);
  Store.saveSettings({ ...S.settings, exercises: [...S.settings.exercises, { id, name, group: $('#ne-group').value, bw: false, bar: false }] }); S.editEx = id; toast(`„${name}“ hinzugefügt`); onData();
}
function ioMsg(html, cls) { IO.html = html || ''; IO.cls = cls || ''; const el = $('#io-msg'); if (!el) return; el.hidden = !html; el.className = 'iomsg ' + IO.cls; el.innerHTML = IO.html; }

// ----- file output: downloads capability, else copy -----
async function offerFile(filename, data) {
  if (S.dl) {
    try { await S.dl.save({ filename, data }); ioMsg(`${esc(filename)} gespeichert.`, 'ok'); return; }
    catch (e) { if (e && e.code === 'declined') { ioMsg('Abgebrochen.'); return; } if (e && e.code === 'rate_limited') { ioMsg('Gerade läuft schon ein Speichern-Dialog.'); return; } }
  }
  try { await navigator.clipboard.writeText(typeof data === 'string' ? data : ''); ioMsg(`Speichern ist hier nicht verfügbar. Der Inhalt von ${esc(filename)} liegt jetzt in der Zwischenablage.`, 'ok'); }
  catch (e) { ioMsg('Speichern und Kopieren sind in dieser Ansicht nicht möglich. Öffne den Tracker in Claude.', 'bad'); }
}
function backupJSON() { return JSON.stringify({ app: 'trainingslog', v: 1, exported: new Date().toISOString(), settings: S.settings, months: S.months }); }
const csvCell = v => { if (v == null) return ''; let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = rows => '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
function exportCSV(kind) {
  const R = getReal();
  if (kind === 'trainings') {
    const rows = [['Datum', 'Art', 'Dauer_min', 'RPE', 'Distanz_km', 'Zeit_s', 'Pace', 'HF_bpm', 'Hoehenmeter', 'Laufart', 'Uebungen', 'Saetze', 'Volumen_kg', 'Notiz']];
    for (const s of R.sessions) { const t = typeById(s.t), p = paceVal(t, s); rows.push([s.d, t.name, durMin(s) != null ? Math.round(durMin(s)) : null, s.rpe, s.km != null ? +(+s.km).toFixed(3) : null, s.sec, p != null ? paceFmt(t, p) : null, s.hr, s.hm, (RUNTYPES.find(x => x[0] === s.rt) || [])[1], Array.isArray(s.ex) ? s.ex.map(x => exById(x.e).name).join(', ') : null, s._sets || null, s._vol ? Math.round(s._vol) : null, s.n]); }
    return offerFile(`trainings-${today()}.csv`, csv(rows));
  }
  if (kind === 'saetze') {
    const rows = [['Datum', 'Uebung', 'Muskelgruppe', 'Satz', 'Gewicht_kg', 'Wdh', 'e1RM_kg']];
    for (const s of R.sessions) if (Array.isArray(s.ex)) for (const x of s.ex) { const ex = exById(x.e), bw = ex.bw ? R.bwAt(s.d) : 0; (x.s || []).forEach((z, i) => { const e = e1rm((+z[0] || 0) + (bw || 0), +z[1]); rows.push([s.d, ex.name, ex.group, i + 1, z[0], z[1], e != null ? +e.toFixed(1) : null]); }); }
    return offerFile(`saetze-${today()}.csv`, csv(rows));
  }
  const rows = [['Datum', 'Gewicht_kg', 'Trend_7d_kg', 'KFA_pct', 'Bauchumfang_cm']];
  for (const b of R.body) rows.push([b.d, b.kg, b.tr != null ? +b.tr.toFixed(2) : null, b.bf, b.wc]);
  return offerFile(`koerperwerte-${today()}.csv`, csv(rows));
}

// ----- merge months (backup or import) -----
async function writeBatches(byMonth, onStep) {
  const ids = Object.keys(byMonth).sort(); let i = 0, ok = 0;
  for (const mid of ids) { i++; const r = await Store.writeMonth(mid, byMonth[mid]); if (r !== false) ok++; onStep && onStep(i, ids.length); if (S.mode === 'cloud') await new Promise(r2 => setTimeout(r2, 120)); }
  onData(); return { ok, n: ids.length };
}
async function importBackup(file) {
  let j; try { j = JSON.parse(await file.text()); } catch (e) { ioMsg('Die Datei ist kein gültiges Backup.', 'bad'); return; }
  if (!j || j.app !== 'trainingslog' || !isObj(j.months)) { ioMsg('Die Datei ist kein Backup dieses Trackers.', 'bad'); return; }
  const by = {}; let ns = 0, nb = 0;
  for (const [mid, m] of Object.entries(j.months)) {
    if (!/^m-\d{4}-\d{2}$/.test(mid) || !isObj(m)) continue;
    const cur = S.months[mid] || {}, patch = { s: {}, w: {} };
    for (const [id, e] of Object.entries(m.s || {})) { if (!isObj(e) || !/^\d{4}-\d{2}-\d{2}$/.test(e.d || '')) continue; const c = (cur.s || {})[id]; if (!c || (e.u || 0) > (c.u || 0)) { patch.s[id] = e; if (!e.del) ns++; } }
    for (const [d, b] of Object.entries(m.w || {})) { if (!isObj(b) || !/^\d{4}-\d{2}-\d{2}$/.test(d)) continue; const c = (cur.w || {})[d]; if (!c || (b.u || 0) > (c.u || 0)) { patch.w[d] = b; if (!b.del) nb++; } }
    if (Object.keys(patch.s).length || Object.keys(patch.w).length) by[mid] = patch;
  }
  if (isObj(j.settings)) {
    const bs = normSettings(j.settings), st = clone(S.settings);
    for (const t of bs.types) if (!st.types.some(x => x.id === t.id)) st.types.push(t);
    for (const e of bs.exercises) if (!st.exercises.some(x => x.id === e.id)) st.exercises.push(e);
    st.demoOff = true; await Store.saveSettings(st);
  }
  if (!Object.keys(by).length) { ioMsg('Alles aus dem Backup ist schon vorhanden.', 'ok'); return; }
  ioMsg('Spiele Backup ein …');
  const r = await writeBatches(by, (i, n) => ioMsg(`Spiele Backup ein … ${i}/${n} Monate`));
  ioMsg(`${ns} Trainings und ${nb} Körpermessungen übernommen${r.ok < r.n ? `, ${r.n - r.ok} Monate fehlgeschlagen` : ''}.`, r.ok < r.n ? 'bad' : 'ok');
}
async function wipe() {
  if (($('#wipe-c').value || '').trim().toUpperCase() !== 'LÖSCHEN') { ioMsg('Zum Bestätigen LÖSCHEN eintippen.', 'bad'); return; }
  await Store.wipeAll(); onData(); toast('Alle Einträge gelöscht');
}

// ----- Apple Health -----
function ahBox() {
  if (AH.state === 'idle') return '';
  if (AH.state === 'reading') return `<div class="prog"><div class="pbar2"><span style="width:${(AH.p * 100).toFixed(1)}%"></span></div><p class="note">Lese ${esc(AH.msg)} … ${fmt(AH.p * 100, 0)} %. Große Exporte brauchen eine Minute, die App bleibt bedienbar.</p></div>`;
  if (AH.state === 'error') return `<p class="iomsg bad">${esc(AH.msg)}</p>`;
  if (AH.state === 'done') return `<p class="iomsg ok">${esc(AH.msg)}</p>`;
  const res = AH.res, kinds = {};
  for (const w of res.workouts) (kinds[w.a] = kinds[w.a] || []).push(w);
  const typeOpts = (a, cur) => `<option value="">nicht importieren</option>` + S.settings.types.filter(t => !t.arch).map(t => `<option value="${esc(t.id)}" ${cur === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const rows = Object.entries(kinds).sort((a, b) => b[1].length - a[1].length).map(([a, l]) => {
    const first = l.reduce((m, w) => w.d < m ? w.d : m, l[0].d), last = l.reduce((m, w) => w.d > m ? w.d : m, l[0].d);
    const span = first === last ? fDateY(last) : `${fDate(first)}${first.slice(0, 4) !== last.slice(0, 4) ? first.slice(0, 4) : ''} – ${fDateY(last)}`;
    return `<div class="ahrow"><div><b>${esc(AH_NAMES[a] || a)}</b><span>${l.length} Workout${l.length === 1 ? '' : 's'} · ${span}</span></div><select data-ahmap="${esc(a)}" aria-label="Ziel für ${esc(AH_NAMES[a] || a)}">${typeOpts(a, AH.map[a])}</select></div>`;
  }).join('');
  const b = res.body, bl = [['kg', 'Gewicht', b.kg.length], ['bf', 'Körperfett', b.bf.length], ['wc', 'Bauchumfang', b.wc.length]].filter(x => x[2]);
  return `<div class="ahprev"><p class="note">Gefunden in ${esc(res.file)}: ${res.workouts.length} Workout${res.workouts.length === 1 ? '' : 's'}, ${b.kg.length} Gewichtstag${b.kg.length === 1 ? '' : 'e'}. ${rows ? 'Rechts wählst du die Trainingsart, unter der sie landen.' : ''}</p>`
    + (rows ? `<div class="ahrows">${rows}</div>` : '')
    + (bl.length ? `<div class="cbs">${bl.map(([k, l, n]) => `<label class="cb"><input type="checkbox" data-ahbody="${k}" ${AH.body[k] ? 'checked' : ''}> ${l} (${n} Tag${n === 1 ? '' : 'e'})</label>`).join('')}</div>` : '')
    + `<div class="frow"><label class="fld"><span>Nur ab Datum (optional)</span><input type="date" id="ah-from" value="${esc(AH.from)}"></label></div>`
    + `<label class="cb"><input type="checkbox" id="ah-dupes" ${AH.dupes ? 'checked' : ''}> Tage überspringen, an denen du dieselbe Trainingsart schon selbst erfasst hast</label>`
    + `<p class="note">Kraft-Workouts der Watch enthalten keine Sätze. Importiert zählen sie nur für Häufigkeit und Trainingszeit.</p>`
    + `<div class="btns"><button type="button" class="btn" data-act="ah-import">Importieren</button><button type="button" class="btn ghost" data-act="ah-cancel">Abbrechen</button></div></div>`;
}
function ahRefresh() { const b = $('#ah-box'); if (b) b.innerHTML = ahBox(); }
function ahStart(file) {
  if (!file) return;
  if (typeof DecompressionStream === 'undefined' && /\.zip$/i.test(file.name)) { AH.state = 'error'; AH.msg = 'Dieser Browser kann ZIP-Dateien nicht entpacken. Entpacke export.zip in der Dateien-App und wähle die export.xml.'; ahRefresh(); return; }
  AH.state = 'reading'; AH.p = 0; AH.msg = file.name; ahRefresh();
  let w;
  try { w = new Worker(URL.createObjectURL(new Blob([$('#ah-worker').textContent], { type: 'text/javascript' }))); }
  catch (e) { AH.state = 'error'; AH.msg = 'Der Import kann in dieser Ansicht nicht starten.'; ahRefresh(); return; }
  w.onmessage = ev => {
    const m = ev.data;
    if (m.type === 'progress') { AH.p = m.p; const bar = $('#ah-box .pbar2 span'); if (bar) { bar.style.width = (m.p * 100).toFixed(1) + '%'; $('#ah-box .note').textContent = `Lese ${file.name} … ${fmt(m.p * 100, 0)} %. Große Exporte brauchen eine Minute, die App bleibt bedienbar.`; } else ahRefresh(); }
    else if (m.type === 'done') {
      w.terminate(); AH.res = { ...m.res, file: file.name };
      AH.map = {}; for (const x of m.res.workouts) if (!(x.a in AH.map)) { const t = AH_DEFAULT[x.a]; AH.map[x.a] = t && S.settings.types.some(y => y.id === t && !y.arch) ? t : ''; }
      AH.state = m.res.workouts.length || m.res.body.kg.length || m.res.body.bf.length || m.res.body.wc.length ? 'preview' : 'error';
      if (AH.state === 'error') AH.msg = 'In der Datei wurden keine Workouts oder Körperwerte gefunden.';
      ahRefresh();
    } else if (m.type === 'error') { w.terminate(); AH.state = 'error'; AH.msg = m.msg; ahRefresh(); }
  };
  w.onerror = ev => { AH.state = 'error'; AH.msg = 'Lesen fehlgeschlagen: ' + (ev.message || 'unbekannter Fehler'); ahRefresh(); };
  w.postMessage({ file });
}
async function ahImport() {
  const res = AH.res; if (!res) return;
  const R = getReal(), from = AH.from || '0000-00-00', by = {};
  const manual = new Set(R.sessions.filter(s => s.src !== 'ah').map(s => s.d + '|' + s.t));
  const put = (mid, k, id, v) => { const p = by[mid] = by[mid] || { s: {}, w: {} }; p[k][id] = v; };
  let ns = 0, skipped = 0, nb = 0;
  for (const w of res.workouts) {
    const t = AH.map[w.a]; if (!t || w.d < from) continue;
    if (AH.dupes && manual.has(w.d + '|' + t)) { skipped++; continue; }
    const tt = typeById(t), e = { d: w.d, t, min: w.min != null ? Math.round(w.min) : null, rpe: null, n: null, src: 'ah', u: Date.now(), del: false, ex: tt.kind === 'strength' ? [] : null, km: null, sec: null, hr: null, hm: null, rt: null };
    if (tt.kind === 'distance') Object.assign(e, { km: w.km ?? null, sec: w.min != null ? Math.round(w.min * 60) : null, hr: w.hr ?? null, hm: w.hm ?? null });
    put(monthId(w.d), 's', w.id, e); ns++;
  }
  const days = {};
  for (const k of ['kg', 'bf', 'wc']) if (AH.body[k]) for (const [d, v] of res.body[k]) if (d >= from) (days[d] = days[d] || {})[k] = v;
  const manualB = new Set(R.body.filter(b => b.src !== 'ah').map(b => b.d));
  for (const [d, v] of Object.entries(days)) { if (manualB.has(d)) { skipped++; continue; } put(monthId(d), 'w', d, { kg: v.kg ?? null, bf: v.bf ?? null, wc: v.wc ?? null, src: 'ah', del: false, u: Date.now() }); nb++; }
  if (!ns && !nb) { AH.state = 'done'; AH.msg = skipped ? `Nichts Neues: ${skipped} Einträge waren schon selbst erfasst.` : 'Nichts ausgewählt.'; ahRefresh(); return; }
  if (!S.settings.demoOff) await Store.saveSettings({ ...S.settings, demoOff: true });
  AH.state = 'reading'; AH.p = 0; AH.msg = 'Speichere'; ahRefresh();
  const r = await writeBatches(by, (i, n) => { AH.p = i / n; const bar = $('#ah-box .pbar2 span'); if (bar) bar.style.width = (AH.p * 100).toFixed(1) + '%'; });
  AH.state = 'done'; AH.msg = `Importiert: ${ns} Workout${ns === 1 ? '' : 's'} und ${nb} Tag${nb === 1 ? '' : 'e'} mit Körperwerten${skipped ? `, ${skipped} übersprungen` : ''}${r.ok < r.n ? `. ${r.n - r.ok} Monate konnten nicht gespeichert werden, bitte erneut importieren` : ''}.`;
  ahRefresh();
}

