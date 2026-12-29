"""Die Halle. Koordinaten in Metern: x = Hantelachse, y = Tiefe (hinten +), z = oben. Plattform-Oberkante z=0."""
import bpy, math, random, sys, os
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import *
HX0, HX1, HY0, HY1, HZ, ZF = -14.0, 10.0, -9.0, 8.5, 7.0, -.07
WX = [-10.8, -7.2, -3.6, 0.0, 3.6, 7.2]     # Fenstermitten hinten
DADO = 1.28
WW, SILL, SPR = 2.3, 1.75, 4.55              # Breite, Brüstung, Kämpfer (Rundbogen darüber)

def mats():
    M = {}
    # Wand: gestrichener Ziegel
    m = mat('wall', (.62, .60, .56), .82); n, l, b = nodes(m)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi/2, 0, 0); l.new(tc.outputs['Object'], mp.inputs[0])
    br = n.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .25; br.inputs['Row Height'].default_value = .077; br.inputs['Mortar Size'].default_value = .007; br.inputs['Mortar Smooth'].default_value = .4
    br.inputs['Color1'].default_value = (.66, .635, .59, 1); br.inputs['Color2'].default_value = (.60, .575, .53, 1); br.inputs['Mortar'].default_value = (.53, .51, .47, 1); l.new(mp.outputs[0], br.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.1; nz.inputs['Detail'].default_value = 8; l.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .5
    rr = n.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position = .3; rr.color_ramp.elements[1].position = .7; rr.color_ramp.elements[0].color = (.72, .69, .64, 1); rr.color_ramp.elements[1].color = (1, 1, 1, 1)
    l.new(nz.outputs[0], rr.inputs[0]); l.new(br.outputs['Color'], mx.inputs[6]); l.new(rr.outputs[0], mx.inputs[7]); l.new(mx.outputs[2], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .006; bp.invert = True; l.new(br.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    M['wall'] = m
    m = mat('plaster', (.66, .64, .60), .85); noise_mix(m, (.60, .575, .53), (.69, .67, .63), .9, 8, .62); M['plaster'] = m
    m = mat('wains', (.075, .105, .095), .38, coat=.25, coat_rough=.25); noise_mix(m, (.060, .088, .079), (.088, .122, .110), 1.4, 7); M['wains'] = m
    # Boden: geschliffener Beton
    m = mat('concrete', (.3, .3, .3), .3); n, l, b = nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = .55; a.inputs['Detail'].default_value = 9; a.inputs['Roughness'].default_value = .62; l.new(tc.outputs['Object'], a.inputs['Vector'])
    c = n.new('ShaderNodeTexNoise'); c.inputs['Scale'].default_value = 9; c.inputs['Detail'].default_value = 6; l.new(tc.outputs['Object'], c.inputs['Vector'])
    r1 = n.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position = .33; r1.color_ramp.elements[1].position = .68; r1.color_ramp.elements[0].color = (.155, .150, .142, 1); r1.color_ramp.elements[1].color = (.275, .268, .255, 1); l.new(a.outputs[0], r1.inputs[0])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'OVERLAY'; mx.inputs[0].default_value = .35; l.new(r1.outputs[0], mx.inputs[6]); l.new(c.outputs[0], mx.inputs[7]); l.new(mx.outputs[2], b.inputs['Base Color'])
    r2 = n.new('ShaderNodeMapRange'); r2.inputs[1].default_value = .3; r2.inputs[2].default_value = .7; r2.inputs[3].default_value = .13; r2.inputs[4].default_value = .34; l.new(a.outputs[0], r2.inputs[0]); l.new(r2.outputs[0], b.inputs['Roughness'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .05; bp.inputs['Distance'].default_value = .01; l.new(c.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); M['concrete'] = m
    # Holz der Plattform: Dielen mit Maserung
    M['wood'] = wood('wood', (.30, .165, .078), (.47, .285, .145), (.17, .085, .036), plank=.105, axis='y', coat=.5)
    M['wood2'] = wood('wood2', (.42, .26, .14), (.55, .37, .21), (.27, .15, .07), plank=9, axis='z', coat=.15)
    M['roof'] = wood('roof', (.62, .59, .53), (.70, .675, .62), (.50, .465, .41), plank=.16, axis='y', coat=0); M['truss'] = mat('truss', (.56, .57, .54), .5, coat=.2, coat_rough=.3)
    # Gummi mit Einsprengseln
    m = mat('rubber', (.018, .018, .019), .74); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord')
    v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 400; l.new(tc.outputs['Object'], v.inputs['Vector'])
    sep = n.new('ShaderNodeSeparateColor'); l.new(v.outputs['Color'], sep.inputs[0])
    g = n.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .915; l.new(sep.outputs[0], g.inputs[0])
    d = n.new('ShaderNodeMath'); d.operation = 'LESS_THAN'; d.inputs[1].default_value = .40; l.new(v.outputs['Distance'], d.inputs[0])
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(g.outputs[0], mu.inputs[0]); l.new(d.outputs[0], mu.inputs[1])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (.020, .020, .021, 1); mx.inputs[7].default_value = (.17, .175, .185, 1); l.new(mu.outputs[0], mx.inputs[0]); l.new(mx.outputs[2], b.inputs['Base Color'])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 380; l.new(tc.outputs['Object'], nz.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .0008; l.new(nz.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); M['rubber'] = m
    M['steel'] = mat('steel', (.55, .55, .54), .28, 1); M['black'] = mat('black', (.022, .023, .025), .42, coat=.2, coat_rough=.2); M['frame'] = mat('frame', (.035, .038, .040), .5)
    M['chrome'] = mat('chrome', (.72, .71, .69), .09, 1); M['enamel'] = mat('enamel', (.030, .052, .046), .16, coat=.6); M['enamelw'] = mat('enamelw', (.85, .84, .80), .25)
    M['leather'] = mat('leather', (.20, .075, .028), .48); noise_mix(M['leather'], (.14, .05, .018), (.26, .10, .04), 6, 6); M['white'] = mat('white', (.80, .79, .76), .4); M['door'] = mat('door', (.10, .13, .12), .4, coat=.3)
    for i, c in enumerate([(.60, .012, .016), (.010, .070, .42), (.72, .40, .010), (.012, .23, .075), (.62, .62, .60), (.028, .028, .030)]): M[f'p{i}'] = mat(f'p{i}', c, .42)
    M['leaf'] = mat('leaf', (.07, .13, .035), .7); noise_mix(M['leaf'], (.028, .060, .018), (.17, .24, .075), 2.2, 9, .75, lo=.40, hi=.62); M['dial'] = mat('dial', (.86, .84, .78), .35); M['cloth'] = mat('cloth', (.5, .48, .44), .9)
    return M

def wood(name, c1, c2, c3, plank=.1, axis='y', coat=.3):
    """Dielen: plank = Breite quer zur Faser; Faser läuft entlang axis"""
    m = mat(name, c1, .36, coat=coat, coat_rough=.13); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sp.inputs[0])
    A = {'x': 0, 'y': 1, 'z': 2}[axis]; Q = {'x': 1, 'y': 0, 'z': 1}[axis]
    def math_(op, a, bv=None):
        k = n.new('ShaderNodeMath'); k.operation = op
        for i, q in enumerate((a, bv)):
            if q is None: continue
            if isinstance(q, (int, float)): k.inputs[i].default_value = q
            else: l.new(q, k.inputs[i])
        return k.outputs[0]
    q = math_('DIVIDE', sp.outputs[Q], plank); idx = math_('FLOOR', q); fr = math_('FRACT', q)
    wn = n.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '1D'; l.new(idx, wn.inputs['W']); rnd = wn.outputs['Value']
    ln = math_('DIVIDE', math_('ADD', sp.outputs[A], math_('MULTIPLY', rnd, 7.0)), 1.9); idy = math_('FLOOR', ln); fy = math_('FRACT', ln)
    wn2 = n.new('ShaderNodeTexWhiteNoise'); wn2.noise_dimensions = '2D'; cb0 = n.new('ShaderNodeCombineXYZ'); l.new(idx, cb0.inputs[0]); l.new(idy, cb0.inputs[1]); l.new(cb0.outputs[0], wn2.inputs['Vector']); r2 = wn2.outputs['Value']
    cb = n.new('ShaderNodeCombineXYZ'); l.new(math_('MULTIPLY', sp.outputs[Q], 1.0), cb.inputs[0]); l.new(math_('MULTIPLY', sp.outputs[A], .055), cb.inputs[1]); l.new(math_('MULTIPLY', r2, 31.0), cb.inputs[2])
    n1 = n.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 26; n1.inputs['Detail'].default_value = 7; n1.inputs['Roughness'].default_value = .62; n1.inputs['Distortion'].default_value = .9; l.new(cb.outputs[0], n1.inputs['Vector'])
    n2_ = n.new('ShaderNodeTexNoise'); n2_.inputs['Scale'].default_value = 190; n2_.inputs['Detail'].default_value = 3; l.new(cb.outputs[0], n2_.inputs['Vector'])
    rp = n.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .30; e[0].color = (*c3, 1); e[1].position = .72; e[1].color = (*c2, 1); k = e.new(.47); k.color = (*c1, 1); l.new(n1.outputs[0], rp.inputs[0])
    hs = n.new('ShaderNodeHueSaturation'); l.new(rp.outputs[0], hs.inputs['Color']); mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .62; mr.inputs[4].default_value = 1.30; l.new(r2, mr.inputs[0]); l.new(mr.outputs[0], hs.inputs['Value'])
    mr2 = n.new('ShaderNodeMapRange'); mr2.inputs[3].default_value = .485; mr2.inputs[4].default_value = .512; l.new(rnd, mr2.inputs[0]); l.new(mr2.outputs[0], hs.inputs['Hue'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .35; l.new(hs.outputs[0], mx.inputs[6]); l.new(n2_.outputs[0], mx.inputs[7])
    # Fugen
    ed = math_('MINIMUM', fr, math_('SUBTRACT', 1.0, fr)); j1 = math_('LESS_THAN', ed, .0011/plank); ey = math_('MINIMUM', fy, math_('SUBTRACT', 1.0, fy)); j2 = math_('LESS_THAN', ey, .0006); jn = math_('MAXIMUM', j1, j2)
    mj = n.new('ShaderNodeMix'); mj.data_type = 'RGBA'; l.new(jn, mj.inputs[0]); l.new(mx.outputs[2], mj.inputs[6]); mj.inputs[7].default_value = (c3[0]*.25, c3[1]*.25, c3[2]*.25, 1); l.new(mj.outputs[2], b.inputs['Base Color'])
    mr3 = n.new('ShaderNodeMapRange'); mr3.inputs[1].default_value = .3; mr3.inputs[2].default_value = .7; mr3.inputs[3].default_value = .46; mr3.inputs[4].default_value = .28; l.new(n1.outputs[0], mr3.inputs[0]); l.new(mr3.outputs[0], b.inputs['Roughness'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .0012; l.new(math_('SUBTRACT', n1.outputs[0], math_('MULTIPLY', jn, 3.0)), bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    return m

def arch_wall(M, y0, y1, xs, inner):
    """Wand mit Rundbogenfenstern zwischen y0 (innen) und y1 (außen)"""
    V, F = [], []
    def quad(a, b, c, d): k = len(V); V.extend((a, b, c, d)); F.append((k, k+1, k+2, k+3))
    r = WW/2; N = 28; top = HZ+.6; edges = [HX0-.3] + [(xs[i]+xs[i+1])/2 for i in range(len(xs)-1)] + [HX1+.3]
    for i, xc in enumerate(xs):
        a, b = edges[i], edges[i+1]; L, R = xc-r, xc+r
        for y in (y0, y1):
            quad((a, y, ZF), (L, y, ZF), (L, y, SPR), (a, y, SPR)); quad((R, y, ZF), (b, y, ZF), (b, y, SPR), (R, y, SPR)); quad((L, y, ZF), (R, y, ZF), (R, y, SILL), (L, y, SILL))
            pts = [(xc-r*math.cos(math.pi*k/N), SPR+r*math.sin(math.pi*k/N)) for k in range(N+1)]
            quad((a, y, SPR), (L, y, SPR), (L, y, top), (a, y, top)); quad((R, y, SPR), (b, y, SPR), (b, y, top), (R, y, top))
            for k in range(N): p, q = pts[k], pts[k+1]; quad((p[0], y, p[1]), (q[0], y, q[1]), (q[0], y, top), (p[0], y, top))
        quad((L, y0, SILL), (R, y0, SILL), (R, y1, SILL), (L, y1, SILL)); quad((L, y0, SILL), (L, y1, SILL), (L, y1, SPR), (L, y0, SPR)); quad((R, y0, SILL), (R, y1, SILL), (R, y1, SPR), (R, y0, SPR))
        for k in range(N): p, q = pts[k], pts[k+1]; quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]))
    me = bpy.data.meshes.new('wall'); me.from_pydata(V, [], F); me.update(); me.materials.append(M['wall']); link(bpy.data.objects.new('wall', me))
    # Sprossen, Rahmen, Fensterbank
    s = 1 if y1 > y0 else -1; ym = y1-.10*s
    for xc in xs:
        L, R = xc-r, xc+r
        for k in range(5): x = L+(R-L)*k/4; w = .035 if k in (0, 2, 4) else .017; h = SPR+math.sqrt(max(0, r*r-(x-xc)**2)); box('mu', (x-w, ym-.03, SILL), (x+w, ym+.03, h), M['frame'])
        z = SILL
        while z < SPR+.01: w = .03 if abs(z-SILL) < .01 or abs(z-SPR) < .05 else .015; box('mh', (L, ym-.028, z-w), (R, ym+.028, z+w), M['frame']); z += (SPR-SILL)/5
        for rr in (r-.02, r*.5):
            pts = [(xc-rr*math.cos(math.pi*k/24), SPR+rr*math.sin(math.pi*k/24)) for k in range(25)]
            for p, q in zip(pts, pts[1:]): cyl('ma', (p[0], ym, p[1]), (q[0], ym, q[1]), .022, M['frame'], 6)
        for a in (.25, .5, .75): cyl('mr', (xc-r*.5*math.cos(math.pi*a), ym, SPR+r*.5*math.sin(math.pi*a)), (xc-r*math.cos(math.pi*a), ym, SPR+r*math.sin(math.pi*a)), .015, M['frame'], 6)
        box('sill', (L-.08, min(y0-.07*s, y1), SILL-.05), (R+.08, max(y0-.07*s, y1), SILL+.004), M['white'], .008)

def lamp(M, x, y, z, grp, power=1.0, drop=None, T=(1, .78, .53)):
    prof = [(0, .035, 0), (-.05, .045, 0), (-.09, .075, 0), (-.14, .16, 0), (-.20, .235, 0), (-.225, .255, 0), (-.232, .256, 0), (-.225, .247, 1), (-.20, .226, 1), (-.14, .150, 1), (-.10, .070, 1), (-.10, .001, 1)]
    o = lathe('shade', [(h, r, k) for h, r, k in prof], [M['enamel'], M['enamelw']], 48); o.rotation_euler = (0, -math.pi/2, 0); o.location = (x, y, z)
    cyl('cord', (x, y, z), (x, y, drop or HZ), .006, M['black'], 6); cyl('sock', (x, y, z-.005), (x, y, z+.09), .032, M['black'], 16)
    b = bpy.data.meshes.new('bulb'); import bmesh; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=.055); bm.to_mesh(b); bm.free(); b.materials.append(emit('bulb_'+grp+str(x)+str(y), T, 260*power, grp)); ob = link(bpy.data.objects.new('bulb', b)); ob.location = (x, y, z-.16); ob.visible_shadow = False
    light('lp', 'SPOT', (x, y, z-.17), 520*power, T, grp, target=(x, y, -1), spot=2.45, blend=.55, soft=.06)

def sprossenwand(M, x, y, w=.95, h=2.55, face='x'):
    for yy in (y, y+w): box('sw', (x, yy-.02, .0+ZF), (x+.12, yy+.02, h), M['wood2'], .004)
    for k in range(15): z = .12+ZF+k*(h-.18)/14; cyl('sp', (x+.085, y, z), (x+.085, y+w, z), .0175, M['wood2'], 12)

def plate_disc(name, x, R, t, m, steel, axis_loc=(0, 0), y=0, z=None):
    h = t/2
    prof = [(h-.002, .0256, 1), (h-.002, .037, 1), (h-.011, .040, 1), (h-.011, .086, 1), (h-.004, .089, 1), (h-.004, .095, 0), (h-.009, .097, 0), (h-.0125, .148, 0), (h-.002, .158, 0), (h, .162, 0), (h, R-.009, 0), (h-.003, R-.003, 0), (h-.009, R, 0), (-h+.009, R, 0), (-h+.003, R-.003, 0), (-h, R-.009, 0), (-h, .162, 0), (-h+.002, .158, 0), (-h+.0125, .148, 0), (-h+.009, .097, 0), (-h+.004, .095, 1), (-h+.004, .089, 1), (-h+.011, .086, 1), (-h+.011, .040, 1), (-h+.002, .037, 1), (-h+.002, .0256, 1), (h-.002, .0256, 1)]
    return lathe(name, prof, [m, steel], 160, loc=(x, y, R if z is None else z))

def barbell(M, stacks, x0=0):
    """Stange mittig bei x0; stacks: [(mat, dicke_m, radius_m)] je Seite"""
    z = .225
    cyl('shaft', (x0-.655, 0, z), (x0+.655, 0, z), .0142, M['chrome'], 40)
    for s in (1, -1):
        lathe('collar', [(0, .0142, 0), (.0, .033, 0), (.006, .038, 0), (.030, .038, 0), (.031, .025, 0), (.446, .025, 0), (.446, .0, 0)], [M['chrome']], 64, loc=(x0+s*.654, 0, z)).scale = (s, 1, 1)
        x = .685
        for m, t, R in stacks: plate_disc('pl', x0+s*(x+t/2), R, t, M[m], M['steel'], z=z); x += t+.0006

VIEW_ = 'heute'
def build(props=True, view='heute'):
    global VIEW_; VIEW_ = view
    M = mats()
    # Boden, Wände, Decke
    f = box('floor', (HX0-.3, HY0-.3, ZF-.2), (HX1+.3, HY1+.6, ZF), M['concrete'])
    for x in range(-12, 11, 4): box('jt', (x-.004, HY0, ZF-.01), (x+.004, HY1, ZF+.0008), M['black'])
    for y in (-6, -2.4, 3.2, 6.6): box('jt', (HX0, y-.004, ZF-.01), (HX1, y+.004, ZF+.0008), M['black'])
    arch_wall(M, HY1, HY1+.50, WX, 1); arch_wall(M, HY0, HY0-.50, WX, 1)
    box('wl', (HX0-.4, HY0, ZF), (HX0, HY1, HZ+3), M['plaster']); box('wr', (HX1, HY0, ZF), (HX1+.4, HY1, HZ+3), M['plaster'])
    # Sockelanstrich
    box('wa', (HX0, HY0, ZF), (HX0+.012, HY1, DADO), M['wains']); box('wb', (HX0, HY1-.012, ZF), (HX1, HY1, DADO), M['wains']); box('wc', (HX0, HY0, ZF), (HX1, HY0+.012, DADO), M['wains']); box('wd', (HX1-.012, HY0, ZF), (HX1, HY1, DADO), M['wains'])
    for a, b in (((HX0, HY0, DADO), (HX0+.03, HY1, DADO+.055)), ((HX0, HY1-.03, DADO), (HX1, HY1, DADO+.055))): box('rail', a, b, M['wood2'], .006)
    for a, b in (((HX0, HY0, ZF), (HX0+.02, HY1, ZF+.14)), ((HX0, HY1-.02, ZF), (HX1, HY1, ZF+.14))): box('base', a, b, M['black'])
    # Dach: Satteldach in y, Binder in x-Abständen
    ym = (HY0+HY1)/2; hw = (HY1-HY0)/2; rise = 2.2
    for s in (-1, 1):
        V = [(HX0-.4, ym, HZ+rise), (HX1+.4, ym, HZ+rise), (HX1+.4, ym+s*(hw+.6), HZ), (HX0-.4, ym+s*(hw+.6), HZ)]; me = bpy.data.meshes.new('roof'); me.from_pydata(V, [], [(0, 1, 2, 3)]); me.materials.append(M['roof']); link(bpy.data.objects.new('roof', me))
        for k in range(1, 6): t = k/6; y = ym+s*hw*t; z = HZ+rise*(1-t); box('pur', (HX0, y-.05, z-.20), (HX1, y+.05, z-.05), M['roof'])
    for x in [(WX[i]+WX[i+1])/2 for i in range(5)]:
        zb = HZ-.55; g = .045
        box('tb', (x-.05, HY0, zb-g), (x+.05, HY1, zb+g), M['truss'])
        for s in (-1, 1):
            p = [(ym+s*hw*t, HZ+rise*(1-t)-.22) for t in (0, .25, .5, .75, 1)]
            for a, b in zip(p, p[1:]): cyl('tt', (x, a[0], a[1]), (x, b[0], b[1]), .055, M['truss'], 8)
            for k, (yy, zz) in enumerate(p[:-1]):
                cyl('tv', (x, yy, zb), (x, yy, zz), .03, M['truss'], 8)
                cyl('td', (x, yy, zz), (x, p[k+1][0], zb), .024, M['truss'], 8)
        # Pilaster
        box('pil', (x-.40, HY1-.16, ZF), (x+.40, HY1, zb), M['wall'], .01); box('pilw', (x-.405, HY1-.17, ZF), (x+.405, HY1, DADO), M['wains']); box('pilr', (x-.42, HY1-.19, DADO), (x+.42, HY1, DADO+.055), M['wood2'], .006)
    # Plattform
    box('wo', (-.62, -1.35, -.05), (.62, 1.35, 0), M['wood']); 
    for s in (-1, 1): a, b = sorted((s*.622, s*1.52)); box('ru', (a, -1.35, -.05), (b, 1.35, 0), M['rubber'], .003)
    for a, b in (((-1.57, -1.40, ZF), (1.57, -1.352, .002)), ((-1.57, 1.352, ZF), (1.57, 1.40, .002)), ((-1.57, -1.40, ZF), (-1.522, 1.40, .002)), ((1.522, -1.40, ZF), (1.57, 1.40, .002))): box('fr', a, b, M['black'], .003)
    # Lampen: drei Gruppen, hinten nach vorn
    for x in WX:
        far = x < -6; lamp(M, x, 4.9, 4.05, 'lampA' if far else 'lampB', .9, 8.0); lamp(M, x, -.3, 4.05, 'lampA' if far else 'lampC' if x in (0.0, 3.6) else 'lampB', 1.0, 8.6); lamp(M, x, -5.4, 4.05, 'lampA' if far else 'lampB', .7, 8.2)
    if props: props_(M)
    return M

def props_(M):
    random.seed(4)
    # Sprossenwände links, Tür, Uhr
    for k in range(3): sprossenwand(M, HX0+.02, 5.1+k*1.0+.02)
    box('door', (HX0, -3.4, ZF), (HX0+.05, -1.5, 2.35), M['door'], .01); box('doorf', (HX0, -3.5, ZF), (HX0+.035, -1.4, 2.45), M['white'], .01)
    
    # Hantelbank an der Rückwand
    def rack(x, y):
        for sx in (0, 1.9): cyl('r', (x+sx, y, ZF), (x+sx, y+.25, 1.05), .03, M['black'], 10)
        for z in (.32, .66, 1.0):
            box('rs', (x-.05, y-.05+z*.22, z-.02), (x+1.95, y+.18+z*.22, z), M['black'])
            for k in range(8):
                r = .045+.012*(z < .5)+.006*(z < .8); xx = x+.12+k*.235; yy = y+.06+z*.22
                for d in (-.065, .065): cyl('db', (xx, yy+d-.032, z+r), (xx, yy+d+.032, z+r), r, M['black'], 6, False)
                cyl('dh', (xx, yy-.05, z+r), (xx, yy+.05, z+r), .014, M['steel'], 10)
    rack(-4.6, HY1-.85); rack(-8.2, HY1-.85)
    # Scheibenständer
    def tree(x, y, rot=0):
        cyl('t', (x, y, ZF), (x, y, 1.35), .035, M['black'], 12); box('tf', (x-.35, y-.3, ZF), (x+.35, y+.3, ZF+.04), M['black'], .01)
        for z, cs in ((.32, ('p0', 'p0')), (.80, ('p1', 'p2')), (1.18, ('p3',))):
            for s in (-1, 1):
                cyl('tp', (x, y, z), (x+s*.32, y, z), .024, M['steel'], 14); xx = x+s*.07
                for c in cs: R = .225 if z < 1 else .16; plate_disc('tpl', xx+s*.03, R, .055 if z < .5 else .04, M[c], M['steel'], y=y, z=z-.02); xx += s*.06
    kr = VIEW_ == 'kraft'
    if kr: tree(-4.35, 6.2); tree(3.95, 6.6)
    else: tree(-2.15, 6.9); tree(2.5, 7.0)
    # Kniebeugenständer hinten rechts
    def squat(x, y):
        for sx in (0, 1.15):
            for sy in (0, 1.1): box('sq', (x+sx-.035, y+sy-.035, ZF), (x+sx+.035, y+sy+.035, 2.45), M['black'], .004)
            box('sq', (x+sx-.035, y, 2.38), (x+sx+.035, y+1.1, 2.45), M['black'], .004); box('sq', (x+sx-.035, y, ZF), (x+sx+.035, y+1.1, ZF+.07), M['black'], .004)
        for sy in (0, 1.1): box('sq', (x, y+sy-.035, 2.38), (x+1.15, y+sy+.035, 2.45), M['black'], .004)
        cyl('sb', (x-.52, y-.08, 1.35), (x+1.67, y-.08, 1.35), .0145, M['chrome'], 20)
        for s, xx in ((-1, x-.13), (1, x+1.28)):
            for k, c in enumerate(('p0', 'p1')): plate_disc('sqp', xx+s*(.03+k*.062), .225, .058, M[c], M['steel'], y=y-.08, z=1.35)
    squat(5.1 if kr else 4.6, 5.4)
    # Kasten, Medizinbälle, Kettlebells
    for k in range(5): w = .72-.05*k; box('ka', (-9.6-w, 5.4-.25, ZF+.17*k), (-9.6+w, 5.4+.25, ZF+.17*k+.165), M['wood2'], .006)
    box('kl', (-9.6-.52, 5.4-.24, ZF+.85), (-9.6+.52, 5.4+.24, ZF+1.0), M['leather'], .04)
    import bmesh
    for x, y, r in ((-5.9, 7.6, .17), (-5.52, 7.75, .15), (-5.7, 7.3, .13), (-1.35, 7.8, .17), (-1.0, 7.75, .14)):
        me = bpy.data.meshes.new('mb'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r); bm.to_mesh(me); bm.free(); me.materials.append(M['leather'])
        for p in me.polygons: p.use_smooth = True
        o = link(bpy.data.objects.new('mb', me)); o.location = (x, y, ZF+r)
    for k, x in enumerate((-3.75, -3.40, -3.05) if VIEW_ == 'kraft' else (-2.9, -2.55, -2.2)):
        r = .10+.012*k; me = bpy.data.meshes.new('kb'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=r); bm.to_mesh(me); bm.free(); me.materials.append(M['black'])
        for p in me.polygons: p.use_smooth = True
        o = link(bpy.data.objects.new('kb', me)); o.location = (x, 3.2, ZF+r*.95); bpy.ops.mesh.primitive_torus_add(location=(x, 3.2, ZF+r*2.05), rotation=(math.pi/2, 0, 0), major_radius=r*.62, minor_radius=.016); bpy.context.object.data.materials.append(M['black'])
    # Heizkörper unter den Fenstern
    for xc in (-10.8, 0.0, 3.6, 7.2):
        for k in range(22): box('hz', (xc-.99+k*.09, HY1-.15, .16), (xc-.99+k*.09+.062, HY1-.03, .92), M['white'], .012)
    # Bank
    box('bn', (-3.6, 5.9, .36), (-2.35, 6.2, .44), M['leather'], .02); 
    for x in (-3.45, -2.5): box('bl', (x-.03, 5.95, ZF), (x+.03, 6.15, .37), M['black'])

CLK = (-5.4, HY1-.16, 3.42, .40)
def clock(M):
    x, y, z, r = CLK
    prof = [(0, r+.045, 0), (.075, r+.045, 0), (.085, r+.035, 0), (.085, r+.012, 0), (.055, r+.004, 0), (.055, r, 1), (.055, .0001, 1)]
    o = lathe('clk', prof, [M['black'], M['dial']], 96); o.rotation_euler = (0, 0, -math.pi/2); o.location = (x, y, z)
    for k in range(60):
        a = k/60*math.tau; big = k % 5 == 0; L = .062 if big else .022; w = .015 if big else .005
        o = box('ct', (-w/2, -.0015, r-.02-L), (w/2, .0015, r-.02), M['black']); o.rotation_euler = (0, a, 0); o.location = (x, y-.057, z)

def rings(M, x=-.42, y=3.4, z=1.98, top=8.4):
    if VIEW_ == 'kraft': x = 0; M['wood2'] = wood('ringw', (.24, .13, .06), (.36, .21, .10), (.14, .07, .03), plank=9, axis='z', coat=.3); M['cloth'] = mat('cloth2', (.20, .19, .17), .9)
    for s in (-1, 1):
        xx = x+s*.25; bpy.ops.mesh.primitive_torus_add(location=(xx, y, z), rotation=(math.pi/2, 0, .25*s), major_radius=.105, minor_radius=.0165 if VIEW_ == 'kraft' else .014, major_segments=64, minor_segments=16)
        o = bpy.context.object; o.data.materials.append(M['wood2'])
        for p in o.data.polygons: p.use_smooth = True
        box('strap', (xx-.014, y-.002, z+.10), (xx+.014, y+.002, top), M['cloth'])

def windows_light(sky=(1, 1, 1), power=1.0, grp='sky', which='both'):
    for xc in WX:
        for y, s in ((HY1+.42, -1), (HY0-.42, 1)):
            if which == 'back' and s > 0: continue
            o = light('wl', 'AREA', (xc, y, (SILL+SPR+.8)/2), 170*power, sky, grp, size=WW*.96, size_y=SPR+.8-SILL, rot=(math.pi/2*s*-1 if s < 0 else math.pi/2, 0, 0)); o.rotation_euler = ((math.pi/2, 0, math.pi) if s < 0 else (math.pi/2, 0, 0)); o.visible_camera = False; o.visible_glossy = False

def world(day):
    w = bpy.context.scene.world; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2], r.inputs[0]); e = r.color_ramp.elements
    if day: e[0].position = 0; e[0].color = (1, .97, .92, 1); e[1].position = .55; e[1].color = (.52, .70, 1, 1); bg.inputs[1].default_value = 7.5
    else: e[0].position = 0; e[0].color = (.115, .165, .30, 1); e[1].position = .5; e[1].color = (.018, .036, .115, 1); bg.inputs[1].default_value = .55
    nt.links.new(r.outputs[0], bg.inputs[0]); w.cycles_visibility.diffuse = False; w['day'] = 1 if day else 0

def trees(M, seed=2):
    import bmesh; from mathutils import noise; random.seed(seed); ms = []
    for q in range(5):
        me = bpy.data.meshes.new('tr'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
        for v in bm.verts:
            c = v.co.copy(); n = noise.noise(c*1.4+Vector((q*7.1, 0, 0)))*.42+noise.noise(c*3.6+Vector((q, 5, 0)))*.24+noise.noise(c*9+Vector((0, q, 3)))*.13+noise.noise(c*21+Vector((0, q, 9)))*.07; v.co = c*(1+n)
        bm.to_mesh(me); bm.free(); me.materials.append(M['leaf']); ms.append(me)
    for k in range(46):
        x = random.uniform(-46, 30); y = HY1+random.uniform(8, 26); h = random.uniform(2.2, 4.6)*(1+(y-HY1)*.022); o = link(bpy.data.objects.new('tr', ms[k % 5])); o.location = (x, y, h*.42); o.scale = (h*.62, h*.62, h*.70); o.rotation_euler = (0, 0, k*1.7); o.visible_shadow = False  # der tiefe Sonnenstand soll nicht im Laub hängen bleiben
