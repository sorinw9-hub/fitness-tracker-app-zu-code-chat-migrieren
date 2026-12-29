import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
sys.argv=['x']; import waage as K, air, math, numpy as np
from PIL import Image
g=math.radians(K.GAM); E=np.array([K.P[0]+K.DIST*math.cos(g),K.P[1]+K.DIST*math.sin(g),K.P[2]+K.DZ],'f'); F=np.array([-math.cos(g),-math.sin(g),0],'f'); R=np.array([F[1],-F[0],0],'f'); cy=-K.DZ/K.DIST; b=K.BOX; X=(b[0],b[1]); Y=(cy+b[2],cy+b[3]); c=(E,F,R); W=230
o=[]
for d in ((-.25,-1,-.42),(-.72,-1,-.30),(.54,-1,-.27)): a=air.sunshaft(c,X,Y,W,d,N=160); print('sonne',a.min().round(2),a.mean().round(2),a.max().round(2)); o.append(a/a.max())
bb=math.radians(K.BETA); LA=(K.P[0]+K.LP[0]*math.cos(bb)-K.LP[1]*math.sin(bb),K.P[1]+K.LP[0]*math.sin(bb)+K.LP[1]*math.cos(bb),K.P[2]+K.LP[2]-.17)
a=air.cone(c,X,Y,W,LA,ang=1.0); print('L1',a.min().round(2),a.mean().round(2),np.percentile(a,99).round(2)); o.append(np.clip(a/np.percentile(a,99.5),0,1))
a=sum(air.cone(c,X,Y,W,(x,y,3.85),ang=1.05) for x,y in ((0,4.9),(0,-.3),(-3.6,4.9),(-3.6,-.3),(-7.2,-.3),(-3.6,-5.4),(-7.2,4.9),(-10.8,-.3))); print('L2',a.min().round(2),a.mean().round(2),np.percentile(a,99).round(2)); o.append(np.clip(a/np.percentile(a,99.5),0,1))
Image.fromarray((np.hstack(o)*255).astype('uint8')).save('/home/user/render/wt/luft.png')
