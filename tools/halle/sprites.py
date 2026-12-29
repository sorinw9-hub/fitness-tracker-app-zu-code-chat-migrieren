"""Bildchen für das Eingabe-Blatt, pfadverfolgt im Licht der Halle, freigestellt (EXR mit Alpha nach spr/).
  run.sh sprites.py what=load|bar|typ|face|rain|wand mood=day|night [px=1.1] [spp=96] [only=25,20]
Maße in mm wie im Code (DISC): Hantelachse = x, Außenseite +x. Blick orthografisch: yaw 0 = Stirnseite, 90 = von vorn."""
HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import sys, os, math, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, numpy as np
from mathutils import Vector, Matrix
from lib import *
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a)
what, mood, PX, SPP = arg['what'], arg.get('mood', 'night'), float(arg.get('px', 1.1)), int(arg.get('spp', 96))
OD = '/home/user/render/spr'; os.makedirs(OD, exist_ok=True); FONT = HIER+'/archivo-860-112.ttf'  # Archivo, Stärke 860, Breite 112
MM = .001
PAINT = {'c0': (.58, .012, .018), 'c1': (.012, .075, .42), 'c2': (.74, .42, .012), 'c3': (.13, .055, .56), 'c4': (.012, .235, .075), 'c5': (.008, .25, .37), 'c6': (.78, .155, .010), 'c7': (.58, .045, .21), 'cx': (.17, .18, .20), 'white': (.66, .65, .62), 'black': (.020, .021, .023)}
DISC = {25: ('c0', 64, 450), 20: ('c1', 54, 450), 15: ('c2', 42, 450), 10: ('c4', 33, 450), 5: ('white', 26, 228), 2.5: ('c0', 19, 210), 1.25: ('steel', 18, 160)}

sc = reset(); sc.render.film_transparent = True
sc.render.threads_mode = 'FIXED'; sc.render.threads = int(arg.get('th', 3))

