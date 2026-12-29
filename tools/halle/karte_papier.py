# Papier der Wandkarte: gealterter, leinenkaschierter Karton. b/papier.webp
import numpy as np, cv2
rng = np.random.default_rng(11); W, H = 1320, 990
def n(z, a=1.): q = rng.standard_normal((H // z + 4, W // z + 4)).astype('float32'); return cv2.resize(q, (W + 3 * z, H + 3 * z), interpolation=cv2.INTER_CUBIC)[z:H + z, z:W + z] * a
wolken = sum(n(z, a) for z, a in ((300, .5), (140, .32), (64, .2), (30, .13), (14, .09))); wolken /= wolken.std()
fas = cv2.GaussianBlur(rng.standard_normal((H, W)).astype('float32'), (0, 0), sigmaX=5, sigmaY=.6); fas += cv2.GaussianBlur(rng.standard_normal((H, W)).astype('float32'), (0, 0), sigmaX=.6, sigmaY=5); fas /= fas.std(); korn = cv2.GaussianBlur(rng.standard_normal((H, W)).astype('float32'), (0, 0), .8); korn /= korn.std()
y, x = np.mgrid[0:H, 0:W].astype('float32'); d = np.minimum.reduce([x, W - 1 - x, y, H - 1 - y]) + wolken * 7; rand = np.exp(-np.clip(d, 0, None) / 46.); rand2 = np.exp(-np.clip(d, 0, None) / 9.)
roll = cv2.GaussianBlur(rng.standard_normal((H, 1)).astype('float32'), (0, 0), sigmaX=1, sigmaY=9); roll = roll / roll.std() * np.exp(-np.minimum(y[:, :1], H - y[:, :1]) / 210.)
hell = 1 + wolken * .011 + fas * .0075 + korn * .006 + roll * .014 - rand * .075 - rand2 * .07
flecken = np.zeros((H, W), 'float32')
for _ in range(44): cx, cy, q = rng.uniform(0, W), rng.uniform(0, H), rng.gamma(1.6, 2.0) + 1.; flecken = np.maximum(flecken, np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * q * q))) * rng.uniform(.10, .38))
c = np.stack([np.full((H, W), v, 'float32') for v in (.945, .902, .806)], -1) * hell[..., None]; gelb = np.clip(rand * .55 + np.clip(wolken, 0, 3) * .06 + flecken * .8, 0, 1)[..., None]; c = c * (1 - gelb) + c * np.array([.965, .895, .74], 'float32') * gelb
im = (np.clip(c, 0, 1) * 255 + rng.uniform(-.5, .5, c.shape)).round().clip(0, 255).astype('uint8'); cv2.imwrite('/home/user/render/karte/papier.png', im[..., ::-1]); print(im.mean((0, 1)))
