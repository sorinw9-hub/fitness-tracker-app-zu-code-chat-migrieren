"""Vorschau: mischt vorhandene Lagen zu Stimmungen.  ./wr.sh spind_prev.py bau=breit teil=front ziel=/pfad.png"""
import sys, os
from lib import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); D = '/home/user/render/spind/'; b, t = arg.get('bau', 'breit'), arg.get('teil', 'front')
MOOD = {'morgen': {'sky': (.60, .64, .72), 'sunM': (.86, .66, .45)}, 'tag': {'sky': (.66, .67, .68), 'sun': (.98, .92, .80)}, 'abend': {'sky': (.47, .44, .45), 'sunA': (1.12, .66, .32)}, 'nacht': {'lampe': (.225, .130, .054), 'mond': (.011, .020, .046)}}
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)
o = []
for m, g in MOOD.items():
    k = {n: c for n, c in g.items() if os.path.exists(f'{D}{t}-{b}-{n}.exr')}
    if len(k) < len(g) and not arg.get('teilweise'): continue
    o.append(ton(sum(load(f'{D}{t}-{b}-{n}.exr')*np.array(c) for n, c in k.items())*float(arg.get('ev', 1)))); print(m, list(k))
h = max(a.shape[0] for a in o); im = np.concatenate(o, 0 if arg.get('unter') else 1); Image.fromarray((im.clip(0, 1)*255+.5).astype('uint8')).save(arg['ziel']); print(im.shape)
