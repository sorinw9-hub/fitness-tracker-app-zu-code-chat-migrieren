"""Medaillenkasten (Monate der Ausdauer): geprägte Medaille und Samtkasten.
./wr.sh medaille.py teil=vorn|hinten g=tag|nacht w=512 spp=…  o=med            freigestellt, weißes Metall (Farbe erst beim Packen)
./wr.sh medaille.py teil=kasten bau=breit|mittel|hoch g=sky|sun|sunM|sunA|lampe|mond w=…  o=med
Medaille: 1 mm = .01, Halbmesser 30 mm, Kamera blickt nach +y, parallel. Kasten: 1 mm = .005 (Licht wie bei den Brettern der Stoppuhren)."""
import sys, os, time
from werk import *
import numpy as np, wandlicht
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'tag'); T = arg.get('teil', 'vorn'); BAU = arg.get('bau', 'breit'); OUT = '/home/user/render/'+arg.get('o', 'med'); os.makedirs(OUT, exist_ok=True)
sc = reset(); V = Vector; r = sc.render; t0 = time.time(); R = 30.
# Maße der drei Kästen in mm, gleich in 19-medaillen.css: Spalten, Zeilen, Fach, Rahmen, Rand, Kopfleiste, Rand oben/unten, Schild (Breite, Höhe, Mitte im Fach)
KA = {'breit': dict(c=6, z=2, fb=78, fh=95, ra=14, pa=12, ko=40, po=8, pu=6, sb=54, sh=12.5, sy=83.2, ec=19), 'mittel': dict(c=4, z=3, fb=78, fh=95, ra=14, pa=12, ko=42, po=8, pu=6, sb=54, sh=12.5, sy=83.2, ec=18), 'hoch': dict(c=3, z=4, fb=78, fh=97, ra=9, pa=4, ko=64, po=6, pu=3, sb=54, sh=14.5, sy=83.6, ec=14)}
MY = 38.5      # Mitte der Medaille im Fach
def gitter(name, X, Y, Z, m, attr=None, zu=False):    # Höhenfeld als Netz, Felder (nz, nx); zu = in x geschlossen
    nz, nx = X.shape; co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype('f'); i = np.arange(nz*nx).reshape(nz, nx); a, b = (i, np.roll(i, -1, 1)) if zu else (i[:, :-1], i[:, 1:]); q = np.stack([a[:-1], a[1:], b[1:], b[:-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype('i')); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype='i')); me.update(calc_edges=True)
    for k, v in (attr or {}).items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.ravel().astype('f'))
    me.materials.append(m); me.shade_smooth(); return link(bpy.data.objects.new(name, me))
