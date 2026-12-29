import numpy as np, sys
from PIL import Image, ImageDraw
G = np.load('/home/user/render/karte/geo.npz'); H, B, U = float(G['hoch']), float(G['breit']), float(G['unten']); L = np.array([-.5, -.62, .6]); L /= np.linalg.norm(L)
def bild(v, S=1):
    n = G['nor_' + v][..., :3]; a = G['nor_' + v][..., 3]; l = L.copy(); 
    if v == 'h': l = l * [-1, -1, 1]
    d = np.clip((n * l).sum(-1), 0, 1) * .75 + .22; d *= G['ao_' + v][..., 0] ** .8; c = d ** .8 * a + (1 - a) * 1.; return Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).convert('RGB')
for v in 'vh':
    im = bild(v); w, h = im.size; d = ImageDraw.Draw(im); k = h / H
    for i in range(-5, 6): x = w / 2 + i * .1 * k; d.line((x, 0, x, h), fill=(220, 60, 60) if i == 0 else (120, 160, 230), width=1); d.text((x + 2, 2), f'{i*.1:.1f}', fill=(200, 0, 0))
    for i in range(0, 19): y = h - (i * .1 - U) * k; d.line((0, y, w, y), fill=(120, 160, 230), width=1); d.text((2, y - 11), f'{i*.1:.1f}', fill=(200, 0, 0))
    im.save(f'/home/user/render/karte/ref-{v}.png'); print(im.size)
