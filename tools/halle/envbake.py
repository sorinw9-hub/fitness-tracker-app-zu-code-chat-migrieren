"""Rundumbilder -> vorgefilterte Reflexionsstufen (GGX) im Atlas + Kugelfunktionen (SH) für diffuses Licht. Richtung in Bühnenkoordinaten."""
import sys,os,json; sys.path.insert(0, __file__.rsplit('/', 1)[0]); import bpy, numpy as np, math
from PIL import Image
from lib import load
LV=[(256,128,.10),(128,64,.22),(64,32,.38),(32,16,.56),(16,8,.80)]; PAD=2
def dirs(w,h):
    lam=(np.arange(w)+.5)/w*2*np.pi-np.pi; phi=np.pi/2-(np.arange(h)+.5)/h*np.pi; l,p=np.meshgrid(lam,phi); return np.stack([np.sin(l)*np.cos(p),np.sin(p),-np.cos(l)*np.cos(p)],-1).astype('f')
def mips(a):
    m=[a]
    while m[-1].shape[0]>4: b=m[-1]; m.append((b[::2,::2]+b[1::2,::2]+b[::2,1::2]+b[1::2,1::2])/4)
    return m
def look(M,d,lod):
    out=0; L0=np.clip(np.floor(lod).astype(int),0,len(M)-1)
    lam=np.arctan2(d[...,0],-d[...,2]); phi=np.arcsin(np.clip(d[...,1],-1,1)); r=np.zeros(d.shape,'f')
    for k in np.unique(L0):
        m=M[k]; h,w=m.shape[:2]; s=L0==k; u=(lam[s]/(2*np.pi)+.5)*w-.5; v=(.5-phi[s]/np.pi)*h-.5; x0=np.floor(u).astype(int); y0=np.floor(v).astype(int); fx=(u-x0)[...,None]; fy=(v-y0)[...,None]; X=lambda i:i%w; Y=lambda j:np.clip(j,0,h-1)
        r[s]=(m[Y(y0),X(x0)]*(1-fx)+m[Y(y0),X(x0+1)]*fx)*(1-fy)+(m[Y(y0+1),X(x0)]*(1-fx)+m[Y(y0+1),X(x0+1)]*fx)*fy
    return r
def prefilter(env,w,h,ro,N=384):
    M=mips(env); R=dirs(w,h); a=ro*ro; i=np.arange(N); u1=(i+.5)/N; u2=(i*0.61803398875)%1; ct=np.sqrt((1-u1)/(1+(a*a-1)*u1)); st=np.sqrt(1-ct*ct); ph=2*np.pi*u2; H=np.stack([st*np.cos(ph),st*np.sin(ph),ct],-1)
    up=np.where(np.abs(R[...,1:2])<.99,np.array([0,1,0],'f'),np.array([1,0,0],'f')); T=np.cross(up,R); T/=np.linalg.norm(T,axis=-1,keepdims=True); B=np.cross(R,T); acc=0; W=0; eh,ew=env.shape[:2]
    for k in range(N):
        h_=T*H[k,0]+B*H[k,1]+R*H[k,2]; L=2*ct[k]*h_-R; nl=np.maximum((L*R).sum(-1),0); D=a*a/(np.pi*(ct[k]**2*(a*a-1)+1)**2); pdf=D/4; om=1/(N*pdf); op=4*np.pi/(ew*eh); lod=max(0,.5*math.log2(om/op)+1.0)
        acc=acc+look(M,L,np.full(nl.shape,lod))*nl[...,None]; W=W+nl
    return acc/np.maximum(W,1e-4)[...,None]
def sh(env,clamp):
    h,w=env.shape[:2]; d=dirs(w,h); e=np.minimum(env,clamp); om=(2*np.pi/w)*(np.pi/h)*np.sqrt(np.maximum(0,1-d[...,1]**2)); x,y,z=d[...,0],d[...,1],d[...,2]
    Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]; A=[math.pi]+[2*math.pi/3]*3+[math.pi/4]*5
    return [[float((e[...,c]*b*om).sum()*a/math.pi) for c in range(3)] for a,b in zip(A,Y)]
def atlas(env):
    out=np.zeros((256+PAD*4,256+PAD*2,3),'f'); y=0; x=0; pos=[]
    for n,(w,h,ro) in enumerate(LV):
        p=prefilter(env,w,h,ro); q=np.concatenate([p[:,-PAD:],p,p[:,:PAD]],1); q=np.concatenate([q[:1].repeat(PAD,0),q,q[-1:].repeat(PAD,0)],0)
        if n==1: x=0; y=128+PAD*2
        out[y:y+h+2*PAD,x:x+w+2*PAD]=q; pos.append((x+PAD,y+PAD,w,h)); x+=w+2*PAD
        if n==0: x=0
    return out,pos