def sst(x): x = np.clip(x, 0, 1); return x*x*(3-2*x)
def wulst(d, w): return np.sqrt(np.clip(1-(d/w)**2, 0, 1))
def praegung(vorn, n=2200):       # Höhe in mm auf quadratischem Raster, dazu blank (1) oder matt (0)
    q = (np.arange(n)+.5)/n*2*R*1.02-R*1.02; X, Z = np.meshgrid(q, -q); D = np.hypot(X, Z); A = np.arctan2(Z, X); px = q[1]-q[0]
    h = np.full_like(X, .30); bl = np.zeros_like(X)
    def auf(neu, wo): nonlocal h, bl; k = wo & (neu > h); h = np.where(k, neu, h); bl = np.where(k, 1, bl)
    N = 104; a = (A/math.tau*N+.5) % 1-.5; dp = np.hypot(D-27.95, a*math.tau/N*27.95); auf(.34+.62*wulst(dp, .66), dp < .66)      # Perlrand
    if vorn:
        ax = np.abs(X); RK = 24.05
        auf(.62*wulst(D-RK, .42)+.1, (np.abs(D-RK) < .42) & (Z < 21.5))                                                          # Zweig
        K = 15
        for k in range(K-1, -1, -1):
            f = math.radians(-76+k*150/(K-1)); P = np.array([RK*math.cos(f), RK*math.sin(f)]); t = np.array([-math.sin(f), math.cos(f)]); nn = np.array([math.cos(f), math.sin(f)]); kl = 1-.16*max(0, (k-9)/5)
            for be, L, W, zu in ((35, 4.9, 1.10, 0), (-35, 4.7, 1.06, 0), (0, 5.6, 1.18, .26)):
                b = math.radians(be); d = t*math.cos(b)+nn*math.sin(b); s = np.array([-d[1], d[0]]); x, z = ax-P[0], Z-P[1]; u = (x*d[0]+z*d[1])/(L*kl); v = x*s[0]+z*s[1]; ok = (u > .001) & (u < .999); uu = np.clip(u, .001, .999); w = W*kl*np.sin(math.pi*uu**.72)**.88+1e-4; e = np.abs(v)/w
                auf(.22+.72*uu+zu+.62*np.clip(1-e**2.3, 0, 1)**.7-.20*np.clip(1-np.abs(v)/.17, 0, 1)*sst(uu*5)*sst((1-uu)*4), ok & (e < 1))
            if k % 2 and k < K-1:
                for s in (-1, 1): c = P+nn*s*2.72+t*4.0; d = np.hypot(ax-c[0], Z-c[1]); auf(.55+.70*wulst(d, .55), d < .55)      # Beeren
        for m, W, H_ in ((2.95, 2.85, 1.36),):                                                                                    # Schleife
            x, z = ax-m, Z+23.95; c, s = math.cos(.22), math.sin(.22); e = np.hypot((x*c+z*s)/W, (-x*s+z*c)/H_); auf(.75+.95*wulst(e-.70, .32), (e > .38) & (e < 1.02)); k = e <= .38; h = np.where(k, .35, h); bl = np.where(k, 0, bl)
        for (x0, z0, x1, z1) in ((.5, -24.7, 4.6, -26.7),):
            dx, dz = x1-x0, z1-z0; L = math.hypot(dx, dz); u = ((ax-x0)*dx+(Z-z0)*dz)/L/L; v = (-(ax-x0)*dz+(Z-z0)*dx)/L; w = .62+.42*np.clip(u, 0, 1); auf(.85+.45*np.clip(1-(np.abs(v)/w)**2, 0, 1)**.6, (u > 0) & (u < 1-.16*(1-np.abs(v)/w)) & (np.abs(v) < w))
        d = np.hypot(X, Z+24.05); auf(1.35+.75*wulst(d, 1.18), d < 1.18)
        x, z = X, Z-24.05; th = (np.arctan2(x, z)/math.tau*5) % 1; th = np.minimum(th, 1-th)*math.tau/5; ro, ri, w36 = 2.70, 1.10, math.pi/5; ed = ro*ri*math.sin(w36)/(ro*np.sin(th)+ri*np.sin(w36-th)); e = np.hypot(x, z)/ed; auf(.35+1.45*(1-e), e < 1)      # Stern
        feld, lip = 18.55, (18.7, 20.35)
        k = D < 20.35; h = np.where(k, .12, h); bl = np.where(k, 2, bl)                                                             # Rinne für die Emaille
        k = D < 18.7; h = np.where(k, .22+.42*(D/18.7)**2, h); bl = np.where(k, 0, bl)
    else:
        lip = (26.35,); k = D < 26.35; h = np.where(k, .24+.55*(D/26.35)**2, h); bl = np.where(k, 0, bl)
    for l in lip: auf(.30+.62*wulst(D-l, .30), np.abs(D-l) < .30)
    k = D > 28.7; h = np.where(k, np.where(D < 29.95, 1.15+1.05*wulst(D-29.32, .66), .8), h); bl = np.where(k, 1, bl)              # Rand
    from scipy.ndimage import gaussian_filter as gf
    h = gf(h, .050/px); kav = np.clip((gf(h, .85/px)-h)/.55, 0, 1); kav = gf(kav, .05/px); return q, h, gf(bl, .04/px), kav
def karte(vorn, N=768):      # Normalen (R, G) und Blankheit/Patina (B) für die drehbare Medaille
    from PIL import Image
    q, h, bl, kav = praegung(vorn); px = q[1]-q[0]; gz, gx = np.gradient(h, px); gz = -gz; l = np.sqrt(1+gx*gx+gz*gz); b = np.where(bl > .5, .5+.5*np.clip(bl, 0, 1), .5-.5*kav); a = np.stack([-gx/l, -gz/l, b*2-1], -1).astype('f')
    im = np.stack([np.asarray(Image.fromarray(a[..., i]).resize((N, N), Image.BOX if N*2 < len(q) else Image.LANCZOS), 'f') for i in range(3)], -1); im = ((im*.5+.5).clip(0, 1)*255+.5).astype('uint8'); p = f"{OUT}/relief-{'vorn' if vorn else 'hinten'}.png"; Image.fromarray(im).save(p); print('Karte', p, im.shape, flush=True)
