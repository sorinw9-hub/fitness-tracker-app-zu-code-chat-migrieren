"""Hölzerner Läufer für das Zielfoto.  key=value:
 ph=Schrittphase 0..1 · s=Schlitzanteil (0 = Augenblick, 1 = echte Zielkamera) · dip=Vorlage in Grad · g=tag|nacht|maske · px=Pixel je Meter · spp · o=Ordner · n=Name
Die Kamera steht seitlich (Blick nach +y, von oben geneigt) und läuft mit dem Läufer mit. Jede Bildspalte X zeigt die Haltung zur Zeit -X/v,
so wie sie eine Zielkamera durch ihren Schlitz sieht: ein Fuß am Boden wird lang, ein schwingendes Bein schmal."""
import sys, numpy as np
from werk import *
A = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); F = lambda k, d: float(A.get(k, d))
PH, SL, DIP, G, PX, SPP = F('ph', 0), F('s', 1), F('dip', 9), A.get('g', 'tag'), F('px', 164), int(F('spp', 64))
OUT = A.get('o', 'lauf'); NAME = A.get('n', f'l{PH:.2f}'); X0, X1, Z0, Z1 = -1.25, .95, -.16, 1.98; NEIG = math.radians(F('neig', 17)); ARM = F('arm', 0); ZYK = 2.42   # Meter je Doppelschritt
sc = reset(); os.makedirs(OUT, exist_ok=True); M_ = G == 'maske'

