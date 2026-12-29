"""Das Stadion im Winter: gleiche Kamera und gleiches Licht wie stadion.py, dazu eine echte Schneedecke.
   winter.py t=night|day g=... w=.. spp=.. o=ordner [geo=1] [neu=1]"""
import sys, math, random, os, time
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import stadion as S
from stadion import *
import halle as H, numpy as np, bpy, bmesh
from mathutils import noise, Vector
arg = S.arg
A, R0, LW, NL, RO, EYE = S.A, S.R0, S.LW, S.NL, S.RO, S.EYE
nz = lambda x, y, z=0.: noise.noise(Vector((x, y, z)))
def st(a, b, v): t = min(1, max(0, (v-a)/(b-a))); return t*t*(3-2*t)

# ---------- Stoffe ----------
def schnee(name='schnee', a=(.80, .835, .885), b=(.895, .91, .93), fein=.30, mittel=.55, rau=.55):
    m = mat(name, b, rau, spec=.28); q = Mt(m); q.set('Base Color', q.mix(q.rng(q.noise(.16, 6, .6), .34, .68), a, b))
    k1 = q.n.new('ShaderNodeBump'); k1.inputs['Strength'].default_value = mittel; k1.inputs['Distance'].default_value = .16; q.l.new(q.noise(1.25, 5, .55), k1.inputs['Height'])
    k2 = q.n.new('ShaderNodeBump'); k2.inputs['Strength'].default_value = fein; k2.inputs['Distance'].default_value = .035; q.l.new(q.noise(13, 3, .6), k2.inputs['Height']); q.l.new(k1.outputs[0], k2.inputs['Normal']); q.l.new(k2.outputs[0], q.b.inputs['Normal']); return m

def snow_bsdf(q):
    s = q.n.new('ShaderNodeBsdfDiffuse'); s.inputs[0].default_value = (.86, .88, .915, 1); s.inputs[1].default_value = .5; return s

def drauf(m, fac_fn):
    """Schnee als zweite Schicht: fac_fn(q, geo) liefert die Deckung"""
    nt = m.node_tree; out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]; alt = out.inputs[0].links[0].from_socket
    class Q(Mt):
        def __init__(s): s.m = m; s.n, s.l = nt.nodes, nt.links; s.b = None; s.tc = s.n.new('ShaderNodeTexCoord')
    q = Q(); g = q.n.new('ShaderNodeNewGeometry'); sn = snow_bsdf(q); mx = q.n.new('ShaderNodeMixShader'); q.val(fac_fn(q, g), mx, 0); q.l.new(alt, mx.inputs[1]); q.l.new(sn.outputs[0], mx.inputs[2]); q.l.new(mx.outputs[0], out.inputs[0])

def oben(lo=.35, hi=.72):
    def f(q, g):
        s = q.n.new('ShaderNodeSeparateXYZ'); q.l.new(g.outputs['Normal'], s.inputs[0]); p = q.noise(2.4, 4, .6, g.outputs['Position']); return q.rng(q.op('ADD', s.outputs[2], q.op('MULTIPLY', q.op('SUBTRACT', p, .5), .5)), lo, hi, 0, .97)
    return f

def bahn_flecken(dicht=0.):
    """verwehter Restschnee auf der geräumten Bahn: Flecken, Schleier, mehr an den Kanten"""
    def f(q, g):
        P = q.n.new('ShaderNodeSeparateXYZ'); q.l.new(g.outputs['Position'], P.inputs[0]); ax = q.op('MAXIMUM', q.op('SUBTRACT', q.op('ABSOLUTE', P.outputs[0]), A), 0.); r = q.op('SQRT', q.op('ADD', q.op('MULTIPLY', ax, ax), q.op('MULTIPLY', P.outputs[1], P.outputs[1])))
        n1, n2, n3 = q.noise(.16, 6, .62, g.outputs['Position'], .6), q.noise(1.5, 5, .62, g.outputs['Position'], .4), q.noise(.045, 3, .5, g.outputs['Position'])
        v = q.op('ADD', q.op('ADD', q.op('MULTIPLY', n1, .62), q.op('MULTIPLY', n2, .38)), q.op('MULTIPLY', q.op('SUBTRACT', n3, .5), .22))
        ka = q.op('MAXIMUM', q.rng(r, R0+.75, R0+.02, 0, .24), q.rng(r, RO-.95, RO-.05, 0, .26))
        v = q.op('ADD', q.op('ADD', v, ka), dicht); fl = q.rng(v, .605, .68); sl = q.rng(v, .42, .66, 0, .20); return q.op('MULTIPLY', q.op('MAXIMUM', fl, sl), .94)
    return f

