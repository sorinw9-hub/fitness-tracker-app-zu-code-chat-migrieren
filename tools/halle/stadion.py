"""Das Stadion neben der Halle. 1 Einheit = Bahneinheit der App (Bahn 2.05 breit). x = Gerade, y = Tiefe (hinten +), z = oben.
   stadion.py t=night|day g=sky,flutA,... w=.. spp=.. o=ordner [geo=1] [E=az,D,h] [box=x0,x1,y0,y1]"""
import sys, math, random
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from halle import *
import halle as H, numpy as np
from mathutils import noise, Euler
arg = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
A, R0, LW, NL = 36.0, 25.0, 2.05, 6; RO = R0+NL*LW; RM = 26.025
AZ, DD, HH = [float(v) for v in arg.get('E', '42,108,31').split(',')]
EYE = (DD*math.sin(math.radians(AZ)), -DD*math.cos(math.radians(AZ)), HH)

def sicht(x, y, z=0):
    """Bild in tan-Einheiten: rechts, oben, Tiefe"""
    f = (math.cos(GIER), math.sin(GIER)); dx, dy = x-EYE[0], y-EYE[1]; w = dx*f[0]+dy*f[1]; return ((dx*f[1]-dy*f[0])/w, (z-EYE[2])/w, w) if w > 1 else (9, 9, w)

def rim(r, n=96):
    """geschlossene Linie im Abstand r vom Kurvenmittelpunkt, Start am Ziel (A,-r), gegen den Uhrzeigersinn"""
    p = [(A+r*math.sin(t), -r*math.cos(t)) for t in [math.pi*k/n for k in range(n+1)]]
    return p + [(-x, -y) for x, y in p]

def ringm(name, r0, r1, z, m, n=96):
    a, b = rim(r0, n), rim(r1, n); N = len(a); V = [(x, y, z) for x, y in a]+[(x, y, z) for x, y in b]
    F = [(i, N+i, N+(i+1) % N, (i+1) % N) for i in range(N)]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))

def disc(name, r, z, m, n=96):
    a = rim(r, n); me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in a], [], [tuple(range(len(a)))]); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))

def quad(name, pts, z, m):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in pts], [], [tuple(range(len(pts)))]); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))

def bar(x0, y0, x1, y1, w, z, m):
    """Strich auf dem Boden"""
    d = Vector((x1-x0, y1-y0)); n = Vector((-d.y, d.x)).normalized()*w/2
    return quad('ln', [(x0+n.x, y0+n.y), (x0-n.x, y0-n.y), (x1-n.x, y1-n.y), (x1+n.x, y1+n.y)], z, m)

def track(s, r):
    """Bahnpunkt: s ab Ziel, r Abstand von der Innenkante"""
    CU = math.pi*RM; T = 2*CU+4*A; s %= T; q = R0+r
    if s < CU: p = s/RM; return A+math.sin(p)*q, -math.cos(p)*q
    s -= CU
    if s < 2*A: return A-s, q
    s -= 2*A
    if s < CU: p = s/RM; return -A-math.sin(p)*q, math.cos(p)*q
    return -A+s-CU, -q

class Mt:
    """kleiner Baukasten für Knoten"""
    def __init__(s, m): s.m = m; s.n, s.l, s.b = nodes(m); s.tc = s.n.new('ShaderNodeTexCoord')
    def val(s, v, node, i):
        if v is None: return
        if isinstance(v, (int, float)): node.inputs[i].default_value = v
        elif isinstance(v, tuple): node.inputs[i].default_value = v if len(v) == len(node.inputs[i].default_value) else (*v, 1)
        else: s.l.new(v, node.inputs[i])
    def op(s, o, a, b=None, c=None, clamp=False):
        k = s.n.new('ShaderNodeMath'); k.operation = o; k.use_clamp = clamp
        for i, q in enumerate((a, b, c)): s.val(q, k, i)
        return k.outputs[0]
    def noise(s, scale, detail=5, rough=.55, vec=None, dist=0):
        k = s.n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = scale; k.inputs['Detail'].default_value = detail; k.inputs['Roughness'].default_value = rough; k.inputs['Distortion'].default_value = dist
        s.l.new(vec or s.tc.outputs['Object'], k.inputs['Vector']); return k.outputs[0]
    def rng(s, v, a, b, c=0., d=1., smooth=True):
        k = s.n.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP' if smooth else 'LINEAR'; s.l.new(v, k.inputs[0])
        for i, q in enumerate((a, b, c, d)): k.inputs[i+1].default_value = q
        return k.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        k = s.n.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = mode; s.val(f, k, 0); s.val(a, k, 6); s.val(b, k, 7); return k.outputs[2]
    def bump(s, h, st, dist, sock='Normal'):
        k = s.n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = st; k.inputs['Distance'].default_value = dist; s.l.new(h, k.inputs['Height']); s.l.new(k.outputs[0], s.b.inputs[sock]); return k
    def xyz(s, sock='Object'):
        k = s.n.new('ShaderNodeSeparateXYZ'); s.l.new(s.tc.outputs[sock], k.inputs[0]); return k.outputs
    def set(s, sock, v): s.l.new(v, s.b.inputs[sock])

