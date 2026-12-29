// ---------- Scheibenlader: pfadverfolgte Scheiben auf einer Hantelhülse, lädt beim Tippen und Antippen ----------
// Bilder: b/last-tag|nacht.webp (Bogen, SPX px je mm), b/arten.webp (Trainingsarten schräg und von vorn), b/halle-…webp (unscharfe Halle)
const LX = .81915, LC = .57358, LD = .0699; // Blick 35° neben der Seitenansicht: Bildweg je mm Hantelachse nach rechts, Ellipsenbreite, Gefälle
const SPR = { ok: false, on: false,
  load() {
    if (SPR.on) return; SPR.on = true; const one = u => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = u; }), m = isDark() ? 'nacht' : 'tag', o = isDark() ? 'tag' : 'nacht';
    Promise.all([one(`b/last-${m}.webp`), one('b/arten.webp'), one(`b/halle-${m}.webp`)]).then(() => { SPR.ok = true; $('#sheet').classList.add('spr'); const o = E ? openIx() : -1; if (o >= 0 && $('#exb-' + o)) { $('#exb-' + o + ' .lsvg')?.remove(); ldrSync(o, { quick: true }); } one(`b/last-${o}.webp`).catch(() => {}); one(`b/halle-${o}.webp`).catch(() => {}); }).catch(() => { SPR.on = false; });
  },
  // Uhr und Kreidetafel im Licht der Tageszeit
  uhr(m) {
    const w = $('#sheet'), one = u => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = u; });
    if (SPR.km !== m && S.settings.types.some(t => !t.arch && t.kind === 'score')) { SPR.km = m; one(`b/schiefer-${m}.webp`).then(() => one('b/kreide-korn.webp')).then(() => w.classList.add('korn')).catch(() => { SPR.km = null; }); }
    if (SPR.um === m) return; SPR.um = m;
    Promise.all([`uhr-${m}`, `uhr-licht-${m}`, 'uhr-zeiger', 'uhr-zeiger-schatten'].map(n => one(`b/${n}.webp`))).then(() => { if (SPR.um === m) w.classList.add('uhr'); }).catch(() => { SPR.um = null; });
  } };
setTimeout(() => SPR.load(), 2600); setTimeout(() => sheetLicht(), 4300);
// Lage im Bogen in mm (x, y, Breite, Höhe), Anker = Mitte der Innenseite
const SPM = { W: 1531.8, H: 603.6, 25: [0, 0], 20: [323.6, 0], 15: [639.1, 0], 10: [944.5, 0], 5: [1242.7, 0], 2.5: [1242.7, 242.7], 1.25: [1407.3, 0], lock: [1407.3, 173.6], bar: [0, 467.3], stub: [660.9, 467.3] };
const spDim = w => w === 'lock' ? { w: 124.6, h: 136, ax: 52, ay: 88, t: 34, r: 42 } : (([, t, d]) => ({ w: d * LC + t * LX + 10, h: d + t * LD + 10, ax: d / 2 * LC + 5, ay: d / 2 + 5, t, r: d / 2 }))(DISC[w]);
const spVars = w => { const d = spDim(w), p = SPM[w]; return `--sx:${p[0]};--sy:${p[1]};--sw:${d.w.toFixed(1)};--sh:${d.h.toFixed(1)};--ax:${d.ax.toFixed(1)};--ay:${d.ay.toFixed(1)};--t:${d.t};--r:${d.r}`; };

// ----- Welche Stange? Nur Anzeige auf diesem Gerät, das Gewicht im Eintrag bleibt immer das Gesamtgewicht -----
let _bars = null;
const barPrefs = () => { if (!_bars) { try { _bars = JSON.parse(localStorage.getItem('trainingslog-stange') || '{}') || {}; } catch (e) { _bars = {}; } } return _bars; };
const barOf = id => { const v = barPrefs()[id], ex = exById(id); return [0, 15, 20].includes(v) ? v : ex.bar && !ex.bw ? 20 : 0; };
function setBar(id, v) { barPrefs()[id] = v; try { localStorage.setItem('trainingslog-stange', JSON.stringify(_bars)); } catch (e) { } }
// kg → Scheiben von innen nach außen; ohne Stange zählen alle Scheiben einmal
const loadFor = (kg, base) => base ? loadBar(kg - base + 20) : loadBar(20 + kg * 2);
const sumOf = (list, base) => +(base + sum(list) * (base ? 2 : 1)).toFixed(3);

