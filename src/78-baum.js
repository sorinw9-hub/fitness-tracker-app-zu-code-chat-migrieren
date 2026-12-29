// ---------- Scheibenbaum auf Kraft: je Übung ein Arm mit den Scheiben ihres Bestwerts; Antippen legt die Übung oben aufs Rack. Bilder: b/baum-*.webp (render/rack.py teil=baum), Scheiben aus b/rack-last-*.webp ----------
const BM_MAX = 8; // so viele Arme hat der Baum auf dem Handy (iPad: zwei je Reihe); alle weiteren stehen in der Tabelle
let _bmDa = '', _bmO = null; // Übungen, deren Scheiben schon aufgesteckt gezeigt wurden
// Verlauf als kleine Schnur
function bmSchnur(vals) {
  const v = vals.filter(x => x != null); if (v.length < 2) return ''; const W = 74, H = 26, mn = Math.min(...v), sp = Math.max(...v) - mn || 1, P = v.map((y, i) => [4 + i / (v.length - 1) * (W - 11), H - 5 - (y - mn) / sp * (H - 11)].map(q => q.toFixed(1))), d = 'M' + P.map(p => p.join(' ')).join('L'), e = P[P.length - 1];
  return `<svg class="bm-v" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${d}"/><path d="${d}"/><circle cx="${e[0]}" cy="${e[1]}" r="3.6"/></svg>`;
}
// rows: [{id, name, wert, einheit, delta (HTML), dt (Vorlesetext), n, disc:[kg …], vals}]
function baumKarte(rows, wahl) {
  const L = rows.slice(0, BM_MAX), n2 = Math.ceil(L.length / 2), neu = L.map(e => e.id + e.disc.join()).join('|') !== _bmDa && !calm();
  const ort = (e, i) => `--r2:${n2 - 1 - (i >> 1)};--r1:${L.length - 1 - i};--i:${i};--bw:${Math.round(sum(e.disc, w => GS_P[w][1] * Math.min(1, 345 / Math.max(1, sum(e.disc, q => GS_P[q][1])))))}`;
  const arm = (e, i) => { const f = Math.min(1, 345 / Math.max(1, sum(e.disc, w => GS_P[w][1]))); let x = 0; const u = e.disc.concat(e.disc.length ? 'zu' : []).map((w, j) => { const [p, t] = GS_P[w], q = `<u style="--p:${p};--t:${t};--gx:${x.toFixed(1)};--j:${j};--pf:${DISC[w] ? discCol(DISC[w][0]) : '#9aa0a8'};--pd:${DISC[w] ? DISC[w][2] : 80}"></u>`; x += t * f + .6; return q; }).join(''), da = e.id === wahl;
    return `<button type="button" class="bm-a${i % 2 ? '' : ' li'}" style="${ort(e, i)}" data-act="ex-r" data-v="${esc(e.id)}"${da ? ' aria-current="true"' : ''} aria-label="${esc(e.name)}, Bestwert ${esc(e.wert)} ${esc(e.einheit)}, ${e.n} ${e.n === 1 ? 'Einheit' : 'Einheiten'}, ${esc(e.dt)}. ${da ? 'Liegt auf dem Rack' : 'Aufs Rack legen'}"><span class="bm-p">${u}</span><span class="bm-t"><b><span>${esc(e.name)}</span></b><span class="bm-w"><span>${esc(e.wert)}<small> ${esc(e.einheit)}</small></span>${bmSchnur(e.vals)}</span><span class="bm-d"><span>${e.n}<span class="lang"> ${e.n === 1 ? 'Einheit' : 'Einheiten'}</span><span class="kurz"> Einh.</span></span>${e.delta}</span></span><i class="bm-i">${ic(da ? 'check' : 'up')}</i></button>`; };
  return `<section class="gst bm${neu ? ' vor' : ''}${rackAuftritt.o ? ' ohne' : ''}" id="card-exs" data-licht="${Stage.hour()}" style="--n2:${n2};--n1:${L.length}" aria-labelledby="bm-h"><div class="bm-w0"><i class="bm-e"></i><i class="bm-b0"></i><i class="bm-b"></i><i class="bm-k"></i><div class="bm-sl">${L.map((e, i) => e.disc.length ? `<i class="bm-s${i % 2 ? '' : ' li'}" style="${ort(e, i)}"></i>` : '').join('')}</div><header class="gs-h"><div class="cht"><h2 id="bm-h">Übungen im Zeitraum</h2><div class="note">Jeder Arm trägt die Scheiben des Bestwerts, bei Langhanteln die einer Seite.</div></div><div class="gs-u"><button type="button" class="tgl" data-act="tbl" data-v="exs" aria-pressed="false" aria-label="Als Tabelle" title="Tabelle">${ic('table')}</button></div></header><div class="bm-f" data-k="${esc(L.map(e => e.id + e.disc.join()).join('|'))}">${L.map(arm).join('')}</div>${rows.length > L.length ? `<p class="bm-m">${L.length} von ${rows.length} Übungen, alle in der Tabelle</p>` : ''}</div></section>`;
}
// Auftritt: die Scheiben gleiten beim ersten Sichtbarwerden Arm für Arm auf
function baumAuftritt(root) {
  if (_bmO) { _bmO.disconnect(); _bmO = null; } const c = $('.bm', root); if (!c) return; const k = $('.bm-f', c).dataset.k; if (!c.classList.contains('vor') || calm() || !window.IntersectionObserver) { c.classList.remove('vor'); _bmDa = k; return; }
  _bmO = new IntersectionObserver(E => { if (!E.some(e => e.isIntersecting)) return; _bmO.disconnect(); _bmO = null; _bmDa = k; c.classList.add('auf'); requestAnimationFrame(() => c.classList.remove('vor')); setTimeout(() => c.classList.remove('auf'), 2600); }, { threshold: .35 }); _bmO.observe(c);
}
// Übung aufs Rack legen: die Scheiben gleiten vom Arm, dann fährt die Seite zum Rack
function aufsRack(id, b) {
  const go = () => { S.selEx = id; _bmDa = ($('.bm-f') || { dataset: {} }).dataset.k || ''; render(); const el = $('#card-e1'); if (el) gleitZu(el); };
  if (calm() || !b || !$('.bm-p u', b) || S.selEx === id) return go(); b.classList.add('ab'); setTimeout(go, 330);
}
