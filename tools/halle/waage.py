"""Säulenwaage in der Halle.  python waage.py t=night|day teil=alles|fern|nah groups=sky,sun,… w=… spp=… o=…
fern = Halle ohne Waage (weiche Linse), nah = nur die Waage, freigestellt mit Alpha (scharf). Ziffernblatt ohne Druck, Zeiger und Glas."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a)
A_ = lambda k, d: type(d)(arg.get(k, d))

# ---------- Aufstellung und Kamera: hier steht alles, was auch die App braucht ----------
P = (A_('px', 2.25), A_('py', 6.0), A_('pz', 1.60))      # Mitte der Emailfläche
BETA = A_('beta', 54.)                                    # Azimut der Flächennormale, Grad ab +x Richtung +y
GAM = A_('gam', 35.)                                      # Azimut der Kamera, von der Waage aus gesehen
DIST, DZ = A_('d', 1.95), A_('dz', -.36)                   # waagerechter Abstand, Kamerahöhe relativ zur Blattmitte
BOX = [A_('x0', -.50), A_('x1', .27), A_('y0', -.42), A_('y1', .40)]   # Bildausschnitt in tan-Einheiten um die Blattmitte
WEG = [(-3.6, -.3)]
LP = (A_('lx', .95), A_('ly', .34), A_('lz', 1.28))         # Pendelleuchte vor der Waage: heraus, rechts, hoch (m, ab Blattmitte)
RE = .2275                                                 # sichtbarer Radius des Emails

def emailwhite():
    m = mat('email', (.875, .855, .800), .30, coat=.65, coat_rough=.10); n, l, b = nodes(m)
    tc = n.new('ShaderNodeTexCoord'); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 7; a.inputs['Detail'].default_value = 5; l.new(tc.outputs['Object'], a.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (.845, .815, .745, 1); r.color_ramp.elements[1].color = (.885, .868, .820, 1); l.new(a.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 26; w.inputs['Detail'].default_value = 1; l.new(tc.outputs['Object'], w.inputs['Vector'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .0012; l.new(w.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Coat Normal']); return m

def lack(name, c, rough=.22, coat=.9, sc=70, st=.10):
    """dicker Lack auf Guss: leicht wellig"""
    m = mat(name, c, rough, coat=coat, coat_rough=.07); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = sc; w.inputs['Detail'].default_value = 3; l.new(tc.outputs['Object'], w.inputs['Vector'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = st; bp.inputs['Distance'].default_value = .002; l.new(w.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); l.new(bp.outputs[0], b.inputs['Coat Normal'])
    v = n.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = 5; v.inputs['Detail'].default_value = 7; l.new(tc.outputs['Object'], v.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*[q*.72 for q in c], 1); r.color_ramp.elements[1].color = (*[q*1.2 for q in c], 1); l.new(v.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); return m

def arc(r0, r1, x, h, n=22, a0=0, a1=180):
    """halbrunder Wulst zwischen den Radien r0 und r1, Fuß bei x, Höhe h"""
    c, w = (r0+r1)/2, (r1-r0)/2; return [(x+h*math.sin(math.radians(a0+(a1-a0)*k/n)), c-w*math.cos(math.radians(a0+(a1-a0)*k/n))) for k in range(n+1)]

def geriffelt(name, x0, x1, r, d, N, m, fase=.0012):
    """Rändelrad um die x-Achse"""
    seg = N*6; V, F = [], []; prof = [(x0, 0), (x0, r-d-fase*2), (x0+fase, r), (x1-fase, r), (x1, r-d-fase*2), (x1, 0)]
    for k, (x, rr) in enumerate(prof):
        for i in range(seg): a = i/seg*math.tau; q = rr-(d*(.5-.5*math.cos(a*N)) if k in (2, 3) else 0); V.append((x, q*math.cos(a), q*math.sin(a)))
    for k in range(len(prof)-1):
        for i in range(seg): j = (i+1) % seg; F.append((k*seg+i, (k+1)*seg+i, (k+1)*seg+j, k*seg+j))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    o = link(bpy.data.objects.new(name, me)); e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(40); return o

NN = 3.4
def cub(x, X, Y):
    """monotoner kubischer Zug durch Stützpunkte (X fallend)"""
    import numpy as np
    X = np.array(X[::-1]); Y = np.array(Y[::-1]); h = np.diff(X); d = np.diff(Y)/h; m = np.zeros(len(X)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X)-1): m[i] = 0 if d[i-1]*d[i] <= 0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])
    i = int(np.clip(np.searchsorted(X, x)-1, 0, len(X)-2)); t = float(np.clip((x-X[i])/h[i], 0, 1)); return Y[i]*(2*t**3-3*t**2+1)+h[i]*m[i]*(t**3-2*t**2+t)+Y[i+1]*(-2*t**3+3*t**2)+h[i]*m[i+1]*(t**3-t**2)

def loft(name, sec, cx, m, seg=160, fein=.006):
    zs = [q[0] for q in sec]; n = max(2, int((zs[0]-zs[-1])/fein)); V, F = [], []; Z = [zs[0]+(zs[-1]-zs[0])*k/n for k in range(n+1)] if len(sec) > 6 else zs
    for z in Z:
        w = cub(z, zs, [q[1] for q in sec]); t = cub(z, zs, [q[2] for q in sec])
        for i in range(seg): a = i/seg*math.tau; c, s = math.cos(a), math.sin(a); V.append((cx+t*math.copysign(abs(c)**(2/NN), c), w*math.copysign(abs(s)**(2/NN), s), z))
    for k in range(len(Z)-1):
        for i in range(seg): j = (i+1) % seg; F.append((k*seg+i, (k+1)*seg+i, (k+1)*seg+j, k*seg+j))
    F.append(tuple(range(seg))); F.append(tuple(range((len(Z)-1)*seg, len(Z)*seg)))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    o = link(bpy.data.objects.new(name, me)); e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(40); return o

def rohr(name, pts, r, m, seg=10):
    V, F = [], []; P_ = [Vector(p) for p in pts]
    for k, p in enumerate(P_):
        d = (P_[min(k+1, len(P_)-1)]-P_[max(k-1, 0)]).normalized(); u = d.orthogonal().normalized(); v = d.cross(u)
        if k and (u-u0).length > 1: u = (u0-d*u0.dot(d)).normalized(); v = d.cross(u)
        u = (u0-d*u0.dot(d)).normalized() if k else u; v = d.cross(u); u0 = u
        for i in range(seg): a = i/seg*math.tau; V.append(p+u*r*math.cos(a)+v*r*math.sin(a))
    for k in range(len(P_)-1):
        for i in range(seg): j = (i+1) % seg; F.append((k*seg+i, k*seg+j, (k+1)*seg+j, (k+1)*seg+i))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return link(bpy.data.objects.new(name, me))

def waage(M):
    """Rückgabe: alle Objekte der Waage. Örtlich zeigt +x aus dem Blatt heraus, +z nach oben, Ursprung = Blattmitte"""
    T = Matrix.Translation(P) @ Matrix.Rotation(math.radians(BETA), 4, 'Z'); O = []
    Z = Matrix.Rotation(-math.pi/2, 4, 'Y')
    def add(o, loc=(0, 0, 0), ax=None): o.matrix_world = T @ Matrix.Translation(loc) @ (ax or Matrix.Identity(4)) @ o.matrix_basis.copy(); O.append(o); return o
    email = emailwhite(); gruen = lack('gruen', (.016, .046, .036)); chrom = mat('chrom', (.78, .775, .755), .055, 1); mess = mat('messing', (.83, .60, .27), .16, 1); noise_mix(mess, .12, .24, 40, 4, sock='Roughness'); dunkel = mat('dunkel', (.02, .021, .022), .4, 1)
    matt = mat('chrommatt', (.70, .695, .68), .24, 1); stahl = mat('stahlb', (.20, .24, .34), .20, 1); gum = mat('gummi', (.020, .020, .021), .62)
    # Blatt: leicht gewölbtes Email mit gerundetem Rand
    dom = lambda r: .0045*(1-(r/RE)**2)
    st = lambda r: .0013*(1/(1+math.exp(-(r-.1470)/.00042)))-.0016*(1/(1+math.exp((r-.0560)/.00050)))       # Kranz +1,3 mm, Mitte -1,6 mm
    rs = sorted(set([RE*k/40 for k in range(1, 41)]+[.1470+d*.00035 for d in range(-8, 9)]+[.0560+d*.00042 for d in range(-8, 9)]))
    add(lathe('blatt', [(dom(0)-.0016, 1e-4, 0)]+[(dom(r)+st(r), r, 0) for r in rs]+[(.0001, RE+.0025, 0), (-.003, RE+.004, 0)], [email], 256))
    for s in (-1, 1):
        add(lathe('bschr', [(.0018*math.cos(math.radians(a)), max(1e-4, .0046*math.sin(math.radians(a))**.8), 0) for a in range(0, 91, 9)]+[(-.002, .0046, 0)], [stahl], 40), (dom(.105)+.0003, s*.105, 0)); add(box('schlitz', (-.0004, -.0036, -.0005), (.0004, .0036, .0005), dunkel), (dom(.105)+.0019, s*.105, 0), Matrix.Rotation(.5*s+.35, 4, 'X'))
    # Innenring: Messing, dann Glassitz und Lünette
    q = [(-.005, .2305, 0), (.002, .2310, 0), (.018, .2352, 0), (.0215, .2358, 0), (.0225, .2366, 1), (.0275, .2372, 1)]
    q += [(x, r, 1) for x, r in arc(.2372, .2610, .0275, .0135, 26)][1:]
    q += [(.0255, .2614, 2), (.0245, .2618, 2), (.0245, .2632, 1)] + [(x, r, 1) for x, r in arc(.2632, .2700, .0250, .0048, 14)]
    q += [(.0205, .2704, 1), (.0060, .2704, 1), (.0045, .2690, 1), (.0015, .2690, 2), (.0, .2660, 2)]
    add(lathe('luenette', q, [mess, chrom, dunkel], 360))
    # Gehäusetrommel
    g = [(.0, .2700, 0), (-.0025, .2722, 0), (-.0085, .2722, 0), (-.0110, .2700, 0), (-.0130, .2665, 0), (-.105, .2625, 0)] + [(-.105-.075*math.sin(math.radians(a)), .2625-.115*(1-math.cos(math.radians(a))), 0) for a in range(6, 91, 6)] + [(-.182, .06, 0), (-.182, .0002, 0)]
    add(lathe('trommel', [(x, r, k) for x, r, k in g], [gruen], 256))
    # Scharnier links, Rändelschraube rechts (vom Betrachter): örtlich ist rechts = +y gespiegelt -> Betrachterblick -x: rechts = +y
    for s in (-1,):
        for k in range(5): add(cyl('sch', (0, 0, -.0068), (0, 0, .0068), .0068, chrom, 40), (.012, s*.2752, (k-2)*.0142))
        add(cyl('stift', (0, 0, -.0405), (0, 0, .0405), .0040, matt, 24), (.012, s*.2752, 0))
        for kk in (-1.6, 0, 1.6): add(box('lasche', (-.004, -.012 if s > 0 else -.0005, -.0066), (.004, .0005 if s > 0 else .012, .0066), chrom, .0015), (.014, s*.2742, kk*.0089))
    add(geriffelt('schraube', .0, .017, .0155, .0014, 32, chrom), (.018, .2850, 0)); add(cyl('hals', (0, 0, 0), (.03, 0, 0), .0062, matt, 32), (-.006, .2850, 0)); add(box('nase', (-.006, -.016, -.0125), (.004, .012, .0125), chrom, .003), (.008, .2790, 0))
    # Schaft: aus der Trommel wachsend, Querschnitt Superellipse, eingelegte Messinglinie
    zf = ZF-P[2]; cx = -.085
    SEC = [(-.150, .2100, .058), (-.172, .2085, .061), (-.200, .1960, .064), (-.225, .1770, .066), (-.250, .1580, .067), (-.280, .1400, .068), (-.310, .1285, .069), (-.350, .1190, .070), (-.400, .1130, .070), (-.500, .1090, .071), (-.700, .1090, .073), (-.950, .1170, .079), (-1.150, .1290, .087), (-1.225, .1350, .091)]
    add(loft('schaft', SEC, cx, gruen)); add(loft('sockel', [(-1.215, .1480, .104), (-1.222, .1520, .108), (-1.300, .1540, .110), (-1.320, .1640, .120), (zf+.10, .1660, .122)], cx, gruen)); add(loft('sockelring', [(-1.206, .1400, .096), (-1.216, .1400, .096)], cx, mess))
    def wt(z):
        for (z0, w0, t0), (z1, w1, t1) in zip(SEC, SEC[1:]):
            if z0 >= z >= z1: q = (z-z0)/(z1-z0); return w0+(w1-w0)*q, t0+(t1-t0)*q
        return SEC[-1][1:]
    import numpy as np
    Zs = [-.262-(.90)*(k/60)**1.25 for k in range(61)]
    from numpy import interp
    ws = lambda z: float(cub(z, [q[0] for q in SEC], [q[1] for q in SEC])); ts = lambda z: float(cub(z, [q[0] for q in SEC], [q[2] for q in SEC]))
    for s in (-1, 1):
        pts = []
        for z in Zs: w, t = ws(z), ts(z); y = w-.021; pts.append((cx+t*(1-(y/w)**NN)**(1/NN)+.0002, s*y, z))
        add(rohr('linie', pts, .0019, mess))
    pts = []
    y0 = ws(Zs[-1])-.021; add(rohr('linie', [(cx+ts(Zs[-1])*(1-(abs(y)/ws(Zs[-1]))**NN)**(1/NN)+.0002, y, Zs[-1]) for y in [y0*(k/10-1) for k in range(21)]], .0019, mess))
    # Schild: Messing, zwei Schrauben
    zt = -.317; xf = cx+ts(zt)+.0006; add(box('schild', (xf-.004, -.074, zt-.0190), (xf+.0016, .074, zt+.0190), mess, .0014))
    for s in (-1, 1): add(lathe('schr', [(.0026*math.cos(math.radians(a)), max(1e-4, .0034*math.sin(math.radians(a))), 0) for a in range(0, 91, 10)], [matt], 24), (xf+.0015, s*.0672, zt))
    # Plattform mit Riffelgummi
    add(box('podest', (-.20, -.27, zf), (.42, .27, zf+.115), gruen, .012)); add(box('rahmen', (-.03, -.262, zf+.112), (.412, .262, zf+.122), matt, .003)); add(box('matte', (-.02, -.252, zf+.120), (.402, .252, zf+.126), gum, .002))
    for k in range(24): add(box('rippe', (-.015, -.247+k*.0208, zf+.125), (.397, -.247+k*.0208+.011, zf+.129), gum))
    return O

NAH = [-.166, .186, -.262, .154]                             # Ausschnitt der freigestellten Waage
def kamera(W, blende, box_=None):
    g = math.radians(GAM); E = Vector((P[0]+DIST*math.cos(g), P[1]+DIST*math.sin(g), P[2]+DZ)); F = Vector((-math.cos(g), -math.sin(g), 0))
    d = bpy.data.cameras.new('K'); o = link(bpy.data.objects.new('K', d)); o.location = E; o.rotation_euler = F.to_track_quat('-Z', 'Y').to_euler(); d.clip_start = .02; d.clip_end = 400; bpy.context.scene.camera = o
    cy = -DZ/DIST; x0, x1, y0, y1 = box_ or BOX; tx = (x1-x0)/2; H = int(round(W*(y1-y0)/(x1-x0))); frustum(o, tx, (y1-y0)/2, W, H, (x0+x1)/2, cy+(y0+y1)/2)
    f = d.dof; f.use_dof = True; f.focus_distance = A_('fd', DIST-.005); f.aperture_fstop = d.lens/1000/blende; return o

SUN_ = {'': (-.25, .42, 22, (1, .84, .62)), 'M': (-.72, .30, 17, (1, .70, .42)), 'A': (.54, .27, 17, (1, .60, .30))}
def licht(day):
    windows_light((.80, .90, 1) if day else (.16, .30, .80), 1.0 if day else .045)
    if day:
        for k, (a, z, e, c) in SUN_.items(): q = light('sun'+k, 'SUN', (0, 0, 10), e, c, 'sun'+k, soft=.010); q.rotation_euler = Vector((a, -1, -z)).to_track_quat('-Z', 'Y').to_euler()
    else: s = light('moon', 'SUN', (0, 0, 10), A_('moon', 1.1), (.42, .62, 1), 'sun', soft=.012); s.rotation_euler = Vector((A_('mx', -.25), -1, -A_('mz', .42))).to_track_quat('-Z', 'Y').to_euler()
    # Lampen neu ordnen: L1 = die Pendelleuchte vor der Waage, L2 = übrige Halle
    for o in list(bpy.data.objects):
        if o.name.startswith('lp'): o.data['grp'] = 'L2'
        if o.name.startswith('bulb'):
            for m in o.data.materials: m['grp'] = 'L2'
    b = math.radians(BETA); lamp(MM, P[0]+LP[0]*math.cos(b)-LP[1]*math.sin(b), P[1]+LP[0]*math.sin(b)+LP[1]*math.cos(b), P[2]+LP[2], 'L1', .34, 8.0)

def szene(day, view='waage'):
    sc = reset(); M = build(view=view); globals()['MM'] = M; clock(M); (rings(M) if arg.get('ringe') else None); trees(M); world(day); licht(day)
    if arg.get('bar', '1') == '1': barbell(M, [('p0', .058, .225), ('p1', .05, .225), ('p2', .04, .225)])
    # Bäume auch vor den vorderen Fenstern; eine Lampe hinge genau hinter der Überschrift: sie leuchtet, ist aber nicht zu sehen
    if arg.get('laub', '1') == '1':
        for o in [o for o in bpy.data.objects if o.name.startswith('tr')]:
            if o.type == 'MESH' and o.location.y > HY1: c = o.copy(); link(c); c.location = (o.location.x*1.1-8, HY0-22-(o.location.y-HY1)*.8, o.location.z*.74); c.scale = [v*.74 for v in o.scale]; c.visible_shadow = False
    for o in bpy.data.objects:
        if o.name.startswith(('shade', 'bulb', 'cord', 'sock')) and any(math.hypot(o.matrix_basis.translation.x-x, o.matrix_basis.translation.y-y) < .3 for x, y in WEG): o.visible_camera = False
    vor = set(bpy.data.objects); W_ = waage(M); return sc, M, vor, W_

def render(path, spp, bounces, alpha=False):
    import lib; s = bpy.context.scene.render.image_settings; s.file_format = 'OPEN_EXR'
    if not alpha: return lib.render(path, spp, bounces)
    orig = type(s).color_mode if False else None
    sc = bpy.context.scene; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = bounces; c.diffuse_bounces = min(bounces, 4); c.glossy_bounces = min(bounces, 5); c.transmission_bounces = 4; c.sample_clamp_indirect = 8; c.caustics_reflective = False; c.caustics_refractive = False; c.light_sampling_threshold = .005
    s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {os.path.basename(path)} {time.time()-t:.1f}s', flush=True)

if __name__ == '__main__':
    day = arg['t'] == 'day'; W = A_('w', 600); spp = A_('spp', 12); od = arg.get('o', 'wt'); os.makedirs(f'/home/user/render/{od}', exist_ok=True); teil = arg.get('teil', 'alles'); tag = arg.get('n', 'waage')
    sc, M, halle, W_ = szene(day)
    kamera(W, A_('A', .010 if teil == 'nah' else .080), NAH if teil == 'nah' and not arg.get('gross') else None)
    if teil == 'fern':
        for o in W_: o.visible_camera = False
    if teil == 'nah':
        sc.render.film_transparent = True
        for o in halle: o.visible_camera = False
    bg = sc.world.node_tree.nodes['Background']; wb = bg.inputs[1].default_value
    for g in arg['groups'].split(','):
        gg = g.split('+'); only(gg); bg.inputs[1].default_value = wb if 'sky' in gg else 0
        p = f'/home/user/render/{od}/{tag}_{arg["t"]}_{teil}_{g}.exr'
        render(p, spp, A_('b', 5), alpha=teil == 'nah')

# Endrender als Kette: höchstens acht Lagen je Warteplatz, dann sind die anderen wieder dran
if __name__ == '__main__' and arg.get('n') == 'fin' and os.path.exists('/home/user/render/wfin/plan.txt'):
    k = int(os.environ.get('KETTE', '1'))
    for j in open('/home/user/render/wfin/plan.txt').read().split():
        t_, te_, g_, w_, s_ = j.split(':')
        if k < 8 and not os.path.exists(f'/home/user/render/wfin/fin_{t_}_{te_}_{g_}.exr'):
            os.environ['KETTE'] = str(k+1); sys.stdout.flush()
            os.execv(sys.executable, [sys.executable, '-I', __file__, f't={t_}', f'teil={te_}', f'groups={g_}', f'w={w_}', f'spp={s_}', 'n=fin', 'o=wfin'])
