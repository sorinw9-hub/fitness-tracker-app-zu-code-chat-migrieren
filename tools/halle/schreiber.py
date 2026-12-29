# Gewichtsschreiber: Wagen mit Feder, Stange, Fensterrahmen, Stiftwalze. Aufruf: schreiber.py teil=wagen|stange|fenster licht=tag|nacht [s=128]
import bpy, bmesh, sys, math, numpy as np, mathutils
a = dict(x.split('=') for x in sys.argv[1:]); T = a.get('teil', 'wagen'); Li = a.get('licht', 'tag'); S = int(a.get('s', 128)); FB = a.get('farbe', ''); OUT = f"/home/user/render/schreiber/{T}-{Li}{'-' + FB if FB else ''}.png"
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = S; sc.cycles.use_denoising = True; r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.cycles.max_bounces = 6
V = mathutils.Vector
def mat(name, c, rough=.5, metal=0., coat=0., cr=.1, bump=0., bs=900., bd=.00006, spec=.5):
    M = bpy.data.materials.new(name); M.use_nodes = True; n, L = M.node_tree.nodes, M.node_tree.links; p = n['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = cr; p.inputs['Specular IOR Level'].default_value = spec
    if bump:
        tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bs; t.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], t.inputs['Vector']); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = bd; L.new(t.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return M
def rr(w, h, q, n=14):
    P = []
    for cx, cy, s in ((w / 2 - q, h / 2 - q, 0), (-w / 2 + q, h / 2 - q, 1), (-w / 2 + q, -h / 2 + q, 2), (w / 2 - q, -h / 2 + q, 3)):
        for i in range(n + 1): t = math.pi / 2 * (s + i / n); P.append((cx + q * math.cos(t), cy + q * math.sin(t)))
    return P
def obj(name, bm, M, smooth=False):
    m = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); m.materials.append(M)
    if smooth: m.shade_smooth()
    return o
