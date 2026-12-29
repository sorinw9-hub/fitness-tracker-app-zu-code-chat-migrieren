"""Lagen aus ueber.py zu fertigen Bildern mischen (Gewichte wie in der App). ueber_mix.py ordner ziel.png s=win|stad|bad mood=tag|morgen|abend|nacht [ex=1]"""
import sys, os, numpy as np, bpy
from PIL import Image
arg = dict(a.split('=', 1) for a in sys.argv[3:] if '=' in a); od, out = sys.argv[1], sys.argv[2]; s, mood = arg['s'], arg.get('mood', 'tag'); t = 'nacht' if mood == 'nacht' else 'tag'
def lo(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1].copy(); bpy.data.images.remove(im); return a
W = {'win': {'tag': dict(sky=1.0, sun=1.0), 'morgen': dict(sky=.8, sunM=1.2), 'abend': dict(sky=.7, sunA=1.3), 'nacht': dict(sky=.9, halle=1.3, flutA=.27, flutB=.27, flutC=.14, kette=1)},
     'stad': {'tag': dict(sky=.9, sun=1.0), 'morgen': dict(sky=.8, sunM=1.2), 'abend': dict(sky=.7, sunA=1.3), 'nacht': dict(sky=1.25, halle=1.5, flutA=.3, flutB=.3, flutC=.15)},
     'bad': {'tag': dict(sky=1.0, sun=1.0), 'morgen': dict(sky=1.0, sun=1.0), 'abend': dict(sky=.8, sunA=1.2), 'nacht': dict(sky=1.0, lampe=1.0, unter=1.0)}}[s][mood]
for k in list(W):
    if 'w_'+k in arg: W[k] = float(arg['w_'+k])
C = al = None
for g, w in W.items():
    p = f'{od}/{s}-{t}-{g}.exr'
    if not os.path.exists(p): print('fehlt', g); continue
    a = lo(p); C = a[..., :3]*w if C is None else C+a[..., :3]*w; al = a[..., 3:4]
h, w = C.shape[:2]; oben = float(arg.get('oben', 0)); FELD = [float(v) for v in arg.get('feld', '-160,800,-150,270').split(',')]; u = w/(FELD[1]-FELD[0])  # Bildpunkte je Einheit
FOG = {'tag': (.0014, (.72, .92, 1.22)), 'morgen': (.0020, (1.20, .90, .78)), 'abend': (.0019, (1.42, .80, .48)), 'nacht': (.0010, (.028, .045, .10))}[mood]; Z0 = float(arg.get('z0', 170))
pd = f'{od}/{s}-dunst.exr'
if s != 'bad' and os.path.exists(pd):
    d = lo(pd); q = np.where(d[..., 3:4] > .003, d[..., :1]/np.maximum(d[..., 3:4], .003), 1); Tz = np.clip(1-q*.77687, .2232, 1); fa = (1-np.exp(-np.maximum(0, -600*np.log(Tz)-Z0)*float(arg.get('fog', FOG[0]))))*float(arg.get('fk', 1)); C = C*(1-fa)+np.array(FOG[1])*float(arg.get('fh', 1))*fa*al
if oben:
    n = int(round((FELD[2]+oben)*u)); C = np.concatenate([np.zeros((n, w, 3), 'f'), C]); al = np.concatenate([np.zeros((n, w, 1), 'f'), al]); h += n
Y = ((np.arange(h)+.5)/u+(FELD[2] if not oben else -oben))[:, None]; hz = float(arg.get('hz', -40)); e = np.clip((hz-Y)/300, 0, 1)[..., None]**.75
top, bot = {'nacht': ((.012, .024, .07), (.05, .075, .15)), 'tag': ((.20, .42, 1.0), (.74, .95, 1.28)), 'morgen': ((.30, .42, .80), (1.45, .98, .74)), 'abend': ((.26, .30, .62), (1.75, .84, .40))}[mood]
himmel = np.array(bot)*(1-e)+np.array(top)*e; himmel = np.broadcast_to(himmel, C.shape).copy()
if s != 'bad':
    rs = np.random.default_rng(5); X = ((np.arange(w)+.5)/u+FELD[0])[None]
    def rausch(sx, sy, seed):
        r = np.random.default_rng(seed); g = r.random((64, 64)); a = np.broadcast_to(X/sx+31, (h, w)); b = np.broadcast_to(Y/sy+31, (h, w)); i, j = np.floor(a).astype(int), np.floor(b).astype(int); f, k = a-i, b-j; f, k = f*f*(3-2*f), k*k*(3-2*k); q = lambda di, dj: g[(j+dj) % 64, (i+di) % 64]
        return (q(0, 0)*(1-f)+q(1, 0)*f)*(1-k)+(q(0, 1)*(1-f)+q(1, 1)*f)*k
    if mood == 'nacht':
        n = int(260*(w*h)/(1600*1050)); xs, ys, st = rs.integers(2, w-2, n), rs.integers(2, max(3, int((hz+oben if oben else 60)*u)), n), rs.random(n)**5
        for x_, y_, b_ in zip(xs, ys, st): himmel[y_, x_] += np.array([.8, .88, 1])*(.10+1.1*b_); himmel[y_, x_+1] += .35*b_; himmel[y_+1, x_] += .35*b_
    else:
        n = sum(rausch(300/2**k, 62/2**k, 11+k)*.5**k for k in range(5))/1.94; cl = np.clip((n-.50)/.24, 0, 1)[..., None]**1.3*np.clip((hz+30-Y)/120, 0, 1)[..., None]*float(arg.get('wolk', .55)); hell = {'tag': (1.15, 1.17, 1.2), 'morgen': (1.5, 1.15, .95), 'abend': (1.75, 1.0, .62)}[mood]; himmel = himmel*(1-cl)+np.array(hell)*cl
C = C+(1-al)*himmel
def film(c):
    c = c*float(arg.get('ex', 1)); hi = np.clip(c-.9, 0, 12); f = max(1, max(c.shape)//320); H, W_ = c.shape[:2]; h2, w2 = H//f, W_//f; q = hi[:h2*f, :w2*f].reshape(h2, f, w2, f, 3).mean((1, 3))
    def bl_(a, s_):
        r = int(s_*3)+1; k = np.exp(-.5*(np.arange(-r, r+1)/s_)**2); k /= k.sum()
        for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), ax, a)
        return a
    g = sum(bl_(q, s_)*w_ for s_, w_ in ((1.2, .16), (5, .09), (18, .05))); yy = np.clip((np.arange(H)+.5)/f-.5, 0, h2-1.001); xx = np.clip((np.arange(W_)+.5)/f-.5, 0, w2-1.001); y0, x0 = yy.astype(int), xx.astype(int); fy, fx = (yy-y0)[:, None, None], (xx-x0)[None, :, None]
    c = c+(g[y0][:, x0]*(1-fx)+g[y0][:, x0+1]*fx)*(1-fy)+(g[y0+1][:, x0]*(1-fx)+g[y0+1][:, x0+1]*fx)*fy; c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return (np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')
im = Image.fromarray(film(C)); q = arg.get('q'); im.save(out, **(dict(quality=int(q), method=6) if q else {})); print(out, im.size, os.path.getsize(out))
