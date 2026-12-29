"""Kacheln des Trainingsbuchs (nahtlos): Papierkorn, Leinen, Stempelflecken. Ausgabe direkt nach trainingslog/b."""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import numpy as np
from PIL import Image
Z=APP+'/b/'; rng=np.random.default_rng(7)
def rausch(n, s0, s1, seed):
    """bandbegrenztes, periodisches Rauschen: Wellenlängen s0..s1 Pixel, Mittel 0, Streuung 1"""
    r=np.random.default_rng(seed).normal(size=(n,n)); f=np.fft.fft2(r); k=np.fft.fftfreq(n); q=np.hypot(*np.meshgrid(k,k)); q[0,0]=1e-9
    m=((q>1/s1)&(q<1/s0)).astype(float); x=np.real(np.fft.ifft2(f*m)); return (x-x.mean())/x.std()
def rgba(l, a, name, q=82, aq=86):
    im=np.dstack([np.repeat(l[...,None],3,2) if l.ndim==2 else l, a[...,None]]); Image.fromarray(np.clip(im,0,255).round().astype('uint8'),'RGBA').save(Z+name,quality=q,alpha_quality=aq,method=6); import os; print(name, os.path.getsize(Z+name))
# Papierkorn: grobe Wolken, feine Fasern; dunkle Stellen schwarz, helle weiß, beides fast durchsichtig
n=320; g=.42*rausch(n,5,14,1)+.62*rausch(n,34,170,2)
fas=np.zeros((n,n))
from PIL import ImageDraw
F=Image.new('L',(n*3,n*3),0); d=ImageDraw.Draw(F)
for _ in range(64):
    x,y=rng.uniform(0,n,2); w=rng.uniform(0,np.pi); L=rng.uniform(8,34); b=rng.uniform(-.9,.9); P=[]
    for t in np.linspace(0,1,9): P.append((x+np.cos(w+b*t)*L*t, y+np.sin(w+b*t)*L*t))
    for ox in (0,n,2*n):
        for oy in (0,n,2*n): d.line([(px+ox,py+oy) for px,py in P],fill=int(rng.uniform(90,230)),width=1)
fas=np.asarray(F,float)[n:2*n,n:2*n]/255; h=g*.9-fas*2.1*np.where(rausch(n,30,120,5)>0,1,-.8)
D=h*3.4
for nm,c in (('tag',(246,238,221)),('nacht',(29,26,24))):
    im=np.clip(np.array(c,float)+D[...,None]*np.array([1,.98,.92] if nm=='tag' else [.8,.78,.75]),0,255).round().astype('uint8'); Image.fromarray(im,'RGB').save(f'{Z}lb-papier-{nm}.webp',quality=90,method=6); import os; print(nm,os.path.getsize(f'{Z}lb-papier-{nm}.webp'))
# Leinen: Kette und Schuss, ungleich dick, mit Zwischenräumen
n=120; y,x=np.mgrid[0:n,0:n]; T=6; u=x+1.0*rausch(n,16,60,11); v=y+1.0*rausch(n,16,60,12)
i=np.floor(u/T).astype(int); j=np.floor(v/T).astype(int); a=(u/T)%1; b=(v/T)%1; ob=((i+j)%2==0)
s1=np.sin(np.pi*a)*(.55+.45*np.sin(np.pi*b)); s2=np.sin(np.pi*b)*(.55+.45*np.sin(np.pi*a)); H=np.where(ob,s1,s2)
fa=np.random.default_rng(3).uniform(.72,1.22,(200,2)); H=H*np.where(ob,fa[i%20,0],fa[j%20,1])+.10*rausch(n,1.6,4,13)
H=(H-H.mean())/H.std(); A=np.clip(np.abs(H)*42,0,150); rgba(np.where(H>0,255,0).astype(float), A*np.where(H>0,.42,1.), 'lb-leinen.webp', 40, 40)
# Stempelflecken: fehlende Farbe in Papierfarbe (Tag/Nacht), dazu feine Sprenkel
n=176; m=rausch(n,2.6,8,21)*.8+rausch(n,14,60,22)*.75; al=np.clip((m-1.0)/.6,0,1)*235
for nm,c in (('tag',(246,238,220)),('nacht',(29,26,24))):
    rgba(np.ones((n,n,3))*np.array(c,float), np.clip(al,0,240), f'lb-tinte-{nm}.webp', 40, 36)

# Drahtbindung: mittlere Teilung ausschneiden, dreifache Auflösung
for l in ('tag','nacht'):
    a=np.asarray(Image.open(f'/home/user/render/buch/spirale-{l}.png').convert('RGBA'),float); H,W=a.shape[:2]; p=H//3; pm=a.copy(); pm[...,:3]*=a[...,3:]/255
    # gleitend ueber drei Teilungen mitteln, damit die Naht verschwindet
    q=pm[p:2*p]; im=np.zeros((84,192,4)); fy,fx=p/84,W/192
    B=np.stack([np.asarray(Image.fromarray(q[...,k].astype('f'),'F').resize((192,84),Image.LANCZOS)) for k in range(4)],-1); al=np.clip(B[...,3:],0,255); rgb=np.where(al>0,B[...,:3]*255/np.maximum(al,1e-3),0)
    z=f'{Z}lb-draht-{l}.webp'; Image.fromarray(np.clip(np.dstack([rgb,al]),0,255).round().astype('uint8'),'RGBA').save(z,quality=88,alpha_quality=90,method=6); import os; print(z.split('/')[-1],os.path.getsize(z))
