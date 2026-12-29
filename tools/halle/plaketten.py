"""Kleine Scheiben von vorn für Symbole, Kalender, Wochenpunkte: ein Bogen 9 x 2 (freigestellt), oben 9 Plaketten für Symbole, unten 9 mit Nabe.
  run.sh plaketten.py px=200 spp=96  ->  spr/scheiben.exr"""
import sys, math; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import bpy, numpy as np
from lib import *
arg = dict(a.split('=') for a in sys.argv[1:] if '=' in a); PX = int(arg.get('px', 200)); SPP = int(arg.get('spp', 96))
PAINT = [('c0', (.60, .008, .014)), ('c1', (.010, .080, .52)), ('c2', (.86, .47, .004)), ('c3', (.150, .045, .62)), ('c4', (.006, .235, .055)), ('c5', (.003, .24, .37)), ('c6', (.86, .120, .003)), ('c7', (.66, .032, .20)), ('cx', (.17, .185, .21))]
sc = reset(); sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
P = '/home/user/render/pano/heute_'; e = sum(load(f'{P}{n}.exr')*g for n, g in (('day_sky', .55), ('day_sun', .22), ('night_lampC', .55), ('night_lampB', .22))); e = np.minimum(e, 26); h_, w_ = e.shape[:2]
im = bpy.data.images.new('env', w_, h_, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; a_ = np.ones((h_, w_, 4), 'f'); a_[..., :3] = e[::-1]; im.pixels.foreach_set(a_.ravel()); im.update(); im.pack()
nt = sc.world.node_tree; t_ = nt.nodes.new('ShaderNodeTexEnvironment'); t_.image = im; c_ = nt.nodes.new('ShaderNodeTexCoord'); m_ = nt.nodes.new('ShaderNodeMapping'); m_.inputs['Rotation'].default_value = (math.radians(float(arg.get('rx', 62))), 0, math.radians(float(arg.get('rz', 0))))
nt.links.new(c_.outputs['Generated'], m_.inputs[0]); nt.links.new(m_.outputs[0], t_.inputs[0]); nt.links.new(t_.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = float(arg.get('amb', .55))
def rubber(k, c):
    m = mat('g_'+k, c, .38, spec=.45, coat=.55, coat_rough=.16); noise_mix(m, tuple(x*.80 for x in c), tuple(min(.95, x*1.12+.006) for x in c), 5, 7, .62, lo=.3, hi=.72); noise_mix(m, .28, .46, 9, 5, .6, 'Roughness')
    n, l, b = nodes(m); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 60; p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = .10; p.inputs['Distance'].default_value = .01; l.new(t.outputs[0], p.inputs['Height']); l.new(p.outputs[0], b.inputs['Normal']); return m
steel = mat('stahl', (.66, .66, .65), .22, 1, aniso=.86); noise_mix(steel, .20, .30, 14, 4, .6, 'Roughness'); n_, l_, b_ = nodes(steel); tg = n_.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'X'; l_.new(tg.outputs[0], b_.inputs['Tangent']); dark = mat('loch', (.006, .006, .007), .7)
def R(xc, rc, rr, a0, a1, i, n=7): return [(xc+rr*math.cos(math.radians(a0+(a1-a0)*k/n)), rc+rr*math.sin(math.radians(a0+(a1-a0)*k/n)), i) for k in range(n+1)]
# Profil: (x = Höhe Richtung Kamera, r). Einheit = Scheibenradius 1
def plate(k, m, hub, X, Y):
    p = [(-.2, .97, 0)] + R(.10, .925, .075, 90, 0, 0)[::1] + R(.10, .80, .075, 0, 0, 0, 1) + R(.115, .775, .06, 0, -80, 0)
    if hub: p += [(.045, .70, 0), (.040, .50, 0)] + R(.055, .47, .03, 180, 270, 0)[::-1][:0] + [(.075, .455, 0), (.085, .44, 1), (.092, .43, 1), (.094, .36, 1), (.088, .355, 1), (.088, .345, 1), (.094, .34, 1), (.096, .215, 1), (.112, .205, 1), (.118, .195, 1), (.118, .150, 1), (.108, .142, 1), (-.2, .140, 2), (-.2, 0, 2)]
    else: p += [(.040, .70, 0), (.036, .66, 0)] + [(.050, .635, 0), (.058, .61, 0), (.060, .58, 0), (.062, 0, 0)]
    o = lathe(f'{k}{hub}', p, [m, steel, dark], 200, 'X', (0, 0, 0)); o.rotation_euler = (0, -math.pi/2, 0); o.location = (X, Y, 0)
S = 2.16
for i, (k, c) in enumerate(PAINT+PAINT): plate(k, rubber(k, c) if i < 9 else bpy.data.materials['g_'+k], i >= 9, (i % 9-4)*S, (.5-i//9)*S)
# Licht: Lichtband oben links, warme Lampe, Gegenlicht unten; für jede Scheibe gleich, weil weit weg und groß
def sun(n, d, e, col, ang):
    l = bpy.data.lights.new(n, 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(ang); o = bpy.data.objects.new(n, l); sc.collection.objects.link(o); from mathutils import Vector; o.rotation_euler = (-Vector(d)).to_track_quat('-Z', 'Y').to_euler()
sun('key', (-.62, 1.0, .62), 5.2, (1, .94, .86), 9); sun('front', (-.25, .55, 1.5), 1.15, (1, .97, .94), 40); sun('kante', (.30, 1.0, .10), 3.0, (1, .92, .82), 8); sun('gegen', (.62, -1.0, .30), 1.0, (.62, .78, 1), 16)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 9*S; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x = 9*PX; sc.render.resolution_y = 2*PX; sc.render.resolution_percentage = 100
c = sc.cycles; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .008; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 5
s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'; sc.render.filepath = '/home/user/render/spr/scheiben.exr'; bpy.ops.render.render(write_still=True)
# Filmkurve wie in der App, freigestellt, als WebP
from PIL import Image
im = bpy.data.images.load('/home/user/render/spr/scheiben.exr'); im.colorspace_settings.name = 'Non-Color'; W, H = im.size; a = np.empty(W*H*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)[::-1]; al = np.clip(a[..., 3:4], 0, 1); x = np.maximum(a[..., :3]/np.maximum(al, 1e-4), 0)*float(arg.get('ex', .92))
x = np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0, 1)**(1/2.2); g = x@np.array([.2126, .7152, .0722]); x = np.clip(g[..., None]+(x-g[..., None])*1.06, 0, 1)
o = Image.fromarray((np.concatenate([x*(al > .002), al], -1)*255+.5).astype('uint8'), 'RGBA'); o.save('/home/user/render/spr/scheiben.png'); o.save('/home/user/render/spr/scheiben.webp', quality=int(arg.get('q', 84)), alpha_quality=90, method=6, exact=False)
import os; print('PLAKETTEN', o.size, os.path.getsize('/home/user/render/spr/scheiben.webp')//1024, 'KB')