def medaille(vorn):
    from scipy.ndimage import map_coordinates as mc
    q, h, bl, kav = praegung(vorn); n = len(q); px = q[1]-q[0]
    b = 512; f = n//b*b; np.save(f'{OUT}/kav-{T}.npy', kav.astype('f'))
    na, nr = 2160, 680; a = np.linspace(0, math.tau, na, endpoint=False); rr = np.concatenate([np.linspace(.02, 29.92, nr), [29.97, 30., 30., 30.]]); Q, An = np.meshgrid(rr, a, indexing='ij'); x, z = Q*np.cos(An), Q*np.sin(An)
    s = lambda F: mc(F, [(-z-q[0])/px, (x-q[0])/px], order=1, mode='nearest'); H, B = s(h), s(bl); H[-4] = np.minimum(H[-4], 1.45); H[-3] = 1.2; H[-2] = -1.4; H[-1] = -3.; E = .01
    m = mat('med', (.93, .93, .93), .3, metal=1); N, l, bs = nodes(m); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'rauh'; l.new(at.outputs['Fac'], bs.inputs['Roughness']); ma = N.new('ShaderNodeAttribute'); ma.attribute_name = 'matt'
    eb(m, (rechn(m, 'MULTIPLY', ns(m, 420, 3, .6), ma.outputs['Fac']), .42 if vorn else .10, .0016), (ns(m, 9, 4, .6), .12, .0020))
    if not vorn or A_('strahl', 1):          # Sonnenschliff: Glanz läuft strahlenförmig um die Mitte
        an = N.new('ShaderNodeAttribute'); an.attribute_name = 'schliff'; l.new(an.outputs['Fac'], bs.inputs['Anisotropic']); tg = N.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'Y'; l.new(tg.outputs[0], bs.inputs['Tangent'])
    feld = Q < (18.5 if vorn else 26.2); matt = np.where(feld, .35 if vorn else 0, np.clip(1-B, 0, 1)); rauh = np.where(feld, A_('rf', .34 if vorn else .30), np.where(B > 1.5, .10, .44-.27*np.clip(B, 0, 1)))
    gitter('medaille', x*E, -H*E, z*E, m, {'rauh': rauh, 'matt': matt, 'schliff': np.where(feld, A_('sch', .55 if vorn else .72), 0)}, True)
def umwelt(oben, unten, st):
    w = sc.world.node_tree; n, l = w.nodes, w.links; tc = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], se.inputs[0]); ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .34; ra.color_ramp.elements[1].position = .72; ra.color_ramp.elements[0].color = (*unten, 1); ra.color_ramp.elements[1].color = (*oben, 1)
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .5; mu.inputs[2].default_value = .5; l.new(se.outputs[2], mu.inputs[0]); l.new(mu.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = st
def licht_medaille():
    if G == 'tag':
        light('k', 'AREA', (-1.9, -3.0, 2.2), 230, (1, .975, .94), size=1.9, size_y=2.2, target=(0, 0, 0)); light('s', 'AREA', (2.7, -2.3, .8), 60, (.90, .95, 1), size=1.4, size_y=1.8, target=(0, 0, 0)); light('u', 'AREA', (.2, -1.5, -2.0), 22, (1, .93, .84), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((.92, .95, 1), (.10, .095, .09), .62)
    else: light('k', 'AREA', (.10, -2.3, 2.4), 225, (1, .82, .60), size=1.0, size_y=.8, target=(0, 0, 0)); light('s', 'AREA', (-2.6, -1.8, .5), 30, (.55, .72, 1), size=1.2, size_y=1.6, target=(0, 0, 0)); light('u', 'AREA', (0, -1.6, -1.8), 13, (1, .78, .52), size=2.4, size_y=.8, target=(0, 0, 0)); umwelt((1, .84, .62), (.05, .046, .05), .24)
def ortho(W, H, w):
    c = bpy.data.cameras.new('C'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); k = link(bpy.data.objects.new('C', c)); k.location = (0, -4, 0); k.rotation_euler = (math.pi/2, 0, 0); c.clip_end = 60; sc.camera = k; r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
# ---- der Kasten ----
def mahagoni(name, laengs, seed):      # laengs = (x, y, z)-Streckung der Maserung
    m = mat(name, (.12, .03, .012), .42, spec=.35, coat=.26, coat_rough=.16); st = laengs; o = (1, 1, 1)
    f1 = ns(m, 5.5+seed*.1, 6, .62, st, 1.3); f2 = ns(m, 62+seed, 6, .74, tuple(q*(1. if q == 1 else .6) for q in st), .5); f3 = ns(m, 230+seed, 3, .6, tuple(q*(1. if q == 1 else .5) for q in st)); f = mische(m, rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', f1, .30), 2.4, True), (.036, .0070, .0028), (.205, .049, .0145)); f = mische(m, rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', f2, .47), 3.2, True), f, (.024, .0050, .0022)); f = mische(m, rechn(m, 'MULTIPLY', rechn(m, 'SUBTRACT', f3, .58), 5.0, True), f, (.012, .0028, .0014)); n, l, b = nodes(m); l.new(f, b.inputs['Base Color']); eb(m, (f3, .20, .0012), (f2, .16, .0016), (ns(m, 3, 3), .10, .012)); return m