def weg_flecken():
    def f(q, g):
        n1, n2 = q.noise(.42, 6, .62, g.outputs['Position'], .5), q.noise(2.6, 5, .6, g.outputs['Position'], .3); v = q.op('ADD', q.op('MULTIPLY', n1, .66), q.op('MULTIPLY', n2, .34)); return q.op('MULTIPLY', q.op('MAXIMUM', q.rng(v, .485, .545), q.rng(v, .36, .52, 0, .30)), .95)
    return f

def frost(name, c0, c1, hell):
    """Zweige mit Raureif, je Baum etwas anders"""
    m = mat(name, c0, .8, spec=.2); q = Mt(m); oi = q.n.new('ShaderNodeObjectInfo'); g = q.n.new('ShaderNodeNewGeometry'); s = q.n.new('ShaderNodeSeparateXYZ'); q.l.new(g.outputs['Normal'], s.inputs[0])
    f = q.op('ADD', q.rng(s.outputs[2], -.5, .5, 0, .55), q.op('MULTIPLY', oi.outputs['Random'], .25)); f = q.op('MULTIPLY', f, hell, clamp=True); q.set('Base Color', q.mix(f, c0, c1)); return m

# ---------- Bäume ----------
def kahl(name, seed, haupt=8, offen=(30, 62), hoch=.10, breit=.46, start=.26, fein=1.0):
    """winterkahler Laubbaum der Höhe 1: Stamm, Äste mit Schnee, Zweige mit Raureif"""
    rs = np.random.RandomState(seed); V, F, MI = [], [], []
    def rohr(P, R, mi, k):
        b0 = len(V)
        for i, (p, r) in enumerate(zip(P, R)):
            d = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]); d /= max(np.linalg.norm(d), 1e-9); a = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a)
            for q in range(k): t = q/k*math.tau; V.append(tuple(p+(a*math.cos(t)+b*math.sin(t))*r))
        for i in range(len(P)-1):
            for q in range(k): F.append((b0+i*k+q, b0+i*k+(q+1) % k, b0+(i+1)*k+(q+1) % k, b0+(i+1)*k+q)); MI.append(mi)
    def ast(p, d, L, r, lev):
        n = (7, 5, 4, 3, 2)[lev]; P, R = [p.copy()], [r]; D = d.copy()
        for i in range(n):
            D = D+rs.normal(size=3)*(.055, .13, .17, .20, .24)[lev]+np.array((0, 0, (.0, hoch, hoch*.8, hoch*.5, -.02)[lev])); D /= np.linalg.norm(D); p = p+D*L/n; P.append(p.copy()); R.append(max(r*(1-(i+1)/n*(.80 if lev < 4 else .45)), .0016*fein))
        rohr(P, R, 0 if lev < 3 else 1, (8, 5, 4, 3, 3)[lev])
        if lev == 4: return
        kn = (haupt, 6, 5, 4)[lev]
        for c in range(kn):
            t = (start+(.97-start)*(c+.5*rs.rand())/kn) if lev == 0 else .22+.78*(c+rs.rand())/kn; q = min(n-1, int(t*n)); f = t*n-q; pp = P[q]*(1-f)+P[q+1]*f; dd = P[q+1]-P[q]; dd /= np.linalg.norm(dd)
            w = math.radians(rs.uniform(*offen))*(1.0 if lev else 1.12-.5*t); a = np.cross(dd, rs.normal(size=3)); a /= np.linalg.norm(a); nd = dd*math.cos(w)+a*math.sin(w)
            if lev == 0: az = c*2.4+rs.rand()*.8; nd = np.array((math.cos(az)*math.sin(w), math.sin(az)*math.sin(w), math.cos(w)))
            LL = (breit*(1.12-.62*t) if lev == 0 else L*(.62-.30*t))*rs.uniform(.8, 1.2); ast(pp, nd, LL, max(R[q]*(1-f)+R[q+1]*f, .002)*(.62 if lev else .55), lev+1)
    ast(np.array((0., 0., -.03)), np.array((0., 0., 1.)), 1.0, .027, 0)
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.materials.append(S.H_M['ast']); me.materials.append(S.H_M['zweig']); me.polygons.foreach_set('material_index', MI); me.update(); return me

