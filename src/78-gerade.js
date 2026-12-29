// ===== Kilometer pro Woche: die Zielgerade von oben (Seite Ausdauer) =====
// Jede Woche hat ihre Bahn mit der Kalenderwoche als Bahnnummer, jede Einheit ist ein Staffelstab, so lang wie ihre Strecke.
// Beim Schwimmen liegen Bretter im Wasser, die Leinen trennen die Wochen.
let _gdO = null;
const kalWoche = d => { const x = pd(d); x.setDate(x.getDate() + 3 - (x.getDay() + 6) % 7); const j = new Date(x.getFullYear(), 0, 4); return 1 + Math.round(((x - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); };
// o: {t, titel, bks, monthly, L: [[Einheiten]], wert: s=>Zahl, txt: s=>Text, tip: s=>Zusatz, vals: [Zahl], roll: [Zahl|null]|null, ziel: {y,label}|null, yFmt, achse: v=>Text, eh}
function geradeKarte(o) {
  FIGS.push({ id: 'f-ekm', fn: (el, W, H) => geradeBild(el, W, H, o), opt: { auto: true } });
  const w = isPool(o.t) ? 'bad' : Stage.sea().s[0] > .5 ? 'winter' : 'sommer';
  return `<section class="gd" id="card-ekm" data-licht="${Stage.hour()}" data-jahr="${w}" style="--tc:var(--${slotKey(o.t)})" aria-labelledby="gd-h2"><i class="gd-b"></i>
<header class="gd-h"><div class="cht"><h2 id="gd-h2">${esc(o.titel)}</h2><div class="gd-lg"><span><i class="s"></i>${esc(o.t.name)}<b class="gd-jw"></b></span>${o.roll ? '<span><i class="k"></i>gleitender Ø (4 Wochen)</span>' : ''}</div></div><button type="button" class="tgl" data-act="tbl" data-v="ekm" aria-pressed="false" aria-label="Als Tabelle" title="Tabelle">${ic('table')}</button></header>
<div class="fig gd-f" id="f-ekm" data-play="gd-an"></div></section>`;
}
function geradeBild(el, W, H, o) {
  const n = o.bks.length; if (!n) { el.innerHTML = '<div class="gd-t"><span class="gd-nix" style="top:50%">Keine Einheit im Zeitraum</span></div>'; return; }
  const bad = isPool(o.t), eng = W < 620, kopf = el.parentNode.querySelector('.gd-h').offsetHeight;
  const ml = eng ? 46 : 70, mr = o.ziel ? (eng ? 34 : 70) : eng ? 15 : 44, mt = kopf + (eng ? 20 : 16), mb = eng ? 78 : 92, y0 = H - mb, ih = y0 - mt, iw = W - ml - mr, slot = iw / n;
  const mx = Math.max(...o.vals, ...(o.roll || []).filter(v => v != null), o.ziel ? o.ziel.y : 0) || (o.eh === 'm' ? 2000 : o.eh === 'h' ? 4 : 10), leer = !o.vals.some(v => v > 0), sc = nice(0, mx, 4), Y = v => +(y0 - v / sc.hi * ih).toFixed(2), X = i => +(ml + slot * (i + .5)).toFixed(2);
  const d = +clamp(slot * .46, 5, 46).toFixed(1), alle = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 50)))), nr = clamp(slot * .50, 13, 36), nrAlle = Math.max(1, Math.ceil(24 / slot));
  // Farbe auf dem Boden: Bahnlinien, Startlinie, Entfernungen, Bahnnummern
  let m = '', t = '';
  if (!bad) { const st = Math.max(1, Math.ceil(9 / slot)); for (let i = 0; i <= n; i += st) m += `<rect x="${(ml + slot * i - 1.2).toFixed(1)}" y="0" width="2.4" height="${H - (eng ? 33 : 34)}" class="bl"/>`; }
  else for (let i = 0; i < n; i++) m += `<path d="M${X(i)} ${mt + 6}V${y0 - 22}" class="kl" stroke-width="${(slot * .15).toFixed(1)}"/>`;
  for (const v of sc.ticks) if (v) { const y = Y(v); m += `<path d="M${ml} ${y}H${W - mr}" class="el"/>`; t += `<span class="gd-ta" style="left:${eng ? 3 : 7}px;top:${y}px;width:${eng ? 37 : 48}px;--r:${[-1.4, .9, -.6, 1.3][Math.round(v / sc.step) % 4]}deg">${esc(o.achse(v, eng))}</span>`; }
  if (o.ziel) { const y = Y(o.ziel.y), q = Math.max(4, Math.min(8, slot / 6)); let z = ''; for (let x = 0, i = 0; x < iw - .1; x += q, i++) z += `M${(ml + x).toFixed(1)} ${(y - (i % 2 ? 0 : q)).toFixed(1)}h${Math.min(q, iw - x).toFixed(1)}v${q}h-${Math.min(q, iw - x).toFixed(1)}z`; m += `<rect x="${ml}" y="${y - q}" width="${iw}" height="${2 * q}" class="zh"/><path d="${z}" class="zd"/>`; t += `<span class="gd-ta z" style="right:${eng ? 2 : 6}px;top:${y}px;width:${eng ? 32 : 62}px;--r:1deg">${eng ? esc(o.achse(o.ziel.y, 1)) : esc(o.ziel.label)}</span>`; }
  if (!bad) m += `<path d="M${ml} ${y0 + 2.5}H${W - mr}" class="sl"/>`;
  o.bks.forEach((b, i) => {
    const j = n - 1 - i, x = X(i); if (j % nrAlle === 0) m += `<text x="${x}" y="${(y0 + 13 + nr * .74).toFixed(1)}" style="font-size:${nr.toFixed(1)}px" class="nr${j ? '' : ' j'}">${o.monthly ? pd(b.a).getMonth() + 1 : kalWoche(b.a)}</text>`;
  });
  for (let j = 0, zu = 1e9; j < n; j += alle) { const i = n - 1 - j, b = o.bks[i], x = clamp(X(i), ml + 21, W - mr - 22); if (x > zu - (o.monthly ? 30 : 43)) continue; zu = x; t += `<span class="gd-da${j ? '' : ' j'}" style="left:${x.toFixed(1)}px">${esc(o.monthly ? b.label.slice(0, 3) : b.label)}</span>`; }
  // Staffelstäbe: von der Startlinie aus Ende an Ende
  let s = '', k = 0; const N = sum(o.L, l => l.length), kf = 30 / Math.max(30, N);
  o.L.forEach((l, i) => {
    let ac = 0, li = l.map(q => ({ v: o.wert(q), q })).filter(q => q.v > 0); if (li.length * 6 > ih * o.vals[i] / sc.hi) li = o.vals[i] ? [{ v: o.vals[i] }] : [];
    for (const q of li) {
      const u = Y(ac) - (ac ? 1.5 : 0), h = Math.max(2, u - Y(ac + q.v)); ac += q.v; const oben = u - h, txt = q.q ? o.txt(q.q) : '';
      s += `<i class="gd-st${h < d * .8 ? ' ku' : ''}" data-i="${i}" style="left:${(X(i) - d / 2).toFixed(1)}px;top:${oben.toFixed(1)}px;height:${h.toFixed(1)}px;--weg:${(y0 - oben + 12).toFixed(0)}px;--k:${(k++ * kf).toFixed(1)}">${txt && d >= 21 && h > txt.length * d * .33 + 34 ? `<b>${esc(txt)}</b>` : ''}</i>`;
    }
  });
  // Schnur: gleitender Schnitt
  let c = ''; if (o.roll) { const P = []; o.roll.forEach((v, i) => { if (v != null) P.push([X(i), Math.min(Y(v), y0 - 3)]); }); if (P.length) { const p = P.length > 1 ? smoothPath(P) : `M${(P[0][0] - d * .8).toFixed(1)} ${P[0][1]}h${(d * 1.6).toFixed(1)}`; c = `<svg class="gd-c" width="${W}" height="${H}" aria-hidden="true"><path d="${p}" class="sh" transform="translate(3 5)"/><path d="${p}" class="s0"/><path d="${p}" class="s1"/></svg>`; } }
  // Wochensumme an der höchsten und an der laufenden Bahn
  const hi = o.vals.indexOf(Math.max(...o.vals)), zg = [n - 1]; if (hi >= 0 && n - 1 - hi > Math.ceil(46 / slot)) zg.push(hi);
  const jw = el.parentNode.querySelector('.gd-jw'); jw.textContent = '';
  for (const i of zg) if (o.vals[i] > 0) {
    const q = o.yFmt(o.vals[i]).replace('\u202f', '\u00a0'), b = textW(q, 18) * .62 + 7, x = Math.min(X(i), W - (eng ? 4 : mr - 6) - b), y = Y(o.vals[i]) - 9, vor = o.vals.some((v, k) => k !== i && Math.abs(X(k) - x) < b + d / 2 - 4 && Y(v) < y - 2);
    if (vor || slot <= 15) { if (i === n - 1) jw.textContent = (o.monthly ? 'dieser Monat ' : 'diese Woche ') + q; continue; }   // ein höherer Nachbar steht im Weg: Wert in die Legende
    const quer = (o.ziel && Math.abs(Y(o.ziel.y) - y + 9) < 20) || (o.roll && o.roll[i] != null && Math.abs(Y(o.roll[i]) - y + 9) < 15);
    t += `<span class="gd-w${i === n - 1 ? ' j' : ''}${quer ? ' pi' : ''}" style="left:${x.toFixed(1)}px;top:${y}px">${esc(q)}</span>`;
  }
  const le = bad ? Array.from({ length: n + 1 }, (_, i) => `<i class="gd-le" style="left:${(ml + slot * i).toFixed(1)}px;top:${kopf + 4}px;height:${y0 - kopf - 4}px"></i>`).join('') : '';
  if (leer) t += `<span class="gd-nix" style="top:${(mt + y0) / 2}px">Keine Einheit im Zeitraum</span>`;
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', leer ? `${o.titel}: keine Einheit im Zeitraum` : `${o.titel}: zuletzt ${o.yFmt(o.vals[n - 1])}, am meisten ${o.yFmt(o.vals[hi])} (${o.monthly ? fMonth(o.bks[hi].a) : 'Woche ab ' + fDate(o.bks[hi].a)})`);
  el.innerHTML = `<i class="gd-r" style="left:${ml - 70}px"></i><i class="gd-r r" style="right:${mr - 70}px"></i>${bad ? `<i class="gd-dk" style="top:${y0}px"></i>` : ''}<svg class="gd-m" width="${W}" height="${H}" aria-hidden="true"><defs><linearGradient id="gd-aus" gradientUnits="userSpaceOnUse" x1="0" y1="${H - 62}" x2="0" y2="${H - 35}"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${m}</svg><i class="gd-hl" style="width:${slot}px;top:${kopf}px" hidden></i>${le}<div class="gd-s" style="height:${y0}px;--d:${d}px">${s}</div>${c}<i class="gd-li"><i></i></i><div class="gd-t" aria-hidden="true">${t}</div>`;
  const hl = $('.gd-hl', el), St = $$('.gd-st', el); let alt = -1;
  const zu = () => { Tip.hide(el); hl.hidden = true; if (alt >= 0) St.forEach(e => e.classList.remove('heb')); alt = -1; };
  el.onpointermove = el.onpointerdown = e => {
    const b = el.getBoundingClientRect(), i = Math.floor((e.clientX - b.left - ml) / slot); if (i < 0 || i >= n || e.clientY - b.top < kopf) { zu(); return; }
    if (i !== alt) { St.forEach(q => q.classList.toggle('heb', +q.dataset.i === i)); alt = i; hl.hidden = false; hl.style.transform = `translateX(${ml + slot * i}px)`; }
    const l = o.L[i].filter(q => o.wert(q) > 0), C = 'var(--' + slotKey(o.t) + ')'; let z = l.slice(-5).map(q => tipRow(C, o.txt(q), fDay(q.d) + o.tip(q))).join('');
    if (l.length > 1) z += `<div class="tr tot"><b>${esc(o.yFmt(o.vals[i]))}</b><span>${l.length > 5 ? `aus ${l.length} Einheiten` : 'gesamt'}</span></div>`; if (!l.length) z = '<div class="tr"><span>nichts erfasst</span></div>';
    if (o.roll && o.roll[i] != null) z += tipRow('#f0d9a0', o.yFmt(o.roll[i]), 'Ø 4 Wochen', true);
    Tip.show(tipHead(o.monthly ? fMonth(o.bks[i].a) : `KW ${kalWoche(o.bks[i].a)}, ab ${fDayY(o.bks[i].a)}`) + z, e.clientX, e.clientY, el);
  };
  el.onpointerleave = e => { if (e.pointerType === 'mouse') zu(); };
}
// Wind in den Ästen nur, solange die Karte zu sehen ist
function geradeAuftritt(root) {
  if (_gdO) { _gdO.disconnect(); _gdO = null; } const c = $('.gd', root); if (!c) return;
  if (geradeAuftritt.o) c.classList.add('ohne'); else if (!geradeAuftritt.p) { geradeAuftritt.p = 1; const i = new Image(); i.onerror = () => { geradeAuftritt.o = 1; $$('.gd').forEach(e => e.classList.add('ohne')); }; i.src = 'b/linien-maske.webp'; }   // ohne Abriebmaske wären die Linien unsichtbar
  if (calm() || !window.IntersectionObserver) return;
  _gdO = new IntersectionObserver(E => c.classList.toggle('weht', E[E.length - 1].isIntersecting), { threshold: .08 }); _gdO.observe(c);
}
