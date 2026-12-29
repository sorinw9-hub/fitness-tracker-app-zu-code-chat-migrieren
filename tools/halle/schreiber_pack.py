# packt Wagen, Stange und Fensterrahmen des Gewichtsschreibers nach b/sr-*.webp
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import cv2, numpy as np, os
from PIL import Image
D = '/home/user/render/schreiber/'; Z = APP+'/b/'
def l(n): a = cv2.imread(D + n + '.png', -1).astype('float32') / 65535; return a[..., [2, 1, 0, 3]]
def klein(a, w, h): p = a.copy(); p[..., :3] *= p[..., 3:]; p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:], 1e-4); return p
def sp(a, n, q): im = Image.fromarray((a.clip(0, 1) * 255 + .5).astype('uint8'), 'RGBA'); im.save(Z + n + '.webp', quality=q, method=6, alpha_quality=95); print(n, im.size, os.path.getsize(Z + n + '.webp'))
for L in ('tag', 'nacht'):
    sp(klein(l(f'wagen-{L}'), 420, 202), f'sr-wagen-{L}', 88)
    a = l(f'stange-{L}'); m = a.mean(0, keepdims=True); m = cv2.resize(np.repeat(m, 8, 0), (24, 8), interpolation=cv2.INTER_AREA); sp(m, f'sr-stange-{L}', 92)
    # Rahmen: 420 x 280 mm, Eckfeld 28 mm -> 60 px
    f = l(f'fenster-{L}'); k = 60 / .028 / 2400; sp(klein(f, round(f.shape[1] * k), round(f.shape[0] * k)), f'sr-fenster-{L}', 88)
    if os.path.exists(D + f'schild-{L}.png'): sp(klein(l(f'schild-{L}'), 400, 100), f'sr-schild-{L}', 86)