def fichte(name, seed, n=26, breit=.25, dicht=1.0):
    """Fichte der Höhe 1.3: gefiederte, hängende Wedel, dunkel unten, Schneepolster oben"""
    rs = np.random.RandomState(seed); V, F, MI = [], [], []; Hh = 1.3; up = np.array((0, 0, 1.))
    def quad_(a, b, c, d, mi): k = len(V); V.extend((tuple(a), tuple(b), tuple(c), tuple(d))); F.append((k, k+1, k+2, k+3)); MI.append(mi)
    for i in range(8):
        t0, t1 = i/8*math.tau, (i+1)/8*math.tau; quad_((.018*math.cos(t0), .018*math.sin(t0), -.03), (.018*math.cos(t1), .018*math.sin(t1), -.03), (.002*math.cos(t1), .002*math.sin(t1), Hh), (.002*math.cos(t0), .002*math.sin(t0), Hh), 0)
    for w in range(n):
        f = w/(n-1); z = (.075+.915*f**.92)*Hh; l0 = breit*(1-w/(n-.3))**.84+.010; k = max(4, int((17-13*f)*dicht)); ph = rs.rand()*6
        for b in range(k):
            az = ph+b/k*math.tau+rs.normal()*.16; l = l0*rs.uniform(.66, 1.16); zz = z+rs.normal()*.012; e = np.array((math.cos(az), math.sin(az), 0.)); s = np.array((-math.sin(az), math.cos(az), 0.)); m_ = 6; hang = rs.uniform(.30, .56); kr = rs.normal()*.10; pts = []
            for i in range(m_+1): t = i/m_; pts.append(np.array((0, 0, zz))+e*l*t+s*l*kr*t*t+up*(-l*(hang*t*t+.06*t)+l*.42*max(0, t-.70)))
            sch = rs.rand() < .93; bw = l*.040
            for i in range(m_):
                t0, t1 = i/m_, (i+1)/m_; w0, w1 = bw*(1-.6*t0), bw*(1-.6*t1); quad_(pts[i]-s*w0, pts[i]+s*w0, pts[i+1]+s*w1, pts[i+1]-s*w1, 1)
                if sch and i: quad_(pts[i]-s*w0*1.5+up*l*.012, pts[i]+up*l*.055, pts[i+1]+up*l*.050, pts[i+1]-s*w1*1.5+up*l*.012, 2); quad_(pts[i]+up*l*.055, pts[i]+s*w0*1.5+up*l*.012, pts[i+1]+s*w1*1.5+up*l*.012, pts[i+1]+up*l*.050, 2)
                for sg in (-1, 1):  # Seitenzweige: vorne kürzer, leicht hängend, die meisten verschneit
                    for h_ in ((.25, .75) if i else (.75,)):
                        c = pts[i]*(1-h_)+pts[i+1]*h_; t = t0+(t1-t0)*h_; q = l*(.30*math.sin(math.pi*min(1, .16+t*.80))+.02)*rs.uniform(.70, 1.2); d = s*sg*.80+e*.62; d = d/np.linalg.norm(d); sp = c+d*q-up*q*rs.uniform(.16, .42); wd = np.cross(d, up)*q*.115; quad_(c-wd*.8, c+wd*.8, sp+wd*.35, sp-wd*.35, 1)
                        if rs.rand() < .70: o_ = up*q*.10; mt = c*.45+sp*.55; quad_(c-wd*.7+o_*.5, c+wd*.7+o_*.5, mt+wd*1.05+o_*1.25, mt-wd*1.05+o_*1.25, 2); quad_(mt-wd*1.05+o_*1.25, mt+wd*1.05+o_*1.25, sp+wd*.4+o_*.5, sp-wd*.4+o_*.5, 2)
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); [me.materials.append(S.H_M[k]) for k in ('ast', 'nadel', 'polster')]; me.polygons.foreach_set('material_index', MI); me.update(); return me

crown0 = S.crown
def crown_w(name, m, seed, h=1.0, n=5200, leaf=.050, blobs=9, flat=1.0, tall=1.0):
    k, i = name[0], int(name[1:])
    if k == 'p': return kahl(name, seed, haupt=17, offen=(14, 30), hoch=.24, breit=.25, start=.10, fein=.8)
    if k == 's': return crown0(name, S.H_M['strauch'], seed, h, n, leaf*.8, blobs, flat, tall)
    if i in (1, 3): return fichte(name, seed, 25+i, .235+.012*i)
    return kahl(name, seed, haupt=(8, 0, 9, 0, 7)[i], offen=((30, 60), 0, (24, 50), 0, (36, 70))[i], breit=(.47, 0, .40, 0, .54)[i], start=(.26, 0, .32, 0, .22)[i])

