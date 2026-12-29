// ---------- Rückblick: Plakat (PNG), Karte auf Heute und Rekordwand ----------
const Plakat = (() => {
  const FMT = { hoch: [1080, 1920, 'Hochformat 9:16'], post: [1080, 1350, 'Format 4:5'] }; let cache = {}, fmt = 'hoch', busy = '', cur = null;
  const F = (x, px, o = {}) => { x.font = `${o.w || 900} ${o.s || 'expanded'} ${px}px Archivo, "Arial Black", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = ((o.t ?? -.03) * px).toFixed(2) + 'px'; };
  const wide = (x, s, px, max, o) => { F(x, px, o); let w = x.measureText(s).width; if (w > max) { px *= max / w; F(x, px, o); } return px; };
  /* Kennzahlen: höchstens vier, nur was es wirklich gibt */
  function facts(r) {
    const o = [[fmtA(r.n, 0), r.n === 1 ? 'Training' : 'Trainings']]; if (r.min) o.push(r.min >= 6000 ? [fmtA(r.min / 60, 0), 'Stunden'] : [`${Math.floor(r.min / 60)}:${pad2(Math.round(r.min % 60) % 60)}`, 'Stunden']);
    if (r.km >= .4) o.push([fmtA(r.km, r.km < 100 ? 1 : 0), 'Kilometer']); if (r.vol >= 100) o.push(r.vol >= 1e4 ? [fmtA(r.vol / 1000, 1), 'Tonnen bewegt'] : [fmtA(r.vol, 0), 'Kilogramm bewegt']);
    if (o.length < 4 && r.prN) o.push([String(r.prN), r.prN === 1 ? 'Bestleistung' : 'Bestleistungen']); if (o.length < 4) o.push([String(r.days.length), r.days.length === 1 ? 'Trainingstag' : 'Trainingstage']); return o.slice(0, 4);
  }
  /* Marke: Name und rote Scheibe, rechtsbündig */
  function marke(x, X, y, px) { x.textAlign = 'right'; x.fillStyle = '#fff'; F(x, px, { w: 850, t: -.035 }); x.fillText('Trainingslog', X, y + 12); const lx = X - x.measureText('Trainingslog').width - 34, dot = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(lx, y, r, 0, TAU2); x.fill(); }; dot(19, '#e02a2f'); x.strokeStyle = 'rgb(0 0 0/.3)'; x.lineWidth = 2; x.beginPath(); x.arc(lx, y, 13.3, 0, TAU2); x.stroke(); dot(6.8, '#e8e9ea'); dot(2.5, '#17181a'); }
  const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function paint(r, f) {
    const [W, H] = FMT[f], tall = f === 'hoch', c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), L = r.yr ? (tall ? [r.key.slice(0, 2), r.key.slice(2)] : [r.key]) : [MONL[+r.key.slice(5) - 1].slice(0, 3).toUpperCase()], m = 64;
    const box = tall ? [m - 6, r.yr ? 104 : 190, W - 2 * m + 12, r.yr ? 930 : 560] : [m - 6, 84, W - 2 * m + 12, 420], items = fitPlates(r.L.slice(-30).map(s => { const p = plateOf(s); p.l = { top: p.l.top, bot: fDate(s.d).toUpperCase() }; return p; }), 396); items.forEach((p, j) => { if (j > 2 && j < items.length - 4) p.l = null; });
    const pic = Stage.ok ? await Stage.poster({ id: 'plakat', scene: 'sleeve', mood: 'nacht', tint: items[items.length - 1].c, items, lock: true, back: { k: 'P' + r.key + f, a: .97, draw: (q, w, h) => Rueck.bigType(q, L, box[0] * w / W, box[1] * h / H, box[2] * w / W, box[3] * h / H) }, fit: () => ({ size: tall ? 520 : 400, cx: W * .56, cy: tall ? 1345 : 868 }) }, W, H) : null;
    if (pic) x.drawImage(pic, 0, 0); else {/* ohne 3D: gemalte Scheiben */
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1410'); g.addColorStop(.6, '#15100e'); g.addColorStop(1, '#0b0908'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#efe9dd'; Rueck.bigType(x, L, ...box);
      const sh = await img('b/scheiben.webp'), n = Math.min(items.length, 9), R = tall ? 290 : 220, cy = tall ? 1040 : 640; items.slice(-n).forEach((p, j) => { const X = W / 2 + (j - (n - 1) / 2) * R * .42, k = p.c === 'cx' ? 8 : +p.c[1]; x.save(); x.shadowColor = 'rgb(0 0 0/.6)'; x.shadowBlur = 40; x.shadowOffsetY = 18; x.fillStyle = FLOOD[k] || '#5d6167'; x.beginPath(); x.arc(X, cy, R - 2, 0, TAU2); x.fill(); x.restore(); if (sh) x.drawImage(sh, k * 216, 216, 216, 216, X - R * 1.08, cy - R * 1.08, R * 2.16, R * 2.16); }); }
    /* Fuß: dunkler Verlauf, Zahlen in Weiß */
    const y0 = tall ? 1420 : 960, g = x.createLinearGradient(0, y0 - 240, 0, H); g.addColorStop(0, 'rgb(10 8 7/0)'); g.addColorStop(.36, 'rgb(10 8 7/.72)'); g.addColorStop(1, 'rgb(10 8 7/.94)'); x.fillStyle = g; x.fillRect(0, y0 - 240, W, H - y0 + 240);
    x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; const fs = facts(r), big = fs[0], bw = tall ? 250 : 176; x.textAlign = 'left'; F(x, bw, { t: -.055 }); const nw = x.measureText(big[0]).width, by = y0 + bw * .52; x.fillText(big[0], m - bw * .045, by); F(x, tall ? 58 : 44, { w: 800, t: -.03 }); x.fillText(big[1], m + nw + 14, by - (tall ? 48 : 40)); x.fillStyle = 'rgb(255 255 255/.80)'; F(x, tall ? 31 : 27, { w: 600, s: 'normal', t: -.005 }); const sub = r.yr ? (r.from > r.a ? `seit dem ${RK.dLong(r.from)}` : `im Jahr ${r.key}`) : r.name; x.fillText(sub, m + nw + 16, by - 3);
    const R3 = fs.slice(1), ny = by + (tall ? 158 : 116), room = W - 2 * m; let fa = tall ? 84 : 66, fb = tall ? 30 : 26; const ws = () => R3.map(([a, b]) => { F(x, fa, { t: -.045 }); const p = x.measureText(a).width; F(x, fb, { w: 600, s: 'normal', t: -.005 }); return Math.max(p, x.measureText(b).width); }); let w3 = ws(); const need = sum(w3) + 44 * (R3.length - 1); if (need > room) { fa *= room / need; fb = Math.max(24, fb * room / need); w3 = ws(); } const gap = R3.length > 1 ? Math.min(tall ? 120 : 150, (room - sum(w3)) / (R3.length - 1)) : 0; let X3 = m; R3.forEach(([a, b], j) => { x.fillStyle = '#fff'; F(x, fa, { t: -.045 }); x.fillText(a, X3 - 3, ny); x.fillStyle = 'rgb(255 255 255/.78)'; F(x, fb, { w: 600, s: 'normal', t: -.005 }); x.fillText(b, X3, ny + (tall ? 44 : 36)); X3 += w3[j] + gap; });
    /* Leiste mit einer Scheibe je Training und die Marke */
    const ly = H - (tall ? 92 : 64), n = r.L.length, bar = W - 2 * m - (tall ? 330 : 300), pw = Math.min(17, bar / n), ph = tall ? 46 : 38; x.fillStyle = '#8c9096'; x.fillRect(m, ly - 4, Math.min(bar, pw * n) + 14, 7); r.L.forEach((s, j) => { const k = typeById(s.t).slot, X = m + 4 + j * pw, w = Math.max(1, pw - Math.min(2, pw * .2)), q = x.createLinearGradient(X, 0, X + w, 0); x.fillStyle = k >= 0 && k < 8 ? FLOOD[k] : '#7d8289'; x.fillRect(X, ly - ph / 2, w, ph); q.addColorStop(0, 'rgb(0 0 0/.35)'); q.addColorStop(.35, 'rgb(255 255 255/.34)'); q.addColorStop(1, 'rgb(0 0 0/.35)'); x.fillStyle = q; x.fillRect(X, ly - ph / 2, w, ph); });
    marke(x, W - m, ly, tall ? 34 : 30);
    return c;
  }
  const blobOf = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('leer')), 'image/png'));
  async function get(r, f) { const k = r.key + f; if (cache[k]) return cache[k]; const c = await paint(r, f), b = await blobOf(c), url = URL.createObjectURL(b); return cache[k] = { c, b, url }; }
  function panel(r) {
    return `<div class="rk-end"><figure class="rk-pic" data-f="${fmt}"><span class="rk-wait">Bild wird gezeichnet …</span></figure><div class="rk-do"><h2>${r.yr ? 'Dein Jahr' : `Dein ${MONL[+r.key.slice(5) - 1]}`} als Bild.</h2><p>${facts(r).map(f => `<b>${esc(f[0])}</b>\u00a0${esc(f[1])}`).join(', ')}.</p><div class="rk-fm" role="group" aria-label="Bildformat">${Object.entries(FMT).map(([k, v]) => `<button type="button" data-r="f-${k}" aria-pressed="${k === fmt}">${v[2]}</button>`).join('')}</div><div class="rk-ac"><button type="button" class="btn" data-r="save" disabled>${ic('download')}Bild speichern</button><button type="button" class="btn ghost" data-r="again">Noch einmal ansehen</button></div><p class="rk-note">Das Bild entsteht auf diesem Gerät und wird nirgends hochgeladen.</p></div></div>`;
  }
  async function make(r, el) {
    const my = cur = {}, f = fmt, fig = $('.rk-c.ende:not(.off) .rk-pic', el), b = $('.rk-c.ende:not(.off) [data-r=save]', el); if (!fig) return; b.disabled = true; fig.dataset.f = f; await new Promise(ok => setTimeout(ok, cache[r.key + f] ? 0 : calm() ? 60 : 900)); if (cur !== my) return;
    try { const o = await get(r, f); if (cur !== my || !fig.isConnected) return; const im = new Image(); im.alt = `Plakat ${r.name}: ${facts(r).map(x => x.join(' ')).join(', ')}`; im.width = FMT[f][0]; im.height = FMT[f][1]; im.draggable = false; im.onerror = () => { if (!im.dataset.u) { im.dataset.u = '1'; im.src = o.c.toDataURL('image/jpeg', .92); } }; im.src = o.url; if (im.decode) await im.decode().catch(() => {}); if (cur !== my || !fig.isConnected) return; fig.replaceChildren(im); b.disabled = false; }
    catch (e) { console.warn('[Rückblick] Plakat', e); fig.innerHTML = '<span class="rk-wait">Das Bild konnte hier nicht gezeichnet werden.</span>'; }
  }
  /* direkt aus dem Klick: das fertige PNG liegt schon bereit */
  function save(r) {
    const o = cache[r.key + fmt]; if (o) sichern(`rueckblick-${r.key}${fmt === 'post' ? '-4-5' : ''}.png`, o.b, 'Speichern geht hier nicht direkt: Bild gedrückt halten und sichern');
  }
  function sichern(name, b, sonst) {
    if (busy) return; const hint = () => toast(sonst || 'Speichern geht hier nicht. Am besten auf claude.ai öffnen');
    if (!S.dl) { hint(); return; } busy = '1'; S.dl.save({ filename: name, data: b }).then(() => toast('Bild gespeichert', null, true), e => { const c = e && e.code; if (c === 'declined') toast('Nicht gespeichert'); else if (c === 'rate_limited') toast('Es ist noch ein Speichern-Dialog offen'); else hint(); }).finally(() => { busy = ''; });
  }
  function act(a, r, el) { if (a === 'save') save(r); else if (a.startsWith('f-')) { fmt = a.slice(2); $$('.rk-fm button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.r === a)); make(r, el); } }
  function drop() { cur = null; for (const k in cache) URL.revokeObjectURL(cache[k].url); cache = {}; }
  return { panel, make, act, drop, facts, get, F, wide, marke, sichern };
})();

/* Karte auf Heute: Einladung in den Rückblick */
function rueckCard() {
  const k = RK.offer(); if (!k) return ''; const r = RK.calc(k); if (!r.n) return ''; const yr = r.yr, n = r.n, P = r.L.slice(-22), t = yr ? `Dein Jahr ${k}` : `Dein ${MONL[+k.slice(5) - 1]}`;
  return `<button type="button" class="rkc" data-act="rueck" data-v="${k}" aria-label="${t} ansehen: Rückblick auf ${n} ${n === 1 ? 'Training' : 'Trainings'}"><span class="rkc-t"><b>${t}</b><span>${n} ${n === 1 ? 'Training' : 'Trainings'}${r.min ? ', ' + fmtHM(r.min) : ''}${r.open ? ' bis heute' : ''}. Der Rückblick in Bildern.</span></span><span class="rkc-p" aria-hidden="true">${P.map((s, i) => `<i style="${tint(typeById(s.t))};--i:${i};--z:${P.length - i}"></i>`).join('')}</span><span class="rkc-g" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.5 18 12l-9.5 6.5z" fill="currentColor"/></svg></span></button>`;
}

/* ---- Rekordwand: jede Bestmarke als Scheibe am Haken mit gravierter Messingtafel ---- */
function records() {
  const D = getData(), out = [], add = (t, what, sub, val, unit, d, sid, dv, first) => out.push({ t, what, sub, val, unit, d, sid, dv, first });
  for (const [id, L] of Object.entries(D.exRecs)) { if (!L.length) continue; const ex = exById(id), reps = D.exMetric && D.exMetric[id] === 'reps' || !L.some(x => x.e1), f = x => reps ? x.maxR || 0 : x.e1 || 0; let b = null, p = null; for (const x of L) if (f(x) > 0 && (!b || f(x) > f(b) + 1e-6)) { p = b; b = x; } if (!b) continue; const s = D.sessions.find(q => q.id === b.sid), t = typeById(s ? s.t : 'kraft');
    if (reps) add(t, ex.name, 'Wiederholungen in einem Satz', String(b.maxR), 'Wdh.', b.d, b.sid, p ? `+${b.maxR - p.maxR}` : null, !p); else add(t, ex.name, b.top ? (b.top.r === 1 ? 'eine Wiederholung' : `geschätztes 1RM aus ${fmtA(b.top.ext, 2)}\u00a0kg\u00a0×\u00a0${b.top.r}`) : 'geschätztes 1RM', fmtA(b.e1, 1), 'kg', b.d, b.sid, p ? `${fmtS(b.e1 - p.e1, 1)}\u00a0kg` : null, !p); }
  for (const t of typesPresent(D.sessions)) { const L = D.sessions.filter(s => s.t === t.id);
    if (t.kind === 'distance') { let b = null, p = null; for (const s of L) if (s.km > 0 && (!b || s.km > b.km)) { p = b; b = s; } if (b) { const v = distFmt(t, b.km).split(/\s/); add(t, `${t.name}: weiteste Strecke`, durMin(b) ? `in ${fmtHM(durMin(b))}` : '', v[0], v.slice(1).join(' '), b.d, b.id, p ? `+${distFmt(t, b.km - p.km)}` : null, !p); }
      if (t.pace === 'minkm') for (const [lim, n] of [[10, 'f10'], [5, 'f5']]) { let b2 = null, p2 = null; for (const s of L) { const v = s.km >= lim ? paceVal(t, s) : null; if (v && (!b2 || v < b2.v)) { p2 = b2; b2 = { v, s }; } } if (b2 && !(lim === 5 && out.some(o => o.sid === b2.s.id && o.k === 'f10'))) { add(t, `${t.name}: schnellstes Tempo ab ${lim}\u00a0km`, distFmt(t, b2.s.km), fmtDur(b2.v), '/km', b2.s.d, b2.s.id, p2 ? `${fmtDur(p2.v - b2.v)} schneller` : null, !p2); out[out.length - 1].k = n; } } }
    else if (t.kind === 'score') { let b = null, p = null; for (const s of L) if (hasScore(s) && (!b || scoreVal(t, s) > scoreVal(t, b))) { p = b; b = s; } if (b) add(t, t.name, wodReps(t) > 1 ? `${fmtA(scoreReps(t, b), 0)} Wiederholungen` : 'Bestwert', scoreFmt(b), 'Runden', b.d, b.id, p ? `+${fmtA((scoreVal(t, b) - scoreVal(t, p)) * wodReps(t), 0)} Wdh.` : null, !p); } }
  return out.sort((a, b) => a.first - b.first || (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
}
function recordWall() {
  const R = records(), all = S.tables.wand, L = all ? R : R.slice(0, 8), n = R.length;
  const head = `<div class="sec-h"><h2>Rekordwand</h2>${n ? `<span class="muted">${n} ${n === 1 ? 'Bestmarke' : 'Bestmarken'}</span>` : ''}</div>`;
  if (!n) return head + `<section class="wand leer"><p>Hier hängt bald deine erste Bestmarke. Erfasse einen Satz mit Gewicht oder eine Strecke.</p></section>`;
  return head + `<section class="wand" data-play="play"><ul>${L.map((r, i) => `<li style="${tint(r.t)};--i:${i};--w:${((i * 37) % 11 - 5) / 4}deg"><button type="button" data-act="rekord" data-v="${i}"><span class="wp" aria-hidden="true"><i></i></span><span class="mt"><svg class="mp" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5 18 12l-9.5 6.5z"/></svg><span class="mv"><b>${esc(r.val)}</b>${r.unit ? `<small>${esc(r.unit)}</small>` : ''}</span><span class="mw">${esc(r.what)}</span>${r.sub ? `<span class="ms">${esc(r.sub)}</span>` : ''}<span class="md">${esc(fDateY(r.d))}${r.dv ? ` · <b>${esc(r.dv).replace(/ /g, "\u00a0")}</b>` : ''}</span></span></button></li>`).join('')}</ul>${n > 8 ? `<div class="wm"><button type="button" class="btn ghost" data-act="tbl" data-v="wand">${all ? 'Weniger zeigen' : `Alle ${n} zeigen`}</button></div>` : ''}</section>`;
}
