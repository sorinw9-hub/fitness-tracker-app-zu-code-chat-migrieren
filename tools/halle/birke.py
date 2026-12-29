"""Geschältes Birkenfurnier als Farbtextur für die Stecktafel, Maserung waagrecht.  venv/bin/python -I birke.py [ziel]
Jahrringe entstehen wie beim Schälen: das Messer schneidet eine wellige Säule an, die Ringe sind Höhenlinien der Wellen."""
import sys, math, numpy as np
from PIL import Image
W, H = 1536, 1024; rng = np.random.default_rng(11)
def rausch(fx, fy, seed):                     # weiches Rauschen mit fx × fy Zellen, kachelbar, bikubisch
    r = np.random.default_rng(seed); g = r.standard_normal((fy, fx)).astype('f'); g = np.pad(g, 3, 'wrap')
    im = Image.fromarray(g); s = im.resize((round(W*(fx+6)/fx), round(H*(fy+6)/fy)), Image.BICUBIC); a = np.asarray(s, 'f'); x0, y0 = round(3*W/fx), round(3*H/fy); return a[y0:y0+H, x0:x0+W]
yy, xx = np.mgrid[0:H, 0:W].astype('f')
# Säulenform: lange flache Wellen längs der Faser, kürzere quer
h = 1.00*rausch(2, 5, 1)+.46*rausch(3, 11, 2)+.15*rausch(6, 26, 3)+.050*rausch(14, 60, 4)+.016*rausch(48, 150, 5)
ph = h*2.9+yy/H*7.0+.35*np.sin(yy/H*math.tau*2+1)
f = ph-np.floor(ph)                            # 0 Frühholz … 1 Spätholz, dann scharfe Grenze
kante = np.exp(-((1-f)/.10))+.34*np.exp(-f/.06); kraft = np.clip(.62+.38*rausch(4, 7, 41), .12, 1.25); kante = kante*kraft
spaet = np.clip((f-.35)/.65, 0, 1)**2.2
# Fasern: sehr lange feine Striche, leicht mit der Säule verbogen
def strich(n, L, seed, warp=6.):
    r = np.random.default_rng(seed); a = r.standard_normal((H, W)).astype('f'); k = np.hanning(L)[1:-1].astype('f'); k /= np.sqrt((k**2).sum()); F = np.fft.rfft(a, axis=1)*np.fft.rfft(np.pad(k, (0, W-len(k))))[None]; a = np.fft.irfft(F, W, axis=1).astype('f')
    if n > 1: b = np.exp(-.5*(np.arange(-3*n, 3*n+1)/n)**2); b /= np.sqrt((b**2).sum()); K = np.zeros(H, 'f'); K[:len(b)] = b; a = np.fft.irfft(np.fft.rfft(a, axis=0)*np.fft.rfft(np.roll(K, -3*n))[:, None], H, axis=0).astype('f')
    d = (h-h.mean())*warp; y = (yy+d) % H; y0 = np.floor(y).astype(int); t = y-y0; ix = xx.astype(int); return a[y0 % H, ix]*(1-t)+a[(y0+1) % H, ix]*t
faser = .55*strich(1, 150, 7)+.45*strich(2, 420, 8, 9)+.35*strich(5, 700, 9, 12)
faser /= faser.std()
# Poren: kurze dunkle Nadelstriche, dichter im Frühholz
r = np.random.default_rng(12); p = (r.random((H, W)) < .0030).astype('f'); k = np.hanning(17)[1:-1].astype('f'); p = np.fft.irfft(np.fft.rfft(p, axis=1)*np.fft.rfft(np.pad(k, (0, W-len(k))))[None], W, axis=1).astype('f'); poren = np.clip(p, 0, 1)*(1-.6*spaet)
# Markflecken: seltene braune Zickzackstriche
mk = Image.new('L', (W*2, H*2), 0); from PIL import ImageDraw, ImageFilter
d = ImageDraw.Draw(mk); r = np.random.default_rng(21)
for _ in range(20):
    x, y = r.random()*W*2, r.random()*H*2; n = r.integers(3, 8); P = [(x, y)]
    for _ in range(n): x += r.uniform(9, 26); y += r.uniform(-5, 5); P.append((x, y))
    d.line(P, fill=int(r.uniform(90, 210)), width=int(r.integers(2, 6)), joint='curve')
mk = np.asarray(mk.filter(ImageFilter.GaussianBlur(1.3)).resize((W, H), Image.LANCZOS), 'f')/255
wolke = .6*rausch(3, 3, 31)+.4*rausch(6, 9, 32)
hell = np.array((235, 213, 176), 'f')/255; dunk = np.array((206, 170, 124), 'f')/255; rot = np.array((214, 164, 118), 'f')/255; mark = np.array((139, 92, 55), 'f')/255
t = np.clip(.13+.30*spaet*kraft+.42*kante+.062*faser+.09*wolke, 0, 1)[..., None]; a = hell*(1-t)+dunk*t
q = np.clip(.10*(wolke+.3), 0, .28)[..., None]; a = a*(1-q)+rot*q
a *= (1+.023*faser)[..., None]; a = a*(1-.34*poren[..., None])+np.array((176, 134, 92), 'f')/255*.34*poren[..., None]; a = a*(1-.50*mk[..., None])+mark*.50*mk[..., None]
a = a.clip(0, 1); im = Image.fromarray((a*255+.5).astype('uint8')); im.save('/home/user/render/steck/birke.png'); z = sys.argv[1] if len(sys.argv) > 1 else '/home/user/render/steck/birke.webp'; im.save(z, quality=62, method=6)
import os; print(im.size, os.path.getsize(z)//1024, 'KB', 'Mittel', (a.mean((0, 1))*255).round().tolist(), 'Streuung', (a.std((0, 1))*255).round(1).tolist())
