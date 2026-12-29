"""Rack für den e1RM-Verlauf auf Kraft.  ./wr.sh rack.py teil=wand|stange|scheiben bau=breit|hoch g=sky|sun|sunM|sunA|lampe|mond w=2000 spp=48 o=rack
Meter. Vorderseite der Pfosten in y=0, Kamera blickt nach +y, das Bild ist dort maßstäblich. Die Stange mit Haken und die Scheiben sind eigene freigestellte Bilder und werden in der App bewegt."""
import sys, os, time
from werk import *
import numpy as np, wandlicht
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'sky'); T = arg.get('teil', 'wand'); BAU = arg.get('bau', 'breit'); OUT = '/home/user/render/' + arg.get('o', 'rack'); os.makedirs(OUT, exist_ok=True)
IB, UB, LP, LR = .530, .070, .050, .0083     # halbe lichte Weite, Pfostenbreite, Lochabstand, Lochradius
B = {'breit': dict(W=2.10, Z0=-.085, Z1=1.560, fuss=.075, l0=.150, n=15, s0=.925, s1=1.085, top=1.108, zc=.55, D=6.5, lz=1.30, mi=.55),
     # Scheibenbaum (teil=baum): Säule in x=0, Arme in den Höhen z1 + k*dz; bb iPad (Arme links und rechts), bh Handy (Säule am linken Rand)
     'bb': dict(W=3.45, Z0=-.100, Z1=3.10, z1=.300, dz=.500, k=5, cx=0, D=9.0, zc=.9, mi=.40, l0=0, n=1, s0=9, s1=9.1, top=3.4, fuss=0, wy=.30, fe=((.36, .37), 2, 3), fx=(.20, .30, -.30, .62)),
     'bh': dict(W=1.377, Z0=-.110, Z1=4.33, z1=.300, dz=.480, k=8, cx=.5685, D=8.0, zc=1.2, mi=.56, l0=0, n=1, s0=9, s1=9.1, top=4.6, fuss=0, wy=.30, fe=((.36, .46), 2, 3), fx=(.60, .66, .50, .70)),
     'hoch': dict(W=1.60, Z0=-.200, Z1=2.750, fuss=.115, l0=.210, n=26, s0=1.545, s1=1.815, top=1.838, zc=1.05, D=7.5, lz=2.40, mi=.95)}[BAU]
