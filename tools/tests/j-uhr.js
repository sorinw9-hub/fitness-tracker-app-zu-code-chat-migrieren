// Hallenuhr: Schnelltasten, ±5, Tippen aufs Blatt, Griff ziehen über eine Stunde, Eintippen, Speichern
module.exports = async (p, { out, name, f }) => {
  const t = ms => p.waitForTimeout(ms), log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), ok = (k, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); log((g ? 'gut  ' : 'FALSCH ') + k, g ? a : { ist: a, soll: b }); if (!g) throw new Error('Uhr: ' + k); };
  await p.waitForFunction(() => document.querySelector('#fab,[data-act=new]'), null, { timeout: 20000 }); await t(500);
  await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'new'; b.dataset.v = 'sport'; document.querySelector('#view').append(b); b.click(); b.remove(); }); await p.waitForSelector('#sheet.on', { timeout: 8000 }); await t(2200);
  const st = () => p.evaluate(() => { const w = +(/rotate\(([-\d.]+)/.exec(document.querySelector('#ck-k').getAttribute('transform')) || [])[1]; return { min: document.querySelector('#sheet .ckz input').value, u: document.querySelector('#ck-u').innerText.replace(/\s/g, ' '), w: Math.round(w), voll: !!document.querySelector('#ck-h').getAttribute('d') }; });
  const ruhe = async () => { let a = '', i = 0; while (i++ < 30) { const b = JSON.stringify(await st()); if (a === b) return; a = b; await t(250); } };
  log('Start', await st()); await p.click('#sheet .qk [data-v="45"]'); await ruhe(); ok('45', await st(), { min: '45', u: 'Minuten', w: 270, voll: false });
  await p.click('#sheet .pm button:last-child'); await ruhe(); ok('+5', await st(), { min: '50', u: 'Minuten', w: 300, voll: false });
  await p.click('#sheet .qk [data-v="90"]'); await ruhe(); ok('90', await st(), { min: '90', u: '1 h 30', w: 180, voll: true }); await p.screenshot({ path: `${out}/${name}-90.png` });
  await p.click('#sheet .qk [data-v="60"]'); await ruhe(); const s60 = await st(); ok('60', { ...s60, w: s60.w % 360 }, { min: '60', u: '1 h 00', w: 0, voll: false });
  await p.click('#sheet .qk [data-v="30"]'); await ruhe();
  const b = await p.evaluate(() => { const r = document.querySelector('#ck .ckf').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 240]; }), at = (w, r) => [b[0] + r * b[2] * Math.sin(w * Math.PI / 180), b[1] - r * b[2] * Math.cos(w * Math.PI / 180)];
  await p.mouse.click(...at(90, 60)); await ruhe(); ok('Tippen auf 15', await st(), { min: '15', u: 'Minuten', w: 90, voll: false });
  await p.mouse.move(...at(90, 96)); await p.mouse.down(); for (let w = 100; w <= 90 + 270 + 122; w += 12) await p.mouse.move(...at(w, 96)); const beim = await st(); await p.mouse.up(); await ruhe(); const nach = await st(); log('gezogen', { beim, nach }); ok('Ziehen über die volle Stunde', nach.min, '80');
  await p.locator('#sheet .ckz input').fill('100'); await ruhe(); ok('Eintippen', await st(), { min: '100', u: '1 h 40', w: 240, voll: true }); await p.screenshot({ path: `${out}/${name}-100.png` });
  await p.locator('#sheet .ckz input').fill(''); await ruhe(); const l = await st(); ok('leer', { ...l, w: l.w % 360 }, { min: '', u: 'Minuten', w: 0, voll: false }); await p.click('#sheet .qk [data-v="45"]'); await ruhe();
  if (f.nurlesen) return; const n0 = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('trainingslog-v1') || '{}'); return JSON.stringify(s).length; }); await p.locator('#sheet [data-act=save]').first().click(); await t(2500); log('gespeichert', await p.evaluate(v => { const s = localStorage.getItem('trainingslog-v1') || '{}'; return { zu: !document.querySelector('#sheet.on'), laenger: s.length > v, min45: /"min":45/.test(s) }; }, n0));
};
