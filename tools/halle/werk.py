"""Kleine Werkstoff-Helfer (gemeinsam für neue Szenen)"""
from lib import *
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
def metall(name, c, ro, bst=(1, 1, 1), an=0):
    m = mat(name, c, ro, metal=1, **({'aniso': an} if an else {})); eb(m, (ns(m, 900, 2, .5, bst), .10, .0001)); return m
def netz_(name, v, f, m, glatt=True, ecke=40):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.update(); me.materials.append(m)
    if glatt: me.shade_smooth()
    o = link(bpy.data.objects.new(name, me))
    if glatt and ecke: e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(ecke)
    return o
def drehx(name, P_, m, n=160, ecke=40, c=(0, 0, 0)):   # Drehkörper um x: P_ = [(x, r)]
    v, f = [], []
    for x, r in P_: v += [(c[0]+x, c[1]+r*math.cos(math.tau*k/n), c[2]+r*math.sin(math.tau*k/n)) for k in range(n)]
    for k in range(len(P_)-1): f += [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for j in range(n)]
    return netz_(name, v, f, m, True, ecke)
def rohr_loecher(name, x0, x1, z0, z1, loch, r, m, tief=.012, fase=.0012, rund=.0045):
    """Vorderseite eines Vierkantrohrs (y=0, sichtbar nach -y) mit runden Löchern an den Höhen `loch`, seitlich gerundete Kanten"""
    import bmesh
    cx = (x0+x1)/2; v, f = [], []; n = 48
    def add(p): v.append(p); return len(v)-1
    # Seiten und Rundungen als Profil über die ganze Höhe
    pr = [(x0, .070), (x0, rund)]+[(x0+rund-rund*math.cos(a), rund-rund*math.sin(a)) for a in [math.pi/2*k/8 for k in range(1, 9)]]
    pr2 = [(x0+x1-a, b) for a, b in reversed(pr)]
    for P_ in (pr, pr2):
        a = [add((x, y, z0)) for x, y in P_]; b = [add((x, y, z1)) for x, y in P_]
        for i in range(len(P_)-1): f.append((a[i], a[i+1], b[i+1], b[i]))
    # Vorderseite: Feld je Loch, dazwischen glatte Stücke
    xa, xb = x0+rund, x1-rund; h = min(.022, (xb-xa)/2-.0005); zs = z0
    def flach(a, b):
        if b-a > 1e-6: q = [add((xa, 0, a)), add((xb, 0, a)), add((xb, 0, b)), add((xa, 0, b))]; f.append(tuple(q))
    for zc in loch:
        flach(zs, zc-h); zs = zc+h
        ring = []
        for k in range(n):
            a = math.tau*k/n; c, s = math.cos(a), math.sin(a); t = min((xb-xa)/2/max(abs(c), 1e-9), h/max(abs(s), 1e-9)); ring.append((cx+c*t, zc+s*t, c, s))
        R0 = [add((p[0], 0, p[1])) for p in ring]; R1 = [add((cx+p[2]*(r+fase), 0, zc+p[3]*(r+fase))) for p in ring]; R2 = [add((cx+p[2]*r, fase, zc+p[3]*r)) for p in ring]; R3 = [add((cx+p[2]*r, tief, zc+p[3]*r)) for p in ring]
        for A, B in ((R0, R1), (R1, R2), (R2, R3)):
            for k in range(n): f.append((A[k], A[(k+1) % n], B[(k+1) % n], B[k]))
        # Ecken des Feldes schließen
        for ex, ez in ((xa, zc-h), (xb, zc-h), (xb, zc+h), (xa, zc+h)):
            d = [(math.hypot(p[0]-ex, p[1]-ez), i) for i, p in enumerate(ring)]; i = min(d)[1]
            if d[i][0] > 1e-6:
                e = add((ex, 0, ez)); g = sorted(d)[:2]; f.append((e, R0[g[0][1]], R0[g[1][1]]))
    flach(zs, z1); o = netz_(name, v, f, m, True, 30)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
