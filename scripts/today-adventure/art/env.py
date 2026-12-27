"""초보자의 숲 필드. 화면 오른쪽 = +X, 화면 위 = +Y 인 땅을 38도로 내려다본다. 타일 격자는 대각선(아이소메트릭)으로 놓인다.
blender -P env.py -- props | ground | data      (seed 고정: 언제 돌려도 같은 숲)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from kit import *
import numpy as np, json

ELEVG, PXG = 38, 80
W, H = 60.0, 97.4  # 4 × 4 장 (한 장 1200px)
SE, CE = math.sin(math.radians(ELEVG)), math.cos(math.radians(ELEVG))
rs = np.random.RandomState(7)


# ───────── 지형 함수 (numpy) ─────────
_tab = {}


def vnoise(x, y, scale, seed=0):
    r = _tab.setdefault(seed, None)
    if r is None:
        r = _tab[seed] = np.random.RandomState(1000 + seed).rand(256, 256)
    x, y = np.asarray(x) / scale + 57.3, np.asarray(y) / scale + 91.7
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    g = lambda a, b: r[a % 256, b % 256]
    return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy


def fbm(x, y, scale, seed=0):
    return vnoise(x, y, scale, seed) * .55 + vnoise(x, y, scale / 2.1, seed + 1) * .3 + vnoise(x, y, scale / 4.3, seed + 2) * .15


def curve(pts, n=240):
    P, _ = catmull([tuple(p) for p in pts], max(6, 48 // (len(pts) - 1)))
    return np.array(P)


PLAZA = (0.0, 0.0, 4.1)
CAMPS = [(-17, 29, 2.7), (17, 27, 2.7), (-16.5, -28, 2.7), (17.5, -30, 2.7)]  # 바깥 길에 있는 작은 쉼터 (x, y, 반지름)
PATHS, BRIDGES = [], []


def land(road, side, side2, river, bridge):
    """가운데 땅의 길과 물을 바깥까지 잇고, 쉼터 넷을 도는 바깥 길과 다리 둘을 더한다"""
    global ROAD, SIDE, SIDE2, RIVER
    a, b = road[0][0], road[-1][0]; river = sorted(river)
    ROAD = curve([(a - 1.5, -56), (a + 2, -43), (a - .5, -34), *road[1:-1], (b + .5, 34), (b - 2, 43), (b + 1.5, 56)])
    SIDE, SIDE2 = curve(side), curve(side2)
    RIVER = curve([(-34, river[0][1] + 1.5), *river, (34, river[-1][1] + 1.5)])
    BRIDGES[:] = [bridge]; PATHS[:] = []
    for s in (-1, 1):
        x = 17.0 * s; y = float(np.interp(x, RIVER[:, 0], RIVER[:, 1])); BRIDGES.append((x, y))
        mid = [(x, y + 3.6), (x, y), (x, y - 3.6)] + [(x, q[-1][1]) for q in (side, side2) if q[-1][0] * s > 16]
        top, low = [c[:2] for c in CAMPS if c[0] * s > 0]
        PATHS.append(curve([(b + .5, 34), (9 * s, 34.6), top, *sorted(mid, key=lambda p: -p[1]), low, (9 * s, -35.4), (a - .5, -34)]))


def dist(x, y, C):
    x, y = np.asarray(x, float), np.asarray(y, float)
    A, V = C[:-1], C[1:] - C[:-1]
    L = (V ** 2).sum(1)
    if x.size < 5000:  # 점 몇 개: 선분을 한꺼번에
        px, py = x[..., None] - A[:, 0], y[..., None] - A[:, 1]
        t = np.clip((px * V[:, 0] + py * V[:, 1]) / L, 0, 1)
        return np.hypot(px - V[:, 0] * t, py - V[:, 1] * t).min(-1)
    d = np.full(x.shape, 1e9)
    for a, v, l in zip(A, V, L):
        t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / l, 0, 1)
        d = np.minimum(d, np.hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t))
    return d


def fields(x, y):
    """길 · 광장 · 개울까지 거리 (음수면 안쪽)"""
    wob = (fbm(x, y, 1.3, 5) - .5) * .9
    road = np.minimum(np.minimum(dist(x, y, ROAD) - 1.05, dist(x, y, SIDE) - 0.8), dist(x, y, SIDE2) - 0.75)
    plaza = np.hypot(x, y) - PLAZA[2]
    if PATHS:
        for c in PATHS: road = np.minimum(road, dist(x, y, c) - .85)
        for a, b, r in CAMPS: plaza = np.minimum(plaza, np.hypot(np.asarray(x) - a, np.asarray(y) - b) - r)
    road = road + wob
    river = dist(x, y, RIVER) - 1.25 + wob * .7
    return road, plaza, river


land([(-3.5, -30), (-2.5, -22), (1.8, -15), (0.6, -8), (0, -3), (0, 3), (1.6, 8.5), (2.2, 13), (-1.5, 19), (-1, 30)], [(0, 0), (-5, 1.6), (-9, -1.0), (-17, -3.0)], [(0, 0), (4.5, 1.5), (8.0, 4.6)],
     [(-18, 17.5), (-11, 15.2), (-5.5, 11.6), (1.9, 10.8), (6.5, 8.2), (10, 4), (12.5, -3), (18, -8)], (1.9, 10.75))
AREA = W * H / 1620  # 처음 땅(30 × 54) 의 몇 배: 풀 · 꽃 · 소품 수에 곱한다


def bridges():
    """개울을 건너는 다리마다 나무 다리를 놓는다"""
    for x, y in BRIDGES:
        before = set(bpy.data.objects); bridge()
        for o in set(bpy.data.objects) - before: o.location += Vector((x, y, 0))


def rounds():
    """둥근 포석을 깔 광장들: (x, y, 줄 수)"""
    return [(0, 0, 8)] + [(x, y, 4) for x, y, _ in CAMPS if PATHS]


def edge(x, y):
    """빽빽한 숲 테두리면 0 보다 크다"""
    return max(abs(x) - W / 2 + 4.8, abs(y) - H / 2 + 5)


def wilds(P, r, free, center, ring, grove):
    """쉼터 넷을 꾸미고 들판 곳곳에 작은 숲을 심는다"""
    for k, (cx, cy, _) in enumerate(CAMPS):
        P.append((center[k], cx, cy))
        for i, t in enumerate(ring):
            a = math.pi / 4 + i * math.pi / 2; x, y = cx + math.cos(a) * 3.6, cy + math.sin(a) * 3.6
            if fields(np.array([x]), np.array([y]))[0][0] > .35: P.append((t, x, y))
    for k in range(16):
        cx, cy = r.uniform(-W / 2 + 7, W / 2 - 7), r.uniform(-H / 2 + 8, H / 2 - 8)
        for q in range(14):
            x, y = cx + r.gauss(0, 2.0), cy + r.gauss(0, 2.0)
            if edge(x, y) < 0 and math.hypot(x, y) > 8 and free(x, y, 1.7): P.append((r.choice(grove), x, y))


def height(x, y):
    _, _, rv = fields(x, y)
    return np.where(rv < .35, -.34 * np.clip((.35 - rv) / .7, 0, 1) ** 1.2, 0)


def blocked(x, y):
    """물 (다리는 지나감)"""
    _, _, rv = fields(np.array([x]), np.array([y]))
    onb = any(abs(x - a) < 1.05 and abs(y - b) < 2.6 for a, b in BRIDGES)
    return rv[0] < .12 and not onb


# ───────── 큰 메시를 한 번에 ─────────
def mass(name, V, F, C, mat, N=None):
    me = bpy.data.meshes.new(name)
    V, F, C = np.asarray(V, "f4"), np.asarray(F, "i4"), np.asarray(C, "f4")
    me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel())
    k = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, k, dtype="i4"))
    me.update(calc_edges=True)
    a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[C, np.ones(len(C))].astype("f4").ravel())
    if N is not None:
        n = me.attributes.new("nrm", "FLOAT_VECTOR", "POINT"); n.data.foreach_set("vector", np.asarray(N, "f4").ravel())
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o


def soft(name, ramp, normal="up", spec=False):
    """빛 방향만 받는 채색 재질. normal: up(땅 · 풀) / attr(나뭇잎 덩어리)"""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, em, dif, s2, rp = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeEmission"), n.new("ShaderNodeBsdfDiffuse"), n.new("ShaderNodeShaderToRGB"), n.new("ShaderNodeValToRGB")
    mul = n.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1
    col = n.new("ShaderNodeVertexColor"); col.layer_name = "col"
    dif.inputs[0].default_value = (.8, .8, .8, 1)
    if normal == "up":
        c = n.new("ShaderNodeCombineXYZ"); c.inputs[2].default_value = 1; l.new(c.outputs[0], dif.inputs["Normal"])
    elif normal == "attr":
        c = n.new("ShaderNodeAttribute"); c.attribute_name = "nrm"; l.new(c.outputs["Vector"], dif.inputs["Normal"])
    el = rp.color_ramp.elements
    while len(el) < len(ramp): el.new(.5)
    for e, (p, h) in zip(el, ramp): e.position = p; e.color = (*rgb(h), 1)
    l.new(dif.outputs[0], s2.inputs[0]); l.new(s2.outputs[0], rp.inputs[0]); l.new(col.outputs[0], mul.inputs[6]); l.new(rp.outputs[0], mul.inputs[7])
    l.new(mul.outputs[2], em.inputs[0]); l.new(em.outputs[0], out.inputs[0])
    return m


GROUND = lambda: soft("ground", [(0.0, "#6c7ea6"), (0.35, "#8fa3a8"), (0.62, "#f2f2e0"), (0.85, "#ffffff")])
LEAFM = lambda: soft("leafm", [(0.0, "#54709a"), (0.28, "#7fa39a"), (0.52, "#d6e6b4"), (0.85, "#ffffff")], "attr")


# ───────── 소품 ─────────
def box(n, x0, x1, y0, y1, z0, z1, col, mat="cloth", c2=None, line=None, rot=0, at=(0, 0)):
    R_ = Matrix.Rotation(math.radians(rot), 3, "Z")
    V = [R_ @ Vector(p) + Vector((*at, 0)) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    o = finish(n, V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], (lambda v: c2 if c2 and v.z < (z0 + z1) / 2 else col), mat=mat, line=line)
    for p in o.data.polygons: p.use_smooth = False
    return o


def foliage(blobs, n, size, lo, hi, seed=1, flat=.0, parent=None, warm=None):
    r = np.random.RandomState(seed)
    V, F, C, N = [], [], [], []
    vol = np.array([b[1][0] * b[1][1] + b[1][2] * b[1][0] for b in blobs]); vol = vol / vol.sum()
    lo, hi = np.array(rgb(lo)), np.array(rgb(hi))
    zs = [b[0][2] - b[1][2] for b in blobs] + [b[0][2] + b[1][2] for b in blobs]
    z0, z1 = min(zs), max(zs)
    ctr = np.mean([b[0] for b in blobs], axis=0)
    for (c, rad), p in zip(blobs, vol):
        c, rad = np.array(c), np.array(rad)
        ball("fill", tuple(rad * .86), lambda v, c=c: tuple(lo * .62 + (hi - lo) * .12 * (v.z > 0)), loc=tuple(c), mat="leaf", seg=20, n=8, line=0)
        m = int(n * p)
        d = r.normal(size=(m, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
        pos = c + d * rad * r.uniform(.84, 1.08, (m, 1))
        # 잎: 바깥을 보며 제각각 기운 마름모
        nn = d + r.normal(scale=.55, size=(m, 3)); nn /= np.linalg.norm(nn, axis=1)[:, None]
        t = np.cross(nn, r.normal(size=(m, 3))); t /= np.linalg.norm(t, axis=1)[:, None]
        b = np.cross(nn, t); s = size * r.uniform(.7, 1.35, (m, 1))
        base = len(V) and sum(len(v) for v in V)
        V.append(np.stack([pos - t * s, pos + b * s * .52, pos + t * s, pos - b * s * .52], 1).reshape(-1, 3))
        F.append(np.arange(m * 4).reshape(-1, 4) + (base or 0))
        h = np.clip((pos[:, 2:3] - z0) / (z1 - z0), 0, 1) * .75 + np.clip(d[:, 2:3], 0, 1) * .25 + r.normal(scale=.13, size=(m, 1))
        cc = lo + (hi - lo) * np.clip(h, 0, 1.12)
        if warm: 
            k = r.rand(m, 1) < .10; cc = np.where(k, np.array(rgb(warm)), cc)
        C.append(np.repeat(cc, 4, 0))
        g = (pos - ctr); g /= np.linalg.norm(g, axis=1)[:, None]
        q = d * .72 + g * .38; q /= np.linalg.norm(q, axis=1)[:, None]
        N.append(np.repeat(q, 4, 0))
    return mass("leaves", np.concatenate(V), np.concatenate(F), np.concatenate(C), LEAFM(), np.concatenate(N))


PLANK = ["#c99a63", "#855a3b"]  # 다리 나무 색 (지역마다 바꾼다)
LAMP = ["#4f6d78", "#8fb4b0", "#ffe9a0", "#ffcf52"]  # 가로등: 쇠 · 갓 · 유리 · 꼭대기
BARK, BARK2 = rgb("#9a6b48"), rgb("#5f3f33")


def trunk(h, r, bend=0.0, roots=5, c=BARK, c2=BARK2):
    rings("trunk", [(0, r * 1.7, r * 1.6), (h * .1, r * 1.2, r * 1.15), (h * .45, r, r, 0, bend * .4), (h, r * .62, r * .62, 0, bend)], lambda v: mix(c2, c, min(1, v.z / (h * .5))), seg=26, wob=lambda a, k: 1 + .09 * math.sin(a * 7 + k * 3) * (1 - k * .5))
    for i in range(roots):
        a = 2 * math.pi * i / roots + .5
        d = Vector((math.cos(a), math.sin(a), 0))
        lock("root", [d * r * .7 + Vector((0, 0, h * .16)), d * r * 1.7 + Vector((0, 0, h * .05)), d * r * 2.6 + Vector((0, 0, -.03))], [r * .5, r * .42, r * .1], r * .4, c2, parent=None, out=(0, 0, -1))


def branch(p0, p1, r):
    m = (Vector(p0) + Vector(p1)) / 2 + Vector((0, 0, -.08))
    lock("branch", [p0, m, p1], [r, r * .8, r * .5], r, BARK, out=(0, 0, 9))


def oak(seed=1, lo="#3f8a43", hi="#c2e468", s=1.0, blossom=False):
    trunk(1.7 * s, .21 * s, .1)
    branch((0, 0, 1.2 * s), (-.62 * s, -.1, 1.75 * s), .09 * s); branch((.05, 0, 1.3 * s), (.68 * s, -.05, 1.85 * s), .08 * s)
    B = [((0.05, 0, 2.75), (.92, .85, .74)), ((-.85, -.1, 2.2), (.68, .64, .54)), ((.90, -.05, 2.3), (.70, .66, .55)), ((.05, -.55, 2.12), (.74, .55, .50)), ((-.35, .3, 3.15), (.58, .55, .45)), ((.55, .15, 3.05), (.52, .5, .42)), ((0, .5, 2.3), (.75, .5, .5))]
    foliage([(tuple(q * s for q in c), tuple(q * s for q in r)) for c, r in B], int(5200 * s), .105, lo, hi, seed, warm="#fff0a8" if not blossom else "#fffaf4")


def pine(seed=1, s=1.0):
    trunk(1.0 * s, .15 * s, 0, 4)
    B = [((0, 0, (.95 + i * .55) * s), ((1.02 - i * .185) * s, (.98 - i * .18) * s, .40 * s)) for i in range(5)]
    foliage(B, int(4600 * s), .11, "#2f7058", "#a6d678", seed)


def bush(seed=1, col=("#3f8a43", "#b9e066"), fl=None):
    foliage([((-.24, 0, .26), (.36, .32, .28)), ((.24, .02, .30), (.38, .33, .32)), ((0, -.12, .20), (.36, .28, .22))], 900, .085, *col, seed)
    if fl:
        r = random.Random(seed)
        for i in range(11):
            a, e = r.uniform(-1.9, 1.9), r.uniform(.2, 1.2)
            p = Vector((math.sin(a) * math.cos(e) * .60, -math.cos(a) * math.cos(e) * .44, .22 + math.sin(e) * .42))
            blossom(p, rgb(fl), .062)


def blossom(p, col, r, up=.5):
    for i in range(5):
        a = 2 * math.pi * i / 5
        ball("petal", (r * .62, r * .62, r * .22), col, loc=p + Vector((math.cos(a) * r * .72, math.sin(a) * r * .72 * .8, math.sin(a) * r * .4)), seg=8, n=3, line=0, mat="leaf")
    ball("core", r * .36, rgb("#ffd95e"), loc=p + Vector((0, -.02, .03)), seg=8, n=3, line=0, mat="glow")


def rock(seed, s=(.5, .42, .36), moss=True):
    r = random.Random(seed)
    def cut(planes):
        def f(v):
            q = Vector((v.x / s[0], v.y / s[1], v.z / s[2]))
            for n, d in planes:
                k = q.dot(n) - d
                if k > 0: q -= n * k * .92
            if q.z < -.25: q.z = -.25
            return Vector((q.x * s[0], q.y * s[1], q.z * s[2]))
        return f
    P = []
    for i in range(13):
        n = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.1, 1))).normalized(); P.append((n, r.uniform(.70, .90)))
    A, B, M, M2 = rgb("#8f94a4"), rgb("#c9cbd0"), rgb("#6aa24a"), rgb("#a9d062")
    def col(v):
        t = v.z / s[2]
        c = mix(A, B, max(0, min(1, t * 1.1 + .1)))
        if moss and t > .52 + .16 * math.sin(v.x * 14 + seed) + .1 * math.sin(v.y * 19): c = mix(M, M2, min(1, t))
        return c
    ball("rock", s, col, squash=cut(P), loc=(0, 0, s[2] * .22), seg=40, n=16, line=.011)


def rocks(seed):
    rock(seed, (.55, .46, .50))
    for i, (x, y, k) in enumerate(((.55, -.16, .5), (-.46, -.24, .42))):
        rock(seed + 3 + i, (.5 * k, .42 * k, .36 * k), i == 0)
        bpy.context.scene.collection.objects[-1].location += Vector((x, y, 0))


def stump():
    rings("stump", [(0, .40, .38), (.08, .31, .30), (.30, .27, .26), (.33, .275, .265)], [BARK2, BARK, BARK], seg=30, top=False, wob=lambda a, k: 1 + .07 * math.sin(a * 6) * (1 - k * .6))
    rings("cut", [(.325, .27, .26), (.335, .20, .19), (.335, .13, .125), (.335, .05, .05)], [rgb("#e8c08a"), rgb("#cf9d66"), rgb("#ecc894")], seg=30, bottom=False, k=1)
    for x, y, r in ((.30, -.24, .085), (.40, -.10, .06), (.19, -.31, .055)):
        rings("ms", [(0, .03, .03), (.10, .025, .025)], rgb("#fff0dc"), loc=(x, y, .02), seg=10, line=.008)
        rings("mc", [(-.02, r * .8, r * .8), (.01, r, r), (.055, r * .6, r * .6), (.07, r * .2, r * .2)], rgb("#e8843c"), loc=(x, y, .12), seg=14, line=.008)


def fence(n=2):
    A, B = rgb("#b98a5a"), rgb("#7a5238")
    for i in range(n + 1):
        x = (i - n / 2) * .85
        rings("post", [(0, .065, .065), (.55, .06, .06), (.62, .045, .045), (.66, .01, .01)], [B, A, A], loc=(x * .7071, x * .7071, 0), seg=12)
    for z in (.22, .43):
        L = n * .85 / 2 + .10
        lock("rail", [(-L * .7071, -L * .7071, z), (0, 0, z + .015), (L * .7071, L * .7071, z)], [.05, .05, .05], .030, A, out=(0, 0, -9), seg=8)


def lantern():
    I, G = rgb(LAMP[0]), rgb(LAMP[1])
    rings("base", [(0, .17, .17), (.06, .17, .17), (.10, .10, .10), (.18, .055, .055), (1.55, .038, .038), (1.62, .055, .055)], I, seg=16, mat="metal")
    for s in (-1, 1):
        lock("arm", [(0, 0, 1.45), (.18 * s, 0, 1.66), (.38 * s, 0, 1.58), (.38 * s, 0, 1.46)], [.022, .024, .020, .014], .022, I, out=(0, 1, 1.4), mat="metal")
        x = .38 * s
        rings("glass", [(1.20, .055, .055), (1.27, .10, .10), (1.38, .105, .105), (1.42, .07, .07)], rgb(LAMP[2]), loc=(x, 0, 0), seg=8, k=1, mat="glow")
        rings("hood", [(1.38, .135, .135), (1.45, .07, .07), (1.50, .02, .02)], G, loc=(x, 0, 0), seg=8, k=1, mat="metal")
        rings("foot", [(1.17, .02, .02), (1.21, .07, .07)], G, loc=(x, 0, 0), seg=8, k=1, mat="metal")
    lock("finial", [(0, 0, 1.58), (0, 0, 1.72), (0, 0, 1.84)], [.03, .045, .004], .04, rgb(LAMP[3]), out=(0, 1, 1.7), mat="metal")


def sign():
    A, B = rgb("#c9995f"), rgb("#8a5c3a")
    rings("post", [(0, .075, .075), (.95, .06, .06), (1.0, .02, .02)], [B, A], seg=12)
    for z, x, sx in ((.80, .10, 1), (.56, -.08, -1)):
        o = plate("board", [(-.36, -.095), (.30, -.095), (.44, 0), (.30, .095), (-.36, .095)], .03, A, bev=.10, edge=B, loc=(x, -.09, z), rot=(0, 0, 0))
        if sx < 0: o.rotation_euler[2] = math.pi
        for k in range(3):
            lock("txt", [(-.22 + k * .14 + x, -.135, z + .02), (-.14 + k * .14 + x, -.135, z - .02)], [.012, .012], .006, B, out=(0, 9, z), line=0, mat="glow")
    foliage([((.16, .02, .06), (.18, .14, .10)), ((-.15, -.04, .05), (.15, .12, .08))], 160, .07, "#4f9a45", "#b9e066", 3)


def monument():
    """광장 한가운데: 길잡이 별 비석 — 돌 단 위에 떠 있는 나침반 수정"""
    A, B, D = rgb("#b9bccb"), rgb("#e4e4e6"), rgb("#8287a0")
    for z, r, h in ((0, 1.10, .16), (.16, .82, .16)):
        rings("step", [(z, r, r), (z + h * .7, r, r), (z + h, r * .97, r * .97), (z + h, r * .7, r * .7)], [D, A, B], seg=8, k=1, bottom=False)
    rings("ped", [(.32, .42, .42), (.42, .40, .40), (.50, .29, .29), (1.05, .24, .24), (1.14, .36, .36), (1.24, .38, .38)], [A, A, B, A, B], seg=8, k=1)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        plate("rune", [(0, -.10), (.05, 0), (0, .10), (-.05, 0)], .012, rgb("#7fe6e0"), loc=(math.cos(a) * .262, math.sin(a) * .262, .78), rot=(0, 0, math.degrees(a) + 90), mat="glow", line=0)
    lock("ringa", [(math.cos(t) * .50, math.sin(t) * .50, 1.86 + math.cos(t) * .10) for t in np.linspace(0, 2 * math.pi, 17)], [.035, .035, .035], .035, rgb("#f0bd58"), out=(0, 0, 1.86), mat="metal")
    V = lambda r, z, k: [(math.cos(i * math.pi / k) * r, math.sin(i * math.pi / k) * r, z) for i in range(2 * k)]
    rings("star", [(1.42, .01, .01), (1.86, .24, .24), (2.42, .01, .01)], [rgb("#4fc7d8"), rgb("#b5f7ee")], seg=6, k=1, mat="metal")
    for i in range(4):
        a = i * math.pi / 2
        d = Vector((math.cos(a), math.sin(a), 0))
        lock("point", [d * .36 + Vector((0, 0, 1.86)), d * .56 + Vector((0, 0, 1.86)), d * .80 + Vector((0, 0, 1.86))], [.10, .07, .004], .05, rgb("#ffe08a"), out=(0, 0, 0), mat="metal", seg=6)
    for i in range(10):
        a = 2 * math.pi * i / 10
        foliage([((math.cos(a) * 1.05, math.sin(a) * 1.05, .04), (.16, .16, .09))], 60, .07, "#4f9a45", "#b9e066", i + 40)


def cottage(roof=("#3f7f8c", "#69b3ac"), door=("#4f8a9c", "#3d6f86"), turn=-45, s_=1.0):
    """사냥꾼 오두막: 통나무 벽, 이끼 낀 지붕, 굴뚝, 화분. turn=-45 문이 왼쪽 아래, 45 문이 오른쪽 아래"""
    sx = 1 if turn < 0 else -1
    A, B, C = rgb("#fff1d8"), rgb("#a8744a"), rgb("#6d452f")
    base = joint("house", None, (0, 0, 0)); base.rotation_euler = (0, 0, math.radians(turn)); base.scale = (s_, s_, s_)
    def box(n, x0, x1, y0, y1, z0, z1, col, mat="cloth", line=None, c2=None):
        V = [Vector(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
        F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        o = finish(n, V, F, (lambda v: c2 if c2 and v.z < z0 + (z1 - z0) * .5 else col), parent=base, mat=mat, line=line)
        for p in o.data.polygons: p.use_smooth = False
        return o
    w, d, h = 1.35, 1.15, 1.45
    box("stone", -w - .08, w + .08, -d - .08, d + .08, 0, .28, rgb("#b5b8c4"))
    box("wall", -w, w, -d, d, .25, h, A, c2=rgb("#ecd2ac"))
    for x in (-w, w):
        for y in (-d, d): box("post", x - .09, x + .09, y - .09, y + .09, .2, h + .05, B, c2=C)
    for x in (-w, w): box("beam", x - .07, x + .07, -d, d, h - .16, h, B)
    box("beam2", -w, w, -d - .07, -d + .07, h - .16, h, B)
    # 박공벽 + 지붕 (용마루가 Y 방향)
    pk = h + 1.15
    for y in (-d, d):
        o = finish("gable", [Vector((-w, y, h - .02)), Vector((w, y, h - .02)), Vector((0, y, pk - .06))], [(0, 1, 2)] if y < 0 else [(0, 2, 1)], A, parent=base)
    for s in (-1, 1):  # 기와: 줄마다 겹친 널빤지
        for r in range(6):
            t0, t1 = r / 6, (r + 1.25) / 6
            for c in range(7):
                y0 = -d - .28 + c * (2 * d + .56) / 7
                y1 = y0 + (2 * d + .56) / 7 - .02
                e = 1.24
                P = lambda t, y, z: Vector((s * w * e * (1 - t) if t < 1 else 0, y, h - .28 + (pk - h + .30) * t + z))
                j = random.Random(r * 31 + c).uniform(-.02, .02)
                V = [P(t0, y0, .07 + j), P(t0, y1, .07 + j), P(min(1, t1), y1, .035), P(min(1, t1), y0, .035), P(t0, y0, -.01), P(t0, y1, -.01), P(min(1, t1), y1, -.02), P(min(1, t1), y0, -.02)]
                F = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (3, 2, 6, 7), (0, 3, 7, 4)]
                if s < 0: F = [f[::-1] for f in F]
                k = random.Random(r * 17 + c * 5 + s).random()
                col = mix(rgb(roof[0]), rgb(roof[1]), k) if k < .84 else rgb("#8fbf62")
                o = finish("tile", V, F, col, parent=base, line=.010)
                for p in o.data.polygons: p.use_smooth = False
    box("ridge", -.10, .10, -d - .32, d + .32, pk - .05, pk + .08, B)
    box("chim", .50, .86, .30, .66, h + .3, pk + .38, rgb("#b98d86"), c2=rgb("#9a6d6a")); box("chimt", .45, .91, .25, .71, pk + .36, pk + .46, rgb("#dcdce2"))
    # 문과 창
    box("door", -.34, .34, -d - .05, -d + .02, .25, 1.12, rgb(door[0]), c2=rgb(door[1])); box("frame", -.43, .43, -d - .035, -d + .02, .25, 1.22, B)
    ball("knob", .04, rgb("#ffcf52"), parent=base, loc=(.22, -d - .08, .66), mat="metal", seg=10, n=4)
    box("stepd", -.5, .5, -d - .42, -d - .05, 0, .13, rgb("#c9cbd4"))
    wall, box = box, lambda n, a, b, *r, **k: wall(n, *sorted((sx * a, sx * b)), *r, **k)  # 창은 보이는 쪽 벽에
    box("win", w - .02, w + .05, -.36, .36, .68, 1.12, rgb("#ffe9a0"), mat="glow"); box("winf", w - .02, w + .035, -.44, .44, .60, 1.20, B)
    box("winb", w + .03, w + .07, -.03, .03, .66, 1.14, B); box("winc", w + .03, w + .07, -.38, .38, .87, .92, B)
    box("pot", w + .04, w + .26, -.42, .42, .42, .58, C)
    R_ = Matrix.Rotation(math.radians(turn), 3, "Z") * s_
    for i in range(6):
        p = R_ @ Vector((sx * (w + .16), -.34 + i * .135, .64))
        foliage([(tuple(p), (.09, .09, .08))], 40, .05, "#4f9a45", "#b9e066", i); blossom(p + Vector((.02, -.05, .08)), rgb(("#ff8fb0", "#ffffff", "#ffd95e")[i % 3]), .05)


def bridge():
    A, B = rgb(PLANK[0]), rgb(PLANK[1])
    L = 2.75
    arch = lambda y: .16 + .26 * (1 - (y / L) ** 2)
    n = 17
    for i in range(n):
        y = -L + (i + .5) * 2 * L / n
        z = arch(y); g = 2 * L / n * .46
        x = 1.0 + random.Random(i).uniform(-.04, .05)
        V = [Vector(p) for p in ((-x, y - g, z - .07), (x, y - g, z - .07), (x, y + g, z - .07), (-x, y + g, z - .07), (-x, y - g, z), (x, y - g, z), (x, y + g, z), (-x, y + g, z))]
        o = finish("plank", V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mix(A, B, random.Random(i * 3).random() * .5), line=.010)
        for p in o.data.polygons: p.use_smooth = False


def rail(s):
    A, B = rgb(PLANK[0]), rgb(PLANK[1])
    L = 2.75
    arch = lambda y: .16 + .26 * (1 - (y / L) ** 2)
    for i in range(6):
        y = -L + .1 + i * (2 * L - .2) / 5
        rings("p", [(arch(y) - .1, .06, .06), (arch(y) + .52, .055, .055), (arch(y) + .60, .02, .02)], [B, A], loc=(0, y, 0), seg=10)
    lock("r", [(0, y, arch(y) + .46) for y in np.linspace(-L, L, 7)], [.045] * 7, .035, A, out=(9, 0, 0), seg=8)


PROPS = {
    "oak1": lambda: oak(1), "oak2": lambda: oak(5, "#4c8f3c", "#d9e86a", .86), "oak3": lambda: oak(9, "#2f7d50", "#a9dc72", 1.12),
    "bloom": lambda: oak(12, "#d0688c", "#ffe3ea", .92, True), "pine1": lambda: pine(2), "pine2": lambda: pine(7, .8),
    "bush1": lambda: bush(3), "bush2": lambda: bush(8, ("#3f8a50", "#a9dc72"), "#ff9fc0"), "bush3": lambda: bush(11, ("#4c8f3c", "#cfe46a"), "#ffffff"),
    "rock1": lambda: rocks(4), "rock2": lambda: rock(21, (.42, .36, .34)), "stump": stump, "fence": fence, "lantern": lantern, "sign": sign, "monument": monument, "cottage": cottage, "railf": lambda: rail(1),
}
# 부딪히는 반지름 (0 = 지나갈 수 있음)
SOLID = {"oak1": .5, "oak2": .45, "oak3": .55, "bloom": .5, "pine1": .45, "pine2": .4, "bush1": .5, "bush2": .5, "bush3": .5, "rock1": .75, "rock2": .5, "stump": .45, "fence": .0, "lantern": .3, "sign": .3, "monument": 1.35, "cottage": 1.95, "railf": 0}


def layout():
    """소품 자리: 손으로 정한 것 + 숲 테두리와 빈터에 흩뿌린 것"""
    P = [("monument", 0, 0), ("cottage", -5.4, 6.0), ("sign", 2.0, -4.9), ("lantern", -2.9, -3.3), ("lantern", 2.9, 3.3), ("lantern", -2.9, 3.5), ("lantern", 3.1, -3.1),
         *[("railf", x + s * 1.02, y) for x, y in BRIDGES for s in (-1, 1)], ("fence", -8.2, 5.4), ("fence", -9.4, 4.2), ("bloom", -8.6, 8.2), ("bloom", 5.6, -1.2), ("bloom", 5.6, 13.6),
         ("stump", 5.0, -7.2), ("rock1", -5.0, -6.2), ("rock1", 8.2, -10.5), ("rock1", -7.5, 13.0), ("rock2", 4.6, 7.0), ("rock2", -3.4, 14.3), ("oak3", -7.6, -11.5), ("oak1", 6.6, -13.8), ("oak2", 8.4, 1.0), ("pine1", -9.4, -4.8), ("oak1", 8.0, 12.0), ("oak3", -6.2, 19.0), ("pine2", 4.6, 19.0), ("bush2", -3.6, 4.6), ("bush3", 4.9, 3.2), ("bush2", 4.4, -4.6), ("bush1", -4.7, -2.9)]
    r = random.Random(3)
    def free(x, y, gap, water=.9):
        a, b, c = fields(np.array([x]), np.array([y]))
        return a[0] > .75 and b[0] > .8 and c[0] > water and all(math.hypot(x - q[1], (y - q[2])) > gap * (1.9 if q[0] == "cottage" else 1) for q in P)
    wilds(P, r, free, ("bloom", "rock1", "stump", "bloom"), ("bush2", "stump", "bush3", "rock2"), ("oak1", "oak2", "pine1", "pine2", "oak3", "pine2"))
    for k in range(int(5000 * AREA)):  # 바깥은 빽빽하게
        x, y = r.uniform(-W / 2 - 1, W / 2 + 1), r.uniform(-H / 2 - 3, H / 2 + 1)
        if edge(x, y) > 0 and free(x, y, 1.75, .5): P.append((r.choice(["oak1", "oak2", "oak3", "pine1", "pine2", "oak1", "oak3", "bloom"] if r.random() < .5 else ["oak1", "oak2", "oak3", "pine1", "pine2"]), x, y))
    for k in range(int(260 * AREA)):
        x, y = r.uniform(-W / 2 + 4.5, W / 2 - 4.5), r.uniform(-H / 2 + 5, H / 2 - 5)
        t = r.choice(["bush1", "bush2", "bush3", "rock2", "bush1", "oak2", "pine2", "stump"])
        if free(x, y, 3.6 if t in ("oak2", "pine2") else 2.7): P.append((t, x, y))
    return P


def ground_scene():
    s = 2400
    st = .045
    gx, gy = np.meshgrid(np.arange(-W / 2 - 1, W / 2 + 1, st), np.arange(-H / 2 - 2, H / 2 + 1, st))
    rd, pl, rv = fields(gx, gy)
    G = [np.array(rgb(c)) for c in ("#6f9f45", "#8fbf55", "#b3d466", "#5c8f4c")]
    n1, n2, n3 = fbm(gx, gy, 5, 1), fbm(gx, gy, 1.2, 9), fbm(gx, gy, .35, 14)
    lerp = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
    c = lerp(G[0], G[1], (n1 - .3) * 2.4); c = lerp(c, G[2], (n2 - .52) * 2.6); c = lerp(c, G[3], (n1 * .5 + n3 * .5 - .58) * 3.2)
    D = [np.array(rgb(q)) for q in ("#c79f6b", "#dcbb86", "#a87f55")]
    dirt = lerp(D[0], D[1], (n2 - .35) * 2); dirt = lerp(dirt, D[2], (n3 - .55) * 2.4); dirt = lerp(dirt, D[2], 1 - np.clip(-rd / .35, 0, 1) * 1.6)
    c = lerp(c, dirt, (.10 - rd + (n3 - .5) * .35) / .14)
    soil = lerp(np.array(rgb("#8f8a86")), np.array(rgb("#a89f92")), n3)
    c = lerp(c, soil, (.05 - pl) / .06)
    bank = lerp(np.array(rgb("#b99a6e")), np.array(rgb("#8d7352")), n3)
    c = lerp(c, bank, (.34 - rv + (n3 - .5) * .2) / .12)
    wat = lerp(np.array(rgb("#9fe3dc")), np.array(rgb("#3f9fc4")), (.02 - rv) / .85); wat = lerp(wat, np.array(rgb("#d6fbf4")), (fbm(gx, gy * 1.7, .5, 30) - .60) * 4.5 * np.clip(-rv, 0, 1))
    foam = np.clip(1 - np.abs(rv + .02 + (n3 - .5) * .12) / .055, 0, 1)
    wat = wat + (np.array(rgb("#f4fffb")) - wat) * foam[..., None] * .9
    c = np.where((rv < .03)[..., None], wat, c)
    z = np.where(rv < .03, -.13, height(gx, gy) * .4)
    h_, w_ = gx.shape
    idx = np.arange(h_ * w_).reshape(h_, w_)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    mass("ground", np.stack([gx, gy, z], -1).reshape(-1, 3), F, c.reshape(-1, 3), GROUND())
    # 풀잎
    N = int(62000 * AREA)
    x, y = rs.uniform(-W / 2 - .5, W / 2 + .5, N), rs.uniform(-H / 2 - 1.5, H / 2 + .5, N)
    rd, pl, rv = fields(x, y); dens = fbm(x, y, 2.2, 40)
    ok = (rd > .10) & (pl > .16) & (rv > .22) & (rs.rand(N) < .38 + dens * .9)
    x, y, n1, n2 = x[ok], y[ok], fbm(x, y, 5, 1)[ok], fbm(x, y, 1.2, 9)[ok]
    V, C, FF = [], [], []
    for b in range(5):
        m = len(x)
        a = rs.uniform(0, 2 * np.pi, m); hh = rs.uniform(.07, .19, m) * (1 + .5 * (n2 > .58)); ww = rs.uniform(.014, .026, m); lean = rs.uniform(.02, .10, m)
        bx, by = x + rs.normal(0, .06, m), y + rs.normal(0, .06, m)
        dx, dy = np.cos(a), np.sin(a)
        p = lambda k, w, z: np.stack([bx + dx * lean * k + w * ww, by + dy * lean * k, z * hh], -1)
        V.append(np.stack([p(0, -1, 0), p(0, 1, 0), p(.4, .75, .55), p(1.2, 0, 1), p(.4, -.75, .55)], 1).reshape(-1, 3))
        base = lerp(G[0], G[1], (n1 - .3) * 2.4); base = lerp(base, G[2], (n2 - .5) * 2.2)
        lo, hi = base * .72, np.clip(base * rs.uniform(1.05, 1.45, (m, 1)) + np.array([.03, .03, 0]), 0, 1)
        C.append(np.stack([lo, lo, (lo + hi) / 2, hi, (lo + hi) / 2], 1).reshape(-1, 3))
        FF.append(np.arange(m * 5).reshape(-1, 5) + b * m * 5)
    mass("grass", np.concatenate(V), np.concatenate(FF), np.concatenate(C), GROUND())
    # 꽃: 광장 둘레의 꽃밭 + 길가와 들판에 무리 지어
    fx, fy, fk = [], [], []
    for a0 in (45, 135, 225, 315):
        for k in range(420):
            a, r = math.radians(a0 + rs.uniform(-27, 27)), rs.uniform(PLAZA[2] + .35, PLAZA[2] + 1.35)
            fx.append(math.cos(a) * r); fy.append(math.sin(a) * r); fk.append(rs.choice([0, 1, 2, 3, 0]))
    for k in range(int(130 * AREA)):
        cx, cy, kk = rs.uniform(-W / 2 + 2, W / 2 - 2), rs.uniform(-H / 2 + 2, H / 2 - 2), rs.randint(0, 5)
        for q in range(rs.randint(5, 17)):
            fx.append(cx + rs.normal(0, .42)); fy.append(cy + rs.normal(0, .42)); fk.append(kk)
    fx, fy, fk = np.array(fx), np.array(fy), np.array(fk)
    rd, pl, rv = fields(fx, fy); ok = (rd > .16) & (pl > .22) & (rv > .3); fx, fy, fk = fx[ok], fy[ok], fk[ok]
    FC = np.array([rgb(q) for q in ("#ff8fb0", "#ffffff", "#ffd95e", "#ff7a6a", "#a9b4ff")])
    V, C, FF = [], [], []; b = 0
    for i in range(len(fx)):
        hz, r, col = rs.uniform(.10, .20), rs.uniform(.050, .075), FC[fk[i]] * rs.uniform(.92, 1.0)
        for q in range(5):
            a = 2 * math.pi * q / 5 + i
            d = np.array([math.cos(a), math.sin(a) * .9, .25]); s_ = np.array([-math.sin(a), math.cos(a), 0]) * .46
            o = np.array([fx[i], fy[i], hz])
            V += [o, o + (d * .6 + s_) * r, o + d * 1.15 * r, o + (d * .6 - s_) * r]; C += [col * .78, col, np.clip(col * 1.06, 0, 1), col]; FF.append((b, b + 1, b + 2, b + 3)); b += 4
        k = r * .26; o = np.array([fx[i], fy[i], hz + .018]); y_ = np.array(rgb("#ffcf4a"))
        V += [o + np.array(p) * k for p in ((-1, 0, 0), (0, -1, 0), (1, 0, 0), (0, 1, 0))]; C += [y_] * 4; FF.append((b, b + 1, b + 2, b + 3)); b += 4
    mass("flowers", V, FF, C, GROUND())
    # 포석: 광장은 둥근 줄로, 길에는 드문드문 (아이소메트릭 대각선 격자)
    def stone(x, y, rx, ry, a, col, z=.055):
        ball("st", (rx, ry, .06), col, loc=(x, y, z - .035), rot=(0, 0, math.degrees(a)), seg=14, n=4, line=.012, squash=lambda v: Vector((v.x * (1.12 if abs(v.x) * abs(v.y) > rx * ry * .22 else 1), v.y * (1.12 if abs(v.x) * abs(v.y) > rx * ry * .22 else 1), min(v.z, .045))))
    SC = [rgb(q) for q in ("#c9ccd6", "#dcdad6", "#b4b9c8", "#d6cdbf", "#e6e4e0")]
    q = random.Random(5)
    for ox, oy, n, ring in [(x, y, n, k) for x, y, n in rounds() for k in range(1, n + 1)]:
        r = 1.0 + ring * .385
        k = max(8, int(2 * math.pi * r / .47))
        for i in range(k):
            a = 2 * math.pi * (i + (ring % 2) * .5 + q.uniform(-.10, .10)) / k
            edge = ring == n
            stone(ox + math.cos(a) * r, oy + math.sin(a) * r, .165 if not edge else .14, math.pi * r / k * .90, a, mix(q.choice(SC), rgb("#8f97b4") if edge else (1, 1, 1), .35 if edge else q.uniform(0, .15)))
    for i in range(-115, 115):
        for j in range(-115, 115):
            x, y = (i - j) * .36 + q.uniform(-.07, .07), (i + j) * .36 + q.uniform(-.07, .07)
            if abs(x) > W / 2 or abs(y) > H / 2: continue
            a, b_, c_ = fields(np.array([x]), np.array([y]))
            if a[0] < -.35 and b_[0] > .22 and c_[0] > .45 and q.random() < .34:
                stone(x, y, q.uniform(.13, .20), q.uniform(.12, .17), math.pi / 4 + q.uniform(-.2, .2), mix(q.choice(SC), rgb("#c79f6b"), .28), .035)
    for i in range(300):  # 물가 자갈
        t = RIVER[q.randrange(len(RIVER))]; a = q.uniform(0, 6.28); x, y = t[0] + math.cos(a) * 1.5, t[1] + math.sin(a) * 1.5
        c_ = fields(np.array([x]), np.array([y]))[2][0]
        if -.15 < c_ < .30 and not any(abs(x - a_) < 1.2 and abs(y - b_) < 2.5 for a_, b_ in BRIDGES): stone(x, y, q.uniform(.07, .17), q.uniform(.06, .13), a, mix(rgb("#9aa3b4"), rgb("#d6d4cc"), q.random()), .03)
    bridges()


def collect(name):
    before = set(bpy.data.objects); PROPS[name](); bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in before]


def bake_props(names, to="env"):
    S = scene_setup(size=512, elev=ELEVG, px=PXG, target=1.5, samples=24)
    for n in names:
        for o in collect(n): o["layer"] = n
        show([n]); shot(f"{OUT}/{to}/{n}.png")


def bake_ground(P, to="env"):
    S = scene_setup(size=1200, elev=ELEVG, px=PXG, target=0, samples=24)
    ground_scene()
    lib = {n: collect(n) for n in {p[0] for p in P}}
    for n, os_ in lib.items():
        pos = [p for p in P if p[0] == n]
        for i, (_, x, y) in enumerate(pos):
            T = Matrix.Translation((x, y, 0))
            for o in os_:
                if o.type != "MESH": continue
                q = o if i == len(pos) - 1 else o.copy()
                if q is not o: bpy.context.scene.collection.objects.link(q); q["base"] = 1
                m = o.matrix_world.copy() if i < len(pos) - 1 else o.matrix_world.copy()
                q.parent = None; q.matrix_world = T @ m
                q.visible_camera = False
    import time; T0 = time.time(); print("scene", len(bpy.data.objects), flush=True)
    cam = S.camera
    base = cam.location + Vector((0, -math.cos(math.radians(ELEVG)), math.sin(math.radians(ELEVG)))) * 40  # 넓은 땅의 남쪽 끝에서도 카메라가 땅 위에 있게
    cam.data.clip_end = 160
    only = os.environ.get("ROWS", "")  # 몇째 줄만 다시 구울 때: ROWS=3
    rows = math.ceil(H * SE * PXG / 1200)
    for j in range(rows):
        if only and str(j) not in only: continue
        for i in range(round(W * PXG / 1200)):
            sx, sy = -W / 2 + 7.5 + i * 15, H / 2 * SE - 7.5 - j * 15
            cam.location = base + Vector((sx, -math.sin(math.radians(ELEVG)) * -sy * 1.0, math.cos(math.radians(ELEVG)) * sy))
            shot(f"{OUT}/{to}/ground-{i}-{j}.png"); print("tile", i, j, round(time.time() - T0), flush=True)


def bake_data(P, to="env", wall=lambda x, y: False):
    st = .5  # 충돌 격자 한 칸
    gw, gh = int(W / st), int(H / st)
    G = []
    for j in range(gh):
        row = ""
        for i in range(gw):
            x, y = -W / 2 + (i + .5) * st, H / 2 - (j + .5) * st
            b = abs(x) > W / 2 - 4.4 or abs(y) > H / 2 - 4.6 or blocked(x, y) or wall(x, y) or any(SOLID[n] and math.hypot(x - a, y - c) < SOLID[n] + .12 for n, a, c in P)
            b = b or any(n == "fence" and abs((x - a) - (y - c)) < .5 and abs(x - a) < .9 for n, a, c in P) or any(n == "railf" and abs(x - a) < .3 and abs(y - c) < 2.8 for n, a, c in P)
            row += "#" if b else "."
        G.append(row)
    json.dump({"w": W, "h": H, "px": PXG, "se": round(SE, 5), "ce": round(CE, 5), "cell": st, "grid": G, "props": [[n, round(x, 2), round(y, 2)] for n, x, y in P], "river": [[round(float(a), 2), round(float(b), 2)] for a, b in RIVER[::2]]}, open(f"{OUT}/{to}/{to if to != 'env' else 'forest'}.json", "w"))
    print(len(P), "props"); print("\n".join(G[::2]))


if __name__ == "__main__":
    mode = sys.argv[sys.argv.index("--") + 1]
    os.makedirs(os.path.join(OUT, "env"), exist_ok=True)
    if mode == "props": bake_props(sys.argv[sys.argv.index("--") + 2:] or PROPS)
    elif mode == "ground": bake_ground(layout())
    else: bake_data(layout())
