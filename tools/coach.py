"""Rebuild the two 360° Mumbai EMU textures with Blender 4.3 and FFmpeg.

From the project root, run
    blender -b -t 8 --python-exit-code 1 --python tools/coach.py

For a small preview in a separate directory, set these environment variables
    WIDTH=640 SAMPLES=2 MODE=window COACH_OUT=preview blender -b --python-exit-code 1 --python tools/coach.py

Distances are metres. X is across the car, Y follows the line and Z is up.
The camera positions must agree with app.js and the projection in interior.js.
Windows and doorways are transparent. The runtime supplies exterior motion
and sliding door panels at Y = -6, 0 and 6 m.
"""
import os
from math import sin, cos, pi
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy

out = Path(os.environ.get('COACH_OUT', Path(__file__).resolve().parents[1] / 'dist')).resolve()
out.mkdir(parents=True, exist_ok=True)
mode = os.environ.get('MODE')
if mode and mode not in ('window', 'aisle'):
    raise ValueError('MODE must be window or aisle')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.environ.get('SAMPLES', '13'))
scene.cycles.use_denoising = False
scene.cycles.adaptive_threshold = 0.085
scene.cycles.max_bounces = 1
scene.cycles.glossy_bounces = 1
scene.cycles.diffuse_bounces = 0
scene.cycles.sample_clamp_indirect = 0.86
scene.cycles.sample_clamp_direct = 2.8
scene.cycles.blur_glossy = 0.8
scene.cycles.use_light_tree = True
scene.render.film_transparent = True
scene.render.resolution_x = int(os.environ.get('WIDTH', '2880'))
scene.render.resolution_y = scene.render.resolution_x // 2
scene.render.resolution_percentage = 100
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.compression = 15
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -0.1
scene.world = bpy.data.worlds.new('Sky')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get('Background')
sky.inputs['Color'].default_value = (0.8, 0.89, 1, 1)
sky.inputs['Strength'].default_value = 0.76