# ---------- Schneekörper ----------
def polster(x0, x1, y0, y1, z, h, mat_, seed=0, rd=None, nm='po_', lip=0.):
    """rundes Schneepolster auf einer ebenen Fläche; z darf eine Funktion von x, y sein"""
    zf = z if callable(z) else (lambda x, y: z); nx, ny = max(4, min(90, int((x1-x0)/.22))), max(4, min(60, int((y1-y0)/.22))); rd = rd or min(.42, (x1-x0)*.42, (y1-y0)*.42); V, F = [], []
    for j in range(ny+1):
        for i in range(nx+1):
            u, v = i/nx, j/ny; x, y = x0+(x1-x0)*u, y0+(y1-y0)*v; d = min(x-x0, x1-x, y-y0, y1-y)/rd; e = math.sqrt(max(0, 1-(1-min(1, d))**2)); V.append((x+lip*(0 if 0 < u < 1 else (1 if u else -1)), y+lip*(0 if 0 < v < 1 else (1 if v else -1)), zf(x, y)+h*e*(.86+.34*nz(x*.55+seed, y*.55, seed)+.10*nz(x*2.1, y*2.1, seed+3))-(.02 if e == 0 else 0)))
    for j in range(ny):
        for i in range(nx): k = j*(nx+1)+i; F.append((k, k+1, k+nx+2, k+nx+1))
    me = bpy.data.meshes.new(nm); me.from_pydata(V, [], F); me.update(); me.materials.append(mat_); [setattr(p, 'use_smooth', True) for p in me.polygons]; return link(bpy.data.objects.new(nm, me))

def ring_wall(ra, rb, h, mat_, seed, z0=0., N=1100, K=9, luecke=()):
    """aufgeschobener Schneerand entlang der Bahn"""
    T = 2*math.pi*S.RM+4*A; V, F = [], []
    for i in range(N):
        s = T*i/N; hh = h*(.62+.75*max(0, .5+nz(s*.16, seed)*.9+nz(s*.7, seed+5)*.45)); wob = .32*nz(s*.3, seed+9)
        for q in luecke: d = abs((s-q[0]+T/2) % T-T/2); hh *= st(q[1]*.6, q[1]*1.15, d)
        for k in range(K):
            t = k/(K-1); r = ra+(rb-ra)*t+wob*math.sin(math.pi*t); x, y = S.track(s, r); V.append((x, y, z0-.02+hh*math.sin(math.pi*min(1, t*.96+.02))**.75*(1+.35*nz(x*1.3, y*1.3, seed))))
    for i in range(N):
        for k in range(K-1): a = i*K+k; b = ((i+1) % N)*K+k; F.append((a, b, b+1, a+1))
    me = bpy.data.meshes.new('wall'); me.from_pydata(V, [], F); me.update(); me.materials.append(mat_); [setattr(p, 'use_smooth', True) for p in me.polygons]; return link(bpy.data.objects.new('wall', me))

LOIPE = 15.4; SPW = .25
def feld_z(x, y):
    ax = max(0, abs(x)-A); q = math.hypot(ax, y); z = .15+.12*nz(x*.075, y*.075, 2)+.055*nz(x*.31, y*.31, 4)+.016*nz(x*1.4, y*1.4, 7)
    for g in (LOIPE-SPW, LOIPE+SPW): z -= .17*math.exp(-((q-g)/.105)**4)
    z -= .035*math.exp(-((q-LOIPE)/.95)**4); return z

def feld_schnee(m):
    T = 2*math.pi*S.RM+4*A; N = 1000; R_ = sorted(set([0.0]+list(np.linspace(1, R0-.55, 58))+[LOIPE+s*SPW+d for s in (-1, 1) for d in (-.17, -.13, -.10, -.07, -.03, 0, .03, .07, .10, .13, .17)]+[LOIPE-.95, LOIPE+.95])); V, F = [], []; K = len(R_)
    for i in range(N):
        s = T*i/N
        for q in R_: x, y = S.track(s, q-R0); V.append((x, y, feld_z(x, y)))
    for i in range(N):
        for k in range(K-1): a = i*K+k; b = ((i+1) % N)*K+k; F.append((a, b, b+1, a+1))
    me = bpy.data.meshes.new('feldschnee'); me.from_pydata(V, [], F); me.update(); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; link(bpy.data.objects.new('feldschnee', me))

def weg_abstand(P):
    W = np.array(S.WEG); out = np.full(len(P), 1e9)
    for i in range(0, len(P), 20000): q = P[i:i+20000]; out[i:i+20000] = np.sqrt(((q[:, None, :]-W[None])**2).sum(-1)).min(1)
    return out

