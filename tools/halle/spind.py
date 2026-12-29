"""Spindreihe für die Trends auf Heute.  ./wr.sh spind.py teil=front|innen|rueck bau=breit|hoch g=sky|sun|sunM|sunA|lampe|mond w=1996 spp=48 n=kürzel o=spind
Meter. Türblätter in der Ebene y=0, Kamera blickt nach +y; das Bild ist in der Türebene maßstäblich, so liegen App-Texte genau auf den Türen."""
import sys, math, os, time
from lib import *
import numpy as np, bmesh
import wandlicht
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'sky'); T = arg.get('teil', 'front'); BAU = arg.get('bau', 'breit'); OUT = '/home/user/render/' + arg.get('o', 'spind'); os.makedirs(OUT, exist_ok=True)
P, TW, SO, LI, MI, OB = .300, .2886, .040, .014, .0114, .022      # Raster, Türbreite, Sockel, untere Leiste, Mittelleiste, Deckel
B = {'breit': dict(n=6, m=1, th=.660, W=1.900, Z0=-.070, Z1=.936, feld=(.034, .185), karte=(.246, .050), schloss=.444, D=6.5, zc=.46),
     'hoch': dict(n=3, m=2, th=.540, W=.930, Z0=-.045, Z1=1.322, feld=(.026, .130), karte=(.172, .062), schloss=.369, D=6.5, zc=.62)}[BAU]   # feld: Abstand oben, Höhe; karte ebenso; schloss: Mitte ab oben
N, M, TH = B['n'], B['m'], B['th']; X0 = -N*P/2; yF = -.006
zt = lambda k: SO+LI+k*(TH+MI); TOP = zt(M-1)+TH+OB
sc = reset(); V = Vector; rng = np.random.default_rng(7)
def eb(m, *hs):   # Unebenheiten: (Knoten, Stärke, Höhe in m)
    n, l, b = nodes(m); pr = None
    for h, s, d in hs:
        q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = s; q.inputs['Distance'].default_value = d; l.new(h, q.inputs['Height'])
        if pr: l.new(pr.outputs[0], q.inputs['Normal'])
        pr = q
    l.new(pr.outputs[0], b.inputs['Normal'])
def ns(m, scale, det=3, rough=.55, st=None, dist=0):
    n, l, b = nodes(m); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = rough; t.inputs['Distortion'].default_value = dist; tc = n.new('ShaderNodeTexCoord'); src = tc.outputs['Object']
    if st: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; l.new(src, mp.inputs[0]); src = mp.outputs[0]
    l.new(src, t.inputs['Vector']); return t.outputs[0]
def rechn(m, op, a, c=None, clamp=False):
    n, l, _ = nodes(m); k = n.new('ShaderNodeMath'); k.operation = op; k.use_clamp = clamp
    for i, q in enumerate((a, c)):
        if q is None: continue
        if isinstance(q, (int, float)): k.inputs[i].default_value = q
        else: l.new(q, k.inputs[i])
    return k.outputs[0]
def mische(m, f, a, b2):
    n, l, _ = nodes(m); k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'; l.new(f, k.inputs[0])
    for i, q in ((6, a), (7, b2)):
        if isinstance(q, tuple): k.inputs[i].default_value = (*q, 1)
        else: l.new(q, k.inputs[i])
    return k.outputs[2]
