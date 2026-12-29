"""Vorschau: ./wr.sh stopp_prev.py ziel.png teil…   legt die freigestellten Teile auf Grün"""
import sys
from lib import *
import numpy as np
from PIL import Image
def ton(x): x = 1-np.exp(-np.maximum(x, 0)*1.25); return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055).astype('f')
L = []
for p in sys.argv[2:]:
    im = bpy.data.images.load('/home/user/render/'+p+'.exr'); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]
    al = a[..., 3:4]; c = ton(a[..., :3]/al.clip(1e-4, 1)); L.append(Image.fromarray(((c*al+(1-al)*np.array((.12, .28, .22), 'f')).clip(0, 1)*255).astype('uint8')))
W = sum(i.width+8 for i in L); H = max(i.height for i in L); o = Image.new('RGB', (W, H), (255, 0, 255)); x = 0
for i in L: o.paste(i, (x, 0)); x += i.width+8
o.save(sys.argv[1]); print(o.size)
