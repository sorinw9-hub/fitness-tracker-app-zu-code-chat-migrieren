// ---------- Bewegung: Rollziffern, Schieber, Rollscheibe, Bühne, Feier ----------
const _rm = window.matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => _rm.matches;
const isDark = () => { const t = S.theme || 'auto'; return t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches); };
// Farbe einer Trainingsart als Inline-Stil: Scheibenfarbe plus Schrift darauf (Gelb trägt dunkle Schrift wie im Wettkampf)
const inkOn = slot => slot === 2 ? '#1a1404' : '#fff';
{ const i = new Image(); i.onload = () => document.documentElement.classList.add('spr'); i.src = 'b/scheiben.webp'; } // Scheibenfotos da: auch das Zeichen der App wird eine echte Scheibe
const slotOf = t => t && t.slot >= 0 && t.slot < 8 ? t.slot : 8;
const tint = t => `--tc:${colorOf(t)};--ti:${inkOn(t ? t.slot : -1)};--k:${slotOf(t)}`; // --k: Spalte im Scheiben-Bogen
// kräftige Flächenfarben, auf denen weiße (bei Gelb dunkle) Schrift sicher lesbar ist
const FLOOD = ['#c8101a', '#0d4db4', '#f0b21a', '#6239d0', '#087a33', '#007d9c', '#c44800', '#c42c72'];
const floodOf = t => t && t.slot >= 0 && t.slot < 8 ? FLOOD[t.slot] : '#5d6167';
const slotKey = t => t && t.slot >= 0 && t.slot < 8 ? 'c' + t.slot : 'cx';

// ----- Rollziffern: im Markup steht immer die fertige Zahl, die Walzen laufen nur einmal darüber -----
const roll = (txt, unit) => `<span class="od"><i>${esc(txt)}</i></span>${unit ? `<small>${esc(unit)}</small>` : ''}`;
function runRolls(root, delay = 0) {
  if (calm()) return;
  for (const el of $$('.od', root)) {
    const i = el.firstElementChild, tn = i && i.firstChild; if (!tn || el.classList.contains('run')) continue;
    const s = tn.data, base = el.getBoundingClientRect(); if (!base.width || base.width > 900) continue;
    const w = document.createElement('span'); w.className = 'odw'; w.setAttribute('aria-hidden', 'true'); w.style.setProperty('--rd', delay + 'ms');
    // Walzen laufen im 1em-Raster, egal wie eng die Zeile gesetzt ist; so blitzt keine Nachbarziffer am Rand auf
    w.style.setProperty('--rt', ((el.offsetHeight / parseFloat(getComputedStyle(el).fontSize) - 1) / 2).toFixed(4) + 'em');
    const rg = document.createRange(); let k = 0, h = '';
    for (let n = 0; n < s.length; n++) {
      rg.setStart(tn, n); rg.setEnd(tn, n + 1); const x = (rg.getBoundingClientRect().left - base.left).toFixed(2), c = s[n];
      if (/\d/.test(c)) { const d = +c + 10; h += `<span class="ods" style="left:${x}px;--d:${d};--k:${k++}">${'01234567890123456789'.split('').join('\n')}</span>`; }
      else h += `<span class="ods" style="left:${x}px;animation:none">${esc(c)}</span>`;
    }
    if (!k) continue;
    w.innerHTML = h; el.appendChild(w); el.classList.add('run');
    setTimeout(() => { el.classList.remove('run'); w.remove(); }, 1150 + delay + k * 75);
  }
}

