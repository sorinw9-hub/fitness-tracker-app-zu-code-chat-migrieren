# bad_prev.py ORDNER out.png nacht|tag gewichte (g=w,...) ex=  : Lagen grob gemischt (nur Sichtprüfung)
import sys, os; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, numpy as np
from PIL import Image
src='/home/user/render/'+sys.argv[1]; f=sys.argv[3]; ex=1.; W={}
for a in sys.argv[4:]:
    k,v=a.split('=');
    if k=='ex': ex=float(v)
    else: W[k]=[float(x) for x in v.split(',')]
S=0
for g,w in W.items():
    im=bpy.data.images.load(f'{src}/{f}-{g}.exr'); im.colorspace_settings.name='Non-Color'; w_,h=im.size; a=np.empty(w_*h*im.channels,'f'); im.pixels.foreach_get(a); a=a.reshape(h,w_,-1)[::-1,:,:3]; bo=a[int(h*.45):int(h*.9)].max(-1); print(g,'p50 %.4f p96 %.4f max %.2f'%(np.percentile(bo,50),np.percentile(bo,96),a.max())); S=S+a*np.array(w if len(w)==3 else w*3)
x=S*ex; x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2); Image.fromarray((x*255).astype('uint8')).save(sys.argv[2]); print(x.shape)
