"""Putzwand-Material, gemeinsam für Uhr und Spinde"""
from lib import *
def putzwand():
    m = mat('putz', (.80, .77, .70), .86, spec=.25); n, l, b = nodes(m); tc = n.new('ShaderNodeTexCoord')
    def ns(sc_, det, st=None, rough=.55):
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = rough; src = tc.outputs['Object']
        if st: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; mp.inputs['Rotation'].default_value = (0, .5, 0); l.new(src, mp.inputs[0]); src = mp.outputs[0]
        l.new(src, t.inputs['Vector']); return t
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70; r.color_ramp.elements[0].color = (.735, .705, .640, 1); r.color_ramp.elements[1].color = (.825, .800, .738, 1); l.new(ns(3.2, 6).outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    pr = None
    for t, st, d in ((ns(5, 3, (1, 1, 3.2)), .55, .012), (ns(42, 5, None, .62), .40, .0022), (ns(420, 2), .22, .00035)):
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = st; bp.inputs['Distance'].default_value = d; l.new(t.outputs[0], bp.inputs['Height'])
        if pr: l.new(pr.outputs[0], bp.inputs['Normal'])
        pr = bp
    l.new(pr.outputs[0], b.inputs['Normal']); return m