sc = reset(); V = Vector; r = sc.render; t0 = time.time()
def pulver(name='pulver', col=(.0125, .0135, .0155), wear=1.):   # Strukturlack, an Kanten blank
    m = mat(name, col, .46, spec=.55); n, l, b = nodes(m); g = n.new('ShaderNodeNewGeometry'); be = n.new('ShaderNodeBevel'); be.inputs[0].default_value = .0022; be.samples = 6
    d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(be.outputs[0], d.inputs[0]); l.new(g.outputs['Normal'], d.inputs[1]); k = rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', 1., d.outputs['Value']), 7., True)
    c = rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', rechn(m, 'ADD', ns(m, 120, 5, .65), rechn(m, 'MULTIPLY', k, .26*wear)), .80), 30, True)
    f = mische(m, rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', ns(m, 9, 5), .3), 1.6, True), tuple(q*.80 for q in col), tuple(q*1.45+.0015 for q in col)); f = mische(m, c, f, (.34, .33, .31)); l.new(f, b.inputs['Base Color'])
    l.new(rechn(m, 'ADD', .34, rechn(m, 'MULTIPLY', ns(m, 14, 5, .6), .22)), b.inputs['Roughness']); l.new(rechn(m, 'MULTIPLY', c, .85), b.inputs['Metallic']); eb(m, (ns(m, 1500, 2, .6), .34, .00022), (ns(m, 60, 2), .14, .0003)); return m
PU = pulver(); ST = metall('stahl', (.66, .65, .62), .22); DU = mat('dunkel', (.003, .003, .003), .8); KU = mat('kunst', (.012, .012, .012), .5)
LO = [B['l0']+LP*k for k in range(B['n'])]
def bolzen(x, z, y=0, R=.0115, m=None):   # Sechskantschraube mit Scheibe, von vorn
    m = m or ST; n = 64
    def scheibe(P_):
        v, f = [], []
        for rr, yy in P_: v += [(x+rr*math.cos(math.tau*k/n), y+yy, z+rr*math.sin(math.tau*k/n)) for k in range(n)]
        for k in range(len(P_)-1): f += [(k*n+j, (k+1)*n+j, (k+1)*n+(j+1) % n, k*n+(j+1) % n) for j in range(n)]
        return netz_('us', v, f, m)
    scheibe([(R*1.55, 0), (R*1.55, -.0018), (R*1.45, -.0024), (R*.6, -.0026)])
    v = [(x+R*math.cos(math.radians(60*k+17)), y+yy, z+R*math.sin(math.radians(60*k+17))) for yy in (-.002, -.0098) for k in range(6)]; o = netz_('kopf', v, [(k, k+6, (k+1) % 6+6, (k+1) % 6) for k in range(6)]+[tuple(range(6, 12))], m, False); q = o.modifiers.new('b', 'BEVEL'); q.width = .0012; q.segments = 3
def rack():
    for s in (-1, 1):
        a, b = sorted((s*IB, s*(IB+UB))); lo = [z for z in np.arange(B['l0']-LP*8, B['top']-.02, LP) if z > B['fuss']+.03 and not (B['s0']-.012 < z < B['s1']+.012)]
        rohr_loecher('pfosten', a, b, 0, B['top'], lo, LR, PU); box('innen', (a+.004, .030, 0), (b-.004, .034, B['top']), DU); box('kappe', (a-.001, -.001, B['top']), (b+.001, .071, B['top']+.007), KU, .002)
        box('fussplatte', (a-.035, -.030, 0), (b+.035, .100, .008), PU, .0015)
        for q in (-.022, UB+.022): bolzen_oben(a+q, -.012)
    k = .0035; box('untergurt', (-IB, .004, .010), (IB, .070, B['fuss']), PU, k)
    # Namensblech mit Laschen und Schrauben
    o = box('schild', (-IB-.030, -.0062, B['s0']), (IB+.030, -.0002, B['s1']), PU, .0018); h = B['s1']-B['s0']
    for x in (-IB-.0125, IB+.0125):
        for z in (B['s0']+h*.20, B['s1']-h*.20): bolzen(x, z, -.0062, .0098)
def bolzen_oben(x, y):
    P_ = [(.0001, 0), (.012, 0), (.012, .002), (.0095, .0026), (.0095, .010), (.0080, .0115), (.0001, .0118)]; n = 40; v, f = [], []
    for rr, z in P_: v += [(x+rr*math.cos(math.tau*k/n), y+rr*math.sin(math.tau*k/n), .008+z) for k in range(n)]
    for k in range(len(P_)-1): f += [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for j in range(n)]
    netz_('anker', v, f, ST)
def raum(y=.47):
    import uhr_putz as up; box('wand', (-5, y, -1), (5, y+.03, 5), up.putzwand()); box('leiste', (-5, y-.018, 0), (5, y, .075), mat('leiste', (.60, .55, .46), .45, coat=.3), .003)
    g = mat('gummi', (.020, .020, .021), .62, spec=.35); n, l, b = nodes(g); v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 150; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], v.inputs['Vector'])
    w = n.new('ShaderNodeSeparateColor'); l.new(v.outputs['Color'], w.inputs[0]); k1 = rechn(g, 'GREATER_THAN', w.outputs[0], .93); k2 = rechn(g, 'GREATER_THAN', w.outputs[1], .955); f = mische(g, k1, (.020, .020, .021), (.19, .185, .175)); f = mische(g, k2, f, (.10, .012, .014)); l.new(f, b.inputs['Base Color']); eb(g, (ns(g, 420, 3), .5, .0007)); box('boden', (-5, -6, -.05), (5, y, 0), g)