def materials(M, wet):
    # Tartan: Granulat, Abnutzung auf den Innenbahnen, nachts regennass mit Lachen
    m = mat('tartan', (.2, .04, .03), .8); q = Mt(m)
    big, mid, fine = q.noise(.10, 6, .6), q.noise(.9, 6, .6), q.noise(9, 4, .7)
    T1, T2, T3, T4 = ((.400, .052, .030), (.480, .078, .044), (.27, .040, .026), (.17, .026, .018)) if wet else ((.400, .100, .058), (.500, .150, .088), (.300, .078, .050), (.200, .050, .034))
    c = q.mix(q.rng(big, .32, .70), T1, T2); c = q.mix(q.op('MULTIPLY', q.rng(mid, .35, .75), .34), c, T3); c = q.mix(q.rng(fine, .30, .72, .0, .38), c, T4)
    if wet:
        film = q.noise(.30, 8, .66, dist=.35); pf = q.rng(film, .535, .60); ho = q.rng(q.noise(1.3, 5, .6), .35, .7)  # 1 = Lache
        c = q.mix(q.op('ADD', q.op('MULTIPLY', pf, .22), .46), c, (.050, .0075, .0065)); q.set('Base Color', c); q.b.inputs['Roughness'].default_value = .65
        q.b.inputs['Coat Weight'].default_value = 1; q.b.inputs['Coat IOR'].default_value = 1.36
        q.set('Coat Roughness', q.op('ADD', q.op('MULTIPLY', q.op('SUBTRACT', 1., pf), q.op('ADD', q.op('MULTIPLY', ho, .12), .09)), .02))
        h = q.op('MULTIPLY', fine, q.op('SUBTRACT', 1., q.op('MULTIPLY', pf, .97))); q.bump(h, .22, .05, 'Coat Normal'); q.bump(fine, .5, .06)
    else:
        q.set('Base Color', c); q.b.inputs['Roughness'].default_value = .82; q.b.inputs['Specular IOR Level'].default_value = .25; q.bump(fine, .5, .06)
    M['tartan'] = m
    m = mat('line', (.74, .73, .70), .6); q = Mt(m); q.set('Base Color', q.mix(q.rng(q.noise(1.6, 7, .7), .36, .70), (.80, .79, .76), (.50, .46, .43)))
    if wet: q.b.inputs['Coat Weight'].default_value = 1; q.b.inputs['Coat Roughness'].default_value = .16
    M['line'] = m
    # Rasen: gemähte Streifen, Halme als Rauschen, nachts feucht
    m = mat('gras', (.06, .12, .03), .62); q = Mt(m); X = q.xyz()
    st = q.op('SINE', q.op('MULTIPLY', X[0], math.pi/6.0)); st = q.rng(st, -.16, .16)
    st2 = q.op('SINE', q.op('MULTIPLY', q.op('ADD', X[1], 3.0), math.pi/6.0)); st2 = q.rng(st2, -.16, .16)
    f, g2, g3 = q.noise(7, 5, .75), q.noise(.35, 6, .6), q.noise(.05, 4, .5)
    c = q.mix(q.op('ADD', q.op('MULTIPLY', st, .72), q.op('MULTIPLY', st2, .28)), (.052, .118, .022), (.128, .220, .050)); c = q.mix(q.rng(f, .30, .74, 0, .45), c, (.034, .076, .014)); c = q.mix(q.rng(g2, .40, .78, 0, .40), c, (.115, .150, .045)); c = q.mix(q.rng(g3, .35, .7, 0, .30), c, (.030, .070, .016))
    q.set('Base Color', c); q.b.inputs['Specular IOR Level'].default_value = .35 if wet else .25; q.b.inputs['Sheen Weight'].default_value = .25; q.b.inputs['Sheen Roughness'].default_value = .4; q.bump(f, .9, .16); M['gras'] = m
    m = mat('wiese', (.06, .1, .03), .8); q = Mt(m); f, g2, g3 = q.noise(5, 6, .78), q.noise(.11, 7, .62), q.noise(.018, 5, .55)
    c = q.mix(q.rng(g2, .34, .68), (.066, .118, .028), (.150, .180, .055)); c = q.mix(q.rng(f, .32, .75, 0, .5), c, (.034, .066, .016)); c = q.mix(q.rng(g3, .40, .66, 0, .55), c, (.130, .125, .048)); q.set('Base Color', c); q.b.inputs['Specular IOR Level'].default_value = .2; q.bump(f, 1, .3); M['wiese'] = m
    # Asphalt und Kies
    m = mat('asphalt', (.06, .06, .062), .8); q = Mt(m); f, g2 = q.noise(11, 5, .75), q.noise(.25, 7, .6); c = q.mix(q.rng(g2, .34, .68), (.050, .050, .053), (.105, .103, .100)); c = q.mix(q.rng(f, .3, .75, 0, .5), c, (.028, .028, .030)); q.set('Base Color', c)
    if wet: q.b.inputs['Coat Weight'].default_value = 1; q.set('Coat Roughness', q.rng(g2, .46, .60, .26, .03)); q.bump(f, .10, .03, 'Coat Normal')
    q.bump(f, .5, .05); M['asphalt'] = m
    m = mat('sand', (.52, .42, .28), .9); q = Mt(m); q.set('Base Color', q.mix(q.rng(q.noise(2.2, 7, .7), .3, .7), (.40, .31, .20), (.62, .51, .35))); M['sand'] = m
    # Klinker der Halle außen
    m = mat('klinker', (.3, .12, .08), .8); q = Mt(m); mp = q.n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi/2, 0, 0); q.l.new(q.tc.outputs['Object'], mp.inputs[0])
    br = q.n.new('ShaderNodeTexBrick'); q.l.new(mp.outputs[0], br.inputs['Vector']); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .5; br.inputs['Row Height'].default_value = .16; br.inputs['Mortar Size'].default_value = .012
    br.inputs['Color1'].default_value = (.225, .080, .050, 1); br.inputs['Color2'].default_value = (.330, .128, .078, 1); br.inputs['Mortar'].default_value = (.30, .27, .24, 1); q.set('Base Color', q.mix(q.rng(q.noise(.7, 8, .65), .3, .75, 0, .55), br.outputs['Color'], (.120, .048, .034))); M['klinker'] = m
    m = mat('zink', (.20, .22, .235), .38, .55); q = Mt(m); q.set('Base Color', q.mix(q.rng(q.noise(.5, 7, .6), .3, .7), (.115, .128, .140), (.255, .275, .290))); M['zink'] = m
    M['mast'] = mat('mast', (.34, .36, .37), .42, .75); M['stein'] = mat('stein', (.50, .47, .42), .8); M['tafel'] = mat('tafel', (.010, .011, .012), .32, coat=.5, coat_rough=.10); M['holz'] = mat('holz', (.30, .185, .095), .6); M['blau'] = mat('blau', (.020, .075, .30), .55); M['zaun'] = mat('zaun', (.58, .59, .58), .45, .3); M['rot'] = mat('rot', (.50, .030, .022), .5); M['dunkel'] = mat('dunkel', (.025, .027, .030), .5)
    # Laub: matt und durchscheinend, damit Gegenlicht leuchtet
    for k, (a, b) in enumerate((((.062, .118, .028), (.190, .270, .070)), ((.046, .092, .032), (.140, .205, .064)), ((.110, .140, .030), (.300, .300, .080)))):
        m = bpy.data.materials.new(f'laub{k}'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
        oi = N.new('ShaderNodeObjectInfo'); ge = N.new('ShaderNodeNewGeometry'); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*a, 1); mx.inputs[7].default_value = (*b, 1); L.new(ge.outputs['Random Per Island'], mx.inputs[0])
        hs = N.new('ShaderNodeHueSaturation'); L.new(mx.outputs[2], hs.inputs['Color']); r = N.new('ShaderNodeMapRange'); r.inputs[3].default_value = .62; r.inputs[4].default_value = 1.28; L.new(oi.outputs['Random'], r.inputs[0]); L.new(r.outputs[0], hs.inputs['Value'])
        d = N.new('ShaderNodeBsdfDiffuse'); t = N.new('ShaderNodeBsdfTranslucent'); s = N.new('ShaderNodeMixShader'); s.inputs[0].default_value = .42; o = N.new('ShaderNodeOutputMaterial'); L.new(hs.outputs[0], d.inputs[0]); L.new(hs.outputs[0], t.inputs[0]); L.new(d.outputs[0], s.inputs[1]); L.new(t.outputs[0], s.inputs[2]); L.new(s.outputs[0], o.inputs[0]); m['laub'] = 1; M[f'laub{k}'] = m
    return M

