"""Vorschau: Lagen mischen, Himmel dahinter, Ausschnitte für die drei Formate. aus_prev.py ordner out.png mood=nacht k=.. [voll=1]"""
import sys, math, numpy as np; sys.path.insert(0, __file__.rsplit('/', 1)[0]); import bpy
from PIL import Image, ImageDraw
arg = dict(a.split('=', 1) for a in sys.argv[3:] if '=' in a); od, out = '/home/user/render/'+sys.argv[1], sys.argv[2]
def lo(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1].copy(); bpy.data.images.remove(im); return a
MO = {'nacht': (dict(kette=(float(arg.get('wk', 1.0)),)*3, halle=(float(arg.get('wh', 1.5)),)*3, sky=(float(arg.get('ws', 1.25)),)*3, flutA=(float(arg.get('wa', .3)),)*3, flutB=(float(arg.get('wb', .3)),)*3, flutC=(float(arg.get('wc', .15)),)*3), 1.0), 'dunkel': (dict(sky=(1.25,)*3), 1.6), 'tag': (dict(sky=(.85,)*3, sun=(1.15,)*3), .85), 'morgen': (dict(sky=(.42,)*3, sunM=(1.3,)*3), 1.25), 'abend': (dict(sky=(.24,)*3, sunA=(1.35,)*3), 1.35)}
mood = arg.get('mood', 'nacht'); L, ex = MO[mood]; ex *= float(arg.get('ex', 1)); t = 'nacht' if mood in ('nacht', 'dunkel') else 'tag'
import os
bx0 = 0
C = None; al = None
for g, w in L.items():
    p = f'{od}/{t}-{g}.exr'
    if not os.path.exists(p): print('fehlt', g); continue
    a = lo(p); C = a[..., :3]*np.array(w) if C is None else C+a[..., :3]*np.array(w); al = a[..., 3:4]
bx = [float(v) for v in arg.get('box', '-.90,.80,-1.20,.24').split(',')]; h, w = C.shape[:2]
yy = np.linspace(bx[3], bx[2], h)[:, None]; xx = np.linspace(bx[0], bx[1], w)[None]
def sky(xx, yy):
    y = np.clip(yy, 0, 2); y, x = np.broadcast_arrays(y, xx); e = lambda a, b, s: a+(b-a)*np.clip(y/s, 0, 1)[..., None]**.7
    if t == 'nacht': c = e(np.array([.10, .15, .30]), np.array([.012, .030, .105]), .9)+np.array([.55, .22, .09])*(np.exp(-y*9)*np.exp(-((x+.35)/.6)**2))[..., None]*.55
    elif mood == 'tag': c = e(np.array([.95, 1.05, 1.2]), np.array([.16, .34, .80]), .8)
    elif mood == 'morgen': c = e(np.array([1.2, .85, .66]), np.array([.24, .36, .66]), .7)
    else: c = e(np.array([1.6, .75, .32]), np.array([.22, .24, .46]), .8)
    return c
def film(c):
    c = c*ex; hi = np.clip(c-.9, 0, 12); f = max(1, max(c.shape)//300); H, W = c.shape[:2]; h2, w2 = H//f, W//f; q = hi[:h2*f, :w2*f].reshape(h2, f, w2, f, 3).mean((1, 3))
    def bl_(a, s_):
        r = int(s_*3)+1; k = np.exp(-.5*(np.arange(-r, r+1)/s_)**2); k /= k.sum()
        for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), ax, a)
        return a
    g = sum(bl_(q, s_)*w_ for s_, w_ in ((1.2, .16), (5, .09), (18, .05))); yy = np.clip((np.arange(H)+.5)/f-.5, 0, h2-1.001); xx_ = np.clip((np.arange(W)+.5)/f-.5, 0, w2-1.001); y0, x0 = yy.astype(int), xx_.astype(int); fy, fx = (yy-y0)[:, None, None], (xx_-x0)[None, :, None]
    bl = (g[y0][:, x0]*(1-fx)+g[y0][:, x0+1]*fx)*(1-fy)+(g[y0+1][:, x0]*(1-fx)+g[y0+1][:, x0+1]*fx)*fy
    c = c+bl; c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return (np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')
C = C+(1-al)*sky(xx, yy)
if arg.get('voll'): Image.fromarray(film(C)).save(out); sys.exit()
def fmt(W, H, k, cx, hy, S=1.0):
    X = (np.arange(int(W*S))/S+.5-cx)/k; Y = (hy-(np.arange(int(H*S))/S+.5))/k; ix = np.clip((X-bx[0])/(bx[1]-bx[0])*w-.5, 0, w-1.001); iy = np.clip((bx[3]-Y)/(bx[3]-bx[2])*h-.5, 0, h-1.001)
    x0, y0 = ix.astype(int), iy.astype(int); fx, fy = (ix-x0)[None, :, None], (iy-y0)[:, None, None]; g = lambda a, b: C[a][:, b]
    o = (g(y0, x0)*(1-fx)+g(y0, x0+1)*fx)*(1-fy)+(g(y0+1, x0)*(1-fx)+g(y0+1, x0+1)*fx)*fy; s = sky(X[None], Y[:, None]); m = (Y > bx[3]-.004)[:, None, None]; return np.where(m, s, o)
k0 = float(arg.get('k', 724)); r = []
hy = float(arg.get('hy', 200)); L = Image.fromarray(film(fmt(1180, 820, k0, 634, hy))); P = Image.fromarray(film(fmt(820, 1180, k0*.757, 410, float(arg.get('hp', 452))))); H_ = Image.fromarray(film(fmt(390, 844, k0*.36, 195, float(arg.get('hh', 367)))))
def deko(im, side, head, dock, tab):
    if arg.get('ohne'): return im
    d = ImageDraw.Draw(im, 'RGBA'); 
    if side: d.rectangle((0, 0, 104, im.height), fill=(10, 10, 12, 150))
    d.rectangle(head, outline=(255, 255, 255, 110)); d.rounded_rectangle(dock, 20, fill=(20, 20, 24, 110), outline=(255, 255, 255, 60))
    if tab: d.rounded_rectangle(tab, 20, fill=(20, 20, 24, 140))
    return im
L = deko(L, 1, (142, 26, 640, 235), (142, 685, 1152, 764), None); P = deko(P, 0, (38, 60, 560, 245), (38, 812, 782, 1048), (38, 1100, 782, 1168)); H_ = deko(H_, 0, (18, 60, 330, 210), (14, 547, 376, 745), (14, 764, 376, 830))
o = Image.new('RGB', (1180+20+570+20+270, 820), (30, 30, 30)); o.paste(L, (0, 0)); o.paste(P.resize((570, 820), Image.LANCZOS), (1200, 0)); o.paste(H_.resize((379, 820), Image.LANCZOS).crop((0, 0, 379, 820)).resize((270, 584)), (1790, 0)); o.save(out)