# ---------- Licht: Rundumbild der Halle plus weiches Führungslicht ----------
def world_env(gain=1.0):
    P = '/home/user/render/pano/heute_'
    mix = {'day': (('sky', .80), ('sun', 1.0)), 'night': (('sky', .42), ('sun', 1.3), ('lampA', .16), ('lampB', .30), ('lampC', 1.0))}[mood]
    e = sum(load(f'{P}{mood}_{k}.exr') * g for k, g in mix); h, w = e.shape[:2]; e = np.minimum(e, 60)
    im = bpy.data.images.new('env', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    a = np.ones((h, w, 4), 'f'); a[..., :3] = e[::-1] * gain; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    nt = sc.world.node_tree; n, l = nt.nodes, nt.links; t = n.new('ShaderNodeTexEnvironment'); t.image = im; c = n.new('ShaderNodeTexCoord'); m = n.new('ShaderNodeMapping')
    m.inputs['Rotation'].default_value = (0, 0, -math.pi/2); l.new(c.outputs['Generated'], m.inputs[0]); l.new(m.outputs[0], t.inputs[0]); l.new(t.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = 1

def lights():
    s = float(arg.get('key', 1))
    if mood == 'day':
        world_env(.55)
        light('key', 'AREA', (.35, -2.2, 2.3), 62*s, (1, .97, .93), 'k', 1.5, 1.1, target=(0, 0, 0))      # Fenster vorn oben
        light('seite', 'AREA', (2.3, -.5, .9), 17*s, (.86, .93, 1), 'k', .9, 1.3, target=(0, 0, 0))        # kühle Aufhellung auf der Stirnseite
        light('kante', 'AREA', (-.6, 1.7, 1.9), 34*s, (1, .93, .82), 'k', 1.2, .4, target=(0, 0, .05))
    else:
        world_env(.75)
        light('key', 'AREA', (.25, -1.0, 2.35), 44*s, (1, .80, .56), 'k', .55, .55, target=(0, 0, 0))      # Emaille-Lampe über der Hantel
        light('seite', 'AREA', (2.2, -1.2, .55), 9*s, (1, .86, .70), 'k', .9, 1.1, target=(0, 0, 0))
        light('kante', 'AREA', (-.9, 1.7, 1.2), 26*s, (.42, .62, 1), 'k', .5, 1.5, target=(0, 0, .05))     # blaues Fensterlicht von hinten

# ---------- Werkstoffe ----------
def bump(m, scale, strength, dist, detail=3, stretch=None):
    n, l, b = nodes(m); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; c = n.new('ShaderNodeTexCoord'); src = c.outputs['Object']
    if stretch: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(src, mp.inputs[0]); src = mp.outputs[0]
    l.new(src, t.inputs['Vector']); p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = strength; p.inputs['Distance'].default_value = dist; l.new(t.outputs[0], p.inputs['Height']); l.new(p.outputs[0], b.inputs['Normal']); return m
def rubber(key, fein=0):
    c = PAINT[key]; m = mat('r_'+key, c, .40, spec=.42); d = tuple(x*.80 for x in c); u = tuple(min(.9, x*1.10+.006) for x in c)
    noise_mix(m, tuple(x*.93 for x in c) if fein else d, u, 14, 7, .62, lo=.30, hi=.72); noise_mix(m, .26 if fein else .34, .36 if fein else .50, 26, 5, .6, 'Roughness'); return bump(m, 900, .16, .0004)
def metals():
    st = mat('stahl', (.60, .60, .59), .24, 1, aniso=.55); noise_mix(st, .18, .32, 40, 4, .6, 'Roughness')
    ch = mat('chrom', (.74, .73, .71), .10, 1); noise_mix(ch, .07, .17, 30, 5, .6, 'Roughness')
    kn = mat('raendel', (.52, .52, .51), .30, 1); bump(kn, 1500, .7, .0006, 1)
    return st, ch, kn

# ---------- Körper ----------
def lath(name, prof, mats, seg=220): return lathe(name, [(x*MM, r*MM, i) for x, r, i in prof], mats, seg)
def rad(xc, rc, rr, a0, a1, i, n=6):  # Rundung im Profil: Mittelpunkt (x, r), Winkel in Grad
    return [(xc+rr*math.cos(math.radians(a0+(a1-a0)*k/n)), rc+rr*math.sin(math.radians(a0+(a1-a0)*k/n)), i) for k in range(n+1)]
def ring_text(txt, r, size, x, m, mid=90, flip=False, extr=.35, gap=1.0):
    """Schrift auf der Stirnseite (Ebene x=const, Blick von +x): mid = Winkel der Textmitte, 90 = oben"""
    f = bpy.data.fonts.get('A') or bpy.data.fonts.load(FONT); f.name = 'A'
    obs = []
    for ch in txt:
        d = bpy.data.curves.new('t', 'FONT'); d.font = f; d.body = ch if ch != ' ' else 'i'; d.size = size*MM; d.extrude = extr*MM; d.align_x = 'CENTER'; d.bevel_depth = .12*MM
        o = link(bpy.data.objects.new('t', d)); d.materials.append(m); bpy.context.view_layer.update(); bb = [v[0] for v in o.bound_box]; w = (max(bb)-min(bb))/MM
        if ch == ' ': bpy.data.objects.remove(o); obs.append((None, size*.24)); continue
        obs.append((o, w + size*.075*gap))
    tot = sum(w for _, w in obs); a = 0; s = -1 if flip else 1
    rb = r - size*.35 if not flip else r + size*.35   # Grundlinie
    for o, w in obs:
        c = (a + w/2 - tot/2)/r; a += w
        if o is None: continue
        th = math.radians(mid) - s*c                 # Winkel auf dem Ring, von +x gesehen (rechts = +y in Blender)
        y, z = rb*math.cos(th)*MM, rb*math.sin(th)*MM
        # lokale Achsen: Schrift-x = Tangente, Schrift-y = nach außen (oben) bzw. nach innen (unten), Schrift-z = +x
        up = Vector((0, math.cos(th), math.sin(th)))*s; nx = Vector((1, 0, 0)); tx = up.cross(nx)
        M = Matrix((tx, up, nx)).transposed().to_4x4(); M.translation = Vector((x*MM, y, z)); o.matrix_world = M

def bumper(key, t, text, st, ch, x0=0, dark=False):
    """Wettkampfscheibe 450 mm, Innenseite bei x0"""
    m = rubber(key); X = lambda x: x0+x; h = t
    prof = [(X(h-3), 25.6, 1), (X(h-1.5), 27, 1), (X(h-1.5), 36, 1), (X(h-3), 38, 1), (X(h-9), 41, 1), (X(h-9), 84, 1), (X(h-3.5), 88, 1), (X(h-2.5), 90, 1), (X(h-2.5), 95, 1), (X(h-4), 97, 0), (X(h-9.5), 100, 0), (X(h-11.5), 104, 0), (X(h-11.5), 146, 0), (X(h-10), 151, 0), (X(h-1.4), 158, 0), (X(h), 161, 0), (X(h), 214, 0)]
    prof += rad(X(h-9), 216, 9, 0, 90, 0) + rad(X(9), 216, 9, 90, 180, 0) + [(X(0), 160, 0), (X(4), 95, 0), (X(4), 25.6, 1), (X(h-3), 25.6, 1)]
    lath('scheibe', prof, [m, st])
    for k in range(5):  # Senkschrauben in der Nabe
        a = math.radians(90+72*k); y, z = 63*math.cos(a)*MM, 63*math.sin(a)*MM; cyl('s', ((X(h)-10)*MM, y, z), ((X(h)-6.6)*MM, y, z), 6.4*MM, ch, 28, r2=5.6*MM); cyl('i', ((X(h)-6.7)*MM, y, z), ((X(h)-6.4)*MM, y, z), 2.6*MM, mat('loch', (.02, .02, .02), .6), 6)
    if text:
        w = mat('schrift', (.05, .042, .02) if dark else (.80, .79, .76), .46); bump(w, 700, .15, .0003)
        ring_text(text, 187, 40, X(h)+.02, w, 90); ring_text(text, 187, 40, X(h)+.02, w, 270, True)
        r2 = 125
        lath('linie', [(X(h-11.5)+.15, 141.5, 0), (X(h-11.5)+.5, 142, 0), (X(h-11.5)+.5, 143.5, 0), (X(h-11.5)+.15, 144, 0)], [w])
def small(key, t, d, text, st, ch):
    R = d/2; h = t; dark = key in ('white', 'steel'); m = st if key == 'steel' else rubber(key)
    if key == 'steel': m = mat('gewst', (.56, .56, .55), .30, 1); noise_mix(m, .22, .42, 30, 5, .6, 'Roughness')
    prof = [(h-2, 25.6, 1), (h-.8, 27, 1), (h-.8, 33, 1), (h-2.4, 35, 0), (h-3.2, 37, 0), (h-3.2, R-17, 0), (h-.6, R-13, 0), (h, R-11, 0), (h, R-6, 0)] + rad(h-6, R-6, 6, 0, 90, 0) + rad(6, R-6, 6, 90, 180, 0) + [(0, 37, 0), (2, 25.6, 1), (h-2, 25.6, 1)]
    lath('klein', prof, [m, st]); w = mat('schrift', (.045, .042, .04) if dark else (.80, .79, .76), .5); s = 34 if R > 100 else 27; rt = (37+R-17)/2+1
    ring_text(text, rt, s, h-3.2+.02, w, 90); ring_text(text, rt, s, h-3.2+.02, w, 270, True)

def occluder(R):  # unsichtbarer Nachbar innen: dunkle Fuge wie im Stapel
    o = cyl('nb', (-40*MM, 0, 0), (-.8*MM, 0, 0), (R-1.5)*MM, mat('nb', (.03, .03, .03), .8), 128); o.visible_camera = False

# ---------- Kamera und Bild ----------
def ortho(yaw, pit, x0, x1, y0, y1, px, tgt=(0, 0, 0)):
    """Ausschnitt in mm in der Bildebene, Ursprung = Projektion von tgt; liefert die Pixelgröße"""
    y, p = math.radians(yaw), math.radians(pit); d = bpy.data.cameras.new('C'); o = link(bpy.data.objects.new('C', d)); sc.camera = o
    dirv = Vector((math.cos(p)*math.cos(y), -math.cos(p)*math.sin(y), math.sin(p))); o.rotation_euler = (-dirv).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
    rt = o.matrix_world.to_3x3() @ Vector((1, 0, 0)); up = o.matrix_world.to_3x3() @ Vector((0, 1, 0)); W, H = round((x1-x0)*px), round((y1-y0)*px)
    o.location = Vector(tgt)*MM + dirv*4 + rt*(x0+W/px/2)*MM + up*(y1-H/px/2)*MM
    d.type = 'ORTHO'; d.sensor_fit = 'HORIZONTAL'; d.ortho_scale = W/px*MM; d.clip_start = .1; d.clip_end = 20
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; return W, H
def shoot(name, spp=SPP):
    c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .01; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    except Exception: pass
    c.max_bounces = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.3
    s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; sc.render.filepath = f'{OD}/{name}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {name} {sc.render.resolution_x}x{sc.render.resolution_y} {time.time()-t:.1f}s', flush=True)
def clear():
    for o in list(bpy.data.objects):
        if o.type != 'LIGHT': bpy.data.objects.remove(o, do_unlink=True)

YAW, PIT = float(arg.get('yaw', 55)), float(arg.get('pit', 7)); SY, CY, SP = math.sin(math.radians(YAW)), math.cos(math.radians(YAW)), math.sin(math.radians(PIT))
only_ = [float(x) for x in arg['only'].split(',')] if 'only' in arg and what == 'load' else None

if what == 'load':
    lights(); st, ch, kn = metals()
    for w, (key, t, d) in DISC.items():
        if only_ and w not in only_: continue
        R = d/2; txt = {2.5: '2,5', 1.25: '1,25'}.get(w, str(w)); g = 5
        if d == 450: bumper(key, t, txt+' kg', st, ch, dark=key == 'c2')
        else: small(key, t, d, txt, st, ch)
        occluder(R); ortho(YAW, PIT, -R*CY-g, t*SY+R*CY+g, -R-t*SP*CY-g, R+g, PX); shoot(f'{what}-{mood}-{w}'); clear()
elif what == 'bar':
    lights(); st, ch, kn = metals()
    # Hülse mit Rillen und Endkappe, Bund; Ursprung = Außenkante des Bunds (dort liegt die erste Scheibe an)
    prof = [(-31, 14.2, 0), (-31, 33, 0), (-28, 37, 0), (-25, 38, 0), (-3, 38, 0), (-.8, 37, 0), (0, 34.5, 0), (0, 25, 0)]
    for k in range(0, 5): prof += [(372+k*6, 25, 0), (373+k*6, 24.3, 0), (375+k*6, 24.3, 0), (376+k*6, 25, 0)]
    prof += [(405, 25, 0), (406, 23.2, 0), (409, 23.2, 0), (410, 25, 0), (413, 25, 0), (415, 23.4, 0), (415, 20, 0), (413.4, 19.4, 1), (413.4, 0, 1)]
    cap = mat('kappe', (.40, .010, .014), .32, coat=.5); lath('huelse', prof, [ch, cap]); cyl('achse', (413.2*MM, 0, 0), (413.9*MM, 0, 0), 7*MM, st, 40)
    cyl('griff', (-900*MM, 0, 0), (-31*MM, 0, 0), 14.2*MM, kn, 64)
    ortho(YAW, PIT, -300, 415*SY+25*CY+4, -38-415*SP*CY-4, 40+300*SP*CY/SY, PX); shoot(f'bar-{mood}'); clear()
    # Verschluss: Klemmring mit Stiften, Innenseite bei 0
    lath('ring', [(0, 25.3, 0), (0, 40, 0), (1.5, 42, 0), (26, 42, 0), (28, 40, 0), (28, 32, 0), (50, 31, 0), (52, 29, 0), (52, 25.3, 0), (0, 25.3, 0)], [ch])
    for a in (128, 52): v = Vector((0, math.cos(math.radians(a)), math.sin(math.radians(a)))); cyl('stift', Vector((14*MM, 0, 0))+v*.038, Vector((14*MM, 0, 0))+v*.080, .0052, st, 28); cyl('kopf', Vector((14*MM, 0, 0))+v*.074, Vector((14*MM, 0, 0))+v*.083, .0078, ch, 28)
    ortho(YAW, PIT, -52, 52*SY+30, -48, 88, PX); shoot(f'lock-{mood}'); clear()
    # Stück Hülse, das aus der Scheibe ragt: linkes Ende mit richtigem Bogen
    lath('stueck', [(0, 25, 0), (415, 25, 0)], [ch]); ortho(YAW, PIT, -20, 415*SY, -30-415*SP*CY, 30, PX); shoot(f'stub-{mood}'); clear()
elif what == 'shade':
    lights(); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .6
    def catcher():
        c = cyl('fang', (-3*MM, 0, 0), (-.6*MM, 0, 0), 300*MM, mat('fang', (.5, .5, .5), .9), 96); c.is_shadow_catcher = True
    for w, r in ((5, 114), (2.5, 105), (1.25, 80), ('lock', 42)):
        t = 34 if w == 'lock' else DISC[w][1]; o = cyl('k', (0, 0, 0), (t*MM, 0, 0), r*MM, mat('k', (.2, .2, .2), .8), 128); o.visible_camera = False; catcher()
        ortho(YAW, PIT, -(r+44)*CY, (r+44)*CY, -r-70, r+30, .55); shoot(f'shade-{mood}-{w}', 64); clear()
elif what in ('typ', 'face'):
    lights(); st, ch, kn = metals(); yw, pt = (float(arg.get('yaw', 27)), 6) if what == 'typ' else (0, 0); px = float(arg.get('px', .36)); em = mat('emaille', (.016, .017, .019), .22, coat=.7, coat_rough=.1)
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o, do_unlink=True)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = .5
    # Licht im Kamerasystem (rechts, oben, zum Betrachter): großes Fenster links oben, Streiflicht rechts, Kante hinten
    y, p = math.radians(yw), math.radians(pt); D = Vector((math.cos(p)*math.cos(y), -math.cos(p)*math.sin(y), math.sin(p))); RT = Vector((math.sin(y), math.cos(y), 0)); UP = D.cross(RT); W_ = lambda a, b, c: tuple(RT*a+UP*b+D*c)
    light('key', 'AREA', W_(-.95, 1.55, 1.25), 46, (1, .95, .88), 'k', .9, .7, target=(0, 0, 0)); light('fuell', 'AREA', W_(-1.5, -.9, 1.5), 8, (.9, .95, 1), 'k', 1.2, 1.2, target=(0, 0, 0)); light('glanz', 'AREA', W_(1.5, 1.6, 1.0), 10, (1, .97, .93), 'k', .5, .35, target=(0, 0, 0)); light('kante', 'AREA', W_(.9, 1.5, -.7), 26, (1, .96, .9), 'k', .8, .3, target=(0, 0, 0))
    for key in ('c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'cx'):
        if 'only' in arg and key not in arg['only'].split(','): continue
        h = 52; m = rubber(key, 1)
        prof = [(h+3, 0, 1), (h+2.6, 25, 1), (h+1.2, 50, 1), (h-1.6, 74, 1), (h-5.4, 93, 1), (h-4, 96, 2), (h-1.5, 98, 2), (h-1.5, 104, 2), (h-4, 106, 0), (h-10, 110, 0), (h-11.5, 114, 0), (h-11.5, 150, 0), (h-10, 154, 0), (h-1.4, 161, 0), (h, 164, 0), (h, 214, 0)] + rad(h-9, 216, 9, 0, 90, 0) + rad(9, 216, 9, 90, 180, 0) + [(0, 0, 0)]
        lath('typ', prof, [m, em, ch]); y = math.radians(yw); s_, c_ = math.sin(y), math.cos(y); g = 6
        if what == 'face': ortho(0, 0, -231, 231, -231, 231, px, (h, 0, 0))
        else: ortho(yw, pt, -225*c_-g, h*s_+225*c_+g, -225-h*.1*c_-g, 225+g, px)
        shoot(f'{what}-{mood}-{key}'); clear()

# ---------- Auswertung: Tonwerte wie in der App, Bogen, Probestapel ----------
def rgba(name):
    im = bpy.data.images.load(f'{OD}/{name}.exr'); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); a = a.reshape(h, w, 4)[::-1].copy()
    return a
