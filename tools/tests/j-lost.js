module.exports = async (p, { out, name, f }) => {
  const log = (k, v) => console.log('   ', name, k, JSON.stringify(v)), w = ms => p.waitForTimeout(ms), ev = (fn, a) => p.evaluate(fn, a);
  const st = () => ev(() => ({ cv: !!document.querySelector('.stage-cv'), nogl: !!document.querySelector('.no-gl'), svg: !!document.querySelector('.no-gl svg') }));
  await w(1800); await ev(() => { window.__x = document.querySelector('.stage-cv').getContext('webgl2').getExtension('WEBGL_lose_context'); window.__x.loseContext(); });
  if (f.part === 'back') { await w(700); await ev(() => window.__x.restoreContext()); await w(2500); log('kurz weg', await st()); await p.screenshot({ path: `${out}/${name}-1.png` }); await ev(() => { location.hash = 'ausdauer'; }); await w(2600); await p.screenshot({ path: `${out}/${name}-2.png` }); }
  else {
    await w(4000); log('ersatz heute', await st());
    await ev(() => { location.hash = 'kraft'; }); await w(1300); log('ersatz kraft', await st()); await p.screenshot({ path: `${out}/${name}-1.png` });
    await ev(() => { location.hash = 'ausdauer'; }); await w(1300); log('ersatz ausdauer', await st());
    await ev(() => window.__x.restoreContext()); await w(2600); log('spaet wieder da', await st()); await p.screenshot({ path: `${out}/${name}-2.png` });
  }
};
