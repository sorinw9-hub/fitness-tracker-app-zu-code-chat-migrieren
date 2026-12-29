// Einstellungen: Backup einspielen, Trainingsart ändern, Übung ändern, Farbe/Symbol, WOD-Editor, Demo, alles löschen (nur örtlich nachgebaut)
const fs = require('fs');
module.exports = async (p, { out, name, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), shot = n => p.screenshot({ path: `${out}/${name}-${n}.png` }), w = ms => p.waitForTimeout(ms), ev = (fn, a) => p.evaluate(fn, a);
  const st = () => ev(() => JSON.parse(localStorage.getItem('trainingslog-v1')).settings), cnt = () => ev(() => { const s = JSON.parse(localStorage.getItem('trainingslog-v1')); let n = 0, b = 0; for (const m of Object.values(s.months)) { n += Object.values(m.s || {}).filter(x => !x.del).length; b += Object.values(m.w || {}).filter(x => !x.del).length; } return { n, b }; });
  await w(500); await ev(() => { location.hash = 'einstellungen'; }); await w(500);
  const act = async (sel, i = 0) => { const ok = await ev(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return false; e.click(); return true; }, [sel, i]); await w(250); return ok; };
  if (f.part === 'arten') {
    log('Art auf', await act('[data-act="ty-open"][data-v="lauf"]')); await ev(() => document.querySelector('[data-act="ty-open"][data-v="lauf"]').scrollIntoView({ block: 'start' })); await w(300); await shot('art');
    await p.fill('input[data-ty="lauf"][data-k="name"]', 'Joggen'); await ev(() => document.activeElement.blur()); await w(300);
    log('Farbe', await act('[data-act="ty-slot"][data-ty="lauf"]', 5)); log('Symbol', await act('[data-act="ty-icon"][data-ty="lauf"]', 3)); log('Lauf', (await st()).types.find(t => t.id === 'lauf'));
    log('Cindy auf', await act('[data-act="ty-open"][data-v="cindy"]')); await ev(() => document.querySelector('[data-act="ty-open"][data-v="cindy"]').scrollIntoView({ block: 'start' })); await w(300); await shot('wod'); log('Bewegung dazu', await act('[data-act="wod-add"]')); log('Cindy', (await st()).types.find(t => t.id === 'cindy')?.wod);
    log('neue Art', await act('[data-act="add-type"]')); log('Arten', (await st()).types.length); await shot('neu');
    log('Übung auf', await act('[data-act="ex-open"]')); await ev(() => document.querySelector('[data-act="ex-open"]').scrollIntoView({ block: 'center' })); await w(200); await shot('uebung'); log('neue Übung', await act('[data-act="add-ex2"]')); log('Übungen', (await st()).exercises.length);
    for (const v of ['heute', 'verlauf', 'art-lauf']) { await ev(v => { location.hash = v; }, v); await w(700); } await shot('joggen');
  } else {
    // leer anfangen, Backup einspielen
    await p.setInputFiles('#bk-file', process.env.DATEN); await w(900); log('nach Einspielen', await cnt()); log('Meldung', await ev(() => (document.querySelector('.msg,.io,#io-msg') || document.querySelector('#sec-data')).innerText.slice(-140))); await shot('eingespielt');
    // Apple Health: kleine erfundene Exportdatei
    const xml = `<?xml version="1.0"?><HealthData locale="de_DE">\n <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Waage" unit="kg" creationDate="2026-10-02 07:00:00 +0200" startDate="2026-10-02 07:00:00 +0200" endDate="2026-10-02 07:00:00 +0200" value="81.4"/>\n<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30.5" durationUnit="min" sourceName="Watch" creationDate="2026-10-03 08:40:00 +0200" startDate="2026-10-03 08:00:00 +0200" endDate="2026-10-03 08:30:30 +0200"><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="5.6" unit="km"/></Workout>\n</HealthData>`;
    fs.writeFileSync(`${out}/${name}-export.xml`, xml); await p.setInputFiles('#ah-file', `${out}/${name}-export.xml`); await w(1500); await ev(() => document.querySelector('#sec-ah').scrollIntoView({ block: 'start' })); await w(200); await shot('health'); log('Health', await ev(() => document.querySelector('#ah-box').innerText.slice(0, 400)));
    log('Import', await act('[data-act="ah-import"]')); await w(900); log('danach', await cnt()); await shot('health2');
    // alles löschen: zweistufig
    log('Löschen 1', await ev(() => { const b = [...document.querySelectorAll('[data-act="wipe"]')][0]; b.click(); return b.innerText; })); await w(300); log('Knopf fragt nach', await ev(() => [...document.querySelectorAll('[data-act="wipe"]')].map(b => b.innerText))); log('noch da', await cnt()); await shot('wipe');
  }
};