let _stk = {}, _open = null, _lt = {}, _ld = {};
const openIx = () => E.ex.length ? clamp(_open ?? 0, 0, E.ex.length - 1) : -1;
// aktiver Satz: zuletzt angefasster, sonst der schwerste
function actJ(i) { const s = E.ex[i].s; if (_exJ[i] != null && s[_exJ[i]]) return _exJ[i]; let b = 0, v = -1; s.forEach((x, j) => { const k = parseNum(x.kg) || 0; if (k > v) { v = k; b = j; } }); return b; }
const actKg = i => { const s = E.ex[i].s[actJ(i)]; return s ? parseNum(s.kg) : null; };
// selbst gesteckte Scheiben bleiben liegen, solange das Gewicht dazu passt; sonst wird neu aufgeteilt
function stackOf(i) {
  const kg = actKg(i), base = barOf(E.ex[i].e), m = _stk[i]; if (kg == null) return { list: [], rest: 0, kg, base };
  if (m && m.base === base && Math.abs(sumOf(m.list, base) - kg) < .004) return { list: m.list, rest: 0, kg, base };
  delete _stk[i]; const b = loadFor(kg, base); return { list: b.disc, rest: kg < base ? 0 : b.rest / 2, kg, base };
}
function capHTML(i) {
  const s = stackOf(i), ex = exById(E.ex[i].e), side = sum(s.list), parts = s.list.map(w => fmtA(w, 2)).join(' + '), unit = s.base ? ' je Seite' : '';
  if (s.kg == null) return s.base ? 'Scheiben antippen oder Gewicht eintragen.' : ex.bw ? 'Ohne Zusatzgewicht. Scheiben antippen, wenn du welches nutzt.' : 'Scheiben antippen oder Gewicht eintragen.';
  if (s.base && s.kg < s.base) return s.kg ? `Leichter als die ${s.base}-kg-Stange.` : 'Gewicht eintragen, die Stange belädt sich.';
  const bw = ex.bw ? getReal().bwAt(E.d) : null, sumTxt = ex.bw && bw ? `<b>${fmtA(bw + s.kg, 1)}\u00a0kg</b> mit Körpergewicht` : '';
  if (!s.list.length && !s.rest) return s.base ? `Leere ${s.base}-kg-Stange` : sumTxt || 'Ohne Scheiben';
  return (s.list.length ? `<b>${fmtA(side + s.rest, 3)}\u00a0kg</b>${unit}${s.list.length > 1 || s.rest ? `<span class="lpt">${parts}</span>` : ''}` : '') + (sumTxt ? `<span class="lpt">${sumTxt}</span>` : '');
}
// Rest ehrlich zeigen und die nächsten steckbaren Gewichte anbieten
function fitHTML(i) {
  const s = stackOf(i); if (s.kg == null || !(s.rest > .004)) return '';
  const st = s.base ? 2.5 : 1.25, lo = +(Math.floor((s.kg - s.base) / st + 1e-6) * st + s.base).toFixed(2), hi = +(lo + st).toFixed(2);
  return `<span>${fmtA(s.rest, 3)}\u00a0kg${s.base ? ' je Seite' : ''} lassen sich nicht stecken.</span>${[lo, hi].map(v => `<button type="button" class="mini" data-act="fit" data-i="${i}" data-v="${v}">${fmtA(v, 2)}\u00a0kg</button>`).join('')}`;
}
const RACK = [25, 20, 15, 10, 5, 2.5, 1.25];
function ldrHTML(i) {
  const x = E.ex[i], ex = exById(x.e), base = barOf(x.e), kg = actKg(i);
  const bars = [[20, '20-kg-Stange'], [15, '15-kg-Stange'], [0, 'ohne Stange']];
  return `<div class="ldw"><i class="lb" aria-hidden="true"></i><div class="ldr" id="exb-${i}" data-i="${i}">`
    + `<div class="ls${base ? '' : ' pin'}" role="group" aria-label="Geladene Scheiben, antippen nimmt sie ab"><i class="lbar"></i><i class="lend"></i></div>`
    + `<div class="ldn"><div class="ldk${kg == null ? ' nix' : ''}" style="--nl:${kg == null ? 1 : fmtA(kg, 2).length}"><span id="lk-${i}">${kg == null ? '0' : fmtA(kg, 2)}</span><small>kg</small></div><p class="lcap" id="exbc-${i}">${capHTML(i)}</p></div>`
    + `<div class="lctl"><div class="lstep"><button type="button" data-act="nudge" data-i="${i}" data-v="-2.5" aria-label="Satz minus 2,5 kg">−2,5</button><button type="button" data-act="nudge" data-i="${i}" data-v="2.5" aria-label="Satz plus 2,5 kg">+2,5</button></div><label class="lsel"><span class="vh-only">Stange</span><select data-bar="${i}">${bars.map(([v, l]) => `<option value="${v}"${v === base ? ' selected' : ''}>${l}</option>`).join('')}</select>${ic('chev')}</label></div></div>`
    + `<div class="rgl" role="group" aria-label="${base ? 'Scheibe auf beide Seiten stecken' : 'Scheibe dazustecken'}">${RACK.map(w => `<button type="button" data-act="pl-add" data-i="${i}" data-v="${w}" aria-label="${fmtA(w, 2)}-kg-Scheibe ${base ? 'je Seite ' : ''}dazu"><i class="pi" style="${spVars(w)};--c:${dcol(w)}"></i><b>${fmtA(w, 2)}</b></button>`).join('')}</div></div>`
    + `<p class="fit" id="fit-${i}">${fitHTML(i)}</p>`;
}
// ohne Bilder: gezeichnete Stange
function ldrPlain(host, s) { let p = $('.lsvg', host); if (!p) { p = document.createElement('div'); p.className = 'lsvg'; host.insertBefore(p, host.children[1]); } p.innerHTML = barSVG(discItems(s.list)).replace(/viewBox="[^"]*"/, 'viewBox="1600 0 600 470"'); }
// gleicht die Scheiben im Bild mit der Liste ab: bleibende rutschen, neue gleiten auf, abgenommene gleiten herunter
function ldrSync(i, o = {}) {
  const host = $('#exb-' + i); if (!host) return; const s = stackOf(i), ls = $('.ls', host); if (!SPR.ok) { ldrPlain(host, s); return; }
  const f = Math.min(1, 296 / Math.max(1, sum(s.list, w => DISC[w][1] + 1))), seen = {}, want = new Map(), quick = o.quick || calm(); let x = 0, big = false, news = 0;
  s.list.forEach((w, n) => { const k = w + '-' + (seen[w] = (seen[w] || 0) + 1); want.set(k, { w, x, n, sh: big && w <= 5 }); if (w >= 10) big = true; x += (DISC[w][1] + 1) * f; });
  const live = new Map($$('.pl[data-k]', ls).map(e => [e.dataset.k, e])), last = s.list.length - 1; let gone = 0;
  live.forEach((el, k) => { if (want.has(k)) return; el.removeAttribute('data-k'); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); if (quick) { el.remove(); return; } gone++; el.classList.add('weg'); el.style.setProperty('--x', +el.style.getPropertyValue('--x') + 230); setTimeout(() => el.remove(), 380); });
  want.forEach((p, k) => {
    let el = live.get(k), neu = !el;
    if (neu) {
      el = document.createElement('button'); el.type = 'button'; el.className = 'pl'; el.dataset.k = k; el.dataset.act = 'pl-del'; el.dataset.i = i; el.dataset.v = p.w; el.setAttribute('aria-label', `${fmtA(p.w, 2)}-kg-Scheibe abnehmen`);
      el.setAttribute('style', spVars(p.w)); el.innerHTML = '<i class="pls"></i><i class="pi"></i><i class="ps"></i>'; el.style.setProperty('--x', p.x + (quick ? 0 : p.n < last ? 40 : 250)); if (!quick) el.classList.add('neu'); ls.insertBefore(el, $('.lend', ls));
    }
    el.style.zIndex = p.n + 1; el.classList.toggle('sh', p.sh); el.style.setProperty('--tf', (p.w && DISC[p.w][1] * f).toFixed(1));
    if (neu && !quick) { void el.offsetWidth; const d = o.fly ? 0 : news++ * 70 + (gone ? 90 : 0); el.style.setProperty('--dl', d + 'ms'); el.classList.remove('neu'); if (o.fly) flyIn(el, o.fly); }
    else el.style.setProperty('--dl', (gone ? 60 : 0) + 'ms');
    el.style.setProperty('--x', p.x.toFixed(2));
  });
  // Verschluss: geht ab, solange gesteckt wird, und rastet danach wieder ein
  let lk = $('.pl.lock', ls); const show = s.list.length > 0;
  if (!lk) { lk = document.createElement('i'); lk.className = 'pl lock ab'; lk.setAttribute('style', spVars('lock')); lk.innerHTML = '<i class="pls"></i><i class="pi"></i><i class="ps"></i>'; ls.insertBefore(lk, $('.lend', ls)); }
  lk.style.zIndex = 40; clearTimeout(_lt[i]); const shut = () => { lk.style.setProperty('--x', x.toFixed(2)); lk.classList.toggle('ab', !show); };
  if (quick) shut(); else if (news || gone || o.fly || !show) { lk.classList.add('ab'); if (show) _lt[i] = setTimeout(() => { lk.style.transition = 'none'; lk.style.setProperty('--x', (x + 120).toFixed(2)); void lk.offsetWidth; lk.style.transition = ''; shut(); if (show) clack(ls); }, (o.fly ? 520 : 400) + news * 70); } else shut();
}
// Flug vom Regal über das Hülsenende auf die Stange
function flyIn(el, from) {
  const pi = $('.pi', el), k = kOf(el), b = pi.getBoundingClientRect(), dx = from.left + from.width / 2 - (b.left + b.width / 2), dy = from.top + from.height / 2 - (b.top + b.height / 2), sc = from.height / b.height, out = 250 - 250; // Startlage aus dem Regal, dann vor die Hülse
  const ex = 190 * k * LX, ey = 190 * k * LD; el.style.transition = 'none'; el.style.setProperty('--x', el.style.getPropertyValue('--x') - 250 + out); void el.offsetWidth; el.style.transition = '';
  pi.animate([{ transform: `translate(${dx + 250 * k * LX}px,${dy + 250 * k * LD}px) scale(${sc})`, easing: 'cubic-bezier(.3,.1,.3,1)' }, { transform: `translate(${ex}px,${ey}px) scale(1)`, offset: .56, easing: 'cubic-bezier(.45,0,.25,1)' }, { transform: 'none' }], { duration: 560 });
  $('.ps', el).animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1, offset: .62 }, { opacity: 1 }], { duration: 560 });
}
const kOf = el => { const b = $('.lbar', el.closest('.ls')); return b.offsetWidth / 658; };
function clack(ls) { if (ls.animate && !calm()) ls.animate([{ transform: 'none' }, { transform: 'translate(-2.5px,.4px)' }, { transform: 'translate(1px,0)' }, { transform: 'none' }], { duration: 190, easing: 'ease-out', delay: 170 }); }
// Zahl läuft zum neuen Wert
function countTo(el, to, txt) {
  const from = +el.dataset.n || 0; el.dataset.n = to; cancelAnimationFrame(el._r); if (calm() || from === to || document.hidden) { el.textContent = txt; return; }
  const t0 = performance.now(), D = 300, st = Math.abs(to - from) > 30 ? 2.5 : Math.abs(to - from) > 8 ? .5 : .25;
  const f = t => { const p = clamp((t - t0) / D, 0, 1), e = 1 - (1 - p) ** 3; if (p >= 1) { el.textContent = txt; return; } el.textContent = fmtA(Math.round((from + (to - from) * e) / st) * st, 2); el._r = requestAnimationFrame(f); }; el._r = requestAnimationFrame(f);
}
// alles, was zum aktiven Satz gehört, neu setzen
function updExBar(i, o = {}) {
  if (i !== openIx() || !$('#exb-' + i)) return; const kg = actKg(i), n = $('#lk-' + i);
  n.parentNode.classList.toggle('nix', kg == null); n.parentNode.style.setProperty('--nl', (kg == null ? '0' : fmtA(kg, 2)).length); countTo(n, kg || 0, kg == null ? '0' : fmtA(kg, 2)); $('#exbc-' + i).innerHTML = capHTML(i); $('#fit-' + i).innerHTML = fitHTML(i);
  clearTimeout(_ld[i]); if (o.typed) _ld[i] = setTimeout(() => { if (E && E.ex[i]) ldrSync(i); }, 200); else ldrSync(i, o);
  $$(`#sh-body .sr[data-i="${i}"]`).forEach(r => { const on = +r.dataset.j === actJ(i); r.classList.toggle('on', on); $('.sn', r)?.setAttribute('aria-pressed', String(on)); }); updE1(i);
}
function updE1(i) { const o = $('#e1-' + i); if (o) o.innerHTML = e1Text(i); const sm = $('#ex-sum'); if (sm) sm.textContent = exSummary(); const ad = $('#add-' + i); if (ad) ad.innerHTML = addTxt(i); footSync(i); }
function setKg(i, v, o) { const j = actJ(i), s = E.ex[i].s[j]; _exJ[i] = j; s.kg = v == null ? '' : str(+(+v).toFixed(3)); const el = $(`#sh-body input[data-i="${i}"][data-j="${j}"][data-f="kg"]`); if (el) el.value = s.kg; updExBar(i, o); saveDraftSoon(); }
function plateAdd(i, w, btn) {
  const s = stackOf(i), base = s.base, list = (s.kg == null || s.kg < base ? [] : s.list).concat(w).sort((a, b) => b - a); if (list.length > 14) return; const rest = s.kg != null && s.kg >= base ? s.rest * (base ? 2 : 1) : 0;
  const kg = +(sumOf(list, base) + rest).toFixed(3); if (kg > 600) { toast('Mehr als 600 kg gehen nicht'); return; } if (!rest) _stk[i] = { list, base }; else delete _stk[i];
  const img = btn && $('.pi', btn), lastOne = list.lastIndexOf(w) === list.length - 1; setKg(i, kg, img && lastOne && !calm() && SPR.ok && !rest ? { fly: img.getBoundingClientRect() } : {});
  if (btn && btn.animate && !calm()) img.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 0, offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
}
function plateDel(i, n) { const s = stackOf(i), list = s.list.slice(); if (n < 0 || n >= list.length) return; list.splice(n, 1); const kg = +(sumOf(list, s.base) + s.rest * (s.base ? 2 : 1)).toFixed(3); if (!s.rest) _stk[i] = { list, base: s.base }; setKg(i, kg); }
// Tippen ins Bild: welche Scheibe liegt unter dem Finger? Von außen nach innen gegen die echte Silhouette geprüft
function plateHit(host, cx, cy) {
  const i = +host.dataset.i, ls = $('.ls', host), o = ls.getBoundingClientRect(), k = kOf(ls), s = stackOf(i), px = (cx - o.left) / k, py = (cy - o.top) / k, els = $$('.pl[data-k]', ls).sort((a, b) => b.style.zIndex - a.style.zIndex); let near = null, nd = 26;
  for (const el of els) {
    const x = +el.style.getPropertyValue('--x'), t = +el.style.getPropertyValue('--tf'), r = +el.style.getPropertyValue('--r'), n = el.style.zIndex - 1;
    for (let q = 0; q <= 4; q++) { const a = x + t * q / 4, u = (px - a * LX) / (r * LC), v = (py - a * LD) / r, d = (Math.hypot(u, v) - 1) * r * LC; if (d <= 0) return { i, n }; if (d < nd) { nd = d; near = { i, n }; } }
  }
  return s.list.length ? near : null;
}