// ----- Schieber in Umschaltern: gleitet vom alten zum neuen Feld, auch wenn die Ansicht neu gezeichnet wurde -----
const _segPos = {};
function runSegs(root) {
  $$('.seg', root).forEach((sg, n) => {
    const on = $('button[aria-pressed=true]', sg); if (!on) return;
    const key = (sg.closest('#sheet') ? 's' : S.view) + '|' + (sg.getAttribute('aria-label') || (on.dataset.act + n)), a = { x: on.offsetLeft, w: on.offsetWidth }, p = _segPos[key];
    const th = document.createElement('i'); th.className = 'thumb'; th.style.width = a.w + 'px'; th.style.transform = `translateX(${a.x}px)`; sg.appendChild(th); _segPos[key] = a;
    if (p && (p.x !== a.x) && !calm() && th.animate) th.animate([{ transform: `translateX(${p.x}px)`, width: p.w + 'px' }, { transform: `translateX(${a.x}px)`, width: a.w + 'px' }], { duration: 620, easing: getComputedStyle(document.documentElement).getPropertyValue('--soft').trim() || 'ease-out' });
    if (sg.scrollWidth > sg.clientWidth + 2) sg.scrollLeft = a.x - (sg.clientWidth - a.w) / 2;
  });
}

// ----- Navigation: die Scheibe rollt zum gewählten Bereich -----
function rollNav() {
  for (const nav of [$('#tabs'), $('#tabbar')]) {
    const pl = nav && $('.nav-pl', nav), a = nav && $('a[aria-current=page]', nav); if (!pl) continue;
    if (!a) { pl.style.opacity = '0'; continue; } if (!a.offsetWidth) continue;
    pl.style.opacity = '';
    const vert = nav.id === 'tabs', d = vert ? a.offsetTop : a.offsetLeft + (a.offsetWidth - pl.offsetWidth) / 2;
    const deg = d / (Math.PI * pl.offsetWidth) * 360, first = !pl.dataset.set; pl.dataset.set = '1';
    if (first) pl.style.transition = pl.firstElementChild.style.transition = 'none';
    pl.style.transform = vert ? `translateY(${d}px)` : `translateX(${d}px)`; pl.firstElementChild.style.transform = `rotate(${deg}deg)`;
    if (first) { void pl.offsetWidth; pl.style.transition = pl.firstElementChild.style.transition = ''; }
  }
}

// ----- 3D-Bühne: Ansichten beschreiben sie nur, eingehängt wird nach dem Zeichnen -----
let _stage = null, _dial = null, _holdT = 0, _freshAt = -1e9, _anim = false;
const holdStage = ms => { _holdT = performance.now() + ms; };
const stageSlot = (spec, inner = '') => { _stage = spec; return `<div class="stage-3d" data-stage>${inner}</div>`; };
const dialSlot = spec => { _dial = spec; return `<div class="dial" data-dial aria-hidden="true"></div><svg class="dial-n" viewBox="0 0 28 112" aria-hidden="true"><path d="M14 104 6 60V0h16v60z" fill="currentColor"/><path d="M14 104 6 60V0h8z" fill="#fff" opacity=".22"/></svg>`; };
function syncStage(root, fresh) {
  if (Rueck.on || Feier.on) return; // Rückblick oder Feier haben die Bühne
  const el = $('[data-stage]', root);
  if (el && _stage) { _stage.wait = Math.max(0, _holdT - performance.now()) / 1000; if (Stage.attach(el, _stage, fresh) === false && _stage.alt) el.innerHTML = _stage.alt(); } else Stage.detach();
  const d = $('[data-dial]', root); if (d && _dial) Dial.mount(d, _dial, fresh);
  onScroll();
}
let _sq = 0;
// Beim Scrollen geht die Halle in die Unschärfe, Aussage und Glastafeln weichen dem Blatt, das darüber gleitet
function onScroll() {
  if (_sq) return;
  _sq = requestAnimationFrame(() => {
    _sq = 0; const sl = Stage.slot; if (!sl || Rueck.on || Feier.on) return;
    const st = sl.parentElement, pg = st.nextElementSibling, si = $('.stage-in', st), H = Math.max(200, st.offsetHeight), v = clamp(window.scrollY / H, 0, 1);
    const cut = pg && pg.classList.contains('page') ? Math.max(0, st.getBoundingClientRect().bottom - pg.getBoundingClientRect().top) : 0;
    Stage.scroll(v, cut);
    sl.classList.toggle('sc', v > .002); sl.style.setProperty('--so', clamp(1 - (v - .03) * 3.2, 0, 1).toFixed(3)); // Schilder im Bild
    if (si) {
      const on = v > .002, hh = $('.hh', si), o = clamp(1 - (v - .05) * 2.1, 0, 1);
      si.style.clipPath = on ? `inset(-40px -400px ${cut.toFixed(0)}px)` : ''; si.style.opacity = on ? o.toFixed(3) : ''; si.style.visibility = o ? '' : 'hidden';
      if (hh) hh.style.transform = on && !calm() ? `translateY(${(-v * H * .16).toFixed(1)}px)` : '';
    }
  });
}
window.addEventListener('scroll', onScroll, { passive: true });

