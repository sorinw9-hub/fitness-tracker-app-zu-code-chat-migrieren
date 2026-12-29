"""Lagen -> WebP: aus_pack.py szene quelle [w=2304] [q=84] [ziel=Repo]. Schreibt b/<szene>-*.webp und src/49-aus-scn.js (Maßstäbe, Miniaturen, Kamera)"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os, json, math, base64, io; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, bpy
from PIL import Image, ImageFilter
arg = dict(a.split('=', 1) for a in sys.argv[3:] if '=' in a); sz, src = sys.argv[1], '/home/user/render/'+sys.argv[2]; Z = arg.get('ziel', APP); B = Z+'/b'; os.makedirs(B, exist_ok=True); MF = HIER+'/aus_meta.json'
meta = json.load(open(MF)) if os.path.exists(MF) else {}; me = meta.setdefault(sz, {'m': {}, 't': {}, 'cam': {}})
def lo(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1].copy(); bpy.data.images.remove(im); return a
def enc(a, M, m): a = a/np.maximum(a.max(-1, keepdims=True)/M, 1); return Image.fromarray((np.clip(np.log2(1+24*np.maximum(a, 0))/m, 0, 1)*255+.5).astype('uint8'))
def halb(a): h, w = a.shape[0]//2*2, a.shape[1]//2*2; a = np.pad(a, ((0, a.shape[0]-h and 1), (0, a.shape[1]-w and 1), (0, 0)), 'edge'); return (a[::2, ::2]+a[1::2, ::2]+a[::2, 1::2]+a[1::2, 1::2])/4
def fuell(a, A):
    """gerade Farbe: durch Deckung teilen, Randfarben in den Himmel hinein fortsetzen"""
    L = [np.concatenate([a, A[..., None]], -1)]
    while min(L[-1].shape[:2]) > 2: L.append(halb(L[-1]))
    v = L[-1]; c = v[..., :3]/np.maximum(v[..., 3:], 1e-4)
    for v in reversed(L[:-1]):
        u = np.repeat(np.repeat(c, 2, 0), 2, 1)[:v.shape[0], :v.shape[1]]; u = (u+np.roll(u, 1, 0)+np.roll(u, 1, 1)+np.roll(u, (1, 1), (0, 1)))/4; k = np.clip(v[..., 3:]*1.6-.15, 0, 1); c = u*(1-k)+k*v[..., :3]/np.maximum(v[..., 3:], 1e-3)
    return c.astype('f')
K = {'nacht': 11., 'tag': 7.}; tot = 0; al = None
if arg.get('deck', '1') == '1':
    q = [lo(f'{src}/{p}')[..., 3] for p in sorted(os.listdir(src)) if p.endswith('.exr') and p.split('-')[0] in ('nacht', 'tag') and not p.endswith('-r.exr')]; q = [v for v in q if v.shape == q[0].shape]; al = np.clip(sum(q)/len(q), 0, 1); print('Deckung aus', len(q), 'Lagen'); del q
for f in ('nacht', 'tag'):
    for p in sorted(os.listdir(src)):
        if not (p.startswith(f+'-') and p.endswith('.exr')) or p.endswith('-r.exr'): continue
        g = p[len(f)+1:-4]; a = lo(f'{src}/{p}'); a = a[..., :3]; H, W = a.shape[:2]; a = fuell(a, al) if al is not None and al.shape == (H, W) and al.min() < .98 else a; bo = a[int(H*.42):int(H*.85)].max(-1); Gw = float(arg.get('gw_'+g, .62/max(1e-4, float(np.percentile(bo, 96))))); a = a*Gw
        if os.path.exists(f'{src}/{f}-{g}-r.exr'):
            r = lo(f'{src}/{f}-{g}-r.exr')[..., :3]; a = np.concatenate([a, r*Gw]) if r.shape[1] == W else a   # Spiegelbild darunter
        M = float(arg['m_'+g]) if 'm_'+g in arg else min(K[f], float(np.percentile(a.max(-1), 99.985))); m = math.log2(1+24*M); n = f'{sz}-{f}-{g}'; im = enc(a, M, m); w = int(arg.get('w', im.width))
        if w < im.width: im = im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
        im.save(f'{B}/{n}.webp', 'WEBP', quality=int(arg.get('q', 84)), method=6); s = os.path.getsize(f'{B}/{n}.webp'); tot += s; me['m'][n] = round(m, 4); me.setdefault('g', {})[n] = round(1/Gw, 5)
        k = max(1, a.shape[1]//96); h2, w2 = a.shape[0]//k, a.shape[1]//k; mi = enc(a[:h2*k, :w2*k].reshape(h2, k, w2, k, 3).mean((1, 3)), M, m); b = io.BytesIO(); mi.save(b, 'WEBP', quality=62, method=6); me['t'][n] = base64.b64encode(b.getvalue()).decode(); print(n, im.size, 'Gw', round(Gw, 2), 'M', round(M, 2), s//1024, 'KB', flush=True)
if os.path.exists(src+'/geo-z.exr'):
    z = lo(src+'/geo-z.exr')[..., 0]; mk = lo(src+'/geo-m.exr'); la = mk[..., 0]; H, W = z.shape; x0, x1, y0, y1 = [float(v) for v in arg['box'].split(',')]; h0 = float(arg['h0']); ty = y1-(np.arange(H)+.5)/H*(y1-y0); g = np.maximum(0, -ty/h0)[:, None]
    d = np.where(z > 0, 1/np.maximum(z, 1), 0)-g; d[(z <= 0) | (z > 2500)] = 0; gs = float(arg.get('gs', 40)); d = np.clip(d, 0, 1/gs)
    d8 = Image.fromarray((np.sqrt(d*gs)*255+.5).astype('uint8')).filter(ImageFilter.MaxFilter(3)); d8 = np.where(np.array(d8) < 6, 0, np.array(d8)).astype('uint8')
    A_ = Image.fromarray((np.clip(al if al is not None else mk[..., 3], 0, 1)*255+.5).astype('uint8')).resize((W, H), Image.BOX); L_ = Image.fromarray((np.clip(la, 0, 1)*255+.5).astype('uint8')).filter(ImageFilter.GaussianBlur(float(arg.get('mb', 1.2))))
    im = Image.merge('RGB', (Image.fromarray(d8), A_, L_)); im.save(f'{B}/{sz}-geo.webp', 'WEBP', lossless=True, quality=100, method=6); s = os.path.getsize(f'{B}/{sz}-geo.webp'); q_ = 'verlustfrei'
    if s > 230000: im.save(f'{B}/{sz}-geo.webp', 'WEBP', quality=93, method=6); s = os.path.getsize(f'{B}/{sz}-geo.webp'); q_ = 'q93'
    b = io.BytesIO(); im.resize((96, round(96*H/W)), Image.BOX).save(b, 'WEBP', quality=80, method=6); me['t'][sz+'-geo'] = base64.b64encode(b.getvalue()).decode(); me['cam'] = {'box': [x0, x1, y0, y1]}; tot += s; print('geo', im.size, q_, s//1024, 'KB')
json.dump(meta, open(MF, 'w')); J = {'m': {}, 'g': {}, 't': {}}
for v in meta.values(): J['m'].update(v['m']); J['g'].update(v.get('g', {})); J['t'].update(v['t'])
open(Z+'/src/49-aus-scn.js', 'w').write('/* erzeugt von aus_pack.py: Maßstäbe und Miniaturen der Lichtlagen von Stadion und Becken */\nconst AUSB='+json.dumps(J, separators=(',', ':'))+';\n'); print('Summe', tot//1024, 'KB, Miniaturen', sum(len(v) for v in J['t'].values())//1024, 'KB')
