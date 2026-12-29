"""Renderlagen -> WebP fuer die App: python pack.py env | img=dev|fin [w=1152] | luft=...  Schreibt nach b/ und tools/halle/meta.json"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys,os,json,math; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from PIL import Image,ImageFilter
from envbake import atlas, sh, dirs, load
from air import *
B=next((a[4:] for a in sys.argv if a.startswith('out=')),APP+'/b'); os.makedirs(B,exist_ok=True); MF=HIER+'/meta.json'
meta=json.load(open(MF)) if os.path.exists(MF) else {'img':{},'air':{},'env':{}}
GR={'nacht':('night',['sky','sun','lampA','lampB','lampC']),'tag':('day',['sky','sun','sunM','sunA'])}
def enc(a,name,q=90,M=None,pc=99.98,size=None,sharp=False):
    if M is None: M=float(np.percentile(a.max(-1),pc))
    k=np.maximum(a.max(-1,keepdims=True)/M,1); a=np.clip(a/k,0,None); m=math.log2(1+24*M); v=np.log2(1+24*a)/m
    im=Image.fromarray((np.clip(v,0,1)*255+.5).astype('uint8'))
    if size: im=im.resize(size,Image.LANCZOS)
    p=f'{B}/{name}.webp'; im.save(p,'WEBP',quality=q,method=6); return round(m,4),os.path.getsize(p)
# direktes Licht entfernter Lampen fuer die Umgebung (ihre Spots sind in den Rundumbildern unsichtbar)
def lampsh(g,at):
    P=[]; 
    for x in WX:
        far=x<-6
        for y,pw in ((4.9,.9),(-.3,1.),(-5.4,.7)):
            grp='lampA' if far else ('lampC' if (y==-.3 and x in(0.,3.6)) else 'lampB')
            if grp==g and grp!='lampC': P.append((x,y,3.88,pw))
    out=np.zeros((9,3)); col=np.array([1,.78,.53])
    for x,y,z,pw in P:
        d=np.array([x-at[0],y-at[1],z-at[2]]); r=np.linalg.norm(d); d/=r; ca=d[2]; t=np.clip((ca-.339)/.364,0,1); f=t*t*(3-2*t); E=41.4*pw/r**2*f
        X,Y,Z=d[0],d[2],-d[1] # Buehne: x, y oben, z = -Tiefe
        Yl=[.282095,.488603*Y,.488603*Z,.488603*X,1.092548*X*Y,1.092548*Y*Z,.315392*(3*Z*Z-1),1.092548*X*Z,.546274*(X*X-Y*Y)]; A=[math.pi]+[2*math.pi/3]*3+[math.pi/4]*5
        for i in range(9): out[i]+=E*Yl[i]*A[i]/math.pi*col
    return out
mode=sys.argv[1]; arg=dict(a.split('=') for a in sys.argv[2:] if '=' in a)
if mode=='env':
    for f,(t,gs) in GR.items():
        for g in gs:
            p=f'/home/user/render/pano/heute_{t}_{g}.exr'
            if g=='sun' and t=='day' and not os.path.exists(p): continue
            e=load(p); s=np.array(sh(e,6.0)); s+=lampsh(g,(.9,0,.225)) if g.startswith('lamp') else 0; a,pos=atlas(e); m,n=enc(a,f'env-{f}-{g}',q=94,pc=99.97); meta['env'][f'env-{f}-{g}']={'m':m,'sh':[round(float(v),4) for v in s.ravel()]}; print(f,g,'m',m,n,'B','L0',s[0].round(3), 'pos',pos if g=='sky' and f=='nacht' else '')
elif mode=='img':
    src=arg.get('o','dev'); suf=arg.get('suf','')
    for v in arg.get('v','heute,kraft').split(','):
        for f,(t,gs) in GR.items():
            for g in gs:
                p=f'/home/user/render/{src}/{v}_{t}_{g}.exr'
                if not os.path.exists(p): continue
                a=np.maximum(load(p),0); H,W=a.shape[:2]; w=int(arg.get('w',W)); q=int(arg.get('q',88)); mx={'day':9.,'night':7.}[t] if g!='sky' else {'day':9.,'night':1.2}[t]
                M=min(mx,float(np.percentile(a.max(-1),99.97))); m,n=enc(a,f'{v}-{f}-{g}{suf}',q=q,M=M,size=(w,round(H*w/W)) if w!=W else None); meta['img'][f'{v}-{f}-{g}']=m if not suf else meta['img'].get(f'{v}-{f}-{g}',m); print(v,f,g,(W,H),'M',round(M,2),'m',m,n//1024,'KB')
elif mode=='mini':
    import base64,io
    meta['t']={}; meta['e64']={}
    for v in ('heute','kraft'):
        for f,(t,gs) in GR.items():
            for g in gs+['luft']:
                n=f'{v}-{f}-{g}'
                if g=='luft': im=Image.open(f'{B}/{n}.webp').convert('RGB'); im=im.resize((64,round(im.height*64/im.width)),Image.LANCZOS)
                else:
                    p=next(p for p in (f'/home/user/render/fin/{v}_{t}_{g}.exr',f'/home/user/render/dev/{v}_{t}_{g}.exr') if os.path.exists(p)); a=np.maximum(load(p),0); m=meta['img'][n]; M=(2**m-1)/24; H,W=a.shape[:2]; k=W//96 or 1; a=a[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k,3).mean((1,3)); a=a/np.maximum(a.max(-1,keepdims=True)/M,1); im=Image.fromarray((np.clip(np.log2(1+24*a)/m,0,1)*255+.5).astype('uint8')); im=im.resize((96,round(96*H/W)),Image.LANCZOS)
                b=io.BytesIO(); im.save(b,'WEBP',quality=64,method=6); meta['t'][n]=base64.b64encode(b.getvalue()).decode()
    for n in meta['env']: meta['e64'][n]=base64.b64encode(open(f'{B}/{n}.webp','rb').read()).decode()
    print('mini',sum(len(v) for v in meta['t'].values())//1024,'KB, env',sum(len(v) for v in meta['e64'].values())//1024,'KB')
elif mode=='luft':
    V={'heute':(dict(t=(.30,.38,0),yaw=42,d=7.0,ox=.685),(-.90,.74),(-.60,.76)),'kraft':(dict(t=(0,.55,0),yaw=90,d=12.6,ox=0),(-.70,.70),(-.62,.76))}
    W=int(arg.get('w',512))
    for v,(c,X,Y) in V.items():
        c=cam(**c); 
        co=lambda P: cone(c,X,Y,W,P); near=sum(co((x,-.3,3.85)) for x in(0,3.6)); far=sum(co((x,4.9,3.85)) for x in(-3.6,0,3.6))+.6*sum(co((x,y,3.85)) for x in(-10.8,-7.2) for y in(4.9,-.3)); mo=sunshaft(c,X,Y,W,(-.25,-1,-.42),N=220)
        su=[np.maximum(sunshaft(c,X,Y,W,s,N=220)-.7,0) for s in((-.25,-1,-.42),(-.72,-1,-.30),(.54,-1,-.27))]
        for f,ch in(('nacht',(mo,near,far)),('tag',su)):
            a=np.stack(ch,-1); mx=[float(np.percentile(a[...,i],99.95))+1e-6 for i in range(3)]; b=np.sqrt(np.clip(a/np.array(mx),0,1)); p=f'{B}/{v}-{f}-luft.webp'; Image.fromarray((b*255+.5).astype('uint8')).filter(ImageFilter.GaussianBlur(W/512*(3.2 if f=='nacht' else 5.5))).save(p,'WEBP',quality=90,method=6); meta['air'][f'{v}-{f}-luft']=[round(x,4) for x in mx]; print(v,f,[round(x,2) for x in mx],os.path.getsize(p)//1024,'KB',b.shape)
json.dump(meta,open(MF,'w'))