# ---- Werkstoffe
def holz(name, c1, c2, ro=.34):
    m = mat(name, c1, ro, spec=.5); n, l, b = nodes(m); f = ns(m, 26, 5, .62, (.16, 1, 1), .6); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .70
    r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[1].color = (*c1, 1); l.new(f, r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .16
    eb(m, (ns(m, 60, 3, .6, (.10, 1, 1)), .10, .0006)); return m
def lack(name, c, ro=.42):
    m = mat(name, c, ro, spec=.5); n, l, b = nodes(m)
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .22
    eb(m, (ns(m, 60, 3, .6, (.10, 1, 1)), .06, .0006)); return m
if M_:
    W_, S_ = emit('w', (1, 1, 1), 1), emit('s', (0, 0, 0), 1); hell = dunkel = hose = schuh = sohle = band = S_; hemd = W_
else:
    hell = holz('hell', (.76, .53, .31), (.58, .36, .18)); dunkel = holz('dunkel', (.56, .33, .16), (.40, .22, .10)); hemd = lack('hemd', (.80, .80, .78)); hose = lack('hose', (.035, .045, .075)); schuh = lack('schuh', (.90, .60, .02)); sohle = lack('sohle', (.80, .79, .75)); band = lack('band', (.80, .80, .78))

# ---- Teile: Drehkörper um die eigene x-Achse, Länge 1:1 in Metern
def kurve(P, n=9):   # glatter Umriss durch die Stützpunkte
    P = np.array(P, float); q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); o = []
    for i in range(1, len(q)-2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o.append(P[-1]); o = np.array(o); o[:, 1] = np.maximum(o[:, 1], 0); return [tuple(p) for p in o]
def teil(name, P, m, sy=1, sz=1, n=56): o = drehx(name, kurve(P), m, n, 60); o.scale = (1, sy, sz); o['s'] = (1, sy, sz); return o
def kugel(name, r, m): P = [(-r*math.cos(a), r*math.sin(a)) for a in np.linspace(0, math.pi, 25)]; o = drehx(name, P, m, 48, 0); o['s'] = (1, 1, 1); return o
Lt, Ls, Lo, Lu = .435, .425, .285, .245
T = {}
T['becken'] = teil('becken', [(-.115, 0), (-.112, .05), (-.085, .098), (-.03, .122), (.03, .118), (.075, .094), (.092, .05), (.094, 0)], hose, 1.22, .98)
T['bauch'] = teil('bauch', [(-.075, 0), (-.072, .045), (-.05, .084), (0, .102), (.05, .088), (.074, .048), (.077, 0)], hemd, 1.10, .92)
T['brust'] = teil('brust', [(-.150, 0), (-.147, .055), (-.125, .098), (-.05, .124), (.05, .148), (.115, .146), (.160, .112), (.182, .060), (.186, 0)], hemd, 1.16, .86)
T['hals'] = teil('hals', [(-.05, .052), (0, .045), (.06, .043)], hell)
T['kopf'] = teil('kopf', [(-.118, 0), (-.112, .034), (-.085, .060), (-.03, .080), (.04, .092), (.09, .080), (.122, .046), (.131, 0)], hell, .92, 1.10)
T['band'] = teil('band', [(-.021, .0905), (-.020, .0948), (0, .0962), (.020, .0948), (.021, .0905)], band, .925, 1.105)
for s in 'RL':
    T['schulter'+s] = kugel('schulter', .060, hemd); T['ober'+s] = teil('ober', [(.030, .030), (.045, .043), (.10, .049), (.18, .043), (.245, .033), (.258, .024)], hell)
    T['elle'+s] = kugel('elle', .036, dunkel); T['unter'+s] = teil('unter', [(.022, .022), (.034, .034), (.08, .040), (.15, .033), (.212, .024), (.224, .018)], hell)
    T['hand_g'+s] = kugel('hand_g', .023, dunkel); T['hand'+s] = teil('hand', [(.010, .012), (.024, .027), (.06, .038), (.10, .036), (.135, .022), (.146, 0)], hell, .62, 1)
    T['huefte'+s] = kugel('huefte', .078, hose); T['hose'+s] = teil('hose', [(.020, .060), (.05, .092), (.11, .094), (.170, .086), (.176, .080), (.174, .066)], hose)
    T['schenkel'+s] = teil('schenkel', [(.12, .070), (.17, .078), (.25, .070), (.33, .055), (.378, .046), (.394, .034)], hell); T['knie'+s] = kugel('knie', .050, dunkel)
    T['wade'+s] = teil('wade', [(.030, .030), (.046, .044), (.12, .061), (.21, .052), (.32, .034), (.382, .030), (.394, .024)], hell); T['knoechel'+s] = kugel('knoechel', .033, dunkel)
    T['fuss'+s] = teil('fuss', [(-.082, 0), (-.079, .026), (-.055, .043), (0, .046), (.07, .040), (.118, .036), (.134, .030), (.136, 0)], schuh, .92, .86)
    T['zeh'+s] = teil('zeh', [(-.012, 0), (-.010, .030), (.02, .036), (.052, .030), (.075, .015), (.080, 0)], schuh, 1.02, .74)
    T['sohle'+s] = box('sohle', (-.078, -.036, -.012), (.132, .036, .004), sohle, .010); T['sohle'+s]['s'] = (1, 1, 1); T['sohlz'+s] = box('sohlz', (-.006, -.035, -.011), (.070, .035, .003), sohle, .010); T['sohlz'+s]['s'] = (1, 1, 1)

# ---- Bewegung: Winkel über den Doppelschritt (0 = Aufsetzen), periodisch geglättet
def per(K, w=.022):
    p, v = np.array(K, float).T; g = np.arange(720)/720; y = np.interp(g, np.r_[p-1, p, p+1], np.r_[v, v, v]); k = np.exp(-.5*((np.arange(720)-360)/720/w)**2); y = np.fft.irfft(np.fft.rfft(y)*np.fft.rfft(np.fft.ifftshift(k/k.sum())), 720)
    return lambda q: float(np.interp((q % 1)*720, np.arange(721), np.r_[y, y[0]]))
HU = per([(0, 30), (.10, 17), (.18, 3), (.33, -25), (.40, -24), (.50, -4), (.62, 30), (.74, 56), (.84, 53), (.93, 38)])
KN = per([(0, 13), (.08, 30), (.16, 34), (.33, 15), (.42, 50), (.54, 104), (.64, 112), (.74, 88), (.86, 34), (.94, 12)])
FU = per([(0, 6), (.06, 0), (.18, -2), (.25, -20), (.33, -58), (.42, -88), (.54, -98), (.64, -66), (.76, -26), (.90, 6)])
ZE = per([(0, 6), (.08, 0), (.18, 2), (.26, 22), (.32, 38), (.37, 10), (.45, 0), (.9, 4)])
rot = lambda a, x, z: (x*math.cos(a)-z*math.sin(a), x*math.sin(a)+z*math.cos(a))
def bein(p, hx, hz):
    a = math.radians(HU(p)); b = a-math.radians(KN(p)); c = math.radians(FU(p)); d = c+math.radians(ZE(p))
    k = (hx+Lt*math.sin(a), hz-Lt*math.cos(a)); e = (k[0]+Ls*math.sin(b), k[1]-Ls*math.cos(b)); q = rot(c, .118, -.052); z = (e[0]+q[0], e[1]+q[1]); t = rot(d, .07, 0); h = rot(c, -.07, -.070)
    return k, e, z, (z[0]+t[0], z[1]+t[1]), (e[0]+h[0], e[1]+h[1]), c, d
def tief(p): _, _, z, t, h, _, _ = bein(p, 0, 0); return min(z[1]-.030, t[1]-.026, h[1]-.014)
g_ = np.arange(0, 1, .01); st = np.array([[1, math.cos(4*math.pi*p), math.sin(4*math.pi*p)] for p in g_ if p < .30 or .5 < p < .80]); zt = np.array([-min(tief(p), tief(p+.5)) for p in g_ if p < .30 or .5 < p < .80]); zk = np.linalg.lstsq(st, zt, rcond=None)[0]
HOCH = lambda p: float(zk @ [1, math.cos(4*math.pi*p), math.sin(4*math.pi*p)])
def leg(n, a, b, quer=(0, 1, 0), ort=0):   # Teil n: Ursprung in a (plus ort Meter), x-Achse nach b
    a, b = Vector(a), Vector(b); x = (b-a).normalized(); y = Vector(quer); y = (y-x*y.dot(x)).normalized(); z = x.cross(y); s = T[n]['s']; o = a+x*ort
    T[n].matrix_world = Matrix(((x[0]*s[0], y[0]*s[1], z[0]*s[2], o[0]), (x[1]*s[0], y[1]*s[1], z[1]*s[2], o[1]), (x[2]*s[0], y[2]*s[1], z[2]*s[2], o[2]), (0, 0, 0, 1)))
def haltung(p):
    z = HOCH(p); v = math.radians(DIP); wb = math.radians(7)*math.cos(math.tau*(p-.75)); ws = -math.radians(15)*math.cos(math.tau*(p-.75))   # Becken und Schultern drehen gegeneinander
    au = Vector((math.sin(v), 0, math.cos(v))); B = Vector((0, 0, z)); V = Vector((math.cos(v), 0, -math.sin(v)))
    qb = Vector((-math.sin(wb), math.cos(wb), 0)); qs = Vector((-math.sin(ws), math.cos(ws), 0)); Y = Vector((0, 1, 0))
    leg('becken', B-au*.02, B+au, qb); mi = B+au*.125; leg('bauch', mi, mi+au, (qb+qs)/2); br = B+au*.290; leg('brust', br, br+au, qs)
    nk = br+au*.182; ko = (au*.75+Vector((0, 0, 1))*.75).normalized(); leg('hals', nk, nk+ko, Y); kp = nk+ko*.165+Vector((.022, 0, 0)); leg('kopf', kp, kp+ko, Y); leg('band', kp+ko*.040, kp+ko, Y)
    for s, vz, q in (('R', -1, p), ('L', 1, p+.5)):
        h = B+qb*vz*.088-au*.045; k, e, zz, t, fe, c, d = bein(q, h[0], h[2]); y = h[1]; yk = y*.92; yf = y*.62
        H, K, E, Z = Vector((h[0], y, h[2])), Vector((k[0], yk, k[1])), Vector((e[0], yf, e[1])), Vector((zz[0], yf, zz[1]))
        leg('huefte'+s, H, K); leg('hose'+s, H, K); leg('schenkel'+s, H, K); leg('knie'+s, K, E); leg('wade'+s, K, E); leg('knoechel'+s, E, E+Vector((1, 0, 0)))
        r = Vector((math.cos(c), 0, math.sin(c))); r2 = Vector((math.cos(d), 0, math.sin(d))); u = Vector((-math.sin(c), 0, math.cos(c))); u2 = Vector((-math.sin(d), 0, math.cos(d)))
        leg('fuss'+s, E-u*.036, E-u*.036+r); leg('zeh'+s, Z+u*.006, Z+u*.006+r2); leg('sohle'+s, E-u*.068, E-u*.068+r, (0, -1, 0)); leg('sohlz'+s, Z-u2*.016, Z-u2*.016+r2, (0, -1, 0))
        # Arm gegengleich zum Bein derselben Seite
        w = math.cos(math.tau*(q-.25)); ob = math.radians((-14+40*w)*(1-ARM)+(-52+10*w)*ARM)+v*.4; bg = math.radians((98+16*w)*(1-ARM)+(34+8*w)*ARM); S = br+au*.100+qs*vz*.186; ab = .10*vz
        E1 = S+Vector((math.sin(ob)*Lo, ab*Lo*1.6, -math.cos(ob)*Lo)); fw = ob+bg; ein = -vz*(.18+.26*max(0, w)); D = Vector((math.sin(fw), ein, -math.cos(fw))).normalized(); H1 = E1+D*Lu
        leg('schulter'+s, S, E1); leg('ober'+s, S, E1); leg('elle'+s, E1, H1); leg('unter'+s, E1, H1); leg('hand_g'+s, H1, H1+D); leg('hand'+s, H1, H1+(D+Vector((.0, 0, .10))).normalized(), Vector((0, 1, 0)))

# ---- Licht
bg = sc.world.node_tree.nodes['Background']
def himmel(oben, unten, st):
    n, l = sc.world.node_tree.nodes, sc.world.node_tree.links; tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); mp = n.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1; mp.inputs[2].default_value = 1
    l.new(tc.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs[2], mp.inputs[0]); l.new(mp.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position = .46; r.color_ramp.elements[1].position = .56; r.color_ramp.elements[0].color = (*unten, 1); r.color_ramp.elements[1].color = (*oben, 1); l.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = st
def sonne(d, e, c, w): L = bpy.data.lights.new('s', 'SUN'); L.energy = e; L.color = c; L.angle = math.radians(w); o = link(bpy.data.objects.new('s', L)); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); return o
if G == 'tag': himmel((.50, .68, 1.0), (.60, .40, .34), .66); sonne((-.34, .52, -1.0), 4.1, (1, .93, .82), 1.2)
elif G == 'nacht': himmel((.05, .08, .17), (.20, .15, .14), .60); sonne((-.62, .50, -.95), 2.3, (.90, .95, 1), 2.2); sonne((.72, .42, -.95), 1.25, (.92, .96, 1), 2.2); sonne((.10, -.80, -.70), .85, (.95, .97, 1), 2.2)
if not M_:
    bo = box('boden', (-6, -6, -.02), (6, 6, 0), mat('b', (.7, .7, .68), .9)); bo.is_shadow_catcher = True
