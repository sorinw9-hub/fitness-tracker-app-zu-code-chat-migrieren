"""Becken: altes Hallenbad in der Bauart der Halle. ./run.sh becken.py t=night|day g=sky,lampe,unter|sky,sun,sunA w= spp= o= [geo=1] [neu=1] [box=x0,x1,y0,y1]
1 Einheit = 1 m, x längs der Bahnen, y zur Fensterwand, z oben, Wasserspiegel z=0"""
import sys, math, random, os, time
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from stadion import *
import stadion as S
A, LW, NL = 12.5, 2.5, 4; B = NL*LW/2; D, T = .26, -1.9
X0, X1, Y0, Y1 = -17.2, 20.0, -11.5, 7.8; HZ, RI, YM = 7.4, 3.4, -1.85; HW = (Y1-Y0)/2; SL = RI/HW
WX = [-14.4+5.2*k for k in range(7)]; BX = [-11.8+5.2*k for k in range(6)]
E_ = [float(v) for v in arg.get('E', '17.5,-8.6,3.6').split(',')]; YAW = math.radians(float(arg.get('yaw', '150')))
TAFEL = (7.6, 6.75, 2.05, .90, 4.90, .38)   # x, y, halbe Breite, halbe Höhe, Unterkante, Drehung

def tile(name, c1, c2, fuge, sx=.15, sy=.15, ax='z', off=0., rough=.10, gap=.0045, fleck=.12, wet=0):
    m = mat(name, c1, rough); q = Mt(m); x, y, z = q.xyz(); cb = q.n.new('ShaderNodeCombineXYZ'); u, v = {'z': (x, y), 'y': (x, z), 'x': (y, z)}[ax]; q.l.new(u, cb.inputs[0]); q.l.new(v, cb.inputs[1])
    br = q.n.new('ShaderNodeTexBrick'); br.offset = off; br.squash = 1
    for k, w in (('Scale', 1), ('Brick Width', sx), ('Row Height', sy), ('Mortar Size', gap), ('Mortar Smooth', .15), ('Bias', 0)): br.inputs[k].default_value = w
    br.inputs['Color1'].default_value = (*c1, 1); br.inputs['Color2'].default_value = (*c2, 1); br.inputs['Mortar'].default_value = (*fuge, 1); q.l.new(cb.outputs[0], br.inputs['Vector'])
    n1 = q.noise(.45, 6, .6); c = q.mix(1.0, br.outputs['Color'], q.mix(q.rng(n1, .3, .7), (1-fleck,)*3, (1, 1, 1)), 'MULTIPLY')
    if wet: pf = q.rng(q.noise(.55, 5, .55), .44, .58); c = q.mix(q.op('MULTIPLY', pf, .45), c, (.30, .29, .27), 'MULTIPLY'); r_ = q.op('ADD', q.op('MULTIPLY', q.op('SUBTRACT', 1, pf), rough), .035); r_ = q.op('ADD', r_, q.op('MULTIPLY', br.outputs['Fac'], q.op('MULTIPLY', q.op('SUBTRACT', 1, pf), .35)))
    else: r_ = q.op('ADD', q.op('MULTIPLY', br.outputs['Fac'], .5), q.op('ADD', rough, q.op('MULTIPLY', n1, .05)))
    q.l.new(c, q.b.inputs['Base Color']); q.l.new(r_, q.b.inputs['Roughness']); k = q.bump(br.outputs['Fac'], .5 if not wet else .28, .0025); k.invert = True; return m