// ----- Diagramme spielen, sobald sie ins Bild kommen; ohne Beobachter stehen sie einfach fertig da -----
let _io = null;
function playIn(root, fresh) {
  if (_io) { _io.disconnect(); _io = null; }
  if (!fresh || calm() || !window.IntersectionObserver) return;
  const els = $$('[data-play]', root); if (!els.length) return;
  _io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target; if (!e.isIntersecting) return;
    const cls = el.dataset.play || 'play';
    if (!el.dataset.pl) { el.dataset.pl = '1'; el.classList.add(cls, 'hold'); el._t = setTimeout(go, 1400); }
    function go() { if (el.dataset.pl === '2') return; el.dataset.pl = '2'; clearTimeout(el._t); el.classList.remove('hold'); _io && _io.unobserve(el); setTimeout(() => el.classList.remove(cls), 3200); }
    if (e.intersectionRatio > .22 || e.intersectionRect.height > window.innerHeight * .3) go();
  }), { threshold: [0, .1, .23, .5] });
  els.forEach(el => _io.observe(el));
}
// fresh: neue Ansicht. Trifft kurz danach ein zweiter Datenstand ein, laufen die Einblendungen weiter statt abzubrechen
function afterRender(el, fresh) {
  const now = performance.now(), young = now - _freshAt < 700; if (fresh) _freshAt = now;
  if (fresh || young) el.classList.add('view-in'); const go = fresh || young || _anim; _anim = false;
  rollNav(); runSegs(el); syncStage(el, fresh); playIn(el, go); if (go) ztAuftritt(el); srAuftritt(el, go); rackAuftritt(el); baumAuftritt(el); suAuftritt(el); leinenAuftritt(el); geradeAuftritt(el); zfAuftritt(el); meAuftritt(el, fresh); lbFolgen(); if (go) runRolls(el, fresh ? 140 : 0);
}

