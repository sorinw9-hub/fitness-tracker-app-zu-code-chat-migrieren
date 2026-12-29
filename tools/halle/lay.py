"""Lichtlagen eines Bildes rendern: python lay.py v=heute t=night groups=sky,lampA w=960 spp=16 [bar=1]"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
import numpy as np
arg=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
day=arg['t']=='day'; view=arg.get('v','heute'); W=int(arg.get('w',960)); spp=int(arg.get('spp',16)); od=arg.get('o','lay'); os.makedirs(f'/home/user/render/{od}',exist_ok=True)
sc=reset(); M=build(view=view); clock(M); rings(M); trees(M); world(day)
windows_light((.80,.90,1) if day else (.16,.30,.80), 1.0 if day else .045)
sx,sz=float(arg.get('sx',-.25)),float(arg.get('sz',.42))
S={'':(-.25,.42,22,(1,.84,.62)),'M':(-.72,.30,17,(1,.70,.42)),'A':(.54,.27,17,(1,.60,.30))}
if day:
    for k,(a,z,e,c) in S.items(): q=light('sun'+k,'SUN',(0,0,10),e,c,'sun'+k,soft=.010); q.rotation_euler=Vector((a,-1,-z)).to_track_quat('-Z','Y').to_euler()
else: s=light('moon','SUN',(0,0,10),float(arg.get('moon',.9)),(.42,.62,1),'sun',soft=.012); s.rotation_euler=Vector((sx,-1,-sz)).to_track_quat('-Z','Y').to_euler()
if arg.get('bar','1')=='1': barbell(M,[('p0',.058,.225),('p1',.05,.225),('p2',.04,.225)])
VIEW={'heute':dict(t=(.30,.38,0),yaw=42,d=7.0,x=(-.90,.74),y=(-.60,.76),ox=.685,fd=1.5,f=1.7),'kraft':dict(t=(0,.55,0),yaw=90,d=12.6,x=(-.70,.70),y=(-.62,.76),ox=0,fd=2.83,f=1.1)}[view]
for k in ('d','yaw'): 
    if k in arg: VIEW[k]=float(arg[k])
cam,E=stage_cam(VIEW['t'],VIEW['yaw'],0,VIEW['d']); cam.location.x+=VIEW['ox']; (x0,x1),(y0,y1)=VIEW['x'],VIEW['y']; tx=(x1-x0)/2
H=int(W*(y1-y0)/(x1-x0)); frustum(cam,tx,(y1-y0)/2,W,H,(x0+x1)/2,(y0+y1)/2)
d=cam.data.dof; d.use_dof=True; d.focus_distance=float(arg.get('fd',VIEW['fd'])); d.aperture_fstop=float(arg.get('f',VIEW['f']))
bg=sc.world.node_tree.nodes['Background']; wb=bg.inputs[1].default_value
for g in arg['groups'].split(','):
    only(g.split('+')); bg.inputs[1].default_value=wb if 'sky' in g.split('+') else 0
    render(f'/home/user/render/{od}/{view}_{arg["t"]}_{g}.exr',spp,int(arg.get('b',5)))
