"""Stoppuhren an der Messingstange (Bestleistungen, Seite Ausdauer).
./wr.sh stopp.py teil=uhr|krone|glas|stange g=tag|nacht w=… spp=… o=stopp       freigestellt mit Deckkraft
./wr.sh stopp.py teil=wand bau=breit|hoch g=sky|sun|sunM|sunA|lampe|mond w=…     gestrichene Bretter
Maß: 1 mm = .01 Einheiten (Licht wie beim Rack). Mitte des Zifferblatts in x=z=0, Stange in z=80 mm, Kamera blickt nach +y, parallel."""
import sys, os, time
from werk import *
import numpy as np, wandlicht, bmesh
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'tag'); T = arg.get('teil', 'uhr'); BAU = arg.get('bau', 'breit'); OUT = '/home/user/render/'+arg.get('o', 'stopp'); os.makedirs(OUT, exist_ok=True)
sc = reset(); V = Vector; r = sc.render; t0 = time.time(); E = .01; ZS = 80; RS = 4.2
FELD = {'uhr': (-34, 34, -34, 92), 'krone': (-34, 34, -34, 92), 'glas': (-24, 24, -24, 24), 'stange': (-212, 212, -20, 20)}.get(T)
def drehy(P, m, n=480, ecke=34, mod=None):      # Drehkörper um y, Profil (r, y) in mm
    v, f = [], []
    for q, y in P:
        for i in range(n): a = math.tau*i/n; q2 = q+(mod(q, y, a) if mod else 0); v.append((q2*math.cos(a)*E, y*E, q2*math.sin(a)*E))
    for k in range(len(P)-1): f += [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)]
    o = netz_('d', v, f, m, True, ecke); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def drehz(P, m, ort=(0, -6, 0), n=240, ecke=34, mod=None, kipp=0):
    v, f = [], []
    for q, z in P:
        for i in range(n): a = math.tau*i/n; q2 = q+(mod(q, z, a) if mod else 0); v.append((q2*math.cos(a)*E, q2*math.sin(a)*E, z*E))
    for k in range(len(P)-1): f += [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)]
    o = netz_('d', v, f, m, True, ecke); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.matrix_world = Matrix.Translation(V(ort)*E) @ Matrix.Rotation(math.radians(kipp), 4, 'Y'); return o
def bogen(cx, cy, q, a0, a1, n=14): return [(cx+q*math.cos(math.radians(a0+(a1-a0)*k/n)), cy+q*math.sin(math.radians(a0+(a1-a0)*k/n))) for k in range(n+1)]
def draht(P, q, m, zykl=False):
    cu = bpy.data.curves.new('k', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = q*E; cu.bevel_resolution = 8; sp = cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u = zykl; cu.use_fill_caps = True
    for a, p in zip(sp.points, P): a.co = (p[0]*E, p[1]*E, p[2]*E, 1)
    o = link(bpy.data.objects.new('k', cu)); cu.materials.append(m); sp.use_smooth = True; return o
def glatt(P, ds=.22):                          # Catmull-Rom, gleichmäßig abgetastet
    P = np.array(P, float); o = []
    for i in range(len(P)-1):
        a, b, c, d = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
        for u in np.linspace(0, 1, 40, endpoint=False): o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    o.append(P[-1]); o = np.array(o); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]); t = np.arange(0, s[-1], ds); return np.stack([np.interp(t, s, o[:, k]) for k in range(3)], 1), t
