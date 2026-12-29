import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, numpy as np, os, glob
from PIL import Image, ImageFilter
from air import *
from lib import load
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def bloom(c,s=(3,8,22,50),a=(.10,.07,.05,.04)):
    o=c.copy(); hi=np.maximum(c-1.0,0); hi=np.minimum(hi,14)
    for r,k in zip(s,a):
        ch=[]
        for i in range(3):
            im=Image.fromarray(hi[...,i].astype('f'),'F'); f=max(1,r//4); sm=im.resize((max(1,im.width//f),max(1,im.height//f)),Image.BOX); g=np.array(sm); n=int(3*r/f)+1; kx=np.exp(-.5*(np.arange(-n,n+1)/(r/f))**2); kx/=kx.sum()
            g=np.apply_along_axis(lambda m:np.convolve(np.pad(m,n,'edge'),kx,'valid'),0,g); g=np.apply_along_axis(lambda m:np.convolve(np.pad(m,n,'edge'),kx,'valid'),1,g); ch.append(np.array(Image.fromarray(g.astype('f'),'F').resize((c.shape[1],c.shape[0]),Image.BICUBIC)))
        o+=np.stack(ch,-1)*k
    return o
def save(c,p,ex=1.): Image.fromarray((aces(np.maximum(c*ex,0))**(1/2.2)*255+.5).astype('uint8')).save(p)
