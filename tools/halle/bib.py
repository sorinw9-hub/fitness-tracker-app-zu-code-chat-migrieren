"""Startnummern an der Leine (letzte Einheiten, Seite Ausdauer).
./wr.sh bib.py teil=bib nr=1|2|3 g=tag|nacht w=… spp=… o=leine/bib     Papier mit Knicken und Sicherheitsnadeln, freigestellt
./wr.sh bib.py teil=seil g=tag|nacht                                    ein Schlag der Leine, waagrecht kachelbar
Maß: 1 mm = .01 Einheiten; Blatt 236 × 184 mm um (0,0), Leine in z=+116; Kamera blickt nach +y, parallel. Feld -132…132 × -104…128."""
import sys, os, time
from werk import *
import numpy as np, bmesh
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); A_ = lambda k, d: type(d)(arg.get(k, d)); G = arg.get('g', 'tag'); T = arg.get('teil', 'bib'); NR = A_('nr', 1); OUT = '/home/user/render/'+arg.get('o', 'leine/bib'); os.makedirs(OUT, exist_ok=True)
sc = reset(); V = Vector; r = sc.render; t0 = time.time(); E = .01; BW, BH, ZL, RO_ = 118., 92., 113., 2.76
LOCH = [(-103, 79), (103, 79), (-103, -79), (103, -79)]
def draht(P, q, m, kappe=True):
    cu = bpy.data.curves.new('k', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = q*E; cu.bevel_resolution = 7; sp = cu.splines.new('POLY'); sp.points.add(len(P)-1); cu.use_fill_caps = kappe
    for a, p in zip(sp.points, P): a.co = (p[0]*E, p[1]*E, p[2]*E, 1)
    o = link(bpy.data.objects.new('k', cu)); cu.materials.append(m); sp.use_smooth = True; return o
def glatt(P, ds=.3):
    P = np.array(P, float); o = []
    for i in range(len(P)-1):
        a, b, c, d = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
        for u in np.linspace(0, 1, 40, endpoint=False): o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    o.append(P[-1]); o = np.array(o); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]); t = np.arange(0, s[-1], ds); return np.stack([np.interp(t, s, o[:, k]) for k in range(3)], 1)
rng = np.random.default_rng(100+NR*7)
# ---------- Höhenfeld: zweimal gefaltet, dazu feine Knicke, sanfte Wölbung ----------
def hoehe(x, z):          # Auslenkung zur Kamera in mm
    h = 5.0*np.cos(x/BW*1.35)*(.55+.45*np.cos((z+20)/BH*1.2))-3.2                       # hängt an den oberen Ecken, Mitte wölbt sich vor
    h += 3.4*np.clip((-z-40)/52, 0, 1)**2*(.5+.5*np.cos(x/BW*3.0+NR))                    # unterer Rand rollt leicht vor
    falte = lambda d, a, w: a*np.exp(-np.abs(d)/w)
    vx, vz = rng.uniform(-3, 3), rng.uniform(-4, 4); wa = .8*np.sin(z/19+NR)+.5*np.sin(z/7.); wb = .7*np.sin(x/23+NR*2); h += falte(x-vx-wa*.4, 2.1, 9)-falte(x-vx-wa*.4, .5, 2.0); h -= falte(z-vz-wb*.4, 1.7, 10)*(.75+.25*np.sign(x-vx))
    for k in range(34):   # begrenzte Knicke in zufälliger Richtung
        a = rng.uniform(0, math.pi); cx, cz = rng.uniform(-BW, BW), rng.uniform(-BH, BH); u = (x-cx)*math.cos(a)+(z-cz)*math.sin(a); d = -(x-cx)*math.sin(a)+(z-cz)*math.cos(a); L = rng.uniform(14, 62); kr = rng.uniform(-.004, .004); d = d+kr*u*u
        h += rng.choice((-1, 1))*rng.uniform(.22, 1.05)*np.exp(-np.abs(d)/rng.uniform(2.2, 8.5))*np.clip(1-(np.abs(u)/L)**2.4, 0, 1)
    for k in range(5):    # zerknitterte Facetten: Betrag von Wellen, überlagert
        a = rng.uniform(0, math.pi); lam = rng.uniform(26, 60)/(1+k*.55); ph = rng.uniform(0, 9); u = x*math.cos(a)+z*math.sin(a)+4*np.sin((x*math.sin(a)-z*math.cos(a))/(lam*1.3)+ph); h += (.42/(1+k*.35))*np.abs(((u/lam+ph) % 2)-1)*(.6+.4*np.sin(x/61+z/47+ph))
    return h