// ----- Neue Bestleistung: Fläche in der Farbe der Art, drei weiße Lampen, Scheibenregen -----
const lamps = () => `<span class="lamps" aria-hidden="true">${[0, 1, 2].map(i => `<i style="--i:${i}"></i>`).join('')}</span>`;
function celebrate(o) {
  $('.cele')?.remove();
  const el = document.createElement('button'); el.type = 'button'; el.className = 'cele'; el.setAttribute('style', o.style); el.setAttribute('aria-label', `${o.title} ${o.big} ${o.unit || ''} ${o.sub || ''}. Schließen`);
  el.innerHTML = `<i class="cb-p"></i><canvas></canvas><span class="cb-t">${lamps()}<span class="c1">${esc(o.title)}</span><span class="c2">${esc(o.big)}${o.unit ? `<small>${esc(o.unit)}</small>` : ''}</span>${o.sub ? `<span class="c3">${esc(o.sub)}</span>` : ''}</span>`;
  document.body.appendChild(el); let raf = 0, done = false;
  const close = () => { if (done) return; done = true; el.classList.add('out'); if (o.done) setTimeout(o.done, calm() ? 0 : 280); setTimeout(() => { cancelAnimationFrame(raf); el.remove(); }, calm() ? 0 : 500); };
  el.addEventListener('click', close); setTimeout(close, 5200);
  if (!calm()) raf = plateRain($('canvas', el), v => { raf = v; });
}
const TAU2 = Math.PI * 2;
function plateRain(cv, keep) {
  const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, x = cv.getContext('2d'); cv.width = W * d; cv.height = H * d;
  const cs = getComputedStyle(document.documentElement), cols = [0, 1, 2, 3, 4, 5, 6].map(i => { const p = document.createElement('i'); p.style.color = `var(--c${i})`; document.body.appendChild(p); const v = getComputedStyle(p).color; p.remove(); return v; }).concat('#f3f2ee', '#17181a');
  const N = Math.round(clamp(W * H / 15000, 26, 80)), R = rng(7 + (Date.now() % 9973));
  const ps = Array.from({ length: N }, (_, i) => { const r = 11 + R() * R() * 46; return { r, x: R() * W, y: -r - R() * H * .9 - 60, vx: (R() - .5) * 90, vy: 120 + R() * 200, a: R() * 6.3, va: (R() - .5) * 9, t: R() * 6.3, vt: 1.5 + R() * 5, c: cols[i % cols.length], b: 0 }; });
  let last = 0, T = 0;
  const step = t => {
    const dt = Math.min(.034, last ? (t - last) / 1000 : .016); last = t; T += dt;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); let alive = 0;
    for (const p of ps) {
      if (T < 1.0) { alive++; continue; }
      p.vy += 1350 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.t += p.vt * dt;
      if (p.y > H - p.r && p.vy > 0 && p.b < 2 && p.r > 20) { p.y = H - p.r; p.vy *= -.42; p.vx *= .8; p.va = p.vx / p.r; p.b++; }
      if (p.y > H + p.r * 2) continue; alive++;
      const sq = Math.abs(Math.cos(p.t)) * .82 + .18;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a * .35); x.scale(1, sq);
      x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(0, p.r * .16 / sq, p.r, 0, 7); x.fill();
      x.fillStyle = p.c; x.beginPath(); x.arc(0, 0, p.r, 0, TAU2); x.closePath(); x.moveTo(p.r * .16, 0); x.arc(0, 0, p.r * .16, 0, TAU2); x.fill('evenodd');
      x.lineWidth = Math.max(1, p.r * .07); x.strokeStyle = 'rgba(0,0,0,.24)'; x.beginPath(); x.arc(0, 0, p.r * .62, 0, 7); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(0, 0, p.r * .92, 3.6 - p.a * .35, 5.2 - p.a * .35); x.stroke();
      x.restore();
    }
    if (alive && cv.isConnected) keep(requestAnimationFrame(step));
  };
  return requestAnimationFrame(step);
}

// ----- Blatt am Kopf nach unten ziehen schließt es -----
function sheetDrag(head, sheet, close) {
  let g = null;
  head.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button')) return; g = { id: e.pointerId, y: e.clientY, t: e.timeStamp, v: 0, ly: e.clientY }; try { head.setPointerCapture(e.pointerId); } catch (_) { } });
  head.addEventListener('pointermove', e => { if (!g || g.id !== e.pointerId) return; const dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t); g.v = .6 * g.v + .4 * (e.clientY - g.ly) / dt; g.ly = e.clientY; g.t = e.timeStamp; sheet.classList.add('drag'); sheet.style.setProperty('--dy', (dy > 0 ? dy : dy * .12) + 'px'); });
  const up = e => { if (!g || g.id !== e.pointerId) return; const dy = e.clientY - g.y, v = g.v; g = null; sheet.classList.remove('drag'); if (e.type === 'pointerup' && (dy > 150 || (dy > 30 && v > .7))) close(); setTimeout(() => sheet.style.setProperty('--dy', '0px'), 0); };
  head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
}
// nach Schriftwechsel oder Drehen des Geräts sitzt der Schieber wieder genau auf seinem Feld
function runSegsFix() { $$('.seg').forEach(sg => { const th = $('.thumb', sg), on = $('button[aria-pressed=true]', sg); if (th && on) { th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`; } }); }
