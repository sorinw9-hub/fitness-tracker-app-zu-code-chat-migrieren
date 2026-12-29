// Ausdauer bedienen: Startnummer öffnet den Eintrag, Pfeile rollen, Rangliste öffnet, Uhr wählen, Rennen gegen den Rekord, Link ins Trainingsbuch
module.exports = async (p, { name }) => {
  const w = ms => p.waitForTimeout(ms), L = [], ok = (t, v) => L.push((v ? 'ok ' : 'FEHLER ') + t);
  const zu = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 60, behavior: 'instant' }); }, q);
  const blatt = () => p.evaluate(() => { const s = document.querySelector('#sheet'); return s && s.classList.contains('on') ? s.innerText.replace(/\s+/g, ' ').slice(0, 90) : ''; });
  const tippe = async q => { const e = typeof q === 'string' ? await p.$(q) : q, b = await e.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };   // die Nummern wehen, p.click wartet auf Stillstand
  const schliessen = async () => { await p.keyboard.press('Escape'); await w(900); };
  await w(600); await zu('.bib'); await w(4200);
  const n = await p.$$eval('.bib-b', b => b.length); ok(n + ' Nummern', n > 0);
  await tippe('.bib-b'); await w(1100); const b1 = await blatt(); ok('Nummer öffnet: ' + b1, b1); await schliessen(); ok('Blatt zu', !(await blatt()));
  const sl = () => p.$eval('.bib-s', e => Math.round(e.scrollLeft));
  if (await p.isVisible('.bib-n button:last-child')) { await p.click('.bib-n button:last-child'); await w(1300); const a = await sl(); ok('Pfeil rechts: ' + a, a > 100); await p.click('.bib-n button:first-child'); await w(1300); const b = await sl(); ok('Pfeil links: ' + b, b < 5); }
  await zu('#card-best'); await w(700); const h0 = await p.textContent('#su-h3'); const U = await p.$$('.su-b');
  if (U.length > 1) { await tippe(U[1]); await w(700); const h1 = await p.textContent('#su-h3'); ok(`Uhr wählt Rangliste: ${h0} → ${h1}`, h0 !== h1 && await p.$eval('.su-b:nth-child(1)', () => document.querySelectorAll('.su-b')[1].getAttribute('aria-pressed') === 'true')); }
  await w(3600); await p.click('.su-l ol button'); await w(1100); const b2 = await blatt(); ok('Rangliste öffnet: ' + b2, b2); await schliessen();
  if (await p.$('[data-act="su-b"]')) { await zu('.su-f'); await w(300); await p.click('[data-act="su-b"]'); await w(2200); const y = await p.evaluate(() => scrollY), t = await p.$$eval('[data-tag]', e => e.map(x => x.textContent)); ok(`Rennen: oben ${y}, Schilder ${t.join(' / ')}`, y < 40 && /Rekord|Platz/.test(t.join())); }
  await zu('.bib-a'); await w(300); await p.click('.bib-a'); await w(1500); const h = await p.evaluate(() => location.hash); ok('Link: ' + h, /^#art-/.test(h));
  console.log('   ', name, '\n      ' + L.join('\n      '));
};
