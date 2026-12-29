"""Waage: EXR-Lagen -> WebP für die App.  ./run.sh waage_pack.py o=wt n=dev [w=0] [q=88]
Schreibt b/waage-<f>-<lage>.webp (freigestellte Waage, Alpha in der Lage sky) und …h.webp (Halle dahinter, mit Lichtdunst) nach w/koerper/b
sowie src/53-waage-d.js (Maßstäbe, Miniaturen, Kamera)."""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os, json, math, io, base64; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a)
sys.argv = [sys.argv[0]]+[a for a in sys.argv[1:] if a.split('=')[0] in ('px', 'py', 'pz', 'beta', 'gam', 'd', 'dz', 'x0', 'x1', 'y0', 'y1', 'lx', 'ly', 'lz')]
import waage as K, bpy
import air
APP = arg.get('app', APP); B = APP+'/b'; src = '/home/user/render/'+arg.get('o', 'wt'); tag = arg.get('n', 'dev'); q = int(arg.get('q', 88)); W = int(arg.get('w', 0)); WH = int(arg.get('wh', 0))
GR = {'nacht': ('night', ['sky', 'sun', 'L2', 'L1']), 'tag': ('day', ['sky', 'sun', 'sunM', 'sunA'])}
def load4(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; n = im.channels; a = np.empty(w*h*n, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, n)[::-1].copy(); bpy.data.images.remove(im); return a
def bytes_(a, M, alpha=None, size=None, q=88):
    k = np.maximum(a.max(-1, keepdims=True)/M, 1); a = np.clip(a/k, 0, None); m = math.log2(1+24*M); v = (np.clip(np.log2(1+24*a)/m, 0, 1)*255+.5).astype('uint8')
    if alpha is not None: v = np.dstack([v, (np.clip(alpha, 0, 1)*255+.5).astype('uint8')])
    im = Image.fromarray(v)
    if size and size != im.size:
        if im.mode == 'RGBA': c = im.convert('RGB').resize(size, Image.LANCZOS) if False else Image.fromarray(v[..., :3]).resize(size, Image.LANCZOS); al = Image.fromarray(v[..., 3]).resize(size, Image.LANCZOS); im = Image.merge('RGBA', (*c.split(), al))
        else: im = im.resize(size, Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=True, alpha_quality=92); return round(m, 4), b.getvalue()
# Kamera in Metern, relativ zur Blattmitte wie in waage.py
g = math.radians(K.GAM); E = np.array([K.P[0]+K.DIST*math.cos(g), K.P[1]+K.DIST*math.sin(g), K.P[2]+K.DZ], 'f'); F = np.array([-math.cos(g), -math.sin(g), 0], 'f'); R = np.array([F[1], -F[0], 0], 'f'); cy = -K.DZ/K.DIST
b_ = math.radians(K.BETA); LA = (K.P[0]+K.LP[0]*math.cos(b_)-K.LP[1]*math.sin(b_), K.P[1]+K.LP[0]*math.sin(b_)+K.LP[1]*math.cos(b_), K.P[2]+K.LP[2]-.17)
def dunst(box, w, kind):
    c = (E, F, R); X = (box[0], box[1]); Y = (cy+box[2], cy+box[3])
    if kind == 'L1': return air.cone(c, X, Y, w, LA, ang=1.0)[..., None]*np.array([1, .78, .53])*AIR['L1']
    if kind == 'L2': return sum(air.cone(c, X, Y, w, (x, y, 3.85), ang=1.05) for x, y in ((0, 4.9), (0, -.3), (-3.6, 4.9), (-3.6, -.3), (-7.2, -.3), (-3.6, -5.4), (-7.2, 4.9), (-10.8, -.3)))[..., None]*np.array([1, .78, .53])*AIR['L2']
    d, col = {'sun': ((-.25, -1, -.42), (1, .86, .66)), 'sunM': ((-.72, -1, -.30), (1, .74, .48)), 'sunA': ((.54, -1, -.27), (1, .62, .34)), 'moon': ((-.25, -1, -.42), (.30, .52, 1))}[kind]
    return air.sunshaft(c, X, Y, w, d, N=200)[..., None]*np.array(col)*AIR[kind]
AIR = {'L1': .026, 'L2': .014, 'sun': .07, 'sunM': .09, 'sunA': .09, 'moon': .006}
def mild(a, k=.9, b=1.15):
    """helle Flächen (Fenster, Lampen) sanft stauchen, Farbton bleibt"""
    m = a.max(-1, keepdims=True); n = np.where(m > k, k+b*(1-np.exp(-(m-k)/b*.55)), m); return a*n/np.maximum(m, 1e-6)
for a in (arg.get('luft') or '').split(','):
    if ':' in a: k, v = a.split(':'); AIR[k] = float(v)
def weich(a, r):
    """zweifacher Kastenfilter, Rand gespiegelt"""
    n = 2*r+1; k = np.ones(n, 'f')/n
    for ax in (0, 1, 0, 1): p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(a.ndim)], 'edge'); a = np.apply_along_axis(lambda m: np.convolve(m, k, 'valid'), ax, p)
    return a
