"""Staubkarte der Schiefertafel: Wischbögen, Schlieren, blasse Reste alter Striche. schreibt kreide/staub.png (2500x1150, grau) und das Kornmuster kreide/korn.png (512x512, kachelbar)"""
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(11); W, H = 2500, 1150; os.makedirs('/home/user/render/kreide', exist_ok=True)
def rausch(w, h, cx, cy, tile=False):
    g = rng.random((cy+(0 if tile else 1), cx+(0 if tile else 1))).astype('f')
    if tile: g = np.pad(g, ((0, 1), (0, 1)), mode='wrap')
    return np.asarray(Image.fromarray(g).resize((round(w*(cx+1)/cx), round(h*(cy+1)/cy)), Image.BICUBIC).crop((round(w/cx/2), round(h/cy/2), round(w/cx/2)+w, round(h/cy/2)+h)), 'f')
fbm = lambda w, h, cx, cy, o=5, p=.55: sum(rausch(w, h, min(cx*2**k, w), min(cy*2**k, h))*p**k for k in range(o))/sum(p**k for k in range(o))
staub = np.zeros((H, W), 'f'); yy, xx = np.mgrid[0:H, 0:W].astype('f')
# Wischbögen: breite Bahnen des Schwamms, innen längs gestreift, Rand mit Staubkante
for k in range(34):
    cx, cy = rng.uniform(-200, W+200), rng.uniform(H*.5, H*2.4); R = rng.uniform(500, 1700); br = rng.uniform(100, 210); a0 = rng.uniform(-2.7, -1.2); al = rng.uniform(.5, 1.3)
    dx, dy = xx-cx, yy-cy; r = np.hypot(dx, dy); t = np.arctan2(dy, dx); q = (r-R)/br; m = np.clip(1-np.abs(q), 0, 1); s = np.clip((t-a0)/.22, 0, 1)*np.clip((a0+al-t)/.60, 0, 1)
    n = 260; reihe = rng.random(n).astype('f'); reihe = (reihe+np.roll(reihe, 1)+np.roll(reihe, 2)+np.roll(reihe, 3))/4; reihe = (reihe-reihe.min())/(reihe.max()-reihe.min())*.62+.30; i = np.clip(((q+1)/2*n), 0, n-1.001); i0 = i.astype(int); st = reihe[i0]*(1-(i-i0))+reihe[np.minimum(i0+1, n-1)]*(i-i0)
    kante = np.exp(-((np.abs(q)-.90)/.07)**2); fl = np.clip(fbm(W, H, 9, 5, 3)*2.2-.55, 0, 1); st_ = rng.uniform(.035, .125); staub = staub*(1-.45*np.minimum(m*4, 1)*s)+(np.minimum(m*2.6, 1)*st+kante*.32)*s*st_*(.45+.55*fl)
# Reste alter Strichlisten, halb verwischt
g = Image.new('L', (W, H), 0); d = ImageDraw.Draw(g)
for bx, by in ((1010, 190), (1240, 214), (1480, 180), (1850, 520), (2090, 540), (610, 560)):
    for i in range(4): x = bx+i*36+rng.uniform(-5, 5); d.line([(x, by+rng.uniform(-8, 8)), (x+rng.uniform(-12, 4), by+128+rng.uniform(-10, 10))], fill=150, width=9)
    d.line([(bx-24, by+100), (bx+140, by+22)], fill=150, width=9)
g = np.asarray(g.filter(ImageFilter.GaussianBlur(3)), 'f')/255; v = np.asarray(Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.BoxBlur(1)).resize((W//3, H)).resize((W, H)).filter(ImageFilter.GaussianBlur(16)), 'f')/255
staub += (g*.085+v*.16)*np.clip(fbm(W, H, 14, 7)*2.4-.6, 0, 1)
wolke = fbm(W, H, 5, 3, 6); fein = rng.random((H, W)).astype('f'); staub += .060*np.clip(wolke*2.4-.75, 0, 1); staub *= .72+.56*fein; staub += .030*np.clip((yy-H*.62)/(H*.38), 0, 1)**2
Image.fromarray((staub.clip(0, 1)*255).astype('uint8')).save('/home/user/render/kreide/staub.png')
# Korn für die Schrift: Kreide bleibt auf den Höhen des Schiefers hängen
w = 512; k = .55*rausch(w, w, 256, 256, True)+.35*rausch(w, w, 128, 128, True)+.10*rausch(w, w, 32, 32, True); k = (k-k.min())/(k.max()-k.min()); lo, hi = np.percentile(k, 7), np.percentile(k, 34); a = np.clip((k-lo)/(hi-lo), 0, 1)*.80+.20
im = np.zeros((w, w, 4), 'uint8'); im[..., :3] = 255; im[..., 3] = (a*255).astype('uint8'); Image.fromarray(im).save('/home/user/render/kreide/korn.png'); print('ok', float(staub.mean()), float(staub.max()), float(a.mean()))