def litze(P, R, farben, gang=5.4, ph=0):       # geschlagene Kordel aus drei Strängen
    P, s = glatt(P); tg = np.gradient(P, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; n1 = np.zeros_like(P); q = np.cross(tg[0], (0, 1, .3)); q /= np.linalg.norm(q)
    for i in range(len(P)): q = q-tg[i]*q.dot(tg[i]); q /= np.linalg.norm(q); n1[i] = q
    n2 = np.cross(tg, n1)
    for k, m in enumerate(farben): a = math.tau*(s/gang+k/3)+ph; draht((P+R*.54*(np.cos(a)[:, None]*n1+np.sin(a)[:, None]*n2)).tolist(), R*.60, m)
def uhr(krone=True):
    chrom = metall('chrom', (.86, .855, .84), .075); chrom2 = metall('chrom2', (.80, .795, .78), .16); weiss = mat('weiss', (.80, .79, .75), .42); blatt = mat('blatt', (.835, .825, .79), .30, coat=.55, coat_rough=.07)
    muenz = lambda q, y, a: -.34*(.5+.5*math.cos(a*150))**2
    drehy([(18, 0), (25.2, -.8), (27.0, -2.8), (27.5, -5.4), (27.2, -7.6), (26.3, -8.5)], chrom)
    drehy([(26.3, -8.5), (27.2, -8.8), (27.6, -9.3), (27.6, -11.0), (27.3, -11.5), (26.7, -11.7)], chrom2, n=1200, mod=muenz)
    drehy([(26.7, -11.6)]+bogen(25.25, -11.5, 1.55, -10, -165, 26)+[(23.55, -11.9), (23.35, -11.9), (22.95, -11.2), (22.85, -10.4)], chrom)
    drehy([(22.85, -10.5), (22.45, -8.9)], weiss)
    # Zifferblatt: leicht gewölbt, zwei vertiefte kleine Zifferblätter
    N, K = 720, 250; an = np.linspace(0, math.tau, N, endpoint=False); q = np.linspace(0, 22.7, K); Q, A = np.meshgrid(q, an, indexing='ij'); x, z = Q*np.cos(A), Q*np.sin(A)
    y = -8.95-.45*(1-(Q/22.7)**2)
    for zc in (9.9, -9.9): d = np.hypot(x, z-zc); t = np.clip((6.35-d)/.42+.5, 0, 1); y = y+.34*t*t*(3-2*t)
    v = np.stack([x*E, y*E, z*E], -1).reshape(-1, 3); i = np.arange(N*K).reshape(K, N); j = np.roll(i, -1, 1); netz_('blatt', v.tolist(), np.stack([i[:-1], i[1:], j[1:], j[:-1]], -1).reshape(-1, 4).tolist(), blatt, True, 0)
    # Hals, Bügel, Drücker
    drehz([(4.7, 24.0), (4.7, 28.3), (5.7, 28.9), (5.7, 30.3), (5.1, 30.8), (3.1, 30.9), (3.1, 33.5)], chrom)
    if krone: kron(chrom2)
    draht([(10.6*math.cos(a), -6, 35.4+11.6*math.sin(a)) for a in np.linspace(math.radians(-40), math.radians(220), 90)], 1.35, chrom)
    for s in (-1, 1): cyl('zapfen', (s*4.5*E, -6*E, 28.0*E), (s*9.2*E, -6*E, 28.0*E), 1.0*E, chrom, 32); bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1.75*E, location=(s*8.15*E, -6*E, 28.0*E)); o = bpy.context.object; o.data.materials.append(chrom); o.data.shade_smooth()
    drehz([(2.0, 25.5), (2.0, 29.9)], chrom, kipp=45); drehz([(2.0, 29.7), (3.1, 29.7), (3.45, 30.1), (3.45, 32.0)]+[(3.45-1.2*(1-math.cos(t)), 32.0+1.3*math.sin(t)) for t in np.linspace(0, math.pi/2, 8)]+[(0, 33.5)], chrom, kipp=45)
