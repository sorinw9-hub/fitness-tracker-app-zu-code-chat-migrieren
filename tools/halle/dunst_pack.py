"""dunst.exr -> b/<szene>-dunst.webp und Miniatur: dunst_pack.py szene quelle ziel=… [w=1536] [q=88]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os, json, base64, io; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, bpy
from PIL import Image
arg = dict(a.split('=', 1) for a in sys.argv[3:] if '=' in a); sz, src = sys.argv[1], '/home/user/render/'+sys.argv[2]; Z = arg.get('ziel', APP); MF = HIER+'/aus_meta.json'
im = bpy.data.images.load(src+'/dunst.exr'); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1].copy()
def halb(a): h, w = a.shape[0]//2*2, a.shape[1]//2*2; a = np.pad(a, ((0, a.shape[0]-h and 1), (0, a.shape[1]-w and 1), (0, 0)), 'edge'); return (a[::2, ::2]+a[1::2, ::2]+a[::2, 1::2]+a[1::2, 1::2])/4
L = [np.stack([a[..., 0], a[..., 3]], -1)]
while min(L[-1].shape[:2]) > 2: L.append(halb(L[-1]))
c = L[-1][..., 0]/np.maximum(L[-1][..., 1], 1e-4)
for v in reversed(L[:-1]):
    u = np.repeat(np.repeat(c, 2, 0), 2, 1)[:v.shape[0], :v.shape[1]]; u = (u+np.roll(u, 1, 0)+np.roll(u, 1, 1)+np.roll(u, (1, 1), (0, 1)))/4; k = np.clip(v[..., 1]*1.6-.15, 0, 1); c = u*(1-k)+k*v[..., 0]/np.maximum(v[..., 1], 1e-3)
c = np.clip(c, 0, 1); g = Image.fromarray((c*255+.5).astype('uint8')); W = int(arg.get('w', 1536)); g = g.resize((W, round(h*W/w)), Image.LANCZOS); n = sz+'-dunst'; f = f'{Z}/b/{n}.webp'; g.convert('RGB').save(f, 'WEBP', quality=int(arg.get('q', 88)), method=6)
b = io.BytesIO(); g.resize((96, round(96*h/w)), Image.BOX).convert('RGB').save(b, 'WEBP', quality=70, method=6)
meta = json.load(open(MF)); meta[sz]['t'][n] = base64.b64encode(b.getvalue()).decode(); json.dump(meta, open(MF, 'w')); J = {'m': {}, 'g': {}, 't': {}}
for v in meta.values(): J['m'].update(v['m']); J['g'].update(v.get('g', {})); J['t'].update(v['t'])
open(Z+'/src/49-aus-scn.js', 'w').write('/* erzeugt von aus_pack.py: Maßstäbe und Miniaturen der Lichtlagen von Stadion und Becken */\nconst AUSB='+json.dumps(J, separators=(',', ':'))+';\n')
q = np.asarray(Image.open(f).convert('L')).astype(int)-np.asarray(g).astype(int); print(n, g.size, os.path.getsize(f)//1024, 'KB, Fehler im Mittel', round(float(np.abs(q).mean()), 2), 'max', int(np.abs(q).max()), 'Bereich', round(float(c.min()), 3), round(float(c.max()), 3))