def ground(M):
    # Wiese mit sanften Hügeln im Hintergrund
    N = 150; S = 900.0; V = []; F = []
    def hgt(x, y):
        d = max(0, math.hypot(x*.62, y)-95); f = min(1, d/150)**2; n = noise.noise(Vector((x*.0062+3, y*.0062, 1)))*22+noise.noise(Vector((x*.017, y*.017, 5)))*7; u = noise.noise(Vector((x*.05, y*.05, 9)))*.30*min(1, max(0, (math.hypot(x*.62, y)-52)/30))
        return -.10+f*(n+7+min(26, d*.055))+u-.0
    for j in range(N+1):
        for i in range(N+1):
            a, b = i/N*2-1, j/N*2-1; x = math.copysign(abs(a)**1.9, a)*S; y = math.copysign(abs(b)**1.9, b)*S; V.append((x, y, hgt(x, y)))
    for j in range(N):
        for i in range(N): k = j*(N+1)+i; F.append((k, k+1, k+N+2, k+N+1))
    me = bpy.data.meshes.new('wiese'); me.from_pydata(V, [], F); me.update(); me.materials.append(M['wiese'])
    for p in me.polygons: p.use_smooth = True
    link(bpy.data.objects.new('wiese', me)); H.hgt = hgt
    ringm('apron', RO-.05, RO+4.6, -.03, M['asphalt']); ringm('bord', RO+4.55, RO+4.85, .06, M['stein'])
    ringm('bahn', R0, RO, 0, M['tartan']); disc('feld', R0-.25, .015, M['gras']); ringm('innen', R0-.6, R0, -.01, M['asphalt'])
    ln = M['line']
    for k in range(NL+1): r = R0+k*LW; ringm('l', r-(.0 if k == 0 else .055), r+(.11 if k == 0 else .0 if k == NL else .055)+(.09 if k == NL else 0), .012, ln, 128)
    # Innenkante: niedriges Rohr
    p = rim(R0-.10, 72)
    for a, b in zip(p, p[1:]+p[:1]): cyl('kante', (*a, .11), (*b, .11), .055, M['zaun'], 6)
    # Kurvensegmente innen: Tartan für Hochsprung und Speer
    pts = [(A+.6+(R0-1.1)*math.sin(t)*.976, -(R0-1.1)*math.cos(t)) for t in [math.pi*k/48 for k in range(49)]]; quad('seg', pts, .024, M['tartan']); q = pts+[pts[0]]
    for a, b in zip(q, q[1:]): bar(*a, *b, .12, .030, ln)
    for cr in (9.0, 15.0):  # Anlauffächer
        q = [(46.5-cr*math.cos(t), -.7+cr*math.sin(t)) for t in [-1.25+2.5*k/40 for k in range(41)]]
        for a, b in zip(q, q[1:]):
            if min(a[0], b[0]) > A+.8: bar(*a, *b, .09, .031, ln)
    for d, h in ((53.2, .75),): p = [(d+h*2.1*math.cos(math.tau*k/28), 12.6+h*2.1*math.sin(math.tau*k/28)) for k in range(28)]; quad('kugel', p, .026, M['stein'])
    # Ziel, Starts, Wechselmarken, Bahnnummern
    bar(A, -R0, A, -RO, .26, .020, ln)
    for k in range(6): bar(A-1.2-.8*k, -R0, A-1.2-.8*k, -RO, .035, .018, ln) if k in (0,) else None
    U = (2*math.pi*RM+4*A)/400
    for d, w in ((100, .13), (200, .13), (300, .13)):
        for k in range(NL):
            a = track(d*U, k*LW+.05); b = track(d*U, (k+1)*LW-.05); bar(*a, *b, w, .020, ln)
    for k in range(NL):  # gestaffelte Starts der 400 m
        st = 2*math.pi*(k*LW)*RM/RM*.995; a = track(st*RM/(R0+k*LW+.3), k*LW+.05); b = track(st*RM/(R0+k*LW+.3), (k+1)*LW-.05)
        if k: bar(*a, *b, .13, .021, ln)
    for d in (80, 120, 180, 220, 280, 320):
        for k in range(NL):
            x, y = track(d*U, (k+.5)*LW); x2, y2 = track(d*U+.9, (k+.5)*LW); t = Vector((x2-x, y2-y)).normalized(); n = Vector((-t.y, t.x)); quad('dr', [(x+t.x*.55, y+t.y*.55), (x+n.x*.38, y+n.y*.38), (x-n.x*.38, y-n.y*.38)], .019, M['blau'] if d % 200 == 80 or d % 200 == 120 else M['sand'])
    for k in range(NL):
        c = bpy.data.curves.new('nr', 'FONT'); c.body = str(k+1); c.size = 2.35; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = link(bpy.data.objects.new('nr', c)); c.materials.append(ln); o.location = (A-3.0, -(R0+(k+.5)*LW), .020); o.rotation_euler = (0, 0, math.pi/2); o.scale = (.80, 1.25, 1)
    # Spielfeld
    fx, fy = 33.5, 20.5; w = .17; z = .026
    for a in ((-fx, -fy, fx, -fy), (-fx, fy, fx, fy), (-fx, -fy, -fx, fy), (fx, -fy, fx, fy), (0, -fy, 0, fy)): bar(*a, w, z, ln)
    for s in (1, -1):
        for d, h in ((10.6, 12.2), (3.6, 5.6)): bar(s*fx, -h, s*(fx-d), -h, w, z, ln); bar(s*fx, h, s*(fx-d), h, w, z, ln); bar(s*(fx-d), -h, s*(fx-d), h, w, z, ln)
        pts = [(s*(fx-7.2-5.4*math.cos(t)), 5.4*math.sin(t)) for t in [(-.92+1.84*k/20) for k in range(21)]]
        for a, b in zip(pts, pts[1:]):
            if abs(a[0]) < fx-10.6: bar(*a, *b, w, z, ln)
    pts = [(5.9*math.cos(k/64*math.tau), 5.9*math.sin(k/64*math.tau)) for k in range(65)]
    for a, b in zip(pts, pts[1:]): bar(*a, *b, w, z, ln)

def group(fn, loc, rot=0, scale=1):
    """alles, was fn erzeugt, an einen Leerpunkt hängen"""
    old = set(bpy.data.objects); fn(); new = [o for o in bpy.data.objects if o not in old]
    e = link(bpy.data.objects.new('grp', None))
    for o in new: o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, rot); e.scale = (scale,)*3; bpy.context.view_layer.update(); return e

MAST = [(-17, 60), (42, 58), (-70, -52), (100, -44)]     # hinten links, hinten rechts, vorn links, vorn rechts
HM = 45.0
def masts(M, night):
    for i, (x, y) in enumerate(MAST):
        g = ('flutA', 'flutB', 'flutC', 'flutC')[i]; a = math.atan2(-y*.55-0, -x*.55)
        t = Vector((x*.12, y*.05, 0)); d = (t-Vector((x, y, HM))); yaw = math.atan2(d.y, d.x)
        cyl('sockel', (x, y, -.2), (x, y, .7), .95, M['stein'], 24); cyl('rohr', (x, y, .6), (x, y, HM-1.2), .46, M['mast'], 20, r2=.24)
        for k in range(1, 5): z = k*HM/5; cyl('ring', (x, y, z-.12), (x, y, z+.12), .46-.22*z/HM+.08, M['mast'], 20)
        def kopf():
            W_, H_ = 5.4, 3.5
            for z in (-H_/2, 0, H_/2): cyl('q', (0, -W_/2-.2, z), (0, W_/2+.2, z), .075, M['mast'], 8)
            for yy in (-W_/2, 0, W_/2): cyl('s', (0, yy, -H_/2-.2), (0, yy, H_/2+.2), .075, M['mast'], 8)
            box('steg', (-.9, -W_/2-.3, -H_/2-.45), (.35, W_/2+.3, -H_/2-.32), M['mast'])
            for yy in (-W_/2-.25, 0, W_/2+.25): cyl('gel', (-.85, yy, -H_/2-.4), (-.85, yy, -H_/2+.75), .03, M['mast'], 6)
            cyl('gel', (-.85, -W_/2-.25, -H_/2+.7), (-.85, W_/2+.25, -H_/2+.7), .03, M['mast'], 6)
            for r in range(3):
                for c in range(4):
                    y0, z0 = -W_/2+.67+c*1.35, -H_/2+.12+r*1.52; dn = -.60-.05*r; dv = Vector((math.cos(dn), 0, math.sin(dn))); p = Vector((.25, y0, z0+.2))
                    cyl('gh', p-dv*.55, p+dv*.12, .26, M['dunkel'], 20, r2=.56); cyl('gl', p+dv*.121, p+dv*.14, .52, emit(f'fl{i}{r}{c}', (1, .95, .86), 60 if night else 0, g) if night else M['zink'], 20)
        e = group(kopf, (x, y, HM), yaw); 
        for o in bpy.data.objects:
            if o.parent == e and o.name.startswith(('gl', 'gh')): o.visible_shadow = False
        if night:
            f = d.normalized(); p0 = Vector((x, y, HM))+f*1.2
            aim = {0: ((-24, 8), (12, -14)), 1: ((26, 6), (-10, -16)), 2: ((-34, -12), (2, -30)), 3: ((42, -14), (8, -32))}[i]
            for j, (ax, ay) in enumerate(aim): light(f'fl{i}{j}', 'SPOT', p0, 52000 if i < 2 else 20000, (1, .945, .85), g, target=(ax, ay, 0), spot=1.32, blend=1.0, soft=1.3)