# ---- Kamera und Bild
C = bpy.data.cameras.new('C'); C.type = 'ORTHO'; co = link(bpy.data.objects.new('C', C)); sc.camera = co; W, H = round((X1-X0)*PX), round((Z1-Z0)*PX*1.0); bl = Vector((0, math.cos(NEIG), -math.sin(NEIG))); auf = Vector((0, math.sin(NEIG), math.cos(NEIG)))
co.matrix_world = Matrix(((1, 0, 0, 0), (0, auf[1], -bl[1], 0), (0, auf[2], -bl[2], 0), (0, 0, 0, 1))); mitte = Vector(((X0+X1)/2, 0, 0))+auf*((Z0+Z1)/2)*1.0-bl*8; co.location = mitte; C.ortho_scale = max(W, H)/PX; C.clip_end = 60
r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.film_transparent = True; r.use_persistent_data = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
r.threads_mode = 'FIXED' if 'thr' in A else 'AUTO'; r.threads = int(F('thr', 1)); cy = sc.cycles; cy.samples = 4 if M_ else SPP; cy.use_adaptive_sampling = False; cy.use_denoising = False; cy.max_bounces = 0 if M_ else 5; cy.sample_clamp_indirect = 4; r.filter_size = 1.2 if hasattr(r, 'filter_size') else 1
import time as _t; t0 = _t.time()
def bild(p, pf, xa=None, xb=None):
    haltung(p)
    if xa is not None: r.use_border = True; r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = xa/W, xb/W, 0, 1
    r.filepath = pf; bpy.ops.render.render(write_still=True)
if SL == 0: cy.use_denoising = not M_; bild(PH, f'{OUT}/{NAME}-{G}.exr')
else:
    B = int(F('b', 1)); os.makedirs(f'{OUT}/sp', exist_ok=True); L = []
    for x in range(0, W, B): X = X0+(x+B/2)/PX; f = f'{OUT}/sp/{NAME}-{G}-{x:04d}.exr'; xa = min(x, W-2) if B == 1 else x; bild(PH-SL*X/ZYK, f, xa, max(xa+2, min(W, x+B))); L.append(f)   # Cycles braucht mindestens 2 Spalten
    def lade(f): im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1].copy()
    q = [lade(f)[:, :1] if B == 1 else lade(f) for f in L]; np.save(f'{OUT}/{NAME}-{G}.npy', np.concatenate(q, 1))
print(f'== {NAME}-{G} {W}x{H} {_t.time()-t0:.1f}s')