def gross(a, size, r):
    a = weich(a.astype('f'), r); return np.stack([np.array(Image.fromarray(a[..., i].astype('f'), 'F').resize(size, Image.BICUBIC)) for i in range(3)], -1)
D = {'m': {}, 't': {}}; tot = 0; res = {}
for f, (t, gs) in GR.items():
    al = None
    for gr in gs:
        p = f'{src}/{tag}_{t}_nah_{gr}.exr'; h = f'{src}/{arg.get("nf", tag)}_{t}_fern_{gr}.exr'; kd = 'moon' if f == 'nacht' and gr == 'sun' else gr
        if os.path.exists(p):
            a = load4(p); alpha = a[..., 3]; rgb = np.maximum(a[..., :3], 0); H_, W_ = alpha.shape; ld = dunst(K.NAH, 128, kd) if gr != 'sky' else None
            if ld is not None: rgb = rgb+gross(ld, (W_, H_), 2)*alpha[..., None]*(.35 if gr != 'L1' else .75)
            lim = 9. if f == 'tag' else (1.5 if gr == 'sky' else 8.); M = min(lim, float(np.percentile(rgb.max(-1), 99.97))); size = (W, round(H_*W/W_)) if W and W != W_ else None
            name = f'waage-{f}-{gr}'; m, by = bytes_(rgb, M, alpha if gr == 'sky' else None, size, q); open(f'{B}/{name}.webp', 'wb').write(by); D['m'][name] = m; tot += len(by)
            _, mi = bytes_(rgb, M, alpha if gr == 'sky' else None, (96, round(96*H_/W_)), 62); D['t'][name] = base64.b64encode(mi).decode(); res[name] = (W_, H_, round(M, 2), len(by)//1024)
            # Leuchtdichte des Emails (Mitte, oben, unten) für die Belichtung
            c0 = lambda y: rgb[int(H_*(K.NAH[3]-y)/(K.NAH[3]-K.NAH[2])), int(W_*(-K.NAH[0])/(K.NAH[1]-K.NAH[0]))-W_//18].round(3).tolist(); print(name, 'Email', *[' '.join('%.2f' % v for v in c0(y)) for y in (0, .07, -.07)], sep=' | ', flush=True)
        if os.path.exists(h):
            a = np.maximum(load4(h)[..., :3], 0); H_, W_ = a.shape[:2]
            a = mild(a, *((.85, .72) if gr != 'L2' else (1.0, 6.0)))
            if gr != 'sky': a = a+gross(dunst(K.BOX, 220, kd), (W_, H_), 2)
            lim = 9. if f == 'tag' else (1.5 if gr == 'sky' else 8.); M = min(lim, float(np.percentile(a.max(-1), 99.95))); size = (WH, round(H_*WH/W_)) if WH and WH != W_ else None
            name = f'waage-{f}-{gr}h'; m, by = bytes_(a, M, None, size, q-4); open(f'{B}/{name}.webp', 'wb').write(by); D['m'][name] = m; tot += len(by); _, mi = bytes_(a, M, None, (72, round(72*H_/W_)), 60); D['t'][name] = base64.b64encode(mi).decode(); res[name] = (W_, H_, round(M, 2), len(by)//1024)
for k, v in res.items(): print(k, v)
D['cam'] = dict(P=[round(x, 4) for x in K.P], beta=K.BETA, gam=K.GAM, dist=K.DIST, dz=K.DZ, nah=K.NAH, fern=K.BOX, lp=[round(float(x), 4) for x in LA])
open(APP+'/src/53-waage-d.js', 'w').write('/* von waage_pack.py erzeugt: Maßstäbe, Miniaturen und Kamera der Waage */\nconst WAAGE='+json.dumps(D, separators=(',', ':'))+';\n')
print('gesamt', tot//1024, 'KB, Miniaturen', sum(len(v) for v in D['t'].values())//1024, 'KB')