def kasten(licht=False):      # licht = nur weiße Fläche in Höhe der Medaillen: zeigt, wo Sonne und Lampe hinfallen
    k = KA[BAU]; E = .005; W = k['c']*k['fb']+2*(k['ra']+k['pa']); H = k['ko']+k['po']+k['z']*k['fh']+k['pu']+k['ra']; X_ = lambda x: (x-W/2)*E; Z_ = lambda z: (H/2-z)*E; print(BAU, 'Kasten', W, 'x', H, 'mm', flush=True)
    # Samt: Florrichtung und Glanz am flachen Blick, dazu Streichspuren
    s = mat('samt', (.105, .0050, .0135), .92, spec=.12); n, l, b = nodes(s); b.inputs['Sheen Weight'].default_value = 1.; b.inputs['Sheen Roughness'].default_value = .34; b.inputs['Sheen Tint'].default_value = (1, .30, .36, 1)
    st = ns(s, 4.2, 5, .62, (1, 1, 2.1), 1.6); fl = ns(s, 520, 2, .6); f = mische(s, rechn(s, 'MULTIPLY', rechn(s, 'SUBTRACT', st, .36), 2.6, True), (.062, .0026, .0078), (.150, .0085, .0205)); f = mische(s, rechn(s, 'MULTIPLY', rechn(s, 'SUBTRACT', fl, .42), 1.6, True), f, (.050, .0022, .0066)); l.new(f, b.inputs['Base Color']); eb(s, (fl, .75, .0040), (st, .55, .020))
    x0, x1, z0, z1 = k['ra']-1.5, W-k['ra']+1.5, k['ko']-1.5, H-k['ra']+1.5; nx, nz = round((x1-x0)/.42), round((z1-z0)/.42); x, z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); y = np.full_like(x, 6.); rng = np.random.default_rng(4)
    for j in range(k['z']):
        for i in range(k['c']):
            cx, cz = k['ra']+k['pa']+(i+.5)*k['fb'], k['ko']+k['po']+j*k['fh']+MY; d = np.hypot(x-cx, z-cz); a = np.arctan2(z-cz, x-cx); d = d+.10*np.sin(a*3+rng.uniform(0, 6))+.07*np.sin(a*7+rng.uniform(0, 6)); y += 8.4*sst((34.2-d)/2.9)-.62*np.exp(-((d-35.3)/1.5)**2)
    y += .10*np.sin(x*.07+z*.03)+.08*np.sin(z*.11-x*.02); gitter('samt', X_(x), y*E, Z_(z), s) if not licht else box('weiss', (X_(x0), 10*E, Z_(z1)), (X_(x1), 11*E, Z_(z0)), mat('weiss', (.8, .8, .8), 1, spec=0))
    # Schilder: leicht gewölbtes Blech, damit das Fensterlicht darüber läuft
    def schild(cx, cz, b, h, m, nx=64, nz=26):
        u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, nz)); d = np.minimum((1-np.abs(u))*b/2, (1-np.abs(v))*h/2); Y = 4.55*E+.55*E*(1-sst(d/(.8*E)))+.95*E*u*u+.42*E*v*v; o = gitter('schild', cx+u*b/2, Y, cz-v*h/2, m); so = o.modifiers.new('d', 'SOLIDIFY'); so.thickness = 1.6*E; so.offset = -1; return o
    ms = metall('schild', (.88, .565, .185), .27, (1, 1, 26)); eb(ms, (ns(ms, 60, 4, .6, (.05, 1, 3.2)), .16, .0010)); sr = metall('schraube', (.62, .44, .19), .22)
    for j in range(k['z']):
        for i in range(k['c']):
            cx, cz = k['ra']+k['pa']+(i+.5)*k['fb'], k['ko']+k['po']+j*k['fh']+k['sy']; schild(X_(cx), Z_(cz), k['sb']*E, k['sh']*E, ms)
            for q in (-1, 1):
                p = (X_(cx+q*(k['sb']/2-2.3)), 4.62*E, Z_(cz)); bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, radius=1.05*E, location=p); o = bpy.context.object; o.scale = (1, .42, 1); o.data.materials.append(sr); o.data.shade_smooth(); box('schlitz', (p[0]-.95*E, p[1]-.62*E, p[2]-.12*E), (p[0]+.95*E, p[1]-.30*E, p[2]+.12*E), mat('dunkel', (.02, .012, .005), .8))
    # Rahmen: vier Leisten auf Gehrung, innen Messing eingelegt
    quer, hoch = mahagoni('quer', (.09, 1, 1), 1), mahagoni('hoch', (1, 1, .09), 3); a, u = k['ra'], k['ko']; Y0, Y1 = -6., 9.
    def leiste(P, m, name):        # Vieleck (x, z) in mm als Balken mit weichen Kanten
        v = [(X_(px), Y0*E, Z_(pz)) for px, pz in P]+[(X_(px), Y1*E, Z_(pz)) for px, pz in P]; q = len(P); f = [tuple(range(q))[::-1], tuple(range(q, 2*q))]+[(i, (i+1) % q, (i+1) % q+q, i+q) for i in range(q)]; o = netz_(name, v, f, m, False); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); md = o.modifiers.new('b', 'BEVEL'); md.width = 1.15*E; md.segments = 5; md.limit_method = 'ANGLE'; md.angle_limit = .5; o.data.shade_smooth(); return o
    leiste([(-20, -20), (W+20, -20), (W+20, 0), (W-a, u), (a, u), (-20, 0)], quer, 'oben'); leiste([(-20, H), (a, H-a), (W-a, H-a), (W+20, H), (W+20, H+20), (-20, H+20)], quer, 'unten')
    leiste([(-20, 0), (0, 0), (a, u), (a, H-a), (-20, H+6)][:0] or [(-20, 0), (a, u), (a, H-a), (-20, H+20*0)], hoch, 'links'); leiste([(W+20, 0), (W-a, u), (W-a, H-a), (W+20, H)], hoch, 'rechts')
    br = metall('messing', (.88, .565, .185), .20); d = 1.5
    for (xa, za, xb, zb) in ((a-d, u-d, W-a+d, u), (a-d, H-a, W-a+d, H-a+d), (a-d, u, a, H-a), (W-a, u, W-a+d, H-a)): box('einlage', (X_(xa), -6.75*E, Z_(zb)), (X_(xb), 8*E, Z_(za)), br, .35*E)
    ek = metall('ecke', (.88, .565, .185), .19); eb(ek, (ns(ek, 40, 3, .6), .10, .0012))
    L, t_ = k['ec'], 4.6
    for sx in (0, 1):
        for sz in (0, 1):
            Pk = [(-3, -3), (L, -3), (L, t_)]+[(L-(L-t_)*math.sin(q), L-(L-t_)*math.cos(q)) for q in np.linspace(0, math.pi/2, 22)][1:]+[(-3, L)]; fx = (lambda x: W-x) if sx else (lambda x: x); fz = (lambda z: H-z) if sz else (lambda z: z); v = [(X_(fx(px)), Y0*E-.05*E, Z_(fz(pz))) for px, pz in Pk]+[(X_(fx(px)), (Y0-1.1)*E, Z_(fz(pz))) for px, pz in Pk]; q = len(Pk)
            f = [tuple(range(q)), tuple(range(q, 2*q))]+[(i, (i+1) % q, (i+1) % q+q, i+q) for i in range(q)]; o = netz_('ecke', v, f, ek, False); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); md = o.modifiers.new('b', 'BEVEL'); md.width = .45*E; md.segments = 4; md.limit_method = 'ANGLE'; md.angle_limit = .5; o.data.shade_smooth()
            p = (X_(fx(.40*L)), (Y0-1.1)*E, Z_(fz(.40*L))); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.35*E, location=p); o = bpy.context.object; o.scale = (1, .4, 1); o.data.materials.append(sr); o.data.shade_smooth()
            a_ = .6+sx*1.1+sz*.5; o = box('schlitz', (-1.2*E, -.7*E, -.15*E), (1.2*E, -.2*E, .15*E), mat('dunkel', (.02, .012, .005), .8)); o.rotation_euler = (0, a_, 0); o.location = p
    return W*E, H*E
