"""Gegenstände im oberen Fach der offenen Spinde: kettle, uhr, medaille, gewicht, pokal, scheiben. Boden des Fachs bei z=z0, Mitte x=0, Tiefe y=.10"""
from lib import *
import numpy as np, bmesh
V = Vector
def bumpn(m, sc_, st, d, det=3):
    n, l, b = nodes(m); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = det; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], t.inputs['Vector']); q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = st; q.inputs['Distance'].default_value = d; l.new(t.outputs[0], q.inputs['Height']); l.new(q.outputs[0], b.inputs['Normal']); return m
def dreh(P, m, ort=(0, 0, 0), achse='z', n=160, split=38):   # Profil (r, h) um z oder um y (h läuft dann zur Kamera, also -y)
    v, f = [], []
    for r, h in P: v += [(r*math.cos(math.tau*k/n), r*math.sin(math.tau*k/n), h) if achse == 'z' else (r*math.cos(math.tau*k/n), -h, r*math.sin(math.tau*k/n)) for k in range(n)]
    for k in range(len(P)-1): f += [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for j in range(n)]
    me = bpy.data.meshes.new('d'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(m); me.shade_smooth()
    o = link(bpy.data.objects.new('d', me)); o.location = ort; e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(split); return o
def glatt(P, k=8):
    P = np.array(P, float); o = []
    for q in np.linspace(0, len(P)-1, (len(P)-1)*k+1):
        i = min(int(q), len(P)-2); u = q-i; a, b, c, d = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]; o.append(tuple(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3)))
    return [(max(r, 0), h) for r, h in o]