WXH = [-9, -5.4, -1.8, 1.8, 5.4, 9]
def halle_aussen(M, night):
    k = 'klinker'; L, T, HE, RI = 12.6, 17.5, 7.2, 10.4
    def bau():
        old = (H.HX0, H.HX1, H.HZ, H.ZF); H.HX0, H.HX1, H.HZ, H.ZF = -L+.3, L-.3, HE-.6, -.3
        M2 = dict(M, wall=M[k], frame=M['dunkel'], white=M['stein']); arch_wall(M2, .5, 0, WXH, 1); H.HX0, H.HX1, H.HZ, H.ZF = old
        r = WW/2
        for xc in WXH:  # Bögen aus Läufern, Sohlbänke
            for q in range(17):
                a = math.pi*(q+.5)/17; o = box('bg', (-.10, -.075, 0), (.10, .02, .40), M['stein'] if q == 8 else M['rotk']); o.location = (xc-(r+.03)*math.cos(a), 0, SPR+(r+.03)*math.sin(a)); o.rotation_euler = (0, a-math.pi/2, 0)
            box('sb', (xc-r-.18, -.16, SILL-.17), (xc+r+.18, .02, SILL), M['stein'], .02)
        for xp in [-L-.0]+[(WXH[i]+WXH[i+1])/2 for i in range(5)]+[L]: box('li', (xp-.34, -.20, -.3), (xp+.34, .02, HE-.35), M[k], .02); box('lk', (xp-.42, -.27, HE-.40), (xp+.42, .02, HE-.22), M['stein'], .02)
        box('so', (-L-.05, -.13, -.3), (L+.05, .02, .75), M['stein'], .02); box('gs', (-L-.35, -.42, HE-.22), (L+.35, .05, HE), M['stein'], .03)
        # Giebel rechts und links
        for s in (1, -1):
            x0, x1 = (L-.5, L) if s > 0 else (-L, -L+.5); V = [(x, *p) for x in (x0, x1) for p in ((0, -.3), (T, -.3), (T, HE), (T/2, HE+RI-HE+.0), (0, HE))]
            me = bpy.data.meshes.new('gi'); me.from_pydata(V, [], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9), (0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9, 8), (4, 0, 5, 9)]); me.update(); me.materials.append(M['klinkx']); link(bpy.data.objects.new('gi', me))
        x = L+.02; box('gso', (L-.1, -.13, -.3), (L+.13, T+.13, .75), M['stein'], .02)
        for y in (0, T/3, 2*T/3, T): box('gli', (L-.02, y-.34, -.3), (L+.20, y+.34, HE-.2), M['klinkx'], .02)
        cy = T/2  # Portal mit Bogen und Rundfenster
        def bogen(cx_, w, z0, zs, m, dx, name):
            p = [(cx_-w, z0), (cx_+w, z0), (cx_+w, zs)]+[(cx_+w*math.cos(a), zs+w*math.sin(a)) for a in [math.pi*q/24 for q in range(1, 24)]]+[(cx_-w, zs)]
            me = bpy.data.meshes.new(name); me.from_pydata([(L+dx, y, z) for y, z in p], [], [tuple(range(len(p)))]); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
        glow = M['glut']; bogen(cy, 2.05, 0, 3.3, M['stein'], .04, 'po'); bogen(cy, 1.75, 0, 3.3, glow, .06, 'pg')
        for yy in (cy-1.75, cy-.875, cy, cy+.875, cy+1.75): cyl('ps', (L+.09, yy, 0), (L+.09, yy, 3.3+math.sqrt(max(0, 1.75**2-(yy-cy)**2))), .05, M['dunkel'], 8)
        for z in (.02, 1.1, 2.2, 3.3): cyl('pq', (L+.09, cy-1.75, z), (L+.09, cy+1.75, z), .045, M['dunkel'], 8)
        for yy in (T/6, 5*T/6): bogen(yy, 1.12, 1.9, 4.3, M['stein'], .04, 'sf'); bogen(yy, .95, 2.05, 4.3, glow, .06, 'sg'); cyl('ss', (L+.09, yy, 2.05), (L+.09, yy, 5.25), .045, M['dunkel'], 8); [cyl('ss', (L+.09, yy-.95, z), (L+.09, yy+.95, z), .04, M['dunkel'], 8) for z in (2.8, 3.55, 4.3)]
        for rr, mm, dx in ((.92, M['stein'], .04), (.74, glow, .06)):
            p = [(cy+rr*math.cos(a), 7.7+rr*math.sin(a)) for a in [math.tau*q/36 for q in range(36)]]; me = bpy.data.meshes.new('of'); me.from_pydata([(L+dx, y, z) for y, z in p], [], [tuple(range(36))]); me.update(); me.materials.append(mm); link(bpy.data.objects.new('of', me))
        cyl('ok', (L+.09, cy-.74, 7.7), (L+.09, cy+.74, 7.7), .04, M['dunkel'], 8); cyl('ok', (L+.09, cy, 6.96), (L+.09, cy, 8.44), .04, M['dunkel'], 8)
        # Dach mit Stehfalzen, Oberlicht im First, Rinne
        sl = math.hypot(T/2+.6, RI-HE+.0)
        for s in (0, 1):
            ya, yb = (-.6, T/2) if s == 0 else (T+.6, T/2); za = HE+.02-.6*(RI-HE)/(T/2); zb = RI+.10
            V = [(-L-.55, ya, za), (L+.55, ya, za), (L+.55, yb, zb), (-L-.55, yb, zb)]; V += [(x, y, z+.16) for x, y, z in V]; me = bpy.data.meshes.new('da'); me.from_pydata(V, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); me.update(); me.materials.append(M['zink']); link(bpy.data.objects.new('da', me))
            for q in range(43): xx = -L-.5+q*(2*L+1.0)/42; cyl('fz', (xx, ya, za+.19), (xx, yb, zb+.19), .035, M['zink'], 4)
        cyl('ri', (-L-.6, -.68, HE-.18), (L+.6, -.68, HE-.18), .10, M['zink'], 10)
        lx = L*.74; w = 1.25; z0 = RI-.28; z1 = RI+1.05
        V = [(-lx, T/2-w, z0), (lx, T/2-w, z0), (lx, T/2, z1), (-lx, T/2, z1), (lx, T/2+w, z0), (-lx, T/2+w, z0)]; me = bpy.data.meshes.new('ol'); me.from_pydata(V, [], [(0, 1, 2, 3), (4, 5, 3, 2), (1, 4, 2), (5, 0, 3)]); me.update(); me.materials.append(M['glutd']); link(bpy.data.objects.new('ol', me))
        for q in range(25): xx = -lx+q*2*lx/24; cyl('os', (xx, T/2-w-.02, z0+.03), (xx, T/2, z1+.04), .035, M['dunkel'], 5); cyl('os', (xx, T/2+w+.02, z0+.03), (xx, T/2, z1+.04), .035, M['dunkel'], 5)
        cyl('of', (-lx-.05, T/2, z1+.05), (lx+.05, T/2, z1+.05), .07, M['dunkel'], 6)
        # Schornstein
        cx, cyy = -L+2.3, T+1.8; cyl('sc', (cx, cyy, 0), (cx, cyy, 21), 1.15, M['klinkx'], 28, r2=.78); cyl('sr', (cx, cyy, 19.6), (cx, cyy, 20.1), .98, M['stein'], 28); cyl('sr', (cx, cyy, 21), (cx, cyy, 21.35), .92, M['stein'], 28)
        # Licht hinter den Scheiben: Raum mit hellen Lampen oben
        me = bpy.data.meshes.new('raum'); me.from_pydata([(-L+.6, 2.6, .3), (L-.6, 2.6, .3), (L-.6, 2.6, HE-.5), (-L+.6, 2.6, HE-.5)], [], [(0, 1, 2, 3)]); me.update(); me.materials.append(M['raum']); link(bpy.data.objects.new('raum', me))
        box('rb', (-L+.6, .55, .2), (L-.6, 2.6, .3), M['holz']); box('rd', (-L+.6, .55, HE-.5), (L-.6, 2.6, HE-.4), M['stein'])
        if night:
            for xc in WXH:
                o = light('hw', 'AREA', (xc, -.35, 3.6), 760, (1, .66, .34), 'halle', size=2.1, size_y=3.6, rot=(-math.pi/2+.30, 0, 0)); o.rotation_euler = (math.pi/2-.22, 0, 0); o.visible_camera = False; o.visible_glossy = False
            o = light('hp', 'AREA', (L+.6, cy, 2.6), 900, (1, .66, .34), 'halle', size=3.2, size_y=3.6); o.rotation_euler = (math.pi/2-.2, 0, math.pi/2); o.visible_camera = False; o.visible_glossy = False
            for xc in (-4.5, 4.5): light('ol', 'POINT', (xc, T/2, RI+2.0), 420, (1, .68, .36), 'halle', soft=.6)
    glow = lambda n, c, e: emit(n, c, e if night else 0, 'halle')
    M['glut'] = glow('glut', (1, .60, .26), 4.2) if night else M['glas']; M['glutd'] = glow('glutd', (1, .62, .30), .60) if night else M['glas']
    if night:
        m = emit('raum', (1, .6, .3), 6.4, 'halle'); nt = m.node_tree; N, Lk = nt.nodes, nt.links; e = [n for n in N if n.type == 'EMISSION'][0]; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = 6.6; Lk.new(sp.outputs[2], mr.inputs[0]); Lk.new(mr.outputs[0], r.inputs[0])
        el = r.color_ramp.elements; el[0].position = .0; el[0].color = (.26, .115, .040, 1); el[1].position = .62; el[1].color = (1, .66, .33, 1); q = el.new(.34); q.color = (.62, .33, .13, 1); q = el.new(1.0); q.color = (.62, .36, .16, 1)
        vz = N.new('ShaderNodeTexNoise'); vz.inputs['Scale'].default_value = .55; vz.inputs['Detail'].default_value = 5; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .35); Lk.new(tc.outputs['Object'], mp.inputs[0]); Lk.new(mp.outputs[0], vz.inputs['Vector']); r2 = N.new('ShaderNodeMapRange'); r2.inputs[1].default_value = .36; r2.inputs[2].default_value = .62; r2.inputs[3].default_value = .45; r2.inputs[4].default_value = 1.25; Lk.new(vz.outputs[0], r2.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; Lk.new(r.outputs[0], mx.inputs[6]); Lk.new(r2.outputs[0], mx.inputs[7]); Lk.new(mx.outputs[2], e.inputs[0]); M['raum'] = m
    else: M['raum'] = mat('raumd', (.10, .085, .07), .8)
    m = M['klinker'].copy(); M['klinkx'] = m; [setattr(n.inputs['Rotation'], 'default_value', (math.pi/2, 0, math.pi/2)) for n in m.node_tree.nodes if n.type == 'MAPPING']
    M['rotk'] = mat('rotk', (.36, .115, .062), .75)
    return group(bau, HALLE[:3], HALLE[3], HALLE[4])
HALLE = [float(v) for v in arg.get('halle', '57.5,60,0,-.13,1.56').split(',')]

def crown(name, m, seed, h=1.0, n=5200, leaf=.050, blobs=9, flat=1.0, tall=1.0):
    """Baum der Höhe 1: Stamm + Blattkarten auf einem Haufen Kugeln"""
    rs = np.random.RandomState(seed); C = []; 
    for b in range(blobs):
        a = rs.rand()*math.tau; r = (.05+.20*rs.rand())*flat; z = .42+.40*rs.rand()*tall; C.append((r*math.cos(a), r*math.sin(a), z, (.15+.10*rs.rand())*(1.15-.5*abs(z-.6))))
    C.append((0, 0, .62, .25)); C = np.array(C); w = C[:, 3]**2; w /= w.sum(); idx = rs.choice(len(C), n, p=w); d = rs.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 2] = np.where(d[:, 2] < -.55, -d[:, 2]*.6, d[:, 2]); rr = C[idx, 3]*(1-.42*rs.rand(n)**2.2)*(1+.10*rs.normal(size=n)); P = C[idx, :3]+d*rr[:, None]
    nrm = d+rs.normal(size=(n, 3))*.75; nrm /= np.linalg.norm(nrm, axis=1)[:, None]; t = np.cross(nrm, rs.normal(size=(n, 3))); t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(nrm, t); s = leaf*(.6+.8*rs.rand(n))[:, None]
    V = np.stack([P-t*s*.5, P+b*s*.34, P+t*s*.5, P-b*s*.34], 1).reshape(-1, 3); F = np.arange(n*4).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.materials.append(m); me.materials.append(H_M['rinde'])
    # Stamm
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); k = 8
    ring = lambda z, r, x=0, y=0: [bm.verts.new((x+r*math.cos(q/k*math.tau), y+r*math.sin(q/k*math.tau), z)) for q in range(k)]
    rs_ = [ring(-.03, .030), ring(.10, .021), ring(.36, .015), ring(.62, .007)]
    for a, b in zip(rs_, rs_[1:]):
        for q in range(k): f = bm.faces.new((a[q], a[(q+1) % k], b[(q+1) % k], b[q])); f.material_index = 1; f.smooth = True
    bm.to_mesh(me); bm.free(); return me

