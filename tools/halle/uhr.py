"""Hallenuhr an der Putzwand für das Eingabe-Blatt.  ./wr.sh uhr.py g=sky|sunM|sun|sunA|lampe|mond|glasT|glasN|zeiger|geo w=… spp=… o=ordner
Maße: 1 Einheit = 1/240 des Uhrenfelds in der App, Außenring r=116 = 200 mm. Wand y=0, Kamera blickt nach +y, parallel."""
import sys, math, os, time
from lib import *
import numpy as np
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'sky'); OUT = '/home/user/render/' + arg.get('o', 'uhr'); os.makedirs(OUT, exist_ok=True)
E = .200/116                                        # m je Einheit
FELD = [float(v) for v in arg.get('feld', '-170,470,-230,340').split(',')]  # x0,x1,y0,y1 in Einheiten ab Uhrmitte, y nach unten
if G == 'zeiger': FELD = [-20, 20, -116, 36]
sc = reset(); V = Vector

def dreh(name, P, m, n=256):                        # Drehkörper um y, Profil (r, y)
    v, f = [], []
    for r, y in P: v += [(r*math.cos(math.tau*i/n), y, r*math.sin(math.tau*i/n)) for i in range(n)]
    for k in range(len(P)-1): f += [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(38); return o
bogen = lambda cx, cy, r, a0, a1, n=18: [(cx+r*math.cos(math.radians(a0+(a1-a0)*k/n)), cy-r*math.sin(math.radians(a0+(a1-a0)*k/n))) for k in range(n+1)]   # Winkel 90° zeigt zur Kamera (-y)

def putzwand():
    m = mat('putz', (.80, .77, .70), .86, spec=.25); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord')
    def ns(sc_, det, st=None, rough=.55):
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = rough; src = tc.outputs['Object']
        if st: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; mp.inputs['Rotation'].default_value = (0, .5, 0); l.new(src, mp.inputs[0]); src = mp.outputs[0]
        l.new(src, t.inputs['Vector']); return t
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70; r.color_ramp.elements[0].color = (.735, .705, .640, 1); r.color_ramp.elements[1].color = (.825, .800, .738, 1); l.new(ns(3.2, 6).outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    pr = None
    for t, st, d in ((ns(5, 3, (1, 1, 3.2)), .55, .012), (ns(42, 5, None, .62), .40, .0022), (ns(420, 2), .22, .00035)):
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = st; bp.inputs['Distance'].default_value = d; l.new(t.outputs[0], bp.inputs['Height'])
        if pr: l.new(pr.outputs[0], bp.inputs['Normal'])
        pr = bp
    l.new(pr.outputs[0], b.inputs['Normal']); return m

def uhr():
    lack = mat('lack', (.012, .014, .013), .20, coat=1, coat_rough=.045); n, l, b = nodes(lack); tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 60; w.inputs['Detail'].default_value = 3; l.new(tc.outputs['Object'], w.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .05; bp.inputs['Distance'].default_value = .002; l.new(w.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Coat Normal'])
    messing = mat('messing', (.78, .56, .24), .20, metal=1); innen = mat('innen', (.70, .67, .60), .6); blatt = mat('blatt', (.80, .80, .80), .95, spec=0)
    R = .200
    dreh('gehaeuse', [(R-.004, 0), (R-.0005, -.003), (R, -.006), (R, -.024)] + bogen(R-.0125, -.026, .0125, 0, 160, 36) + [(R-.0238, -.0305)], lack)
    dreh('ring', [(R-.0226, -.0270)] + bogen(R-.0262, -.0312, .0036, 0, 180, 24) + [(R-.0298, -.0270)], messing)
    dreh('laibung', [(R-.0290, -.0290), (R-.0286, -.0100)], innen); dreh('blatt', [(R-.0284, -.0110), (1e-6, -.0110)], blatt)
    # Leerrohr mit zwei Schellen, überstrichen
    rohr = mat('rohr', (.77, .74, .67), .42, coat=.25, coat_rough=.25); cyl('rohr', (0, -.0085, .196), (0, -.0085, .62), .0072, rohr, 40)
    for z in (.268, .372):
        box('schelle', (-.019, -.0022, z-.0065), (.019, 0, z+.0065), rohr, .0009); dreh_ = cyl('sb', (0, -.0085, z-.0065), (0, -.0085, z+.0065), .0088, rohr, 40)
        for s in (-1, 1): cyl('schr', (s*.0148, -.0036, z), (s*.0148, -.0018, z), .0027, rohr, 20)
    return messing

def sonne(az, el, fleck, X0=2.4, ang=.55, e=4., b=.022, pan=(.17, .23), rows=4, cols=4):
    """Fenster mit Sprossen und Rundbogen in der Seitenwand (Ebene x = -X0 bzw. +X0). az: Grad von der Wandnormale, minus = von links; el: Höhe; fleck: Wandpunkt, den die Fenstermitte trifft"""
    a, h = math.radians(az), math.radians(el); d = V((-math.sin(a)*math.cos(h), math.cos(a)*math.cos(h), -math.sin(h)))
    o = light('sonne', 'SUN', (0, 0, 0), e, soft=math.radians(ang)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    X = -X0 if az < 0 else X0; t = (fleck[0]-X)/d[0]; cy, cz = -t*d[1], fleck[1]-t*d[2]; m = mat('gobo', (0, 0, 0), 1, spec=0); W, H = cols*pan[0], rows*pan[1]; L = []
    def bx(y0, y1, z0, z1): L.append(box('gobo', (X-.012, y0, z0), (X+.012, y1, z1), m))
    bx(cy-W/2-8, cy-W/2, cz-9, cz+9); bx(cy+W/2, cy+W/2+8, cz-9, cz+9); bx(cy-W/2, cy+W/2, cz-H/2-9, cz-H/2)
    for k in range(1, cols): y = cy-W/2+k*pan[0]; bx(y-b/2, y+b/2, cz-H/2, cz+H/2+W/2)
    for k in range(1, rows+1): z = cz-H/2+k*pan[1]; bx(cy-W/2, cy+W/2, z-b/2, z+b/2)
    N = 40; zz = cz+H/2; v, f = [], []
    for i in range(N+1): q = math.pi*i/N; c, s_ = math.cos(q), math.sin(q); v += [(X, cy+W/2*c, zz+W/2*s_), (X, cy+9*c, zz+9*s_)]
    for i in range(N): f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
    me = bpy.data.meshes.new('gobo'); me.from_pydata(v, [], f); me.update(); me.materials.append(m); L.append(link(bpy.data.objects.new('gobo', me)))
    for o in L: o.visible_camera = o.visible_diffuse = o.visible_glossy = False

if G == 'zeiger':
    lack = mat('zlack', (.006, .0065, .007), .46, spec=.35, coat=.22, coat_rough=.16); messing = mat('messing', (.80, .58, .26), .20, metal=1); bein = mat('bein', (.80, .76, .66), .28, coat=.7, coat_rough=.08)
    import bmesh
    def blech(P, y0, y1, m, fase):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x*E, y0, -y*E)) for x, y in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, y1-y0, 0), verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); o = link(bpy.data.objects.new('b', me)); q = o.modifiers.new('b', 'BEVEL'); q.width = fase; q.segments = 4; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(40); return o
    # Blattzeiger: am Fuß 3,4, größte Breite 5,6 bei 58, dann schlank bis zum Griff; Gegengewicht unten. y nach unten in Einheiten
    prof = [(2.6, 26), (2.2, 10), (2.7, -4), (3.3, -26), (4.1, -50), (4.4, -62), (3.6, -76), (2.2, -88), (1.7, -100)]
    P = [(x, y) for x, y in prof] + [(-x, y) for x, y in reversed(prof)]; blech(P, 0, .0024, lack, .0010)
    dreh('gegen', [(1e-6, -.0004)] + [(5.6*E, -.0004)] + bogen(5.6*E, .0010, .0014, 90, 0, 6) + [(6.4*E, .0030)], lack).location = (0, 0, -27*E)
    dreh('nabe', [(1e-6, -.0066), (3.4*E, -.0066)] + bogen(3.4*E, -.0048, .0018, 90, 0, 8) + [(4.5*E, -.0030), (8.2*E, -.0026)] + bogen(8.2*E, -.0012, .0014, 90, 0, 8) + [(9.0*E, .0030)], messing)
    # Griff: gedrehter Messingknopf mit Einlage aus Bein (Farbe kommt in der App darüber)
    g = dreh('griff', [(1e-6, -.0052), (6.0*E, -.0052), (6.05*E, -.0064)] + bogen(8.0*E, -.0062, 1.95*E, 150, 0, 14) + [(9.95*E, .0030)], messing); g.location = (0, 0, 99*E); e = dreh('einl', [(1e-6, -.0050), (6.1*E, -.0050)], bein); e.location = (0, -.0004, 99*E)
    w = sc.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.92, .95, 1, 1); w.inputs[1].default_value = .26
    light('a', 'AREA', (-.5, -.8, .9), 24, (1, .97, .92), size=.8, size_y=.4, target=(0, 0, .08)); light('b', 'AREA', (.6, -.9, -.2), 3, (.85, .92, 1), size=.5, target=(0, 0, .08)); sc.render.film_transparent = True
