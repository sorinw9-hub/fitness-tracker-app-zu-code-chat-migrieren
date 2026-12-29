# Fallblatt-Anzeige: ein Modul (Öffnung im Blech, Blattstapel, Achse), Taster, Hebel, Gehäuse. Aufruf: tafel_modul.py teil=modul|taster|hebel|gehaeuse licht=tag|nacht [s=128] [farbe=weiss|schwarz]
import bpy, bmesh, sys, math, numpy as np, mathutils
a = dict(x.split('=') for x in sys.argv[1:]); T = a.get('teil', 'modul'); Li = a.get('licht', 'tag'); S = int(a.get('s', 128)); FB = a.get('farbe', ''); OUT = f"/home/user/render/tafel/{T}-{Li}{'-' + FB if FB else ''}.png"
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
if T == 'modul':
    # Maße in Metern: Öffnung 74 x 104, Blätter 68 x 48
    W, H = .074, .104; blech = mat('blech', (.0, .0, .0) if FB == 'schwarz' else (.16, .16, .16), .62 if FB == 'matt' else .42, coat=0 if FB == 'matt' else .5, cr=.22); innen = mat('innen', (.012, .012, .012), .7); blatt = mat('blatt', (.0125, .0120, .0112), .56, bump=.35, bs=1500, spec=.34); rand = mat('rand', (.15, .145, .135), .55); stahl = mat('stahl', (.62, .60, .56), .30, metal=1)
    platte(.13, .16, (W, H, .0055), .0035, blech, .0011, 0)
    quader(W + .02, H + .02, .002, .002, innen, (0, .034, 0))
    for sx in (-1, 1): quader(.004, H + .02, .032, .0005, innen, (sx * (W / 2 + .0032), .0032, 0))
    for sz in (-1, 1): quader(W + .02, .004, .032, .0005, innen, (0, .0032, sz * (H / 2 + .0032)))
    BW, BH = .0685, .0478; Y = .0072
    zyl(.0021, W + .006, (0, Y + .0030, 0), stahl)
    for sx in (-1, 1): zyl(.0040, .0021, (sx * (BW / 2 + .0008), Y + .0030, 0), stahl, fase=.0004)
    # Stapel oben: hinter dem vorderen Blatt liegen weitere, leicht nach hinten gefächert und höher stehend
    for i in range(7, -1, -1): w = math.radians(-1.0 - i * 1.25); o = quader(BW, BH, .00055, .0036, blatt if i == 0 else rand, (0, Y + i * .00062, 0), 0, .00012, kerbe=(.0030, .0052)); o.data.transform(mathutils.Matrix.Translation((0, 0, BH / 2 + .00045 + i * .00036))); o.rotation_euler = (w, 0, 0)
    for i in range(7, -1, -1): w = math.radians(1.4 + i * 1.5); o = quader(BW, BH, .00055, .0036, blatt if i == 0 else rand, (0, Y - .0002 + i * .00062, 0), 0, .00012, kerbe=(.0030, .0052)); o.data.transform(mathutils.Matrix.Translation((0, 0, BH / 2 + .00045 + i * .00036))); o.data.transform(mathutils.Matrix.Scale(-1, 4, (0, 0, 1))); o.data.flip_normals(); o.rotation_euler = (w, 0, 0)
    licht(); kamera(.090, .120, 4400)
elif T == 'taster':
    ring = mat('ring', (.74, .72, .68), .20, metal=1); kappe = mat('kappe', (.018, .017, .016), .30, coat=1, cr=.06); tal = mat('tal', (.01, .01, .01), .6)
    dreh(fein([(.0165, -.0002), (.0168, -.0022), (.0178, -.0034), (.0192, -.0036), (.0204, -.0028), (.0211, -.0010), (.0213, .0010)]), ring); dreh([(0, .0012), (.0175, .0012)], tal)
    dreh(fein([(0, -.0072), (.004, -.0071), (.008, -.0068), (.0118, -.0062), (.0140, -.0050), (.0150, -.0030), (.0153, -.0008), (.0153, .0010)]), kappe)
    licht(); kamera(.048, .048, 5000)
elif T == 'hebel':
    chrom = mat('chrom', (.80, .78, .74), .16, metal=1); rot = mat('knopf', (.50, .018, .014), .26, coat=1, cr=.05); sch = mat('sch', (.02, .02, .02), .4)
    dreh(fein([(.0072, -.0004), (.0078, -.0024), (.0098, -.0030), (.0116, -.0026), (.0124, -.0010), (.0126, .0012)]), chrom); dreh(fein([(0, -.0165), (.0030, -.0162), (.0062, -.0146), (.0082, -.0116), (.0088, -.0084), (.0080, -.0058), (.0060, -.0040), (.0052, -.0024), (.0052, .0)]), rot)
    licht(); kamera(.032, .032, 5600)