H_M = {}; WEG = []
def baeume(M):
    H_M.update(M); H_M['rinde'] = mat('rinde', (.075, .055, .040), .9); rs = random.Random(11)
    B = [crown(f'b{i}', M[f'laub{i%3 if i<4 else 1}'], 20+i, blobs=9+i) for i in range(5)]; Pp = [crown(f'p{i}', M['laub1'], 60+i, n=4200, leaf=.038, blobs=12, flat=.22, tall=1.35) for i in range(2)]
    BU = [crown(f's{i}', M[f'laub{(i+1)%3}'], 80+i, n=2600, leaf=.09, blobs=7, flat=1.5, tall=.3) for i in range(2)]
    hx, hy = HALLE[0], HALLE[1]; put = []
    kh = HALLE[4]; ch, sh = math.cos(HALLE[3]), math.sin(HALLE[3]); ecke = lambda u, v, z: sicht(hx+(u*ch-v*sh)*kh, hy+(u*sh+v*ch)*kh, z*kh)
    e_ = [ecke(u, v, z) for u in (-13, 13) for v in (0, 17) for z in (0, 9)]; hl, hr, hd = min(e[0] for e in e_)-.02, max(e[0] for e in e_)+.02, max(e[2] for e in e_)
    tl, tr, td = sicht(TAF[0]-TAF[2], TAF[1])[0]-.02, sicht(TAF[0]+TAF[2], TAF[1])[0]+.03, sicht(TAF[0], TAF[1])[2]
    def frei(x, y, r):
        X, Y, w = sicht(x, y); br = r*.62/max(w, 1); hoch = r*1.6
        if w < sicht(-50, 47.5)[2]+6 and X+br > sicht(-65, 46)[0] and X-br < sicht(-35, 52)[0]: return False
        if w < 1 or (w < hd and X+br > hl and X-br < hr) or (w < td+4 and X+br > tl and X-br < tr): return False
        for z in (0, hoch*.35, hoch*.7, hoch):  # verdeckt der Baum die Bahn?
            for q in (-br*.8, 0, br*.8):
                t = EYE[2]/max(EYE[2]-z, .5); gx, gy = EYE[0]+(x+q*w*math.sin(GIER)-EYE[0])*t, EYE[1]+(y-q*w*math.cos(GIER)-EYE[1])*t
                if z < EYE[2]-1 and math.hypot(max(0, abs(gx)-A), gy) < RO+5: return False
        ax = max(0, abs(x)-A); 
        if math.hypot(ax, y) < RO+7.5+r*.35: return False
        c, s = math.cos(-HALLE[3]), math.sin(-HALLE[3]); u, v = (x-hx)*c-(y-hy)*s, (x-hx)*s+(y-hy)*c; k = HALLE[4]
        if -13.5*k-r*.4 < u < 21*k+r*.3 and -9*k < v < 21*k+r*.4: return False
        for mx, my in MAST:
            if math.hypot(x-mx, y-my) < 3+r*.45: return False
        # Blickschneise: nichts zwischen Kamera und Bahn
        if (x-EYE[0])**2+(y-EYE[1])**2 < 44**2: return False
        bx, by = TAF[0], TAF[1]
        if math.hypot(x-bx, y-by) < 13+r*.4 or (abs(x-bx) < 15 and by-14 < y < by+3): return False
        return all((x-a)**2+(y-b)**2 > (.40*(r+c_))**2 for a, b, c_ in put)
    def setz(me, x, y, h, br=1.0):
        o = link(bpy.data.objects.new('baum', me)); o.location = (x, y, H.hgt(x, y)-.1); o.scale = (h*br, h*br, h); o.rotation_euler = (0, 0, rs.random()*6.28)
        for az, el, vorn in ((38, 16, 0), (197, 13, 0), (205, 47, 1)):
            dx, dy = -math.cos(math.radians(az)), -math.sin(math.radians(az)); Ls = h/math.tan(math.radians(el))
            if any(math.hypot(max(0, abs(x+dx*Ls*q/8)-A), y+dy*Ls*q/8) < RO+3 for q in range(9)) and rs.random() < .82: o.visible_shadow = False
            elif x < 40 and y < -40 and rs.random() < .75: o.visible_shadow = False
    n = 0
    for _ in range(9000):  # Kranz ums Stadion, dichter Wald dahinter
        a = rs.random()*math.tau; q = rs.random(); R_ = 52+q*q*210; x = math.cos(a)*(R_+34*abs(math.cos(a))); y = math.sin(a)*R_
        h = rs.uniform(9, 17)*(1+.0015*R_); r = h*.34
        if y < -30 and R_ > 130: continue
        if frei(x, y, h*.62): put.append((x, y, h*.62)); setz(B[rs.randrange(5)], x, y, h, rs.uniform(.92, 1.25)); n += 1
        if n > 460: break
    # Pappelreihe links hinten
    for k in range(15):
        x, y = -92+k*4.7, 72+k*1.1+rs.uniform(-.5, .5)
        if x < TAF[0]-16: setz(Pp[k % 2], x, y, rs.uniform(21, 26), .95)
    # Hecke und Büsche am Zaun
    for k in range(150):
        x, y = track(rs.random()*320, NL*LW+rs.uniform(6.6, 9.5))
        if math.hypot(x-EYE[0], y-EYE[1]) > 62 and frei(x, y, .9): setz(BU[k % 2], x, y, rs.uniform(1.5, 3.4), 1.3)
    # Grasbüschel im Vordergrund
    tm = []
    for q in range(4):
        g = np.random.RandomState(q); V, F = [], []
        for i in range(46):
            a, ra = g.rand()*6.283, .62*math.sqrt(g.rand()); x, y = ra*math.cos(a), ra*math.sin(a); h = .30+.55*g.rand(); b = g.rand()*6.283; w_ = .020+.018*g.rand(); lx, ly = (g.rand()-.5)*.42, (g.rand()-.5)*.42; k = len(V); cx, sy = math.cos(b)*w_, math.sin(b)*w_
            V += [(x-cx, y-sy, -.05), (x+cx, y+sy, -.05), (x+lx*.45+cx*.7, y+ly*.45+sy*.7, h*.62), (x+lx*.45-cx*.7, y+ly*.45-sy*.7, h*.62), (x+lx, y+ly, h)]; F += [(k, k+1, k+2, k+3), (k+3, k+2, k+4)]
        me = bpy.data.meshes.new(f'halm{q}'); me.from_pydata(V, [], F); me.update(); me.materials.append(M['laub2' if q % 2 else 'laub0']); tm.append(me)
    c = 0
    for _ in range(26000):
        a = rs.random()*math.tau; R_ = 14+rs.random()**.62*74; x, y = EYE[0]+R_*math.cos(a), EYE[1]+R_*math.sin(a); X, Y, w = sicht(x, y)
        if w < 9 or abs(X+.06) > .96+3/w or math.hypot(max(0, abs(x)-A), y) < RO+5.2 or noise.noise(Vector((x*.12, y*.12, 3))) < -.52: continue
        if any((x-u)**2+(y-v)**2 < 2.2 for u, v in WEG): continue
        o = link(bpy.data.objects.new('halm', tm[c % 4])); f = rs.uniform(.6, 1.35); o.location = (x, y, H.hgt(x, y)); o.scale = (f*1.3, f*1.3, f); o.rotation_euler = (0, 0, rs.random()*6.28); c += 1
        if c > 9000: break
    print('Bäume', n, 'Halme', c, flush=True)

