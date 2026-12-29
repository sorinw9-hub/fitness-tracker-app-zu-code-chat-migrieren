"""Sonne durch ein Sprossenfenster in der Seitenwand auf eine Wand bei y=0 (gemeinsam für Uhr und Kreidetafel)"""
from lib import *
def sonne(az, el, fleck, X0=2.4, ang=.55, e=4., b=.022, pan=(.17, .23), rows=4, cols=4):
    a, h = math.radians(az), math.radians(el); d = Vector((-math.sin(a)*math.cos(h), math.cos(a)*math.cos(h), -math.sin(h)))
    o = light('sonne', 'SUN', (0, 0, 0), e, soft=math.radians(ang)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    X = -X0 if az < 0 else X0; t = (fleck[0]-X)/d[0]; cy, cz = -t*d[1], fleck[1]-t*d[2]; m = mat('gobo', (0, 0, 0), 1, spec=0); W, H = cols*pan[0], rows*pan[1]; L = []
    def bx(y0, y1, z0, z1): L.append(box('gobo', (X-.012, y0, z0), (X+.012, y1, z1), m))
    bx(cy-W/2-8, cy-W/2, cz-9, cz+9); bx(cy+W/2, cy+W/2+8, cz-9, cz+9); bx(cy-W/2, cy+W/2, cz-H/2-9, cz-H/2)
    for k in range(1, cols): y = cy-W/2+k*pan[0]; bx(y-b/2, y+b/2, cz-H/2, cz+H/2+W/2)
    for k in range(1, rows+1): z = cz-H/2+k*pan[1]; bx(cy-W/2, cy+W/2, z-b/2, z+b/2)
    N = 40; zz = cz+H/2; v, f = [], []
    for i in range(N+1): q = math.pi*i/N; c, s = math.cos(q), math.sin(q); v += [(X, cy+W/2*c, zz+W/2*s), (X, cy+9*c, zz+9*s)]
    for i in range(N): f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
    me = bpy.data.meshes.new('gobo'); me.from_pydata(v, [], f); me.update(); me.materials.append(m); L.append(link(bpy.data.objects.new('gobo', me)))
    for o in L: o.visible_camera = o.visible_diffuse = o.visible_glossy = False
