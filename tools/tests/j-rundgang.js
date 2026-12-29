// Rundgang: eine Seite in echten Schritten durchscrollen und je Halt ein Bild machen (wie am iPad). Optionen: ab=, bis= (Halte), schritt= (px), ruhe= (ms je Halt)
// Erst scrollen und die Bühne ihre Unschärfe zeichnen lassen, dann anhalten: andersherum bleiben die Glastafeln der Bühne hinter den Karten stehen (nur ein Effekt des Tests)
module.exports = async (p, { out, name, f }) => {
  const w = ms => p.waitForTimeout(ms), vh = p.viewportSize().height, S = +f.schritt || Math.round(vh * .82), ruhe = +f.ruhe || 3200;
  await w(+f.start || 5200);
  const H = await p.evaluate(() => document.documentElement.scrollHeight), N = Math.ceil((H - vh) / S) + 1, ab = +f.ab || 0, bis = f.bis != null ? +f.bis : N;
  for (let i = ab; i <= Math.min(N, bis); i++) {
    await p.evaluate(y => { window.__stage && __stage.hold(false); scrollTo({ top: y, behavior: 'instant' }); }, i * S);
    if (i) { await w(1500); await p.evaluate(() => window.__stage && scrollY > 500 && __stage.hold(true)); }
    await w(i ? Math.max(300, ruhe - 1500) : 400);
    await p.screenshot({ path: `${out}/${name}-${i}.png` });
  }
  console.log('   ', name, 'Höhe', H, 'Halte', N + 1);
};
