"""오늘의 모험가 — Blender 모델링 공용 도구.
모든 모델은 '고리 쌓기(rings)' 와 '머리카락 가닥(lock)' 두 가지로 만들고, 같은 재질 · 같은 빛 · 같은 윤곽선으로 굽는다.
단위: 주인공 키가 약 2. 앞은 -Y, 위는 +Z."""
import bpy, math, os, random
from mathutils import Vector, Matrix, Euler, noise

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
ELEV = 18  # 캐릭터를 내려다보는 각도
PX = 88  # 1 단위가 몇 픽셀인가


def rgb(h):
    """#rrggbb → 선형 색"""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def scene_setup(size=256, elev=ELEV, px=PX, target=0.95, samples=16):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.eevee.taa_render_samples = samples
    s.render.resolution_x = s.render.resolution_y = size
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    s.render.dither_intensity = 0
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.66, 0.8, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    s.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = size / px
    e = math.radians(elev)
    cam.location = Vector((0, -20 * math.cos(e), target + 20 * math.sin(e)))
    cam.rotation_euler = (math.pi / 2 - e, 0, 0)
    cam.data.clip_end = 60
    s.camera = cam
    sun(s, (50, 0, -38), 3.0, (1, 0.95, 0.86), 6)
    return s


def sun(s, rot, power, color, angle):
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.color, l.angle = power, color, math.radians(angle)
    o = bpy.data.objects.new("sun", l)
    o.rotation_euler = [math.radians(a) for a in rot]
    s.collection.objects.link(o)
    return o


# ───────────────── 재질 ─────────────────
_mats = {}


def toon(name="cloth", tex=None):
    """부드러운 애니메이션 채색: 그림자는 차가운 보라, 밝은 곳은 따뜻하게. 색은 꼭짓점 색에서 온다."""
    key = name + (tex or "")
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    em = n.new("ShaderNodeEmission")
    dif = n.new("ShaderNodeBsdfDiffuse")
    s2r = n.new("ShaderNodeShaderToRGB")
    ramp = n.new("ShaderNodeValToRGB")
    mul = n.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1
    col = n.new("ShaderNodeVertexColor"); col.layer_name = "col"
    dif.inputs[0].default_value = (0.8, 0.8, 0.8, 1)
    stops = {"cloth": [(0.0, "#8d7596"), (0.30, "#b9a0b0"), (0.52, "#e6dcdc"), (0.80, "#ffffff")],
             "skin": [(0.0, "#e0aca6"), (0.26, "#f2cabd"), (0.44, "#fff1ea"), (0.66, "#ffffff")],
             "hair": [(0.0, "#7d6584"), (0.32, "#ad8f97"), (0.52, "#e2d2cc"), (0.78, "#ffffff")],
             "metal": [(0.0, "#6b6f94"), (0.28, "#8d93b4"), (0.46, "#d2d6e6"), (0.62, "#ffffff")],
             "glow": [(0.0, "#ffffff"), (1.0, "#ffffff")],
             "leaf": [(0.0, "#5f6f96"), (0.30, "#8ea69a"), (0.55, "#dfe8c8"), (0.85, "#ffffff")],
             "jelly": [(0.0, "#a9b4cc"), (0.30, "#cbd8d2"), (0.55, "#f4f8e8"), (0.85, "#ffffff")]}[name]
    el = ramp.color_ramp.elements
    while len(el) < len(stops):
        el.new(0.5)
    for e, (p, c) in zip(el, stops):
        e.position = p
        e.color = (*rgb(c), 1)
    l.new(dif.outputs[0], s2r.inputs[0])
    l.new(s2r.outputs[0], ramp.inputs[0])
    base = col.outputs[0]
    # 수채화처럼 색이 조금씩 고르지 않게
    if name != "glow":
        nz = n.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 5; nz.inputs["Detail"].default_value = 3
        tc = n.new("ShaderNodeTexCoord"); l.new(tc.outputs["Object"], nz.inputs["Vector"])
        hs = n.new("ShaderNodeHueSaturation")
        mr = n.new("ShaderNodeMapRange"); mr.inputs[3].default_value, mr.inputs[4].default_value = (0.94, 1.06) if name == "skin" else (0.84, 1.14)
        mr.inputs[1].default_value, mr.inputs[2].default_value = 0.3, 0.7
        l.new(nz.outputs[0], mr.inputs[0]); l.new(mr.outputs[0], hs.inputs["Value"]); l.new(base, hs.inputs["Color"])
        base = hs.outputs[0]
    if tex:
        im = n.new("ShaderNodeTexImage"); im.name = "face"
        im.image = bpy.data.images.load(os.path.join(OUT, tex), check_existing=True); im.extension = "CLIP"
        uv = n.new("ShaderNodeUVMap"); uv.uv_map = "uv"; l.new(uv.outputs[0], im.inputs[0])
        mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"
        l.new(im.outputs[1], mx.inputs[0]); l.new(base, mx.inputs[6]); l.new(im.outputs[0], mx.inputs[7])
        base = mx.outputs[2]
    l.new(base, mul.inputs[6]); l.new(ramp.outputs[0], mul.inputs[7])
    last = mul.outputs[2]
    if name in ("metal", "hair", "jelly"):  # 윤기
        gl = n.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = {"metal": 0.28, "hair": 0.42, "jelly": 0.2}[name]
        g2 = n.new("ShaderNodeShaderToRGB"); r2 = n.new("ShaderNodeValToRGB")
        a, b = {"metal": (0.35, 0.7), "hair": (0.55, 1.0), "jelly": (0.6, 0.9)}[name]
        r2.color_ramp.elements[0].position, r2.color_ramp.elements[1].position = a, b
        k = {"metal": 0.8, "hair": 0.07, "jelly": 0.9}[name]
        r2.color_ramp.elements[1].color = (k, k, k * 0.94, 1)
        add = n.new("ShaderNodeMix"); add.data_type = "RGBA"; add.blend_type = "SCREEN"; add.inputs[0].default_value = 1
        l.new(gl.outputs[0], g2.inputs[0]); l.new(g2.outputs[0], r2.inputs[0]); l.new(last, add.inputs[6]); l.new(r2.outputs[0], add.inputs[7])
        last = add.outputs[2]
    l.new(last, em.inputs[0]); l.new(em.outputs[0], out.inputs[0])
    _mats[key] = m
    return m


