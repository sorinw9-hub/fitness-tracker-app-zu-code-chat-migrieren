"""Maske der Außenwelt durch die Hallenfenster (rot = Himmel, grün = Bäume), gleiche Kamera und Unschärfe wie die Lagen:
  run.sh maske.py v=heute|kraft [w=1152] [spp=96]  ->  trainingslog/b/<v>-aus.webp"""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
import numpy as np
from PIL import Image
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); view = arg.get('v', 'heute'); W = int(arg.get('w', 1152)); spp = int(arg.get('spp', 96))
sc = reset(); M = build(view=view); clock(M); rings(M); trees(M); world(True)
for o in list(bpy.data.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
for m in bpy.data.materials:
    if not m.use_nodes: m.use_nodes = True
    nt = m.node_tree; leaf = m == M['leaf']; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 1, 0, 1) if leaf else (0, 0, 0, 1); e.inputs[1].default_value = 1; q = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], q.inputs[0])
nt = sc.world.node_tree; nt.nodes.clear(); b = nt.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (1, 0, 0, 1); b.inputs[1].default_value = 1; q = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], q.inputs[0])
VIEW = {'heute': dict(t=(.30, .38, 0), yaw=42, d=7.0, x=(-.90, .74), y=(-.60, .76), ox=.685, fd=1.5, f=1.7), 'kraft': dict(t=(0, .55, 0), yaw=90, d=12.6, x=(-.70, .70), y=(-.62, .76), ox=0, fd=2.83, f=1.1)}[view]
cam, E = stage_cam(VIEW['t'], VIEW['yaw'], 0, VIEW['d']); cam.location.x += VIEW['ox']; (x0, x1), (y0, y1) = VIEW['x'], VIEW['y']
H = int(W*(y1-y0)/(x1-x0)); frustum(cam, (x1-x0)/2, (y1-y0)/2, W, H, (x0+x1)/2, (y0+y1)/2); d = cam.data.dof; d.use_dof = True; d.focus_distance = VIEW['fd']; d.aperture_fstop = VIEW['f']
p = f'/home/user/render/out/aus_{view}.exr'; render(p, spp, 1, False); a = np.clip(load(p), 0, 1)
im = Image.fromarray((np.stack([a[..., 0], a[..., 1], a[..., 0]*0], -1)**(1/2)*255+.5).astype('uint8')); f = f'{APP}/b/{view}-aus.webp'; im.save(f, quality=80, method=6); print(im.size, os.path.getsize(f)//1024, 'KB', 'Himmel', round(float(a[..., 0].mean()), 3), 'Bäume', round(float(a[..., 1].mean()), 3))