def licht_kasten(H):
    def spiegel(x, z, b, h, s, y=-5.):
        o = box('sp', (x-b/2, y-.01, z-h/2), (x+b/2, y, z+h/2), emit('sp', (1, 1, 1), s)); o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False
    if G == 'sky': spiegel(-1.5, 1.5, 2.0, 2.8, 1.9); spiegel(1.0, 1.2, 1.1, 2.6, 1.0); spiegel(0, -1.2, 9, 2.2, .20)
    if G == 'lampe': spiegel(.0, 1.2, 3.4, 1.5, 1.5); spiegel(0, -.6, 9, 2.6, .34)
    w = sc.world.node_tree.nodes['Background']; FE = dict(pan=(.34, .36), rows=2, cols=3); m = {'breit': 0, 'mittel': .10, 'hoch': .30}[BAU]
    if G == 'sky': light('f', 'AREA', (-3.0, -2.9, 2.9), 215, (.93, .97, 1), size=2.0, size_y=2.6, target=(.0, 0, 0)); light('f2', 'AREA', (3.4, -4.2, 1.6), 70, (1, .97, .92), size=2.6, size_y=2.4, target=(.2, 0, 0)); w.inputs[0].default_value = (.95, .97, 1, 1); w.inputs[1].default_value = .30
    elif G == 'lampe': light('l', 'SPOT', (.10, -2.9, 2.2), 640, (1, 1, 1), target=(0, .2, m*.6), spot=math.radians(46.), blend=1., soft=.30); light('l2', 'AREA', (1.4, -2.6, 1.5), 26, (1, 1, 1), size=1.2, target=(.3, 0, 0)); w.inputs[0].default_value = (1, 1, 1, 1); w.inputs[1].default_value = .012
    else:
        az, el, fx, X0, e, b = {'sun': (-44., 27., .30, 3.0, 8.5, .040), 'sunM': (-52., 13., .40, 3.0, 8.5, .040), 'sunA': (52., 11., .30, 3.0, 8.0, .040), 'mond': (-50., 36., -.55, 3.6, 8.0, .032)}[G]
        wandlicht.sonne(az, el, (A_('fx', fx if BAU == 'breit' else fx*.35), A_('fz', m+.05)), X0=X0, ang=A_('ang', 1.6), e=e, b=b, **FE)