def scheibe_gross(x, z, R, t, c, y0, kipp, m_nabe):   # Gummischeibe, an die Wand gelehnt, Fläche zur Kamera
    m = gummi(c); P_ = [(.0255, 0), (.060, 0), (.0605, -.002), (.098, -.002), (.106, .008), (R*.80, .008), (R*.86, 0), (R-.006, 0), (R-.001, .003), (R, .008), (R, t-.008), (R-.006, t)]; n = 200; v, f = [], []
    for rr, y in P_: v += [(rr*math.cos(math.tau*k/n), y, rr*math.sin(math.tau*k/n)) for k in range(n)]
    for k in range(len(P_)-1): f += [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for j in range(n)]
    o = netz_('gross', v, f, m, True, 30); h = netz_('nabe', [(rr*math.cos(math.tau*k/n), y, rr*math.sin(math.tau*k/n)) for rr, y in ((.0255, .03), (.0255, -.0008), (.060, -.0008), (.061, .001)) for k in range(n)], [(q*n+j, q*n+(j+1) % n, (q+1)*n+(j+1) % n, (q+1)*n+j) for q in range(3) for j in range(n)], m_nabe, True, 30)
    for q in (o, h): q.matrix_world = Matrix.Translation(V((x, y0, z))) @ Matrix.Rotation(math.radians(-kipp), 4, 'X')
LACKE = {'c0': (.52, .010, .016), 'c1': (.010, .062, .36), 'c2': (.70, .38, .010), 'c4': (.010, .205, .064), 'white': (.62, .60, .55), 'steel': (.36, .36, .36), 'schwarz': (.016, .016, .017)}
def gummi(c):
    a = LACKE[c]; m = mat('g_'+c, a, .42, spec=.42); noise_mix(m, tuple(q*.78 for q in a), tuple(min(.9, q*1.12+.004) for q in a), 14, 7, .62, lo=.30, hi=.72); noise_mix(m, .34, .52, 26, 5, .6, 'Roughness'); eb(m, (ns(m, 900, 2), .18, .0004), (ns(m, 60, 3), .10, .0006)); return m
