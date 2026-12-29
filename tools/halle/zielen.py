# sucht den Zielpunkt, bei dem die Bahn (oder das Becken) mittig im Feld 640×260 sitzt: zielen.py bahn|pool Cx,Cy,Cz Breite mitteX untenY
import sys, math
import numpy as np
art,C,W,mx,uy=sys.argv[1],np.array([float(v) for v in sys.argv[2].split(',')]),float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5])
def rim(r,n=60):
    p=[(36+r*math.sin(t),-r*math.cos(t)) for t in [math.pi*k/n for k in range(n+1)]]; return p+[(-x,-y) for x,y in p]
P=np.array([(x,y,0) for x,y in rim(37.3)]) if art=='bahn' else np.array([(x,y,.28) for x in (-12.9,12.9) for y in (-5.4,5.4)])
def proj(T,fov):
    f=T-C; f/=np.linalg.norm(f); r=np.cross(f,(0,0,1)); r/=np.linalg.norm(r); u=np.cross(r,f); k=320/math.tan(fov/2); v=P-C; w=v@f; return np.stack([320+v@r/w*k,130-v@u/w*k],1)
T=np.array([0.,0.,0.]); fov=1.1
for _ in range(400):
    q=proj(T,fov); x0,x1,y1=q[:,0].min(),q[:,0].max(),q[:,1].max(); y0=q[:,1].min()
    k=320/math.tan(fov/2); d=np.linalg.norm(T-C); f=(T-C)/d; r=np.cross(f,(0,0,1)); r/=np.linalg.norm(r); u=np.cross(r,f)
    T=T+r*((x0+x1)/2-mx)/k*d*.5-u*(y1-uy)/k*d*.5; k*=((W/(x1-x0))**.5); fov=2*math.atan(320/k)
f=T-C; f/=np.linalg.norm(f); hz=130-(np.dot(np.array([f[0],f[1],0])/math.hypot(f[0],f[1]),np.cross(np.cross(f,(0,0,1))/np.linalg.norm(np.cross(f,(0,0,1))),f))/np.dot(np.array([f[0],f[1],0])/math.hypot(f[0],f[1]),f))*320/math.tan(fov/2)
print('ziel=%.2f,%.2f,%.2f fov=%.4f'%(*T,fov),'| x %.0f…%.0f y %.0f…%.0f Horizont %.0f'%(x0,x1,y0,y1,hz))