def stoffe():
    M = H.mats(); aq, aq2 = (.115, .45, .53), (.175, .55, .62); mo = (.30, .58, .62); nv, nv2 = (.010, .028, .095), (.016, .042, .13)
    for ax in 'xyz': M['b'+ax] = tile('beck'+ax, aq, aq2, mo, ax=ax, fleck=.10); M['n'+ax] = tile('navy'+ax, nv, nv2, (.10, .16, .24), ax=ax); M['w'+ax] = tile('weiss'+ax, (.76, .76, .72), (.70, .70, .665), (.42, .41, .38), .30, .10, ax, .5, .09)
    M['g'+'x'] = tile('gruenx', (.014, .085, .078), (.020, .115, .104), (.10, .13, .12), .30, .10, 'x', .5, .09); M['gy'] = tile('grueny', (.014, .085, .078), (.020, .115, .104), (.10, .13, .12), .30, .10, 'y', .5, .09)
    M['deck'] = tile('deck', (.300, .262, .205), (.235, .205, .160), (.10, .09, .075), .15, .15, 'z', 0, .115, .005, .22, 1); M['stein2'] = mat('stein2', (.70, .685, .64), .32, coat=.25, coat_rough=.12); noise_mix(M['stein2'], (.62, .605, .565), (.75, .735, .69), 3.2, 7)
    M['rost'] = tile('rost', (.70, .69, .65), (.70, .69, .65), (.03, .035, .035), .045, 9, 'z', 0, .35, .012, .05); M['rosty'] = tile('rosty', (.70, .69, .65), (.70, .69, .65), (.03, .035, .035), 9, .045, 'z', 0, .35, .012, .05)
    M['rot'] = mat('rot', (.55, .018, .020), .30, coat=.4); M['blau'] = mat('blau', (.012, .060, .36), .30, coat=.4); M['weiss'] = mat('weiss', (.82, .81, .78), .28, coat=.4); M['navym'] = mat('navym', (.010, .028, .095), .45)
    M['bank'] = M['wood2']; M['palme'] = mat('palme', (.040, .115, .028), .42); noise_mix(M['palme'], (.024, .080, .018), (.075, .170, .040), 3, 5); M['topf'] = mat('topf', (.020, .075, .070), .16, coat=.6); M['erde'] = mat('erde', (.03, .02, .014), .95); M['tuch'] = mat('tuch', (.80, .78, .73), .95); M['tuchb'] = mat('tuchb', (.05, .16, .34), .95)
    for i, c in enumerate(((.045, .10, .024), (.070, .115, .030), (.12, .11, .028))): M[f'laub{i}'] = mat(f'laub{i}', c, .7)
    for ax in 'xy': M['zieg'+ax] = tile('zieg'+ax, (.340, .118, .060), (.235, .076, .042), (.26, .215, .17), .25, .077, ax, .5, .72, .008, .30)
    M['roof'] = H.wood('dachw', (.66, .635, .585), (.72, .695, .65), (.56, .53, .48), plank=.17, axis='y', coat=0); M['truss'] = mat('binder', (.56, .575, .55), .45, coat=.2, coat_rough=.3); M['messing'] = mat('messing', (.62, .42, .16), .22, 1)
    M['tafel'] = mat('tafel', (.010, .011, .013), .38, coat=.2)
    w = bpy.data.materials.new('wasser'); w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); mx = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath'); tr = n.new('ShaderNodeBsdfTransparent'); rf = n.new('ShaderNodeBsdfRefraction'); rf.inputs['IOR'].default_value = 1.333; rf.inputs['Roughness'].default_value = 0
    l.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(rf.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0]); M['wasser'] = w; return M