def blatt():
    m = mat('papier', (.845, .835, .805), .62, spec=.28); eb(m, (ns(m, 340, 3, .6), .16, .0022)); n, l, b = nodes(m)
    tr = n.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (.80, .74, .62, 1); mi = n.new('ShaderNodeMixShader'); mi.inputs[0].default_value = .20; aus = [q for q in n if q.type == 'OUTPUT_MATERIAL'][0]; l.new(b.outputs[0], mi.inputs[1]); l.new(tr.outputs[0], mi.inputs[2]); l.new(mi.outputs[0], aus.inputs[0])
    NX, NZ = 590, 460; xs, zs = np.linspace(-BW, BW, NX), np.linspace(-BH, BH, NZ); X, Z = np.meshgrid(xs, zs, indexing='ij'); Y = -hoehe(X, Z)
    # an den Löchern liegt das Blatt an der Nadel
    for a, b_ in LOCH: q = np.exp(-((X-a)**2+(Z-b_)**2)/(2*13**2)); Y = Y*(1-q)
    keep = np.ones((NX-1, NZ-1), bool); cx, cz = (X[1:, 1:]+X[:-1, :-1])/2, (Z[1:, 1:]+Z[:-1, :-1])/2; R = 5.5; ex, ez = np.maximum(np.abs(cx)-(BW-R), 0), np.maximum(np.abs(cz)-(BH-R), 0); keep &= np.hypot(ex, ez) <= R
    for a, b_ in LOCH: keep &= np.hypot(cx-a, cz-b_) > 2.3
    i = np.arange(NX*NZ).reshape(NX, NZ); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1)[keep]
    me = bpy.data.meshes.new('blatt'); me.from_pydata((np.stack([X, Y, Z], -1)*E).reshape(-1, 3).tolist(), [], f.tolist()); me.update(); me.materials.append(m); me.shade_smooth(); return link(bpy.data.objects.new('blatt', me))
