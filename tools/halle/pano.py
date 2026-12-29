"""Umgebung am Ort der Hantel je Lichtgruppe als Rundumbild: python pano.py t=day groups=sky,sun at=heute"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
arg=dict(a.split('=') for a in sys.argv[1:] if '=' in a); day=arg['t']=='day'; at=arg.get('at','heute'); W=int(arg.get('w',512)); spp=int(arg.get('spp',48)); od=f'/home/user/render/{arg.get("o","pano")}'; os.makedirs(od,exist_ok=True)
sc=reset(); M=build(); clock(M); rings(M); trees(M); world(day); windows_light((.80,.90,1) if day else (.16,.30,.80), 1.0 if day else .045)
S={'':(-.25,.42,22,(1,.84,.62)),'M':(-.72,.30,17,(1,.70,.42)),'A':(.54,.27,17,(1,.60,.30))}
def sun(name,sx,sz,e,col): s=light(name,'SUN',(0,0,10),e,col,name,soft=.010); s.rotation_euler=Vector((sx,-1,-sz)).to_track_quat('-Z','Y').to_euler()
if day:
    for k,(sx,sz,e,c) in S.items(): sun('sun'+k,sx,sz,e,c)
else: sun('sun',-.25,.42,.9,(.42,.62,1))
d=bpy.data.cameras.new('P'); o=link(bpy.data.objects.new('P',d)); sc.camera=o; o.location={'heute':(1.12,-.02,.26),'kraft':(0,-.25,.30)}[at]; o.rotation_euler=(math.pi/2,0,0); d.type='PANO'
try: d.panorama_type='EQUIRECTANGULAR'
except Exception: d.cycles.panorama_type='EQUIRECTANGULAR'
sc.render.resolution_x=W; sc.render.resolution_y=W//2; sc.render.resolution_percentage=100; d.clip_start=.02
bg=sc.world.node_tree.nodes['Background']; wb=bg.inputs[1].default_value
for g in arg['groups'].split(','):
    only([g]); bg.inputs[1].default_value=wb if g=='sky' else 0; render(f'{od}/{at}_{arg["t"]}_{g}.exr',spp,5)
