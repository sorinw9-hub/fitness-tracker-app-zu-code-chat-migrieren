# Nahtlose Putzkachel für Rekordwand und Wandkarte: b/putz-tag.webp und b/putz-nacht.webp
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import numpy as np, sys
from PIL import Image
N = 640; rng = np.random.default_rng(5); fx = np.fft.fftfreq(N)[None] * N; fy = np.fft.fftfreq(N)[:, None] * N
def feld(f): q = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * f).real; return (q - q.mean()) / q.std()
r = np.hypot(fx, fy) + 1e-6
wolke = feld(np.where(r > .5, r ** -1.9, 0) * np.exp(-(r / 22) ** 2)); mittel = feld(r ** -1.1 * np.exp(-(r / 70) ** 2) * (r > 5)); korn = feld(np.exp(-((r - 190) / 80) ** 2))
def kelle(w, n): c, s = np.cos(w), np.sin(w); u, v = fx * c + fy * s, -fx * s + fy * c; return feld(np.exp(-(u / 5.) ** 2 - ((np.abs(v) - 26) / 17) ** 2)) * np.clip(feld(np.where(r > .5, r ** -1.4, 0) * np.exp(-(r / 7) ** 2)) + n, 0, 2)
h = mittel * 1.0 + kelle(.35, .1) * .75 + kelle(-.5, -.1) * .6 + kelle(1.2, -.3) * .5
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); licht = -(gx * .6 + gy * .8); licht /= licht.std()
d = wolke * .030 + licht * .0105 + korn * .008
# feine Haarrisse und Poren
por = np.zeros((N, N)); 
for _ in range(90): y, x, q = rng.integers(0, N), rng.integers(0, N), rng.uniform(.5, 1.3); yy = (np.arange(N) - y + N // 2) % N - N // 2; xx = (np.arange(N) - x + N // 2) % N - N // 2; e = np.exp(-(yy[:, None] ** 2 + xx[None] ** 2) / (2 * q * q)); por += e * rng.uniform(.05, .20) - np.roll(np.roll(e, 1, 0), 1, 1) * .05
d -= por; import os
for n, c, z in (('tag', (230, 221, 204), 1.0), ('nacht', (38, 32, 28), 2.3)):
    f = np.exp(d * z)[..., None]; im = np.array(c, float)[None, None] * f + rng.uniform(-.5, .5, (N, N, 1)); I = Image.fromarray(im.round().clip(0, 255).astype('uint8')); I.save(f'/home/user/render/karte/putz-{n}.png'); q = f'{APP}/b/putz-{n}.webp'; I.save(q, quality={'tag': 74, 'nacht': 84}[n], method=6); print(n, os.path.getsize(q), im.std())