def decke(hgt0):
    """Höhe der Schneedecke: hinten grob, vorn fein mit Verwehungen"""
    def tiefe(x, y, dw=99.):
        r = math.hypot(max(0, abs(x)-A), y); t = .30+.20*nz(x*.075, y*.075, 11)+.10*nz(x*.27, y*.27, 12)+.035*nz(x*.9, y*.9, 13); t *= st(RO+4.6, RO+6.4, r)
        k = HALLE[4]; c, s = math.cos(-HALLE[3]), math.sin(-HALLE[3]); u, v = ((x-HALLE[0])*c-(y-HALLE[1])*s)/k, ((x-HALLE[0])*s+(y-HALLE[1])*c)/k
        return t*st(1.35, 2.5, dw)+.20*math.exp(-((dw-2.05)/.42)**2)*(1+1.1*nz(x*.8, y*.8, 15))
    return tiefe

def boden(M, hgt0):
    tiefe = decke(hgt0); m = M['schnee']; fx0, fx1, fy0, fy1 = -96., 118., -92., -34.
    N, Sg = 170, 900.; V, F = [], []
    for j in range(N+1):
        for i in range(N+1):
            a, b = i/N*2-1, j/N*2-1; x = math.copysign(abs(a)**1.9, a)*Sg; y = math.copysign(abs(b)**1.9, b)*Sg; inn = fx0+6 < x < fx1-6 and fy0+6 < y < fy1-3; V.append((x, y, hgt0(x, y)+(-.6 if inn else tiefe(x, y))))
    for j in range(N):
        for i in range(N): k = j*(N+1)+i; F.append((k, k+1, k+N+2, k+N+1))
    me = bpy.data.meshes.new('wiese'); me.from_pydata(V, [], F); me.update(); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; link(bpy.data.objects.new('wiese', me))
    d = .40; nx, ny = int((fx1-fx0)/d), int((fy1-fy0)/d); X, Y = np.meshgrid(np.linspace(fx0, fx1, nx+1), np.linspace(fy0, fy1, ny+1)); P = np.stack([X.ravel(), Y.ravel()], 1); dw = weg_abstand(P); V = [(x, y, hgt0(x, y)+tiefe(x, y, w)-.004) for (x, y), w in zip(P.tolist(), dw.tolist())]; F = []
    for j in range(ny):
        for i in range(nx): k = j*(nx+1)+i; F.append((k, k+1, k+nx+2, k+nx+1))
    me = bpy.data.meshes.new('vorn'); me.from_pydata(V, [], F); me.update(); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; link(bpy.data.objects.new('vorn', me))
    def hs(x, y): return hgt0(x, y)+tiefe(x, y, float(weg_abstand(np.array([[x, y]]))[0]))
    return hs

def tritt_mesh(m, l=.38, b=.19):
    """ein Fußabdruck: Mulde mit aufgeworfenem Rand"""
    V, F = [(0, 0, -.085)], []; R_ = ((.55, -.085), (.86, -.06), (1.02, .022), (1.25, .030), (1.7, -.012)); k = 14
    for r, z in R_: V += [(l*r*math.cos(t), b*r*math.sin(t)*(1+.12*math.cos(t)), z) for t in [q/k*math.tau for q in range(k)]]
    F += [(0, 1+q, 1+(q+1) % k) for q in range(k)]
    for j in range(len(R_)-1): F += [(1+j*k+q, 1+(j+1)*k+q, 1+(j+1)*k+(q+1) % k, 1+j*k+(q+1) % k) for q in range(k)]
    me = bpy.data.meshes.new('tritt'); me.from_pydata(V, [], F); me.update(); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; return me

def spur(Q, me, hoehe, schritt=1.15, breite=.20, k=1.0, seed=0):
    """Fußspur entlang eines Linienzugs"""
    rs = random.Random(seed); P = []
    for i in range(len(Q)-1):
        p0, p1, p2, p3 = [Vector(Q[max(0, min(len(Q)-1, i+j))]) for j in (-1, 0, 1, 2)]
        for q in range(24): t = q/24; P.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t))
    s = 0; nx = 0; sd = 1
    for a, b in zip(P, P[1:]):
        L = (b-a).length
        while s+L >= nx:
            p = a.lerp(b, (nx-s)/max(L, 1e-6)); d = (b-a).normalized(); n = Vector((-d.y, d.x)); p = p+n*breite*sd+Vector((rs.gauss(0, .03), rs.gauss(0, .03))); o = link(bpy.data.objects.new('tritt', me)); o.location = (p.x, p.y, hoehe(p.x, p.y)+.012); o.rotation_euler = (0, 0, math.atan2(d.y, d.x)+sd*-.12+rs.gauss(0, .08)); o.scale = (k*rs.uniform(.92, 1.08),)*3; sd = -sd; nx += schritt*rs.uniform(.92, 1.08)
        s += L