def ink():
    """윤곽선: 바탕색을 어둡게 한 갈색 선 (뒤집은 껍질)"""
    if "ink" in _mats:
        return _mats["ink"]
    m = bpy.data.materials.new("ink"); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission")
    col = n.new("ShaderNodeVertexColor"); col.layer_name = "col"
    mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[0].default_value = 0.86; mx.inputs[7].default_value = (*rgb("#3a2024"), 1)
    geo = n.new("ShaderNodeNewGeometry"); tr = n.new("ShaderNodeBsdfTransparent"); ms = n.new("ShaderNodeMixShader")
    l.new(col.outputs[0], mx.inputs[6]); l.new(mx.outputs[2], em.inputs[0])
    l.new(geo.outputs["Backfacing"], ms.inputs[0]); l.new(em.outputs[0], ms.inputs[1]); l.new(tr.outputs[0], ms.inputs[2]); l.new(ms.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    m.use_backface_culling_shadow = True
    _mats["ink"] = m
    return m


LINE = 0.013


def finish(name, verts, faces, cols, mat="cloth", parent=None, loc=(0, 0, 0), rot=(0, 0, 0), line=None, tex=None, uv=None, layer=None, sub=0):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    at = me.color_attributes.new("col", "FLOAT_COLOR", "CORNER")
    for p in me.polygons:
        p.use_smooth = True
        c = cols[p.index] if isinstance(cols, list) else cols
        for li in p.loop_indices:
            v = me.loops[li].vertex_index
            cc = c(verts[v]) if callable(c) else c
            at.data[li].color = (*cc, 1)
    if uv:
        ul = me.uv_layers.new(name="uv")
        for lo in me.loops:
            ul.data[lo.index].uv = uv(verts[lo.vertex_index])
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(toon(mat, tex))
    me.materials.append(ink())
    if sub:
        o.modifiers.new("sub", "SUBSURF").render_levels = sub
        o.modifiers["sub"].levels = sub
    w = LINE if line is None else line
    if w:
        sm = o.modifiers.new("line", "SOLIDIFY")
        sm.thickness, sm.offset, sm.use_flip_normals, sm.material_offset, sm.use_rim = w, 1, True, 1, False
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    if parent:
        o.parent = parent
    o["layer"] = layer or CUR["layer"]
    return o


CUR = {"layer": "body"}


def catmull(P, k):
    """점 사이를 부드럽게 (k 등분)"""
    if k <= 1:
        return [list(p) for p in P], list(range(len(P) - 1))
    out, seg = [], []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(k):
            t = j / k
            out.append([0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)])
            seg.append(i)
    out.append(list(P[-1]))
    return out, seg


