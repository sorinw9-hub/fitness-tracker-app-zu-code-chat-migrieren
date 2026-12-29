import sys
from lib import *
import numpy as np
from PIL import Image
def rgba(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, im.channels)[::-1].copy()
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
L = []
for d in sys.argv[2:]:
    a, b = rgba(f'/home/user/render/leine/{d}/tag-sky.exr'), rgba(f'/home/user/render/leine/{d}/tag-sun.exr'); h, w = a.shape[:2]; c = a[..., :3]*np.array((.62, .66, .70))+b[..., :3]*np.array((.95, .86, .72)); al = a[..., 3:4]; y = np.linspace(0, 1, h)[:, None, None]; him = np.array((.28, .48, .82))*(1-y)+np.array((.85, .92, 1.))*y; L.append(Image.fromarray((ton(c+him*(1-al)).clip(0, 1)*255).astype('uint8')))
o = Image.new('RGB', (L[0].width, sum(i.height+8 for i in L)), (255, 0, 255)); y = 0
for i in L: o.paste(i, (0, y)); y += i.height+8
o.save(sys.argv[1]); print(o.size)