TAF = [float(v) for v in arg.get('tafel', '12,55,15,6.6,4.0,.16').split(',')]   # x, y, halbe Breite, halbe Höhe, Unterkante, Drehung
def beiwerk(M, night):
    # Anzeigetafel
    x, y, w, h, zu, rot = TAF
    def tafel():
        box('ta', (-w-.45, 0, zu-.45), (w+.45, 1.1, zu+2*h+.45), M['dunkel'], .10); box('tf', (-w, -.06, zu), (w, .02, zu+2*h), M['tafel']); box('td', (-w-.8, -.7, zu+2*h+.45), (w+.8, 1.5, zu+2*h+.68), M['zink'], .05)
        for s in (-1, 1): box('tb', (s*(w-2.6)-.45, .25, -.4), (s*(w-2.6)+.45, 1.0, zu), M['stein'], .05)
        for s in (-1, 1): cyl('ts', (s*(w-2.6), .7, .2), (s*(w-6.4), .7, zu-.3), .14, M['mast'], 8)
    group(tafel, (x, y, 0), rot)
    # Zaun
    p = rim(RO+4.7, 40); P = []
    for a, b in zip(p, p[1:]+p[:1]):
        L = math.dist(a, b); n = max(1, round(L/3.2)); P += [(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n) for k in range(n)]
    for a, b in zip(P, P[1:]+P[:1]):
        if abs(a[0]-A-8) < 3.0 and a[1] < 0: continue
        cyl('zp', (*a, 0), (*a, 1.35), .065, M['zaun'], 6)
        for z in (.55, 1.32): cyl('zr', (*a, z), (*b, z), .05, M['zaun'], 6)
    # Tore
    for s in (1, -1):
        X = s*33.5
        for yy in (-3.0, 3.0): cyl('to', (X, yy, 0), (X, yy, 2.0), .075, M['line'], 10); cyl('to', (X, yy, 2.0), (X+s*1.5, yy, .05), .035, M['line'], 6)
        cyl('to', (X, -3.0, 2.0), (X, 3.0, 2.0), .075, M['line'], 10); cyl('to', (X+s*1.5, -3, .05), (X+s*1.5, 3, .05), .035, M['line'], 6)
        for k in range(13): yy = -3+k*.5; cyl('ne', (X, yy, 2), (X+s*1.5, yy, .05), .009, M['line'], 4)
        for k in range(6): t = k/6; cyl('ne', (X+s*1.5*t, -3, 2-1.95*t), (X+s*1.5*t, 3, 2-1.95*t), .009, M['line'], 4)
    # Hochsprungmatte, Hürden, Bänke, Zielrichtertreppe
    box('ma', (45.5, -5.4, .0), (51.0, 4.0, 1.05), M['blau'], .18); box('mb', (45.4, -5.5, .72), (51.1, 4.1, .90), M['line'], .05)
    for yy in (-5.0, 3.6): cyl('st', (44.9, yy, 0), (44.9, yy, 3.4), .07, M['line'], 8)
    cyl('la', (44.9, -5.0, 2.75), (44.9, 3.6, 2.75), .05, M['rot'], 8)
    for k in range(7):
        yy = -21.8+.0*k; xx = -21+k*1.0
        for s in (-.52, .52): cyl('hu', (xx, yy+s, 0), (xx, yy+s, 1.15), .035, M['zaun'], 6); cyl('hu', (xx, yy+s, .04), (xx-.7, yy+s, .04), .035, M['zaun'], 6)
        box('hb', (xx-.03, yy-.62, 1.02), (xx+.03, yy+.62, 1.24), M['line'] if k % 2 else M['rot'])
    for xx in (-14, -6, 2.5): box('ba', (xx, -22.9, .42), (xx+4.2, -22.4, .50), M['holz'], .02); [box('bf', (xx+q, -22.8, 0), (xx+q+.12, -22.5, .43), M['dunkel']) for q in (.4, 3.7)]
    zx, zy = A+.0, -R0+3.2
    for k in range(6): box('zt', (zx-.65, zy+k*.62, .30+k*.52), (zx+.65, zy+k*.62+.56, .37+k*.52), M['holz'], .01)
    for s in (-.62, .62): cyl('zh', (zx+s, zy-.1, 0), (zx+s, zy+3.5, 3.0), .05, M['zaun'], 6); cyl('zh', (zx+s, zy+3.5, 0), (zx+s, zy+3.5, 4.1), .05, M['zaun'], 6); cyl('zh', (zx+s, zy-.1, 1.1), (zx+s, zy+3.5, 4.1), .035, M['zaun'], 6)
    # kleine Holztribüne hinten links
    def trib():
        for k in range(6): box('tr', (-14, k*1.05, .5+k*.62), (14, k*1.05+.62, .60+k*.62), M['holz'], .02); box('ts', (-14, k*1.05+.62, 0), (14, k*1.05+.70, .55+k*.62), M['dunkel'])
        for q in range(8): xx = -14+q*4; cyl('tp', (xx, 6.6, 0), (xx, 6.6, 7.4), .14, M['mast'], 8); cyl('tp', (xx, 6.6, 7.2), (xx, -1.6, 8.3), .10, M['mast'], 6)
        V = [(-15, -2.0, 8.35), (15, -2.0, 8.35), (15, 7.4, 7.25), (-15, 7.4, 7.25)]; V += [(a, b, c+.18) for a, b, c in V]; me = bpy.data.meshes.new('dach'); me.from_pydata(V, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.update(); me.materials.append(M['zink']); link(bpy.data.objects.new('dach', me)); box('rw', (-14.4, 6.7, 0), (14.4, 6.9, 7.2), M['holz'])
        if night:
            for q in range(7): cyl('tl', (-12+q*4, 1.0, 7.75), (-12+q*4, 1.0, 7.62), .16, emit(f'tl{q}', (1, .62, .28), 9, 'halle'), 12)
            o = light('tw', 'AREA', (0, 1.6, 7.4), 900, (1, .64, .32), 'halle', size=26, size_y=1.2); o.visible_camera = False; o.visible_glossy = False
    if 'trib' not in arg.get('ohne', ''): group(trib, (-50, 47.5, 0), .30, 1.0)
    # Weg zur Halle mit Pollerleuchten, Fahnenmasten
    hx, hy, _, hr, hk = HALLE
    for k in range(-7, 9):
        a = track(18+k*12.5, NL*LW+5.9)
        if abs(a[0]-44) < 2.5 and a[1] < 0: continue
        cyl('po', (*a, 0), (*a, 1.0), .10, M['dunkel'], 10)
        if night: cyl('pl', (*a, 1.0), (*a, 1.22), .105, emit(f'pl{k}', (1, .60, .27), 26, 'halle'), 10); light(f'pp{k}', 'POINT', (*a, 1.35), 95, (1, .62, .30), 'halle', soft=.12)
        cyl('pk', (*a, 1.22), (*a, 1.28), .13, M['dunkel'], 10)
    W_ = [(44.5, -41.6), (46.2, -46), (49.5, -51), (54, -55.5), (60, -58.5), (70, -60)]; W2 = [(44.5, -41.6), (42, -47), (37, -52), (29, -56), (17, -59), (2, -62), (-20, -66), (-60, -74)]
    ZW = []
    for Q in (W_, W2):
        P_ = []
        for i in range(len(Q)-1):
            p0, p1, p2, p3 = [Vector(Q[max(0, min(len(Q)-1, i+j))]) for j in (-1, 0, 1, 2)]
            for q in range(8): t = q/8; P_.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t))
        WEG.extend((a.x, a.y) for a in P_); V, F = [], []
        for i, a in enumerate(P_): d = (P_[min(i+1, len(P_)-1)]-P_[max(i-1, 0)]).normalized(); n_ = Vector((-d.y, d.x))*1.35; z_ = .05 if Q is W_ else .035; V += [(a.x+n_.x, a.y+n_.y, z_), (a.x-n_.x, a.y-n_.y, z_)]
        F = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(P_)-1)]; me = bpy.data.meshes.new('weg'); me.from_pydata(V, [], F); me.update(); me.materials.append(M['asphalt']); link(bpy.data.objects.new('weg', me))
        for i, a in enumerate(P_):
            for q in (0, 1):
                if q == (1 if Q is W_ else 0) and i < 10: continue
                b = P_[min(i+1, len(P_)-1)]; v0, v1 = V[2*i+q], V[2*min(i+1, len(P_)-1)+q]; bar(v0[0], v0[1], v1[0], v1[1], .16, .09, M['stein']) if i < len(P_)-1 else None
        ZW.append([V[2*i+(1 if Q is W_ else 0)] for i in range(11)])
        for a in P_[14::11]:
            cyl('po', (a.x+1.7, a.y-.3, 0), (a.x+1.7, a.y-.3, 1.0), .10, M['dunkel'], 10)
            if night: cyl('pl', (a.x+1.7, a.y-.3, 1.0), (a.x+1.7, a.y-.3, 1.22), .105, emit(f'pw{a.x:.0f}{a.y:.0f}', (1, .60, .27), 26, 'halle'), 10); light('pw', 'POINT', (a.x+1.7, a.y-.3, 1.35), 95, (1, .62, .30), 'halle', soft=.12)
    e0, e1 = Vector(ZW[0][-1][:2]), Vector(ZW[1][-1][:2]); bo = [e0.lerp(e1, k/10)+Vector((0, 1.5*math.sin(math.pi*k/10))) for k in range(11)]
    R_, C_, q0 = [], 11, .5
    for i in range(3, 7): u0, u1 = Vector(ZW[1][i][:2]), Vector(ZW[0][i][:2]); e = (u1-u0).normalized()*q0; R_.append([(u0-e).lerp(u1+e, k/(C_-1)) for k in range(C_)])
    R_.append([p-(Vector((q0, 0)) if k == 0 else Vector((-q0, 0)) if k == C_-1 else Vector((0, 0))) for k, p in enumerate(reversed(bo))])
    V = [(p.x, p.y, .028) for r_ in R_ for p in r_]; F = [(j*C_+k, (j+1)*C_+k, (j+1)*C_+k+1, j*C_+k+1) for j in range(len(R_)-1) for k in range(C_-1)]
    me = bpy.data.meshes.new('zwickel'); me.from_pydata(V, [], F); me.update(); me.materials.append(M['asphalt']); link(bpy.data.objects.new('zwickel', me))
    for a, b in zip(bo, bo[1:]): bar(a.x, a.y, b.x, b.y, .16, .09, M['stein'])
    # ferne Lichter
    if night:
        rs = random.Random(5); mm = [emit(f'dorf{i}', c, e, 'halle') for i, (c, e) in enumerate((((1, .58, .24), 24), ((1, .72, .42), 17), ((.80, .88, 1), 13), ((1, .34, .12), 20)))]
        for k in range(130):
            a = math.radians(rs.uniform(78, 170)); R_ = rs.uniform(330, 640); x, y = EYE[0]+R_*math.cos(a), EYE[1]+R_*math.sin(a); z = H.hgt(x, y)+rs.uniform(1.5, 5); r = rs.uniform(.35, .75)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(x, y, z)); bpy.context.object.data.materials.append(mm[rs.choice((0, 0, 0, 1, 1, 2, 3))])