def material(name, c, metal=0, roughness=0.37, noise=None, em=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = roughness
    if not em:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = 0.21 if metal < 0.5 else 0.08
        m.cycles.emission_sampling = 'NONE'
    if em:
        m.cycles.emission_sampling = 'NONE'
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = em
    if noise:
        scale, rough = noise
        nodes = m.node_tree.nodes
        link = m.node_tree.links.new
        n = nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 2.4
        coord = nodes.new('ShaderNodeTexCoord')
        link(coord.outputs['Object'], n.inputs['Vector'])
        ramp = nodes.new('ShaderNodeValToRGB')
        colors = ramp.color_ramp.elements
        colors[0].color = (*[i * 0.56 for i in c], 1)
        colors[1].color = (*[i * 1.55 for i in c], 1)
        link(n.outputs[0], ramp.inputs[0])
        link(ramp.outputs[0], b.inputs['Base Color'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = rough
        bump.inputs['Distance'].default_value = 0.008
        link(n.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], b.inputs['Normal'])
    return m
inox = material('Stainless Steel', (0.64, 0.62, 0.58), 0.9, 0.22)
brass = material('Latch', (0.53, 0.4, 0.25), 0.93, 0.35)
steel = material('Plate', (0.5, 0.48, 0.47), 0.77, 0.33, (35, 0.12))
dark = material('Oxide', (0.11, 0.115, 0.11), 0.7, 0.35)
screw = material('Nut', (0.33, 0.32, 0.3), 0.8, 0.25)
seat = material('Vinyl', (0.014, 0.077, 0.25), 0, 0.34, (195, 0.19))
seat2 = material('Piping', (0.013, 0.046, 0.12), 0, 0.28)
wall = material('Aged enamel', (0.7, 0.663, 0.56), 0.12, 0.43, (12, 0.036))
white = material('White', (0.93, 0.921, 0.89))
floor = material('Grey floor', (0.24, 0.239, 0.235), 0.5, 0.33, (155, 0.24))
rubber = material('Rubber', (0.015, 0.018, 0.019), 0, 0.65)
light = material('Lamp', (0.82, 0.884, 0.97), 0, 0.35, None, 4.8)
maroon = material('Line', (0.48, 0.018, 0.08))
navy = material('Cobalt', (0.007, 0.053, 0.19))
glass = material('Glass', (0.07, 0.095, 0.1), 0.38, 0.16)
black = material('Black', (0.008, 0.008, 0.008))
amber = material('LED', (1, 0.288, 0.02), 0, 0.41, None, 2)

# Group each material and bevel radius into a single mesh.
V = {}
F = {}
curves = {}

def mesh(mat, r):
    return (V.setdefault((mat, r), []), F.setdefault((mat, r), []))

def box(x, y, z, d, w, h, m, r=0):
    v, f = mesh(m, r)
    i = len(v)
    for t in [-1, 1]:
        for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
            v.append((x + a * d / 2, y + b * w / 2, z + t * h / 2))
    for j in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
        f.append(tuple((i + k for k in j)))

def tube(m, r, points, closed=False):
    if (m, r) not in curves:
        d = bpy.data.curves.new('Rail', 'CURVE')
        d.dimensions = '3D'
        d.bevel_depth = r
        d.bevel_resolution = 2
        d.use_fill_caps = True
        d.materials.append(m)
        ob = bpy.data.objects.new('Rail', d)
        scene.collection.objects.link(ob)
        curves[m, r] = d
    s = curves[m, r].splines.new('POLY')
    s.points.add(len(points) - 1)
    s.use_cyclic_u = closed
    s.points.foreach_set('co', [vv for pt in points for vv in (*pt, 1)])

def bar(m, r, a, b):
    tube(m, r, [a, b])

def ring(m, r, c, rad, n=28, axis=2, scale=1):
    L = []
    for i in range(n):
        a = i * 2 * pi / n
        u = cos(a) * rad
        v = sin(a) * rad * scale
        L.append((u, v, 0) if axis == 2 else (u, 0, v) if axis == 1 else (0, u, v))
    tube(m, r, [tuple((c[k] + pt[k] for k in range(3))) for pt in L], True)

def arc(x, y, z, r, a, b):
    return [(x + r * cos(a + (b - a) * i / 8), y, z + r * sin(a + (b - a) * i / 8)) for i in range(9)]

def label(t, x, y, z, sz, m, side=None):
    c = bpy.data.curves.new('Stencil', 'FONT')
    c.body = t
    c.size = sz
    c.align_x = 'CENTER'
    c.align_y = 'CENTER'
    c.materials.append(m)
    o = bpy.data.objects.new('Stencil', c)
    scene.collection.objects.link(o)
    o.location = (x, y, z)
    o.rotation_euler = (pi / 2, 0, side * pi / 2 if side is not None else 0)

def lamp(x, y, z, d, w, power, color):
    l = bpy.data.lights.new('fluorescent', 'AREA')
    l.energy = power
    l.color = color
    l.shape = 'RECTANGLE'
    l.size = d
    l.size_y = w
    o = bpy.data.objects.new('tube', l)
    scene.collection.objects.link(o)
    o.location = (x, y, z)

# Four seating bays per side, between three doorways.
box(0, 0, -0.038, 3.2, 21.8, 0.076, floor)
box(0, 0, 2.688, 3.15, 21.8, 0.08, wall)
for side in [-1, 1]:
    x = side * 1.54

    # Keep sidewall openings clear for the moving doors.
    for a, b in [(-10.8, -6.85), (-5.15, -0.85), (0.85, 5.15), (6.85, 10.8)]:
        mid = (a + b) / 2
        span = b - a
        box(x, mid, 0.408, 0.09, span, 0.816, wall)
        box(x, mid, 2.296, 0.09, span, 0.72, wall)
        box(side * 1.485, mid, 0.092, 0.06, span, 0.17, steel, 0.014)
        box(side * 1.481, mid, 0.806, 0.076, span, 0.044, inox, 0.014)
        for start, stop in [(a, mid), (mid, b)]:
            center = (start + stop) / 2
            wide = stop - start
            for j in [-1, 1]:
                box(x, center + j * (wide / 2 - 0.107), 1.36, 0.1, 0.214, 1.22, wall)
                box(side * 1.514, center + j * (wide / 2 - 0.224), 1.376, 0.055, 0.041, 1.19, rubber, 0.013)
                box(side * 1.468, center + j * (wide / 2 - 0.19), 1.367, 0.046, 0.043, 1.174, steel, 0.008)
            for h in [0.865, 1.913]:
                box(x, center, h, 0.082, wide - 0.42, 0.085, rubber, 0.02)
                box(side * 1.486, center, h, 0.055, wide - 0.396, 0.067, inox, 0.018)
            box(x, center, 1.846, 0.076, wide - 0.45, 0.09, steel, 0.009)
            for k in range(8):
                y = 0.964 + k * 0.116
                bar(inox, 0.013, (side * 1.49, start + 0.211, y), (side * 1.49, stop - 0.211, y))
            box(side * 1.478, center, 2.298, 0.02, 1.28, 0.18, white, 0.005)
            box(side * 1.467, center, 2.376, 0.008, 1.28, 0.024, navy)
            box(side * 1.467, center, 2.255, 0.008, 1.204, 0.014, maroon)
            for j in range(16):
                box(side * 1.462, center - 0.555 + 0.074 * j, 2.255, 0.005, 0.012, 0.026, navy)
            label('WESTERN RAILWAY     |     MUMBAI CENTRAL  -  VIRAR', side * 1.462, center, 2.325, 0.04, navy, -side)
        for k in range(10):
            bar(inox, 0.01, (side * (0.91 + k * 0.062), a, 2.08), (side * (0.91 + k * 0.062), b, 2.08))
        for z in [2.08, 2.196]:
            bar(inox, 0.019, (side * 0.91, a, z), (side * 0.91, b, z))
        for y in [a, mid, b]:
            tube(inox, 0.015, [(side * 1.46, y, 2.43), (side * 0.911, y, 2.19), (side * 0.911, y, 2.08), (side * 1.46, y, 2.08)])

        # Paired facing vinyl benches.
        for y0, y1 in [(a + 0.32, mid - 0.068), (mid + 0.068, b - 0.32)]:
            for y, direction in [(y0, 1), (y1, -1)]:
                cx = side * 0.927
                box(cx, y + direction * 0.238, 0.401, 1.091, 0.5, 0.082, steel, 0.032)
                box(cx, y + direction * 0.241, 0.483, 1.077, 0.497, 0.103, seat, 0.041)
                box(cx, y + direction * 0.266, 0.465, 1.08, 0.46, 0.012, seat2, 0.005)
                box(cx, y, 0.792, 1.092, 0.072, 0.64, steel, 0.032)
                box(cx, y + direction * 0.07, 0.863, 1.05, 0.092, 0.444, seat, 0.038)
                for xx in [side * 0.422, side * 1.43]:
                    tube(inox, 0.018, [(xx, y + 0.39 * direction, 0.028), (xx, y + 0.39 * direction, 0.404), (xx, y, 0.404), (xx, y, 0.028)])
                    for zz in [0.16, 0.415]:
                        bar(dark, 0.013, (xx, y + 0.393 * direction, zz), (xx, y, zz))
                    box(xx, y + 0.39 * direction, 0.027, 0.094, 0.095, 0.05, dark, 0.013)
                pts = [(0.38, y + 0.42 * direction, 0.45), (0.38, y, 0.45)] + arc(0.48, y, 1.057, 0.1, pi, pi / 2) + arc(1.382, y, 1.057, 0.1, pi / 2, 0) + [(1.482, y, 0.45)]
                tube(inox, 0.021, [(side * xx, yy, zz) for xx, yy, zz in pts])
                for zz in [0.61, 1.053]:
                    for xx in [0.425, 0.745, 1.115, 1.42]:
                        bar(screw, 0.009, (side * xx, y - 0.043, zz), (side * xx, y + 0.043, zz))
        for yy, d in [(a, 1), (b, -1)]:
            y = yy + d * 0.194
            pts = [(0.43, y, 0.025), (0.43, y, 1.06)] + arc(0.71, y, 1.98, 0.28, pi, pi / 2) + [(1.47, y, 2.26)]
            tube(inox, 0.021, [(side * xx, yy, zz) for xx, yy, zz in pts])
            box(side * 0.948, y, 0.588, 1.034, 0.05, 1.09, steel, 0.022)
            for row in range(11):
                z = 1.15 + 0.095 * row
                bar(inox, 0.013, (side * (0.43 + max(0, z - 1.98) * 0.34), y, z), (side * 1.477, y, z))
            bar(inox, 0.016, (side * 0.68, y, 2.26), (side * 0.68, y, 2.648))
            for zz in [0.097, 1.092]:
                for xx in [0.49, 0.93, 1.41]:
                    bar(screw, 0.009, (side * xx, y - 0.028, zz), (side * xx, y + 0.028, zz))

    # Door frames, grips, identification and anti-slip thresholds.
    for y in [-6, 0, 6]:
        box(side * 1.535, y, 2.44, 0.13, 1.706, 0.43, wall)
        box(side * 1.469, y, 2.28, 0.081, 1.74, 0.124, steel, 0.012)
        for d in [-1, 1]:
            box(side * 1.5, y + d * 0.858, 1.15, 0.15, 0.09, 2.3, steel, 0.016)
            bar(inox, 0.018, (side * 1.388, y + d * 0.831, 0.095), (side * 1.388, y + d * 0.831, 2.263))
            for zz in [0.137, 0.89, 2.19]:
                bar(steel, 0.019, (side * 1.388, y + d * 0.831, zz), (side * 1.5, y + d * 0.831, zz))
        box(side * 1.405, y, 0.013, 0.35, 1.7, 0.026, steel, 0.006)
        for j in range(4):
            box(side * (1.27 + 0.055 * j), y, 0.027, 0.014, 1.63, 0.009, rubber, 0.003)
        box(side * 1.46, y, 2.424, 0.012, 1.416, 0.118, navy)
        label('WESTERN RAILWAY     •     II     •     6089 C', side * 1.446, y, 2.424, 0.071, white, -side)
    for x1 in [0.3, 1.1]:
        box(side * x1, 0, 2.635, 0.046, 21.5, 0.041, steel, 0.008)
    for yy in range(-9, 10, 3):
        box(side * 0.696, yy, 2.614, 0.26, 2.42, 0.073, steel, 0.016)
        box(side * 0.696, yy, 2.588, 0.196, 2.34, 0.082, light, 0.038)
        if yy == 0:
            lamp(side * 0.696, yy, 2.503, 0.54, 9.35, 149, (1, 0.962, 0.903))

    # Longitudinal bars with hanging metal grips.
    for x1 in [0.235, 0.84]:
        bar(inox, 0.017, (x1 * side, -10.65, 2.345), (x1 * side, 10.65, 2.345))
        for j in range(-26, 27):
            y = j * 0.393 + 0.168
            if x1 > 0.8 and abs(y - round(y / 6) * 6) > 1.03:
                continue
            xx = side * x1
            ring(dark, 0.009, (xx, y, 2.34), 0.023, 16, 1)
            bar(inox, 0.011, (xx, y, 2.34), (xx, y, 2.237))
            ring(inox, 0.01, (xx, y, 2.17), 0.08, 24, 1, 0.826)
            box(xx, y, 2.103, 0.117, 0.025, 0.021, inox, 0.009)
        for y in range(-9, 10, 3):
            bar(inox, 0.012, (side * x1, y + 0.207, 2.345), (side * x1, y + 0.207, 2.643))

    # Ceiling fans with concentric safety cages.
    for yy in [-9, -3, 3, 9]:
        x = side * 0.445
        bar(steel, 0.083, (x, yy, 2.58), (x, yy, 2.42))
        bar(dark, 0.071, (x, yy, 2.42), (x, yy, 2.322))
        for zr, rad in [(2.444, 0.245), (2.412, 0.268), (2.312, 0.268), (2.296, 0.236), (2.282, 0.201), (2.268, 0.16), (2.254, 0.115), (2.24, 0.07)]:
            ring(dark, 0.004, (x, yy, zr), rad, 36)
        for j in range(17):
            a = 2 * pi * j / 17
            tube(dark, 0.003, [(x + 0.04 * cos(a), yy + 0.04 * sin(a), 2.24), (x + 0.266 * cos(a), yy + 0.266 * sin(a), 2.31), (x + 0.266 * cos(a), yy + 0.266 * sin(a), 2.418), (x + 0.08 * cos(a), yy + 0.08 * sin(a), 2.45)])
        for j in range(3):
            a = j * 2 * pi / 3
            bar(steel, 0.043, (x, yy, 2.365), (x + 0.194 * cos(a), yy + 0.194 * sin(a), 2.365))
    box(0, side * 10.826, 1.32, 3.12, 0.092, 2.65, steel)
    for k in [-1, 1]:
        box(k * 0.295, side * 10.751, 1.07, 0.583, 0.057, 2.14, wall, 0.012)
        box(k * 0.295, side * 10.719, 1.41, 0.44, 0.048, 0.866, glass, 0.023)
    box(0, side * 10.726, 2.343, 1.25, 0.13, 0.272, black, 0.038)
    label('VIRAR     SLOW', 0, side * 10.654, 2.343, 0.14, amber, 0 if side == 1 else 2)

# Finalize rounded metalwork and upholstery.
for (m, r), v in V.items():
    me = bpy.data.meshes.new(m.name)
    me.from_pydata(v, [], F[m, r])
    me.materials.append(m)
    ob = bpy.data.objects.new(m.name, me)
    scene.collection.objects.link(ob)
    if r:
        mod = ob.modifiers.new('Rounded', 'BEVEL')
        mod.width = r
        mod.segments = 4
        mod.harden_normals = True
        ob.modifiers.new('Weighted', 'WEIGHTED_NORMAL')
cam = bpy.data.cameras.new('WR')
cam.type = 'PANO'
cam.panorama_type = 'EQUIRECTANGULAR'
cam.clip_start = 0.015
o = bpy.data.objects.new('WR', cam)
scene.collection.objects.link(o)
scene.camera = o
o.rotation_euler = (pi / 2, 0, 0)

# Keep the original coverage mask through the colour denoising step.
filters = (
    '[0:v]split[p][b];[p]alphaextract[a];'
    '[b]format=yuv444p,nlmeans=s=9:p=5:r=11,unsharp=5:5:0.38:3:3:0,format=yuv420p[f];'
    '[f][a]alphamerge,format=yuva420p[out]'
)
with TemporaryDirectory(prefix='railpilot-coach-') as scratch:
    for name, eye in [('aisle', (0, 0, 1.76)), ('window', (-.78, 1.55, 1.28))]:
        if mode and mode != name:
            continue
        o.location = eye
        scene.render.filepath = str(Path(scratch) / (name + '.png'))
        bpy.ops.render.render(write_still=True)
        run([
            'ffmpeg', '-threads', '3', '-loglevel', 'error', '-y',
            '-filter_complex_threads', '3', '-i', scene.render.filepath,
            '-filter_complex', filters, '-map', '[out]', '-c:v', 'libwebp',
            '-q:v', '84', '-compression_level', '5', str(out / f'wr-{name}.webp')
        ], check=True)
