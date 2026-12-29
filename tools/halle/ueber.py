"""Übersichtsbilder für das Eingabe-Blatt: fertige Szene laden, Kamera des Feldes setzen, Lichtlagen einzeln rechnen.
   ueber.py s=stad|win|bad t=tag|nacht g=sky,sun o=ueb w=600 spp=10 cam=34,-215,96 ziel=0,-8,8 fov=.82
   Ausschnitt wie in 77-felder.js: Bildfeld 640×260, gerendert wird x -160…800, y -150…330 (2:1)."""
import sys, os, math, time, bpy
from mathutils import Vector
import stadion as S
arg = S.arg; s = arg['s']; t = arg.get('t', 'tag'); w = int(arg.get('w', 600)); od = '/home/user/render/'+arg.get('o', 'ueb'); os.makedirs(od, exist_ok=True); t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=f'/home/user/render/.cache_{s}_{t}.blend')
F = lambda k, d: [float(v) for v in arg.get(k, d).split(',')]
bad = s == 'bad'; C = Vector(F('cam', '4,-33,15' if bad else '34,-215,96')); T = Vector(F('ziel', '0,-1,.4' if bad else '0,-8,8')); fov = float(arg.get('fov', '.8' if bad else '.82')); x0, x1, y0, y1 = F('feld', '-160,800,-150,330')
sc = bpy.context.scene; d = bpy.data.cameras.new('U'); o = bpy.data.objects.new('U', d); sc.collection.objects.link(o); o.location = C; o.rotation_euler = (T-C).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
k = 320/math.tan(fov/2); bw, bh = x1-x0, y1-y0; d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 36*k/bw; d.shift_x = ((x0+x1)/2-320)/bw; d.shift_y = (130-(y0+y1)/2)/bw; d.clip_start = .3; d.clip_end = 3000
sc.render.resolution_x = w; sc.render.resolution_y = round(w*bh/bw); sc.render.resolution_percentage = 100; sc.render.use_border = False; sc.render.film_transparent = True
def bild(p):  # Welt → Bildfeld (Einheiten des Eingabe-Blatts)
    f = (T-C).normalized(); r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f); v = Vector(p)-C; q = v.dot(f); return (320+v.dot(r)/q*k, 130-v.dot(u)/q*k, q)
if arg.get('frei', '1') == '1' and not bad:  # Bäume, Halme, Masten vor der Bahn entfernen
    oval = [bild((x, y, 0))[:2] for x, y in S.rim(S.RO+3.2, 40)]
    def innen(q):
        n = 0
        for (ax, ay), (bx, by) in zip(oval, oval[1:]+oval[:1]):
            if (ay > q[1]) != (by > q[1]) and q[0] < (bx-ax)*(q[1]-ay)/(by-ay)+ax: n ^= 1
        return n
    weg = 0
    for ob in bpy.data.objects:
        nm = ob.name.split('.')[0]
        if nm not in ('baum', 'tanne') and not nm.startswith('po_'): continue
        b = [ob.matrix_world @ Vector(c) for c in ob.bound_box]; mx = [sum(v[i] for v in b)/8 for i in range(3)]; zt = max(v.z for v in b); wd = (max(v.x for v in b)-min(v.x for v in b))/2
        if (mx[1] > -20 and nm != 'baum') or (Vector(mx[:2])-C.xy).length < float(arg.get('nah', 26)) : 
            if (Vector(mx[:2])-C.xy).length < float(arg.get('nah', 26)): ob.hide_render = True; weg += 1
            continue
        if mx[1] > 0: continue
        if any(innen(bild((mx[0]+dx*wd*.8, mx[1], zt*h))[:2]) for dx in (-1, -.4, 0, .4, 1) for h in (.05, .3, .5, .7, .85, .97)): ob.hide_render = True; weg += 1
    print('frei gemacht:', weg, flush=True)
if arg.get('weg'):
    for ob in bpy.data.objects:
        if any(ob.name.startswith(p) for p in arg['weg'].split(',')): ob.visible_camera = False
for ob in bpy.data.objects:
    if ob.name.split('.')[0] == 'halm': ob.hide_render = True