def kron(m): drehz([(3.0, 32.6), (5.6, 32.6), (6.25, 33.2), (6.25, 38.8), (5.8, 39.8), (4.4, 40.7), (2.3, 41.2), (0, 41.3)], m, n=600, mod=lambda q, z, a: -.42*(.5+.5*math.cos(a*26))**3 if 32.9 < z < 39.2 else 0)
def kordel():
    c1 = mat('garn', (.80, .75, .64), .82); c2 = mat('garnR', (.50, .014, .014), .82)
    for m in (c1, c2): eb(m, (ns(m, 700, 3, .6, (1, 1, .3)), .5, .0016))
    for s in (-1, 1): litze([(s*1.7, -3.4, 50.0), (s*1.7, -3.6, 47.0), (s*1.7, -4.8, 44.9), (s*1.7, -7.0, 44.4), (s*1.7, -8.6, 46.0), (s*1.72, -9.0, 48.5), (s*1.6, -8.6, 53), (s*1.45, -8.2, 62), (s*1.45, -8.8, 70), (s*1.5, -11.2, 76), (s*1.5, -11.6, 80), (s*1.5, -10.0, 83.8), (s*1.5, -6.4, 85.6), (s*1.5, -2.4, 84.4)], 1.34, (c1, c1, c2), ph=s*.9)
    litze([(-3.9, -5.0, 51.6), (-3.7, -8.2, 51.1), (-2.5, -10.9, 50.8), (0, -11.6, 50.7), (2.5, -10.9, 50.8), (3.7, -8.2, 51.1), (3.9, -5.0, 51.6)], 1.34, (c1, c1, c2), ph=.4)
def stange():
    me = metall('messing', (.82, .57, .24), .15); me2 = metall('messing2', (.80, .55, .23), .22); q = lambda P: [(x*E, y*E) for x, y in P]
    drehx('rohr', q([(-192, RS), (192, RS)]), me, 200).location = (0, -6*E, 0)
    for s in (-1, 1):
        P_ = [(190, RS), (190, 4.9), (191.5, 5.1), (193, 4.9), (193.4, 3.0)]+[(199.2-6.6*math.cos(t), 6.6*math.sin(t)) for t in np.linspace(.55, math.pi, 30)]; drehx('kugel', q([(s*x, y) for x, y in P_]), me, 160).location = (0, -6*E, 0)
        P_ = [(170, RS), (170, 5.4), (170.7, 6.0), (172, 6.0), (172.5, 5.6), (177.5, 5.6), (178, 6.0), (179.3, 6.0), (180, 5.4), (180, RS)]; drehx('muffe', q([(s*x, y) for x, y in P_]), me2, 160).location = (0, -6*E, 0)
        o = drehy([(0, -1.6), (7.5, -1.6), (8.6, -2.0), (10.4, -1.6), (11.2, -.6), (11.3, 0)], me2, 160); o.location = (s*175*E, 0, 0)