elif T == 'gehaeuse':
    # Gehäuse als Rahmenbild (9 Felder): dickes Blech mit gerundeter Kante, umlaufender Wulst, Schrauben in den Ecken
    B, H, q = .500, .300, .030; c = {'weiss': (.24, .24, .24), 'schwarz': (0, 0, 0)}[FB or 'weiss']; lack = mat('lack', c, .62 if FB == 'weiss' else .34, coat=0 if FB == 'weiss' else .9, cr=.17, bump=.10, bs=260, bd=.00010, spec=0 if FB == 'weiss' else .5); stahl = mat('stahl', (.66, .63, .58), .28, metal=1)
    def ring(P):  # Profil (Abstand vom Rand nach innen, y)
        bm = bmesh.new(); Rn = [[bm.verts.new((x, y, z)) for x, z in rr(B - 2 * e, H - 2 * e, max(q - e, .002), 24)] for e, y in P]; n = len(Rn[0])
        for A, C in zip(Rn, Rn[1:]):
            for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i]))
        bm.faces.new(Rn[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('g', bm, lack, True); o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
    kante = [(.0, .030), (.0, .010)] + [(.0085 * (1 - math.cos(t)), .010 - .0085 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 12)] + [(.0125, .0015), (.0140, .0016), (.0152, .0024), (.0160, .0037), (.0168, .0050), (.0180, .0058), (.0195, .0060), (.0215, .0060)]
    ring(kante)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P = fein([(0, -.0030), (.0020, -.0029), (.0040, -.0024), (.0053, -.0012), (.0056, .0004)], 5); o = dreh(P, stahl, 64); o.location = (sx * (B / 2 - .0355), .0060, sz * (H / 2 - .0355)); s = quader(.0098, .0013, .0012, .0003, mat('nut', (.03, .03, .03), .6), (0, 0, 0)); s.location = (sx * (B / 2 - .0355), .00295, sz * (H / 2 - .0355)); s.rotation_euler = (0, .5 * sx * sz + .3 * sx, 0)
    licht(.9); kamera(.500, .300, 2000)
if T == 'lampe':
    email = mat('email', (.020, .060, .045), .28, coat=1, cr=.06); weiss = mat('weiss', (.85, .83, .78), .35); chrom = mat('chrom', (.70, .67, .62), .22, metal=1); an = Li == 'nacht'
    P = [(0, .0), (.010, .0), (.0135, -.003), (.0145, -.010), (.0165, -.016), (.026, -.024), (.038, -.031), (.0455, -.0375), (.0470, -.0400), (.0462, -.0412)]; I = [(.0455, -.0398), (.037, -.0325), (.025, -.0255), (.0150, -.0180), (.0125, -.012), (0, -.010)]
    def rot(o, ort, w): o.rotation_euler = (w, 0, 0); o.location = ort
    k = math.radians(-52 + 90); ort = (0, -.062, .060)
    A = dreh(fein([(q, y) for q, y in P]), email); B2 = dreh(fein(I), weiss)
    # Profilachse y -> Lampe leuchtet nach unten-hinten auf die Tafel
    for o in (A, B2): o.data.transform(mathutils.Matrix.Rotation(math.radians(90), 4, 'X') @ mathutils.Matrix.Scale(1, 4)); rot(o, ort, math.radians(26))
    bir = bpy.data.materials.new('bir'); bir.use_nodes = True; e = bir.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value = (1, .74, .42, 1); e.inputs['Emission Strength'].default_value = 26 if an else 0; e.inputs['Base Color'].default_value = (.9, .88, .82, 1); e.inputs['Roughness'].default_value = .2
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0115, segments=48, ring_count=24); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(bir); M4 = mathutils.Matrix.Translation(ort) @ mathutils.Matrix.Rotation(math.radians(26), 4, 'X'); o.location = M4 @ V((0, 0, -.026))
    cu = bpy.data.curves.new('hals', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0042; cu.bevel_resolution = 10; cu.resolution_u = 32; sp = cu.splines.new('BEZIER'); top = M4 @ V((0, 0, .002)); pk = [((0, .004, -.012), (0, .004, .030)), ((0, -.022, .092), (0, -.045, .098)), (tuple(top), tuple(M4 @ V((0, 0, .0)) + V((0, 0, -.004))))]; sp.bezier_points.add(2)
    for bp, (co, hr) in zip(sp.bezier_points, pk): bp.co = co; bp.handle_right = hr; bp.handle_left = tuple(2 * V(co) - V(hr))
    o = bpy.data.objects.new('hals', cu); sc.collection.objects.link(o); cu.materials.append(chrom); zyl(.0125, .006, (0, .004, -.010), chrom, 'z', fase=.0012); zyl(.0135, .012, tuple(M4 @ V((0, 0, .004))), chrom, 'z', fase=.002).rotation_euler = (math.radians(26), 0, 0)
    licht(1.); kamera(.110, .124, 3000, (0, .050))
bpy.ops.render.render(write_still=True); print('fertig', OUT)