def netz(name, V, F, m): me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
def rect(name, x0, y0, x1, y1, z, m): return netz(name, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
def ring(name, a, b, z, m, my=None):
    """rechteckiger Ring um das Becken, a..b Abstand vom Rand; my für die kurzen Seiten"""
    for s in (-1, 1): y = sorted((s*(B+a), s*(B+b))); rect(name, -A-b, y[0], A+b, y[1], z, m); x = sorted((s*(A+a), s*(A+b))); rect(name, x[0], -B-a, x[1], B+a, z, my or m)

def wand(M, x0, x1, wins, top, giebel=None):
    """Wand entlang x, Innenseite y=0, außen y=.5; wins = [(Mitte, Breite, Brüstung, Kämpfer)]"""
    V, F = [], []
    def q(*p): k = len(V); V.extend(p); F.append((k, k+1, k+2, k+3))
    N = 28; ed = [x0]+[(wins[i][0]+wins[i+1][0])/2 for i in range(len(wins)-1)]+[x1]
    for i, (xc, w, si, sp) in enumerate(wins):
        a, b = ed[i], ed[i+1]; r = w/2; L_, R_ = xc-r, xc+r; pts = [(xc-r*math.cos(math.pi*k/N), sp+r*math.sin(math.pi*k/N)) for k in range(N+1)]
        for y in (0, .5):
            q((a, y, 0), (L_, y, 0), (L_, y, sp), (a, y, sp)); q((R_, y, 0), (b, y, 0), (b, y, sp), (R_, y, sp)); q((L_, y, 0), (R_, y, 0), (R_, y, si), (L_, y, si)); q((a, y, sp), (L_, y, sp), (L_, y, top), (a, y, top)); q((R_, y, sp), (b, y, sp), (b, y, top), (R_, y, top))
            for k in range(N): p, s = pts[k], pts[k+1]; q((p[0], y, p[1]), (s[0], y, s[1]), (s[0], y, top), (p[0], y, top))
        q((L_, 0, si), (R_, 0, si), (R_, .5, si), (L_, .5, si)); q((L_, 0, si), (L_, .5, si), (L_, .5, sp), (L_, 0, sp)); q((R_, 0, si), (R_, .5, si), (R_, .5, sp), (R_, 0, sp))
        for k in range(N): p, s = pts[k], pts[k+1]; q((p[0], 0, p[1]), (s[0], 0, s[1]), (s[0], .5, s[1]), (p[0], .5, p[1]))
    if giebel: k = len(V); V.extend([(x0, 0, top), (x1, 0, top), ((x0+x1)/2, 0, top+giebel)]); F.append((k, k+1, k+2))
    netz('wand', V, F, M['ziegy'])
    for xc, w, si, sp in wins:
        r = w/2; n = 4 if w < 3.5 else 6; ym = .40
        for k in range(n+1): x = xc-r+w*k/n; t = .040 if k in (0, n//2, n) else .018; box('mu', (x-t, ym-.03, si), (x+t, ym+.03, sp+math.sqrt(max(0, r*r-(x-xc)**2))), M['frame'])
        nz = round((sp-si)/.62)
        for k in range(nz+1): z = si+(sp-si)*k/nz; t = .034 if k in (0, nz) else .016; box('mh', (xc-r, ym-.028, z-t), (xc+r, ym+.028, z+t), M['frame'])
        for rr in (r-.02, r*.5):
            p = [(xc-rr*math.cos(math.pi*k/24), sp+rr*math.sin(math.pi*k/24)) for k in range(25)]
            for a, b in zip(p, p[1:]): cyl('ma', (a[0], ym, a[1]), (b[0], ym, b[1]), .022, M['frame'], 6)
        # Laibung außen: heller Rundbogen aus Stein
        for k in range(17):
            a0, a1 = math.pi*(k+.06)/17, math.pi*(k+.94)/17; R1, R2 = r+.03, r+.36; P = [(xc-R1*math.cos(a0), sp+R1*math.sin(a0)), (xc-R1*math.cos(a1), sp+R1*math.sin(a1)), (xc-R2*math.cos(a1), sp+R2*math.sin(a1)), (xc-R2*math.cos(a0), sp+R2*math.sin(a0))]
            netz('bogen', [(p[0], -.05, p[1]) for p in P]+[(p[0], .01, p[1]) for p in P], [(0, 1, 2, 3), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], M['stein2'])
        box('bank', (xc-r-.12, -.10, si-.09), (xc+r+.12, .5, si+.006), M['stein2'], .012)

def raum(M, night):
    # Becken
    rect('boden', -A, -B, A, B, T, M['bz'])
    for s in (-1, 1): netz('bw', [(-A, s*B, T), (A, s*B, T), (A, s*B, D), (-A, s*B, D)], [(0, 1, 2, 3)], M['by']); netz('bw', [(s*A, -B, T), (s*A, B, T), (s*A, B, D), (s*A, -B, D)], [(0, 1, 2, 3)], M['bx'])
    for s in (-1, 1):  # dunkles Band am Wasserspiegel
        netz('bd', [(-A, s*(B-.006), -.17), (A, s*(B-.006), -.17), (A, s*(B-.006), .13), (-A, s*(B-.006), .13)], [(0, 1, 2, 3)], M['ny']); netz('bd', [(s*(A-.006), -B, -.17), (s*(A-.006), B, -.17), (s*(A-.006), B, .13), (s*(A-.006), -B, .13)], [(0, 1, 2, 3)], M['nx'])
    for k in range(NL):
        y = -B+(k+.5)*LW; rect('ln', -A+2.1, y-.15, A-2.1, y+.15, T+.003, M['nz'])
        for s in (-1, 1): x = sorted((s*(A-2.1), s*(A-2.4))); rect('lt', x[0], y-.6, x[1], y+.6, T+.004, M['nz']); xx = s*(A-.008); netz('lz', [(xx, y-.15, T+.45), (xx, y+.15, T+.45), (xx, y+.15, -.17), (xx, y-.15, -.17)], [(0, 1, 2, 3)], M['nx'])
    rect('wasser', -A, -B, A, B, 0, M['wasser'])
    # Beckenrand, Rinne, Umgang
    for s in (-1, 1): y = sorted((s*(B-.03), s*(B+.36))); box('rand', (-A-.36, y[0], D-.05), (A+.36, y[1], D+.03), M['stein2'], .022); x = sorted((s*(A-.03), s*(A+.36))); box('rand', (x[0], -B+.03, D-.05), (x[1], B-.03, D+.03), M['stein2'], .022)
    ring('rinne', .36, .62, D+.002, M['rost'], M['rosty']); ring('band', .62, .92, D+.001, M['nz']); 
    for q in ((X0, B+.92, X1, Y1), (X0, Y0, X1, -B-.92), (X0, -B-.92, -A-.92, B+.92), (A+.92, -B-.92, X1, B+.92)): rect('deck', *q, D, M['deck'])
    # Wände
    group(lambda: wand(M, X0, X1, [(x, 2.9, 2.35, 5.0) for x in WX], HZ+.1), (0, Y1, 0))
    group(lambda: wand(M, Y0, Y1, [(-6.9, 2.9, 2.35, 5.0), (YM, 4.2, 2.35, 5.0), (3.2, 2.9, 2.35, 5.0)], HZ, RI), (X0, 0, 0), math.pi/2)
    box('w3', (X1, Y0, 0), (X1+.3, Y1, HZ+RI), M['ziegx']); box('w4', (X0, Y0-.3, 0), (X1, Y0, HZ), M['ziegy'])
    box('sa', (X0, Y1-.035, D), (X1, Y1, 1.98), M['wy']); box('sb', (X0, Y0, D), (X0+.035, Y1, 1.98), M['wx']); box('sa2', (X0, Y1-.045, 1.98), (X1, Y1, 2.18), M['gy']); box('sb2', (X0, Y0, 1.98), (X0+.045, Y1, 2.18), M['gx']); box('sa3', (X0, Y1-.05, D), (X1, Y1, D+.2), M['gy']); box('sb3', (X0, Y0, D), (X0+.05, Y1, D+.2), M['gx'])
    # Dach mit Glasfirst, Binder, Pfetten
    g_ = 2.0
    for s in (-1, 1):
        zf = lambda y: HZ+RI-SL*abs(y-YM); a, b = YM+s*g_, YM+s*(HW+.6); netz('dach', [(X0-.5, a, zf(a)), (X1+.4, a, zf(a)), (X1+.4, b, zf(b)), (X0-.5, b, zf(b))], [(0, 1, 2, 3)], M['roof'])
        for k in range(1, 8): y = YM+s*(g_+(HW-g_)*k/7.5); box('pf', (X0, y-.05, zf(y)-.22), (X1, y+.05, zf(y)-.04), M['truss'])
        box('fr', (X0, a-.07, zf(a)-.18), (X1, a+.07, zf(a)+.06), M['truss'])
        for k in range(72): x = X0+.2+k*.515; cyl('sp', (x, YM, HZ+RI), (x, a, zf(a)), .020 if k % 5 else .038, M['truss'], 6)
    box('first', (X0, YM-.08, HZ+RI-.16), (X1, YM+.08, HZ+RI+.04), M['truss'])
    for x in BX+[BX[-1]+5.2]:
        zb = HZ-.35; box('tb', (x-.07, Y0, zb-.07), (x+.07, Y1, zb+.07), M['truss']); n = 8
        for s in (-1, 1):
            p = [(YM+s*HW*k/n, HZ+RI*(1-k/n)-.22) for k in range(n+1)]
            for a, b in zip(p, p[1:]): cyl('tt', (x, *a), (x, *b), .075, M['truss'], 8)
            for k in range(n): cyl('tv', (x, p[k][0], zb), (x, *p[k]), .035, M['truss'], 8); cyl('td', (x, *p[k]), (x, p[k+1][0], zb), .030, M['truss'], 8)
        box('pil', (x-.42, Y1-.20, D), (x+.42, Y1, zb-.05), M['ziegy'], .012); box('pls', (x-.425, Y1-.21, D), (x+.425, Y1, 1.98), M['wy']); box('plg', (x-.43, Y1-.22, 1.98), (x+.43, Y1, 2.18), M['gy']); box('kon', (x-.30, Y1-.55, zb-.42), (x+.30, Y1, zb-.07), M['stein2'], .04)

def einrichtung(M, night):
    rs = random.Random(5)
    # Leinen: Schwimmer als kurze Walzen
    for f, (mm, pred) in enumerate(((M['rot'], lambda d, k: d < 4.6), (M['weiss'], lambda d, k: d >= 4.6 and (k//9) % 2 == 0), (M['blau'], lambda d, k: d >= 4.6 and (k//9) % 2 == 1))):
        V, F = [], []
        for j in range(1, NL):
            y = -B+j*LW
            for k in range(226):
                x = -A+.12+k*.11; d = min(x+A, A-x)
                if not pred(d, k): continue
                b = len(V); r = .070
                for q in range(10): a = math.tau*q/10; V += [(x, y+r*math.cos(a), .012+r*math.sin(a)), (x+.022, y+(r+.012)*math.cos(a), .012+(r+.012)*math.sin(a)), (x+.066, y+(r+.012)*math.cos(a), .012+(r+.012)*math.sin(a)), (x+.088, y+r*math.cos(a), .012+r*math.sin(a))]
                for q in range(10):
                    n = (q+1) % 10
                    for t in range(3): F.append((b+q*4+t, b+n*4+t, b+n*4+t+1, b+q*4+t+1))
                F += [tuple(b+q*4 for q in range(9, -1, -1)), tuple(b+q*4+3 for q in range(10))]
        o = netz('leine', V, F, mm)
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    for j in range(1, NL): cyl('seil', (-A, -B+j*LW, .012), (A, -B+j*LW, .012), .010, M['black'], 6)
    # Startblöcke
    for s in (1, -1):
        for k in range(NL):
            y = -B+(k+.5)*LW; x = s*(A+.40)
            def bl():
                box('sb', (-.02, -.20, 0), (.36, .20, .44), M['weiss'], .03); V = [(-.16, -.30, .47), (.44, -.30, .57), (.44, .30, .57), (-.16, .30, .47)]; netz('sp', V+[(a, b, c+.06) for a, b, c in V], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], M['blau'])
                for q in (-.24, .24): cyl('gr', (-.14, q, .40), (-.14, q, .47), .016, M['chrome'], 8)
                cyl('gr', (-.14, -.24, .40), (-.14, .24, .40), .016, M['chrome'], 10); box('st', (.36, -.17, 0), (.56, .17, .20), M['weiss'], .02)
            group(bl, (x, y, D+.01), 0 if s > 0 else math.pi)
            c = bpy.data.curves.new('nr', 'FONT'); c.body = str(k+1 if s > 0 else k+1); c.size = .34; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .002; o = link(bpy.data.objects.new('nr', c)); c.materials.append(M['navym']); o.location = (x+s*.366, y, D+.335); o.rotation_euler = (math.pi/2, 0, math.pi/2 if s > 0 else -math.pi/2)
    # Wimpel fünf Meter vor der Wand
    for x in (-A+5, A-5):
        cyl('wl', (x, Y0, 2.35), (x, B+1.3, 2.35), .008, M['weiss'], 6)
        for s in (1,): cyl('wp', (x, s*(B+1.3), D), (x, s*(B+1.3), 2.42), .028, M['chrome'], 12); cyl('wf', (x, s*(B+1.3), D), (x, s*(B+1.3), D+.03), .16, M['chrome'], 20)
        n = 44
        for k in range(n):
            y = -B-.9+(2*B+1.8)*(k+.5)/n; sag = 0; z = 2.345; dx = rs.uniform(-.03, .03); netz('wi', [(x, y-.115, z), (x, y+.115, z), (x+dx, y, z-.33)], [(0, 1, 2)], (M['blau'], M['weiss'])[k % 2])
    # Leitern
    for x, s in ((-9.6, 1), (9.4, 1), (-9.6, -1)):
        for q in (-.26, .26):
            p = [(s*(B-.10), -1.0), (s*(B-.10), .55), (s*(B-.04), .84), (s*(B+.16), 1.02), (s*(B+.42), .98), (s*(B+.60), .78), (s*(B+.66), D)]
            for a, b in zip(p, p[1:]): cyl('lt', (x+q, *a), (x+q, *b), .021, M['chrome'], 12)
        for z in (-.15, -.45, -.75): cyl('ls', (x-.26, s*(B-.10), z), (x+.26, s*(B-.10), z), .024, M['chrome'], 10)
    # Bänke, Handtücher, Bretter, Hochsitz
    for i, x in enumerate(WX):
        if abs(x-BX[4]) < 2.7 and False: continue
        for k in range(4): box('ba', (x-1.75, Y1-.98+k*.13, .70), (x+1.75, Y1-.87+k*.13, .74), M['wood2'], .006)
        for q in (-1.45, 0, 1.45): box('bf', (x+q-.03, Y1-.96, D), (x+q+.03, Y1-.50, .70), M['black'])
        if i in (1, 3, 4):
            for q in range(3): box('tu', (x-.9+rs.uniform(-.02, .02), Y1-.93, .745+q*.055), (x-.45, Y1-.58, .795+q*.055), M['tuch'] if q % 2 == 0 else M['tuchb'], .02)
    for k in range(9): box('br', (-14.9+rs.uniform(-.02, .02), 5.9, D+k*.045), (-14.45, 6.6, D+.04+k*.045), M[('blau', 'rot', 'weiss')[k % 3]], .015)
    def sitz():
        for x in (-.38, .38):
            for y, y2 in ((-.42, -.26), (.42, .30)): cyl('hs', (x*1.25, y, 0), (x*.86, y2, 1.75), .030, M['weiss'], 10)
        box('hs', (-.40, -.32, 1.75), (.40, .32, 1.80), M['weiss'], .01); box('hr', (-.38, .27, 1.80), (.38, .31, 2.42), M['weiss'], .01)
        for z in (.35, .75, 1.15, 1.5): cyl('hp', (-.45+z*.05, -.40+z*.06, z), (.45-z*.05, -.40+z*.06, z), .022, M['weiss'], 8)
        for x in (-.38, .38): box('ha', (x-.03, -.28, 2.02), (x+.03, .28, 2.06), M['weiss'], .008)
    group(sitz, (-1.4, 6.35, D), 0)
    # Palmen in Kübeln
    def palme(seed, h):
        r = random.Random(seed); lathe('topf', [(0, .20, 0), (.05, .24, 0), (.38, .33, 0), (.44, .36, 0), (.47, .36, 0), (.47, .31, 0), (.40, .29, 1), (.40, .001, 1)], [M['topf'], M['erde']], 40).rotation_euler = (0, -math.pi/2, 0); V, F = [], []
        for st in range(5): cyl('stm', (r.uniform(-.08, .08), r.uniform(-.08, .08), .38), (r.uniform(-.12, .12), r.uniform(-.12, .12), .9), .018, M['palme'], 8)
        for w in range(17):
            az = w*2.399+r.uniform(-.2, .2); ln = h*r.uniform(.62, 1.0); el = r.uniform(.75, 1.42); p = Vector((0, 0, .55)); d = Vector((math.cos(az)*math.cos(el), math.sin(az)*math.cos(el), math.sin(el))); n = 22; q = [p.copy()]
            for k in range(n): d = (d+Vector((0, 0, -.075*(1+k*.03)))).normalized(); p = p+d*ln/n; q.append(p.copy())
            for k in range(3, n+1):
                a, b = q[k-1], q[k]; t = (b-a).normalized(); sd = t.cross(Vector((0, 0, 1))).normalized(); f = k/n; L_ = .46*math.sin(math.pi*min(1, .12+f*.92))**.7*h/2
                for s in (-1, 1): di = (sd*s*.86+t*.55+Vector((0, 0, -.18-.2*r.random()))).normalized(); wv = t*.022; b_ = len(V); m_ = b+di*L_*.5; e_ = b+di*L_-Vector((0, 0, .05)); V.extend((b-wv, m_-wv*1.2, e_, m_+wv*1.2, b+wv)); F.append((b_, b_+1, b_+2, b_+3, b_+4))
        netz('wedel', V, F, M['palme'])
    for i, (x, y, h) in enumerate(((-11.8, 7.0, 2.2), (-6.6, 7.05, 1.9), (3.8, 7.0, 2.4), (14.2, 6.9, 2.6), (-15.9, -8.6, 2.6), (-15.9, 6.6, 2.4))): group(lambda: palme(11+i, h), (x, y, D), i*1.3)
    # Anzeigetafel, vom Binder abgehängt
    x, y, hw, hh, zu, ro = TAFEL
    def taf():
        box('tf', (-hw-.10, .0, zu-.10), (hw+.10, .22, zu+2*hh+.10), M['tafel'], .03)
        for q in (-hw*.7, hw*.7): cyl('tk', (q, .11, zu+2*hh), (q, .11, HZ-.35), .014, M['black'], 8)
    group(taf, (x, y, 0), ro)

def lampen(M, night):
    for i, x in enumerate(BX):  # Opalkugeln
        for y, sicht_ in ((6.15, True), (-9.3, False)):
            if sicht_ and abs(x-9.0) < .3: x_ = 10.7
            else: x_ = x
            z = 4.75
            if sicht_: cyl('kabel', (x_, y, z), (x_, y, HZ-.3), .010, M['black'], 6); cyl('kappe', (x_, y, z+.17), (x_, y, z+.30), .085, M['messing'] if 'messing' in M else M['chrome'], 20, r2=.045)
            if sicht_:
                import bmesh; me = bpy.data.meshes.new('kugel'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=.225); bm.to_mesh(me); bm.free(); me.materials.append(emit(f'kug{i}', (1, .80, .56), 26, 'lampe') if night else M['weiss'])
                for p in me.polygons: p.use_smooth = True
                o = link(bpy.data.objects.new('kugel', me)); o.location = (x_, y, z); o.visible_shadow = False; o.visible_diffuse = False
            if night:
                for ar, en, kw in (('SPOT', 620 if sicht_ else 720, dict(target=(x_, y*.9, 0), spot=2.75, blend=1)), ('POINT', 46, {})): l_ = light(f'kl{i}{ar}', ar, (x_, y, z), en, (1, .78, .54), 'lampe', soft=.22, **kw); l_.visible_glossy = False
    # Scheinwerfer unter Wasser
    for i in range(6):
        x = -10.4+4.16*i
        for s in (1, -1):
            cyl('ur', (x, s*(B-.012), -.80), (x, s*(B+.02), -.80), .215, M['chrome'], 32); cyl('ul', (x, s*(B-.016), -.80), (x, s*(B-.013), -.80), .165, emit(f'ul{i}{s}', (.86, .98, 1), 90 if night else 0, 'unter') if night else M['weiss'], 32)
            if night: l_ = light(f'us{i}{s}', 'SPOT', (x, s*(B-.05), -.80), 1300, (.78, .97, 1), 'unter', target=(x, 0, -1.55), spot=2.1, blend=.9, soft=.16); l_.visible_glossy = False
    if night:
        for s in (-1, 1):
            for y in (-3.75, 0, 3.75): cyl('ul', (s*(A-.016), y, -.95), (s*(A-.013), y, -.95), .13, emit(f'ue{s}{y}', (.86, .98, 1), 60, 'unter'), 28); l_ = light(f'uf{s}{y}', 'SPOT', (s*(A-.05), y, -.95), 420, (.78, .97, 1), 'unter', target=(0, y, -1.5), spot=2.0, blend=.9, soft=.13); l_.visible_glossy = False
    # Himmelslicht in den Öffnungen
    k = .20 if night else 1.0; col = (.30, .46, 1) if night else (.80, .90, 1)
    for x in WX: l_ = light('fl', 'AREA', (x, Y1+.10, 4.2), 400*k, col, 'sky', size=2.8, size_y=3.9, target=(x, 0, 3.4)); l_.visible_camera = l_.visible_glossy = False
    for y, w, h in ((-6.9, 2.8, 3.8), (YM, 4.1, 4.6), (3.2, 2.8, 3.8)): l_ = light('fe', 'AREA', (X0-.10, y, 4.6), 34*w*h*k, col, 'sky', size=w, size_y=h, target=(0, y, 3.8)); l_.visible_camera = l_.visible_glossy = False
    l_ = light('ob', 'AREA', (1.3, YM, HZ+RI+.35), 5200*k, col, 'sky', size=36, size_y=3.6, target=(1.3, YM, 0)); l_.visible_camera = l_.visible_glossy = False
    for n_, (az, el, e, c, an) in SONNEN.items():
        if not night: a, h = math.radians(az), math.radians(el); v = Vector((math.cos(a)*math.cos(h), math.sin(a)*math.cos(h), math.sin(h))); l_ = light(n_, 'SUN', v*60, e, c, n_, target=(0, 0, 0), soft=math.radians(an))
SONNEN = {'sun': (104, 30, 7.0, (1, .93, .82), .8), 'sunA': (164, 12.5, 6.5, (1, .66, .36), .9)}

def szene_b(night):
    reset(); M = stoffe(); raum(M, night); einrichtung(M, night); lampen(M, night)
    M['rinde'] = mat('rinde', (.06, .045, .032), .9); S.H_M.update(M)
    C_ = [crown(f'b{i}', M[f'laub{i}'], 20+i, blobs=9+i) for i in range(3)]; rs = random.Random(3)
    for i in range(26):
        o = bpy.data.objects.new('baum', C_[i % 3]); link(o); h = rs.uniform(4.6, 7.6); o.scale = (h,)*3; o.rotation_euler = (0, 0, rs.uniform(0, 6))
        o.visible_shadow = o.visible_diffuse = False; o.location = (-52+i*4.6, rs.uniform(40, 58), -.6) if i < 17 else (rs.uniform(-70, -56), -28+(i-17)*7.0, -.6)
    rect('wiese', -300, -300, 300, 300, -.5, M['laub0']) if False else None
    himmel('nacht' if night else 'sky')
    if night:  # Blaue Stunde: letzter warmer Schein über den Bäumen, oben tiefes Blau
        el = [n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'VALTORGB'][0].color_ramp.elements
        for e, (p, c) in zip(el, [(0, (.62, .30, .17)), (.055, (.36, .22, .25)), (.15, (.085, .12, .30)), (.34, (.020, .045, .155))]): e.position = p; e.color = (*c, 1)

def kam(w, bx, dof=True):
    d = bpy.data.cameras.new('K'); o = link(bpy.data.objects.new('K', d)); o.location = E_; o.rotation_euler = (math.pi/2, 0, YAW-math.pi/2); bpy.context.scene.camera = o; x0, x1, y0, y1 = bx; tx, ty = (x1-x0)/2, (y1-y0)/2; frustum(o, tx, ty, w, round(w*ty/tx), (x0+x1)/2, (y0+y1)/2); d.clip_start = .1; d.clip_end = 900
    if dof: d.dof.use_dof = True; d.dof.focus_distance = float(arg.get('fo', '19')); s = 1000.0; d.sensor_width = 36*20; d.lens = 18*20/tx; d.dof.aperture_fstop = (d.lens/s)/float(arg.get('ap', '.055'))

if __name__ == '__main__':
    night = arg.get('t', 'night') == 'night'; w = int(arg.get('w', 480)); spp = int(arg.get('spp', 8)); od = '/home/user/render/'+arg.get('o', 'bad'); os.makedirs(od, exist_ok=True); bx = [float(v) for v in arg.get('box', '-.66,.90,-1.02,.84').split(',')]
    holen('bad_'+('nacht' if night else 'tag'), lambda: szene_b(night)); kam(w, bx, arg.get('dof', '1') == '1' and arg.get('geo') != '1'); sc = bpy.context.scene; sc.render.film_transparent = False; bg = sc.world.node_tree.nodes['Background']; wl = sc.world; wl.cycles_visibility.diffuse = False
    if arg.get('geo') == '1':  # Tiefe und Maske der freien Wasserfläche
        only([]); bg.inputs[1].default_value = 0; ja, nein = emit('m_ja', (1, 1, 1), 1), emit('m_nein', (0, 0, 0), 0)
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'CURVE'):
                for k, sl in enumerate(ob.data.materials):
                    if sl: ob.data.materials[k] = ja if sl.name.startswith('wasser') else nein
        c = sc.cycles; c.samples = 24; c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 0; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGBA'; f.color_depth = '32'; sc.render.filepath = od+'/geo-m.exr'; bpy.ops.render.render(write_still=True)
        zz = emit('m_z', (1, 1, 1), 1); nt = zz.node_tree; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]; cd = nt.nodes.new('ShaderNodeCameraData'); nt.links.new(cd.outputs['View Z Depth'], e.inputs[1])
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'CURVE'):
                for k in range(len(ob.data.materials)): ob.data.materials[k] = zz
        DUENN = {'tt', 'tv', 'td', 'tb', 'sp', 'pf', 'fr', 'first', 'wl', 'wi', 'wp', 'wf', 'lt', 'ls', 'tk', 'mu', 'mh', 'gr', 'hp', 'hs', 'ha', 'hr', 'kabel', 'kappe', 'wedel', 'stm', 'seil', 'leine', 'nr'}
        for ob in bpy.data.objects:
            if ob.name.split('.')[0] in DUENN and not (ob.name.split('.')[0] == 'sp' and ob.location.length > 0 and ob.location.z < 3 and ob.type == 'MESH' and ob.dimensions.z < .3): ob.hide_render = True
        c.samples = 1; sc.render.filepath = od+'/geo-z.exr'; bpy.ops.render.render(write_still=True); print('== geo', flush=True); sys.exit()
    for g in arg.get('g', 'sky,lampe,unter' if night else 'sky,sun,sunA').split(','):
        himmel({'nacht': 'nacht', 'tag': 'sky'}['nacht' if night else 'tag']) if False else None; k0 = bg.inputs[1].default_value if 'w0' not in globals() else w0; w0 = k0
        bg.inputs[1].default_value = w0 if g == 'sky' else 0; only([g]); rend(f'{od}/{"nacht" if night else "tag"}-{g}.exr', spp, 6, 8)