else:
    wand = box('wand', (-3, 0, -3), (4, .1, 3), putzwand()); uhr()
    w = sc.world.node_tree.nodes['Background']
    if G == 'sky':     # weiches Fensterlicht von links oben, Aufhellung aus dem Raum
        light('f', 'AREA', (-1.9, -1.7, 1.6), 62, (.93, .97, 1), size=1.5, size_y=2.2, target=(.1, 0, 0)); light('f2', 'AREA', (2.6, -3.2, .8), 26, (1, .97, .92), size=2.4, size_y=2.4, target=(.3, 0, 0)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .30
    elif G == 'sun': sonne(A_('az', -58.), A_('el', 31.), (A_('fx', .10), A_('fz', .02)), e=8.5)
    elif G == 'sunM': sonne(A_('az', -60.), A_('el', 13.), (A_('fx', .12), A_('fz', .0)), ang=.7, e=8.5)
    elif G == 'sunA': sonne(A_('az', 57.), A_('el', 10.), (A_('fx', .02), A_('fz', .02)), ang=.7, e=8.0)
    elif G == 'mond': sonne(A_('az', -56.), A_('el', 36.), (A_('fx', .52), A_('fz', -.10)), e=8.0)
    elif G == 'lampe':
        light('l', 'SPOT', (.02, -.62, 1.10), 46, (1, 1, 1), target=(.03, 0, -.12), spot=math.radians(74), blend=.95, soft=.075); light('l2', 'AREA', (.0, -1.6, 1.9), 5, (1, 1, 1), size=.6, target=(.1, 0, 0)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .010
    elif G.startswith('glas'):   # nur die Spiegelung im gewölbten Glas
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o.name.split('.')[0] != 'wand': o.hide_render = True
        bpy.data.objects['wand'].hide_render = True; g = mat('glas', (0, 0, 0), .012, spec=.5); a, h = .1716, .0125; R = (a*a+h*h)/(2*h); dreh('kuppel', [(a*k/60, -.0310-(math.sqrt(R*R-(a*k/60)**2)-(R-h))) for k in range(60, 0, -1)]+[(1e-6, -.0310-h)], g)
        def karte(x, z, bw, bh, cols, rows, s, col, bogen_=True):
            em = emit('em', col, s); y = -9.
            for i in range(cols):
                for j in range(rows):
                    x0 = x-bw/2+i*bw/cols+.05; x1 = x-bw/2+(i+1)*bw/cols-.05; z0 = z-bh/2+j*bh/rows+.05; z1 = z-bh/2+(j+1)*bh/rows-.05; box('k', (x0, y, z0), (x1, y+.01, z1), em)
            if bogen_:
                for i in range(cols):
                    x0 = x-bw/2+i*bw/cols+.05; x1 = x-bw/2+(i+1)*bw/cols-.05; n_ = 10; t = [(x0+(x1-x0)*q/n_) for q in range(n_+1)]; f_ = lambda q: z+bh/2+.05+math.sqrt(max((bw/2)**2-(q-x)**2, 0))-.08; vv = [(q, y, z+bh/2+.05) for q in t]+[(q, y, max(f_(q), z+bh/2+.06)) for q in reversed(t)]; me = bpy.data.meshes.new('k'); me.from_pydata(vv, [], [tuple(range(len(vv)))]); me.update(); me.materials.append(em); link(bpy.data.objects.new('k', me))
        if G == 'glasT': karte(-1.55, .72, 1.75, 2.5, 4, 6, 6, (.92, .97, 1)); karte(.62, .72, 1.75, 2.5, 4, 6, 3.6, (.92, .97, 1))
        else:
            for x, z, s in ((-1.05, 1.02, 1), (.30, 1.30, .78), (1.30, 1.44, .62)): c = cyl('lk', (x, -9, z), (x, -8.98, z), .26*s, emit('lk', (1, .80, .55), 9), 48)
            karte(-1.55, -.75, .9, 1.4, 3, 4, .5, (.45, .6, 1))
W, H = (FELD[1]-FELD[0]), (FELD[3]-FELD[2]); w = A_('w', 1664); r = sc.render; r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
c = bpy.data.cameras.new('C'); c.type = 'ORTHO'; c.ortho_scale = max(W, H)*E; k = link(bpy.data.objects.new('C', c)); k.location = ((FELD[0]+FELD[1])/2*E, -4, -(FELD[2]+FELD[3])/2*E); k.rotation_euler = (math.pi/2, 0, 0); c.clip_end = 60; sc.camera = k
t0 = time.time()
if G == 'zeiger':   # freigestellt mit Alpha
    q = sc.cycles; q.samples = A_('spp', 160); q.use_denoising = True; q.max_bounces = 5; z = sc.render.image_settings; z.file_format = 'PNG'; z.color_mode = 'RGBA'; z.color_depth = '16'; sc.render.filepath = f'{OUT}/zeiger.png'; bpy.ops.render.render(write_still=True); print('== zeiger')
else:
    N_ = f"{G}{arg.get('n', '')}"; render(f'{OUT}/{N_}.exr', spp=A_('spp', 64), bounces=5, thresh=A_('th', .012)); print('==', G, round(time.time()-t0, 1), 's')
