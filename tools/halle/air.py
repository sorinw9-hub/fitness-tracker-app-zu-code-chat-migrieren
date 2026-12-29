"""Luft: Lichtschächte (Sonne/Mond durch die Fenster) und Lampenkegel, entlang der Sehstrahlen aufsummiert. Reines numpy, rauschfrei."""
import numpy as np, math
HY1=8.5; WX=[-10.8,-7.2,-3.6,0.0,3.6,7.2]; WR=1.15; SILL=1.75; SPR=4.55; ZF=-.07; HX0=-14.; HX1=10.; HZ=7.
def cam(t,yaw,d,ox):
    U=.225; y=math.radians(yaw); E=np.array([ox+U*(t[0]+d*math.cos(y)), -U*(t[2]+d*math.sin(y)), (t[1]+1)*U],'f'); F=np.array([-math.cos(y),math.sin(y),0],'f'); R=np.array([F[1],-F[0],0],'f'); return E,F,R
def rays(c,x,y,W):
    H=int(W*(y[1]-y[0])/(x[1]-x[0])); u=np.linspace(x[0],x[1],W,dtype='f'); v=np.linspace(y[1],y[0],H,dtype='f'); u,v=np.meshgrid(u,v); E,F,R=c
    D=F[None,None]+R[None,None]*u[...,None]; D[...,2]=v; L=np.linalg.norm(D,axis=-1,keepdims=True); D/=L; return E,D,H
def tmax(E,D):
    t=np.full(D.shape[:2],60,'f')
    with np.errstate(divide='ignore',invalid='ignore'):
        for a,lo,hi in ((0,HX0,HX1),(1,-9.,HY1),(2,ZF,HZ+1.4)):
            k=np.where(D[...,a]>0,(hi-E[a])/D[...,a],(lo-E[a])/D[...,a]); t=np.minimum(t,np.where(np.abs(D[...,a])<1e-6,60,k))
    return t
def inwin(x,z,s):
    o=np.zeros_like(x)
    for c in WX:
        dx=np.abs(x-c); top=SPR+np.sqrt(np.maximum(0,WR**2-dx**2)); a=np.clip((WR-dx)/s+.5,0,1)*np.clip((top-z)/s+.5,0,1)*np.clip((z-SILL)/s+.5,0,1); m=1-.55*np.clip(1-np.abs(((x-c+WR)%(WR/2))-0)/.05,0,1); o=np.maximum(o,a)
    return o
def sunshaft(c,x,y,W,s,N=150,seed=1,soft=.05):
    """s: Lichtrichtung (sx,-1,-sz)"""
    E,D,H=rays(c,x,y,W); T=tmax(E,D); rg=np.random.default_rng(seed); j=rg.random(T.shape,dtype='f'); A=np.zeros(T.shape,'f'); cosq=-(D@np.array(s,'f'))/np.linalg.norm(s); ph=.35+.65*((1-.45**2)/(1+.45**2-2*.45*np.clip(cosq,-1,1))**1.5)*.35
    for k in range(N):
        t=T*((k+j)/N)**1.25; w=T*1.25*((k+j)/N)**.25/N; P=E+D*t[...,None]; q=HY1+.05-P[...,1]; g=inwin(P[...,0]-s[0]*q,P[...,2]-s[2]*q,soft+.004*q); q2=q+.42; g*=inwin(P[...,0]-s[0]*q2,P[...,2]-s[2]*q2,soft+.004*q2)
        A+=g*w*np.exp(-t*.02)*(1-.35*np.clip((P[...,2]-2)/5,0,1))
    return A*ph
def cone(c,x,y,W,L,ang=1.05,N=90,seed=2,eps=.05):
    E,D,H=rays(c,x,y,W); T=tmax(E,D); L=np.array(L,'f'); oc=E-L; b=-(D@oc); h2=(oc@oc)-b*b; h=np.sqrt(np.maximum(h2,1e-4)); a0=np.arctan2(-b,h); a1=np.arctan2(T-b,h); A=np.zeros(T.shape,'f'); rg=np.random.default_rng(seed); j=rg.random(T.shape,dtype='f')
    for k in range(N):
        a=a0+(a1-a0)*(k+j)/N; t=b+h*np.tan(a); P=E+D*t[...,None]-L; r=np.linalg.norm(P,axis=-1); ct=-P[...,2]/np.maximum(r,1e-4); th=np.arccos(np.clip(ct,-1,1)); I=np.clip((ang-th)/.22,0,1); I=I*I*(3-2*I); A+=I*(a1-a0)/N*np.clip(r/.12,0,1)**2
    return A/h
