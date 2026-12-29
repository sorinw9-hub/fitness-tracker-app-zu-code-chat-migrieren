"""Was auf den Spinden liegt: Medizinball aus Leder, zwei alte Kugelhanteln, gerollte Handtücher"""
from lib import *
import numpy as np
def _netz(name, X, Y, Z, m, zu=True):
    nz, nx = X.shape; v = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nz*nx).reshape(nz, nx); a, b = i[:, :-1], i[:, 1:]; f = np.stack([a[:-1], b[:-1], b[1:], a[1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.update(); me.validate(); me.materials.append(m); me.shade_smooth(); return link(bpy.data.objects.new(name, me))
def _bump(m, *hs):
    n, l, b = nodes(m); pr = None
    for sc_, det, st, d, stretch in hs:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = det; tc = n.new('ShaderNodeTexCoord'); src = tc.outputs['Object']
        if stretch: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(src, mp.inputs[0]); src = mp.outputs[0]
        l.new(src, t.inputs['Vector']); q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = st; q.inputs['Distance'].default_value = d; l.new(t.outputs[0], q.inputs['Height'])
        if pr: l.new(pr.outputs[0], q.inputs['Normal'])
        pr = q
    l.new(pr.outputs[0], b.inputs['Normal'])
def ball(x, y, z, r):
    m = mat('leder', (.30, .135, .055), .46, spec=.5, coat=.18, coat_rough=.35); noise_mix(m, (.215, .085, .030), (.385, .185, .078), 14, 7, .62, lo=.30, hi=.72); _bump(m, (260, 4, .30, .0006, None), (60, 3, .22, .0010, None))
    n1, n2 = 520, 900; th = np.linspace(0, math.pi, n1)[:, None]; ph = np.linspace(0, math.tau, n2+1)[None]; th = np.repeat(th, n2+1, 1); ph = np.repeat(ph, n1, 0); G = 8
    kappe = .50; d1 = np.abs(((ph/math.tau*G+.5) % 1)-.5)*math.tau/G*np.sin(th)*r; d1 = np.where((th > kappe) & (th < math.pi-kappe), d1, 9); d2 = np.minimum(np.abs(th-kappe), np.abs(th-(math.pi-kappe)))*r; d = np.minimum(d1, d2)
    groove = -.0030*np.exp(-(d/.0014)**2)+.0009*np.exp(-((d-.0045)/.0028)**2)
    st1 = np.exp(-((d1-.0050)/.0009)**2)*np.clip(np.cos(th*r/.0072*math.tau)*2, 0, 1); st2 = np.exp(-((np.abs(d2)-.0050)/.0009)**2)*np.clip(np.cos(ph*math.sin(kappe)*r/.0072*math.tau)*2, 0, 1); bauch = .0011*np.sin(ph*3+1)*np.sin(th*2)
    R = r+groove+.0007*np.maximum(st1, st2)+bauch; o = _netz('ball', R*np.sin(th)*np.cos(ph), R*np.sin(th)*np.sin(ph), R*np.cos(th)*.985, m); o.rotation_euler = (math.radians(64), math.radians(22), math.radians(14)); o.location = (x, y, z+r*.985); return o
def kugelhantel(x, y, z, L, r, dreh_, kipp=0):
    m = mat('guss', (.020, .020, .021), .42, spec=.5, coat=.25, coat_rough=.25); noise_mix(m, (.014, .014, .015), (.055, .042, .034), 46, 6, .68, lo=.45, hi=.80); _bump(m, (380, 3, .25, .0005, None), (90, 3, .25, .0008, None))
    a = L/2-r; P = [(-a-r*math.cos(t), r*math.sin(t)) for t in np.linspace(.36, math.pi-.44, 40)]; P = [(P[0][0], 0.)]+P; g = .0135; u = [(-a+r*math.cos(.44)+.004*k, g+(r*math.sin(.44)-g)*math.exp(-k*1.1)) for k in range(1, 8)]; P += u; mitte = [(x_, g+.0028*math.cos(x_/(a-r*.6)*1.45)) for x_ in np.linspace(u[-1][0], 0, 14)[1:]]; P += mitte; P += [(-x_, q) for x_, q in reversed(P[:-1])]
    n = 140; an = np.linspace(0, math.tau, n+1)[None]; X = np.array([p[0] for p in P])[:, None]; R = np.array([p[1] for p in P])[:, None]; o = _netz('hantel', np.repeat(X, n+1, 1), R*np.cos(an), R*np.sin(an), m); e = o.modifiers.new('es', 'EDGE_SPLIT'); e.split_angle = math.radians(46); o.rotation_euler = (0, kipp, math.radians(dreh_)); o.location = (x, y, z+r); return o
def handtuch(x, y, z, R, L, w0, col, streif, seed=1):
    """Rolle: Spirale im Querschnitt, Achse fast zur Kamera"""
    m = mat('frottee', col, .95, spec=.1); n, l, b = nodes(m); at = n.new('ShaderNodeAttribute'); at.attribute_name = 'kante'; mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(at.outputs['Fac'], mx.inputs[0]); mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (*streif, 1); l.new(mx.outputs[2], b.inputs['Base Color']); b.inputs['Sheen Weight'].default_value = .5
    _bump(m, (900, 2, .8, .0011, None), (240, 3, .5, .0012, None))
    rng = np.random.default_rng(seed); W = 4.6; t = np.linspace(.35, W*math.tau, 1100); d = R/(W*math.tau); q = np.cumsum(rng.normal(0, 1, 1100)); q = np.convolve(q-q.mean(), np.hanning(90)/45, 'same'); rad = d*t*(1+.010*q/np.abs(q).max())+.0012*np.sin(t*1.7)
    ys = np.linspace(0, L, 60); rand = .004*np.sin(t*2.1+1)+.003*np.sin(t*5.3); T, Y = np.meshgrid(t, ys); RR = np.repeat(rad[None], 60, 0); dick = d*math.tau*.36; YY = Y+np.where(Y < L/2, 1, -1)*rand[None]*np.exp(-np.minimum(Y, L-Y)/.02)
    o = _netz('tuch', RR*np.cos(T), YY, RR*np.sin(T)*.94, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = dick*2; s.offset = 0; bv = o.modifiers.new('b', 'BEVEL'); bv.width = dick*.62; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(60)
    K = (np.exp(-((Y-.050)/.007)**8)+np.exp(-((Y-.068)/.0035)**8)); a = o.data.attributes.new('kante', 'FLOAT', 'POINT'); a.data.foreach_set('value', K.reshape(-1).astype('f')); o.rotation_euler = (0, 0, math.radians(w0)); o.location = (x, y, z+R*.94+dick*.8); return o
def oben(bau, z):
    if bau == 'breit':
        ball(-.375, .150, z, .0850); kugelhantel(-.172, .120, z, .205, .0390, 12)
    else:
        ball(-.300, .150, z, .0660); kugelhantel(-.112, .100, z, .175, .0330, 10); handtuch(.215, .050, z, .0500, .24, 15, (.80, .77, .69), (.46, .035, .030)); handtuch(.330, .070, z, .0480, .24, 9, (.80, .77, .69), (.030, .115, .30), 2)