SP = dict(n=10, p=.0215, b=.0063, rand=.0170)   # Schlitze: Anzahl, Teilung, halbe Breite, Abstand oben/unten im Feld
LACK = tuple(float(v) for v in arg.get('lack', '.021,.083,.098').split(','))
def lack(name='lack', wear=1.0, col=LACK):
    m = mat(name, col, .30, coat=.55, coat_rough=.10); n, l, b = nodes(m); at = n.new('ShaderNodeAttribute'); at.attribute_name = 'kante'; k = at.outputs['Fac']
    # Abplatzer an den Kanten, Kratzer aus dem Bild, Wolken im Lack
    a = rechn(m, 'ADD', rechn(m, 'MULTIPLY', ns(m, 150, 5, .62), 1.0), rechn(m, 'MULTIPLY', k, .30*wear)); chip = rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', a, .792), 60, True)
    w = ns(m, 7, 5); wo = rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', w, .35), 1.4, True); hell = tuple(min(1, c*1.18+.004) for c in col); dun = tuple(c*.84 for c in col); f = mische(m, wo, dun, hell)
    if name == 'lack':
        im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{OUT}/kratzer-{BAU}.png'); im.image.colorspace_settings.name = 'Non-Color'; uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; l.new(uv.outputs[0], im.inputs['Vector']); kr = im.outputs[0]
        f = mische(m, rechn(m, 'MULTIPLY', kr, .55), f, tuple(min(1, c*2.4+.05) for c in col))
    f = mische(m, chip, f, (.30, .285, .255)); loch = rechn(m, 'LESS_THAN', k, -.02); f = mische(m, loch, f, (.0012, .0012, .0012)); l.new(f, b.inputs['Base Color']); l.new(rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', 1., loch), .5), b.inputs['Specular IOR Level'])
    sm = ns(m, 11, 6, .66, (1, 1, .6)); r = rechn(m, 'ADD', .22, rechn(m, 'MULTIPLY', sm, .20)); r = rechn(m, 'ADD', r, rechn(m, 'MULTIPLY', chip, .25)); l.new(r, b.inputs['Roughness'])
    l.new(rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', 1., rechn(m, 'MAXIMUM', chip, loch)), .55), b.inputs['Coat Weight'])
    eb(m, (ns(m, 620, 2), .16, .00016), (ns(m, 70, 2), .25, .00022), (rechn(m, 'MULTIPLY', chip, -1.), .5, .0002)); return m
def kratzer():
    from PIL import Image, ImageDraw, ImageFilter
    w, h = 1024, round(1024*TH/TW); a = np.zeros((h, w), 'f'); r = np.random.default_rng(3); px = w/TW
    def zug(P_, br, st):
        nonlocal a; q = Image.new('L', (w, h), 0); ImageDraw.Draw(q).line(P_, fill=255, width=br, joint='curve'); a = np.maximum(a, np.asarray(q.filter(ImageFilter.GaussianBlur(.6)), 'f')/255*st)
    sx, sy = (TW-.036)*px, B['schloss']*px
    for _ in range(34):   # Bögen vom pendelnden Anhänger
        R = r.normal(.075, .010)*px; m = r.uniform(70, 110); b_ = r.uniform(4, 26); zug([(sx+R*math.cos(math.radians(m-b_+2*b_*t/20)), sy+R*math.sin(math.radians(m-b_+2*b_*t/20))) for t in range(21)], int(r.integers(1, 3)), r.uniform(.10, .55))
    for _ in range(26):   # kurze Kratzer rund ums Schloss
        x, y, w_ = sx+r.normal(0, .020)*px, sy+r.normal(0, .020)*px, r.uniform(0, math.pi); L = r.uniform(.004, .018)*px; zug([(x, y), (x+L*math.cos(w_), y+L*math.sin(w_))], 1, r.uniform(.2, .7))
    for _ in range(30):   # lange feine
        x, y, w_ = r.uniform(0, w), r.uniform(0, h), r.normal(1.4, .5); L = r.uniform(.01, .08)*px; q = r.normal(0, .06); zug([(x+L*t/8*math.cos(w_+q*t), y+L*t/8*math.sin(w_+q*t)) for t in range(9)], 1, r.uniform(.08, .35))
    for _ in range(14):   # Schuhspuren unten
        x, y = r.uniform(.1, .9)*w, h*(1-abs(r.normal(0, .06))); L = r.uniform(.01, .05)*px; zug([(x, y), (x+L, y+r.normal(0, 6))], int(r.integers(2, 7)), r.uniform(.06, .22))
    Image.fromarray((a.clip(0, 1)*255).astype('uint8')).save(f'{OUT}/kratzer-{BAU}.png')
def metall(name, c, ro, bst=(1, 1, 1)):
    m = mat(name, c, ro, metal=1); eb(m, (ns(m, 900, 2, .5, bst), .10, .0001)); return m
def netz(name, xs, zs, yf, m, x0, z0, w, h, skirt=.018):
    xs = np.concatenate([[xs[0]], xs, [xs[-1]]]); zs = np.concatenate([[zs[0]], zs, [zs[-1]]]); X, Z = np.meshgrid(xs, zs); Y, K = yf(X, Z); Y[0], Y[-1], Y[:, 0], Y[:, -1] = skirt, skirt, skirt, skirt
    nz, nx = X.shape; v = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nz*nx).reshape(nz, nx); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.update(); me.materials.append(m); me.shade_smooth()
    at = me.attributes.new('kante', 'FLOAT', 'POINT'); at.data.foreach_set('value', K.reshape(-1).astype('f'))
    u = me.uv_layers.new(name='uv'); q = f.reshape(-1); uv = np.stack([(v[q, 0]-x0)/w, (v[q, 2]-z0)/h], -1).astype('f'); u.data.foreach_set('uv', uv.reshape(-1)); return link(bpy.data.objects.new(name, me))
def dichte(a, b, marks, grob=.006, fein=()):
    s = [np.arange(a, b, grob), a+np.array([0, .0002, .0005, .001, .0016, .0024, .0034, .0046, .0065, .009]), b-np.array([0, .0002, .0005, .001, .0016, .0024, .0034, .0046, .0065, .009])]
    for m_ in marks: s.append(np.arange(m_-.009, m_+.009, .0007))
    for u, v, st in fein: s.append(np.arange(u, v, st))
    q = np.unique(np.round(np.concatenate(s), 6)); q = q[(q >= a) & (q <= b)]; return q[np.concatenate([[True], np.diff(q) > 1e-5])]
def tuer(x0, z0, i, L, ni, me_, pa):
    w, h = TW, TH; x1, z1 = x0+w, z0+h; fo, fh = B['feld']; fx0, fx1, fz1 = x0+.024, x1-.024, z1-fo; fz0 = fz1-fh; r = np.random.default_rng(40+i); ko = [(r.normal(0, 1), r.uniform(4, 13), r.uniform(3, 11), r.uniform(0, 6.3), r.uniform(0, 6.3)) for _ in range(9)]
    be = [(r.uniform(x0+.03, x1-.03), r.uniform(z0+.03, z0+.24), r.uniform(.010, .026), r.uniform(.0004, .0011)) for _ in range(int(r.integers(1, 4)))]
    def yf(X, Z):
        e = np.minimum(np.minimum(X-x0, x1-X), np.minimum(Z-z0, z1-Z)); q = .0045; y = np.where(e < q, q-np.sqrt(np.maximum(q*q-(q-np.minimum(e, q))**2, 0)), 0)
        cx, cz = (fx0+fx1)/2, (fz0+fz1)/2; ra = .013; dx, dz = np.abs(X-cx)-((fx1-fx0)/2-ra), np.abs(Z-cz)-((fz1-fz0)/2-ra); d = np.hypot(np.maximum(dx, 0), np.maximum(dz, 0))+np.minimum(np.maximum(dx, dz), 0)-ra; s = np.clip(-d/.0065, 0, 1); s = s*s*(3-2*s)
        wu = sum(a*np.cos((X-x0)*fx+p)*np.cos((Z-z0)*fz+q2) for a, fx, fz, p, q2 in ko)*.00010*np.clip(e/.03, 0, 1); de = sum(-t*np.exp(-((X-a)**2+(Z-b)**2)/(2*g*g)) for a, b, g, t in be)
        lo = np.full_like(X, 9.); zu, zo = fz0+SP['rand']+SP['b'], fz1-SP['rand']-SP['b']
        for j in range(SP['n']): lo = np.minimum(lo, np.hypot(X-(cx+(j-(SP['n']-1)/2)*SP['p']), np.maximum(np.maximum(zu-Z, Z-zo), 0))-SP['b'])
        q3 = .0013; t3 = np.clip(-lo/q3, 0, 1); lipp = q3*(1-np.sqrt(np.maximum(1-t3*t3, 0))); tief = lo < -q3; o_ = np.where(tief, .022, lipp)
        return yF+y+.0028*s+wu-de*np.clip(e/.02, 0, 1)+o_, np.where(tief, -1., np.exp(-e/.0032)+.30*np.exp(-np.abs(d)/.003)+.55*np.exp(-np.abs(lo)/.0012))
    cx = (fx0+fx1)/2; sx = [cx+(j-(SP['n']-1)/2)*SP['p'] for j in range(SP['n'])]; ku = lambda q: (q-SP['b']-.0014, q-SP['b']+.0018, .00022); kr = lambda q: (q+SP['b']-.0018, q+SP['b']+.0014, .00022)
    o = netz('tuer', dichte(x0, x1, (fx0+.003, fx1-.003), fein=[k_ for q in sx for k_ in (ku(q), kr(q), (q-SP['b'], q+SP['b'], .0009))]), dichte(z0, z1, (fz0+.003, fz1-.003), fein=[(fz0+SP['rand']-.0016, fz0+SP['rand']+.0062, .00030), (fz1-SP['rand']-.0062, fz1-SP['rand']+.0016, .00030)]), yf, L, x0, z0, w, h)
    T_ = [o]; ko_, kh = B['karte']; ka0, ka1 = x0+.030, x1-.030; kz1 = z1-ko_; kz0 = kz1-kh
    # Kartenhalter: drei gefalzte Stege, dahinter die Karte
    c = box('karte', (ka0+.001, yF-.0009, kz0+.001), (ka1-.001, yF-.0002, kz1-.0012), pa, .0002); T_.append(c)
    for a, b_ in (((ka0-.0035, kz0-.0035), (ka0+.0035, kz1)), ((ka1-.0035, kz0-.0035), (ka1+.0035, kz1)), ((ka0-.0035, kz0-.0035), (ka1+.0035, kz0+.0030))): T_.append(box('steg', (a[0], yF-.0030, a[1]), (b_[0], yF+.0005, b_[1]), ni, .0009))
    # Drehriegel: Rosette, Zylinder mit Schlitz, kleine Öse unten
    lx, lz = x1-.036, z1-B['schloss']
    def dreh(P_, m, n=96):
        v, f = [], []
        for rr, y in P_: v += [(lx+rr*math.cos(math.tau*k/n), yF+y, lz+rr*math.sin(math.tau*k/n)) for k in range(n)]
        for k in range(len(P_)-1): f += [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for j in range(n)]
        g = bpy.data.meshes.new('dreh'); g.from_pydata(v, [], f); g.update(); g.materials.append(m); g.shade_smooth(); q = link(bpy.data.objects.new('dreh', g)); e = q.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(40); T_.append(q); return q
    dreh([(.0192, .001), (.0192, -.0008), (.0188, -.0020), (.0178, -.0030), (.0162, -.0036), (.0140, -.0038), (.0128, -.0036), (.0122, -.0028)], ni); dreh([(.0122, -.0010), (.0122, -.0080), (.0118, -.0092), (.0108, -.0100), (.0094, -.0104), (1e-6, -.0106)], me_)
    s = box('schlitz', (lx-.0011, yF-.0109, lz-.0066), (lx+.0011, yF-.0100, lz+.0066), DU); s.rotation_euler = (0, 0, 0); T_.append(s)
    # Bänder links
    for q in (.13, .87): z = z0+h*q; T_.append(cyl('band', (x0-.0052, -.0062, z-.024), (x0-.0052, -.0062, z+.024), .0052, ni, 32))
    w_ = r.uniform(0, .30); piv = Matrix.Translation(V((x0, 0, 0))) @ Matrix.Rotation(math.radians(-w_), 4, 'Z') @ Matrix.Translation(V((-x0, 0, 0)))
    for q in T_: q.matrix_world = piv @ q.matrix_world
def korpus(L, offen=False):
    a, b_ = X0-.0075, -X0+.0075
    def k(lo, hi, bev=.0015):
        o = box('korpus', lo, hi, L, bev); return o
    k((a, -.002, SO), (X0-.0001, .450, TOP-.004)); k((-X0+.0001, -.002, SO), (b_, .450, TOP-.004)); k((a-.004, -.0085, zt(M-1)+TH+.0035), (b_+.004, .455, TOP), .0032); k((a, .000, SO), (b_, .012, SO+LI-.003), .0015)
    for i in range(1, N): k((X0+i*P-.0052, .006, SO), (X0+i*P+.0052, .030, zt(M-1)+TH+.004), .001)
    for j in range(1, M): k((X0, .006, zt(j)-MI+.0008), (-X0, .030, zt(j)-.0008), .001)
    box('dunkel', (X0, .030, SO), (-X0, .034, TOP-.002), DU); box('sockel', (a+.006, .030, 0), (b_-.006, .440, SO), SOK, .001)
def raum():
    import uhr_putz as up; wand = box('wand', (-4, .47, -1), (4, .50, 4), up.putzwand())
    import halle as hh; bo = box('boden', (-4, -5, -.05), (4, .47, 0), hh.wood('diele', (.235, .120, .052), (.330, .180, .082), (.120, .056, .024), plank=.088, axis='x', coat=.55)); box('leiste', (-4, .452, 0), (4, .47, .075), mat('leiste', (.60, .55, .46), .45, coat=.3), .003)
DU = mat('dunkel', (.004, .004, .004), .8); SOK = mat('sockel', (.010, .016, .018), .55)
def buehne_licht():
    w = sc.world.node_tree.nodes['Background']
    if G == 'sky': light('f', 'AREA', (-3.0, -2.9, 2.7), 190, (.93, .97, 1), size=2.0, size_y=2.6, target=(.0, 0, .35)); light('f2', 'AREA', (3.4, -4.2, 1.6), 62, (1, .97, .92), size=2.6, size_y=2.4, target=(.2, 0, .4)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .26
    elif G == 'sun': wandlicht.sonne(A_('az', -52.), A_('el', 33.), (A_('fx', -.05), A_('fz', .36)), X0=3.6, e=8.5, b=.040, pan=(.30, .40), rows=4, cols=4)
    elif G == 'sunM': wandlicht.sonne(A_('az', -58.), A_('el', 13.), (A_('fx', .10), A_('fz', .40)), X0=3.6, ang=.7, e=8.5, b=.040, pan=(.28, .36))
    elif G == 'sunA': wandlicht.sonne(A_('az', 57.), A_('el', 11.), (A_('fx', -.10), A_('fz', .40)), X0=3.6, ang=.7, e=8.0, b=.040, pan=(.28, .36))
    elif G == 'mond': wandlicht.sonne(A_('az', -52.), A_('el', 36.), (A_('fx', .35), A_('fz', .40)), X0=3.6, e=8.0, b=.040, pan=(.28, .36))
    elif G == 'lampe':
        q = N*P/2; L = [-.5*q, .5*q] if N > 3 else [0]
        for x in L: light('l', 'SPOT', (x, -1.85, TOP+.62), 420, (1, 1, 1), target=(x, 0, .44*TOP), spot=math.radians(66 if N > 3 else 62), blend=1., soft=.10)
        light('l2', 'AREA', (0, -2.6, 2.6), 16, (1, 1, 1), size=1.2, target=(0, 0, .3)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .010
t0 = time.time(); r = sc.render; ni = metall('nickel', (.62, .60, .56), .26); mes = metall('messing', (.76, .54, .23), .24)
def kamera(cx, cz, W, H, w, D):
    c = bpy.data.cameras.new('C'); k = link(bpy.data.objects.new('C', c)); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36*D/W; k.location = (cx, -D, B['zc'] if T == 'front' else cz); k.rotation_euler = (math.pi/2, 0, 0); c.shift_x = 0; c.shift_y = (cz-k.location[2])/W; c.clip_end = 60; sc.camera = k
    r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
if T == 'front':
    kratzer(); L = lack(); L2 = lack('lack2', .9); pa = mat('pappe', (.80, .745, .62), .88, spec=.2); noise_mix(pa, (.76, .70, .575), (.835, .785, .665), 34, 5); korpus(L2); raum()
    for j in range(M):
        for i in range(N): tuer(X0+i*P+(P-TW)/2, zt(j), i+N*(M-1-j), L, ni, mes, pa)
    if A_('oben', 1):
        import spind_oben; spind_oben.oben(BAU, TOP)
    buehne_licht(); kamera(0, (B['Z0']+B['Z1'])/2, B['W'], B['Z1']-B['Z0'], A_('w', 1000), B['D'])
elif T == 'innen':   # Blick in einen offenen Spind, näher dran für mehr Tiefe
    L = lack('lack2', .25); a, z = -TW/2, 0; h = TH; d = .30
    for lo, hi in (((a-.004, 0, -.004), (a, d, h+.004)), ((-a, 0, -.004), (-a+.004, d, h+.004)), ((a-.004, d, -.004), (-a+.004, d+.004, h+.004)), ((a-.004, 0, -.004), (-a+.004, d, 0)), ((a-.004, 0, h), (-a+.004, d, h+.004))): box('w', lo, hi, L)
    reg = h-B['feld'][0]-B['feld'][1]*.92 if BAU == 'breit' else -1.
    if reg > 0: box('regal', (a, .035, reg-.0012), (-a, d, reg), L, .0006); box('kante', (a, .034, reg-.014), (-a, .0352, reg), L, .0005)
    box('leuchte', (-.055, .060, h-.010), (.055, .085, h), mat('lg', (.5, .5, .5), .4), .002); box('led', (-.050, .063, h-.0112), (.050, .082, h-.0098), emit('led', (1, 1, 1), 60 if G == 'lampe' else 0)); light('sp', 'AREA', (0, .072, h-.013), 1.05 if G == 'lampe' else 0, size=.09, size_y=.016, target=(0, .10, 0)); light('sp2', 'AREA', (0, .072, reg-.006), .85 if G == 'lampe' else 0, size=.16, size_y=.012, target=(0, .16, 0))
    if arg.get('ding'):
        import spind_ding; spind_ding.ding(arg['ding'], reg)
    w = sc.world.node_tree.nodes['Background']; w.inputs[1].default_value = .0
    if G == 'lampe': light('vor', 'AREA', (-.62, -1.15, h+.12), 3.4, size=.55, size_y=.75, target=(0, .1, h*.72)); light('vor2', 'AREA', (.85, -1.5, h*.7), 1.5, size=.5, size_y=.8, target=(0, .1, h*.7)); w.inputs[0].default_value = (1, .9, .8, 1); w.inputs[1].default_value = .012
    if G == 'sky': w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .30; light('f', 'AREA', (-2.2, -2.6, 1.9), 95, (.96, .98, 1), size=1.6, size_y=2., target=(0, .1, h/2))
    kamera(0, h/2, TW, h, A_('w', 360), A_('D', 1.9))
elif T == 'rueck':   # Türinnenseite: gefalzter Rand, Hutprofil
    L = lack('lack2', .5); a = -TW/2; h = TH; box('blatt', (a, 0, 0), (-a, .002, h), L)
    for lo, hi in (((a, -.014, 0), (a+.0012, 0, h)), ((-a-.0012, -.014, 0), (-a, 0, h)), ((a, -.014, 0), (-a, 0, .0012)), ((a, -.014, h-.0012), (-a, 0, h)), ((a, -.0145, 0), (a+.012, -.0133, h)), ((-a-.012, -.0145, 0), (-a, -.0133, h)), ((a+.012, -.0145, 0), (-a-.012, -.0133, .012)), ((a+.012, -.0145, h-.012), (-a-.012, -.0133, h))): box('falz', lo, hi, L, .0005)
    box('hut', (-.030, -.011, .012), (.030, 0, h-.012), L, .004); w = sc.world.node_tree.nodes['Background']
    if G == 'sky': w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .34; light('f', 'AREA', (-2.2, -2.6, 1.9), 100, (.96, .98, 1), size=1.6, size_y=2., target=(0, 0, h/2))
    else: light('sp', 'AREA', (-.32, -.42, h*.92), 6, size=.2, target=(0, 0, h*.55)); w.inputs[1].default_value = .012
    kamera(0, h/2, TW, h, A_('w', 360), 4.)
if T == 'innen' and arg.get('ding'):   # nur das obere Fach
    r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x = 0, 1; r.border_min_y, r.border_max_y = (reg-.0145)/h, 1
n_ = f"{T}-{BAU}-{G}{'-'+arg['ding'] if arg.get('ding') else ''}{arg.get('n', '')}"; print('gebaut', round(time.time()-t0, 1), 's', flush=True)
render(f'{OUT}/{n_}.exr', spp=A_('spp', 24), bounces=5, thresh=A_('th', .02))
