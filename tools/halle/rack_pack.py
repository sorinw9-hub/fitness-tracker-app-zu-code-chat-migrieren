"""Mischt und packt das Rack: b/rack-<breit|hoch>-<morgen|tag|abend|nacht>.webp, b/rack-stange-<tag|nacht>.webp und b/rack-last-<tag|nacht>.webp (mit Deckkraft)
./wr.sh rack_pack.py [ziel=…/b/] [o=rackF] [n=] [q=86] [nur=wand|teile]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/'+arg.get('o', 'rackF')+'/'; Q = int(arg.get('q', 86)); nur = arg.get('nur', ''); n = arg.get('n', '')
MOOD = {'morgen': {'sky': (.66, .672, .71), 'sunM': (.86, .66, .45)}, 'tag': {'sky': (.76, .75, .725), 'sun': (.98, .92, .80)}, 'abend': {'sky': (.55, .505, .485), 'sunA': (1.12, .70, .38)}, 'nacht': {'lampe': (.160, .110, .064), 'mond': (.013, .024, .055)}}
F = {'tag': (1.0, .985, .95), 'nacht': (.62, .55, .50)}
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
rng = np.random.default_rng(3)
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1].copy()
def spar(a, name, q):
    a = a.clip(0, 1); k = (rng.random((*a.shape[:2], 1)).astype('f')-.5)/255*1.6; a = a.copy(); a[..., :3] += k; im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+name+'.webp', quality=q, method=6, alpha_quality=95); print(name, im.size, os.path.getsize(Z+name+'.webp')//1024, 'KB')
if nur == 'baum':   # Scheibenbaum: b/baum-<breit|hoch>-<licht>.webp, leere Wand dazu: b/baum-wand-<breit|hoch>-<licht>.webp
    for t, vor in (('baum', 'baum-'), ('baum0', 'baum-wand-')):
        for bau, na in (('bb', 'breit'), ('bh', 'hoch')):
            for m, g in MOOD.items():
                p = {k: f'{D}{t}-{bau}-{k}{n}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
                if f: print('fehlt', t, bau, m, f); continue
                spar(ton(sum(load(p[k])*np.array(g[k], 'f') for k in g)), f'{vor}{na}-{m}', Q if t == 'baum' else 80)
elif nur != 'teile':
    for bau in ('breit', 'hoch'):
        for m, g in MOOD.items():
            p = {k: f'{D}wand-{bau}-{k}{n}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
            if f and (len(f) == len(p) or not n): print('fehlt', bau, m, f); continue
            spar(ton(sum(load(p[k])*np.array(g[k], 'f') for k in g if k not in f)), f'rack-{bau}-{m}', Q)
if nur not in ('wand', 'baum'):
    for m in ('tag', 'nacht'):
        for t, na in (('stange', 'stange'), ('scheiben', 'last')):
            p = f'{D}{t}-{m}{n}.exr'
            if not os.path.exists(p): print('fehlt', p); continue
            b = rgba(p); al = b[..., 3:4].clip(1e-4, 1); spar(np.concatenate([ton(b[..., :3]/al*np.array(F[m], 'f')), b[..., 3:4]], 2), f'rack-{na}-{m}', 84)
