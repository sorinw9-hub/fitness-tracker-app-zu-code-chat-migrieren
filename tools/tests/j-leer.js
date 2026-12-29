// echter Leerzustand: „Leer starten“ antippen, dann die gewünschte Ansicht
module.exports = async (p, { f }) => { await p.waitForTimeout(500); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /Leer starten/.test(b.textContent)); b.click(); }); await p.waitForTimeout(400); await p.evaluate(v => { location.hash = v; }, f.v || 'heute'); };
