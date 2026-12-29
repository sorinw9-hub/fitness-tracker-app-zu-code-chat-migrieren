// ---------- Gewichtsschreiber: Registrierpapier hinter Glas, der Wagen mit der Feder zieht die Kurve. Bilder: b/sr-*.webp ----------
let _srA = null, _srZ = 0; // zuletzt gezeichneter Tag, laufende Bewegung
const sr1 = v => nf(1).format(v), srKg = v => Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? sr1(v) : nf(2).format(v);
const srSkala = (a, b, n) => { let r; for (const st of [1, 2, 5, 10, 20, 50]) { r = { step: st, lo: Math.floor(a / st) * st, hi: Math.ceil(b / st) * st }; if ((r.hi - r.lo) / st <= n) break; } return r; }; // nur ganze Kilo an der Skala
const srBreit = W => W > 620; // breites Fenster: großer Wagen
// cfg: {x0, x1, pts:[{x, kg, tr}], goal, art}
function schreiberBild(el, W, H, cfg) {
  const P = cfg.pts, kl = !srBreit(W), z = kl ? .70 : 1, sk = kl ? 38 : 50, rechts = kl ? 120 : 190; // Breite der Skala, Platz rechts der Feder
  const oben = kl ? 24 : 30, unten = kl ? 46 : 54, ih = H - oben - unten, xe = W - rechts, xa = sk + (kl ? 14 : 22);
  const alle = P.flatMap(p => [p.kg, p.tr]).concat(cfg.goal ? [cfg.goal] : []), mn = Math.min(...alle), mx = Math.max(...alle), halb = Math.max(1.5, (mx - mn) / 2 + Math.max(.35, (mx - mn) * .09)), sc = srSkala((mn + mx) / 2 - halb, (mn + mx) / 2 + halb, kl ? 6 : 7); // nie weniger als 3 kg Höhe, sonst wirkt jede Schwankung riesig
  const x1 = cfg.x1, x0 = Math.min(cfg.x0, x1 - 6), px = (xe - xa) / (x1 - x0), X = x => +(xa + (x - x0) * px).toFixed(2), Y = v => +(oben + ih - (v - sc.lo) / (sc.hi - sc.lo) * ih).toFixed(2);
  const weg = Math.ceil(xe - X(P[0].x)), L = weg + 40;
  // gedrucktes Raster: waagrecht je Teilung fein und stark, senkrecht je Tag oder Woche
  const fein = sc.step / (sc.step % 5 && sc.step > 1 ? 4 : 5), hf = (Y(sc.lo) - Y(sc.lo + fein)) >= 5 ? fein : sc.step / 2; let g1 = '', g2 = '', g3 = '', txt = '', mf = 1;
  for (let v = sc.lo, i = 0; v <= sc.hi + 1e-6; v = sc.lo + ++i * hf) { const st = Math.abs(v / sc.step - Math.round(v / sc.step)) < 1e-3, d = `M${-L} ${Y(v)}H${W}`; if (st) g2 += d; else g1 += d; }
  const y0 = Y(sc.hi), y1 = Y(sc.lo), tag = px >= 7, von = Math.floor(x0 - L / px) - 1, bis = Math.ceil(x0 + (W - xa) / px) + 1;
  if (tag) for (let x = von; x <= bis; x++) g1 += `M${X(x)} ${y0}V${y1}`;
  const woche = px * 7 >= 26, lab = kl ? 46 : 62, frei = x => X(x1) - X(x) > (kl ? 44 : 56) && Math.abs(X(x) - sk) > (kl ? 23 : 26), zeile = y1 + (kl ? 20 : 23); // Wochen oder Monate
  if (woche) { const n = Math.ceil(lab / (7 * px)); for (let x = von; x <= bis; x++) { if (pd(fromDnum(x)).getDay() !== 1) continue; g2 += `M${X(x)} ${y0}V${y1 + 5}`; if (Math.floor(x / 7) % n === 0 && frei(x)) txt += `<text x="${X(x)}" y="${zeile}">${fDate(fromDnum(x))}</text>`; } }
  else { const mon = px * 30.4, n = [1, 3, 6, 12, 24].find(k => mon * k >= lab * .66) || 60; mf = px * 7 >= 5 ? 1 : [1, 3, 12].find(k => mon * k >= 5) || 60; if (px * 7 >= 5) for (let x = von; x <= bis; x++) if (pd(fromDnum(x)).getDay() === 1) g1 += `M${X(x)} ${y0}V${y1}`;
    for (let m = monthStart(fromDnum(von)); dnum(m) <= bis; m = addMonths(m, 1)) { const mo = pd(m).getMonth(), x = dnum(m), mz = mo + 12 * +m.slice(0, 4); if (mz % mf) continue; if (mz % n) { const l = `M${X(x)} ${y0}V${y1}`; if (px * 7 >= 5) g2 += l; else g1 += l; continue; } g2 += `M${X(x)} ${y0}V${y1 + 5}`; if (frei(x)) txt += `<text x="${X(x)}" y="${zeile}">${mo ? MON[mo] : m.slice(0, 4)}</text>`; } }
  txt += `<text class="h" x="${X(x1)}" y="${zeile}">${fDate(fromDnum(x1))}</text>`; g3 = `M${-L} ${y0}H${W}M${-L} ${y1}H${W}`;
  // Tinte
  const pt = P.map(p => [X(p.x), Y(p.tr)]), d = pt.length > 1 ? smoothPath(pt) : `M${pt[0][0]} ${pt[0][1]}h.1`;
  const eng = P.length > 1 ? (xe - X(P[0].x)) / (P.length - 1) : 99, mr = +clamp(1.1 + eng * .42, 1.3, kl ? 3 : 3.6).toFixed(2), mess = P.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.kg)}" r="${mr}"/>`).join('');
  const ziel = cfg.goal ? `<path class="sr-zl" d="M${-L} ${Y(cfg.goal)}H${W}"/>` : '';
  // Skala links
  let sk1 = '', sk2 = ''; for (let v = sc.lo, i = 0; v <= sc.hi + 1e-6; v = sc.lo + ++i * hf) { const st = Math.abs(v / sc.step - Math.round(v / sc.step)) < 1e-3; sk1 += `M${sk - 1} ${Y(v)}h${st ? -9 : -5}`; if (st) sk2 += `<text x="${sk - 13}" y="${Y(v) + 5}">${fmt(v, 0)}</text>`; }
  const zl = cfg.goal ? `<path class="z" d="M${sk + 1} ${Y(cfg.goal)}l-9-5v10z"/>` : '';
  el.innerHTML = `<div class="sr-w${kl ? ' kl' : ''}" style="height:${H}px;--srz:${z};--xe:${xe}px"><div class="sr-p" style="left:${-L}px;width:${W + L}px"><svg width="${W + L}" height="${H}" viewBox="${-L} 0 ${W + L} ${H}" aria-hidden="true"><path class="f" d="${g1}"/><path class="s" d="${g2}"/><path class="r" d="${g3}"/>${ziel}${txt}</svg></div>
<div class="sr-c"><svg class="sr-i" width="${W}" height="${H}" role="img" aria-label="Gewichtsverlauf, 7-Tage-Schnitt zuletzt ${esc(fmtA(P[P.length - 1].tr, 1))} Kilogramm"><g class="m"${mr < 2.4 ? ' style="stroke-width:1"' : ''}>${mess}</g><path class="tl" d="${d}"/></svg></div><i class="sr-ro"></i>
<svg class="sr-sk" width="${sk}" height="${H}" aria-hidden="true"><path d="${sk1}"/>${zl}<g>${sk2}</g></svg>
<svg class="sr-x" width="${W}" height="${H}" aria-hidden="true"><path class="kx" d="M0 ${y0}V${y1}" visibility="hidden"/><circle class="kr" r="7" cx="-99" cy="-99"/></svg>
<i class="sr-st" style="left:${xe + (74.5) * z}px"></i><i class="sr-st" style="left:${xe + (128.5) * z}px"></i><div class="sr-g" style="left:${xe - 2 * z}px"><i></i><b>${sr1(P[P.length - 1].tr)}</b></div><i class="sr-gl"></i></div>`;
  const w = el.firstChild, pap = $('.sr-p', w), ink = $('.sr-i', w), wag = $('.sr-g', w), nr = $('b', wag), ln = $('.tl', w), xh = $('.kx', w), hl = $('.kr', w);
  // Höhe der Kurve an jeder Stelle: Stützstellen aus dem gezeichneten Pfad
  let S1 = null; const kurve = () => { if (S1) return S1; const n = ln.getTotalLength(), N = Math.min(400, 40 + Math.round(n / 4)); S1 = []; for (let i = 0; i <= N; i++) { const q = ln.getPointAtLength(n * i / N); S1.push([q.x, q.y]); } return S1; };
  const yAt = x => { const s = kurve(); let a = 0, b = s.length - 1; if (x <= s[0][0]) return s[0][1]; if (x >= s[b][0]) return s[b][1]; while (b - a > 1) { const m = (a + b) >> 1; if (s[m][0] <= x) a = m; else b = m; } const [ax, ay] = s[a], [bx, by] = s[b]; return bx > ax ? ay + (by - ay) * (x - ax) / (bx - ax) : by; };
  const vAt = y => sc.lo + (oben + ih - y) / ih * (sc.hi - sc.lo), yz = pt[pt.length - 1][1];
  const stell = (dx, y) => { const t = dx ? `translate3d(${dx.toFixed(2)}px,0,0)` : ''; pap.style.transform = t; ink.style.transform = t; wag.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`; };
  const fertig = () => { stell(0, yz); nr.textContent = sr1(P[P.length - 1].tr); _srA = P[P.length - 1].x; };
  // Lauf: das Papier zieht unter der Feder durch, bis der letzte Tag unter ihr liegt
  el._lauf = (abTag, ms) => { cancelAnimationFrame(_srZ); const xs = abTag != null ? Math.min(xe, Math.max(X(abTag), pt[0][0])) : pt[0][0], t0 = performance.now(), D = ms || clamp(700 + (xe - xs) * 3.1, 900, 2900); let alt = '';
    const bild = t => { if (!w.isConnected) return; const p = clamp((t - t0) / D, 0, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, x = xs + (xe - xs) * e; const y = yAt(x); stell(xe - x, y); const s = sr1(vAt(y)); if (s !== alt) nr.textContent = alt = s; if (p < 1) _srZ = requestAnimationFrame(bild); else fertig(); };
    stell(xe - xs, yAt(xs)); _srZ = requestAnimationFrame(bild); };
  el._vor = abTag => { const xs = abTag != null ? Math.min(xe, Math.max(X(abTag), pt[0][0])) : pt[0][0]; stell(xe - xs, yAt(xs)); nr.textContent = sr1(vAt(yAt(xs))); };
  const sch = el.closest('.swr') && $('.sr-sc', el.closest('.swr')); if (sch) { sch.hidden = false; sch.innerHTML = `1 Kästchen: ${tag ? '1 Tag' : px * 7 >= 5 ? '1 Woche' : mf === 1 ? '1 Monat' : mf === 3 ? '3 Monate' : mf === 12 ? '1 Jahr' : '5 Jahre'} <br>und ${fmtA(hf, 2)}\u00a0kg`; }
  el._neu = P[P.length - 1].x; stell(0, yz);
  // Ablesen
  const xsn = P.map(p => p.x), lies = e => { const b = w.getBoundingClientRect(), pxx = e.clientX - b.left; if (pxx > xe + 26) { weg0(); return; } let n = P[0]; for (const p of P) if (Math.abs(X(p.x) - pxx) < Math.abs(X(n.x) - pxx)) n = p; xh.setAttribute('transform', `translate(${X(n.x)} 0)`); xh.setAttribute('visibility', 'visible'); hl.setAttribute('cx', X(n.x)); hl.setAttribute('cy', Y(n.tr));
    Tip.show(tipHead(fDayY(fromDnum(n.x))) + tipRow('var(--cx)', srKg(n.kg) + '\u00a0kg', 'Messung', false) + tipRow('var(--c1)', sr1(n.tr) + '\u00a0kg', '7-Tage-Schnitt', true), e.clientX, e.clientY, el); };
  const weg0 = () => { Tip.hide(el); xh.setAttribute('visibility', 'hidden'); hl.setAttribute('cx', -99); };
  w.addEventListener('pointermove', lies); w.addEventListener('pointerdown', lies); w.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') weg0(); });
}
// Gerät: lackiertes Gehäuse, Fenster, Kennzahlen darunter
function schreiber(o) {
  const tab = !!S.tables.wt;
  return `<section class="swr" id="card-wt" aria-labelledby="sr-h2"><i class="zt-r"></i><i class="sr-li"></i><header><h2 id="sr-h2">Gewichtsverlauf</h2><div class="sr-lg"><span><i class="p"></i>Messung</span><span><i class="l"></i>7-Tage-Schnitt</span>${o.goal ? '<span><i class="z"></i>Ziel</span>' : ''}</div>${o.table ? `<button type="button" class="tgl" data-act="tbl" data-v="wt" aria-pressed="${tab}" aria-label="${tab ? 'Als Diagramm' : 'Als Tabelle'}" title="${tab ? 'Diagramm' : 'Tabelle'}">${ic(tab ? 'chart' : 'table')}</button>` : ''}</header>
${tab && o.table ? `<div class="sr-tb">${tableHTML(o.table)}</div>` : o.pts.length ? `<div class="sr-f">${fig('f-wt', innerWidth > 760 ? 352 : 286, (el, W, H) => schreiberBild(el, W, H, o))}<i class="sr-r"></i></div>` : '<p class="sr-le">Keine Messung im Zeitraum.</p>'}<footer>${o.fuss || ''}${o.pts.length && !tab ? '<span class="sr-sc" hidden></span>' : ''}</footer></section>`;
}
// Auftritt: die Feder schreibt, sobald das Fenster im Bild ist; nach einem neuen Wert nur das neue Stück
let _srO = null;
function srAuftritt(root, fresh) {
  if (_srO) { _srO.disconnect(); _srO = null; } const el = $('#f-wt', root); if (!el || !el._lauf || calm() || !window.IntersectionObserver) return;
  const ab = fresh ? null : _srA, neu = fresh || ab == null || (ab != null && el._neu != null && el._neu > ab); if (!neu) return; el._vor(ab);
  _srO = new IntersectionObserver(E => { if (!E.some(e => e.isIntersecting)) return; _srO.disconnect(); _srO = null; setTimeout(() => el._lauf && el._lauf(ab), 260); }, { threshold: .45 }); _srO.observe(el);
}
// ----- Wiegekarten: die letzten Messungen als gestempelte Karten an Haken, Tippen öffnet den Tag -----
function wiegeKarten(L, RB, D) {
  if (!L.length) return '';
  return `<section class="wand wk" id="card-wl" data-play="play" aria-labelledby="wk-h2"><h2 id="wk-h2">Letzte Messungen</h2><ul>${L.map((b, i) => {
    const x = D.body.find(y => y.d === b.d) || b, pv = RB.filter(y => y.d < b.d && y.kg > 0).pop(), w = ((dnum(b.d) * 7919) % 13 - 6) * .28, dv = b.kg && pv ? +(b.kg - pv.kg).toFixed(1) : null;
    const zu = [x.bf ? ['KFA', fmtA(x.bf, 1) + '\u202f%'] : null, x.wc ? ['Bauch', fmtA(x.wc, 1) + '\u202fcm'] : null].filter(Boolean);
    return `<li style="--i:${i};--w:${w.toFixed(2)}deg"><button type="button" data-act="edit-body" data-d="${esc(b.d)}" aria-label="${esc(fDayY(b.d))}: ${b.kg ? fmtA(b.kg, 2) + ' Kilogramm' : 'Körperwerte'}, bearbeiten"><i class="wk-h"></i><span class="wk-k"><span class="wk-d"><b>${WD[pd(b.d).getDay()]}</b>${fDate(b.d)}</span><span class="wk-g">${b.kg ? `${srKg(b.kg)}<small>kg</small>` : '–'}</span><span class="wk-v${dv == null ? ' x' : ''}">${dv == null ? '\u00a0' : `<i aria-hidden="true">${dv > 0 ? '▲' : dv < 0 ? '▼' : ''}</i>${fmtS(dv, 1)}`}</span><span class="wk-s"><span>Schnitt</span><b>${x.tr ? sr1(x.tr) : '–'}</b></span>${zu.map(([k, v]) => `<span class="wk-s"><span>${k}</span><b>${v}</b></span>`).join('')}</span></button></li>`; }).join('')}</ul></section>`;
}