# Platte mit Loch: Ebene xz, Dicke nach +y (Kamera schaut von -y)
def platte(w, h, loch, d, M, fase=.0009, q=.003):
    bm = bmesh.new(); A = [bm.verts.new((x, 0, z)) for x, z in rr(w, h, .0001 if q == 0 else q)]; B = [bm.verts.new((x, 0, z)) for x, z in rr(*loch)]
    ea = [bm.edges.new((A[i], A[(i + 1) % len(A)])) for i in range(len(A))]; eb = [bm.edges.new((B[i], B[(i + 1) % len(B)])) for i in range(len(B))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, edges=ea + eb); f = bm.faces[:]; e = bmesh.ops.extrude_face_region(bm, geom=f); bmesh.ops.translate(bm, vec=(0, d, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('platte', bm, M); mo = o.modifiers.new('b', 'BEVEL'); mo.width = fase; mo.segments = 5; mo.limit_method = 'ANGLE'; mo.angle_limit = math.radians(50); o.data.shade_smooth(); n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
def quader(w, h, d, q, M, ort=(0, 0, 0), rx=0., fase=.0002, kerbe=None):
    bm = bmesh.new(); P = rr(w, h, q, 8)
    if kerbe:  # Blatt: gerade Kante an der Achse (unten), Kerben seitlich
        k, kh = kerbe; P = [(w / 2 - k, -h / 2), (w / 2 - k, -h / 2 + kh), (w / 2, -h / 2 + kh)] + [(x, z) for x, z in P if z > 0] + [(-w / 2, -h / 2 + kh), (-w / 2 + k, -h / 2 + kh), (-w / 2 + k, -h / 2)]
    f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, d, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('q', bm, M); o.location = ort; o.rotation_euler = (rx, 0, 0); mo = o.modifiers.new('b', 'BEVEL'); mo.width = fase; mo.segments = 3; mo.limit_method = 'ANGLE'; mo.angle_limit = math.radians(50); return o
def zyl(rad, l, ort, M, achse='x', seg=64, fase=0):
    rot = {'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0)}[achse]; bpy.ops.mesh.primitive_cylinder_add(radius=rad, depth=l, location=ort, rotation=rot, vertices=seg); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(M); mo = o.modifiers.new('b', 'BEVEL'); mo.width = fase or rad * .12; mo.segments = 4; mo.limit_method = 'ANGLE'; mo.angle_limit = math.radians(50); o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
def dreh(P, M, n=128):  # Drehkörper um y, Profil (r, y)
    bm = bmesh.new(); R = [[bm.verts.new((q * math.cos(2 * math.pi * i / n), y, q * math.sin(2 * math.pi * i / n))) for i in range(n)] if q > 1e-7 else [bm.verts.new((0, y, 0))] for q, y in P]
    for A, B in zip(R, R[1:]):
        for i in range(n):
            k = (i + 1) % n; v = [A[i % len(A)], A[k % len(A)], B[k % len(B)], B[i % len(B)]]; v = list(dict.fromkeys(v))
            if len(v) > 2: bm.faces.new(v)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('d', bm, M, True); return o
def fein(P, k=6):
    P = np.array(P, float); o = []
    for q in np.linspace(0, len(P) - 1, (len(P) - 1) * k + 1):
        i = min(int(q), len(P) - 2); u = q - i; p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; o.append(tuple(.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)))
    return [(max(x, 0), y) for x, y in o]
def flaeche(ort, ziel, gr, W, c):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = gr; d.energy = W; d.color = c; o = bpy.data.objects.new('a', d); o.location = ort; o.rotation_euler = (V(ziel) - V(ort)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
def licht(k=1.):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    if Li == 'tag': bg.inputs[0].default_value = (.92, .96, 1, 1); bg.inputs[1].default_value = .55; flaeche((-.42 * k, -.75 * k, .85 * k), (0, 0, 0), (.9 * k, .35 * k), 26 * k * k, (1, .965, .90)); flaeche((.5 * k, -1.2 * k, -.1 * k), (0, 0, 0), (.8 * k, .8 * k), 4 * k * k, (.80, .89, 1))
    else: bg.inputs[0].default_value = (.36, .46, .80, 1); bg.inputs[1].default_value = .10; flaeche((0, -.30 * k, .62 * k), (0, 0, 0), (.6 * k, .10 * k), 9.0 * k * k, (1, .77, .50)); flaeche((-.4 * k, -1.2 * k, 0), (0, 0, 0), (.7 * k, .7 * k), 1.2 * k * k, (1, .80, .58))
def kamera(w, h, px, ort=(0, 0)):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); k = bpy.data.objects.new('c', c); k.location = (ort[0], -1, ort[1]); k.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(k); sc.camera = k; r.resolution_x = round(w * px); r.resolution_y = round(h * px); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; r.filepath = OUT

def karten():  # dunkle und helle Flächen, damit sich im Nickel etwas spiegelt
    for ort, gr, c in (((0, -1.1, -.55), (2.4, .5), .02), ((-.9, -.9, .1), (.25, 1.4), .02), ((.55, -1.1, .25), (.12, 1.2), .03)):
        bpy.ops.mesh.primitive_plane_add(size=1, location=ort); o = bpy.context.object; o.scale = (*gr, 1); o.rotation_euler = (V((0, 0, 0)) - V(ort)).to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(mat('k', (c, c, c), 1, spec=0)); o.visible_camera = False
nickel = mat('nickel', (.72, .69, .63), .17, metal=1); messing = mat('messing', (.80, .55, .21), .22, metal=1, bump=.05, bs=700); lack = mat('lack', (.005, .012, .009), .5, coat=.45, cr=.10, spec=.25); dunkel = mat('dunkel', (.02, .02, .02), .5); tinte = mat('tinte', (.012, .05, .34), .10, coat=1, cr=.03)
if T == 'wagen':
    # 150 x 72 mm, Federspitze bei x = -73, Mitte der Platte bei x = 28
    X = .028; quader(.090, .050, .010, .011, nickel, (X, -.004, 0), fase=.0022); quader(.080, .040, .004, .0075, lack, (X, -.0066, 0), fase=.0011)
    for dx in (-.027, .027):
        for sz in (-1, 1): zyl(.0068, .0080, (X + dx, .003, sz * .0275), nickel, 'z', fase=.0014); zyl(.0078, .0022, (X + dx, .003, sz * .0318), messing, 'z', fase=.0007)
    for dx in (-.0348, .0348): P = fein([(0, -.0014), (.0010, -.0013), (.0019, -.0008), (.0022, .0002)], 4); o = dreh(P, messing, 48); o.location = (X + dx, -.0068, 0)
    # Arm: flacher Messingstreifen, verjüngt, mit Gelenk
    bm = bmesh.new(); L = [(-.017, .0036), (-.030, .0032), (-.046, .0024), (-.058, .0017)]; P = [(x, h) for x, h in L] + [(x, -h) for x, h in reversed(L)]; f = bm.faces.new([bm.verts.new((x, -.0060, z)) for x, z in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, .0016, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('arm', bm, messing); mo = o.modifiers.new('b', 'BEVEL'); mo.width = .0004; mo.segments = 3
    zyl(.0052, .0060, (-.0195, -.0066, 0), nickel, 'y', fase=.0010); zyl(.0020, .0066, (-.0195, -.0070, 0), messing, 'y', fase=.0005)
    # Tintenfass: liegende Kapsel, blau
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0062, segments=64, ring_count=32, location=(-.0420, -.0085, 0)); o = bpy.context.object; o.scale = (1.55, 1, 1); o.data.shade_smooth(); o.data.materials.append(tinte); zyl(.0056, .0022, (-.0335, -.0085, 0), nickel, 'x', fase=.0006); zyl(.0046, .0022, (-.0508, -.0085, 0), nickel, 'x', fase=.0006)
    # Feder: schlanker Kegel, zur Spitze aufs Papier geneigt
    bpy.ops.mesh.primitive_cone_add(radius1=.0030, radius2=.00045, depth=.0225, location=(-.0617, -.0052, 0), rotation=(0, -math.pi / 2, 0), vertices=48); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(nickel); o.rotation_euler = (0, -math.pi / 2, math.radians(12)); karten(); licht(); kamera(.150, .072, 2800)
elif T == 'stange':
    zyl(.0042, .2, (0, 0, 0), nickel, 'z', 96); karten(); licht(); kamera(.012, .060, 3000)
elif T == 'schild':  # Messingschild 200 x 50 mm, zwei Schrauben, feine Randlinie, gebürstet
    ms = mat('ms', (.74, .49, .17), .34, metal=1); n, L = ms.node_tree.nodes, ms.node_tree.links; p = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (16, 900, 900); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = 4; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .16; b.inputs['Distance'].default_value = .00008; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs['Vector']); L.new(t.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    quader(.196, .046, .002, .0045, ms, (0, 0, 0), fase=.0007)
    for sx in (-1, 1): P = fein([(0, -.0014), (.0012, -.0013), (.0024, -.0008), (.0028, .0002)], 5); o = dreh(P, messing, 48); o.location = (sx * .0885, 0, 0); q = quader(.0050, .0008, .0010, .0002, dunkel, (0, 0, 0)); q.location = (sx * .0885, -.00155, 0); q.rotation_euler = (0, .6 * sx + .2, 0)
    karten(); licht(); kamera(.200, .050, 3000)
elif T == 'fenster':
    B, H, q = .420, .280, .022
    def ring(P, M):
        bm = bmesh.new(); Rn = [[bm.verts.new((x, y, z)) for x, z in rr(B - 2 * e, H - 2 * e, max(q - e, .0015), 20)] for e, y in P]; n = len(Rn[0])
        for A, C in zip(Rn, Rn[1:]):
            for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('r', bm, M, True); o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
    ring([(.0005, .004)] + [(.0005 + .0052 * (1 - math.cos(t)), -.0052 * math.sin(t)) for t in np.linspace(0, math.pi, 28)] + [(.0109, .003)], nickel)
    ring([(.0106, .002), (.0112, -.0004), (.0122, -.0010), (.0134, -.0008), (.0140, .0004), (.0143, .003), (.0143, .012)], messing); karten(); licht(1.2); kamera(B, H, 2400)
bpy.ops.render.render(write_still=True); print('fertig', OUT)
