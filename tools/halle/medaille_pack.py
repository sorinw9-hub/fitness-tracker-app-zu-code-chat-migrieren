"""Packt den Medaillenkasten: b/med-<gold|silber|bronze|stahl>[-r]-<tag|nacht>.webp (freigestellt, -r = Rückseite), b/kasten-<breit|mittel|hoch>-<licht>.webp
b/med-relief[-r].webp (drei graue Kacheln untereinander: Normale x, Normale y, Blankheit), b/kasten-<bau>-<licht>-l.webp (Sonne/Lampe über den Medaillen)
./wr.sh medaille_pack.py [ziel=…/b/] [o=med] [nur=med|kasten|relief|licht] [px=480] [q=86]
Die Medaille ist in weißem Metall gerechnet; Farbe des Metalls und Patina in den Vertiefungen kommen erst hier dazu."""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/'+arg.get('o', 'med')+'/'; nur = arg.get('nur', ''); PX = int(arg.get('px', 480)); Q = int(arg.get('q', 86)); QK = int(arg.get('qk', 80)); os.makedirs(Z, exist_ok=True)
MOOD = {'morgen': {'sky': (.70, .71, .75), 'sunM': (.86, .65, .44)}, 'tag': {'sky': (.84, .83, .80), 'sun': (1.02, .96, .84)}, 'abend': {'sky': (.60, .55, .53), 'sunA': (1.12, .70, .39)}, 'nacht': {'lampe': (.62, .475, .30), 'mond': (.035, .070, .160)}}
F = {'tag': (1.10, 1.09, 1.06), 'nacht': (1.02, .93, .82)}
FN = {('silber', 'nacht'): (.90, .93, .99), ('stahl', 'nacht'): (1.02, 1.08, 1.19)}      # kühles Metall bleibt auch unter der warmen Lampe von Gold zu unterscheiden
# Farbe des Metalls, Farbe der Patina, Stärke der Patina
FE = {'tag': .27, 'nacht': .30}; FS = {'morgen': .27, 'tag': .27, 'abend': .27, 'nacht': .275}     # Mindesthelligkeit der Mittelfelder und der Schilder
ME = {'gold': ((1.03, .600, .143), (.20, .075, .012), .86), 'silber': ((.93, .925, .895), (.055, .055, .062), .84), 'bronze': ((.74, .335, .135), (.070, .022, .008), .86), 'stahl': ((.355, .385, .425), (.030, .034, .042), .80)}
def lin(x): return 1-np.exp(-np.maximum(x, 0)*1.25)
def srgb(x): return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
def ton(x): return srgb(lin(x))
# Beschriftete Flächen (Mittelfeld der Medaille, Messingschilder) sind mattiert: ihre dunkelsten Stellen werden angehoben, damit die Schrift lesbar bleibt.
# Gerechnet wird mit der weichgezeichneten Helligkeit, so bleiben Bürststrich, Kanten und Schrauben stehen. x linear 0..1, M Maske, f Mindesthelligkeit, s Radius in Pixeln
LU = np.array([.2126, .7152, .0722], 'f')
def weich(a, s):
    s = max(1, int(s))
    for ax in (0, 1):
        for _ in range(3):
            c = np.cumsum(np.pad(a, [(s+1, s) if i == ax else (0, 0) for i in range(2)], mode='edge').astype('d'), ax); n = 2*s+1
            a = ((np.take(c, range(n, c.shape[ax]), ax)-np.take(c, range(0, c.shape[ax]-n), ax))/n).astype('f')
    return a
def matt(x, M, f, s):
    l = weich(x@LU, s).clip(1e-4, 1); r = (l**4+f**4)**.25/l; return x*(1+(r-1)*M)[..., None]
