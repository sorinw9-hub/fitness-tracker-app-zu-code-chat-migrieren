"""Lagen der Feier -> WebP und Datenteil: feier_pack.py [q=82] [w=1920] [ziel=Repo]
Schreibt b/feier-nacht-<lage>.webp und src/54-feier-d.js (Maßstäbe m, Miniaturen t)"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os, json, math, base64, io; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, bpy
from PIL import Image
arg = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP); q = int(arg.get('q', 82)); J = {'m': {}, 't': {}}; tot = 0
MX = {'mond': 1.4, 'hinten': 5., 'vorn': 5., 'l': .55, 'm': .75, 'r': .55, 'spot': 1.6}
Q = {'l': 95, 'm': 95, 'r': 95, 'spot': 93, 'mond': 92}
def lo(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1].copy(); bpy.data.images.remove(im); return a[..., :3]
def enc(a, M, m): a = a/np.maximum(a.max(-1, keepdims=True)/M, 1); return Image.fromarray((np.clip(np.log2(1+24*np.maximum(a, 0))/m, 0, 1)*255+.5).astype('uint8'))
def at(a, x, y, z=0.):  # Bildstelle eines Punkts (Meter)
    k = 5.6/(5.6+y); X, V = x*k, 1.2+(z-1.2)*k; H, W = a.shape[:2]; return a[int((2.9-V)/3.9*H), int((X+2.35)/4.7*W)]
for g in ('mond', 'hinten', 'vorn', 'l', 'm', 'r', 'spot'):
    p = f'/home/user/render/feierF/{g}.exr'; p = p if os.path.exists(p) else f'/home/user/render/feier/{g}.exr'; a = lo(p); H, W = a.shape[:2]
    M = min(MX[g], float(np.percentile(a.max(-1), 99.985))); m = math.log2(1+24*M); n = f'feier-nacht-{g}'; im = enc(a, M, m); w = int(arg.get('w', 1920))
    if W != w: im = im.resize((w, round(H*w/W)), Image.LANCZOS)
    im.save(f'{Z}/b/{n}.webp', 'WEBP', quality=Q.get(g, q), method=6); s = os.path.getsize(f'{Z}/b/{n}.webp'); tot += s; J['m'][n] = round(m, 4)
    k = max(1, W//96); h2, w2 = H//k, W//k; mi = enc(a[:h2*k, :w2*k].reshape(h2, k, w2, k, 3).mean((1, 3)), M, m); b = io.BytesIO(); mi.save(b, 'WEBP', quality=60, method=6); J['t'][n] = base64.b64encode(b.getvalue()).decode()
    print(n, p.split('/')[-2], im.size, 'M', round(M, 2), s//1024, 'KB', '| Holz vorn', at(a, 0, -.7).round(3), 'Holz hinten', at(a, 0, .8).round(3), 'Gummi', at(a, 1.2, -.4).round(4), 'Lampe', at(a, 0, .95, 1.52).round(1), flush=True)
open(Z+'/src/54-feier-d.js', 'w').write('/* erzeugt von feier_pack.py: Maßstäbe und Miniaturen der Lichtlagen der Feier */\nconst FEIERB='+json.dumps(J, separators=(',', ':'))+';\n'); print('Summe', tot//1024, 'KB, Miniaturen', sum(len(v) for v in J['t'].values())//1024, 'KB')
