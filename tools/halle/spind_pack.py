"""Mischt und packt die Spindreihe: b/spind-<breit|hoch>-<morgen|tag|abend|nacht>.webp, b/spind-innen-<bau>-<tag|nacht>.webp, b/spind-fach-<tag|nacht>.webp (sechs Fächer nebeneinander), b/spind-rueck-<tag|nacht>.webp
./wr.sh spind_pack.py [ziel=Repo/b/] [o=spind] [q=80] [nur=front|innen]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/'+arg.get('o', 'spind')+'/'; Q = int(arg.get('q', 80)); nur = arg.get('nur', '')
MOOD = {'morgen': {'sky': (.60, .615, .66), 'sunM': (.77, .59, .40)}, 'tag': {'sky': (.62, .612, .59), 'sun': (.78, .732, .637)}, 'abend': {'sky': (.50, .465, .455), 'sunA': (1.12, .68, .35)}, 'nacht': {'lampe': (.205, .143, .084), 'mond': (.011, .020, .046)}}
INNEN = {'tag': {'lampe': (.86, .70, .50), 'sky': (.62, .62, .61)}, 'nacht': {'lampe': (.95, .74, .49)}}
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
rng = np.random.default_rng(3)
def spar(a, n, q, w=0):
    a = a.clip(0, 1)
    if w and w != a.shape[1]: h = round(a.shape[0]*w/a.shape[1]); a = np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.LANCZOS), 'f') for k in range(3)], 2)
    a = a+(rng.random((*a.shape[:2], 1)).astype('f')-.5)/255*1.6; im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+n+'.webp', quality=q, method=6); print(n, im.size, os.path.getsize(Z+n+'.webp')//1024, 'KB')
def misch(stamm, g, end=''):
    p = {k: f'{D}{stamm}-{k}{end}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
    if f: print('fehlt', stamm, end, f); return None
    L = {k: load(p[k]) for k in g}; w = min(q.shape[1] for q in L.values()); h = min(q.shape[0] for q in L.values())   # Proben dürfen verschieden groß sein
    gr = lambda q: q if q.shape[:2] == (h, w) else np.stack([np.asarray(Image.fromarray(q[..., j].copy()).resize((w, h), Image.LANCZOS), 'f') for j in range(3)], 2)
    return ton(sum(gr(L[k])*np.array(c, 'f') for k, c in g.items()))
for bau in ('breit', 'hoch'):
    if nur != 'innen':
        for m, g in [(k, v) for k, v in MOOD.items() if not arg.get("m") or k in arg["m"].split(",")]:
            a = misch(f'front-{bau}', g)
            if a is not None:
                if m == 'nacht' and bau == 'hoch': a = a*1.09
                elif m == 'nacht': y = np.linspace(0, 1, a.shape[0])[:, None, None]; t = np.clip((y-.09)/.17, 0, 1); a = a*(.60+.40*t*t*(3-2*t)).astype('f')   # Lampenlicht läuft nach oben aus, damit die Überschrift lesbar bleibt
                spar(a, f'spind-{bau}-{m}', Q)
    if nur != 'front':
        for m, g in INNEN.items():
            a = misch(f'innen-{bau}', g)
            if a is not None: spar(a, f'spind-innen-{bau}-{m}', 78, {'breit': 340, 'hoch': 360}[bau])
if nur != 'front':
    for m, g in INNEN.items():
        a = misch('rueck-breit', g)
        if a is not None: spar(a, f'spind-rueck-{m}', 76, 200)
        f = [misch('innen-breit', g, '-'+d) for d in ('kettle', 'uhr', 'medaille', 'scheiben', 'gewicht', 'pokal')]
        if all(a is not None for a in f):   # sechs Fächer nebeneinander
            h, w = min(a.shape[0] for a in f), min(a.shape[1] for a in f); f = [np.stack([np.asarray(Image.fromarray(a[..., k].copy()).resize((340, round(340*h/w)), Image.LANCZOS), 'f') for k in range(3)], 2) for a in f]; spar(np.concatenate(f, 1), f'spind-fach-{m}', 80)
