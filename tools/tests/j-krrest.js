// Kraft, Reste: Tabellen von Rack, Baum und Muskeltafel hin und zurück, Übung aus der Muskeltafel öffnet das Eingabe-Blatt
module.exports = async (p, { out, name }) => {
  const w = ms => p.waitForTimeout(ms), L = [], ok = (t, v) => L.push((v ? 'ok ' : 'FEHLER ') + t);
  await w(600);
  const zu = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 20, behavior: 'instant' }); }, q);
  const druck = q => p.evaluate(q => { const e = document.querySelector(q); if (e) e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return !!e; }, q);
  const blatt = () => p.evaluate(() => { const s = document.querySelector('#sheet'); return s.classList.contains('on') ? s.innerText.replace(/\s+/g, ' ').slice(0, 400) : ''; });
  for (const [k, n] of [['e1', 'Rack'], ['exs', 'Baum'], ['grp', 'Muskeltafel']]) {
    const K = '[data-act="tbl"][data-v="' + k + '"]';
    await zu(K); await w(900); await druck(K); await w(700);
    const t = await p.evaluate(K => { const c = document.querySelector(K).closest('section'); return { tab: !!c.querySelector('table'), zeilen: c.querySelectorAll('tbody tr').length, quer: c.scrollWidth - c.clientWidth }; }, K);
    ok(n + ' als Tabelle ' + JSON.stringify(t), t.tab && t.zeilen > 0 && t.quer < 2);
    if (k !== 'grp') await (await p.$('#card-' + k)).screenshot({ path: `${out}/${name}-${k}.png` });
    await druck(K); await w(900);
    ok(n + ' zurück', await p.evaluate(K => !document.querySelector(K).closest('section').querySelector('table'), K));
  }
  await zu('#kt-h2'); await w(1500);
  if (!(await p.$('[data-act="mus-ex"]'))) ok('Muskel gewählt', await druck('[data-act="mus"]'));
  await w(900);
  ok('Übung aus der Muskeltafel', await druck('[data-act="mus-ex"]')); await w(1200);
  const b = await blatt(); ok('Eingabe offen: ' + b.slice(0, 70), b); await p.keyboard.press('Escape'); await w(900); ok('zu', !(await blatt()));
  console.log('   ', name, '\n      ' + L.join('\n      '));
};
