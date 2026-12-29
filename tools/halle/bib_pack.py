"""Packt die Startnummern: b/bib-<1|2|3>-<tag|nacht>.webp (nur Falten als Schwarz/Weiß mit Deckkraft, dazu Nadeln), b/bib-seil-<tag|nacht>.webp
und den Hintergrund b/bib-<sommer|winter>-<morgen|tag|abend|nacht>.webp (Stadion aus Augenhöhe, unscharf).
./wr.sh bib_pack.py [ziel=…/b/] [nur=bib|grund] [vor=datei.png]"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
from lib import *
import numpy as np
from PIL import Image, ImageFilter
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/leine/'; nur = arg.get('nur', '')
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
rng = np.random.default_rng(5)
def weich(a, s):    # Gauß über die Fourier-Ebene, Rand gespiegelt
    p = int(3*s); b = np.pad(a, p, mode='reflect') if p < min(a.shape) else np.pad(a, p); fy, fx = np.fft.fftfreq(b.shape[0])[:, None], np.fft.rfftfreq(b.shape[1])[None]; g = np.exp(-2*(math.pi*s)**2*(fx*fx+fy*fy)); return np.fft.irfft2(np.fft.rfft2(b)*g, b.shape)[p:-p, p:-p].astype('f')
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, im.channels)[::-1].copy()
def spar(a, name, q, aq=92):
    a = a.clip(0, 1).copy(); a[..., :3] += (rng.random((*a.shape[:2], 1)).astype('f')-.5)/255*1.6; im = Image.fromarray((a.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+name+'.webp', quality=q, method=6, alpha_quality=aq); print(name, im.size, os.path.getsize(Z+name+'.webp')//1024, 'KB')
if nur != 'grund':
    for g, f in (('tag', 1.12), ('nacht', 1.0)):
        for nr in (1, 2, 3):
            b = rgba(f'{D}bibF/bib{nr}-{g}.exr'); m = rgba(f'{D}bibF/bib{nr}-maske.exr')[..., :1].clip(0, 1); al = b[..., 3:4].clip(0, 1); c = ton(b[..., :3]/al.clip(1e-3, 1)*f); H, W = al.shape[:2]; s = W/264
            yy, xx = np.mgrid[0:H, 0:W].astype('f'); X, Y = (xx+.5)/s-132, 128-(yy+.5)/s; ex, ez = np.maximum(np.abs(X)-(118-5.5), 0), np.maximum(np.abs(Y)-(92-5.5), 0); innen = np.clip((5.5-np.hypot(ex, ez))*s+.5, 0, 1)[..., None]
            pap = (al*(1-m)*innen); hell = (c*pap).sum((0, 1))/pap.sum(); P0 = np.percentile(c[(pap[..., 0] > .98)].mean(-1), 62); L = c.mean(-1, keepdims=True); d = L-P0   # Papier als Fläche (CSS) + Falten als Schleier
            dun = np.clip(-d/P0, 0, .9); lic = np.clip(d/(1-P0), 0, .9); a = np.where(d < 0, dun, lic); far = np.where(d < 0, np.array((.10, .085, .075)), 1.)
            a = np.where(d < 0, np.clip(-d/(P0-.087), 0, .92), a)*innen
            # Druckfarbe wirft weniger zurück als Papier: vom Licht liegen nur 28 % über dem Druck, der Rest darunter auf dem Papier (…-l.webp)
            GL = .28; oben = np.where(d < 0, a, a*GL); unten = np.where(d < 0, 0, 1-(1-a)/(1-a*GL))*al; a = oben
            loch = innen*(1-al); a = a*al+loch*.80; far = far*al+(1-al)*np.array((.06, .07, .06))                            # Löcher: dunkel, dahinter liegt das Stadion
            nad = (m*al); aus = nad+a*(1-nad); rgb = (c*nad+far*a*(1-nad))/aus.clip(1e-4, 1); print(g, nr, 'Papier', hell.round(3), 'P0', round(float(P0), 3), 'dunkel', dun[pap[..., 0] > .9].max().round(2), 'hell', lic[pap[..., 0] > .9].max().round(2))
            spar(np.concatenate([rgb, aus], 2), f'bib-{nr}-{g}', 80, 88)
            u = unten[round(36*s):round(220*s), round(14*s):round(250*s), 0]; u = Image.fromarray((u.clip(0, 1)*255+rng.random(u.shape)-.0).clip(0, 255).astype('uint8')); u = u.resize((round(u.width*.72), round(u.height*.72)), Image.LANCZOS)
            li = Image.merge('RGBA', (*[Image.new('L', u.size, 255)]*3, u)); li.save(Z+f'bib-{nr}-{g}-l.webp', quality=60, method=6, alpha_quality=84); print(f'bib-{nr}-{g}-l', li.size, os.path.getsize(Z+f'bib-{nr}-{g}-l.webp')//1024, 'KB')
        b = rgba(f'{D}bibF/seil-{g}.exr'); al = b[..., 3:4].clip(0, 1); im = np.concatenate([ton(b[..., :3]/al.clip(1e-3, 1)*(1.05 if g == 'tag' else .95)), al], 2); im = Image.fromarray((np.concatenate([im]*3, 1).clip(0, 1)*255).astype('uint8')); w, h = im.size; im = im.resize((w//4, h//4), Image.LANCZOS); w //= 4; im.crop((w//3, 0, 2*w//3, h//4)).save(Z+f'bib-seil-{g}.webp', quality=88, method=6); print('seil', im.size, os.path.getsize(Z+f'bib-seil-{g}.webp'))
if nur != 'bib':
    HI = {'morgen': ((.36, .52, .78), (.72, .70, .72), (1.06, .74, .52)), 'tag': ((.20, .40, .78), (.50, .68, .92), (.86, .92, .97)), 'abend': ((.20, .26, .50), (.70, .44, .42), (1.35, .62, .26)), 'nacht': ((.0032, .0060, .021), (.010, .016, .050), (.046, .048, .082))}
    MO = {'sommer': {'morgen': {'sky': .50, 'sunM': (1.25, .95, .66)}, 'tag': {'sky': .70, 'sun': (1.22, 1.12, .96)}, 'abend': {'sky': (.34, .31, .33), 'sunA': (1.5, .98, .56)}, 'nacht': {'sky': 1.7, 'halle': (1.5, 1.35, 1.15), 'flutA': .60, 'flutB': .60, 'flutC': .50}},
          'winter': {'morgen': {'sky': (.40, .41, .47), 'sunM': (.92, .67, .46)}, 'tag': {'sky': (.46, .47, .50), 'sun': (.62, .57, .50)}, 'abend': {'sky': (.28, .27, .34), 'sunA': (1.05, .62, .36)}, 'nacht': {'sky': 1.7, 'halle': (1.5, 1.35, 1.15), 'flutA': .46, 'flutB': .46, 'flutC': .12}}}
    V = []
    MB = {'morgen': {'sky': (.80, .72, .66), 'sunA': (1.7, 1.2, .80)}, 'tag': {'sky': (.86, .85, .85), 'sun': (1.7, 1.55, 1.35)}, 'abend': {'sky': (.66, .52, .46), 'sunA': (2.6, 1.45, .72)}, 'nacht': {'sky': (.5, .55, .8), 'lampe': (.36, .31, .25), 'unter': (.24, .42, .48)}}
    for lt, g in MB.items():
        p = {k: f'{D}B2/{"nacht" if lt == "nacht" else "tag"}-{k}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
        if f: print('fehlt bad', lt, f); continue
        x = sum(rgba(p[k])[..., :3]*np.array(g[k], 'f') for k in g); h, w = x.shape[:2]; g_ = np.clip(x-1.0, 0, 5); x = x+sum(np.stack([weich(g_[..., i], sg) for i in range(3)], 2)*st for sg, st in ((10, .25), (34, .16)))
        im = Image.fromarray((ton(x).clip(0, 1)*255).astype('uint8')).resize((1200, round(1200*h/w)), Image.LANCZOS); x = np.asarray(im, 'f')/255; spar(x, f'bib-bad-{lt}', 93); V.append(Image.fromarray((x*255).astype('uint8')))
    for jz, o in () if arg.get('satz') == 'bad' else (('sommer', 'S2'), ('winter', 'W2'), ('advent', 'W2')):
        for lt, g in (MO['winter' if jz == 'advent' else jz]).items():
            if jz == 'advent' and lt != 'nacht': continue
            p = {k: f'{D}{o}/{"nacht" if lt == "nacht" else "tag"}-{k}.exr' for k in g}; f = [k for k in p if not os.path.exists(p[k])]
            if f: print('fehlt', jz, lt, f); continue
            c = 0
            for k in g: a = rgba(p[k]); c = c+a[..., :3]*np.array(g[k], 'f'); al = a[..., 3:4].clip(0, 1)
            k_ = al.shape[1]/1.6; auf = round(.95*k_)-al.shape[0]; c = np.pad(c, ((auf, 0), (0, 0), (0, 0))); al = np.pad(al, ((auf, 0), (0, 0), (0, 0)))      # Himmel bis .78 über dem Horizont
            h, w = c.shape[:2]; y = np.linspace(0, 1, h)[:, None, None]; hor = .82; a_, b_, c_ = (np.array(v) for v in HI[lt]); t = np.clip(y/hor, 0, 1); hi = np.where(t < .55, a_+(b_-a_)*(t/.55), b_+(c_-b_)*((t-.55)/.45)**1.3)
            # Wolken: weiches Rauschen, gegen den Horizont gestaucht
            wo = np.zeros((h, w), 'f'); r2 = np.random.default_rng(11 if jz == 'sommer' else 23)
            for kx, ky, st in ((5, 7, .5), (11, 16, .28), (24, 33, .16)): q = Image.fromarray(r2.random((ky, kx)).astype('f')).resize((w, h), Image.BICUBIC); wo += np.asarray(q)*st
            wo = np.clip((wo-.47)/.26, 0, 1)[..., None]**1.25*np.clip(1.15-t*.55, 0, 1); wf = {'morgen': (1.25, .98, .86), 'tag': (1.05, 1.06, 1.08), 'abend': (1.45, .70, .42), 'nacht': (.026, .028, .045)}[lt]; hi = hi+(np.array(wf)-hi)*wo*(.55 if lt != 'nacht' else .5)
            x = c+hi*(1-al)
            def scheibe(px, py, rr, f): yy, xx = np.mgrid[max(0, int(py-rr-3)):min(h, int(py+rr+4)), max(0, int(px-rr-3)):min(w, int(px+rr+4))]; x[yy, xx] += (np.clip(rr-np.hypot(xx-px, yy-py)+.5, 0, 1)[..., None]*np.array(f))*(np.where(al[yy, xx] > .5, 0, 1) if f[2] > f[0] else 1)
            if lt == 'nacht':
                r3 = np.random.default_rng(8)
                for q in range(150): a = r3.random()**3; scheibe(r3.random()*w, r3.random()**1.25*h*.72, 1.3+1.6*a, (.020+.10*a, .024+.11*a, .034+.13*a))
                if jz == 'advent':      # Tanne vor der Halle (33.5, 55), 13 hoch: Lichter als unscharfe Scheiben
                    ya = math.radians(80); f_ = (math.cos(ya), math.sin(ya))
                    for q in range(44):
                        v = (q+.5)/44; zz, ra, wi = 1.6+10.6*v, 3.1*(1-v)**.9+.12, q*2.399; X_, Y_ = 33.5+ra*math.cos(wi), 55+49+ra*math.sin(wi)
                        if math.sin(wi) > .55 and v < .9: continue
                        t_ = X_*f_[0]+Y_*f_[1]; scheibe(((X_*f_[1]-Y_*f_[0])/t_+.86)*k_, h-((zz-3.0)/t_+.17)*k_, 4.6, (.62, .34, .105))
                    t_ = 33.5*f_[0]+104*f_[1]; scheibe(((33.5*f_[1]-104*f_[0])/t_+.86)*k_, h-((13.2-3)/t_+.17)*k_, 7.5, (1.3, .86, .36))
                g_ = np.clip(x-.9, 0, 6); s_ = 0
                for sg, st in ((14, .30), (46, .22), (120, .10)): s_ = s_+np.stack([np.asarray(Image.fromarray(g_[..., i].astype('f')).resize((w//4, h//4), Image.BOX).filter(ImageFilter.BoxBlur(1)).resize((w, h), Image.BICUBIC)) if 0 else weich(g_[..., i], sg) for i in range(3)], 2)*st
                x = x+s_
            im = Image.fromarray((ton(x).clip(0, 1)*255).astype('uint8'))
            x = np.asarray(im.filter(ImageFilter.GaussianBlur(w/1000*1.3)), 'f')/255; spar(x, f'bib-{jz}-{lt}', 93); V.append(Image.fromarray((x*255).astype('uint8')))
    if 'vor' in arg and V:
        w, h = V[0].size; o = Image.new('RGB', (4*(w//2+6), -(-len(V)//4)*(h//2+6)), (255, 0, 255))
        for k, i in enumerate(V): o.paste(i.resize((w//2, h//2)), ((k % 4)*(w//2+6), (k//4)*(h//2+6)))
        o.save(arg['vor']); print(o.size)
