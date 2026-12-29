# Abrieb der Scheiben: R = Magnesia/Schlieren, G = Kratzer, B = feines Korn (768², deckt [-1,1]² der Scheibe ab)
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(7); N=768
def noise(n,seed,oct=6,p=.55):
    r=np.random.default_rng(seed); o=np.zeros((N,N)); a=1; s=0
    for i in range(oct):
        k=min(n*2**i,N); im=Image.fromarray(r.random((k,k)).astype('f4'),'F').resize((N,N),Image.BICUBIC); o+=a*np.asarray(im); s+=a; a*=p
    return o/s
y,x=np.mgrid[0:N,0:N]; u=(x+.5)/N*2-1; v=1-(y+.5)/N*2; r=np.hypot(u,v); an=np.arctan2(v,u)
# --- Handabdrücke und Wischer aus Magnesia: viele kurze, weiche, parallele Striche, durch Korn aufgebrochen
S=2; W=N*S; im=Image.new('F',(W,W),0); chalk=np.zeros((N,N),'f4')
def smear(cx,cy,ang,length,width,strength,fingers):
    global chalk
    L=Image.new('L',(W,W),0); d=ImageDraw.Draw(L); dx,dy=np.cos(ang),np.sin(ang); px,py=-dy,dx
    for f in range(fingers):
        o=(f-(fingers-1)/2)*width*1.35; bend=rng.normal(0,.25); st=rng.normal(0,.12)*length; pts=[]
        for t in np.linspace(0,1,24):
            a=ang+bend*t; pts.append((W/2*(1+cx+dx*(t*length+st)+px*(o+bend*t*t*length*.35)),W/2*(1-(cy+dy*(t*length+st)+py*(o+bend*t*t*length*.35)))))
        for i in range(23):
            t=i/23; w=width*W/2*(.55+.45*np.sin(np.pi*min(1,t*1.25+.12))); d.line([pts[i],pts[i+1]],fill=int(255*(1-t)**.7),width=max(1,int(w)))
    a=np.asarray(L.resize((N,N),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2)),dtype='f4')/255
    chalk=np.maximum(chalk,a*strength)
for i in range(9):
    a=rng.uniform(0,2*np.pi); q=rng.uniform(.62,.93); smear(q*np.cos(a),q*np.sin(a),a+np.pi/2*rng.choice([-1,1])+rng.normal(0,.5),rng.uniform(.16,.42),rng.uniform(.045,.075),rng.uniform(.35,.95),rng.integers(1,5))
g=noise(180,3,3,.7); g2=noise(48,4,5,.6); st=noise(12,9,5,.6)
brk=np.clip((g*.55+g2*.45-.40)*5.2,0,1)              # Kreide haftet nur auf der Körnung
C=chalk*brk
# feiner Staubschleier außen und an der Innenkante
C=np.maximum(C,np.clip((st-.46)*3.2,0,1)*brk*(np.exp(-((r-.985)/.045)**2)*.75+np.exp(-((r-.70)/.028)**2)*.40))
C=np.maximum(C,np.clip((noise(7,21,6,.62)-.57)*3.4,0,1)*np.clip((g-.42)*4,0,1)*.40)
# --- Kratzer: kurze Bögen, viele fein, wenige kräftig; am Rand umlaufende Schrammen
K=Image.new('L',(N*4,N*4),0); d=ImageDraw.Draw(K); Q=N*4
for i in range(420):
    cx,cy=rng.uniform(-1,1,2); a=rng.uniform(0,np.pi*2); l=rng.exponential(.10)+.015; b=rng.normal(0,.6); s=int(255*np.clip(rng.exponential(.28),.06,1)); p=[]
    for t in np.linspace(0,1,10): aa=a+b*t; p.append((Q/2*(1+cx+np.cos(aa)*l*t),Q/2*(1-cy-np.sin(aa)*l*t)))
    d.line(p,fill=s,width=int(rng.choice([1,2,2,3])))
for i in range(130):
    q=rng.uniform(.90,1.0) if rng.random()<.8 else rng.uniform(.70,.9); a=rng.uniform(0,360); l=rng.exponential(9)+2; s=int(255*np.clip(rng.exponential(.35),.08,1)); R=q*Q/2
    d.arc([Q/2-R,Q/2-R,Q/2+R,Q/2+R],a,a+l,fill=s,width=int(rng.choice([1,2,3,4])))
G=np.asarray(K.resize((N,N),Image.LANCZOS),dtype='f4')/255
# Absplitterungen an der Außenkante
ch=np.clip((noise(110,31,3,.6)-.60-.9*np.clip(.988-r,0,1)*6)*14,0,1)*(r>.93); G=np.maximum(G,ch*.9)
B=np.clip((noise(300,41,2,.8)-.5)*1.9+.5,0,1)
out=np.stack([C,G,B],-1); out=(np.clip(out,0,1)*255+.5).astype('uint8')
Image.fromarray(out).save('/home/user/render/t_scuff/abrieb.png')
for i,n in enumerate('RGB'): Image.fromarray(out[...,i]).save(f'/home/user/render/t_scuff/{n}.png')
o=out.copy(); o[...,2]=128
Image.fromarray(o).save(APP+'/b/abrieb.webp',quality=int(sys.argv[1]) if len(sys.argv)>1 else 72,method=6)
import os; print(os.path.getsize(APP+'/b/abrieb.webp')//1024,'KB')
