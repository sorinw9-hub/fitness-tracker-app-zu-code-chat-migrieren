"""Lichterkette an der Tanne vor der Halle: eigene Lichtlage nacht-kette.exr, Orte der sichtbaren Lampen nach out/kette.json.
   winter_kette.py w=.. spp=.. o=ordner"""
import sys, json, math, os; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import winter as W
from winter import *
import numpy as np, bpy
from lib import emit, only
w = int(arg.get('w', 640)); spp = int(arg.get('spp', 12)); od = '/home/user/render/'+arg.get('o', 'win'); bx = [float(v) for v in arg.get('box', '-.93,.81,-1.20,.24').split(',')]
holen('win_nacht', None); o = bpy.data.objects['tanne']; me = o.data; n = len(me.vertices); V = np.empty(n*3, 'f'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); mw = np.array(o.matrix_world); V = V@mw[:3, :3].T+mw[:3, 3]
cx, cy = o.location.x, o.location.y; z0, z1 = V[:, 2].min(), V[:, 2].max(); az = np.arctan2(V[:, 1]-cy, V[:, 0]-cx); r = np.hypot(V[:, 0]-cx, V[:, 1]-cy); Hh = z1-z0; print('Tanne', round(cx, 2), round(cy, 2), 'z', round(float(z0), 2), round(float(z1), 2), 'r', round(float(r.max()), 2))
rs = np.random.RandomState(4); P = []; a, z = 0., z0+.085*Hh
while z < z1-.06*Hh:
    m = (np.abs(V[:, 2]-z) < .30) & (np.abs((az-a+math.pi) % math.tau-math.pi) < .30); ra = float(np.percentile(r[m], 93)) if m.sum() > 6 else .4; ra = max(.16, ra)
    P.append(tuple(float(v) for v in (cx+math.cos(a)*(ra+.05), cy+math.sin(a)*(ra+.05), z+rs.normal()*.05))); d = 1.02/max(ra, .32); a += d; z += 1.22*d/math.tau
print('Lampen', len(P)); m = emit('kette', (1, .60, .25), float(arg.get('e', 85)), 'kette'); ms = emit('stern', (1, .74, .42), float(arg.get('es', 70)), 'kette')
bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=.095, location=(0, 0, 0)); b0 = bpy.context.object; b0.data.materials.append(m)
for p in P: q = link(bpy.data.objects.new('birne', b0.data)); q.location = p
b0.location = (0, 0, -50)
def stern(loc, r1, r2):
    V_, F = [(0, 0, 0)], []
    for i in range(10): t = i/10*math.tau+math.pi/2; rr = r1 if i % 2 == 0 else r2; V_.append((rr*math.cos(t), 0, rr*math.sin(t)))
    for s in (-.09, .09): V_.append((0, s, 0))
    for i in range(10): F += [(11, 1+i, 1+(i+1) % 10), (12, 1+(i+1) % 10, 1+i)]
    me = bpy.data.meshes.new('stern'); me.from_pydata(V_, [], F); me.update(); me.materials.append(ms); o = link(bpy.data.objects.new('stern', me)); o.location = loc; o.rotation_euler = (0, 0, math.atan2(W.EYE[1]-loc[1], W.EYE[0]-loc[0])+math.pi/2); return o
stern((cx, cy, z1+.30), .62, .26)
vw = math.atan2(W.EYE[1]-cy, W.EYE[0]-cx); vis = [p for p in P if math.cos(math.atan2(p[1]-cy, p[0]-cx)-vw) > .12]; json.dump({'p': [[round(v, 2) for v in p] for p in vis], 's': [round(cx, 2), round(cy, 2), round(float(z1)+.30, 2)]}, open('/home/user/render/out/kette.json', 'w')); print('sichtbar', len(vis))
cam, yaw = kamera(w, bx, True); sc = bpy.context.scene; sc.render.film_transparent = True; sc.cycles.film_transparent_glass = False; bg = sc.world.node_tree.nodes['Background']
for q in list(sc.world.node_tree.nodes):
    if q.name not in ('Background', 'World Output'): sc.world.node_tree.nodes.remove(q)
only(['kette']); bg.inputs[1].default_value = 0; rend(f'{od}/nacht-kette.exr', spp, 5, clamp=float(arg.get('cl', 6)), thresh=.014)
# Schornstein: Öffnung in Weltkoordinaten
hx, hy, hz, rot, k = W.HALLE; lx, ly = -12.6+2.3, 17.5+1.8; print('Schornstein', round(hx+k*(math.cos(rot)*lx-math.sin(rot)*ly), 2), round(hy+k*(math.sin(rot)*lx+math.cos(rot)*ly), 2), round(hz+k*21.4, 2))