def umwelt(oben, unten, st, fenster=None):    # Spiegelbild fürs Metall: hell von oben, dunkel von unten
    w = sc.world.node_tree; n, l = w.nodes, w.links; tc = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], se.inputs[0]); ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .36; ra.color_ramp.elements[1].position = .70; ra.color_ramp.elements[0].color = (*unten, 1); ra.color_ramp.elements[1].color = (*oben, 1)
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .5; mu.inputs[2].default_value = .5; l.new(se.outputs[2], mu.inputs[0]); l.new(mu.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = st
def licht_teil():
    sc.render.film_transparent = True
    if G == 'tag':
        light('k', 'AREA', (-2.6, -2.8, 2.6), 300, (1, .975, .94), size=1.7, size_y=2.2, target=(0, 0, 0)); light('s', 'AREA', (2.8, -2.4, .9), 60, (.90, .95, 1), size=1.6, size_y=1.8, target=(0, 0, 0)); light('u', 'AREA', (0, -1.4, -1.9), 24, (1, .93, .84), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((.92, .95, 1), (.040, .038, .036), .52)
        # dunkle Streifen im Spiegelbild: der Raum hinter der Kamera
        d = mat('dunkel', (.004, .004, .004), 1, spec=0)
        for x0, x1, z0, z1 in ((-.9, .5, -9, 9), (1.6, 2.2, -9, 9)): o = box('raum', (x0, -9.02, z0), (x1, -9.0, z1), d); o.visible_camera = o.visible_shadow = o.visible_diffuse = False
    else: light('k', 'AREA', (.15, -1.7, 2.5), 235, (1, .82, .60), size=.8, size_y=.6, target=(0, 0, 0)); light('s', 'AREA', (-2.6, -1.8, .6), 26, (.55, .72, 1), size=1.2, size_y=1.6, target=(0, 0, 0)); light('u', 'AREA', (0, -1.6, -1.6), 10, (1, .78, .52), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((1, .84, .62), (.012, .012, .014), .13)
def ortho(x0, x1, z0, z1, w):
    W, H = (x1-x0)*E, (z1-z0)*E; c = bpy.data.cameras.new('C'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); k = link(bpy.data.objects.new('C', c)); k.location = ((x0+x1)/2*E, -4, (z0+z1)/2*E); k.rotation_euler = (math.pi/2, 0, 0); c.clip_end = 60; sc.camera = k
    r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
def bretter(W, H):
    lk = mat('oel', (.016, .066, .045), .36, spec=.45, coat=.18, coat_rough=.22); fa = ns(lk, 34, 6, .62, (1, 1, .045)); gr = ns(lk, 2.2, 5, .6, (1, 1, .5)); f = mische(lk, rechn(lk, 'MULTIPLY', rechn(lk, 'SUBTRACT', gr, .30), 2.2, True), (.0105, .0545, .0300), (.0200, .0860, .0490))
    f = mische(lk, rechn(lk, 'MULTIPLY', rechn(lk, 'SUBTRACT', fa, .44), 1.9, True), f, (.0085, .0430, .0240)); oi = nodes(lk)[0].new('ShaderNodeObjectInfo'); f = mische(lk, rechn(lk, 'MULTIPLY', oi.outputs['Random'], .30), f, (.024, .100, .058))
    # abgestoßene Stellen: helle Grundierung, vor allem an den Kanten
    n, l, b = nodes(lk); g = n.new('ShaderNodeNewGeometry'); be = n.new('ShaderNodeBevel'); be.inputs[0].default_value = .016; be.samples = 5; d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(be.outputs[0], d.inputs[0]); l.new(g.outputs['Normal'], d.inputs[1]); k = rechn(lk, 'MULTIPLY', rechn(lk, 'SUBTRACT', 1., d.outputs['Value']), 5., True)
    c = rechn(lk, 'MULTIPLY', rechn(lk, 'SUBTRACT', rechn(lk, 'ADD', ns(lk, 26, 6, .66), rechn(lk, 'MULTIPLY', k, .30)), .725), 26, True); f = mische(lk, c, f, (.30, .27, .21)); l.new(f, b.inputs['Base Color'])
    l.new(rechn(lk, 'ADD', .27, rechn(lk, 'MULTIPLY', fa, .22)), b.inputs['Roughness']); eb(lk, (fa, .60, .0085), (ns(lk, 210, 3, .6, (1, 1, .06)), .42, .0022), (ns(lk, 11, 3), .18, .010), (rechn(lk, 'SUBTRACT', 1., c), .5, .0016))
    B_, rng = .70, np.random.default_rng(5); n_ = int(W/B_)+3; x = -n_/2*B_+.13
    for i in range(n_):
        y = float(rng.uniform(-.004, .004)); o = box('brett', (x+.005, y, -H), (x+B_-.005, .12, H), lk, .020); x += B_
        for z in (H/2-.10, -H/2+.10):
            for q in (.14, B_-.14): bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.021, location=(x-B_+q, y+.0135, z)); bpy.context.object.data.materials.append(lk); bpy.context.object.data.shade_smooth()
    box('grund', (-9, .10, -9), (9, .14, 9), mat('schwarz', (.004, .008, .006), 1))
def licht_wand(m, H):
    w = sc.world.node_tree.nodes['Background']; FE = dict(pan=(.34, .36), rows=2, cols=3)
    if G == 'sky': light('f', 'AREA', (-3.0, -2.9, 2.9), 215, (.93, .97, 1), size=2.0, size_y=2.6, target=(.0, 0, m)); light('f2', 'AREA', (3.4, -4.2, 1.6), 70, (1, .97, .92), size=2.6, size_y=2.4, target=(.2, 0, m)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .26
    elif G == 'lampe': light('l', 'SPOT', (.35, -2.9, m+2.0), 620, (1, 1, 1), target=(.30 if BAU == 'breit' else 0, .2, m+(.10 if BAU == 'breit' else .45)), spot=math.radians(44.), blend=1., soft=.30); light('l2', 'AREA', (1.4, -2.6, m+1.5), 22, (1, 1, 1), size=1.2, target=(.3, 0, m)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .010
    else:
        az, el, fx, X0, e, b = {'sun': (-44., 27., .42, 3.0, 8.5, .040), 'sunM': (-52., 13., .55, 3.0, 8.5, .040), 'sunA': (52., 11., .42, 3.0, 8.0, .040), 'mond': (-50., 36., -.55, 3.6, 8.0, .032)}[G]
        wandlicht.sonne(az, el, (A_('fx', fx if BAU == 'breit' else fx*.35), A_('fz', m+(.05 if BAU == 'breit' else .42))), X0=X0, ang=A_('ang', 1.6), e=e, b=b, **FE)
if T == 'wand':
    W, H = {'breit': (2.60, 1.52), 'hoch': (1.90, 2.70)}[BAU]; bretter(W, H); licht_wand(0, H); ortho(-W/2/E, W/2/E, -H/2/E, H/2/E, A_('w', 900)); print('gebaut', round(time.time()-t0, 1), flush=True); render(f'{OUT}/wand-{BAU}-{G}.exr', spp=A_('spp', 24), bounces=4, thresh=A_('th', .02))
else:
    if T == 'glas':
        sc.render.film_transparent = False; g = mat('glas', (0, 0, 0), .010, spec=.5); a, h = 22.95, 3.1; R = (a*a+h*h)/(2*h); drehy([(a*k/70, -10.9-(math.sqrt(R*R-(a*k/70)**2)-(R-h))) for k in range(70, 0, -1)]+[(1e-5, -10.9-h)], g)
        def karte(x, z, bw, bh, cols, rows, s, col):
            em = emit('em', col, s)
            for i in range(cols):
                for j in range(rows): box('k', (x-bw/2+i*bw/cols+.05, -9, z-bh/2+j*bh/rows+.05), (x-bw/2+(i+1)*bw/cols-.05, -8.99, z-bh/2+(j+1)*bh/rows-.05), em)
        if G == 'tag': karte(-2.5, 2.1, 2.3, 3.4, 3, 4, 6, (.92, .97, 1)); karte(.75, 2.1, 2.3, 3.4, 3, 4, 2.6, (.92, .97, 1))
        else:
            for x, z, s in ((-1.7, 2.5, 1), (.2, 3.0, .74)): cyl('lk', (x, -9, z), (x, -8.98, z), .42*s, emit('lk', (1, .80, .55), 9), 48)
            karte(-2.9, -1.3, 1.3, 2.0, 3, 4, .5, (.45, .6, 1))
    else:
        {'uhr': lambda: (uhr(False), kordel()), 'krone': lambda: kron(metall('chrom2', (.80, .795, .78), .16)), 'stange': stange}[T](); licht_teil()
    ortho(*FELD, A_('w', 544)); print('gebaut', round(time.time()-t0, 1), flush=True)
    c = sc.cycles; c.samples = A_('spp', 40); c.use_adaptive_sampling = True; c.adaptive_threshold = A_('th', .02); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
    s = r.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; r.filepath = f'{OUT}/{T}-{G}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {T}-{G} {time.time()-t:.1f}s', flush=True)
