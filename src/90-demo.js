// ---------- Demo data (never written to storage) ----------
let _demo = null, _demoDay = '';
function demoMonths() {
  const td = today(); if (_demo && _demoDay === td) return _demo;
  const R = rng(20261129), months = {}, start = addDays(weekStart(td), -7 * 26);
  const add = (d, id, e) => { const m = monthId(d); (months[m] = months[m] || { v: 1, s: {}, w: {} }).s[id] = { ...e, d, u: 1 }; };
  const addW = (d, b) => { const m = monthId(d); (months[m] = months[m] || { v: 1, s: {}, w: {} }).w[d] = { ...b, u: 1 }; };
  const r25 = v => Math.round(v / 2.5) * 2.5;
  const lift = (base, perWk, wk, reps) => { const e1 = base + perWk * wk + (R() - 0.5) * base * 0.025; return r25(e1 / (1 + reps / 30)); };
  const plan = {
    1: { t: 'kraft', ex: [['bank', 85, .42, [5, 5, 5, 6]], ['schulter', 54, .2, [8, 8, 7]], ['dips', 12, .15, [8, 8, 8]], ['seitheben', 10, .04, [12, 12, 12]], ['trizeps', 25, .1, [10, 10, 10]]] },
    2: { t: 'lauf', kind: 'easy' },
    3: { t: 'kraft', ex: [['kreuzheben', 150, .85, [5, 5, 4]], ['klimmzug', 8, .15, [6, 6, 5, 5]], ['rudern', 70, .32, [8, 8, 8]], ['bizeps', 14, .05, [10, 10, 10]]] },
    4: { t: 'judo' },
    5: { t: 'kraft', ex: [['kniebeuge', 118, .7, [5, 5, 5]], ['rkh', 95, .45, [8, 8, 8]], ['beinpresse', 190, .9, [10, 10, 10]], ['ausfall', 22, .08, [10, 10]]] },
    6: { t: 'lauf', kind: 'long' },
    0: { t: 'mobility' },
  };
  let bw = 83.4, bfv = 17.6;
  for (let d = start; d <= td; d = addDays(d, 1)) {
    const wd = pd(d).getDay(), wk = Math.floor(dayDiff(start, d) / 7), deload = wk % 7 === 6;
    const p = plan[wd]; const id = 'demo' + d.replace(/-/g, '') + wd;
    if (p && !(R() < (p.t === 'mobility' ? 0.55 : 0.1))) {
      if (p.t === 'kraft') {
        const ex = p.ex.map(([e, base, inc, reps]) => {
          const isBw = e === 'dips' || e === 'klimmzug';
          return { e, s: reps.map((r, i) => { const kg = isBw ? Math.max(0, r25(base * (deload ? .6 : 1) + inc * wk + (R() - .5) * 3)) : lift(base * (deload ? 0.88 : 1), inc, wk, r); if (i === reps.length - 1 && R() < .3) r = Math.max(1, r - 1); return [kg, r]; }) };
        });
        add(d, id, { t: 'kraft', min: 60 + Math.round(R() * 25), rpe: deload ? 6 : 7 + Math.round(R() * 2), ex, n: null });
      } else if (p.t === 'lauf') {
        const long = p.kind === 'long', tempo = !long && wk % 3 === 1;
        const km = long ? 10 + Math.min(6.5, wk * 0.28) + R() * 1.6 : tempo ? 6 + R() * 1.5 : 6 + R() * 2.4;
        const pace = (long ? 352 : tempo ? 298 : 336) - wk * (long ? 0.9 : 1.1) + (R() - 0.5) * 14;
        add(d, id, { t: 'lauf', km: Math.round(km * 100) / 100, sec: Math.round(km * pace), min: Math.round(km * pace / 60), hr: Math.round((long ? 148 : tempo ? 166 : 150) + (R() - 0.5) * 8), hm: Math.round(20 + R() * (long ? 140 : 60)), rt: long ? 'long' : tempo ? 'tempo' : 'easy', rpe: long ? 6 : tempo ? 8 : 4 });
      } else if (p.t === 'judo') add(d, id, { t: 'judo', min: 90, rpe: 7 + Math.round(R() * 2), n: R() < .3 ? 'Randori, Bodenarbeit' : null });
      else add(d, id, { t: 'mobility', min: 25 + Math.round(R() * 15), rpe: 2 + Math.round(R()) });
    }
    if (wd === 3 && wk % 4 === 2 && R() < .7) add(d, id + 'r', { t: 'rad', km: Math.round((28 + R() * 22) * 10) / 10, sec: Math.round((28 + R() * 22) * 116), min: 70, hr: 138, hm: Math.round(180 + R() * 300), rpe: 5 });
    bw += -0.016 + (R() - 0.5) * 0.05; bfv -= 0.008;
    if (R() < 0.78) addW(d, { kg: Math.round((bw + (R() - 0.5) * 0.9 + (wd === 1 ? 0.35 : 0)) * 10) / 10, bf: wd === 0 && R() < .8 ? Math.round((bfv + (R() - .5) * .5) * 10) / 10 : null, wc: wd === 0 && wk % 2 === 0 ? Math.round((86.5 - wk * 0.09 + (R() - .5) * .6) * 10) / 10 : null });
  }
  _demo = months; _demoDay = td; return months;
}

