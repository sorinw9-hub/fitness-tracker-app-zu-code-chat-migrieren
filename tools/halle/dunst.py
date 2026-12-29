"""Geglättete Entfernung für den Dunst: Mittel über viele Proben, mit derselben Blende wie die Farblagen.
   dunst.py s=stad|win o=stadF|winF w=2304 spp=64   →  o/dunst.exr (Farbe = Deckung·f(z), f = (1-exp(-z/600))/.77687)"""
import sys, os, time, bpy
import stadion as S
arg = S.arg; w = int(arg.get('w', 2304)); od = '/home/user/render/'+arg['o']; t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=f'/home/user/render/.cache_{arg["s"]}_tag.blend'); print('geladen', round(time.time()-t0), 's', flush=True)
bx = [float(v) for v in arg.get('box', '-.93,.81,-1.20,.24').split(',')]; cam, yaw = S.kamera(w, bx, True)
sc = bpy.context.scene; sc.render.film_transparent = True; S.only([]); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
zz = S.emit('m_dunst', (1, 1, 1), 1); nt = zz.node_tree; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]; cd = nt.nodes.new('ShaderNodeCameraData'); last = cd.outputs['View Z Depth']
def op(kind, a, b=None, swap=False):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = kind; i = 1 if swap else 0; nt.links.new(a, n.inputs[i])
    if b is not None: n.inputs[1-i].default_value = b
    return n.outputs[0]
last = op('EXPONENT', op('DIVIDE', last, -600.)); last = op('SUBTRACT', last, 1., True); last = op('MINIMUM', op('DIVIDE', last, .77687), 1.); nt.links.new(last, e.inputs[1])
for ob in bpy.data.objects:
    if ob.type in ('MESH', 'CURVE'):
        for k in range(len(ob.data.materials)): ob.data.materials[k] = zz
c = sc.cycles; c.samples = int(arg.get('spp', 64)); c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 0; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGBA'; f.color_depth = '16'; f.exr_codec = 'ZIP'
sc.render.filepath = od+'/dunst.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== dunst {arg["o"]} {time.time()-t:.1f}s', flush=True)
