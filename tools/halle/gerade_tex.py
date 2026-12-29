"""Werkstoffe der Zielgeraden von oben, alles gerechnet (kein Rendern): python3 -I gerade_tex.py ZIEL [teil …]
 tartan  Granulat, kachelbar 512 (256 px)            linien-maske  Deckkraft der Markierungsfarbe, kachelbar 512
 rand    Rasen/Schnee mit Bordkante, 176×1024 (88×512 px), senkrecht kachelbar, rechts durchsichtig auslaufend
 schatten  Astschatten (Winter) und Laubschatten (Sommer), schwarz mit Deckkraft, 1024×512
 wasser  Beckenwasser mit Lichtnetz, kachelbar 512    fliesen Beckenrand 176×1024"""
import sys, numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw
Z = sys.argv[1]; T = sys.argv[2:] or ['tartan', 'linien-maske', 'rand', 'schatten', 'wasser', 'fliesen']; rng = np.random.default_rng(7)
s2l = lambda c: np.where(np.asarray(c, float) <= .04045, np.asarray(c, float)/12.92, ((np.asarray(c, float)+.055)/1.055)**2.4); l2s = lambda x: np.where(x <= .0031308, x*12.92, 1.055*np.clip(x, 1e-9, None)**(1/2.4)-.055)
def sp(a, n, q=82, aq=90): i = Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('u1')); i.save(f'{Z}/{n}.webp', quality=q, method=6, alpha_quality=aq, exact=False); import os; print(n, i.size, os.path.getsize(f'{Z}/{n}.webp')//1024, 'KB')
def wolke(h, w, s, z=(1, 1), seed=0):   # weiches, kachelbares Rauschen, Mittel 0, Streuung 1
    r = np.random.default_rng(seed).standard_normal((h, w)); r = gaussian_filter(r, (s*z[0], s*z[1]), mode='wrap'); return (r-r.mean())/r.std()
def koerner(h, w, n, seed, js=1.):   # Voronoi mit umlaufendem Rand: (Nummer, Abstand zur Mitte, Abstand zur Fuge)
    r = np.random.default_rng(seed); P = r.random((n, 2))*[h, w]; Q = np.concatenate([P+[a*h, b*w] for a in (-1, 0, 1) for b in (-1, 0, 1)]); y, x = np.mgrid[:h, :w]; d, i = cKDTree(Q).query(np.stack([y+.5, x+.5], -1).reshape(-1, 2), k=2)
    return (i[:, 0] % n).reshape(h, w), d[:, 0].reshape(h, w), (d[:, 1]-d[:, 0]).reshape(h, w), Q[i[:, 0]].reshape(h, w, 2)
yy = lambda h, w: np.mgrid[:h, :w]
if 'tartan' in T:
    N = 1024; i, d, f, m = koerner(N, N, 21000, 3); r = np.random.default_rng(5); K = 21000
    F = np.array([s2l([.70, .27, .19]), s2l([.63, .22, .155]), s2l([.76, .33, .235]), s2l([.52, .17, .125]), s2l([.80, .42, .33])]); a = F[r.choice(5, K, p=[.42, .27, .18, .10, .03])]*r.uniform(.86, 1.14, (K, 1))
    nx, ny = r.normal(0, .34, K), r.normal(0, .34, K); y, x = yy(N, N); q = m-np.stack([y+.5, x+.5], -1); hell = 1+(-(nx[i])-(ny[i]))*.55+np.clip((q[..., 0]+q[..., 1])*.055, -.35, .35)   # Licht von links oben, Körner leicht gewölbt
    fuge = np.clip(f/1.25, 0, 1)**.7; b = a[i]*(np.clip(hell, .35, 1.9)*(.42+.58*fuge))[..., None]; b *= (1+.05*wolke(N, N, 60, seed=9)+.035*wolke(N, N, 14, seed=10))[..., None]
    b = cv2.resize(b, (512, 512), interpolation=cv2.INTER_AREA); sp(l2s(b), 'tartan', 78); print('Mittel', (l2s(b.mean((0, 1)))*255).round())
if 'linien-maske' in T:
    N = 1024; i, d, f, m = koerner(N, N, 21000, 3); r = np.random.default_rng(11); g = wolke(N, N, 34, (2.6, 1), 12)*.6+wolke(N, N, 9, (2, 1), 13)*.4; p = .028+.075*np.clip(g, 0, 3); weg = r.random(21000)[i] < p; dk = np.where(weg, .16, 1.)*(.80+.20*np.clip(f/1.1, 0, 1)); dk *= .95-.05*np.clip(wolke(N, N, 80, seed=14), 0, 2)
    dk = cv2.resize(dk, (384, 384), interpolation=cv2.INTER_AREA); dk = np.round(dk*15)/15; sp(np.dstack([np.ones((384, 384, 3)), dk]), 'linien-maske', 40, 28)
def kante(H, x0):   # Bordkante: gewölbtes Aluprofil 14 Bildpunkte breit
    w = 14; u = (np.arange(w)+.5)/w; k = .30+.55*np.exp(-((u-.30)/.13)**2)+.18*np.exp(-((u-.86)/.10)**2)-.18*np.exp(-((u-.68)/.14)**2); return x0, w, k
def zusammen(grund, H, W, x0, farb=(1, 1, 1)):   # Grund links, Kante, Schatten nach rechts auslaufend
    o = np.zeros((H, W, 4)); o[:, :x0, :3] = grund[:, :x0]; o[:, :x0, 3] = 1; _, w, k = kante(H, x0); fl = 1+.05*wolke(H, w, 7, (6, .5), 21); o[:, x0:x0+w, :3] = (k[None]*fl)[..., None]*np.array(farb); o[:, x0:x0+w, 3] = 1
    for y in range(0, H, H//4): o[y+60:y+61, x0:x0+w, :3] *= .35; o[y+61:y+62, x0:x0+w, :3] = np.minimum(o[y+61:y+62, x0:x0+w, :3]*1.3, 1)
    s = np.exp(-np.arange(W-x0-w)/13.)*.52; o[:, x0+w:, 3] = s; return o
if 'rand' in T:
    H, W, x0 = 1024, 176, 118; S = 2; im = Image.new('RGB', (W*S, H*S), (38, 66, 26)); d_ = ImageDraw.Draw(im); r = np.random.default_rng(17)
    for lage in range(4):
        n = 15000
        for _ in range(n):
            x, y = r.uniform(-8, W*S+8), r.uniform(0, H*S); w = r.normal(0, .9)-1.2+np.pi*(r.random() < .3); L = r.uniform(9, 24); h = .45+.20*lage+r.normal(0, .13); c = np.array([86, 130, 46])*h*r.uniform(.85, 1.15)+np.array([26, 18, 4])*max(0, r.normal(.2, .5))*h; c = tuple(int(v) for v in np.clip(c, 0, 255)); dx, dy = np.cos(w)*L, np.sin(w)*L
            for oy in (0, -H*S, H*S):
                if -30 < y+oy < H*S+30: d_.line([x, y+oy, x+dx, y+oy+dy], c, 2 if lage < 3 else 1)
    g = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float)/255; g = s2l(g)*(1+.10*wolke(H, W, 40, seed=22))[..., None]*1.15; o = zusammen(g, H, W, x0)
    o[..., :3] = l2s(o[..., :3]); sp(o, 'rand-sommer', 80)
    # Winter: Schneerand über der Kante, Krümel auf der Bahn
    y, x = yy(H, W); rl = x0+4+9*wolke(H, W, 26, (1.2, 6), 31)+4*wolke(H, W, 8, (1, 4), 32); dick = 1/(1+np.exp((x-rl)/3.2)); h = 13+5.5*wolke(H, W, 30, seed=33)+2.2*wolke(H, W, 10, seed=34); h = dick*(5+2.6*np.log1p(np.exp((h-5)/2.6))+.5*wolke(H, W, 2.2, seed=35))
    kr = np.zeros((H, W)); r = np.random.default_rng(37)
    for _ in range(170):
        cx = x0+16+abs(r.normal(0, 17)); cy = r.uniform(0, H); R = r.uniform(.9, 3.1)
        for oy in (0, -H, H): kr = np.maximum(kr, np.sqrt(np.clip(R*R-(x-cx)**2-(y+oy-cy)**2, 0, None))*1.1)
    h = np.maximum(h, kr); gy = np.gradient(np.pad(h, ((8, 8), (0, 0)), 'wrap'), axis=0)[8:-8]; gx = np.gradient(h, axis=1); n = np.sqrt(1+gx**2+gy**2); li = np.clip((-gx*-.52-gy*-.46+.72)/n, 0, None); sch = np.zeros((H, W))
    for k in range(1, 34): sch = np.maximum(sch, np.clip((np.roll(np.pad(h, ((0, 0), (k, 0)), 'edge')[:, :W], k, 0)-h-k*.62)/2.2, 0, 1))
    licht = np.array([1.0, .955, .89])*.86*(li*(1-sch*.86))[..., None]+np.array([.30, .37, .50])*(.72+.28/n)[..., None]*.62; sn = np.clip(licht*(1+.03*np.random.default_rng(3).standard_normal((H, W)))[..., None], 0, 1.2); gl = (np.random.default_rng(4).random((H, W)) > .9985)*np.clip(li-.5, 0, 1)*2; sn += gl[..., None]
    a = np.clip(h/1.1, 0, 1); b = zusammen(np.ones((H, W, 3))*.8, H, W, x0); ba, bc = b[..., 3:], b[..., :3]; scha = np.clip(sch*.62*(1-a), 0, 1)[..., None]; ga = 1-(1-ba)*(1-scha); bc = np.where(ga > 0, bc*(1-scha)*ba/np.maximum(ga, 1e-6), 0); A = a[..., None]; o = np.dstack([(sn*A+bc*ga*(1-A))/np.maximum(A+ga*(1-A), 1e-6), A+ga*(1-A)]); o[..., :3] = l2s(np.clip(o[..., :3], 0, 1)); sp(o, 'rand-winter', 82)
if 'schatten' in T:
    W, H, S = 1024, 512, 2
    def ast(d_, x, y, w, L, br, t, r, blatt=None):
        if t == 0 or br < .6: return
        n = 5; P = [(x, y)]
        for k in range(n): w += r.normal(0, .09); x += np.cos(w)*L/n; y += np.sin(w)*L/n; P.append((x, y))
        for k in range(n): d_.line([P[k], P[k+1]], 255, max(1, int(br*(1-.32*k/n))))
        for k in range(2+(r.random() < .62)): j = r.integers(2, n+1); ast(d_, *P[j], w+r.choice([-1, 1])*r.uniform(.30, .85), L*r.uniform(.60, .82), br*r.uniform(.50, .70), t-1, r, blatt)
        ast(d_, *P[-1], w+r.normal(0, .12), L*.80, br*.72, t-1, r, blatt)
        if blatt is not None and t <= 2:
            for _ in range(4): blatt.append((x+r.normal(0, 40), y+r.normal(0, 40), r.uniform(8, 21), r.uniform(0, 3.1)))
    M = Image.new('L', (W*S, H*S), 0); d_ = ImageDraw.Draw(M); r = np.random.default_rng(42); ast(d_, W*S*1.02, -40, 2.50, 560, 46, 8, r); ast(d_, W*S*.50, -60, 1.92, 330, 24, 7, r); m = np.asarray(M.resize((W, H), Image.LANCZOS)).astype(float)/255
    # nahe am Stamm scharf, an den Spitzen weich
    y, x = yy(H, W); t = np.clip(np.hypot((x-W)/W, y/H*.6)*1.15, 0, 1); a = gaussian_filter(m, 1.6)*(1-t)+gaussian_filter(m, 4.6)*t; a = np.clip(a*1.35, 0, 1); sp(cv2.resize(np.dstack([np.full((H, W, 3), [.02, .03, .09]), a*.62]), (800, 400), interpolation=cv2.INTER_AREA), 'schatten-winter', 40, 45)
    M = Image.new('L', (W*S, H*S), 0); d_ = ImageDraw.Draw(M); r = np.random.default_rng(43); B = []; ast(d_, W*S*1.03, -40, 2.55, 540, 50, 7, r, B); ast(d_, W*S*.55, -80, 2.0, 330, 26, 6, r, B); 
    for x, y, g, w in B: q = [(x+np.cos(w+u)*g*(1 if k % 2 == 0 else .55), y+np.sin(w+u)*g*(1 if k % 2 == 0 else .55)) for k, u in enumerate(np.linspace(0, 6.283, 9)[:-1])]; d_.polygon(q, 255)
    m = np.asarray(M.resize((W, H), Image.LANCZOS)).astype(float)/255; y, x = yy(H, W); t = np.clip(np.hypot((x-W)/W, y/H*.6)*1.15, 0, 1)
    F_ = Image.new('L', (W*S, H*S), 0); d_ = ImageDraw.Draw(F_); r = np.random.default_rng(44)   # Sonnenflecken: jede Lücke im Laub wirft ein rundes Bild der Sonne
    for _ in range(520): x_, y_, g = r.uniform(0, W*S), r.uniform(0, H*S), r.uniform(9, 26); d_.ellipse([x_-g*1.25, y_-g, x_+g*1.25, y_+g], int(r.uniform(120, 255)))
    fl = gaussian_filter(np.asarray(F_.resize((W, H), Image.LANCZOS)).astype(float)/255, 3.4); a = (gaussian_filter(m, 2.6)*(1-t)+gaussian_filter(m, 5.5)*t)*(1-.86*np.clip(fl, 0, 1)); sp(cv2.resize(np.dstack([np.full((H, W, 3), [.02, .05, .05]), np.clip(a*1.15, 0, 1)*.54]), (800, 400), interpolation=cv2.INTER_AREA), 'schatten-sommer', 40, 45)
if 'wasser' in T:
    N = 768; y, x = yy(N, N)/N; q = np.zeros((N, N)); 
    for sd, n, st in ((1, 26, 1.), (2, 60, .55)):   # Lichtnetz: helle Fugen verzerrter Zellen, zwei Größen
        wx, wy = wolke(N, N, 34, seed=50+sd)*9, wolke(N, N, 34, seed=60+sd)*9; r = np.random.default_rng(sd); P = r.random((n, 2))*N; Q = np.concatenate([P+[a*N, b*N] for a in (-1, 0, 1) for b in (-1, 0, 1)]); Y, X = yy(N, N); d, _ = cKDTree(Q).query(np.stack([Y+wy, X+wx], -1).reshape(-1, 2), k=2); f = (d[:, 1]-d[:, 0]).reshape(N, N)/np.sqrt(N*N/n); q += st*np.exp(-f/.055)+st*.35*np.exp(-f/.20)
    q = gaussian_filter(q, .9, mode='wrap'); q /= np.percentile(q, 99.5)
    fl = 48; g = np.ones((N, N)); g[(np.arange(N) % fl) < 2] *= .86; g[:, (np.arange(N) % fl) < 2] *= .86; g = gaussian_filter(g, .7, mode='wrap'); ox, oy = wolke(N, N, 22, seed=71)*3.4, wolke(N, N, 22, seed=72)*3.4; Y, X = yy(N, N); g = map_coordinates(g, [Y+oy, X+ox], order=1, mode='wrap')   # Fliesen am Grund, vom Wasser verzogen
    t = s2l([.10, .50, .66]); b = t*(.80*g+.10*wolke(N, N, 90, seed=73)*.4)[..., None]+np.array([.55, .86, .90])*(np.clip(q, 0, 1.3)**1.5*.62)[..., None]*g[..., None]; b = cv2.resize(b, (512, 512), interpolation=cv2.INTER_AREA); sp(l2s(np.clip(b, 0, 1)), 'wasser', 76)
if 'fliesen' in T:
    H, W, x0 = 1024, 176, 118; S = 32; g = np.ones((H, W, 3))*s2l([.86, .87, .86]); r = np.random.default_rng(81); c = r.normal(1, .035, (H//S, W//S+1)); g *= np.repeat(np.repeat(c, S, 0), S, 1)[:H, :W, None]; g[:, x0-40:x0-8] = s2l([.10, .28, .52])*np.repeat(r.normal(1, .07, H//S), S)[:, None, None]
    y, x = yy(H, W); fu = (y % S < 2) | (x % S < 2); g[fu] = s2l([.62, .64, .64]); hk = (((y % S) == 2) | ((x % S) == 2)); g[hk] *= 1.12; o = zusammen(g, H, W, x0, (.86, .90, .92)); o[..., :3] = l2s(np.clip(o[..., :3], 0, 1)); sp(o, 'rand-bad', 82)