def schneemann(M, x, y, z):
    """stemmt eine kleine Hantel"""
    sn = M['schnee']
    def bau():
        for r, h_ in ((.98, .80), (.70, 2.12), (.47, 3.05)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=(0, 0, 0)); o = bpy.context.object
            for v in o.data.vertices: v.co *= 1+.045*nz(v.co.x*1.6+h_, v.co.y*1.6, v.co.z*1.6)
            o.location = (0, 0, h_); o.scale = (1, 1, .93); o.data.materials.append(sn); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
        kohle, moehre, tuch, holz = M['dunkel'], mat('moehre', (.85, .22, .03), .6), mat('tuch', (.62, .02, .025), .85), M['rinde2']
        cyl('nase', (.44, 0, 3.05), (1.02, 0, 3.00), .085, moehre, 12, r2=.012)
        for s in (-1, 1): bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=.06, location=(.42, s*.16, 3.20)); bpy.context.object.data.materials.append(kohle)
        for k, zz in enumerate((1.78, 2.10, 2.42)): bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=.065, location=(.70*math.cos((zz-2.12)*1.2), 0, zz)); bpy.context.object.data.materials.append(kohle)
        bpy.ops.mesh.primitive_torus_add(major_radius=.43, minor_radius=.125, location=(0, 0, 2.70), major_segments=36, minor_segments=12); bpy.context.object.data.materials.append(tuch); o = box('schal', (.44, .10, 1.95), (.54, .36, 2.72), tuch, .03); o.rotation_euler = (.10, 0, 0)
        zb = 4.18
        for s in (-1, 1): cyl('arm', (0, s*.55, 2.35), (0, s*.98, 3.15), .055, holz, 8, r2=.05); cyl('arm', (0, s*.98, 3.15), (0, s*.86, zb), .05, holz, 8, r2=.04)
        cyl('stg', (0, -2.05, zb), (0, 2.05, zb), .052, M['chrom'], 14)
        for s in (-1, 1): cyl('sch', (0, s*1.48, zb), (0, s*1.62, zb), .66, M['scheibe_r'], 40); cyl('sch', (0, s*1.64, zb), (0, s*1.75, zb), .52, M['scheibe_b'], 40); cyl('sch', (0, s*1.46, zb), (0, s*1.77, zb), .13, M['chrom'], 20); polster(-.16, .16, s*1.615-.13 if s > 0 else -1.75, 1.75 if s > 0 else -1.485, zb+.60, .14, sn, 5)
    az = math.atan2(EYE[1]-y, EYE[0]-x); group(bau, (x, y, z), az+.10, 1.06)

