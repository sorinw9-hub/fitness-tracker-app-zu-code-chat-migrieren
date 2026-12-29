import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
import numpy as np
arg=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
day=arg.get('t','day')=='day'; view=arg.get('v','heute'); W=int(arg.get('w',960)); spp=int(arg.get('spp',24)); out=arg.get('o','out/prev.png')
sc=reset(); t0=time.time(); M=build(); clock(M); rings(M); trees(M); world(day); windows_light((.80,.90,1) if day else (.16,.28,.72), 1.0 if day else .05)
if day: light('sun','SUN',(0,0,10),float(arg.get('sun',14)),(1,.86,.66),'sun',rot=None,target=None,soft=.012).rotation_euler=Vector(( float(arg.get('sx',-.42)),-1,-float(arg.get('sz',.60)))).to_track_quat('-Z','Y').to_euler()
barbell(M,[('p0',.058,.225),('p1',.05,.225),('p2',.04,.225)])
OX=.685 if view=='heute' else 0
if view=='heute':
    cam,E=stage_cam((.30,.38,0),42,0,7.0); tx,ty0,ty1=.60,-.27,.42
elif view=='kraft':
    cam,E=stage_cam((0,.55,0),90,0,14.5); tx,ty0,ty1=.55,-.20,.42
cam.location.x+=OX
np_=arg.get('off','')
for g in np_.split(','):
    if g: only([x for x in ('sky','sun','lampA','lampB','lampC') if x not in np_.split(',')])
H=int(W*(ty1-ty0)/(2*tx)); frustum(cam,tx,(ty1-ty0)/2,W,H,float(arg.get('cx',-.14)) if view=='heute' else 0,(ty0+ty1)/2)
d=cam.data.dof; d.use_dof=True; d.focus_distance=float(arg.get('fd',1.5 if view=='heute' else 3.26)); d.aperture_fstop=float(arg.get('f',2.0))
print('build',time.time()-t0)
render(out+'.exr',spp,5)
a=load(out+'.exr'); print('max',a.max(),'mean',a.mean(),'p50',np.percentile(a,50),'p99',np.percentile(a,99))
ex=float(arg.get('ex',1 if day else 1))
c=a*ex
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
from PIL import Image
Image.fromarray((aces(c)**(1/2.2)*255+.5).astype('uint8')).save(out)
