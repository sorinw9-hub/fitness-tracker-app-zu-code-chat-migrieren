"""Drahtbindung des Trainingsbuchs (Doppelschlaufen), von oben, freigestellt, senkrecht kachelbar.
  wr.sh buch.py licht=tag|nacht [s=192] [px=6]   -> buch/spirale-<licht>.png (drei Teilungen, Mitte wird ausgeschnitten)
Maße in mm: Teilung 12.7, Blattkante bei x=0, Loch bei x=9; Kachel 64 x 28 px entspricht 29.0 x 12.7 mm."""
import sys, os, math, bpy, bmesh, numpy as np
from mathutils import Vector
a = dict(x.split('=') for x in sys.argv[1:] if '=' in x); Li = a.get('licht', 'tag'); S = int(a.get('s', 192)); PX = float(a.get('px', 6))
OD = '/home/user/render/buch'; os.makedirs(OD, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = S; sc.cycles.use_denoising = True
r.film_transparent = True; r.threads_mode = 'FIXED'; r.threads = int(a.get('th', 2)); sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
P, W = 12.7, 29.0; U = .001*1000/100  # 1 mm = 0.01 Einheiten
def mat(name, c, rough, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; return m
nickel = mat('nickel', (.72, .70, .67) if Li == 'tag' else (.74, .69, .62), .17, 1)
n, L = nickel.node_tree.nodes, nickel.node_tree.links; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 22; t.inputs['Detail'].default_value = 5; mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .11; mr.inputs[4].default_value = .27; L.new(t.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], n['Principled BSDF'].inputs['Roughness'])
dunkel = mat('dunkel', (.018, .008, .007) if Li == 'tag' else (.007, .004, .004), .9)
papier = mat('papier', (.8, .76, .66) if Li == 'tag' else (.05, .046, .042), .85)
def obj(name, me, m): o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); (me.materials.append(m) if m else None); return o
# ---------- Schlaufen: zwei parallele Drähte, am Loch zu einer runden Spitze verbunden ----------
R, gap, rw = 9.3, 3.5, .92
def schlaufe(y0):
    pts = []
    # Bogen im xz-Schnitt: vom Loch (Winkel -8°) über oben bis hinter die Kante (188°)
    arc = [math.radians(v) for v in np.linspace(196, 14, 46)]
    for w in arc: pts.append((R*math.cos(w), y0-gap/2, R*math.sin(w)))
    # Spitze: halbkreisförmig, taucht ins Loch
    for v in np.linspace(-90, 90, 15)[1:-1]:
        q = math.radians(v); d = math.cos(q); w = math.radians(14 - 26*d); pts.append((R*math.cos(w)+.2*d, y0+gap/2*math.sin(q), R*math.sin(w)))
    for w in arc[::-1]: pts.append((R*math.cos(w), y0+gap/2, R*math.sin(w)))
    cu = bpy.data.curves.new('d', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = rw*U; cu.bevel_resolution = 7; cu.resolution_u = 4
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.order_u = 4; sp.use_endpoint_u = True
    for i, p in enumerate(pts): sp.points[i].co = (p[0]*U, p[1]*U, p[2]*U, 1)
    cu.materials.append(nickel); o = bpy.data.objects.new('d', cu); sc.collection.objects.link(o)
for k in range(-4, 5): schlaufe(k*P)
# ---------- Blatt mit Löchern als Schattenfänger, darunter dunkler Karton ----------
bm = bmesh.new(); hx0, hx1, hh = 6.6, 11.9, 3.55
def quad(x0, x1, y0, y1, z):
    v = [bm.verts.new((x*U, y*U, z*U)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]; bm.faces.new(v)
def blatt(z):
    quad(0, hx0, -5*P, 5*P, z); quad(hx1, 60, -5*P, 5*P, z)
    for k in range(-5, 5): quad(hx0, hx1, k*P+hh, (k+1)*P-hh, z)
blatt(0); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); b = obj('blatt', me, papier); b.is_shadow_catcher = True
def platte(x0, x1, z, m, name):
    me = bpy.data.meshes.new(name); me.from_pydata([(x0*U, -5*P*U, z*U), (x1*U, -5*P*U, z*U), (x1*U, 5*P*U, z*U), (x0*U, 5*P*U, z*U)], [], [(0, 1, 2, 3)]); return obj(name, me, m)
# Lochgrund
for k in range(-4, 5):
    me = bpy.data.meshes.new('l'); y = k*P; e = .25
    me.from_pydata([((hx0-e)*U, (y-hh-e)*U, -1.1*U), ((hx1+e)*U, (y-hh-e)*U, -1.1*U), ((hx1+e)*U, (y+hh+e)*U, -1.1*U), ((hx0-e)*U, (y+hh+e)*U, -1.1*U)], [], [(0, 1, 2, 3)]); obj('l', me, dunkel)
d = platte(-60, -.02, -2.2, mat('deckel', (.10, .02, .015) if Li == 'tag' else (.02, .008, .007), .8), 'deckel'); d.is_shadow_catcher = True
# ---------- Licht: ferne Flächen, in y lang, damit jede Schlaufe gleich aussieht ----------
def fl(ort, gr, W_, c):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = gr; d.energy = W_; d.color = c; o = bpy.data.objects.new('a', d); o.location = ort; o.rotation_euler = (Vector((0, 0, 0))-Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
if Li == 'tag':
    bg.inputs[0].default_value = (.92, .95, 1, 1); bg.inputs[1].default_value = .34
    fl((-3.4, 4.2, 6.0), (3.2, 3.2), 620, (1, .965, .90)); fl((4.6, -1.0, 3.2), (1.0, 6), 120, (.88, .94, 1)); fl((-5.5, 0, 1.2), (1.0, 7), 110, (1, .93, .82))
else:
    bg.inputs[0].default_value = (.52, .44, .40, 1); bg.inputs[1].default_value = .10
    fl((-1.6, 5.0, 5.4), (2.4, 2.4), 330, (1, .72, .43)); fl((3.2, .5, 5.2), (2.6, 7), 210, (1, .70, .40)); fl((4.8, 1.0, 1.9), (1.3, 6), 80, (1, .76, .50)); fl((-5.5, -1.0, 1.6), (2.0, 7), 130, (.44, .60, 1)); fl((-2.2, 0, 6.2), (1.1, 7), 120, (1, .78, .52))
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; H = 3*P; c.ortho_scale = max(W, H)*U; k = bpy.data.objects.new('c', c); k.location = ((W/2-11.2)*U, 0, 4); sc.collection.objects.link(k); sc.camera = k
pxmm = 28/12.7*PX; r.resolution_x = round(W*pxmm); r.resolution_y = round(H*pxmm); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; r.filepath = f'{OD}/spirale-{Li}.png'
bpy.ops.render.render(write_still=True); print('fertig', r.resolution_x, r.resolution_y)