KA = {'breit': (520, 258, 6, 2, 26, 48, 95, 12.5, 83.2), 'mittel': (364, 355, 4, 3, 26, 50, 95, 12.5, 83.2), 'hoch': (260, 470, 3, 4, 13, 70, 97, 14.5, 83.6)}     # B H Spalten Zeilen x0 y0 Fachhöhe Schildhöhe Schildmitte, wie in 19-medaillen.css
def schilder(bau, h, w):
    B, H, sp, ze, x0, y0, fh, sh, py = KA[bau]; X = ((np.arange(w)+.5)/w*B)[None]; Y = ((np.arange(h)+.5)/h*H)[:, None]; M = np.zeros((h, w), 'f'); k = lambda d: np.clip(d/.7+.5, 0, 1)
    for i in range(sp*ze): M = np.maximum(M, k(26.6-np.abs(X-(x0+i%sp*78+39)))*k(sh/2-.45-np.abs(Y-(y0+i//sp*fh+py))))
    return M
rng = np.random.default_rng(3)
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, im.channels)[::-1].copy()
def spar(a, name, q, aq=95, px=None):
    a = a.clip(0, 1); im = Image.fromarray((a*255+.5).astype('uint8'))
    if px and im.size[0] != px: im = Image.fromarray((np.concatenate([a[..., :3]*a[..., 3:], a[..., 3:]], 2)*255+.5).astype('uint8')).resize((px, round(px*im.size[1]/im.size[0])), Image.LANCZOS); b = np.asarray(im, 'f')/255; a = np.concatenate([(b[..., :3]/b[..., 3:].clip(1e-3, 1)).clip(0, 1), b[..., 3:]], 2)
    k = (rng.random((*a.shape[:2], 1)).astype('f')-.5)/255*1.6; a = a.copy(); a[..., :3] += k; im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+name+'.webp', quality=q, method=6, alpha_quality=aq); print(name, im.size, os.path.getsize(Z+name+'.webp')//1024, 'KB', flush=True)
if nur in ('', 'med'):
    for t, su in (('vorn', ''), ('hinten', '-r')):
        kav = np.load(f'{D}kav-{t}.npy')
        for g in ('tag', 'nacht'):
            p = f'{D}{t}-{g}.exr'
            if not os.path.exists(p): print('fehlt', p); continue
            b = rgba(p); al = b[..., 3:4].clip(1e-4, 1); roh = b[..., :3]/al; k = np.asarray(Image.fromarray(kav).resize((b.shape[1], b.shape[0]), Image.BOX), 'f')[..., None]
            for n, (c, pa, st) in ME.items(): 
                L = roh*np.array(FN.get((n, g), F[g]), 'f'); m = np.array(c, 'f')*(1-k*st)+np.array(pa, 'f')*k*st; h, w = L.shape[:2]; r = np.hypot((np.arange(w)+.5)/w*2-1, ((np.arange(h)+.5)/h*2-1)[:, None])
                x = matt(lin(L*m), np.clip((({'vorn': .585, 'hinten': .80}[t])-r)/.03, 0, 1).astype('f'), FE[g], w*.012); spar(np.concatenate([srgb(x), b[..., 3:4]], 2), f'med-{n}{su}-{g}', Q, 95, PX)
if nur in ('', 'kasten'):
    for bau in ('breit', 'mittel', 'hoch'):
        for m, g in MOOD.items():
            p = {k: f'{D}kasten-{bau}-{k}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
            if f: print('fehlt', bau, m, f); continue
            x = lin(sum(load(p[k])*np.array(g[k], 'f') for k in g)); h, w = x.shape[:2]; spar(srgb(matt(x, schilder(bau, h, w), FS[m], w/KA[bau][0]*1.6)), f'kasten-{bau}-{m}', QK)
if nur in ('', 'relief'):
    for t, su in (('vorn', ''), ('hinten', '-r')):
        a = np.asarray(Image.open(f'{D}relief-{t}.png')); g = np.concatenate([a[..., i] for i in range(3)], 0); im = Image.fromarray(np.stack([g]*3, -1)); im.save(Z+f'med-relief{su}.webp', quality=88, method=6); print('med-relief'+su, im.size, os.path.getsize(Z+f'med-relief{su}.webp')//1024, 'KB', flush=True)
if nur in ('', 'licht'):
    lum = lambda x: x@np.array([.25, .60, .15], 'f')
    for bau in ('breit', 'mittel', 'hoch'):
        for m, g in MOOD.items():
            p = {k: f'{D}licht-{bau}-{k}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
            if f: print('fehlt Licht', bau, m, f); continue
            L = {k: load(p[k]) for k in g}
            if m == 'nacht': e = lum(L['lampe']); hi = np.percentile(e, 99); a = np.clip(1-e/hi, 0, 1)*.42; rgb = np.zeros((*a.shape, 3), 'f')+np.array((.02, .012, .03), 'f')
            else:
                k = [q for q in g if q != 'sky'][0]; e = lum(L[k]); a = np.clip(e/np.percentile(e, 98), 0, 1)*{'morgen': .25, 'tag': .24, 'abend': .22}[m]; rgb = np.zeros((*a.shape, 3), 'f')+np.array({'morgen': (1, .90, .74), 'tag': (1, .97, .90), 'abend': (1, .80, .54)}[m], 'f')
            spar(np.concatenate([rgb, a[..., None]], 2), f'kasten-{bau}-{m}-l', 60, 80)