def schnee_auf(M, night):
    sn = M['schnee']; HE, RI, L, T = 7.2, 10.4, 12.6, 17.5
    def dach():
        lx, w = L*.74, 1.25
        for s in (0, 1):
            ya, yb = (-.6, T/2) if s == 0 else (T+.6, T/2); za = HE+.02-.6*(RI-HE)/(T/2); zb = RI+.10; nx, ny = 150, 34; V, F = [], []
            for j in range(ny+1):
                for i in range(nx+1):
                    x = -L-.60+(2*L+1.20)*i/nx; e0 = .015+.050*max(0, nz(x*.55, s*7, 3)+.15)+.010*nz(x*2.6, 1, 3); top = 1.0-(.150 if abs(x) < lx+.15 else 0.)*st(0, 1, (lx+.35-abs(x))/.4); v = e0+(top-e0)*j/ny-(.030 if j == 0 else 0); y = ya+(yb-ya)*v; zr = za+(zb-za)*v+.17
                    dv = min((v-e0)*9.3, (top-v)*9.3) if top < .99 else (v-e0)*9.3; du = min(x+L+.60, L+.60-x); d = max(0, min(dv, du))/.42; e = math.sqrt(max(0, 1-(1-min(1, d))**2)); V.append((x, y, zr+.44*e*(.85+.30*nz(x*.35, v*4+s*5, 6)+.10*nz(x*1.5, v*14, 8))-(.05 if j == 0 else 0)))
            for j in range(ny):
                for i in range(nx): k = j*(nx+1)+i; F.append((k, k+1, k+nx+2, k+nx+1) if s == 0 else (k, k+nx+1, k+nx+2, k+1))
            me = bpy.data.meshes.new('ds'); me.from_pydata(V, [], F); me.update(); me.materials.append(sn); [setattr(p, 'use_smooth', True) for p in me.polygons]; link(bpy.data.objects.new('ds', me))
        polster(-lx-.1, lx+.1, T/2-.16, T/2+.16, RI+1.10, .15, sn, 2); r = WW/2
        for xc in WXH: polster(xc-r-.18, xc+r+.18, -.17, .0, SILL, .15, sn, xc)
        polster(-L-.35, L+.35, -.43, -.02, HE-.01, .12, sn, 4); cx, cyy = -L+2.3, T+1.8; polster(cx-.92, cx+.92, cyy-.92, cyy+.92, 21.33, .22, sn, 9)
        rs = random.Random(3); eis = M['eis']
        for q in range(120):  # Eiszapfen an der Rinne
            x = rs.uniform(-L-.4, L+.4); l = rs.uniform(.18, .72)*(.5+max(0, nz(x*.6, 4, 4)+.4)); cyl('ez', (x, -.70, HE-.22), (x, -.70, HE-.22-l), .040, eis, 6, r2=.004)
        for y in (0, T/3, 2*T/3, T): pass
    group(dach, HALLE[:3], HALLE[3], HALLE[4])
    x, y, w, h, zu, rot = S.TAF; group(lambda: polster(-w-.85, w+.85, -.75, 1.55, zu+2*h+.67, .52, sn, 12), (x, y, 0), rot)
    group(lambda: (polster(-15.1, 15.1, -2.1, 7.5, lambda x, y: 8.53-(y+2)*1.1/9.4, .55, sn, 14), [polster(-14, 14, k*1.05, k*1.05+.62, .60+k*.62, .16, sn, k) for k in range(3)]), (-50, 47.5, 0), .30, 1.0)
    polster(45.35, 51.15, -5.55, 4.15, 1.05, .52, sn, 20)
    for xx in (-14, -6, 2.5): polster(xx, xx+4.2, -22.92, -22.38, .50, .26, sn, xx)
    for k in range(7): polster(-21+k-.07, -21+k+.07, -22.42, -21.18, 1.24, .12, sn, k)
    for k in range(6): polster(A-.65, A+.65, -R0+3.2+k*.62, -R0+3.76+k*.62, .37+k*.52, .17, sn, k)
    for s in (1, -1): polster(s*33.5-.11, s*33.5+.11, -3.05, 3.05, 2.06, .15, sn, s); polster(min(s*33.5, s*35.1), max(s*33.5, s*35.1), -3.0, 3.0, .10, .30, sn, s+30)
    p = rim(RO+4.7, 40); P = []
    for a, b in zip(p, p[1:]+p[:1]): n = max(1, round(math.dist(a, b)/3.2)); P += [(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n) for k in range(n)]
    for a, b in zip(P, P[1:]+P[:1]):
        if abs(a[0]-A-8) < 3.0 and a[1] < 0: continue
        cyl('zs', (*a, 1.405), (*b, 1.405), .072, sn, 8); cyl('zk', (*a, 1.36), (*a, 1.50), .10, sn, 8, r2=.04)
    for o in list(bpy.data.objects):
        if o.name.startswith('pk') and o.type == 'MESH':
            c = sum((o.matrix_world @ v.co for v in o.data.vertices), Vector())/len(o.data.vertices); bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=.17, location=(c.x, c.y, c.z+.02)); q = bpy.context.object; q.scale = (1, 1, .85); q.data.materials.append(sn)