// ----- Aufwärmsätze: leichte Sätze aus dem schwersten Satz, auf steckbare Gewichte gerundet -----
function warmSets(i) {
  const x = E.ex[i], ex = exById(x.e), base = barOf(x.e), top = Math.max(0, ...x.s.map(s => parseNum(s.kg) || 0)); if (ex.bw || !(top >= Math.max(30, base * 1.5))) return [];
  if (x.s.some(s => { const k = parseNum(s.kg); return k > 0 && k < top * .82; })) return [];
  const out = []; for (const [p, r] of [[.4, 8], [.6, 5], [.8, 3]]) { const kg = Math.max(base, Math.round((top * p - base) / 2.5) * 2.5 + base); if (kg < top - 1 && !out.some(o => o.kg === kg)) out.push({ kg, r, p }); } return out;
}
let _warm = null;
function warmHTML(i) {
  const w = warmSets(i); if (_warm !== i || !w.length) return '';
  return `<div class="warm" id="warm-${i}"><b>Aufwärmsätze einfügen?</b><div class="wrow">${w.map(s => `<span><b>${fmtA(s.kg, 2)}\u00a0×\u00a0${s.r}</b>${Math.round(s.p * 100)}\u00a0%</span>`).join('')}</div><p class="hint">Sie werden als normale Sätze gespeichert und zählen bei Sätzen und Volumen mit. Deine Bestleistung ändern sie nicht.</p><div class="btns"><button type="button" class="btn sm" data-act="warm-yes" data-i="${i}">Einfügen</button><button type="button" class="btn ghost sm" data-act="warm-no" data-i="${i}">Abbrechen</button></div></div>`;
}