def tone(a, ex=1.0):
    from PIL import Image
    al = np.clip(a[..., 3:], 0, 1); c = np.where(al > 1e-4, a[..., :3]/np.maximum(al, 1e-4), 0)*ex; c = np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14), 0, 1)**(1/2.2)
    # Randfarbe nach außen ziehen, damit beim Verkleinern kein dunkler Saum entsteht
    im = Image.fromarray((np.concatenate([c, al], -1)*255+.5).astype('uint8'), 'RGBA'); return im
if what == 'proof':
    from PIL import Image
    ex = float(arg.get('ex', 1)); MMP = PX; tiles = []
    for md in arg.get('moods', 'night').split(','):
        L = {}
        for w in DISC:
            f = f'{OD}/load-{md}-{w}.exr'
            if os.path.exists(f): L[w] = tone(rgba(f'load-{md}-{w}'), ex)
        bg = (24, 21, 19) if md == 'night' else (222, 216, 205); W, H = int(900*PX), int(560*PX); S = Image.new('RGBA', (W, H), bg+(255,)); X0, Y0 = 300*PX, 270*PX
        bar = tone(rgba(f'bar-{md}'), ex) if os.path.exists(f'{OD}/bar-{md}.exr') else None
        if bar: S.alpha_composite(bar, (0, int(Y0-(40+300*SP*CY/SY)*PX)))
        x = 0
        for w in [float(v) if '.' in v else int(v) for v in arg['stack'].split(',')]:
            t, d = DISC[w][1], DISC[w][2]; R = d/2
            def sh(n, r):
                f = f'{OD}/shade-{md}-{n}.exr'
                if os.path.exists(f) and x > 0:
                    a = rgba(f'shade-{md}-{n}'); k = Image.fromarray((np.clip(a[..., 3], 0, 1)*255).astype('uint8')); k = k.resize((round(k.width*PX/.55), round(k.height*PX/.55)), Image.BICUBIC); q = Image.new('RGBA', k.size, (0, 0, 0, 0)); q.putalpha(k); S.alpha_composite(q, (round(X0+x*SY*PX-(r+44)*CY*PX), round(Y0+x*SP*CY*PX-(r+30)*PX)))
            if d < 450: sh(w, R)
            p = (X0+x*SY*PX-(R*CY+5)*PX, Y0+x*SP*CY*PX-(R+5)*PX); S.alpha_composite(L[w], (max(0, round(p[0])), max(0, round(p[1])))); x += t+.6
        lk = f'{OD}/lock-{md}.exr'
        sh('lock', 42)
        if os.path.exists(lk): k = tone(rgba(f'lock-{md}'), ex); S.alpha_composite(k, (round(X0+x*SY*PX-52*PX), round(Y0+x*SP*CY*PX-88*PX)))
        if os.path.exists(f'{OD}/stub-{md}.exr'):
            b = tone(rgba(f'stub-{md}'), ex); xo = x+50; px0 = round(X0+xo*SY*PX-20*PX); xg = round(X0+366*SY*PX); b = b.crop((0, 0, max(1, xg-px0), b.height)); S.alpha_composite(b, (px0, round(Y0+xo*SP*CY*PX-30*PX)))
            e = bar.crop((round((300+366*SY)*PX), 0, bar.width, bar.height)); S.alpha_composite(e, (round(X0+366*SY*PX), int(Y0-(40+300*SP*CY/SY)*PX)))
        tiles.append(S)
    T = Image.new('RGB', (sum(t.width for t in tiles), tiles[0].height)); x = 0
    for t in tiles: T.paste(t.convert('RGB'), (x, 0)); x += t.width
    T.save(arg.get('out', f'{OD}/proof.png')); print(T.size)
