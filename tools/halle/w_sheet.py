"""w_sheet.py ziel spalten bild=belichtung:datei*gewicht[*r/g/b]+datei… : mehrere Mischungen als Bogen"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from mix import *
out,cols=sys.argv[1],int(sys.argv[2]); ims=[]
for a in sys.argv[3:]:
    ex,r=a.split(':',1); c=0
    for q in r.split('+'):
        z=q.split('*'); w=float(z[1]) if len(z)>1 else 1; w=np.array([float(v) for v in z[2].split('/')])*w if len(z)>2 else w; c=c+np.maximum(load('/home/user/render/wt/'+z[0]+'.exr'),0)*w
    c=bloom(c,a=(.04,.04,.03,.03)); ims.append(Image.fromarray((aces(np.maximum(c*float(ex),0))**(1/2.2)*255+.5).astype('uint8')))
w,h=ims[0].size; rows=-(-len(ims)//cols); S=Image.new('RGB',(cols*(w+8),rows*(h+8)),(60,60,60))
for i,m in enumerate(ims): S.paste(m,((i%cols)*(w+8),(i//cols)*(h+8)))
S.save('/home/user/render/wt/'+out); print(out,S.size)
