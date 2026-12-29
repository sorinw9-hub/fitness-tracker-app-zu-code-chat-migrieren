# nahtlose Kachel für das Registrierpapier: Fasern und leichte Wolken aus periodischem Rauschen. Schreibt b/streifen.webp
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import numpy as np, os
from PIL import Image
W, H = 640, 480; rng = np.random.default_rng(5); fy, fx = np.meshgrid(np.fft.fftfreq(H), np.fft.fftfreq(W), indexing='ij')
def r(s): g = np.fft.ifft2(np.fft.fft2(rng.standard_normal((H, W))) * s).real; return g / g.std()
f = np.hypot(fx, fy) + 1e-9; wolke = r(np.where(f > 1 / 420, f ** -1.55, 0) * np.exp(-(f / .05) ** 2)); faser = r(np.exp(-(fx * 34) ** 2 - (fy * 4.2) ** 2)) + r(np.exp(-(fx * 4.2) ** 2 - (fy * 30) ** 2)) * .7; korn = r(np.exp(-(f * 3.2) ** 2))
m = 1 + wolke * .0095 + faser * .0062 + korn * .0045; c = np.array([.944, .899, .800])[None, None] * m[..., None]; g = np.clip(wolke, 0, 3)[..., None] * .035; c = c * (1 - g) + c * np.array([.97, .90, .76]) * g
for _ in range(16):
    x, y, q = rng.uniform(0, W), rng.uniform(0, H), rng.gamma(1.4, 1.1) + .7; X = (np.arange(W) - x + W / 2) % W - W / 2; Y = (np.arange(H) - y + H / 2) % H - H / 2; k = np.exp(-(X[None] ** 2 + Y[:, None] ** 2) / (2 * q * q))[..., None] * rng.uniform(.08, .26); c = c * (1 - k) + c * np.array([.80, .66, .46]) * k
Image.fromarray((np.clip(c, 0, 1) * 255 + rng.uniform(-.5, .5, c.shape)).round().clip(0, 255).astype('uint8')).save(APP+'/b/streifen.webp', quality=64, method=6); print(os.path.getsize(APP+'/b/streifen.webp'))
