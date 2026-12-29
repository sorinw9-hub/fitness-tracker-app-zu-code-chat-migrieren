"""Mischt und packt Hallenuhr (b/uhr-<mood>.webp, b/uhr-licht-<mood>.webp, b/uhr-zeiger.webp, b/uhr-zeiger-schatten.webp) und Kreidetafel (b/kt-<mood>.webp, b/kt-korn.webp).
./wr.sh uhr_pack.py [ziel=Repo/b/] [uhr=uhr] [kreide=kreide] [q=80] [nur=uhr|kreide]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image, ImageFilter
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); U_, K_ = arg.get('uhr', 'uhr'), arg.get('kreide', 'kreide'); Q = int(arg.get('q', 80)); nur = arg.get('nur', '')
MOOD = {   # Lichtlage -> Farbe und Stärke
 'morgen': {'sky': (.60, .64, .72), 'sunM': (.86, .66, .45)}, 'tag': {'sky': (.66, .67, .68), 'sun': (.98, .92, .80)},
 'abend': {'sky': (.47, .44, .45), 'sunA': (1.12, .66, .32)}, 'nacht': {'lampe': (.225, .130, .054), 'mond': (.011, .020, .046)}}
KR = {'morgen': 1.0, 'tag': 1.0, 'abend': 1.05, 'nacht': 3.8}   # Tafel heller oder dunkler
GL = {'morgen': ('glasT', (.55, .52, .50)), 'tag': ('glasT', (.60, .62, .64)), 'abend': ('glasT', (.75, .52, .30)), 'nacht': ('glasN', (.62, .62, .62))}
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
def L(n): return load('/home/user/render/'+n+'.exr')
def gross(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.LANCZOS), 'f') for k in range(a.shape[2])], 2)
def weich(a, sg):
    r = int(sg*3)+1; k = np.exp(-.5*(np.arange(-r, r+1)/sg)**2); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), ax, a)
    return a.astype('f')
def spar(a, n, q, **k): im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+n+'.webp', quality=q, method=6, **k); print(n, im.size, os.path.getsize(Z+n+'.webp')//1024, 'KB')
F, N = (-170, 470, -230, 340), 132; rng = np.random.default_rng(3); korn = lambda h, w: (rng.random((h, w, 1)).astype('f')-.5)/255*1.6
if nur != 'kreide':
    for m, g in MOOD.items():
        if not all(os.path.exists(f'/home/user/render/{U_}/{k}-{t}.exr') for k in g for t in ('wand', 'nah')): print('fehlt', m); continue
        W = sum(L(f'{U_}/{k}-wand')*np.array(c, 'f') for k, c in g.items()); D = sum(L(f'{U_}/{k}-nah')*np.array(c, 'f') for k, c in g.items()); s = D.shape[0]/(2*N)       # Punkte je Einheit
        w, h = round((F[1]-F[0])*s), round((F[3]-F[2])*s); W = np.maximum(gross(np.minimum(W, 3), w, h), 0); x0, y0 = round((-N-F[0])*s), round((-N-F[2])*s); n = D.shape[0]
        e = np.minimum(np.minimum(np.arange(n), np.arange(n)[::-1])/(6*s), 1); f = (e[None]*e[:, None])[..., None]; W[y0:y0+n, x0:x0+n] = W[y0:y0+n, x0:x0+n]*(1-f)+D*f
        yy, xx = np.mgrid[0:n, 0:n].astype('f'); r = np.hypot(xx+.5-n/2, yy+.5-n/2)/s; RB = 99.0; innen = np.clip((RB-r)*s+.5, 0, 1)[..., None]
        creme = np.array((.93, .895, .815), 'f')/.80; hell = D[(r < RB-4)]; ref = np.percentile(hell, 97, axis=0); flach = ton(ref*creme); voll = ton(D*creme); leucht = m == 'nacht'
        if leucht: flach = np.array((.925, .800, .600), 'f')   # nachts von hinten beleuchtetes Blatt
        if leucht:   # Schein des Blatts auf Lünette und Wand
            Y, X = np.mgrid[0:h, 0:w].astype('f'); ra = np.maximum(np.hypot((X+.5)/s+F[0], (Y+.5)/s+F[2])-RB, 0)[..., None]; warm = np.array((1., .66, .33), 'f'); W = W*(1+2.4*np.exp(-ra/7)*warm)+warm*(.055*np.exp(-ra/4.5)+.010*np.exp(-ra/46))
        bild = ton(W); bild[y0:y0+n, x0:x0+n] = bild[y0:y0+n, x0:x0+n]*(1-innen)+flach*innen; spar(bild+korn(h, w), f'uhr-{m}', Q)
        # Lichtschleier fürs Zifferblatt: Schatten als dunkle, Glas als helle Lasur
        T = np.clip(voll/flach, 0, 1); a1 = 1-T.min(2, keepdims=True); C1 = np.where(a1 > .004, flach*(T-(1-a1))/np.maximum(a1, .004), 0)
        if leucht: a1 = (np.clip((r-38)/61, 0, 1)**2.2*.50)[..., None]; C1 = np.array((.36, .165, .04), 'f')*np.ones_like(D)
        gn, gc = GL[m]; R = L(f'{U_}/{gn}-nah')
        if R.shape[0] != n: R = gross(R, n, n)
        R = R.max(2); R = weich(np.minimum(R, 1.5), float(arg.get('gw', 1.9))*s if gn == 'glasT' else .6*s)[..., None]; a2 = np.clip(R*np.array(gc, 'f').max()*.80, 0, .15 if gn == 'glasT' else .30); C2 = np.array(gc, 'f')/max(gc)*np.ones_like(D); a = 1-(1-a1)*(1-a2); C = (C1*a1*(1-a2)+C2*a2)/np.maximum(a, 1e-4); a = a*innen
        o = np.concatenate([C, a], 2); i0, i1 = round((N-100)*s), round((N+100)*s); spar(o[i0:i1, i0:i1], f'uhr-licht-{m}', 80, alpha_quality=88)
        print('   ', m, 'Blatt', (flach*255).astype(int).tolist(), 'Wand rechts', (bild[h//2, int(w*.8)]*255).astype(int).tolist())
    p = f'/home/user/render/{U_}/zeiger.png'
    if os.path.exists(p):
        im = bpy.data.images.load(p); w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1].copy(); al = a[..., 3:]; c = a[..., :3]; spar(np.concatenate([c, al], 2), 'uhr-zeiger', 90, alpha_quality=96)
        pad = 24; q = Image.fromarray((np.pad(al[..., 0], pad)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(8)); b = np.asarray(q, 'f')/255; spar(np.stack([b*0+.10, b*0+.08, b*0+.06, b*.62], 2), 'uhr-zeiger-schatten', 80, alpha_quality=80)
if nur != 'uhr':
    for m, g in MOOD.items():
        if not all(os.path.exists(f'/home/user/render/{K_}/{k}.exr') for k in g): print('fehlt kt', m); continue
        a = ton(sum(L(f'{K_}/{k}')*np.array(c, 'f') for k, c in g.items())*KR[m]); h, w = a.shape[:2]; spar(a+korn(h, w), f'schiefer-{m}', Q)
    Image.open('/home/user/render/kreide/korn.png').resize((256, 256), Image.LANCZOS).save(Z+'kreide-korn.webp', quality=70, method=6, alpha_quality=80); print('kt-korn', os.path.getsize(Z+'kreide-korn.webp'))