def himmel(kind):
    """Weltlicht: Verlauf nach Höhe, dazu ein Schein in Blickrichtung. Kamera sieht ihn nicht (film_transparent), Spiegelungen schon."""
    w = bpy.context.scene.world; nt = w.node_tree; bg = nt.nodes['Background']; N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); L.new(sp.outputs[2], r.inputs[0]); el = r.color_ramp.elements
    G_ = {'nacht': ([(0, (.120, .175, .330)), (.10, (.070, .120, .280)), (.35, (.026, .056, .170)), (.8, (.010, .026, .095))], (.90, .42, .20), 158, 5.5, .10, .62),
          'sky': ([(0, (.78, .86, .98)), (.12, (.52, .70, .98)), (.5, (.22, .42, .86)), (1, (.13, .30, .72))], (1, 1, 1), 120, 3, .0, 1.15),
          'sun': ([(0, (.95, .93, .88)), (.2, (.34, .36, .40)), (.6, (.12, .13, .16)), (1, (.10, .11, .13))], (1, .95, .85), 200, 4, .3, .45),
          'sunM': ([(0, (1.0, .70, .52)), (.12, (.62, .48, .50)), (.4, (.20, .24, .38)), (1, (.10, .15, .30))], (1, .72, .44), 38, 3, 1.3, .62),
          'sunA': ([(0, (1.0, .50, .22)), (.12, (.72, .34, .24)), (.4, (.22, .18, .30)), (1, (.08, .10, .24))], (1, .50, .18), 197, 3, 2.0, .62)}[kind]
    st, col, az, pw, am, k = G_
    while len(el) < len(st): el.new(.5)
    for e, (p, c) in zip(el, st): e.position = p; e.color = (*c, 1)
    d = Vector((math.cos(math.radians(az)), math.sin(math.radians(az)), .05)).normalized(); dp = N.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'; dp.inputs[1].default_value = d; L.new(tc.outputs['Generated'], dp.inputs[0])
    p1 = N.new('ShaderNodeMath'); p1.operation = 'POWER'; p1.use_clamp = True; mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; mx.inputs[1].default_value = 0; L.new(dp.outputs['Value'], mx.inputs[0]); L.new(mx.outputs[0], p1.inputs[0]); p1.inputs[1].default_value = pw*2
    f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; L.new(p1.outputs[0], f.inputs[0]); fz = N.new('ShaderNodeMapRange'); fz.inputs[1].default_value = 0; fz.inputs[2].default_value = .45; fz.inputs[3].default_value = am; fz.inputs[4].default_value = 0; L.new(sp.outputs[2], fz.inputs[0]); L.new(fz.outputs[0], f.inputs[1])
    ad = N.new('ShaderNodeMix'); ad.data_type = 'RGBA'; ad.blend_type = 'ADD'; ad.clamp_result = False; L.new(f.outputs[0], ad.inputs[0]); L.new(r.outputs[0], ad.inputs[6]); ad.inputs[7].default_value = (*col, 1); L.new(ad.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = k; w['k'] = k

SUNS = {'sun': (205, 47, 4.6, (1, .93, .82)), 'sunM': (38, 16, 4.6, (1, .72, .46)), 'sunA': (197, 13, 5.4, (1, .55, .23))}  # Azimut der Sonne (Richtung zur Quelle), Höhe
def sonne(kind):
    az, hh, e, c = SUNS[kind]; a, h = math.radians(az), math.radians(hh); d = Vector((math.cos(a)*math.cos(h), math.sin(a)*math.cos(h), math.sin(h)))
    o = light(kind, 'SUN', (0, 0, 100), e, c, kind, soft=.012); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); return o

