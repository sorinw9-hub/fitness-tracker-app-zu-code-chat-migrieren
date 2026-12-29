// Filmstreifen: Zeit steht still, je Schritt laufen rAF/Timer (page.clock) und CSS-Animationen gemeinsam weiter
const ACT = {
  heute: { pre: p => p.evaluate(() => { location.hash = 'verlauf'; }), go: p => p.evaluate(() => { location.hash = 'heute'; }), t: [40, 160, 320, 480, 680, 900, 1150, 1450, 1800, 2400] },
  kraft: { pre: p => p.evaluate(() => { location.hash = 'verlauf'; }), go: p => p.evaluate(() => { location.hash = 'kraft'; }), t: [40, 160, 320, 480, 680, 900, 1150, 1450, 1800, 2400] },
  ausdauer: { pre: p => p.evaluate(() => { location.hash = 'verlauf'; }), go: p => p.evaluate(() => { location.hash = 'ausdauer'; }), t: [40, 250, 600, 1200, 2200, 3500, 5500, 8000, 11000, 13000] },
  koerper: { pre: p => p.evaluate(() => { location.hash = 'verlauf'; }), go: p => p.evaluate(() => { location.hash = 'koerper'; }), t: [40, 120, 240, 400, 600, 850, 1150, 1500, 1900, 2500] },
  // neue Bestleistung speichern: Lampen, Zahl, Scheibenregen, danach gleitet die neue Scheibe auf
  feier: { pre: async (p, tick) => { const run = async (fn, n = 6) => { await p.evaluate(fn); for (let i = 0; i < n; i++) await tick(200); };
      await run(() => document.querySelector('#fab').click()); await run(() => document.querySelector('#sh-body .tt[data-v="kraft"]').click()); await run(() => document.querySelector('#sh-body [data-act="add-ex"]').click()); await run(() => document.querySelector('#picker .pk').click());
      await run(() => { const set = (f, v) => { const e = document.querySelector(`#sh-body input[data-f="${f}"]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; set('kg', '120'); set('r', '3'); }); },
    go: p => p.evaluate(() => document.querySelector('#sheet [data-act="save"]').click()), t: [80, 300, 520, 760, 1000, 1300, 1700, 2100, 2500, 3000, 3600, 4400, 5300, 5700, 6000, 6500] },
  // auf „Heute“ speichern ohne Rekord: Blatt geht zu, Scheibe kommt auf die Stange
  neu: { pre: async (p, tick) => { const run = async (fn, n = 6) => { await p.evaluate(fn); for (let i = 0; i < n; i++) await tick(200); }; await run(() => document.querySelector('.tile[data-v="kraft"]').click()); },
    go: p => p.evaluate(() => document.querySelector('#sheet [data-act="save"]').click()), t: [60, 160, 260, 380, 520, 680, 860, 1100, 1400, 2000] },
  zeitraum: { pre: async p => { await p.evaluate(() => { location.hash = 'kraft'; }); }, go: p => p.evaluate(() => document.querySelector('.chip[data-act="ex"]:nth-child(2)').click()), t: [40, 120, 220, 340, 480, 640, 820, 1050, 1400, 2000] },
  // Blatt schließen und Trainingsart wechseln
  zu: { pre: async (p, tick) => { await p.evaluate(() => document.querySelector('#fab').click()); for (let i = 0; i < 8; i++) await tick(250); }, go: p => p.evaluate(() => document.querySelector('#sheet [data-act="close"], #sh-head button').click()), t: [40, 120, 220, 340, 500, 700] },
  wechsel: { pre: async (p, tick) => { await p.evaluate(() => document.querySelector('.tile[data-v="kraft"]').click()); for (let i = 0; i < 8; i++) await tick(250); }, go: p => p.evaluate(() => document.querySelector('#sh-body .tt[data-v="lauf"], #sheet .tt[data-v="lauf"]').click()), t: [40, 120, 240, 400, 600, 900] },
  sheet: { pre: async p => {}, go: p => p.evaluate(() => document.querySelector('#fab').click()), t: [40, 100, 180, 280, 400, 560, 800, 1100, 1500, 2000] },
};
module.exports = async (p, { out, name, f }) => {
  const a = ACT[f.act || 'heute'], tick = async ms => { await p.clock.runFor(ms); await p.evaluate(ms => { const W = window; W.__T = (W.__T || 0) + ms; W.__S = W.__S || new WeakMap(); for (const an of document.getAnimations()) { if (!W.__S.has(an)) { W.__S.set(an, W.__T - Math.min(ms, 30)); an.pause(); } const e = an.effect.getComputedTiming().endTime, t = W.__T - W.__S.get(an); if (t >= e) an.finish(); else an.currentTime = t; } }, ms); };
  await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now()) + 3000));
  await a.pre(p, tick); for (let i = 0; i < 12; i++) await tick(250);
  await a.go(p); let T = 0, n = 0; for (const t of a.t) { while (T < t) { const d = Math.min(40, t - T); await tick(d); T += d; } await p.screenshot({ path: `${out}/${name}-${String(n++).padStart(2, '0')}.png` }); }
};
