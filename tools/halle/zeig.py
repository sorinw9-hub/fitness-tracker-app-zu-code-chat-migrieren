"""zeig.py ZIEL.png BREITE bild.exr …  EXR mit Deckkraft auf hellem und dunklem Grund nebeneinander (nur zum Ansehen)"""
import sys, bpy, numpy as np
from PIL import Image
def lade(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, im.channels)[::-1]
z, br, *L = sys.argv[1:]; br = int(br); o = []
for i, p in enumerate(L):
    a = lade(p) if p.endswith('exr') else np.load(p); al = a[..., 3:4] if a.shape[2] > 3 else np.ones_like(a[..., :1]); c = a[..., :3]; g = np.array([.80, .79, .77]) if i % 2 == 0 else np.array([.80, .79, .77]); q = c+(1-al)*g; q = np.where(q <= .0031308, q*12.92, 1.055*np.clip(q, 1e-6, None)**(1/2.4)-.055)
    o.append(Image.fromarray((np.clip(q, 0, 1)*255).astype('u1')))
b = [i.resize((br, round(i.height*br/i.width)), Image.LANCZOS) for i in o]; s = Image.new('RGB', (sum(i.width+8 for i in b), max(i.height for i in b)), (255, 0, 255)); x = 0
for i in b: s.paste(i, (x, 0)); x += i.width+8
s.save(z); print(s.size)
