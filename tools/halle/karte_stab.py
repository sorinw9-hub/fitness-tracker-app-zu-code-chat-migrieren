# Holzstab der Wandkarte: gedrechselt, gebeizt, seidenmatt lackiert, Messingöse. Streifen 1000 x 54 mm mit Alpha. Aufruf: karte_stab.py licht=tag|nacht [s=128]
import bpy, sys, math, numpy as np
a = dict(x.split('=') for x in sys.argv[1:]); Li = a.get('licht', 'tag'); S = int(a.get('s', 128)); MM = float(a.get('pxmm', 2.6)); OUT = f"/home/user/render/karte/stab-{Li}{'' if a.get('oese', '1') == '1' else '-o'}.png"
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = S; sc.cycles.use_denoising = True; r.film_transparent = True; sc.view_settings.view_transform = 'AgX' if a.get('agx') else 'Standard'
B, Hh = 1.0, .054
def lathe(P, n=96, x0=0, sp=1):
    v, f = [], []
    for x, q in P:
        for i in range(n): t = 2 * math.pi * i / n; v.append((x0 + sp * x, q * math.cos(t), q * math.sin(t)))
    for j in range(len(P) - 1):
        for i in range(n): k = (i + 1) % n; f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    m = bpy.data.meshes.new('l'); m.from_pydata(v, [], f); m.shade_smooth(); m.update(); o = bpy.data.objects.new('l', m); sc.collection.objects.link(o); mo = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
R = .0112
kn = [(0, 0), (.0004, .0045), (.0016, .0082), (.0045, .0128), (.0085, .0158), (.0130, .0168), (.0175, .0160), (.0215, .0134), (.0240, .0106), (.0250, .0092), (.0262, .0088), (.0274, .0094), (.0280, .0118), (.0288, .0133), (.0304, .0140), (.0320, .0133), (.0328, .0118), (.0334, .0106), (.0350, .0102), (.0370, .0108), (.0400, R), (.0440, R)]
def fein(P, k=4):
    P = np.array(P); t = np.linspace(0, len(P) - 1, (len(P) - 1) * k + 1); o = []
    for q in t:
        i = min(int(q), len(P) - 2); u = q - i; p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; o.append(tuple(.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)))
    return [(x, max(y, 0)) for x, y in o]
prof = fein(kn); pad = .008; l = [(x + pad, q) for x, q in prof]; rr = [(B - x - pad, q) for x, q in reversed(prof)]; stab = lathe(l + rr, 128, -B / 2)
def holz():
    M = bpy.data.materials.new('holz'); M.use_nodes = True; n, L = M.node_tree.nodes, M.node_tree.links; p = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.2, 42, 42); L.new(tc.outputs['Object'], mp.inputs[0])
    w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 2.4; w.inputs['Detail'].default_value = 9; w.inputs['Roughness'].default_value = .62; w.inputs['Distortion'].default_value = .9; L.new(mp.outputs[0], w.inputs['Vector'])
    c = n.new('ShaderNodeValToRGB'); e = c.color_ramp.elements; e[0].position = .30; e[0].color = (.030, .0105, .0045, 1); e[1].position = .72; e[1].color = (.245, .098, .036, 1); q = c.color_ramp.elements.new(.5); q.color = (.115, .042, .016, 1); L.new(w.outputs['Fac'], c.inputs[0])
    m2 = n.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (14, 420, 420); L.new(tc.outputs['Object'], m2.inputs[0]); po = n.new('ShaderNodeTexNoise'); po.inputs['Scale'].default_value = 1.; po.inputs['Detail'].default_value = 3; L.new(m2.outputs[0], po.inputs['Vector'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .55; g = n.new('ShaderNodeValToRGB'); g.color_ramp.elements[0].position = .34; g.color_ramp.elements[0].color = (.25, .25, .25, 1); g.color_ramp.elements[1].position = .52; g.color_ramp.elements[1].color = (1, 1, 1, 1); L.new(po.outputs['Fac'], g.inputs[0]); L.new(c.outputs[0], mx.inputs['A']); L.new(g.outputs[0], mx.inputs['B']); L.new(mx.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .46; p.inputs['Coat Weight'].default_value = .8; p.inputs['Coat Roughness'].default_value = .16; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .12; b.inputs['Distance'].default_value = .0004; L.new(po.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); return M
def messing():
    M = bpy.data.materials.new('ms'); M.use_nodes = True; p = M.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.78, .50, .17, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .24; return M
stab.data.materials.append(holz()); ms = messing()
if a.get('oese', '1') == '1':
    for sx in (-1, 1):
        x = sx * (B / 2 - .086); bpy.ops.mesh.primitive_torus_add(location=(x, -.002, R + .0068), rotation=(math.pi / 2, 0, math.radians(18 * sx)), major_radius=.0052, minor_radius=.00125, major_segments=48, minor_segments=16); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(ms)
        bpy.ops.mesh.primitive_cylinder_add(location=(x, -.002, R + .0002), radius=.0014, depth=.005); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(ms); bpy.ops.mesh.primitive_cylinder_add(location=(x, -.002, R - .0002), radius=.0036, depth=.0012, vertices=48); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(ms)
def flaeche(ort, ziel, gr, W, c):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = gr; d.energy = W; d.color = c; o = bpy.data.objects.new('a', d); o.location = ort; import mathutils; o.rotation_euler = (mathutils.Vector(ziel) - mathutils.Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
if Li == 'tag': bg.inputs[0].default_value = (1, .93, .84, 1); bg.inputs[1].default_value = .13; flaeche((-.55, -.85, .95), (0, 0, 0), (1.5, .22), 42, (1, .95, .87)); flaeche((.1, -1.2, -.6), (0, 0, 0), (1.6, .3), 7, (1, .86, .70))
else: bg.inputs[0].default_value = (.40, .52, .85, 1); bg.inputs[1].default_value = .06; flaeche((0, -.34, .72), (0, 0, 0), (.62, .10), 9.5, (1, .70, .40)); flaeche((-.2, -1.3, .1), (0, 0, 0), (1.4, .4), 1.6, (1, .74, .48))
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = B; k = bpy.data.objects.new('c', c); k.location = (0, -2, .004); k.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(k); sc.camera = k; r.resolution_x = round(B * 1000 * MM); r.resolution_y = round(Hh * 1000 * MM); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = OUT; bpy.ops.render.render(write_still=True); print('fertig', Li)