if what == 'sheet':  # Bogen aus einzelnen Bildern zum Ansehen
    from PIL import Image
    ims = [tone(rgba(n), float(arg.get('ex', 1))) for n in arg['n'].split(',')]; W, H = sum(i.width+16 for i in ims)+16, max(i.height for i in ims)+32; S = Image.new('RGBA', (W, H*2), (24, 21, 19, 255)); S.paste((228, 222, 211, 255), (0, H, W, H*2)); x = 16
    for i in ims: S.alpha_composite(i, (x, 16)); S.alpha_composite(i, (x, H+16)); x += i.width+16
    S.convert('RGB').save(f'{OD}/sheet.png'); print(S.size)
if what == 'hall':  # unscharfe Halle: echte Blendenscheiben aus den HDR-Bildern
    from PIL import Image
    def blur(a, r):
        h, w = a.shape[:2]; P = int(r)+2; b = np.pad(a, ((P, P), (P, P), (0, 0)), 'edge'); H, W = b.shape[:2]; yy, xx = np.mgrid[-P:P+1, -P:P+1]; rr = np.hypot(xx, yy); k = np.clip(r+.5-rr, 0, 1)*(1+.35*(rr/r)**4)  # leicht heller Rand wie bei echten Linsen
        k /= k.sum(); K = np.zeros((H, W)); K[:2*P+1, :2*P+1] = k; K = np.roll(K, (-P, -P), (0, 1)); F = np.fft.rfft2(K); return np.stack([np.fft.irfft2(np.fft.rfft2(b[..., i])*F, (H, W)) for i in range(3)], -1)[P:-P, P:-P]
    G = {'day': (('sky', .80), ('sun', 1.0)), 'night': (('sky', .42), ('sun', 1.3), ('lampA', .16), ('lampB', .30), ('lampC', 1.0))}[mood]; v = arg.get('v', 'heute')
    a = sum(np.minimum(load(f'/home/user/render/fin/{v}_{mood}_{k}.exr'), 60)*g for k, g in G); D_ = int(arg.get('ds', 4)); a = a[:a.shape[0]//D_*D_, :a.shape[1]//D_*D_]; a = a.reshape(a.shape[0]//D_, D_, a.shape[1]//D_, D_, 3).mean((1, 3)); m = a.max(-1, keepdims=True); a = a*np.minimum(1, float(arg.get('lim', 15))/np.maximum(m, 1e-4))*(np.array([1, .86, .66]) if False else 1)
    for j in arg['jobs'].split('/'):   # name:x0,y0,x1,y1:radius:belichtung
        nm, cr, r, ex = j.split(':'); x0, y0, x1, y1 = [float(q) for q in cr.split(',')]; b = blur(a, float(r))*float(ex); h, w = b.shape[:2]; b = b[int(y0*h):int(y1*h), int(x0*w):int(x1*w)]; mm = b.max(-1, keepdims=True); L2 = float(arg.get('lim2', 2.2)); b = b*np.where(mm > L2, (L2+(mm-L2)*.06)/np.maximum(mm, 1e-4), 1)  # Lichter behalten ihre Farbe
        if mood == 'night': b = b*(1-np.array([0, .10, .30])*np.clip((mm-1.1)/1.2, 0, 1))
        c = np.clip((b*(2.51*b+.03))/(b*(2.43*b+.59)+.14), 0, 1)**(1/2.2); im = Image.fromarray((np.clip(c, 0, 1)*255+.5).astype('uint8')); W = int(arg.get('w', 640)); im = im.resize((W, round(W*im.height/im.width)), Image.BICUBIC); im.save(f'{OD}/hall-{mood}-{nm}.png'); print(nm, im.size)

if what == 'pack':  # Bögen für die App
    from PIL import Image
    B = APP+'/b/'; G = 3; q = int(arg.get('q', 80)); ex = {'day': float(arg.get('exd', 1.0)), 'night': float(arg.get('exn', 1.12))}
    def fit(im, wmm, hmm): return im
    for md, nm in (('night', 'nacht'), ('day', 'tag')):
        I = {str(k): tone(rgba(f'load-{md}-{k}'), ex[md]) for k in DISC}; I.update({k: tone(rgba(f'{k}-{md}'), ex[md]) for k in ('lock', 'bar', 'stub')}); P = {}; x = 0
        for k in ('25', '20', '15', '10'): P[k] = (x, 0); x += I[k].width+G
        h1 = max(I[k].height for k in ('25', '20', '15', '10')); P['5'] = (x, 0); P['2.5'] = (x, I['5'].height+G); x += I['5'].width+G; P['1.25'] = (x, 0); P['lock'] = (x, I['1.25'].height+G); W = x+max(I['1.25'].width, I['lock'].width); h1 = max(h1, I['5'].height+G+I['2.5'].height); P['bar'] = (0, h1+G); P['stub'] = (I['bar'].width+G, h1+G); H = h1+G+I['bar'].height
        S = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for k, p in P.items(): S.paste(I[k], p)
        # Farbe der Ränder unter die Transparenz ziehen (kein dunkler Saum)
        S.save(f'{B}last-{nm}.webp', quality=q, alpha_quality=92, method=6, exact=False); print(nm, S.size, os.path.getsize(f'{B}last-{nm}.webp'))
    f = lambda v: round(v/PX, 1); print('SPM{ W: %s, H: %s, %s }' % (f(W), f(H), ', '.join(f"{k}: [{f(p[0])}, {f(p[1])}]" for k, p in P.items()))); print({k: (i.width, i.height, round(i.width/PX, 1), round(i.height/PX, 1)) for k, i in I.items()})
if what == 'pack2':
    from PIL import Image
    B = APP+'/b/'; C = int(arg.get('c', 176)); K = ('c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'cx'); S = Image.new('RGBA', (C*9, C*2), (0, 0, 0, 0))
    for r, n in enumerate(('typ', 'face')):
        for i, k in enumerate(K): im = tone(rgba(f'{n}-night-{k}'), float(arg.get('ex', 1.1))); S.paste(im, (i*C+(C-im.width)//2, r*C+(C-im.height)//2))
    S.save(f'{B}arten.webp', quality=int(arg.get('q', 82)), alpha_quality=92, method=6); print(S.size, os.path.getsize(f'{B}arten.webp'))
    for m, n in (('night', 'nacht'), ('day', 'tag')):
        for a, z in (('a', ''), ('b', '-nah')):
            f = f'{OD}/hall-{m}-{a}.png'
            if os.path.exists(f): Image.open(f).save(f'{B}halle-{n}{z}.webp', quality=int(arg.get('qh', 62)), method=6); print(n+z, Image.open(f).size, os.path.getsize(f'{B}halle-{n}{z}.webp'))

if what == 'bord':  # Eichenbohle, auf der die Scheiben im Blatt stehen (6 m breit gedacht, auf 1 m verkleinert)
    src = open(HIER+'/halle.py').read(); i = src.index('def wood('); w = src[i:src.index('\ndef ', i+5)].replace("l.new(tc.outputs['Object'], sp.inputs[0])", "mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.radians(52), 0); l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], sp.inputs[0])").replace(', 1.9)', ', 40)'); exec(w)
    clear(); lights(); L, D, H, F = 6.0, .62, .27, 1/6
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.scale = (D, L+.6, H); bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .018; b.segments = 4; bpy.ops.object.shade_smooth()
    o.data.materials.append(wood('bohle', (.150, .068, .026), (.255, .130, .055), (.060, .025, .0095), plank=7, axis='y', coat=.35))
    o.scale = (F, F, F); o.location = (-D*F/2, 0, -H*F/2)
    top = D*F*1000*math.sin(math.radians(7)); ortho(0, 7, -500, 500, -H*F*1000*math.cos(math.radians(7))-.2, top+.2, float(arg.get('px', 1.7)), (0, 0, 0)); shoot(f'bord-{mood}')
if what == 'packb':
    from PIL import Image
    im = tone(rgba('bord-day'), float(arg.get('ex', 1.0))).convert('RGB'); im.save(APP+'/b/bohle.webp', quality=int(arg.get('q', 78)), method=6); print(im.size, os.path.getsize(APP+'/b/bohle.webp'))

if what in ('bahn', 'becken'):  # Laufbahn bzw. Becken mit genau der Kamera, mit der die App die Lichtspur zeichnet (trkCam3 in 77-felder.js)
    clear()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    X0, X1, Y0, Y1 = -160, 800, -150, 330; PX = float(arg.get('px', 1.0)); pool = what == 'becken'
    C, T, fov = ((4, -33, 15), (0, -1, .4), .8) if pool else ((34, -215, 96), (0, -8, 8), .82)
    d = bpy.data.cameras.new('C'); o = link(bpy.data.objects.new('C', d)); sc.camera = o; o.location = C; o.rotation_euler = (Vector(T)-Vector(C)).to_track_quat('-Z', 'Y').to_euler(); k = 320/math.tan(fov/2)
    d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 36*k/(X1-X0); d.shift_x = ((X0+X1)/2-320)/(X1-X0); d.shift_y = (130-(Y0+Y1)/2)/(X1-X0); d.clip_end = 2000; d.clip_start = .1
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = round((X1-X0)*PX), round((Y1-Y0)*PX), 100; sc.render.film_transparent = False
    sc.view_layers[0].cycles.use_denoising = True
    def face(name, pts, m, z=0): me = bpy.data.meshes.new(name); me.from_pydata([(p[0], p[1], z if len(p) < 3 else p[2]) for p in pts], [], [tuple(range(len(pts)))]); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
    def noise_mat(name, c1, c2, rough, scale, coat=0, stripe=None, bmp=0, spec=.5):
        m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6; g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t.inputs['Vector'])
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].color = (*c2, 1); l.new(t.outputs[0], r.inputs[0]); src_ = r.outputs[0]
        if stripe:
            w = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Object'], w.inputs[0]); a1 = n.new('ShaderNodeMath'); a1.operation = 'DIVIDE'; a1.inputs[1].default_value = stripe; l.new(w.outputs[0], a1.inputs[0]); a2 = n.new('ShaderNodeMath'); a2.operation = 'PINGPONG'; a2.inputs[1].default_value = 1; l.new(a1.outputs[0], a2.inputs[0]); a3 = n.new('ShaderNodeMath'); a3.operation = 'GREATER_THAN'; a3.inputs[1].default_value = .5; l.new(a2.outputs[0], a3.inputs[0])
            h = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .78; mr.inputs[4].default_value = 1.25; l.new(a3.outputs[0], mr.inputs[0]); l.new(mr.outputs[0], h.inputs['Value']); l.new(src_, h.inputs['Color']); src_ = h.outputs[0]
        l.new(src_, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
        if bmp: q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bmp; q.inputs['Distance'].default_value = .05; l.new(t.outputs[0], q.inputs['Height']); l.new(q.outputs[0], b.inputs['Normal'])
        return m
    def glow(name, c, s): m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = s; m.node_tree.links.new(e.outputs[0], n['Material Output'].inputs[0]); return m
    def cube(x, y, z, sx, sy, sz, m, rz=0): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, 0, rz)); q = bpy.context.object; q.scale = (sx, sy, sz); q.data.materials.append(m); return q
    W_ = sc.world.node_tree.nodes['Background']; [sc.world.node_tree.links.remove(q) for q in list(W_.inputs[0].links)]
    if not pool:
        W_.inputs[0].default_value = (.012, .020, .045, 1); W_.inputs[1].default_value = .55; L_, R_ = 84.39, 36.5
        def oval(o, n=90): a = [(L_/2+(R_+o)*math.sin(math.pi*i/n), -(R_+o)*math.cos(math.pi*i/n)) for i in range(n+1)]; return a+[(-x, -y) for x, y in a]
        def ring(o0, o1, m, z): a, b = oval(o0), oval(o1); N = len(a); me = bpy.data.meshes.new('r'); me.from_pydata([(x, y, z) for x, y in a]+[(x, y, z) for x, y in b], [], [(i, N+i, N+(i+1) % N, (i+1) % N) for i in range(N)]); me.update(); me.materials.append(m); link(bpy.data.objects.new('r', me))
        face('boden', [(-900, -400), (900, -400), (900, 1200), (-900, 1200)], noise_mat('dunkel', (.012, .017, .010), (.022, .030, .016), .95, .06), -.06)
        ring(9.8, 15.5, noise_mat('beton', (.20, .19, .175), (.27, .26, .24), .8, .5), .0); ring(-.05, 9.85, noise_mat('tartan', (.30, .062, .030), (.42, .098, .048), .78, 1.6, bmp=.25), .02)
        face('rasen', oval(-.35), noise_mat('gras', (.030, .085, .018), (.055, .135, .030), .95, .7, stripe=5.27, bmp=.5), .02); weiss = noise_mat('weiss', (.75, .75, .73), (.88, .88, .86), .6, 3)
        for i in range(9): ring(i*1.22-.055, i*1.22+.055, weiss, .035)
        ring(-.38, -.02, noise_mat('bord', (.6, .6, .58), (.7, .7, .68), .6, 3), .05)
        face('ziel', [(L_/2-.05, -R_), (L_/2-.05, -R_-9.76), (L_/2+.05+.18, -R_-9.76), (L_/2+.05+.18, -R_)], weiss, .045)
        def strich(x0, y0, x1, y1): cube((x0+x1)/2, (y0+y1)/2, .035, abs(x1-x0)+.16, abs(y1-y0)+.16, .01, weiss)
        FX, FY = 50, 32
        for y in (-FY, FY): strich(-FX, y, FX, y)
        for x in (-FX, 0, FX): strich(x, -FY, x, FY)
        for s in (-1, 1): strich(s*FX, -18, s*(FX-16.5), -18); strich(s*FX, 18, s*(FX-16.5), 18); strich(s*(FX-16.5), -18, s*(FX-16.5), 18)
        me = bpy.data.meshes.new('kreis'); N = 72; me.from_pydata([(9.23*math.cos(2*math.pi*i/N), 9.23*math.sin(2*math.pi*i/N), .036) for i in range(N)]+[(9.07*math.cos(2*math.pi*i/N), 9.07*math.sin(2*math.pi*i/N), .036) for i in range(N)], [], [(i, (i+1) % N, N+(i+1) % N, N+i) for i in range(N)]); me.materials.append(weiss); link(bpy.data.objects.new('kreis', me))
        bet = noise_mat('trib', (.13, .13, .125), (.19, .19, .18), .85, .4); sitz = noise_mat('sitz', (.05, .16, .46), (.07, .22, .60), .5, 2); dach = noise_mat('dach', (.05, .05, .055), (.08, .08, .085), .6, .3); stahl = noise_mat('mast', (.10, .10, .105), (.14, .14, .145), .5, 1)
        for i in range(11): cube(0, 60+i*.95, .5+i*.52, 104, 1.0, 1.05+i*1.04, bet); [cube(-45+u*18, 60+i*.95-.2, 1.2+i*1.04, 16.2, .5, .62, sitz) for u in range(6)]
        cube(0, 66.5, 15.6, 108, 13, .5, dach); [cube(x, 72, 8, .5, .5, 15.5, stahl) for x in range(-52, 53, 13)]; cube(0, 73, 6, 106, .4, 12, dach)
        lamp = glow('flut', (1, .95, .86), 260)
        for x, y in ((-78, 62), (78, 62), (-86, -62), (92, -58)):
            cube(x, y, 17, .7, .7, 34, stahl); v = Vector((-x*.75, -y*.75, 0))-Vector((0, 0, 34)); a = math.atan2(-y, -x)
            q = cube(x, y, 35, 7.5, .35, 4.2, stahl, a-math.pi/2)
            if y > 0: [cube(x+math.cos(a-math.pi/2)*u+math.cos(a)*.35, y+math.sin(a-math.pi/2)*u+math.sin(a)*.35, 35+w, .95, .1, .95, lamp, a-math.pi/2) for u in (-2.7, -.9, .9, 2.7) for w in (-1.2, 0, 1.2)]
            light('f', 'SPOT', (x, y, 35), float(arg.get('flut', 520000)), (1, .94, .85), 'k', 1.2, target=(-x*.12, -y*.10, 0)); bpy.data.objects[-1]
        for q in bpy.data.lights:
            if q.type == 'SPOT': q.spot_size = 1.75; q.spot_blend = .8; q.shadow_soft_size = 1.6
        import random; R = random.Random(4); stadt = glow('stadt', (1, .66, .34), 7)
        for i in range(150): x, y = R.uniform(-700, 700), R.uniform(330, 1150); cube(x, y, R.uniform(2, 9), R.uniform(.8, 2.6), .6, R.uniform(.7, 1.8), stadt)
    else:
        W_.inputs[0].default_value = (.05, .06, .08, 1); W_.inputs[1].default_value = .25; Lx, By = 12.5, 7.5
        flie = noise_mat('fliese', (.42, .40, .36), (.52, .50, .455), .28, 1.2); wand = noise_mat('wand', (.10, .11, .12), (.14, .15, .16), .7, .4)
        for x0, x1, y0, y1 in ((-60, 60, -60, -By), (-60, 60, By, 60), (-60, -Lx, -By, By), (Lx, 60, -By, By)): cube((x0+x1)/2, (y0+y1)/2, -.5, x1-x0, y1-y0, 1, flie)
        for x0, x1, y0, y1 in ((-Lx, Lx, -By-.0, -By+.0), ): pass
        kante = noise_mat('kante', (.70, .69, .64), (.8, .79, .74), .3, 2)
        for x, y, sx, sy in ((0, -By-.15, 2*Lx+.6, .3), (0, By+.15, 2*Lx+.6, .3), (-Lx-.15, 0, .3, 2*By), (Lx+.15, 0, .3, 2*By)): cube(x, y, .03, sx, sy, .10, kante)
        m = bpy.data.materials.new('grund'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; g = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .55; nz.inputs['Detail'].default_value = 3; l.new(g.outputs['Object'], nz.inputs['Vector']); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'LINEAR_LIGHT'; mx.inputs[0].default_value = .55; l.new(g.outputs['Object'], mx.inputs[6]); l.new(nz.outputs[1], mx.inputs[7])
        vo = n.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .95; l.new(mx.outputs[2], vo.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (.46, .95, 1, 1); r.color_ramp.elements[1].position = .5; r.color_ramp.elements[1].color = (.012, .19, .30, 1); q9 = r.color_ramp.elements.new(.10); q9.color = (.040, .42, .55, 1); l.new(vo.outputs['Distance'], r.inputs[0])
        l.new(r.outputs[0], b.inputs['Base Color']); l.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = float(arg.get('gl', .55)); face('grund', [(-Lx, -By), (Lx, -By), (Lx, By), (-Lx, By)], m, -1.4)
        dk = noise_mat('linie', (.010, .035, .07), (.014, .045, .085), .5, 2); [cube(0, -By+1.25+i*2.5, -1.36, 2*Lx-4, .26, .02, dk) for i in range(6)]
        for x0, y0, x1, y1 in ((-Lx, -By, Lx, -By), (Lx, -By, Lx, By), (Lx, By, -Lx, By), (-Lx, By, -Lx, -By)): face('w', [(x0, y0, -1.4), (x1, y1, -1.4), (x1, y1, 0), (x0, y0, 0)], m)
        ws = bpy.data.materials.new('wasser'); ws.use_nodes = True; n, l = ws.node_tree.nodes, ws.node_tree.links; tr = n.new('ShaderNodeBsdfRefraction'); tr.inputs[0].default_value = (.80, .97, 1, 1); tr.inputs['IOR'].default_value = 1.12; tr.inputs[1].default_value = 0; gl = n.new('ShaderNodeBsdfGlossy'); gl.inputs[1].default_value = .03; fr = n.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.33; mi = n.new('ShaderNodeMixShader'); l.new(fr.outputs[0], mi.inputs[0]); l.new(tr.outputs[0], mi.inputs[1]); l.new(gl.outputs[0], mi.inputs[2]); l.new(mi.outputs[0], n['Material Output'].inputs[0])
        t1 = n.new('ShaderNodeTexNoise'); t1.inputs['Scale'].default_value = 1.7; t1.inputs['Detail'].default_value = 4; g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t1.inputs['Vector']); q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .55; q.inputs['Distance'].default_value = .09; l.new(t1.outputs[0], q.inputs['Height']); [l.new(q.outputs[0], v.inputs['Normal']) for v in (tr, gl, fr)]; face('wasser', [(-Lx, -By), (Lx, -By), (Lx, By), (-Lx, By)], ws, -.12)
        rot, wei = noise_mat('rot', (.62, .04, .03), (.72, .06, .045), .35, 2), noise_mat('wei', (.8, .8, .78), (.88, .88, .86), .35, 2)
        for i in range(1, 6):
            y = -By+i*2.5; bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=.075, depth=2*Lx, location=(0, y, -.09), rotation=(0, math.pi/2, 0)); bpy.context.object.data.materials.append(wei)
            for j in range(25): bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=.082, depth=.5, location=(-Lx+.5+j*1.0, y, -.09), rotation=(0, math.pi/2, 0)); bpy.context.object.data.materials.append(rot)
        for i in range(6): y = -By+1.25+i*2.5; [cube(s*(Lx+.65), y, .38, .62, .62, .56, wand) for s in (-1, 1)]; [cube(s*(Lx+.62), y, .70, .74, .66, .07, kante) for s in (-1, 1)]
        for x in (-8, 0, 8): light('d', 'AREA', (x, 4, 9), 420, (1, .88, .72), 'k', 1.4, 10, target=(x, 0, 0))
        light('v', 'AREA', (0, -26, 7), 240, (.7, .82, 1), 'k', 16, 3, target=(0, 0, 0)); cube(0, 17, 4, 70, .4, 9, wand); fen = glow('fen', (.10, .20, .62), .34); rahm = noise_mat('rahm', (.03, .03, .035), (.04, .04, .045), .5, 1)
        for x in range(-24, 25, 6): cube(x, 16.7, 4.6, 3.6, .1, 5, fen); [cube(x+u, 16.6, 4.6, .10, .1, 5, rahm) for u in (-.6, .6)]; [cube(x, 16.6, 4.6+u, 3.6, .1, .10, rahm) for u in (-1, .9)]
        lam = glow('lam', (1, .84, .62), 5); [cube(x, y, 9.2, 5.5, .28, .1, lam) for x in (-15, 0, 15) for y in (-2, 9)]
    shoot(what, int(arg.get('spp', 64)))
if what == 'packc':
    from PIL import Image
    B = APP+'/b/'
    for k in ('bahn', 'becken'):
        if os.path.exists(f'{OD}/{k}.exr'): im = tone(rgba(k), float(arg.get('ex', 1))).convert('RGB'); im.save(f'{B}{k}.webp', quality=int(arg.get('q', 70)), method=6); print(k, im.size, os.path.getsize(f'{B}{k}.webp'))
