"""Packt die Stoppuhren: b/stopp-uhr-*, b/stopp-krone-*, b/stopp-glas-*, b/stopp-stange-* (tag|nacht, freigestellt), b/stopp-schatten, b/stopp-<breit|hoch>-<licht>.
./wr.sh stopp_pack.py [ziel=…/b/] [o=stopp] [q=84] [nur=teile|wand]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image, ImageFilter
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/'+arg.get('o', 'stopp')+'/'; Q = int(arg.get('q', 84)); nur = arg.get('nur', '')
MOOD = {'morgen': {'sky': (.66, .672, .71), 'sunM': (.80, .60, .40)}, 'tag': {'sky': (.76, .75, .725), 'sun': (.98, .92, .80)}, 'abend': {'sky': (.55, .505, .485), 'sunA': (1.05, .66, .36)}, 'nacht': {'lampe': (.50, .385, .245), 'mond': (.030, .060, .140)}}
F = {'tag': (1.13, 1.115, 1.075), 'nacht': (.84, .77, .67)}
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
rng = np.random.default_rng(3)
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, im.channels)[::-1].copy()
def spar(a, name, q, aq=95):
    a = a.clip(0, 1); k = (rng.random((*a.shape[:2], 1)).astype('f')-.5)/255*1.6; a = a.copy(); a[..., :3] += k; im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+name+'.webp', quality=q, method=6, alpha_quality=aq); print(name, im.size, os.path.getsize(Z+name+'.webp')//1024, 'KB')
def frei(p, m): b = rgba(p); al = b[..., 3:4].clip(1e-4, 1); return np.concatenate([ton(b[..., :3]/al*np.array(F[m], 'f')), b[..., 3:4]], 2)
if nur != 'wand':
    for m in ('tag', 'nacht'):
        if os.path.exists(f'{D}uhr-{m}.exr'):
            u, k = frei(f'{D}uhr-{m}.exr', m), frei(f'{D}krone-{m}.exr', m); s = u.shape[1]/68; spar(u, f'stopp-uhr-{m}', 86)
            sk = k.shape[1]/68; a, b, c, d = [round(v*sk) for v in (34-8, 34+8, 92-43, 92-31)]; spar(k[c:d, a:b], f'stopp-krone-{m}', 88)     # 16 × 12 mm
            if m == 'tag':
                al = np.maximum(u[..., 3], np.asarray(Image.fromarray(k[..., 3]).resize((u.shape[1], u.shape[0]), Image.BILINEAR), 'f')); im = Image.fromarray((np.pad(al, round(6*s))*255).astype('uint8')).resize((320, round(320*(126+12)/80)), Image.LANCZOS)
                b_ = np.asarray(im.filter(ImageFilter.GaussianBlur(320/80*.95)), 'f')/255; spar(np.stack([b_*0, b_*0, b_*0, b_], 2), 'stopp-schatten', 60, 70)            # 80 × 138 mm, Rand 6 mm
        if os.path.exists(f'{D}glas-{m}.exr'):
            g = rgba(f'{D}glas-{m}.exr')[..., :3]; h = g.shape[0]; l = g.max(2); im = Image.fromarray(l).filter(ImageFilter.GaussianBlur(0)) if 0 else l
            yy, xx = np.mgrid[0:h, 0:h].astype('f'); q = np.hypot(xx+.5-h/2, yy+.5-h/2)/h*48; rand = np.clip((22.9-q)*h/48+.5, 0, 1); a = np.clip(l*(.62 if m == 'tag' else .8), 0, .30)*rand; c = g/np.maximum(l, 1e-4)[..., None]; c = np.where(l[..., None] > .002, c, 1); spar(np.concatenate([c, a[..., None]], 2), f'stopp-glas-{m}', 70, 85)
        if os.path.exists(f'{D}stange-{m}.exr'):
            b = frei(f'{D}stange-{m}.exr', m); s = b.shape[1]/424; e = round(58*s); mi = b.shape[1]//2; mitte = b[:, mi-round(4*s):mi+round(4*s)].mean(1, keepdims=True); L_, R_ = b[:, :e].copy(), b[:, -e:].copy(); g = np.clip((np.arange(e)/s-43)/14, 0, 1)[None, :, None]; g = g*g*(3-2*g); L_ = L_*(1-g)+mitte*g; R_ = R_*(1-g[:, ::-1])+mitte*g[:, ::-1]   # Enden laufen nahtlos in die Mitte
            st = np.concatenate([L_, mitte.repeat(round(8*s), 1), R_], 1); spar(st, f'stopp-stange-{m}', 88)   # 58 + 8 + 58 mm breit, 40 mm hoch
            if m == 'tag': a = Image.fromarray((st[..., 3]*255).astype('uint8')).resize((372, 120), Image.LANCZOS); b_ = np.asarray(a.filter(ImageFilter.GaussianBlur(4.2)), 'f')/255; b_[:, 174:198] = b_[:, 186:187]; spar(np.stack([b_*0, b_*0, b_*0, b_], 2), 'stopp-stange-schatten', 60, 70)
if nur != 'teile':
    for bau in ('breit', 'hoch'):
        for m, g in MOOD.items():
            p = {k: f'{D}wand-{bau}-{k}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
            if f: print('fehlt', bau, m, f); continue
            spar(ton(sum(load(p[k])*np.array(g[k], 'f') for k in g)), f'stopp-{bau}-{m}', Q)