def licht_wand():
    w = sc.world.node_tree.nodes['Background']; m = B['mi']; k = 1. if BAU == 'breit' else 1.35; bm = 'fe' in B; FE = dict(pan=B['fe'][0], rows=B['fe'][1], cols=B['fe'][2]) if bm else None; fx = B.get('fx'); y0 = B.get('wy', 0)
    if G == 'sky': light('f', 'AREA', (-3.0, -2.9, 2.9), 205*k, (.93, .97, 1), size=2.0, size_y=2.6, target=(.0, 0, m*.8)); light('f2', 'AREA', (3.4, -4.2, 1.6), 66*k, (1, .97, .92), size=2.6, size_y=2.4, target=(.2, 0, m)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .26
    elif bm and G in ('sun', 'sunM', 'sunA', 'mond'):   # Fenster kleiner: der Bogen bleibt auch bei zwei Reihen im Bild
        az, el, i, X0, e, b = {'sun': (-44., 27., 0, 3.0, 8.5, .040), 'sunM': (-52., 13., 1, 3.0, 8.5, .040), 'sunA': (52., 11., 2, 3.0, 8.0, .040), 'mond': (-50., 36., 3, 3.6, 8.0, .032)}[G]
        wandlicht.sonne(A_('az', az), A_('el', el), (A_('fx', fx[i]), A_('fz', m)), X0=X0, ang=A_('ang', 2.0), e=e, b=b, **FE)
    elif G == 'sun': wandlicht.sonne(A_('az', -44.), A_('el', 27.), (A_('fx', .16), A_('fz', m)), X0=3.0, ang=A_('ang', 2.6), e=8.5, b=.050, pan=(.46, .62), rows=3, cols=3)
    elif G == 'sunM': wandlicht.sonne(A_('az', -52.), A_('el', 13.), (A_('fx', .24), A_('fz', m)), X0=3.0, ang=A_('ang', 2.6), e=8.5, b=.050, pan=(.46, .60), rows=3, cols=3)
    elif G == 'sunA': wandlicht.sonne(A_('az', 52.), A_('el', 11.), (A_('fx', -.24), A_('fz', m)), X0=3.0, ang=A_('ang', 2.6), e=8.0, b=.050, pan=(.46, .60), rows=3, cols=3)
    elif G == 'mond': wandlicht.sonne(A_('az', -50.), A_('el', 36.), (A_('fx', .55), A_('fz', m)), X0=3.6, e=8.0, b=.040, pan=(.30, .40))
    elif G == 'lampe':
        # weicher Lichtkegel von vorn links etwa auf Höhe des Blechs: heller Hof um die Stange, Wand oben und am Rand dunkel
        light('l', 'SPOT', (-1.1, -3.4, m+.75), 900*k, (1, 1, 1), target=(.02, .2, m*.86), spot=math.radians(A_('kegel', 34. if BAU == 'breit' else 42.)), blend=1., soft=.42)
        light('l2', 'AREA', (1.4, -2.6, m+1.5), 30*k, (1, 1, 1), size=1.2, target=(.3, 0, m*.7)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .010
def kamera(cx, cz, W, H, w, D, zc):
    c = bpy.data.cameras.new('C'); k = link(bpy.data.objects.new('C', c)); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36*D/W; k.location = (cx, -D, zc); k.rotation_euler = (math.pi/2, 0, 0); c.shift_y = (cz-zc)/W; c.clip_end = 60; sc.camera = k
    r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
# ---------- Stange mit Haken ----------
SH, KR, KO, HU = .0142, .622, .018, .0250   # Schaftradius, Beginn des Bunds, Bundbreite, Hülsenradius
def raendel(name, x0, x1, R, m0, n=300):   # gerändelter Schaft als echtes Kreuzmuster (Höhe über Netz)
    nx = int((x1-x0)/.00042); xs = np.linspace(x0, x1, nx); an = np.linspace(0, math.tau, n, endpoint=False); X, A = np.meshgrid(xs, an, indexing='ij'); u = A*R/.0013; w_ = X/.0013
    h = np.maximum(np.abs(((u+w_) % 2)-1), np.abs(((u-w_) % 2)-1)); e = np.minimum(np.minimum(X-x0, x1-X)/.003, 1); q = R-.00042*h*e; v = np.stack([X, q*np.cos(A), q*np.sin(A)], -1).reshape(-1, 3); i = np.arange(nx*n).reshape(nx, n); j = np.roll(i, -1, 1)
    f = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.update(); me.materials.append(m0); me.shade_smooth(); return link(bpy.data.objects.new(name, me))
def stange():
    ch = metall('chrom', (.70, .69, .67), .20, (1, 1, 1)); hu = metall('huelse', (.62, .61, .59), .26, (.02, 1, 1), .5); y = -.046
    L = []
    L.append(raendel('ra', -.090, .090, SH, ch))
    for s in (-1, 1):
        a, b = sorted((s*.205, s*.598)); L.append(raendel('ra', a, b, SH, ch)); a, b = sorted((s*.090, s*.205)); L.append(drehx('glatt', [(a, SH), (b, SH)], ch))
        P_ = [(KR-.026, SH), (KR-.004, SH), (KR-.004, .0230), (KR, .0310), (KR+.002, .0385), (KR+KO-.003, .0385), (KR+KO, .0370), (KR+KO, HU), (KR+KO+.0006, HU), (1.030, HU), (1.034, HU-.002), (1.036, HU-.004), (1.036, .0001)]
        L.append(drehx('huelse', [(s*x, q) for x, q in P_], hu, 200, 25))
    for o in L: o.location = (0, y, 0)
    # Haken: Blech hinter der Stange, Auflage aus Kunststoff, Nase davor
    w = .064; UH = mat('uhmw', (.62, .55, .40), .5, spec=.4); noise_mix(UH, (.54, .47, .34), (.68, .61, .46), 60, 5)
    for s in (-1, 1):
        c = s*(IB+UB/2); box('blech', (c-w/2, -.012, -.150), (c+w/2, -.004, .062), PU, .0022); box('boden', (c-w/2, -.086, -.028), (c+w/2, -.006, -.0215), PU, .0015); box('nase', (c-w/2, -.0905, -.028), (c+w/2, -.0825, .0135), PU, .0022); box('auflage', (c-w/2+.0015, -.0826, -.0217), (c+w/2-.0015, -.010, -.0146), UH, .0012); box('auflage2', (c-w/2+.0015, -.0828, -.0150), (c+w/2-.0015, -.0785, .0150), UH, .0012); bolzen(c, -.104, -.012, .0115); bolzen(c, .034, -.012, .0085)
def licht_teil():
    w = sc.world.node_tree.nodes['Background']; sc.render.film_transparent = True
    if G == 'tag': light('k', 'AREA', (-2.6, -2.8, 2.6), 330, (1, .975, .94), size=1.7, size_y=2.2, target=(0, 0, 0)); light('s', 'AREA', (2.8, -2.4, .9), 60, (.90, .95, 1), size=1.6, size_y=1.8, target=(0, 0, 0)); light('u', 'AREA', (0, -1.4, -1.6), 26, (1, .93, .84), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((.92, .95, 1), (.035, .032, .028), .50)
    else: light('k', 'AREA', (.15, -1.7, 2.5), 250, (1, .82, .60), size=.8, size_y=.6, target=(0, 0, 0)); light('s', 'AREA', (-2.6, -1.8, .6), 26, (.55, .72, 1), size=1.2, size_y=1.6, target=(0, 0, 0)); light('u', 'AREA', (0, -1.6, -1.4), 9, (1, .78, .52), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((1, .84, .62), (.010, .010, .012), .11)
DISC = {25: ('c0', 64, 450), 20: ('c1', 54, 450), 15: ('c2', 42, 450), 10: ('c4', 33, 450), 5: ('white', 26, 228), 2.5: ('c0', 19, 210), 1.25: ('steel', 18, 160)}
BOGEN = {}; _x = 6
for k_, (c_, t_, d_) in DISC.items(): BOGEN[k_] = _x; _x += t_+12
BOGEN['zu'] = _x; _x += 46+12; BOGEN['gold'] = _x; _x += 46+6; BB, BH = _x, 470   # Bogen in mm
def scheiben():
    gold = metall('gold', (.80, .52, .16), .20); al = metall('alu', (.58, .58, .60), .28)
    for k, (c, t, d) in DISC.items():
        x, t, R = BOGEN[k]*.001, t*.001, d*.0005; f = min(.0055, t*.2); m = gummi(c) if c != 'steel' else metall('zink', (.52, .52, .53), .34)
        P_ = [(0, .03), (0, R*.55), (.0012, R*.60), (.0012, R*.80), (0, R*.86), (0, R-f)]+[(f-f*math.cos(a), R-f+f*math.sin(a)) for a in [math.pi/2*q/6 for q in range(1, 7)]]+([(t*.5-.0016, R), (t*.5-.0008, R-.0009), (t*.5+.0008, R-.0009), (t*.5+.0016, R)] if t > .03 else [])
        P_ += [(t-a, b) for a, b in reversed(P_[:len(P_)-(4 if t > .03 else 0)])]; drehx('p', [(x+a, b) for a, b in P_], m, 320, 24)
    for k, m in (('zu', al), ('gold', gold)):   # Klemmverschluss
        x = BOGEN[k]*.001; drehx('v', [(x, .026), (x, .0405), (x+.002, .0425), (x+.030, .0425), (x+.032, .0405), (x+.032, .031), (x+.0455, .031), (x+.046, .030), (x+.046, .0255)], m, 200, 24)
        box('hebel', (x+.006, -.0600, -.009), (x+.026, -.040, .009), m, .003); drehx('kern', [(x-.004, .0250), (x+.050, .0250)], metall('h2', (.62, .61, .59), .26))
def umwelt(oben, unten, st):   # Spiegelbild fürs Metall: hell von oben, dunkel von unten
    w = sc.world.node_tree; n, l = w.nodes, w.links; tc = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], se.inputs[0]); ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .34; ra.color_ramp.elements[1].position = .72; ra.color_ramp.elements[0].color = (*unten, 1); ra.color_ramp.elements[1].color = (*oben, 1)
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .5; mu.inputs[2].default_value = .5; l.new(se.outputs[2], mu.inputs[0]); l.new(mu.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = st
def rendern(pfad):
    render(pfad, spp=A_('spp', 24), bounces=5, thresh=A_('th', .02))
def baum():   # Scheibenbaum: Lochsäule mit Fuß, je Höhe ein Arm links und rechts
    ch = metall('huelse', (.62, .61, .59), .26, (.02, 1, 1), .5); hw = UB/2; Z = [B['z1']+B['dz']*k for k in range(B['k'])]
    lo = [z for z in np.arange(.10, B['top']-.05, LP) if min(abs(z-q) for q in Z) > .062]
    rohr_loecher('pfosten', -hw, hw, 0, B['top'], lo, LR, PU); box('innen', (-hw+.004, .030, 0), (hw-.004, .034, B['top']), DU)
    box('fussplatte', (-.17, -.13, 0), (.17, .20, .010), PU, .0018); box('querfuss', (-.36, .010, .0), (.36, .060, .050), PU, .004)
    for q in (-.145, -.075, .075, .145): bolzen_oben(q, -.10)
    for s in (-1, 1): box('kappe', (min(s*.36, s*.366), .008, -.001), (max(s*.36, s*.366), .062, .052), KU, .002)
    for z in Z:
        box('schelle', (-hw-.012, -.0062, z-.052), (hw+.012, -.0002, z+.052), PU, .0018)
        for x in (-.024, .024):
            for q in (-.034, .034): bolzen(x, z+q, -.0062, .0085)
        for s in (-1, 1):
            P_ = [(hw+.001, .030), (hw+.013, .030), (hw+.013, .0385), (hw+.027, .0385), (hw+.030, .0370), (hw+.030, HU), (hw+.0306, HU), (hw+.440, HU), (hw+.444, HU-.002), (hw+.446, HU-.004), (hw+.446, .0001)]
            o = drehx('arm', [(s*x, q) for x, q in P_], ch, 160, 25); o.location = (0, .035, z)
if T in ('baum', 'baum0'):   # baum0: nur Wand und Boden, für die Fläche hinter der Überschrift
    if T == 'baum': baum()
    raum(B['wy'])
    licht_wand(); kamera(B['cx'], (B['Z0']+B['Z1'])/2, B['W'], B['Z1']-B['Z0'], A_('w', 800), B['D'], B['zc'])
elif T == 'wand':
    rack(); raum(); al = metall('nabe', (.52, .52, .53), .30)
    if A_('deko', 1):
        if BAU == 'breit': scheibe_gross(-.915, .2262, .225, .054, 'schwarz', .395, 6, al); scheibe_gross(-.845, .2262, .225, .064, 'schwarz', .318, 8, al)
        import spind_oben; spind_oben.ball(*((.900, .235, .0, .150) if BAU == 'breit' else (.700, .30, .0, .115)))
    licht_wand(); kamera(0, (B['Z0']+B['Z1'])/2, B['W'], B['Z1']-B['Z0'], A_('w', 1000), B['D'], B['zc'])
elif T == 'stange': stange(); licht_teil(); kamera(0, -.030, 2.10, .260, A_('w', 2000), 6.5, 0)
else: scheiben(); licht_teil(); kamera(BB*.0005, 0, BB*.001, BH*.001, A_('w', round(BB*.952*1.25)), 6.5, 0)
print('gebaut', round(time.time()-t0, 1), 's', BOGEN if T == 'scheiben' else '', BB, flush=True)
if T in ('wand', 'baum', 'baum0'): rendern(f'{OUT}/{T}-{BAU}-{G}{arg.get("n", "")}.exr')
else:   # mit Deckkraft
    c = sc.cycles; c.samples = A_('spp', 32); c.use_adaptive_sampling = True; c.adaptive_threshold = A_('th', .02); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.max_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
    s = r.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; r.filepath = f'{OUT}/{T}-{G}{arg.get("n", "")}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {T}-{G} {time.time()-t:.1f}s', flush=True)
