"""Vorschau: Wand mischen, Stange und Scheiben auflegen.  ./wr.sh rack_prev.py [n=-p] [bau=breit] [z=.56] [kg=115] aus=/…/x.png"""
import sys
from lib import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); D = '/home/user/render/'+arg.get('o', 'rack')+'/'; n = arg.get('n', '-p'); bau = arg.get('bau', 'breit'); W, Z0, Z1 = {'breit': (2.10, -.085, 1.560), 'hoch': (1.60, -.200, 2.750)}[bau]
MOOD = {'tag': {'sky': (.70, .69, .665), 'sun': (.98, .92, .80)}, 'morgen': {'sky': (.63, .645, .69), 'sunM': (.86, .66, .45)}, 'abend': {'sky': (.50, .465, .455), 'sunA': (1.12, .68, .35)}, 'nacht': {'lampe': (.205, .143, .084), 'mond': (.03, .05, .10)}}
if 'lampe' in arg: MOOD['nacht']['lampe'] = tuple(float(v) for v in arg['lampe'].split(','))
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1].copy()
import os, json
DISC = {25: (64, 450), 20: (54, 450), 15: (42, 450), 10: (33, 450), 5: (26, 228), 2.5: (19, 210), 1.25: (18, 160)}; BO = {}; x = 6
for k, (t, d) in DISC.items(): BO[k] = x; x += t+12
BO['zu'] = x; x += 58; BO['gold'] = x; x += 52; BB, BH = x, 470
F = {'tag': (1.0, .985, .95), 'nacht': (.62, .55, .50)}; out = []
for m in arg.get('m', 'tag,nacht').split(','):
    L = {k: D+f'wand-{bau}-{k}{n}.exr' for k in MOOD[m]}; L = {k: v for k, v in L.items() if os.path.exists(v)}
    if not L: continue
    a = ton(sum(load(v)*np.array(MOOD[m][k], 'f') for k, v in L.items())); H, w = a.shape[:2]; px = w/W; q = 'nacht' if m == 'nacht' else 'tag'
    def leg(b, x, z, bw):   # b RGBA linear vorab multipliziert; x links, z oben in m, bw Breite in m
        global a
        ww = max(1, round(bw*px)); hh = max(1, round(ww*b.shape[0]/b.shape[1])); al = b[..., 3:4].clip(1e-4, 1); c = ton(b[..., :3]/al*np.array(F[q], 'f'))*al; c = np.concatenate([c, b[..., 3:4]], 2)
        c = np.stack([np.asarray(Image.fromarray(c[..., k].copy()).resize((ww, hh), Image.LANCZOS), 'f') for k in range(4)], 2).clip(0, 1); X, Y = round((x+W/2)*px), round((Z1-z)*px); x0, y0 = max(0, X), max(0, Y); x1, y1 = min(w, X+ww), min(H, Y+hh)
        if x1 > x0 and y1 > y0: s = c[y0-Y:y1-Y, x0-X:x1-X]; a[y0:y1, x0:x1] = a[y0:y1, x0:x1]*(1-s[..., 3:])+s[..., :3]
    z = float(arg.get('z', .56))
    if os.path.exists(D+f'stange-{q}{n}.exr'): leg(rgba(D+f'stange-{q}{n}.exr'), -1.05, z+.100, 2.10)
    if os.path.exists(D+f'scheiben-{q}{n}.exr'):
        b = rgba(D+f'scheiben-{q}{n}.exr'); s = b.shape[1]/BB; seite = (float(arg.get('kg', 115))-20)/2; Lk = []
        for k in DISC:
            while seite >= k-1e-6: Lk.append(k); seite -= k
        X = .6405
        for k in Lk+['zu']:
            t = DISC[k][0] if k in DISC else 46; st = b[:, round((BO[k]-1)*s):round((BO[k]+t+1)*s)]
            for sg in (-1, 1): leg(st if sg > 0 else st[:, ::-1], (X-.001) if sg > 0 else -(X+t*.001+.001), z+BH*.0005, (t+2)*.001)
            X += t*.001+.0006
    out.append(Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')))
h = sum(i.height+8 for i in out) if bau == 'breit' else max(i.height for i in out); o = Image.new('RGB', (max(i.width for i in out) if bau == 'breit' else sum(i.width+8 for i in out), h)); p = 0
for i in out: o.paste(i, (0, p) if bau == 'breit' else (p, 0)); p += (i.height if bau == 'breit' else i.width)+8
o.save(arg['aus']); print(o.size)