def nadel(o, dreh, m, L=33., W=7.2, kipp=0., tief=0.):
    """Sicherheitsnadel in der Ebene u (quer), v (längs); Wickel bei v=0, Kappe bei v=L. o = Ort des Wickels, dreh = (Drehung um z, Neigung in der Bildebene)"""
    q = .62; a, b = math.radians(dreh), math.radians(kipp)
    def welt(P):
        o_ = []
        for u, n_, v in P: x, y = u*math.cos(a)-n_*math.sin(a), u*math.sin(a)+n_*math.cos(a); o_.append((o[0]+x*math.cos(b)+v*math.sin(b), o[1]+y, o[2]-x*math.sin(b)+v*math.cos(b)))
        return o_
    # Rücken, Wickel (anderthalb Windungen), Nadelschenkel mit leichter Biegung
    w = [(0+2.15*math.cos(t), -.9+1.8*(t-math.pi)/(3*math.pi), -1.2+2.15*math.sin(t)) for t in np.linspace(math.pi, 4*math.pi, 60)]
    hint = [(-W*.42, -.9, L-2), (-W*.44, -.9, L*.62), (-W*.40, -.9, L*.30), (-2.6, -.9, 4.0), (-2.15, -.9, -1.0)]; vorn = [(2.15, .9, -1.0), (2.7, .9, 4.0), (W*.44, .5, L*.32), (W*.46, 0, L*.64), (W*.40, -.5, L-1.2)]
    draht(welt(glatt(hint).tolist()+w[1:-1]+glatt(vorn).tolist()), q, m)
    # Kappe: gewölbtes Blech über beiden Enden
    bm = bmesh.new(); N, K = 26, 12
    for k in range(K+1):
        t = k/K; v = L-5.2+7.6*t; br = (W*.5+.7)*(1 if t < .55 else math.sqrt(max(0, 1-((t-.55)/.45)**2))*.98+.02); di = 1.55*(1 if t < .6 else math.sqrt(max(0, 1-((t-.6)/.4)**2))*.94+.06)
        for j in range(N): w_ = math.tau*j/N; c, s = math.cos(w_), math.sin(w_); p = welt([(br*math.copysign(abs(c)**.72, c), -.35+di*math.copysign(abs(s)**.72, s), v)])[0]; bm.verts.new([e*E for e in p])
    bm.verts.ensure_lookup_table()
    for k in range(K):
        for j in range(N): bm.faces.new([bm.verts[k*N+j], bm.verts[k*N+(j+1) % N], bm.verts[(k+1)*N+(j+1) % N], bm.verts[(k+1)*N+j]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('kappe'); bm.to_mesh(me); bm.free(); me.materials.append(m); me.shade_smooth(); link(bpy.data.objects.new('kappe', me))
def umwelt(oben, unten, st):
    w = sc.world.node_tree; n, l = w.nodes, w.links; tc = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], se.inputs[0]); ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .40; ra.color_ramp.elements[1].position = .66; ra.color_ramp.elements[0].color = (*unten, 1); ra.color_ramp.elements[1].color = (*oben, 1)
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .5; mu.inputs[2].default_value = .5; l.new(se.outputs[2], mu.inputs[0]); l.new(mu.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = st
def licht():
    sc.render.film_transparent = True
    if G == 'tag': light('k', 'AREA', (-4.6, -2.4, 3.2), 860, (1, .965, .90), size=1.1, size_y=1.6, target=(0, 0, 0)); light('h', 'AREA', (1.5, 5.0, 2.6), 300, (.95, .97, 1), size=4, size_y=3, target=(0, 0, 0)); light('s', 'AREA', (4.4, -3.6, 1.0), 62, (.88, .94, 1), size=2.4, size_y=2.6, target=(0, 0, 0)); umwelt((.80, .90, 1), (.28, .27, .24), .44)
    else: light('k', 'AREA', (-3.8, -2.2, 4.4), 520, (1, .965, .90), size=.9, size_y=.7, target=(0, 0, 0)); light('h', 'AREA', (3.6, 4.0, 2.8), 260, (1, .80, .55), size=1.6, size_y=1.4, target=(0, 0, 0)); light('s', 'AREA', (4.0, -3.0, .4), 34, (1, .74, .46), size=2, size_y=2, target=(0, 0, 0)); umwelt((.10, .15, .30), (.045, .045, .05), .55)
def ortho(x0, x1, z0, z1, w):
    W, H = (x1-x0)*E, (z1-z0)*E; c = bpy.data.cameras.new('C'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); k = link(bpy.data.objects.new('C', c)); k.location = ((x0+x1)/2*E, -8, (z0+z1)/2*E); k.rotation_euler = (math.pi/2, 0, 0); c.clip_end = 60; sc.camera = k
    r.resolution_x = w; r.resolution_y = round(w*H/W); r.pixel_aspect_x = r.pixel_aspect_y = 1
if T == 'bib':
    nk = metall('nickel', (.80, .785, .75), .16); blatt()
    for i, (x, z) in enumerate(LOCH[:2]): nadel((x, -.2, z-1.0), (52, 128)[i] if NR != 2 else (60, 118)[i], nk, L=44., W=7.8, kipp=(3.5, -3.0)[i]*(1 if NR != 3 else -.6))
    for i, (x, z) in enumerate(LOCH[2:]): s = (-1, 1)[i]; nadel((x+s*4.5, -2.4, z-6.5), 0, nk, L=26., W=6.4, kipp=-s*(38+NR*4))
    # Leine nur als Aussparung: was dahinter liegt, wird durchsichtig
    h = bpy.data.materials.new('aus'); h.use_nodes = True; nt = h.node_tree; nt.nodes.clear(); a = nt.nodes.new('ShaderNodeHoldout'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs[0], o.inputs[0]); c = cyl('leine', (-1.4, 0, ZL*E), (1.4, 0, ZL*E), RO_*E, h, 24); c.visible_shadow = c.visible_diffuse = c.visible_glossy = False
    licht(); ortho(-132, 132, -104, 128, A_('w', 660)); name = f'bib{NR}-{G}'
else:
    c1, c2 = mat('garn', (.80, .75, .64), .82), mat('garnR', (.50, .014, .014), .82); P = 12.
    for m in (c1, c2): eb(m, (ns(m, 700, 3, .6, (.3, 1, 1)), .5, .0016))
    x = np.arange(-60, 60, .3)
    for k, m in enumerate((c1, c1, c2)): a = math.tau*(x/P+k/3); draht(np.stack([x, 1.30*np.cos(a), 1.30*np.sin(a)], 1).tolist(), 1.46, m)
    licht(); ortho(-P/2, P/2, -4, 4, A_('w', 96)); name = f'seil-{G}'
if G == 'maske':     # nur die Nadeln weiß: trennt beim Packen Nadel und Papier
    for w_ in list(bpy.data.lights): w_.energy = 0
    wei, sw = emit('weiss', (1, 1, 1), 1), emit('schwarz', (0, 0, 0), 0)
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE') and o.name.split('.')[0] != 'leine': o.data.materials[0] = sw if o.name.startswith('blatt') else wei
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
print('gebaut', round(time.time()-t0, 1), flush=True)
c = sc.cycles; c.samples = A_('spp', 32); c.use_adaptive_sampling = True; c.adaptive_threshold = A_('th', .02); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8
s = r.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; r.filepath = f'{OUT}/{name}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {name} {time.time()-t:.1f}s', flush=True)