if T == 'licht':
    W, H = kasten(True); licht_kasten(H)
    for o in list(bpy.data.objects):
        if o.name.startswith(('schild', 'schlitz', 'Sphere')): bpy.data.objects.remove(o)
    ortho(W, H, A_('w', 320)); render(f'{OUT}/licht-{BAU}-{G}.exr', spp=A_('spp', 48), bounces=3, thresh=.01)
elif T.startswith('karte'): karte(T == 'karte', A_('n', 768))
elif T == 'kasten':
    W, H = kasten(); licht_kasten(H); ortho(W, H, A_('w', 900));
    if 'box' in arg: r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [float(q) for q in arg['box'].split(',')]
    print('gebaut', round(time.time()-t0, 1), flush=True); render(f'{OUT}/kasten-{BAU}-{G}.exr', spp=A_('spp', 24), bounces=4, thresh=A_('th', .02))
else:
    medaille(T == 'vorn'); licht_medaille(); sc.render.film_transparent = True; ortho(.612, .612, A_('w', 512)); print('gebaut', round(time.time()-t0, 1), flush=True)
    c = sc.cycles; c.samples = A_('spp', 48); c.use_adaptive_sampling = True; c.adaptive_threshold = A_('th', .015); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
    s = r.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; r.filepath = f'{OUT}/{T}-{G}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {T}-{G} {time.time()-t:.1f}s', flush=True)