def rohr(pts, rad, m, res=12, zykl=False):
    cu = bpy.data.curves.new('k', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = rad; cu.bevel_resolution = 10; cu.resolution_u = 24; sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for q, p in zip(sp.points, pts): q.co = (*p, 1)
    sp.use_endpoint_u = not zykl; sp.use_cyclic_u = zykl; sp.order_u = 4; o = link(bpy.data.objects.new('k', cu)); cu.materials.append(m); return o
ROT, BLAU = (.46, .012, .010), (.012, .075, .36)
def ding(was, z0):
    chrom = mat('chrom', (.70, .68, .64), .14, metal=1); messing = bumpn(mat('msg', (.80, .56, .22), .20, metal=1), 700, .06, .0001); gold = bumpn(mat('gold', (.88, .60, .20), .17, metal=1), 500, .05, .0001); y = .115
    if was == 'kettle':
        g = mat('guss', (.022, .023, .024), .44, coat=.3, coat_rough=.22); noise_mix(g, (.016, .016, .017), (.060, .046, .036), 60, 6, .68, lo=.50, hi=.84); bumpn(g, 320, .30, .0006)
        R = .064; P = [(0, 0), (.036, 0), (.040, .001)]+[(R*math.cos(t), .060+R*math.sin(t)*.98) for t in np.linspace(-.86, 1.30, 40)]+[(0, .060+R*.98)]; dreh(P, g, (0, y, z0))
        rohr([(-.034, y, z0+.098), (-.042, y, z0+.120), (-.047, y, z0+.146), (-.036, y, z0+.166), (0, y, z0+.1685), (.036, y, z0+.166), (.047, y, z0+.146), (.042, y, z0+.120), (.034, y, z0+.098)], .0098, g)
        ring = mat('ring', ROT, .38, coat=.5, coat_rough=.15); dreh([(.0002, .0), (.0245, .0), (.0245, .0012), (.0232, .0020), (.0002, .0022)], ring, (0, y-R*.968, z0+.062), 'y')
    elif was == 'gewicht':
        P = glatt([(0, 0), (.0475, 0)], 1)+[(.0492, .0014), (.0497, .0034), (.0497, .0960), (.0490, .0982), (.0472, .0994), (.0300, .1010), (.0200, .1030), (.0138, .1080), (.0122, .1140), (.0140, .1200)]+[(.0215*math.cos(t), .1365+.0190*math.sin(t)) for t in np.linspace(-.86, math.pi/2, 26)]; dreh(P, messing, (0, y, z0), split=30)
        for h in (.0105, .0860): dreh([(.0499, h-.0012), (.0490, h), (.0499, h+.0012)], mat('rille', (.24, .14, .04), .4, metal=1), (0, y, z0), split=20)
        try:
            cu = bpy.data.curves.new('t', 'FONT'); cu.body = '1 kg'; cu.size = .0300; cu.extrude = .0006; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; o = link(bpy.data.objects.new('t', cu)); o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, y-.0498, z0+.0480); cu.materials.append(mat('gr', (.10, .055, .014), .5, metal=.6)); bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
            for q in me.vertices: x_, y_, z_ = q.co; a = x_/.0497; q.co = (.0499*math.sin(a), -.0499*math.cos(a)-z_*.2, y_)
            o = link(bpy.data.objects.new('t', me)); o.location = (0, y, z0+.0480)
        except Exception as e_: print('Schrift', e_)
    elif was == 'pokal':
        P = glatt([(.0002, .046), (.012, .047), (.0085, .055), (.0066, .066), (.0100, .075), (.0230, .082), (.0370, .096), (.0445, .116), (.0475, .140), (.0490, .1500), (.0505, .1520)], 8)+[(.0498, .1532), (.0482, .1520), (.0455, .1380), (.0400, .1160), (.0300, .0980), (.0002, .0900)]; dreh(P, gold, (0, y, z0)); dreh([(0, .0320), (.0250, .0320), (.0262, .0335), (.0262, .0370), (.0235, .0400), (.0150, .0440), (.0100, .0480)], gold, (0, y, z0))
        so = mat('sockel', (.012, .011, .010), .16, coat=1, coat_rough=.05); box('so', (-.0360, y-.0360, z0), (.0360, y+.0360, z0+.0322), so, .0020); box('sch', (-.0230, y-.0367, z0+.0085), (.0230, y-.0358, z0+.0240), gold, .0004)
        for s in (-1, 1): rohr([(s*.030, y, z0+.093), (s*.052, y, z0+.092), (s*.069, y, z0+.110), (s*.070, y, z0+.134), (s*.058, y, z0+.147), (s*.0470, y, z0+.138)], .0034, gold)
    elif was == 'uhr':
        R = .056; c = (0, y, z0+.062); P = [(0, -.020), (R*.80, -.020), (R*.95, -.012), (R, 0), (R, .006)]+[(R-.004+.0040*math.cos(t), .008+.0055*math.sin(t)) for t in np.linspace(0, math.pi, 18)]+[(R-.009, .0070)]; dreh(P, chrom, c, 'y'); blatt = mat('blatt', (.84, .81, .73), .5); dreh([(R-.0085, .0072), (0, .0072)], blatt, c, 'y')
        sw = mat('sw', (.02, .02, .02), .5); rt = mat('rt', ROT, .35, coat=.6)
        for k in range(60):
            a = math.tau*k/60; L = .0085 if k % 5 == 0 else .0042; b = .0017 if k % 5 == 0 else .0007; o = box('s', (-b/2, -.0003, 0), (b/2, 0, L), sw); o.location = (c[0]+math.sin(a)*(R-.0112-L), c[1]-.0073, c[2]+math.cos(a)*(R-.0112-L)); o.rotation_euler = (0, a, 0)
        for a, L, b, m_ in ((math.radians(48), .0365, .0020, rt), (math.radians(-62), .0215, .0030, sw)):
            o = box('z', (-b/2, -.0007, -.008), (b/2, 0, L), m_, .0002); o.location = (c[0], c[1]-.0084, c[2]); o.rotation_euler = (0, a, 0)
        dreh([(0, .0102), (.0032, .0100), (.0036, .0080)], chrom, c, 'y', 48); dreh([(.0062, 0), (.0062, .010), (.0100, .0110), (.0108, .0130), (.0108, .0215), (.0096, .0230), (0, .0236)], chrom, (0, y, z0+.062+R-.003))
        rohr([(.0148*math.sin(t), y, z0+.062+R+.0225-.0148*math.cos(t)) for t in np.linspace(.62, math.tau-.62, 12)], .0019, chrom)
        for s in (-1, 1): a = s*math.radians(38); o = cyl('dr', (0, 0, R-.002), (0, 0, R+.0085), .0044, chrom, 40); o.matrix_world = Matrix.Translation(V(c)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation(V((0, 0, R-.002)))
    elif was == 'medaille':
        H = .200; zc = z0+.062; yb = .060; band = mat('band', (.50, .012, .012), .72); w = mat('bw', (.82, .79, .72), .72); g2 = mat('bs', (.012, .05, .24), .72)
        for s in (-1, 1):   # zwei Bandhälften als V
            p0, p1 = V((s*.046, yb+.004*(s < 0), z0+H)), V((0, yb-.001*s, zc+.041)); q = p1-p0; L = q.length; ang = math.atan2(q.x, -q.z)
            for x0_, x1_, mm in ((-.0125, -.0060, band), (-.0060, -.0024, w), (-.0024, .0024, g2), (.0024, .0060, w), (.0060, .0125, band)): o = box('bd', (x0_, -.0004, -L), (x1_, .0004, 0), mm); o.location = p0; o.rotation_euler = (0, ang*-1, 0)
        cyl('st', (-.075, yb+.002, z0+H-.0035), (.075, yb+.002, z0+H-.0035), .0034, chrom, 40)
        rohr([(.0068*math.sin(t), yb-.003, zc+.0425+.0068*math.cos(t)) for t in np.linspace(0, math.tau, 14)[:-1]], .0014, gold, zykl=True)
        gold = bumpn(mat('gold2', (.90, .60, .20), .30, metal=1), 420, .10, .0002); R = .0370; dreh([(0, .0034), (.0225, .0034), (.0262, .0030), (.0285, .0026), (.0300, .0036), (.0330, .0050), (.0356, .0044), (.0370, .0020), (.0370, -.002)], gold, (0, yb-.003, zc), 'y')
        bm = bmesh.new(); m0 = bm.verts.new((0, -.0088, 0)); r_ = [bm.verts.new(((.0185 if k % 2 == 0 else .0078)*math.sin(math.pi*k/5), -.0034, (.0185 if k % 2 == 0 else .0078)*math.cos(math.pi*k/5))) for k in range(10)]
        for k in range(10): bm.faces.new((m0, r_[k], r_[(k+1) % 10]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('stern'); bm.to_mesh(me); bm.free(); me.materials.append(gold); o = link(bpy.data.objects.new('stern', me)); o.location = (0, yb-.003, zc)
        for k in range(48): a = math.tau*k/48; o = bpy.data.objects.new('p', bpy.data.meshes.get('perle') or dreh(glatt([(.0013, 0), (.0010, .0009), (0, .0013)], 3), gold, (9, 9, 9), 'y', 16).data); link(o); o.location = (.0262*math.sin(a), yb-.003-.0028, zc+.0262*math.cos(a))
    elif was == 'scheiben':
        def sch(x, yy, R, d, col, kipp, dr):
            gm = mat('gum', col, .46, coat=.25, coat_rough=.3); bumpn(gm, 500, .18, .0003); P = [(.0160, d*.30), (.0165, d*.50), (.0260, d*.52), (.0300, d*.36), (R*.70, d*.30), (R*.76, d*.46), (R*.80, d*.50), (R-.004, d*.50), (R-.001, d*.42), (R, d*.30), (R, -d*.30), (R-.004, -d*.5), (.016, -d*.5)]
            o = dreh(P, gm, (0, 0, 0), 'y'); nb = dreh([(.0098, -d*.5), (.0098, d*.50), (.0120, d*.55), (.0162, d*.53), (.0165, d*.30)], chrom, (0, 0, 0), 'y', 80)
            M_ = Matrix.Translation(V((x, yy, z0+R*math.cos(math.radians(kipp))+d*.5*math.sin(math.radians(abs(kipp)))))) @ Matrix.Rotation(math.radians(dr), 4, 'Z') @ Matrix.Rotation(math.radians(-kipp), 4, 'X')
            for q in (o, nb): q.matrix_world = M_
        sch(.036, .190, .0800, .026, (.008, .045, .22), 9, -6); sch(-.030, .140, .0700, .024, (.27, .008, .007), 10, 5); sch(.046, .088, .0480, .018, (.50, .47, .41), 12, -4)
