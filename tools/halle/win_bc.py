"""Flutlicht B und C zu einer Lage zusammenlegen (macht im Advent Platz für die Lichterkette): win_bc.py ordner faktorC"""
import sys, numpy as np, bpy
od = '/home/user/render/'+sys.argv[1]; k = float(sys.argv[2])
def lo(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels).copy(); bpy.data.images.remove(im); return a
b, c = lo(od+'/nacht-flutB.exr'), lo(od+'/nacht-flutC.exr'); b[..., :3] += c[..., :3]*k; h, w = b.shape[:2]
im = bpy.data.images.new('x', w, h, alpha=True, float_buffer=True); im.pixels.foreach_set(b.ravel()); s = bpy.context.scene.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGBA'; s.color_depth = '16'; s.exr_codec = 'ZIP'
im.file_format = 'OPEN_EXR'; im.filepath_raw = od+'/nacht-flutBC.exr'; im.save(); print('flutBC', w, h, float(b[..., :3].max()))
