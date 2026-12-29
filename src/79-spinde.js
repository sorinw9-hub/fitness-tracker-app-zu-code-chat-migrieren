// ================= Spindreihe auf Heute: je Kennzahl eine Stahltür. Durch zehn Schlitze fällt Licht, einer je Woche; Antippen öffnet den Spind mit den Werten =================
// Kennzahl: {k, name, wert (HTML), len (Zeichen), d (Veränderung), sub, licht:[0…1|null], punkt, ding (Bild im Fach, 0–5), c (Farbe), kopf, zeilen:[{l, r, q, teile, ok, jetzt}], ziel:[Aktion, Wert, Text]}
const Spind = (() => {
  let offen = null, _t = 0;
  // Öffnungswinkel je Spalte: Betrachter steht vor der Mitte, das offene Blatt soll überall gleich weit nach links ragen (Maß: Türbreiten, Abstand 8)
  const winkel = (a, weit) => { for (let t = 72; t < 150; t += .5) { const r = t * Math.PI / 180; if ((a + Math.cos(r)) * 8 / (8 - Math.sin(r)) < a - weit) return t; } return 120; };
  const W1 = [0, 1, 2, 3, 4, 5].map(i => winkel((-.9 + i * .3) / .2886, .3)), W2 = [0, 1, 2].map(i => winkel((-.45 + i * .3) / .2886, .2));
  const zeile = (z, c) => `<li class="${z.jetzt ? 'jetzt' : ''}${z.ok ? ' ok' : ''}"><span>${esc(z.l)}</span><b>${esc(z.r)}</b><i class="sp-b${z.punkt ? ' pkt' : ''}" style="--q:${(z.q || 0).toFixed(3)}">${z.teile ? z.teile.map(f => `<i style="--bc:${f}"></i>`).join('') : z.q > 0 || z.punkt ? `<i style="--bc:${c}"></i>` : ''}</i></li>`;
  function html(list, kopf) {
    list = list.slice(0, 6); if (offen && !list.some(x => x.k === offen)) offen = null;
    return `<section class="spw" id="spinde" data-licht="${Stage.hour()}" data-play="play">${kopf}<div class="spw-b"><ol class="spw-l">${list.map((x, i) => {
      const auf = offen === x.k;
      return `<li class="sp${auf ? ' auf' : ''}${!i ? ' spalt' : ''}" data-k="${x.k}" style="--i:${i};--c:${i % 3};--r:${Math.floor(i / 3)};--w1:${-W1[i]}deg;--w2:${-W2[i % 3]}deg;${tintVon(x.c)}"><div class="sp-i" id="sp-${x.k}"${auf ? '' : ' inert'}><i class="sp-d" style="--n:${x.ding}"></i><ul aria-label="${esc(x.name)}, ${esc(x.kopf)}">${x.zeilen.map(z => zeile(z, x.c)).join('')}</ul>${x.ziel ? `<button type="button" class="sp-g" data-act="${x.ziel[0]}" data-v="${esc(x.ziel[1])}">${esc(x.ziel[2])}</button>` : ''}</div>`
        + `<button type="button" class="sp-f" data-act="spind" data-v="${x.k}" aria-expanded="${auf}" aria-controls="sp-${x.k}"><span class="sp-s${x.punkt ? ' pkt' : ''}" aria-hidden="true">${x.licht.map((h, j) => `<i style="--j:${j};--h:${h == null ? 0 : h.toFixed(3)}"${h == null || h <= 0 ? ' class="aus"' : j === x.licht.length - 1 ? ' class="jetzt"' : ''}></i>`).join('')}</span><span class="sp-n">${esc(x.name)}</span><span class="sp-w" style="--l:${x.len}">${x.wert}</span><span class="sp-u">${x.d || ''}${x.sub ? `<span>${x.sub}</span>` : ''}</span><span class="sp-a" aria-hidden="true"><i></i></span></button><i class="sp-r" data-act="spind" data-v="${x.k}"></i><i class="sp-k" data-act="spind" data-v="${x.k}"></i></li>`;
    }).join('')}</ol></div></section>`;
  }
  const tintVon = c => `--tc:${c};--k:${(/--c(\d)/.exec(c) || [0, 8])[1]}`;
  function setze(li, an) {
    if (!li) return; li.classList.toggle('auf', an); const i = $('.sp-i', li), f = $('.sp-f', li); if (i) i.inert = !an; if (f) f.setAttribute('aria-expanded', String(an));
    if (!calm()) { li.classList.remove('pendel'); void li.offsetWidth; li.classList.add('pendel'); }
  }
  function tipp(k, taste) {
    const w = $('#spinde'); if (!w) return; const li = $(`.sp[data-k="${k}"]`, w), war = offen === k; clearTimeout(_t);
    if (offen) setze($(`.sp[data-k="${offen}"]`, w), false);
    offen = war ? null : k; w.classList.toggle('einer', !!offen); if (!war) setze(li, true);
    if (taste) _t = setTimeout(() => { const z = war ? $('.sp-f', li) : $('.sp-g', li); z && z.focus({ preventScroll: true }); }, calm() ? 0 : 420);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && offen && !E) { const k = offen; e.stopPropagation(); tipp(k, true); } });
  // Tippen neben die Spinde macht den offenen wieder zu
  document.addEventListener('click', e => { if (offen && $('#spinde') && !e.target.closest('.sp.auf,.sp-f')) tipp(offen); });
  return { html, tipp, zu() { offen = null; }, get offen() { return offen; } };
})();