def szene_w(night):
    reset(); M = mats(); materials(M, night); M['glas'] = mat('glas', (.035, .045, .055), .05, 0, .8, coat=1, coat_rough=.02); M['schnee'] = schnee(); M['tritt'] = schnee('trampel', (.66, .70, .765), (.80, .83, .875), .5, .9)
    M['eis'] = mat('eis', (.80, .87, .93), .12, spec=.6); M['chrom'] = mat('chrom', (.62, .62, .63), .22, 1); M['scheibe_r'] = mat('scheibe_r', (.62, .018, .020), .42); M['scheibe_b'] = mat('scheibe_b', (.012, .060, .42), .42); M['rinde2'] = mat('rinde2', (.060, .040, .028), .9)
    H_ = {'ast': mat('ast', (.052, .040, .032), .9), 'zweig': frost('zweig', (.120, .100, .088), (.80, .83, .88), 1.15), 'nadel': mat('nadel', (.018, .042, .026), .75), 'polster': schnee('polster', (.80, .835, .885), (.89, .905, .93), .2, .2), 'strauch': frost('strauch', (.17, .135, .11), (.82, .85, .89), 1.2)}; drauf(H_['ast'], oben(.10, .62))
    M['laub0'] = frost('halm0', (.42, .29, .135), (.86, .84, .80), .60); M['laub1'] = H_['strauch']; M['laub2'] = frost('halm2', (.34, .225, .105), (.82, .82, .82), .75)
    S.H_M.update(H_); S.crown = crown_w; S.ground(M); hgt0 = H.hgt
    for o in list(bpy.data.objects):
        if o.name.split('.')[0] in ('wiese', 'feld', 'seg', 'kugel', 'kante'): bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.data.objects:
        if o.name.startswith('apron'): o.data.materials[0] = M['tritt']
        elif o.name.startswith('innen'): o.data.materials[0] = M['schnee']
    halle_aussen(M, night); masts(M, night); beiwerk(M, night); H.hgt = hgt0; hs = boden(M, hgt0)
    zu = {}  # Höhe je Büschel zwischenspeichern
    def hq(x, y): return hgt0(x, y)+(.05 if math.hypot(x-EYE[0], y-EYE[1]) < 95 else .15)
    H.hgt = hq; baeume(M); rs = random.Random(9)
    for o in list(bpy.data.objects):
        if o.name.startswith('halm') and rs.random() < .80: bpy.data.objects.remove(o, do_unlink=True)
    H.hgt = hgt0; feld_schnee(M['schnee']); ring_wall(-1.25, -.10, .30, M['schnee'], 1.); T = 2*math.pi*S.RM+4*A; ring_wall(NL*LW+.05, NL*LW+1.55, .50, M['schnee'], 21.); ring_wall(NL*LW+4.1, NL*LW+5.7, .42, M['schnee'], 41., luecke=((math.pi*S.RM*.16, 4.2),))
    tm = tritt_mesh(M['schnee']); fz = lambda x, y: feld_z(x, y); mx, my = [float(v) for v in arg.get('mann', '25.5,-13.5').split(',')]
    schneemann(M, mx, my, feld_z(mx, my)-.10); spur([(40, -23.6), (36.5, -19.5), (31, -15.5), (mx+1.2, my-1.6)], tm, fz, seed=1); spur([(mx-1.4, my+.6), (17, -8), (6, -2.5), (-5, 2.5), (-16, 10), (-23, 23.8)], tm, fz, seed=2); a_ = [(mx+1.9*math.cos(t), my+1.9*math.sin(t)) for t in [q/9*math.tau for q in range(10)]]; spur(a_, tm, fz, .9, seed=3)
    spur([(52, -49.5), (44, -55), (30, -52), (14, -49.5), (-6, -50.5), (-28, -54), (-60, -58)], tm, hs, 1.2, .22, 1.0, 4); kl = tritt_mesh(M['schnee'], .13, .10); spur([(66, -70), (50, -64), (28, -66), (8, -57), (-14, -60), (-44, -52)], kl, hs, .62, .09, 1.0, 5); spur([(72, -53), (84, -46), (97, -30)], tm, hs, 1.2, .22, 1.0, 6)
    schnee_auf(M, night)
    for k in ('tartan', 'line'): drauf(M[k], bahn_flecken())
    drauf(M['asphalt'], weg_flecken())
    for k in ('mast', 'zaun', 'stein', 'klinker', 'klinkx', 'holz', 'dunkel', 'zink', 'rot', 'blau', 'rotk'):
        if k in M and isinstance(M[k], bpy.types.Material): drauf(M[k], oben(.42, .80))
    # Tanne vor der Halle, trägt im Advent Lichter (kommen aus der App)
    tx, ty, th = [float(v) for v in arg.get('tanne', '33.5,55,13').split(',')]; o = link(bpy.data.objects.new('tanne', fichte('tanne', 77, 30, .270, 1.15))); o.location = (tx, ty, hgt0(tx, ty)+.1); o.scale = (th/1.3,)*3
    return M

GIER = S.GIER
if __name__ == '__main__':
    night = arg.get('t', 'night') == 'night'; w = int(arg.get('w', 640)); spp = int(arg.get('spp', 12)); od = '/home/user/render/'+arg.get('o', 'win'); os.makedirs(od, exist_ok=True)
    bx = [float(v) for v in arg.get('box', '-.93,.81,-1.20,.24').split(',')]; holen('win_'+('nacht' if night else 'tag'), lambda: szene_w(night)); cam, yaw = kamera(w, bx, arg.get('dof', '1') == '1'); print('yaw', math.degrees(yaw), flush=True)
    sc = bpy.context.scene; sc.render.film_transparent = True; sc.cycles.film_transparent_glass = False; bg = sc.world.node_tree.nodes['Background']
    if arg.get('geo') == '1':
        cam.data.dof.use_dof = False; vl = sc.view_layers[0]; vl.use_pass_z = True; only([]); bg.inputs[1].default_value = 0; rest = emit('m_rest', (0, 0, 0), 0)
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'CURVE'):
                for k in range(len(ob.data.materials)): ob.data.materials[k] = rest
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
