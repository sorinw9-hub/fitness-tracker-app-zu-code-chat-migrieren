"""Packt die hölzernen Läufer (laufF/l0…l7-<tag|nacht|maske>.npy, linear, vormultipliziert) zu Bögen b/lauf-<tag|nacht|maske>.webp.
python3 -I lauf_pack.py [ziel=…/b/] [nur=tag]   Druckt die Maße (Ausschnitt und Brustlinie je Läufer) für ZF_S in 78-zielfoto.js"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); Z = arg.get('ziel', APP+'/b/'); D = '/home/user/render/laufF/'; nur = arg.get('nur', ''); SP = 4
def ton(x, f): x = 1-np.exp(-np.maximum(x, 0)*f); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)
def lade(n, g): return np.load(f'{D}{n}-{g}.npy').astype('f')
N = ['l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l8']   # l7 (Phase .085) zog einen langen Schuh über den Boden, l8 ersetzt ihn
if arg.get('vorab'): N[7] = 'l7'
# gemeinsamer Ausschnitt, damit alle Läufer auf derselben Grundlinie stehen
al = np.max([lade(n, 'tag')[..., 3] for n in N], 0); ys, xs = np.where(al > .012); y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1; print('Ausschnitt', x0, x1, y0, y1)
S = []
for n in N:
    a = lade(n, 'tag')[y0:y1]; k = np.where((a[..., 3] > .012).any(0))[0]; S.append([int(k.min()), int(k.max())+1])
W = max(b-a for a, b in S)+2*SP; H = y1-y0+2*SP; H += H % 2; W += W % 2
for g, f in (('tag', 1.18), ('nacht', 1.15)):
    if nur and g != nur: continue
    if not all(os.path.exists(f'{D}{n}-{g}.npy') for n in N): print('fehlt noch', g); continue
    B = np.zeros((2*H, 4*W, 4), 'f')
    for i, n in enumerate(N):
        a = lade(n, g)[y0:y1, S[i][0]:S[i][1]]; b_ = a.shape[1]; k = np.where((a[..., 3] > .93).any(0))[0]; r_ = np.ones(b_, 'f')   # Schatten laufen vor dem Bildrand aus
        if b_-k.max() > 8: q = np.clip((b_-1-np.arange(b_))/(b_-k.max()-4), 0, 1); r_ *= q*q*(3-2*q)
        if k.min() > 8: q = np.clip(np.arange(b_)/min(k.min()-4, 46), 0, 1); r_ *= q*q*(3-2*q)
        a = a*r_[None, :, None]; A = a[..., 3:4].clip(0, 1); c = ton(a[..., :3]/A.clip(1e-3, 1), f); q = np.concatenate([c, A], 2); r, s = i//4, i % 4; B[r*H+SP:r*H+SP+q.shape[0], s*W+SP:s*W+SP+q.shape[1]] = q
    im = Image.fromarray((B.clip(0, 1)*255+.5).astype('uint8')); im.save(Z+f'lauf-{g}.webp', quality=int(arg.get('q', 86)), method=6, alpha_quality=88); print(g, im.size, os.path.getsize(Z+f'lauf-{g}.webp')//1024, 'KB')
def maske(n):     # Trikot aus der Maske, Stirnband (eigenes Material) aus dem Bild: hell und farblos oberhalb des Halses
    m = lade(n, 'maske')[..., :3].mean(-1).clip(0, 1); t = lade(n, 'tag'); A = t[..., 3].clip(0, 1); c = ton(t[..., :3]/A[..., None].clip(1e-3, 1), 1.18); mx, mn = c.max(-1), c.min(-1); w = np.clip((mx-.42)/.12, 0, 1)*np.clip((.16-(mx-mn)/np.maximum(mx, .01))/.05, 0, 1)*A; o = np.where((m > .5).any(1))[0].min(); w[o-3:] = 0; return np.maximum(m, w), o-3
if all(os.path.exists(f'{D}{n}-maske.npy') for n in N) and nur in ('', 'maske'):
    B = np.zeros((2*H, 4*W), 'f'); br, bd = [], []
    for i, n in enumerate(N):
        m, o = maske(n); m = m[y0:y1, S[i][0]:S[i][1]]; o -= y0; r, s = i//4, i % 4; B[r*H+SP:r*H+SP+m.shape[0], s*W+SP:s*W+SP+m.shape[1]] = m; bd.append(int(o)+SP)
        z = m > .5; k = np.where(z[o+3:].any(1))[0]+o+3; a, b = k[0], k[-1]; br.append(int(max(np.where(z[q])[0].max() for q in range(int(a+(b-a)*.12), int(a+(b-a)*.75)) if z[q].any()))+1+SP)   # vorderster Punkt des Rumpfs
    im = Image.fromarray((B*255+.5).astype('uint8')); w = Image.merge('RGBA', (*[Image.new('L', im.size, 255)]*3, im)); w.save(Z+'lauf-maske.webp', quality=50, method=6, alpha_quality=90); print('maske', im.size, os.path.getsize(Z+'lauf-maske.webp')//1024, 'KB'); print('brust', br, 'band', bd, 'brust ohne Versatz', [q+S[i][0] for i, q in enumerate(br)])
print('Zelle', W, H, 'Rand', SP, 'Breiten', [b-a for a, b in S], 'Boden', 376-y0+SP)
