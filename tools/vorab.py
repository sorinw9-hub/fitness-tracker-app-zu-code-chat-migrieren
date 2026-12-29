"""Vor dem Veröffentlichen und vor jedem Push: Das Repo und das Artefakt sind öffentlich. Steht irgendwo etwas Persönliches, fehlen Bilder?
  python3 -I tools/vorab.py   prüft alle Dateien, die Git kennt oder aufnehmen würde, und die gebaute index.html
Verglichen wird mit dem neuesten Datenexport im privaten Ordner (Trainings-IDs, Notizen, Körperwerte mit Datum), dazu Muster für Mailadressen, Nutzer-IDs, Artefakt-Links und Schlüssel."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from daten import R, exporte
F = subprocess.run(['git', '-C', R, 'ls-files', '-co', '--exclude-standard', '-z'], capture_output=True, text=True, check=True).stdout.split('\0')
F = sorted({f for f in F if f and os.path.exists(f'{R}/{f}')} | ({'index.html'} if os.path.exists(R + '/index.html') else set())); schlecht = []
MUSTER = {'Mailadresse': r'[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.(?:com|de|net|org|io|at|ch|eu)\b', 'Nutzer-ID': r'\bu_[A-Za-z0-9]{20,}', 'Artefakt-Link': r'claude\.ai/(?:artifact|code/session)[/_]\w{10,}', 'Kennung': r'\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b',
          'Schlüssel': r'\bsk-[\w-]{16,}|\bgh[pousr]_\w{20,}|github_pat_\w{20,}|\bAKIA[0-9A-Z]{16}|\bAIza[\w-]{30,}|xox[abp]-|-----BEGIN [A-Z ]+KEY|\beyJ[\w-]{20,}\.'}
for f in F:
    if re.search(r'(^|/)(\.env|credentials|backup/)|\.(pem|key|p12|jsonl)$|trainingslog-backup', f): schlecht.append((f, 'gehört nicht ins Repo', ''))
ids, notizen, werte = set(), set(), set()
for p in exporte()[-1:]:
    for m in json.load(open(p, encoding='utf-8'))['months'].values():
        for i, s in (m.get('s') or {}).items(): ids.add(i); notizen.add((s.get('n') or '').strip())
        for d, w in (m.get('w') or {}).items(): werte |= {(d, str(w[k])) for k in ('kg', 'bf', 'wc') if w.get(k)}
notizen = {n for n in notizen if len(n) > 5 and n not in ('Technik', 'Gute Einheit')}
for f in F:
    b = open(f'{R}/{f}', 'rb').read()
    if b'\0' in b[:4000]: continue
    t = b.decode('utf-8', 'replace')
    for n, m in MUSTER.items(): schlecht += [(f, n, x.group(0)[:60]) for x in re.finditer(m, t)]
    schlecht += [(f, 'Trainings-ID', x) for x in ids if x in t] + [(f, 'Notiz', x[:30]) for x in notizen if x in t]
    schlecht += [(f, 'Körperwert', d) for d, w in werte if re.search(re.escape(d) + r'\D{1,30}' + re.escape(w).replace(r'\.', '[.,]') + r'(?!\d)', t)]
print(len(F), 'Dateien geprüft,', 'verglichen mit ' + os.path.basename(exporte()[-1]) if exporte() else 'KEIN Datenexport zum Vergleich da')
for x in schlecht: print('  FUND', *x)
if os.path.exists(R + '/index.html'):
    h = open(R + '/index.html', encoding='utf-8').read(); namen = set(re.findall(r'b/([\w-]+\.webp)', h)); da = set(os.listdir(R + '/b')); fehlt = sorted(namen - da)
    print(f'index.html {len(h.encode())//1024} KB, {len(namen)} Bilder genannt, fehlend: {fehlt or "keins"}; b/ {len(da)} Bilder, {sum(os.path.getsize(R + "/b/" + f) for f in da)/1e6:.1f} MB'); schlecht += fehlt
    m = re.search(r'<meta name="claude:search" content="([^"]*)"', h); print('Suchtext', len(m.group(1)) if m else 'FEHLT')
print('SAUBER' if not schlecht else f'{len(schlecht)} Funde'); sys.exit(bool(schlecht))