GIER = 0
def kamera(w, box_, dof=True):
    d = bpy.data.cameras.new('K'); o = link(bpy.data.objects.new('K', d)); o.location = EYE; yaw = math.radians(float(arg.get('yaw', '0'))) or gier(); o.rotation_euler = (math.pi/2, 0, yaw-math.pi/2); bpy.context.scene.camera = o
    x0, x1, y0, y1 = box_; tx, ty = (x1-x0)/2, (y1-y0)/2; frustum(o, tx, ty, w, round(w*ty/tx), (x0+x1)/2, (y0+y1)/2); d.clip_start = .5; d.clip_end = 3000
    if 'weg' in arg:   # Büsche und Bäume dicht an der Kamera ausblenden (Blick aus Augenhöhe)
        for ob in list(bpy.data.objects):
            if ob.type == 'MESH' and ob.name.split('.')[0] not in ('boden', 'apron', 'innen'):
                q = [ob.matrix_world @ Vector(v) for v in ob.bound_box]; m = sum(q, Vector())/8; gr = max((v-m).length for v in q)
                if gr < 14 and math.hypot(m.x-EYE[0], m.y-EYE[1]) < float(arg['weg']): bpy.data.objects.remove(ob, do_unlink=True)
    if dof:
        ap = float(arg.get('ap', '.62')); d.dof.use_dof = True; d.dof.focus_distance = float(arg.get('fo', '74')); s = 1000.0; d.sensor_width = 36*20; d.lens = 18*20/tx; d.dof.aperture_fstop = (d.lens/s)/ap
    return o, yaw

def gier():
    pts = rim(RO+1.2, 48); yaw = math.atan2(-EYE[1], -EYE[0])
    for _ in range(8):
        f = (math.cos(yaw), math.sin(yaw)); r = (f[1], -f[0]); t = [((x-EYE[0])*r[0]+(y-EYE[1])*r[1])/((x-EYE[0])*f[0]+(y-EYE[1])*f[1]) for x, y in pts]; yaw -= (math.atan(min(t))+math.atan(max(t)))/2
    return yaw

def szene(night):
    reset(); M = mats(); materials(M, night); M['glas'] = mat('glas', (.035, .045, .055), .05, 0, .8, coat=1, coat_rough=.02)
    ground(M); masts(M, night); halle_aussen(M, night); beiwerk(M, night)
    if 'baum' not in arg.get('ohne', ''): baeume(M)
    return M

def rend(path, spp, bounces=5, clamp=6, thresh=.02, samples_only=False):
    sc = bpy.context.scene; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thresh; c.use_denoising = True
    c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = bounces; c.diffuse_bounces = min(bounces, 3); c.glossy_bounces = min(bounces, 3); c.transmission_bounces = 3; c.volume_bounces = 0; c.transparent_max_bounces = 6
    c.sample_clamp_indirect = clamp; c.sample_clamp_direct = float(arg.get('cd', 40)); c.caustics_reflective = False; c.caustics_refractive = False; c.light_sampling_threshold = .004
    s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'
    sc.render.filepath = path; c.seed = 7+sum(map(ord, os.path.basename(path))) % 997; t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {os.path.basename(path)} {time.time()-t:.1f}s', flush=True)

def holen(name, bauen):
    """fertige Szene als .blend zwischenlagern; neu=1 baut neu"""
    f = f'/home/user/render/.cache_{name}.blend'
    if arg.get('neu') != '1' and os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(os.path.abspath(sys.argv[0])) - (1e9 if arg.get('neu') == '0' else 0):
        bpy.ops.wm.open_mainfile(filepath=f); print('aus Zwischenlager', flush=True); return
    t = time.time(); bauen(); bpy.ops.wm.save_as_mainfile(filepath=f, compress=False); print(f'gebaut {time.time()-t:.0f}s, Objekte', len(bpy.data.objects), flush=True)

GIER = gier()
if __name__ == '__main__':
    night = arg.get('t', 'night') == 'night'; w = int(arg.get('w', 640)); spp = int(arg.get('spp', 12)); od = '/home/user/render/'+arg.get('o', 'stad'); os.makedirs(od, exist_ok=True)
    bx = [float(v) for v in arg.get('box', '-.93,.81,-1.20,.24').split(',')]; holen('stad_'+('nacht' if night else 'tag'), lambda: szene(night)); cam, yaw = kamera(w, bx, arg.get('dof', '1') == '1'); print('yaw', math.degrees(yaw), 'EYE', EYE, flush=True)
    sc = bpy.context.scene; sc.render.film_transparent = True; sc.cycles.film_transparent_glass = False; bg = sc.world.node_tree.nodes['Background']
    if arg.get('geo') == '1':  # Tiefe ohne Unschärfe, dazu Laubmaske
        cam.data.dof.use_dof = False; vl = sc.view_layers[0]; vl.use_pass_z = True; only([]); bg.inputs[1].default_value = 0
        laub = emit('m_laub', (1, 1, 1), 1); rest = emit('m_rest', (0, 0, 0), 0)
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'CURVE'):
                for k, sl in enumerate(ob.data.materials):
                    if sl: ob.data.materials[k] = laub if sl.name.startswith('laub') else rest
        c = sc.cycles; c.samples = 16; c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 0; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGBA'; f.color_depth = '32'; sc.render.filepath = od+'/geo-m.exr'; bpy.ops.render.render(write_still=True)
        zz = emit('m_z', (1, 1, 1), 1); nt = zz.node_tree; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]; cd = nt.nodes.new('ShaderNodeCameraData'); nt.links.new(cd.outputs['View Z Depth'], e.inputs[1])
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'CURVE'):
                for k in range(len(ob.data.materials)): ob.data.materials[k] = zz
        c.samples = 1; c.pixel_filter_type = 'BOX'; c.filter_width = .01; sc.render.filepath = od+'/geo-z.exr'; bpy.ops.render.render(write_still=True); sys.exit()
    for g in arg.get('g', 'sky,halle,flutA,flutB,flutC' if night else 'sky,sun,sunM,sunA').split(','):
        for n in list(sc.world.node_tree.nodes):
            if n.name not in ('Background', 'World Output'): sc.world.node_tree.nodes.remove(n)
        only([g]); bg.inputs[1].default_value = 0
        if night and g == 'sky': himmel('nacht')
        if not night: himmel(g)
        su = sonne(g) if g in SUNS else None
        rend(f"{od}/{'nacht' if night else 'tag'}-{g}.exr", spp, int(arg.get('b', 5)), clamp=float(arg.get('cl', 6)), thresh=float(arg.get('th', .02)))
        if su: bpy.data.objects.remove(su, do_unlink=True)