def rings(name, levels, color, seg=28, k=3, top=True, bottom=True, wob=None, sq=0.0, **kw):
    """levels: (z, 반지름x, 반지름y[, y 이동[, x 이동]]) 를 쌓은 몸. color: 한 색 또는 층마다 색 목록.
    wob(각도, 높이비율) → 반지름 배율, sq: 0 원 ~ 1 네모"""
    L = [(l + (0, 0, 0))[:5] for l in [tuple(x) for x in levels]]
    P, S = catmull(L, k)
    V, F, C = [], [], []
    many = isinstance(color, list)
    for i, (z, rx, ry, oy, ox) in enumerate(P):
        for j in range(seg):
            a = 2 * math.pi * j / seg
            c, s = math.cos(a), math.sin(a)
            if sq:
                q = (abs(c) ** (2 + 6 * sq) + abs(s) ** (2 + 6 * sq)) ** (-1 / (2 + 6 * sq))
                c, s = c * q, s * q
            f = wob(a, i / (len(P) - 1)) if wob else 1
            V.append(Vector((ox + rx * c * f, oy + ry * s * f, z)))
    up = P[-1][0] > P[0][0]
    for i in range(len(P) - 1):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            q = (a, b, b + seg, a + seg)
            F.append(q if up else q[::-1])
            C.append(color[min(S[i], len(color) - 1)] if many else color)
    for on, i, fl in ((bottom, 0, up), (top, len(P) - 1, not up)):
        if on:
            z, rx, ry, oy, ox = P[i]
            V.append(Vector((ox, oy, z)))
            for j in range(seg):
                t = (i * seg + j, i * seg + (j + 1) % seg, len(V) - 1)
                F.append(t[::-1] if fl else t)
                C.append((color[0] if i == 0 else color[-1]) if many else color)
    return finish(name, V, F, C, **kw)


def ball(name, r, color, n=9, seg=28, squash=None, **kw):
    """타원 공. squash(v) 로 모양을 바꾼다"""
    rx, ry, rz = r if isinstance(r, tuple) else (r, r, r)
    V, F = [Vector((0, 0, -rz))], []
    for i in range(1, n * 2):
        t = math.pi * i / (n * 2) - math.pi / 2
        for j in range(seg):
            a = 2 * math.pi * j / seg
            V.append(Vector((rx * math.cos(t) * math.cos(a), ry * math.cos(t) * math.sin(a), rz * math.sin(t))))
    V.append(Vector((0, 0, rz)))
    for j in range(seg):
        F.append((0, 1 + (j + 1) % seg, 1 + j))
        b = 1 + (n * 2 - 2) * seg
        F.append((b + j, b + (j + 1) % seg, len(V) - 1))
    for i in range(n * 2 - 2):
        for j in range(seg):
            a, b = 1 + i * seg + j, 1 + i * seg + (j + 1) % seg
            F.append((a, b, b + seg, a + seg))
    if squash:
        V = [Vector(squash(v)) for v in V]
    return finish(name, V, F, color, **kw)


def lock(name, pts, w, th, color, tip=None, out=(0, 0, 0), k=5, seg=10, **kw):
    """머리카락 · 뿔 · 잎 같은 가닥. pts 를 따라가며 폭 w, 두께 th (끝으로 갈수록 가늘게). out: 바깥쪽을 정하는 중심점"""
    P, _ = catmull([tuple(p) for p in pts], k)
    P = [Vector(p) for p in P]
    n = len(P)
    ws, _ = catmull([(x,) for x in w], max(1, (n - 1) // (len(w) - 1)))
    V, F, C = [], [], []
    tip = tip or color
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized()
        o = (p - Vector(out)).normalized()
        side = d.cross(o).normalized() if d.cross(o).length > 1e-4 else Vector((1, 0, 0))
        o = side.cross(d).normalized()
        ww = max(0.002, ws[min(len(ws) - 1, round(i * (len(ws) - 1) / (n - 1)))][0])
        tt = th * (ww / max(w)) ** 0.7
        for j in range(seg):
            a = 2 * math.pi * j / seg
            V.append(p + side * math.cos(a) * ww + o * math.sin(a) * tt)
    for i in range(n - 1):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            F.append((a, a + seg, b + seg, b))
            C.append(mix(color, tip, (i / (n - 1)) ** 1.5))
    F.append(tuple(range(seg)))
    C.append(color)
    F.append(tuple((n - 1) * seg + j for j in range(seg))[::-1])
    C.append(tip)
    o = finish(name, V, F, C, **kw)
    # 어느 쪽으로 감겨도 바깥을 보게 뒤집어 맞춘다
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def plate(name, outline, th, color, bev=0.3, edge=None, **kw):
    """납작한 판 (칼날 · 방패 · 휘장): outline 은 (x,z) 목록, 두께 th. 가운데가 볼록하다"""
    n = len(outline)
    cx, cz = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
    inn = [(cx + (x - cx) * (1 - bev), cz + (z - cz) * (1 - bev * 0.25)) for x, z in outline]
    V = [Vector((x, 0, z)) for x, z in outline] + [Vector((x, -th, z)) for x, z in inn] + [Vector((x, th, z)) for x, z in inn]
    F, C = [], []
    for i in range(n):
        j = (i + 1) % n
        F += [(i, j, n + j, n + i), (j, i, 2 * n + i, 2 * n + j)]
        C += [edge or color] * 2
    F += [tuple(range(n, 2 * n)), tuple(range(2 * n, 3 * n))[::-1]]
    C += [color] * 2
    o = finish(name, V, F, C, **kw)
    for p in o.data.polygons:
        p.use_smooth = False
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def joint(name, parent, loc):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.parent = parent
    return o


def show(layers):
    for o in bpy.context.scene.objects:
        if "layer" in o:
            o.hide_render = o["layer"] not in layers


def shot(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
