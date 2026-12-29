"""Feier: neue Bestleistung in der Halle bei Nacht, frontal auf die Plattform, darüber der Kampfrichterkasten.
  run.sh feier.py g=mond,hinten,vorn,l,m,r,spot w=480 spp=10 [o=feier]      einzelne Lichtlagen (EXR)
  run.sh feier.py mix=l:1,m:1,r:1,spot:1 o=feier                              Probe-Mischung als PNG
  run.sh feier.py pack=1 o=feier q=62                                         WebP für die App nach b/
Kamera (Meter, Blender): Auge (0,-5.6,1.2), Blick +y; Bild deckt in der Ebene y=0: x -2.35…2.35, z -1.0…2.9"""
import sys, os; sys.path.insert(0, __file__.rsplit('/', 1)[0])
arg = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
OD = '/home/user/render/' + arg.get('o', 'feier'); os.makedirs(OD, exist_ok=True)
EYE, X0, X1, Z0, Z1 = (0, -5.6, 1.2), -2.35, 2.35, -1.0, 2.9
if 'g' in arg:
    from halle import *
    W, spp = int(arg.get('w', 480)), int(arg.get('spp', 10))
    sc = reset(); sc.render.threads_mode = 'FIXED'; sc.render.threads = int(arg.get('th', 3)); M = build(view='heute'); clock(M); rings(M, x=-2.05, y=2.3, z=1.72); trees(M); world(False)
    windows_light((.16, .30, .80), .045)
    s = light('moon', 'SUN', (0, 0, 10), 1.5, (.42, .62, 1), 'sun', soft=.012); s.rotation_euler = Vector((-.34, -1, -.46)).to_track_quat('-Z', 'Y').to_euler()
    # ---- Kampfrichterkasten: schwarz lackiert, drei Opalgläser, an zwei Rohren ----
    lack = mat('lack', (.012, .0115, .011), .38, coat=.6, coat_rough=.22); stahl = mat('stahlr', (.55, .54, .52), .22, metal=1); innen = mat('innen', (.34, .33, .31), .30, metal=1); rohr = mat('rohr', (.05, .05, .05), .4, metal=1)
    YB, ZB, R_, S_ = 1.0, float(arg.get('zb', 1.52)), .195, .56
    hub = bpy.data.objects.new('hub', None); link(hub); hub.location = (0, YB, ZB); hub.rotation_euler = (0, 0, -math.pi/2)
    bpy.ops.mesh.primitive_cube_add(size=1); k = bpy.context.object; k.scale = (.22, 3*S_+.10, .58); bpy.ops.object.transform_apply(scale=True); k.data.materials.append(lack)
    for i in (-1, 0, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=R_+.010, depth=.2, location=(.12, i*S_, 0), rotation=(0, math.pi/2, 0)); c = bpy.context.object; c.hide_render = True; c.hide_viewport = False
        m = k.modifiers.new(f'l{i}', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; c.parent = hub
        o = lathe(f'ring{i}', [(.108, R_+.040, 0), (.130, R_+.036, 0), (.138, R_+.024, 0), (.132, R_+.006, 0), (.070, R_-.002, 1), (.018, R_-.012, 1)], [stahl, innen], 128); o.parent = hub; o.location = (0, i*S_, 0)
        # Opalglas: beleuchtet innen heller, zum Rand etwas wärmer
        gl = bpy.data.materials.new(f'glas{i}'); gl.use_nodes = True; n, l, p = nodes(gl); p.inputs['Base Color'].default_value = (.60, .585, .55, 1); p.inputs['Roughness'].default_value = .16; p.inputs['Coat Weight'].default_value = .5
        e = n.new('ShaderNodeEmission'); a = n.new('ShaderNodeAddShader'); lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; rp = n.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (1, .965, .90, 1); rp.color_ramp.elements[1].color = (.60, .43, .27, 1)
        l.new(lw.outputs['Facing'], rp.inputs[0]); l.new(rp.outputs[0], e.inputs[0]); l.new(p.outputs[0], a.inputs[0]); l.new(e.outputs[0], a.inputs[1]); l.new(a.outputs[0], n['Material Output'].inputs[0]); gl['base'] = 24.0; gl['grp'] = {-1: 'l', 0: 'm', 1: 'r'}[i]
        dom = [(.050+.060*math.cos(q), (R_-.006)*math.sin(q), 0) for q in [math.pi/2*j/14 for j in range(14, -1, -1)]]; o = lathe(f'dom{i}', dom, [gl], 80); o.parent = hub; o.location = (0, i*S_, 0)
    b = k.modifiers.new('b', 'BEVEL'); b.width = .028; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(60); k.parent = hub
    for y in (-.62, .62): cyl('rohr', (y, YB, ZB+.27), (y, YB, 6.45), .016, rohr, 20); cyl('fl', (y, YB, ZB+.285), (y, YB, ZB+.315), .045, rohr, 24)
    for y in (-.79, -.28, .28, .79):
        for z in (-.245, .245):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=.011, location=(.109, y, z)); q = bpy.context.object; q.data.materials.append(stahl); q.parent = hub
    # Verfolger von vorn oben: Lichtkreis auf der Plattform, sobald die Zahl steht
    light('spot', 'SPOT', (-1.5, -5.0, 4.4), 1500, (1, .87, .70), 'spot', target=(0, -.15, .15), spot=math.radians(34), blend=.45, soft=.10)
    cd = bpy.data.cameras.new('C'); cam = link(bpy.data.objects.new('C', cd)); cam.location = EYE; cam.rotation_euler = (math.pi/2, 0, 0); cd.clip_start = .02; cd.clip_end = 400; sc.camera = cam
    D = -EYE[1]; H = round(W*(Z1-Z0)/(X1-X0)); frustum(cam, (X1-X0)/2/D, (Z1-Z0)/2/D, W, H, (X0+X1)/2/D, ((Z0+Z1)/2-EYE[2])/D)
    d = cd.dof; d.use_dof = True; d.focus_distance = D+.35; d.aperture_fstop = float(arg.get('f', 1.3))
    bg = sc.world.node_tree.nodes['Background']; wb = bg.inputs[1].default_value
    GR = {'mond': ('sky', 'sun'), 'hinten': ('lampA', 'lampB'), 'vorn': ('lampC',), 'l': ('l',), 'm': ('m',), 'r': ('r',), 'spot': ('spot',)}
    for g in arg['g'].split(','):
        only(GR[g]); bg.inputs[1].default_value = wb if g == 'mond' else 0
        for q in bpy.data.materials:  # Glas: Emission nur für die eigene Lampe
            if q.name.startswith('glas'):
                for nn in q.node_tree.nodes:
                    if nn.type == 'EMISSION': nn.inputs[1].default_value = q['base'] if q['grp'] in GR[g] else 0
        render(f'{OD}/{g}.exr', spp, int(arg.get('b', 5)))
if 'mix' in arg:
    from lib import *; import numpy as np
    from PIL import Image
    a = 0
    for t in arg['mix'].split(','): n, _, v = t.partition(':'); a = a+load(f'{OD}/{n}.exr')*float(v or 1)
    a = a*float(arg.get('ex', 1)); a = np.clip((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14), 0, 1)**(1/2.2); Image.fromarray((a*255+.5).astype('uint8')).save(f'{OD}/{arg.get("n", "mix")}.png')
