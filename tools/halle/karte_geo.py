# Wandkarte: gestellte Figur (MakeHuman-Netz, CC0) von vorn und hinten, orthografisch. Ausgabe als EXR: Lage, Normale, Umgebungsschatten
import bpy, sys, numpy as np, math
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from figur_mesh import baue, spiegeln
a = dict(x.split('=') for x in sys.argv[1:]); PX = int(a.get('px', 1100)); OUT = a.get('out', '/home/user/render/karte/'); AO = int(a.get('ao', 48))
P = spiegeln({'clavicle.L': [((0, 0, 1), -2)], 'shoulder01.L': [((0, 0, 1), -5)], 'upperarm01.L': [((0, 0, 1), -11)], 'lowerarm01.L': [((0, 0, 1), 9)], 'upperleg01.L': [((0, 0, 1), -5.2)], 'lowerleg01.L': [((0, 0, 1), 1.6)], 'foot.L': [((0, 0, 1), 3.4)]})
X, F, J, dom, K, V0 = baue(m=.8, pose=P); f = [list(dict.fromkeys(x)) for k in ('body', 'helper-l-eye', 'helper-r-eye') for x in F[k]]
u = sorted({i for x in f for i in x}); m = {i: k for k, i in enumerate(u)}; Q = X[u] * .1; z0 = Q[:, 1].min(); Q[:, 1] -= z0; H = Q[:, 1].max(); Q *= 1.80 / H
pts = [(p[0], -p[2], p[1]) for p in Q]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new('f'); me.from_pydata(pts, [], [[m[i] for i in x] for x in f]); me.shade_smooth(); o = bpy.data.objects.new('f', me); sc.collection.objects.link(o); s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = s.levels = 2
def mat(kind):
    M = bpy.data.materials.new(kind); M.use_nodes = True; n = M.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); q = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], q.inputs[0])
    if kind == 'ao': c = n.nodes.new('ShaderNodeAmbientOcclusion'); c.inputs['Distance'].default_value = .16; c.samples = 16; n.links.new(c.outputs['AO'], e.inputs[0])
    else: c = n.nodes.new('ShaderNodeNewGeometry'); n.links.new(c.outputs['Position' if kind == 'pos' else 'Normal'], e.inputs[0])
    return M
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; r.film_transparent = True; sc.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGBA'; r.filter_size = .01
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; HOCH = 1.92; BREIT = 1.10; c.ortho_scale = HOCH; k = bpy.data.objects.new('c', c); sc.collection.objects.link(k); sc.camera = k; r.resolution_y = PX; r.resolution_x = round(PX * BREIT / HOCH); c.sensor_fit = 'VERTICAL'
for kind, n in (('pos', 1), ('nor', 1), ('ao', AO)):
    me.materials.clear(); me.materials.append(mat(kind)); sc.cycles.samples = n
    for v, (y, w) in {'v': (-5, 0), 'h': (5, math.pi)}.items():
        k.location = (0, y, HOCH / 2 - .06); k.rotation_euler = (math.pi / 2, 0, w); r.filepath = f'{OUT}{kind}-{v}.exr'; bpy.ops.render.render(write_still=True)
G = {}
for kind in ('pos', 'nor', 'ao'):
    for v in 'vh': im = bpy.data.images.load(f'{OUT}{kind}-{v}.exr'); w, h = im.size; q = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(q); G[f'{kind}_{v}'] = q.reshape(h, w, 4)[::-1]
np.savez_compressed(OUT + 'geo.npz', hoch=HOCH, breit=BREIT, unten=-.06, **G); print('fertig', w, h)
