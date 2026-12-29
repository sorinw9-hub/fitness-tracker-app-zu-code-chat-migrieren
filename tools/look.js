#!/usr/bin/env node
// Schneller Sichttest: rendert Ansichten parallel mit echter Schrift (wenn --font) und WebGL (SwiftShader).
//   node tools/look.js --data BACKUP.json --out DIR [--font archivo.woff2] "name~ansicht~BREITExHOEHE~dark|light[~Optionen]" ...
// Optionen (mit + verbunden): full = ganze Seite, y=NUMBER = scrollen, ms=NUMBER = Wartezeit, rm = weniger Bewegung, nogl = ohne WebGL,
//   nob = Bilddateien (b/) fehlen, leer = ohne Daten, clock = Zeit steht still und wird vom js-Skript bewegt (Filmstreifen), js=DATEI = Skript im Seitenkontext ausführen (async Funktion(page)), dpr=NUMBER, um=2026-12-27T08:40:00 = feste Uhrzeit (Licht des Tages), Zeitgeber laufen weiter
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const av = process.argv.slice(2), opt = {}, jobs = [];
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) opt[av[i].slice(2)] = av[++i]; else jobs.push(av[i]);
const HTML = path.resolve(opt.html || path.join(__dirname, '..', 'index.html')), OUT = path.resolve(opt.out || '.');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(HTML, 'utf8').replace('g.linkProgram(p);let u=null;','g.linkProgram(p);(window.__progs=window.__progs||[]).push([p,(fs.match(/void main\\(\\)\\{[^;]{0,60}/)||[""])[0].slice(12,60)]);let u=null;').replace('/* ---- Öffentliche Schnittstelle ---- */', '/* ---- Öffentliche Schnittstelle ---- */setTimeout(()=>{window.__stage=Stage;window.__rueck=Rueck;try{window.__steck=Steck;window.__tag=Kaltag}catch(e){};try{window.__medaille=Muenze;window.__render=()=>render()}catch(e){};window.__plakat=Plakat;window.__feier=Feier;window.__feiern=(k,o)=>feiern({type:typeById(k),datum:"27.12.",style:"",title:"Neue Bestleistung",...o})},0);').replace('q=Math.max(q,.8)','q=window.__q||Math.max(q,.8)');
if (opt.font) html = html.replace(/<link href="https:\/\/fonts\.googleapis[^>]*>/, `<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${fs.readFileSync(opt.font).toString('base64')}) format('woff2');font-weight:100 900;font-stretch:62% 125%}</style>`);
if (opt.data) process.env.DATEN = path.resolve(opt.data); // die Prüfskripte vergleichen mit denselben Daten
const j = opt.data ? JSON.parse(fs.readFileSync(opt.data, 'utf8')) : null, seed = j && JSON.stringify({ months: j.months || {}, settings: j.settings || null, draft: null });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(); let bad = 0;
  const run = async job => {
    const [name, view, size, scheme, o = ''] = job.split('~'), f = Object.fromEntries(o.split('+').filter(Boolean).map(x => { const k = x.indexOf('='); return k < 0 ? [x, 1] : [x.slice(0, k), x.slice(k + 1)]; })), [w, h] = size.split('x').map(Number);
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(f.dpr || 1), colorScheme: scheme, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: f.rm ? 'reduce' : 'no-preference', hasTouch: w < 1100 });
    await c.route(/^https?:/, r => {
      const u = r.request().url(); if (!u.startsWith('http://app.local/')) return r.abort();
      const f2 = decodeURIComponent(u.slice(17).split(/[?#]/)[0]); if (!f2) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      const q = path.join(path.dirname(HTML), f2); if (f.nob || !q.startsWith(path.dirname(HTML) + path.sep) || !fs.existsSync(q)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ contentType: { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' }[path.extname(q)] || 'application/octet-stream', body: fs.readFileSync(q) });
    });
    if (seed && !f.leer) await c.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch (e) { } }, ['trainingslog-v1', seed]);
    if (f.per) await c.addInitScript(v => { try { localStorage.setItem('trainingslog-ui', JSON.stringify({ period: v, theme: 'auto' })); } catch (e) { } }, f.per);
    if (f.nogl) await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    if (!f.open && !f.hq) await c.addInitScript(() => { window.__q = .22; }); // Bühne rechnet beim Laden klein, erst das Bild in voller Auflösung
    const p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' ' + String(e.stack).split('\n')[1])); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|GPU stall|GL Driver/.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 400)); });
    if (f.um) await p.clock.setFixedTime(new Date(f.um));
    if (f.clock) { await p.clock.install(f.open ? { time: new Date('2026-12-26T18:16:40Z') } : {}); if (f.open) await p.clock.pauseAt(new Date('2026-12-26T18:16:41Z')); }
    await p.goto('http://app.local/#' + view, { waitUntil: 'domcontentloaded' });
    if (f.clock && !f.open) await p.clock.runFor(2600);
    if (!f.open) await p.waitForFunction(() => { const v = document.querySelector('#view'); return v && v.children.length && !v.querySelector('.loading,.boot'); }, null, { timeout: 25000 }).catch(e => errs.push('lädt nicht: ' + e.message.slice(0, 80)));
    if (f.js) { try { await require(path.resolve(f.js))(p, { out: OUT, name, w, h, f }); } catch (e) { errs.push('js: ' + e.message.slice(0, 300)); } }
    if (f.clock) { await c.close(); if (errs.length) bad++; console.log((errs.length ? 'FEHLER ' : 'ok     ') + name); errs.slice(0, 6).forEach(e => console.log('        ' + e)); return; }
    if (f.y) { await p.evaluate(y => window.scrollTo(0, y), +f.y); }
    if (f.full) { const H = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < H; y += h * .7) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(60); } await p.evaluate(() => window.scrollTo(0, 0)); }
    await p.waitForTimeout(+(f.ms || 2600));
    const info = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: document.documentElement.clientWidth, H: document.documentElement.scrollHeight, crash: /schiefgelaufen/.test(document.querySelector('#view').innerText), sync: document.querySelector('#sync span')?.textContent }));
    if (!f.open && !f.hq) await p.evaluate(async () => { window.__q = 0; const S = window.__stage; if (S && S.slot && S._t.ready) { S._t.q = 1; S._t.draw(); await new Promise(r => setTimeout(r, 60)); } });
    if (!f.noshot) await p.screenshot({ path: path.join(OUT, name + '.png'), fullPage: !!f.full });
    if (info.sw > info.iw + 1) errs.push(`Seite ${info.sw}px breit statt ${info.iw}px`); if (info.crash) errs.push('Fehlerseite');
    if (errs.length) bad++; console.log((errs.length ? 'FEHLER ' : 'ok     ') + name.padEnd(16), `H=${info.H}`, info.sync || ''); for (const e of errs.slice(0, 6)) console.log('        ' + e);
    await c.close();
  };
  const q = jobs.slice(); await Promise.all(Array.from({ length: Math.min(+(opt.par || 4), q.length) }, async () => { while (q.length) await run(q.shift()); }));
  await b.close(); console.log(`${jobs.length} Bilder in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${bad} mit Fehlern`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
