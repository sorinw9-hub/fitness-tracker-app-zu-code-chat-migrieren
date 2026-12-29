"""Kreidetafel mit Ablage, Kreide und Schwamm für das Eingabe-Blatt. ./wr.sh kreide.py g=sky|sunM|sun|sunA|lampe|mond w=… spp=… o=ordner
Bildfeld 1000 x 460 App-Pixel, 1 px = 1,25 mm; x nach rechts ab linkem Rand, unten die Ablage. Tafel y=0, Kamera nach +y mit verschobener Optik."""
import sys, os, time
from wandlicht import *
from halle import wood
import bmesh, random
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'sky'); OUT = '/home/user/render/'+arg.get('o', 'kreide'); os.makedirs(OUT, exist_ok=True)
PX = .00125; BW, BH = 1000, 460; UNTEN = -52   # die Ablage-Oberkante liegt 52 px über dem unteren Bildrand
sc = reset(); V = Vector; X1 = BW*PX; Z0 = UNTEN*PX; Z1 = Z0+BH*PX
# Schiefer
m = mat('schiefer', (.03, .045, .04), .62, spec=.30); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord'); im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load('/home/user/render/kreide/staub.png'); im.image.colorspace_settings.name = 'Non-Color'; im.extension = 'EXTEND'; l.new(tc.outputs['UV'], im.inputs['Vector'])
mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (.0235, .0350, .0310, 1); mx.inputs[7].default_value = (.60, .61, .58, 1); l.new(im.outputs[0], mx.inputs[0]); l.new(mx.outputs[2], b.inputs['Base Color'])
t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 900; t.inputs['Detail'].default_value = 2; l.new(tc.outputs['Object'], t.inputs['Vector']); t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = 5; t2.inputs['Detail'].default_value = 2; l.new(tc.outputs['Object'], t2.inputs['Vector'])
b2 = n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .25; b2.inputs['Distance'].default_value = .0040; l.new(t2.outputs[0], b2.inputs['Height']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .0003; l.new(t.outputs[0], bp.inputs['Height']); l.new(b2.outputs[0], bp.inputs['Normal']); l.new(bp.outputs[0], b.inputs['Normal'])
me = bpy.data.meshes.new('tafel'); x0, x1, z0, z1 = -.2, X1+.2, -.02, Z1+.2; me.from_pydata([(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); me.materials.append(m)
for i, (x, z) in enumerate(((x0, z0), (x1, z0), (x1, z1), (x0, z1))): uv.data[i].uv = (x/X1, z/(Z1-0))
link(bpy.data.objects.new('tafel', me))
# Ablage: Eiche, Profil in (y, z) längs x gezogen; Leiste oben, Mulde, vordere Lippe
holz = wood('eiche', (.150, .078, .036), (.215, .118, .056), (.095, .046, .020), plank=99, axis='x', coat=.22)
n, l, b = nodes(holz); alt = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].links else None
tc = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], s.inputs[0]); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.075; mr.inputs[2].default_value = -.004; mr.inputs[3].default_value = .01; mr.inputs[4].default_value = .34; l.new(s.outputs[1], mr.inputs[0])
nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 95; nz.inputs['Detail'].default_value = 7; l.new(tc.outputs['Object'], nz.inputs['Vector']); cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .30; cr.color_ramp.elements[1].position = .80; l.new(nz.outputs[0], cr.inputs[0])
mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(mr.outputs[0], mu.inputs[0]); l.new(cr.outputs[0], mu.inputs[1]); mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; l.new(mu.outputs[0], mix.inputs[0]); mix.inputs[7].default_value = (.70, .69, .64, 1)
if alt: l.new(alt, mix.inputs[6])
else: mix.inputs[6].default_value = (.30, .17, .08, 1)
l.new(mix.outputs[2], b.inputs['Base Color'])
P = [(0, .016), (-.006, .016), (-.0095, .0125), (-.010, .004), (-.016, .0005), (-.030, -.0012), (-.050, -.0012), (-.060, .0006), (-.0645, .0050), (-.0690, .0072), (-.0735, .0060), (-.0755, .0015), (-.0755, -.0340), (-.0735, -.0385), (-.0690, -.0405), (-.050, -.0420), (0, -.0430)]
v = [(x+.6, y, z) for x in (-.4, X1+.4) for y, z in P]; N = len(P); f = [(i, i+1, N+i+1, N+i) for i in range(N-1)]; me = bpy.data.meshes.new('ablage'); me.from_pydata(v, [], f); me.update(); me.materials.append(holz)
o = link(bpy.data.objects.new('ablage', me)); o.location.x = -.6; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(50)
# Kreide
def kreide(x, y, rot, L, r, c, abn=.0012):
    q = mat('kreide', c, .95, spec=.08); n, l, b = nodes(q); tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 260; t.inputs['Detail'].default_value = 4; l.new(tc.outputs['Object'], t.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .30; bp.inputs['Distance'].default_value = .0005; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    prof = [(0, 1e-5, 0), (0, r-abn*1.6, 0), (abn*.5, r-abn*.55, 0), (abn*1.6, r-.0001, 0), (L-abn*2.8, r*.985, 0), (L-abn, r*.90, 0), (L-.0002, r*.66, 0), (L, 1e-5, 0)]
    o = lathe('kreide', [(px-L/2, pr, k) for px, pr, k in prof], [q], 48); o.location = (x, y, r-.0010); o.rotation_euler = (0, 0, math.radians(rot)); return o
W_, G_, B_ = (.86, .85, .80), (.84, .66, .20), (.30, .50, .74)
kreide(.074, -.044, 5, .084, .0056, W_); kreide(.133, -.034, -9, .046, .0056, W_, .002); kreide(.700, -.040, -4, .078, .0056, G_); kreide(.768, -.045, 11, .060, .0056, W_); kreide(.838, -.033, 2, .036, .0056, B_, .002); kreide(1.130, -.040, 3, .082, .0056, W_)
# Tafelschwamm: Filzstreifen unter Holzrücken
fz = mat('filz', (.055, .058, .066), .98, spec=.05); noise_mix(fz, (.045, .048, .056), (.32, .32, .31), 60, 6, .7, lo=.46, hi=.90); n, l, b = nodes(fz); tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 520; t.inputs['Detail'].default_value = 5; l.new(tc.outputs['Object'], t.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .0016; l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
rueck = wood('ruecken', (.36, .15, .055), (.44, .20, .080), (.25, .095, .032), plank=99, axis='x', coat=.55)
def schwamm(x, y, rot):
    e = bpy.data.objects.new('sw', None); link(e); e.location = (x, y, -.0004); e.rotation_euler = (0, 0, math.radians(rot)); L, B = .132, .044
    for k in range(9): w = L/9; o = box('fz', (-L/2+k*w+.0003, -B/2, 0), (-L/2+(k+1)*w-.0003, B/2, .0215), fz, .0016); o.parent = e
    o = box('rk', (-L/2-.0010, -B/2-.0008, .0215), (L/2+.0010, B/2+.0008, .0335), rueck, .0042); o.parent = e
schwamm(.318, -.036, -3); schwamm(.985, -.037, 4)
# Krümel
random.seed(4)
for k in range(110): r = random.uniform(.0003, .0012); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(random.uniform(0, X1), random.uniform(-.058, -.014), r*.6-.0010)); bpy.context.object.data.materials.append(bpy.data.materials['kreide'])
w = sc.world.node_tree.nodes['Background']; ZM = .20
if G == 'sky': light('f', 'AREA', (-1.7, -1.6, 1.7), 62, (.93, .97, 1), size=1.5, size_y=2.2, target=(.5, 0, .15)); light('f2', 'AREA', (2.8, -3.2, 1.0), 26, (1, .97, .92), size=2.4, size_y=2.4, target=(.6, 0, .15)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .30
elif G == 'sun': sonne(A_('az', -58.), A_('el', 31.), (A_('fx', .46), A_('fz', .10)), e=8.5)
elif G == 'sunM': sonne(A_('az', -60.), A_('el', 13.), (A_('fx', .44), A_('fz', .10)), ang=.7, e=8.5)
elif G == 'sunA': sonne(A_('az', 57.), A_('el', 10.), (A_('fx', .40), A_('fz', .16)), X0=2.9, ang=.7, e=8.0)
elif G == 'mond': sonne(A_('az', -56.), A_('el', 36.), (A_('fx', .74), A_('fz', .12)), e=8.0)
elif G == 'lampe': light('l', 'SPOT', (.30, -.70, 1.25), 60, (1, 1, 1), target=(.33, 0, .16), spot=math.radians(76), blend=.95, soft=.075); light('l2', 'AREA', (.4, -1.6, 1.9), 5, (1, 1, 1), size=.6, target=(.4, 0, .1)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .010
c = bpy.data.cameras.new('C'); k = link(bpy.data.objects.new('C', c)); D, xc, zc = 2.2, .42, .86; k.location = (xc, -D, zc); k.rotation_euler = (math.pi/2, 0, 0); c.sensor_width = 36; c.lens = 36*D/X1; c.shift_x = (X1/2-xc)/X1; c.shift_y = ((Z0+Z1)/2-zc)/X1; sc.camera = k
r = sc.render; w_ = A_('w', 2000); r.resolution_x = w_; r.resolution_y = round(w_*BH/BW); t0 = time.time(); render(f'{OUT}/{G}.exr', spp=A_('spp', 40), bounces=4, thresh=A_('th', .014)); print('==', G, round(time.time()-t0, 1), 's')
