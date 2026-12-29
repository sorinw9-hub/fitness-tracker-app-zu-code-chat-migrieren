"""Dateiliste für publish_files: index.html und alle Bilder in b/ (JSON).
  --neu    nur, was sich gegenüber der veröffentlichten Fassung (tools/live.txt) geändert hat
  --live VERSION   nach dem Veröffentlichen: live.txt auf den jetzigen Stand setzen"""
import hashlib, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); L = R + '/tools/live.txt'
F = ['index.html'] + sorted('b/' + f for f in os.listdir(R + '/b') if f.endswith('.webp'))
H = {f: hashlib.sha256(open(f'{R}/{f}', 'rb').read()).hexdigest() for f in F}
if '--live' in sys.argv:
    v = sys.argv[sys.argv.index('--live') + 1]
    open(L, 'w', encoding='utf-8').write(f'# Prüfsummen (SHA-256) der veröffentlichten Version {v}\n' + '\n'.join(f'{f} {H[f]}' for f in F) + '\n'); sys.exit(print(f'{len(F)} Prüfsummen für {v} gespeichert'))
if '--neu' in sys.argv:
    alt = dict(l.split() for l in open(L, encoding='utf-8') if l.strip() and l[0] != '#')
    F = [f for f in F if alt.get(f) != H[f]]
    # Schutz vor Namensgleichheit: ein schon veröffentlichtes Bild mit anderem Inhalt nur bewusst ersetzen
    quelle = {q: open(f'{R}/src/{q}', encoding='utf-8').read() for q in sorted(os.listdir(R + '/src'))}
    for f in F:
        if f in alt and f != 'index.html':
            k = os.path.basename(f)[:-5]; print(f'ERSETZT live vorhandenes {f}, genutzt in: ' + (', '.join(q for q, t in quelle.items() if k in t) or 'keinem Teil (Name wird zusammengesetzt?)'), file=sys.stderr)
print(json.dumps([{'as': f, 'path': f'{R}/{f}'} for f in F], ensure_ascii=False))
