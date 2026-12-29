#!/usr/bin/env node
// Lokaler Testlauf der Trainingslog-App in headless Chromium, mit echten Daten aus einer Backup-Datei.
// Die App läuft dabei im lokalen Modus (localStorage statt claude.ai-Datenbank); die Daten werden vorher
// unter 'trainingslog-v1' eingespielt. Nichts davon berührt das veröffentlichte Artefakt oder seine Datenbank.
//
// Aufruf:
//   node tools/shot.js --data BACKUP.json --out DIR \
//        [--html index.html] [--views heute,kraft,...] [--sizes ipad-l,ipad-p,phone] [--scheme dark|light]
// Ausgabe: je Größe und Ansicht ein PNG (<out>/<größe>-<ansicht>.png), eine Zeile Befund pro Ansicht,
// Exit-Code 1 bei JS-Fehlern oder der Fehlerseite der App ("Da ist etwas schiefgelaufen").
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };

const HTML = path.resolve(opt('html', path.join(__dirname, '..', 'index.html')));
const DATA = opt('data', null);
const OUT = path.resolve(opt('out', path.join(os.tmpdir(), 'trainingslog-shots')));
const SCHEME = opt('scheme', 'dark');
const VIEWS = opt('views', 'heute,kraft,ausdauer,koerper,verlauf,einstellungen,art-lauf,art-cindy').split(',');
const SIZES = { 'ipad-l': [1180, 820], 'ipad-p': [820, 1180], 'phone': [390, 844] };
const WANT = opt('sizes', 'ipad-l,phone').split(',').filter(s => SIZES[s]);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let seed = null;
  if (DATA) {
    const j = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    seed = JSON.stringify({ months: j.months || {}, settings: j.settings || null, draft: null });
  }
  const browser = await chromium.launch();
  let bad = 0;
  for (const size of WANT) {
    const [w, h] = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: SCHEME, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    // externe Hosts (Google Fonts) nicht laden: schneller und deterministisch, Schrift fällt auf Systemschrift zurück
    await ctx.route(/^https?:/, r => r.abort());
    if (seed) await ctx.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch (e) { } }, ['trainingslog-v1', seed]);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console.error: ' + m.text().slice(0, 300)); });
    await page.goto('file://' + HTML + '#' + VIEWS[0], { waitUntil: 'domcontentloaded' });
    // die App wartet bis zu 2 s auf window.claude, dann startet der lokale Modus
    await page.waitForFunction(() => { const v = document.querySelector('#view'); return v && v.children.length && !v.querySelector('.loading'); }, null, { timeout: 20000 });
    for (const view of VIEWS) {
      const before = errors.length;
      await page.evaluate(v => { location.hash = v; }, view);
      await page.waitForTimeout(1500); // Diagramme (ResizeObserver) und Ringe (1,1 s Animation)
      const info = await page.evaluate(() => {
        const v = document.querySelector('#view');
        return {
          sync: (document.querySelector('#sync span') || {}).textContent || '',
          crashed: !!(v.querySelector('.empty .find') && /schiefgelaufen/.test(v.querySelector('.empty .find').textContent)),
          figs: document.querySelectorAll('#view .fig svg').length,
          chars: v.innerText.length,
          title: (v.querySelector('h1') || {}).textContent || '',
          demo: !!document.querySelector('.banner.demo'),
        };
      });
      const file = path.join(OUT, `${size}-${view}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const errs = errors.slice(before);
      const failed = info.crashed || errs.length > 0;
      if (failed) bad++;
      console.log(`${failed ? 'FEHLER' : 'ok    '} ${size.padEnd(6)} ${view.padEnd(14)} Diagramme=${info.figs} Text=${info.chars} Sync="${info.sync}"${info.demo ? ' DEMO' : ''} -> ${file}`);
      for (const e of errs) console.log('         ' + e);
      if (info.crashed) console.log('         Fehlerseite der App wird angezeigt');
    }
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? `\n${bad} Ansicht(en) mit Fehlern` : '\nAlle Ansichten ohne Fehler');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