if bad and arg.get('bau', '1') == '1':  # Halle zur Kamera hin verlängern: Umgang, linke Wand mit Kacheln; vordere Dachhälfte und Wand nur für die Kamera weg
    M_ = {m.name: m for m in bpy.data.materials}; X0, Y0, X1, D_ = -17.2, -11.5, 20.0, .26
    def kasten(lo, hi, m): return S.box('vorn', lo, hi, M_[m])
    kasten((X0-.4, -40, D_-.2), (X1+16, Y0+.001, D_), 'deck'); kasten((X1, Y0, D_-.2), (X1+16, 7.8, D_-.001), 'deck'); kasten((X0-.3, -40, 0), (X0, Y0, 7.4), 'ziegx'); kasten((X0, -40, D_), (X0+.035, Y0, 1.98), 'weissx'); kasten((X0, -40, 1.98), (X0+.045, Y0, 2.18), 'gruenx'); kasten((X0, -40, D_), (X0+.05, Y0, D_+.2), 'gruenx')
    for ob in bpy.data.objects:
        nm = ob.name.split('.')[0]; b = [ob.matrix_world @ Vector(c) for c in ob.bound_box] if ob.type == 'MESH' else [Vector((0, 0, 0))]; my = sum(v.y for v in b)/len(b); mz = max(v.z for v in b)
        if nm == 'w4': ob.hide_render = True
        if nm == 'dach' and my < -1.9 or nm in ('wedel', 'topf', 'stm', 'bank') and my < -6 and max(v.x for v in b) > -14 or nm == 'fr' and my < -1.9 or nm == 'pf' and my < -1.9 or nm == 'w3' and arg.get('w3') != '1': ob.visible_camera = False
if arg.get('liste'): print(sorted({ob.name.split('.')[0] for ob in bpy.data.objects})[:200], flush=True)
bg = sc.world.node_tree.nodes.get('Background'); w0 = bg.inputs[1].default_value if bg else 0; print('geladen', round(time.time()-t0), 's', flush=True)
def dunst():
    S.only([]); bg.inputs[1].default_value = 0; zz = S.emit('m_dunst', (1, 1, 1), 1); nt = zz.node_tree; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]; cd = nt.nodes.new('ShaderNodeCameraData'); last = cd.outputs['View Z Depth']
    for kind, b, sw in (('DIVIDE', -600., 0), ('EXPONENT', None, 0), ('SUBTRACT', 1., 1), ('DIVIDE', .77687, 0), ('MINIMUM', 1., 0)):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = kind; nt.links.new(last, n.inputs[1 if sw else 0]); last = n.outputs[0]
        if b is not None: n.inputs[0 if sw else 1].default_value = b
    nt.links.new(last, e.inputs[1])
    for ob in bpy.data.objects:
        if ob.type in ('MESH', 'CURVE'):
            for i in range(len(ob.data.materials)): ob.data.materials[i] = zz
    c = sc.cycles; c.samples = 48; c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 0; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGBA'; f.color_depth = '16'; f.exr_codec = 'ZIP'
    sc.render.filepath = f'{od}/{s}-dunst.exr'; t1 = time.time(); bpy.ops.render.render(write_still=True); print(f'== dunst {time.time()-t1:.0f}s', flush=True)
for g in arg.get('g', 'sky').split(','):
    if g == 'dunst': dunst(); continue
    if not bad:
        for n in list(sc.world.node_tree.nodes):
            if n.name not in ('Background', 'World Output'): sc.world.node_tree.nodes.remove(n)
        S.only([g]); bg.inputs[1].default_value = 0
        if t == 'nacht' and g == 'sky': S.himmel('nacht')
        if t == 'tag': S.himmel(g)
        su = S.sonne(g) if g in S.SUNS else None
    else: S.only([g]); bg.inputs[1].default_value = w0 if g == 'sky' else 0; su = None
    S.rend(f'{od}/{s}-{t}-{g}.exr', int(arg.get('spp', 10)), int(arg.get('b', 5)), clamp=float(arg.get('cl', 6)), thresh=float(arg.get('th', .05)))
    if su: bpy.data.objects.remove(su, do_unlink=True)
