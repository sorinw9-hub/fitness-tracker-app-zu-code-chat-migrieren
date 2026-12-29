"""Gemeinsames für alle Szenen: Materialien, Lichtgruppen, Kamera im Koordinatensystem der App-Bühne."""
import bpy, math, random, time, os
from mathutils import Vector, Matrix
U = .225  # 1 Bühneneinheit = Scheibenradius 225 mm
S2B = lambda p: Vector((p[0]*U, -p[2]*U, (p[1]+1)*U))   # Bühne (y oben, Boden -1) -> Blender (z oben, Boden 0)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'AUTO'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0
    return sc

def link(o, coll=None):
    (coll or bpy.context.scene.collection).objects.link(o); return o

def box(name, lo, hi, mat=None, bevel=0):
    x0, y0, z0 = lo; x1, y1, z1 = hi
    v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = link(bpy.data.objects.new(name, me))
    if mat: me.materials.append(mat)
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 3; m.limit_method = 'ANGLE'
    return o

def cyl(name, p0, p1, r, mat=None, seg=32, smooth=True, r2=None):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
    q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); r2 = r if r2 is None else r2
    v, f = [], []
    for k, (z, rr) in enumerate(((0, r), (L, r2))):
        for i in range(seg): a = i/seg*math.tau; v.append((rr*math.cos(a), rr*math.sin(a), z))
    for i in range(seg): j = (i+1) % seg; f.append((i, j, seg+j, seg+i))
    f.append(tuple(range(seg-1, -1, -1))); f.append(tuple(range(seg, 2*seg)))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = link(bpy.data.objects.new(name, me)); o.matrix_world = Matrix.Translation(p0) @ q
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    return o

def lathe(name, prof, mats, seg=128, axis='X', loc=(0,0,0)):
    """prof: Liste (x, r, matIndex) in m; dreht um die x-Achse"""
    v, f, mi = [], [], []
    for x, r, _ in prof:
        for i in range(seg): a = i/seg*math.tau; v.append((x, r*math.cos(a), r*math.sin(a)))
    for k in range(len(prof)-1):
        for i in range(seg):
            j = (i+1) % seg; f.append((k*seg+i, (k+1)*seg+i, (k+1)*seg+j, k*seg+j)); mi.append(prof[k][2])
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    for m in mats: me.materials.append(m)
    for p, m in zip(me.polygons, mi): p.material_index = m; p.use_smooth = True
    o = link(bpy.data.objects.new(name, me)); o.location = loc
    try:
        m = o.modifiers.new('es', 'EDGE_SPLIT'); m.split_angle = math.radians(32)
    except Exception: pass
    return o

# ---------- Materialien ----------
def mat(name, col=(.5,.5,.5), rough=.5, metal=0, spec=.5, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if 'coat' in k: b.inputs['Coat Weight'].default_value = k['coat']; b.inputs['Coat Roughness'].default_value = k.get('coat_rough', .08)
    if 'aniso' in k: b.inputs['Anisotropic'].default_value = k['aniso']
    return m

def nodes(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']

def emit(name, col, strength, group=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = strength; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    m['base'] = strength; m['grp'] = group or ''; return m

def noise_mix(m, c1, c2, scale=4, detail=6, rough=.6, sock='Base Color', lo=.35, hi=.65, coord='Object', stretch=None):
    n, l, b = nodes(m); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough
    tc = n.new('ShaderNodeTexCoord'); src = tc.outputs[coord]
    if stretch: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(src, mp.inputs[0]); src = mp.outputs[0]
    l.new(src, t.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi
    f = (lambda c: (*c, 1)) if isinstance(c1, tuple) else (lambda c: (c, c, c, 1)); r.color_ramp.elements[0].color = f(c1); r.color_ramp.elements[1].color = f(c2)
    l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs[sock]); return r

# ---------- Lichtgruppen ----------
def light(name, kind, loc, energy, col=(1,1,1), group='', size=1, size_y=None, target=None, rot=None, spot=None, blend=.4, soft=.05):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = col; o = link(bpy.data.objects.new(name, d)); o.location = loc
    if kind == 'AREA':
        d.shape = 'RECTANGLE' if size_y else 'SQUARE'; d.size = size
        if size_y: d.size_y = size_y
    if kind == 'SPOT': d.spot_size = spot or .8; d.spot_blend = blend; d.shadow_soft_size = soft
    if kind == 'SUN': d.angle = soft
    if kind == 'POINT': d.shadow_soft_size = soft
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if rot: o.rotation_euler = rot
    d['base'] = energy; d['grp'] = group; return o

def only(groups, gain=None):
    """nur diese Lichtgruppen an"""
    gain = gain or {}
    for d in bpy.data.lights:
        if 'grp' in d: d.energy = d['base'] * (gain.get(d['grp'], 1) if d['grp'] in groups else 0)
    for m in bpy.data.materials:
        if 'grp' in m and m['grp'] and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'EMISSION': n.inputs[1].default_value = m['base'] * (gain.get(m['grp'], 1) if m['grp'] in groups else 0)

# ---------- Kamera wie in der App ----------
def stage_cam(t, yaw, pit, dist, name='C'):
    """Zielpunkt t in Bühnenkoordinaten, yaw 0 = Blick auf die Stirnseite (+x), 90 = von vorn; dist in Bühneneinheiten"""
    y, p = math.radians(yaw), math.radians(pit)
    E = (t[0]+dist*math.cos(p)*math.cos(y), t[1]+dist*math.sin(p), t[2]+dist*math.cos(p)*math.sin(y))
    d = bpy.data.cameras.new(name); o = link(bpy.data.objects.new(name, d)); a, b = S2B(E), S2B(t)
    o.location = a; o.rotation_euler = (b-a).to_track_quat('-Z', 'Y').to_euler(); d.clip_start = .02; d.clip_end = 400
    bpy.context.scene.camera = o; return o, E

def frustum(o, tx, ty, W, H, cx=0, cy=0):
    """Bildausschnitt: tan-Halbbreite tx, tan-Halbhöhe ty, Mitte (cx, cy) in tan-Einheiten"""
    sc = bpy.context.scene; d = o.data; sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
    d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 18/tx; d.shift_x = cx/(2*tx); d.shift_y = cy/(2*tx)
    sc.render.pixel_aspect_x = 1; sc.render.pixel_aspect_y = 1

def render(path, spp=64, bounces=6, denoise=True, exr=True, clamp=8, thresh=.02):
    sc = bpy.context.scene; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thresh; c.use_denoising = denoise
    try: c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    except Exception: pass
    c.max_bounces = bounces; c.diffuse_bounces = min(bounces, 4); c.glossy_bounces = min(bounces, 4); c.transmission_bounces = 4; c.volume_bounces = 0
    c.sample_clamp_indirect = clamp; c.caustics_reflective = False; c.caustics_refractive = False; c.light_sampling_threshold = .005
    s = sc.render.image_settings
    if exr: s.file_format = 'OPEN_EXR'; s.color_mode = 'RGB'; s.color_depth = '16'; s.exr_codec = 'ZIP'
    else: s.file_format = 'PNG'; s.color_mode = 'RGB'; s.color_depth = '8'
    sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {os.path.basename(path)} {time.time()-t:.1f}s', flush=True)

def load(path):
    """EXR -> numpy (H, W, 3), linear, oberste Zeile zuerst"""
    import numpy as np
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1, :, :3].copy(); bpy.data.images.remove(im); return a
