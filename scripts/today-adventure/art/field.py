"""사냥터 한 곳(지역 + 번호)의 높낮이 있는 땅. 방 · 통로 · 낭떠러지 · 웅덩이를 적어 두면(FIELDS) 벽과 절벽이 저절로 선다.
blender -P field.py -- mine 1 ground | props [이름…] | data | deep
뒤쪽(북쪽) 벽은 높고, 앞쪽 벽은 길을 가리지 않는 높이까지만 솟는다 (cap). 낭떠러지 밑은 뚫려 있어 깊은 배경(deep)이 비친다."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from zones import *
import zones

NO = int(sys.argv[sys.argv.index("--") + 2])
KEY = f"{NAME}{NO}"
TAN = CE / SE  # 높이 1 이 가리는 땅의 길이

from fields import LOOK, FIELDS
F = FIELDS[KEY]; L = {**LOOK[NAME], **F.get("look", {})}
ROOMS = F["rooms"]
WAYS = [(curve(p), w) for p, w in F["ways"]] + [(curve([(0, 36 * d), (0, 48 * d), (0, 60 * d)]), 2.5) for d in (-1, 1) if (KEY, d) != ("temple4", 1)]  # 양 끝은 옆 사냥터로 뚫려 있다
PITS = [(curve(p), w) for p, w in F.get("pits", [])]
HOLES = F.get("holes", [])  # 둥근 구덩이 (x, y, r)
POOLS = list(F.get("pools", []))  # (x, y, rx, ry)
STREAM = [(curve(p), w) for p, w in F.get("streams", [])]
SPAN = F.get("bridges", [])  # (x, y): 남북으로 건너는 다리
TRACK = [(curve(p), w) for p, w in F.get("roads", [])]


def wob(x, y): return (fbm(x, y, 2.6, 5) - .5) * 2.2 + (fbm(x, y, .8, 8) - .5) * .5


def floor_(x, y):
    """길 밖이면 0 보다 크다 (벽까지 거리)"""
    x, y = np.asarray(x, float), np.asarray(y, float)
    d = np.full(x.shape, 1e9)
    for a, b, rx, ry, *sq in ROOMS: d = np.minimum(d, np.maximum(np.abs(x - a) - rx, np.abs(y - b) - ry) if sq else (np.hypot((x - a) / rx, (y - b) / ry) - 1) * min(rx, ry))
    for c, w in WAYS: d = np.minimum(d, dist(x, y, c) - w)
    for c, w in PITS: d = np.minimum(d, dist(x, y, c) - w - 1.0)
    d = d + wob(x, y) * L.get("wob", .55)
    return np.maximum(d, np.maximum(np.abs(x) - W / 2 + 4.2, np.abs(y) - H / 2 + 4.6))


FALLS = []  # 벽에서 떨어지는 물 (용암): (x, 대강의 y, 너비[, 웅덩이 크기]) 를 가까운 뒤쪽 벽 앞면에 붙인다
for a0, b, w, *k in F.get("falls", []):
    for dx in [0, *[q * s_ for q in np.arange(.5, 5, .5) for s_ in (1, -1)]]:  # 벽이 없으면 옆으로 옮겨 가며 찾는다
        a = a0 + dx; ys = np.arange(b - 7, b + 7, .05); f = floor_(np.full(ys.shape, a), ys); up_ = [i for i in range(1, len(ys)) if f[i - 1] < 0 <= f[i] and f[min(len(f) - 1, i + 20)] > .3]
        if up_: break
    else: print("!! 폭포 자리 없음", a0, b); continue
    y = float(ys[min(up_, key=lambda i: abs(ys[i] - b))]); FALLS.append((a, y, w))
    if k: POOLS.append((a, y - k[0] * .55, k[0], k[0] * .62))


def pit_(x, y):
    d = np.full(np.shape(x), 1e9)
    for c, w in PITS: d = np.minimum(d, dist(x, y, c) - w + (fbm(x, y, 1.4, 15) - .5) * 1.3)
    if F.get("float_"): d = np.minimum(d, .35 - floor_(x, y))
    for a, b, r in HOLES: d = np.minimum(d, np.hypot(np.asarray(x) - a, np.asarray(y) - b) - r)
    return d


def pool_(x, y):
    d = np.full(np.shape(x), 1e9)
    for a, b, rx, ry in POOLS: d = np.minimum(d, (np.hypot((x - a) / rx, (y - b) / ry) - 1) * min(rx, ry))
    for c, w in STREAM: d = np.minimum(d, dist(x, y, c) - w)
    return d + (env.vnoise(x, y, 1.9, 25) - .5) * .55


def road_(x, y):
    d = np.full(np.shape(x), 1e9)
    for c, w in TRACK: d = np.minimum(d, dist(x, y, c) - w)
    return d + (env.vnoise(x, y, 1.7, 35) - .5) * .9


def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


ST = .05
GX, GY = np.meshgrid(np.arange(-W / 2 - .6, W / 2 + .6, ST), np.arange(-H / 2 - 6, H / 2 + 4, ST))


def up(f, k=4):
    """거리 재기는 성긴 격자에서 하고 부드럽게 늘린다"""
    x, y = np.meshgrid(GX[0, 0] + np.arange(GX.shape[1] // k + 2) * ST * k, GY[0, 0] + np.arange(GX.shape[0] // k + 2) * ST * k)
    a = f(x, y); i, j = np.arange(GX.shape[0]), np.arange(GX.shape[1]); p, q = i // k, j // k; u, v = ((i % k) / k)[:, None], ((j % k) / k)[None]
    return (a[p][:, q] * (1 - v) + a[p][:, q + 1] * v) * (1 - u) + (a[p + 1][:, q] * (1 - v) + a[p + 1][:, q + 1] * v) * u


def relief():
    """땅의 높이와 재료. 앞쪽 벽은 북쪽에 있는 길을 가리지 않을 만큼만 (cap)"""
    fl, pt, po = up(floor_), up(pit_), up(pool_)
    open_ = fl < 0
    dn = np.full(fl.shape, 99.); run = np.full(fl.shape[1], 99.)
    for j in range(fl.shape[0] - 1, -1, -1): run = np.where(open_[j], 0, run + ST); dn[j] = run
    raw = L["wall"] * (.72 + .7 * fbm(GX, GY, 5.5, 51)) + .5 * (fbm(GX, GY, 1.1, 53) - .5)
    z = smooth(fl / .42) * np.minimum(raw, .22 + dn / TAN * .92)
    if L.get("round"): z *= .55 + .45 * smooth(fl / 2.2)  # 둥근 언덕 (숲)
    open_ = open_ | bool(F.get('float_'))
    z = np.where((pt < 0) & open_, -6 * smooth(-pt / .6), z)
    z = np.where((po < .3) & open_ & (pt >= 0), -.30 * smooth((.3 - po) / .5), z)
    return fl, pt, po, z


def lerp(a, b, t): return a + (np.asarray(b) - a) * np.clip(t, 0, 1)[..., None]


def mark(c, kind, x, y, r, col, *more):
    """바닥에 새긴 무늬: ring 마법진 · rug 양탄자 (x, y → 반너비 r, 색, 반높이, 테두리 색)"""
    n = fbm(GX, GY, .4, 63); q = np.array(rgb(col))
    if kind == "rug":
        h, edge = more; dx, dy = np.abs(GX - x), np.abs(GY - y); a = np.maximum(dx - r, dy - h); worn = np.clip((n - .16) * 9, .35, 1)
        c = lerp(c, q * (.75 + .5 * n)[..., None], np.clip(-a / .06, 0, 1) * worn * .92); return lerp(c, np.array(rgb(edge)), (np.abs(a + .28) < .09) * worn * .9)
    d, t = np.hypot(GX - x, GY - y), np.arctan2(GY - y, GX - x); k = more[0] if more else 6; on = np.zeros(d.shape)
    for f, w in ((1, .07), (.90, .035), (.52, .045)): on = np.maximum(on, np.clip(1.3 - np.abs(d - r * f) / w, 0, 1))
    for i in range(k):  # 별 모양 선
        a = 2 * math.pi * i / k + math.pi / 2; b = a + 2 * math.pi * (2 if k > 4 else 1) / k; ax, ay, bx, by = math.cos(a) * r * .9, math.sin(a) * r * .9, math.cos(b) * r * .9, math.sin(b) * r * .9
        L_ = math.hypot(bx - ax, by - ay); u = ((GX - x - ax) * (bx - ax) + (GY - y - ay) * (by - ay)) / L_ / L_; e = np.abs((GX - x - ax) * (by - ay) - (GY - y - ay) * (bx - ax)) / L_
        on = np.maximum(on, np.clip(1.3 - e / .035, 0, 1) * (u > 0) * (u < 1))
    on = np.maximum(on, np.clip(1.4 - np.abs(np.abs((t * k / math.pi) % 2 - 1) - .5) / .10, 0, 1) * (d > r * .92) * (d < r * .985))
    return lerp(c, q, np.clip(on, 0, 1) * (.55 + .6 * n)) + (np.exp(-(d / r) ** 2 * 2.2) * .16)[..., None] * q


def paint(fl, pt, po, z):
    P = lambda k: [np.array(rgb(q)) for q in L[k]]
    n1, n2, n3 = fbm(GX, GY, 5, 1), fbm(GX, GY, 1.2, 9), fbm(GX, GY, .35, 14)
    A, B_, C_ = P("floor")
    c = lerp(A, B_, (n1 - .3) * 2.4); c = lerp(c, C_, (n2 - .55) * 2.6)
    kind = L["ground"]
    if kind in ("rock", "ash"):
        gap, h1 = worley(GX, GY, 1.7 if kind == "rock" else 1.1, 3)
        k = np.clip(1 - gap / (.10 if kind == "rock" else .07), 0, 1) * np.clip((n1 - .30) * 4, .12, 1)
        c = c * (1 - .42 * k)[..., None] * (.92 + .16 * h1)[..., None]
        if kind == "ash": c = lerp(c, np.array(rgb(L["glow"])), k * np.clip((n2 - .52) * 5, 0, 1) * .95)
    elif kind in ("slab", "marble"):
        u, v = (GX + GY) * .7071 / L["size"], (GY - GX) * .7071 / L["size"]
        if kind == "slab": u = u + (np.floor(v) % 2) * .5
        fu, fv = u - np.floor(u), v - np.floor(v); s = np.random.RandomState(5).rand(256, 256)[np.floor(u).astype(int) % 256, np.floor(v).astype(int) % 256]
        e = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv))
        worn = np.clip((n1 - L.get("worn", .55)) * 7 + (n3 - .5) * 2, 0, 1)  # 돌판이 닳아 흙이 드러난 곳
        t = c * (.86 + .26 * s)[..., None]
        if kind == "marble": t = lerp(t, np.array(rgb(L["glow"])), ((s > .90) & (e > .16) & (e < .22)) * .8)
        t = t * (1 - .5 * np.clip(1 - e / .045, 0, 1))[..., None] * (1 + .12 * (np.clip(1 - np.abs(e - .07) / .03, 0, 1)))[..., None]
        c = lerp(t, np.array(rgb(L["dirt"][0])) * (.8 + .4 * n3)[..., None], worn)
    # 다져진 길
    if TRACK:
        rd = up(road_); D = P("dirt")
        dirt = lerp(D[0], D[1], (n2 - .35) * 2); dirt = lerp(dirt, D[2], (n3 - .55) * 2.4)
        gp, hp = worley(GX, GY, .42, 61); dirt = dirt * (1 + (.16 * (hp > .72) - .20 * np.clip(1 - gp / .05, 0, 1) * (hp > .55)))[..., None]  # 잔돌
        c = lerp(c, c * .72, np.clip(1 - np.abs(rd - .12) / .16, 0, 1) * .6); c = lerp(c, dirt, np.clip((.10 - rd + (n3 - .5) * .35) / .16, 0, 1) * .92)
    # 물가 · 물 (용암)
    if POOLS or STREAM:
        w0, w1, w2 = P("water")
        c = lerp(c, np.array(rgb(L["bank"])), (.50 - po + (n3 - .5) * .3) / .22)
        wat = lerp(w1, w0, (.06 - po) / 1.0) if not L.get("hot") else lerp(w1, w0, n2 * 1.3 - .2)
        cs = np.clip((fbm(GX, GY * 1.6, .55, 30) - .58) * 5, 0, 1); wat = lerp(wat, w2, cs * .8)
        foam = np.clip(1 - np.abs(po + .02 + (n3 - .5) * .12) / .06, 0, 1); wat = lerp(wat, w2, foam)
        c = np.where((po < .02)[..., None], wat, c)
    for m in F.get("marks", []): c = mark(c, *m)
    ao = 1 - .48 * np.exp(-np.clip(-fl, 0, 9) / .55); c = c * np.where(fl < 0, ao, 1)[..., None]
    c = c * np.where((pt > 0) & (pt < .3) & (fl < 0), 1.22, 1)[..., None]  # 낭떠러지 모서리는 밝게
    # 벽: 층층이 갈라진 바위. 안쪽으로 갈수록 어두운 덩어리
    lo, hi, top = [np.array(rgb(q)) for q in (*L["rock"], L["top"])]
    nz = fbm(GX * .8 + GY * .3, z * 1.6 + GY * .2, .5, 91)
    st = (np.sin((z + (n2 - .5) * .7) * 7) * .5 + .5) * .22 + nz * .7
    w = lerp(lo, hi, z / 3.0 * .75 + st - .18)
    roof = lerp(hi * .8 + top * .2, top, (fl - .35) / 1.7 + (n2 - .5) * .7) * (.8 + .4 * n3)[..., None]
    if L.get("round"): roof = lerp(roof, roof * 1.45, (n2 - .45) * 3)
    w = lerp(w, roof, (fl - .42) / .25)
    c = np.where((fl > 0)[..., None], w, c)
    deep = np.array(rgb(L["deep"]))
    side = lerp(lerp(hi, lo, -z / 1.6 + st - .3), deep, (-z - .5) / 1.5)
    return np.where(((pt < 0) & ((fl < 0) | bool(F.get('float_'))))[..., None], side, c)


class Batch:
    """바위 수천 개를 한 메시로: 모양 몇 가지를 자리 · 크기 · 색만 바꿔 찍는다"""
    def __init__(self, n=10, lo=None, hi=None, cuts=26):
        self.kind, self.V, self.F, self.C, self.n = [], [], [], [], 0
        lo, hi = lo or rgb(L["rock"][0]), hi or rgb(L["rock"][1])
        for i in range(n):
            o = boulder("wr", (1, .85, 1), lo, hi, 60 + i, None, (0, 0, 0), cuts - i, rgb(L["moss"]) if L.get("moss") else None); me = o.data
            V = np.zeros(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", V); C = np.zeros(len(me.loops) * 4, "f4"); me.color_attributes["col"].data.foreach_get("color", C)
            C = C.reshape(-1, 4); T, K = [], []
            for p in me.polygons:
                q = list(p.loop_indices)
                for k in range(1, len(q) - 1): T.append([me.loops[q[m]].vertex_index for m in (0, k, k + 1)]); K.append(C[q[0], :3])
            self.kind.append((V.reshape(-1, 3), np.array(T), np.array(K))); bpy.data.objects.remove(o)
    def cut(self):
        """다듬은 돌: 모서리를 깎은 네모 (kind 대신 쓴다)"""
        import bmesh
        lo, hi, out = rgb(L["rock"][0]), rgb(L["rock"][1]), []
        for i in range(4):
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.16 + .04 * i, segments=1, affect="EDGES"); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.index_update(); bm.normal_update()
            out.append((np.array([v.co for v in bm.verts]), np.array([[v.index for v in f.verts] for f in bm.faces]), np.array([mix(lo, hi, max(0, min(1, f.normal.z * .45 + .42 + .1 * (i % 2)))) for f in bm.faces]))); bm.free()
        self.kind = out
    def put(self, r, x, y, z, sx, sy, sz, dim=1, a=None):
        V, T, K = r.choice(self.kind); a = r.uniform(0, 6.28) if a is None else a; c, s = math.cos(a), math.sin(a)
        P = np.stack([V[:, 0] * c * sx - V[:, 1] * s * sy + x, V[:, 0] * s * sx + V[:, 1] * c * sy + y, V[:, 2] * sz + z], -1)
        self.V.append(P); self.F.append(T + self.n); self.C.append(K * dim * r.uniform(.86, 1.12)); self.n += len(V)
    def done(self, line=LINE):
        if not self.V: return
        V, T, K = np.concatenate(self.V), np.concatenate(self.F), np.concatenate(self.C)
        me = bpy.data.meshes.new("rocks"); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype("f4").ravel())
        me.loops.add(T.size); me.loops.foreach_set("vertex_index", T.astype("i4").ravel()); me.polygons.add(len(T)); me.polygons.foreach_set("loop_start", np.arange(0, T.size, 3, dtype="i4")); me.update(calc_edges=True)
        at = me.color_attributes.new("col", "FLOAT_COLOR", "CORNER"); at.data.foreach_set("color", np.c_[np.repeat(K, 3, 0), np.ones(T.size)].astype("f4").ravel())
        o = bpy.data.objects.new("rocks", me); bpy.context.scene.collection.objects.link(o); me.materials.append(toon("cloth")); me.materials.append(ink())
        m = o.modifiers.new("line", "SOLIDIFY"); m.thickness, m.offset, m.use_flip_normals, m.material_offset, m.use_rim = line, 1, True, 1, False


def walls(z):
    """벽을 따라 바위를 층층이 쌓는다. 자리마다 그 곳의 벽 높이까지만 솟는다"""
    r = random.Random(NO * 7 + len(NAME)); S = Batch(); D = Batch(1); D.cut(); top = rgb(L["top"]); T = Batch(6, mix(rgb(L["rock"][0]), top, .75), mix(rgb(L["rock"][1]), top, .72))
    hz = lambda x, y: z[min(z.shape[0] - 1, max(0, int((y - GY[0, 0]) / ST))), min(z.shape[1] - 1, max(0, int((x - GX[0, 0]) / ST)))]
    n = 150000; g = np.random.RandomState(NO); X, Y = g.uniform(-W / 2, W / 2, n), g.uniform(-H / 2 - 2, H / 2 + 3, n)
    f, pt, po = floor_(X, Y), pit_(X, Y), pool_(X, Y); cell = {}
    def far(x, y, d):
        i, j = int(x // 2), int(y // 2)
        if any((x - a) ** 2 + (y - b) ** 2 < d * d for p in (-1, 0, 1) for q in (-1, 0, 1) for a, b in cell.get((i + p, j + q), ())): return False
        cell.setdefault((i, j), []).append((x, y)); return True
    big = L.get("block", 1)
    for x, y, d in zip(X, Y, f):
        if .02 < d < .26:
            h = hz(x, y + .22)
            if h < .12 or F.get('float_') or not far(x, y, .80 if L.get("brick") else .36 * big): continue
            if L.get("brick"):  # 다듬은 돌을 줄 맞춰 쌓은 벽
                gx, gy = (float(floor_(np.array([x + a]), np.array([y + b]))[0] - floor_(np.array([x - a]), np.array([y - b]))[0]) for a, b in ((.5, 0), (0, .5))); t = math.atan2(-gx, gy); n_ = max(1, round(h / .46)); k = h / n_
                for v in range(n_):
                    o = (.22 if v % 2 else -.22) + r.uniform(-.04, .04); last = v == n_ - 1 and h > .8; D.put(r, x + math.cos(t) * o, y + math.sin(t) * o + .05, (v + .5) * k - (.05 if last else 0), .54, .30 + (.07 if last else r.uniform(-.03, .03)), k * .49, 1.12 if last else 1, t)
                continue
            v = 0
            while v < h:
                s = min(.74, .20 + h * .20) * r.uniform(.72, 1.12) * big; k = min(s * r.uniform(.75, 1.15), h * .6)
                S.put(r, x + r.uniform(-.10, .10), y + .02 + v * .06, min(v + k * .5, h - k * .45), s, s * .62, k); v += k * 1.15
        elif 1.1 < d < 5 and r.random() < L.get("rubble", .05) and far(x, y, .9):
            s = r.uniform(.25, 1.0) ** 1.6 + .15; T.put(r, x, y, hz(x, y) - .05, s, s * .85, s * .5)
    for i in np.where((np.abs(pt) < .22) & ((f < -.1) | bool(F.get('float_'))))[0]:  # 낭떠러지 벽
        if far(X[i], Y[i], .36):
            for v in (0, .55, 1.15):
                s = r.uniform(.24, .42); S.put(r, X[i], Y[i] + .10, -s * .75 - v, s * 1.2, s * .7, s, 1 - v * .55)
    for i in np.where((f < -.25) & (pt > .5) & (po > .25))[0][:1200]:  # 잔돌
        s = r.uniform(.04, .12) * (1.6 if f[i] > -1 else 1); S.put(r, X[i], Y[i], s * .3, s, s * .85, s * .7)
    S.done(); T.done(); D.done(LINE * .8)
    return hz


def faces():
    """뒤쪽 벽의 앞면 자리들 (바로 남쪽이 길): 횃불 · 수정 · 걸개를 건다"""
    out = []
    for x in np.arange(-W / 2 + 5, W / 2 - 5, .5):
        ys = np.arange(-H / 2 + 5, H / 2 - 2, .1); f = floor_(np.full(ys.shape, x), ys); p = pit_(np.full(ys.shape, x), ys)
        for i in range(1, len(ys)):
            if f[i - 1] < 0 <= f[i] and p[i - 1] > .8 and i > 25 and (f[i - 25:i] < 0).all(): out.append((float(x), float(ys[i])))
    return out


def spread(P, gap, seed=1, keep=lambda p: True):
    r = random.Random(seed); P = [p for p in P if keep(p)]; r.shuffle(P); out = []
    for p in P:
        if all(math.hypot(p[0] - q[0], (p[1] - q[1])) > gap for q in out): out.append(p)
    return out


FACES = faces()
TORCH = spread(FACES, F.get("torch", 7.5), 2) if F.get("torch", 0) < 99 else []
CRY = spread(FACES, F.get("gems", 3.4), 5, lambda p: all(math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5 for q in TORCH)) if F.get("gems") else []
HANG = spread(FACES, F["hang"][1], 9, lambda p: all(math.hypot(p[0] - q[0], p[1] - q[1]) > 1.6 for q in [*TORCH, *CRY])) if F.get("hang") else []


def sconce(x, y, z=1.25):
    lock("sc", [(x, y + .25, z - .30), (x, y - .10, z - .22), (x, y - .16, z)], [.05, .05, .05], .045, IR, out=(9, 0, 0), mat="metal", seg=8)
    rings("cup", [(z - .02, .06, .06), (z + .10, .13, .13), (z + .13, .13, .13)], IR, loc=(x, y - .16, 0), seg=12, k=1, mat="metal")
    flame(None, (x, y - .16, z + .10), .36, .10, "f", {}, 4, L["fire"])


def gemwall(x, y, seed, z=.0):
    q = random.Random(seed); A, B = [rgb(c) for c in q.choice(L["gems"])]
    for i in range(q.randint(5, 8)): crystal(None, (x + q.uniform(-.5, .5), y + q.uniform(-.05, .15), z + q.uniform(-.05, .9)), (q.uniform(15, 62), q.uniform(-38, 38), 0), q.uniform(.45, 1.15), q.uniform(.09, .17), A, B)


def lights():
    """[x, y, z, 반지름, 색, 세기, 종류] — 땅과 소품 그림에 입히고, 게임에서는 그 자리에 빛이 어른거린다"""
    out = [[x, y - .3, 1.4, 4.6, L["fire"][1], .85, "fire"] for x, y in TORCH]
    for i, (x, y) in enumerate(CRY): out.append([x, y - .3, .5, 2.6, random.Random(i * 13 + NO).choice(L["gems"])[1], .55, "gem"])
    for n, x, y in layout():
        k = GLOWS.get(n)
        if k: out.append([x, y, *k[:2], k[2] or (L["fire"][1] if k[4] == "fire" else L["lamp"]), k[3], k[4]])
    if L.get("hot"):
        for a, b, rx, ry in POOLS: out.append([a, b, 0, max(rx, ry) * 1.7, "#ff7a2a", .9, "hot"])
        for c, w in STREAM:
            for p in c[::14]: out.append([float(p[0]), float(p[1]), 0, w * 2.6, "#ff7a2a", .6, "hot"])
    day = sum(int(L["amb"][i:i + 2], 16) for i in (1, 3, 5)) / 765; k = 1 - .75 * max(0, min(1, (day - .6) / .35))  # 낮에는 불빛이 옅다
    return [[*q[:5], q[5] * k, q[6]] for q in out]


GLOWS = {"lantern": (1.6, 4.0, None, .7, "lamp"), "monument": (1.0, 5.2, L["core"], .9, "core"), "cry1": (.5, 2.6, "#7fd8ff", .5, "gem"), "cry2": (.5, 2.6, "#c89aff", .5, "gem"), "shrooms": (.3, 1.9, "#7ff0e0", .5, "soft"),
         "house": (1.0, 3.0, "#ffd08a", .6, "lamp"), "frame": (1.4, 2.6, "#ffd08a", .55, "lamp"), "brazier": (1.0, 3.8, None, .8, "fire"), "candles": (.4, 2.2, None, .6, "fire"), "hoist": (1.4, 4.2, "#ffd08a", .7, "lamp"), "arch": (1.9, 3.4, "#ffd08a", .6, "lamp")}


def scene():
    import time; T0 = time.time(); tick = lambda n: print(n, round(time.time() - T0, 1), flush=True)
    fl, pt, po, z = relief(); tick("relief"); c = paint(fl, pt, po, z); tick("paint")
    gy, gx = np.gradient(z, ST); N = np.stack([-gx, -gy, np.ones_like(z)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); N[fl < 0] = (0, 0, 1)
    h, w = z.shape; idx = np.arange(h * w).reshape(h, w)
    Q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    zz = z.reshape(-1); Q = Q[zz[Q].min(1) > -2.2]
    m = soft("field", [(0.0, "#626a96"), (0.30, "#8b8fae"), (0.58, "#ece8e2"), (0.85, "#ffffff")], "attr")
    mass("ground", np.stack([GX, GY, z], -1).reshape(-1, 3), Q, c.reshape(-1, 3), m, N.reshape(-1, 3))
    tick("mesh"); hz = walls(z); tick("walls")
    for x, y in TORCH: sconce(x, y)
    for i, (x, y) in enumerate(CRY): gemwall(x, y, i * 13 + NO)
    for i, (x, y) in enumerate(HANG): zones_put(F["hang"][0], x, y - .15, 1.0)
    if L.get("tuft"): meadow(z)
    if F.get("canopy") or L.get("canopy"): canopy(z)
    if F.get("rails"): rails()
    for x, y in SPAN:
        before = set(bpy.data.objects); bridge()
        for o in set(bpy.data.objects) - before: o.location += Vector((x, y, 0))
    if "extra" in F: F["extra"](globals())
    tick("rest")


def zones_put(n, x, y, z=0):
    before = set(bpy.data.objects); env.PROPS[n]()
    for o in set(bpy.data.objects) - before: o.location += Vector((x, y, z))


def meadow(z):
    """풀과 꽃 (벽 위 둔덕에도 자란다)"""
    lo, hi, many = L["tuft"]; lo, hi = np.array(rgb(lo)), np.array(rgb(hi)); g = np.random.RandomState(NO + 40); n = int(150000 * many)
    x, y = g.uniform(-W / 2, W / 2, n), g.uniform(-H / 2 - 2, H / 2 + 2, n); f, p, o, d = floor_(x, y), pit_(x, y), pool_(x, y), fbm(x, y, 2.2, 40)
    ok = (p > .25) & (o > .4) & (g.rand(n) < .25 + d * 1.1) & ((f < -.12) | (f > .7)); 
    if TRACK: ok &= (road_(x, y) > .15) | (f > 0)
    x, y = x[ok], y[ok]; m = len(x); zz = z[np.clip(((y - GY[0, 0]) / ST).astype(int), 0, z.shape[0] - 1), np.clip(((x - GX[0, 0]) / ST).astype(int), 0, z.shape[1] - 1)]; V, C, Q = [], [], []
    for b in range(5):
        a, hh, ww, ln = g.uniform(0, 6.28, m), g.uniform(.08, .22, m), g.uniform(.015, .028, m), g.uniform(.02, .11, m); bx, by = x + g.normal(0, .07, m), y + g.normal(0, .07, m)
        P = lambda k, w, t: np.stack([bx + np.cos(a) * ln * k + w * ww, by + np.sin(a) * ln * k, zz + t * hh], -1)
        V.append(np.stack([P(0, -1, 0), P(0, 1, 0), P(.4, .75, .55), P(1.2, 0, 1), P(.4, -.75, .55)], 1).reshape(-1, 3)); base = lerp(lo, hi, fbm(x, y, 3, 9) * 1.6 - .4 + g.uniform(-.1, .1, m))
        C.append(np.stack([base * .7, base * .7, base * .9, np.clip(base * 1.25, 0, 1), base * .9], 1).reshape(-1, 3)); Q.append(np.arange(m * 5).reshape(-1, 5) + b * m * 5)
    mass("grass", np.concatenate(V), np.concatenate(Q), np.concatenate(C), GROUND())
    if not L.get("dots"): return
    V, C, Q, b = [], [], [], 0; D = [np.array(rgb(q)) for q in L["dots"]]
    for _ in range(F.get("blooms", 420)):
        cx, cy, k = g.uniform(-W / 2 + 4, W / 2 - 4), g.uniform(-H / 2 + 4, H / 2 - 4), g.randint(len(D)); n = g.randint(4, 15); X, Y = cx + g.normal(0, .45, n), cy + g.normal(0, .45, n)
        ok = (floor_(X, Y) < -.2) & (pit_(X, Y) > .3) & (pool_(X, Y) > .4) & (road_(X, Y) > .1 if TRACK else True)
        for u, v in zip(X[ok], Y[ok]):
            h_, r, col, o = g.uniform(.10, .20), g.uniform(.05, .08), D[k] * g.uniform(.9, 1), None; o = np.array([u, v, h_])
            for q in range(5):
                a = 1.2566 * q + u; d = np.array([math.cos(a), math.sin(a) * .9, .25]); s_ = np.array([-math.sin(a), math.cos(a), 0]) * .46
                V += [o, o + (d * .6 + s_) * r, o + d * 1.15 * r, o + (d * .6 - s_) * r]; C += [col * .78, col, np.clip(col * 1.06, 0, 1), col]; Q.append((b, b + 1, b + 2, b + 3)); b += 4
            o = o + [0, 0, .018]; V += [o + np.array(p) * r * .28 for p in ((-1, 0, 0), (0, -1, 0), (1, 0, 0), (0, 1, 0))]; C += [np.array(rgb("#ffcf4a"))] * 4; Q.append((b, b + 1, b + 2, b + 3)); b += 4
    if V: mass("flowers", V, Q, C, GROUND())


def canopy(z):
    """벽 위 둔덕의 나무 · 기둥: 뒤의 길을 가리지 않을 만큼 안쪽에만"""
    names, gap, tall = F.get("canopy") or L["canopy"]; r = random.Random(NO + 90); lib, at = {}, []
    for n in set(names): lib[n] = collect(n)
    n = 5000; X, Y = np.array([r.uniform(-W / 2 - 1, W / 2 + 1) for _ in range(n)]), np.array([r.uniform(-H / 2 - 2, H / 2 + 3) for _ in range(n)])
    clear = np.full(n, True)
    for k in np.arange(.3, tall * TAN + .3, .35): clear &= (floor_(X, Y + k) > .1)
    f = floor_(X, Y)
    for x, y in zip(X[clear & (f > .75)], Y[clear & (f > .75)]):
        if any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in at): continue
        at.append((x, y)); h = z[min(z.shape[0] - 1, max(0, int((y - GY[0, 0]) / ST))), min(z.shape[1] - 1, max(0, int((x - GX[0, 0]) / ST)))]
        for o in lib[r.choice(names)]:
            if o.type != "MESH": continue
            q = o.copy(); bpy.context.scene.collection.objects.link(q); q["base"] = 1; m = o.matrix_world.copy(); q.parent = None; q.matrix_world = Matrix.Translation((x, y, h - .1)) @ m
    for n in lib:
        for o in lib[n]: bpy.data.objects.remove(o)


def rails():
    W1, W2, I = rgb("#8a5f40"), rgb("#5b3c2c"), rgb("#b9c4d8")
    for pts in F["rails"]:
        P = [Vector((x, y, 0)) for x, y in curve(pts)]; run, last = [], None
        for a, b in zip(P, P[1:]):
            n = max(1, int((b - a).length / .1))
            for i in range(n):
                p = a.lerp(b, i / n)
                if last is None or (p - last).length > .34:
                    last = p.copy(); run.append(p.copy()); t = (b - a).normalized(); g = math.degrees(math.atan2(t.y, t.x)) + 90
                    box("tie", -.46, .46, -.075, .075, .0, .055, W1, c2=W2, rot=g + random.Random(int(p.y * 90 + p.x * 70)).uniform(-5, 5), at=(p.x, p.y), line=.010)
        for s in (-1, 1):
            R = [p + Vector((-(run[min(len(run) - 1, i + 1)] - run[max(0, i - 1)]).normalized().y, (run[min(len(run) - 1, i + 1)] - run[max(0, i - 1)]).normalized().x, 0)) * .30 * s + Vector((0, 0, .085)) for i, p in enumerate(run)]
            lock("rl", R, [.028] * len(R), .030, I, out=(0, 0, -99), mat="metal", k=1, seg=6, line=.008)


_lay = []
def layout():
    """손으로 놓은 것 + 벽 가까이에 흩뿌린 것"""
    if _lay: return _lay
    bad = lambda n, x, y: floor_(*(q := (np.array([x]), np.array([y]))))[0] > -.25 or (pit_(*q)[0] < .3 and n != "hoist") or pool_(*q)[0] < .2
    P = []
    for n, x, y in F["props"]:
        if n != "arch" and bad(n, x, y):  # 나쁜 자리면 가장 가까운 빈 곳으로
            near = [(d, x + math.cos(t) * d, y + math.sin(t) * d) for d in np.arange(.2, 2.6, .2) for t in np.arange(0, 6.28, .39)]; ok = [q for q in near if not bad(n, q[1], q[2])]
            if not ok: print("!! 자리 나쁨", n, x, y); continue
            x, y = round(float(ok[0][1]), 2), round(float(ok[0][2]), 2)
        P.append((n, x, y))
    P += [("railf", x + s * 1.02, y) for x, y in SPAN for s in (-1, 1)]
    r = random.Random(NO * 31 + len(NAME))
    keep = [(p[0], p[1]) for p in F.get("clear", [])]
    lines = [(curve(q), .9) for q in F.get("rails", [])] + TRACK
    for name, count, lo, hi, gap in F["scatter"]:  # 이름들 · 몇 개 · 벽에서 가까운 거리 ~ 먼 거리 · 사이
        k = 0
        for _ in range(count * 60):
            if k >= count: break
            x, y = r.uniform(-W / 2 + 4, W / 2 - 4), r.uniform(-H / 2 + 5, H / 2 - 5); a, b = np.array([x]), np.array([y]); d = -floor_(a, b)[0]
            if not lo < d < hi or pit_(a, b)[0] < .9 or pool_(a, b)[0] < .6 or math.hypot(x, y) < 5 or any(dist(a, b, c)[0] < w + .5 for c, w in lines): continue
            if any(math.hypot(x - q[1], y - q[2]) < gap * (1.7 if q[0] in BIGS else 1) for q in P) or any(math.hypot(x - u, y - v) < 3 for u, v in keep): continue
            if any(abs(x - u) < 2.2 and abs(y - v) < 4 for u, v in SPAN): continue
            P.append((r.choice(name), x, y)); k += 1
    _lay[:] = P
    return P


BIGS = {"house", "hoist", "arch", "statue", "tomb", "shrine", "tower"}


# ───────── 새 소품 ─────────
def arch(w=1.9):
    """통로를 가로지르는 굵은 갱목과 등불"""
    for x in (-w, w):
        box("p", x - .17, x + .17, -.17, .17, 0, 2.35, WD, c2=WD2); rk((.34, .30, .24), int(x * 9) + 40, (x * 1.06, -.12, .10), None, 16)
    box("b", -w - .45, w + .45, -.19, .19, 2.28, 2.62, WD, c2=WD2)
    for s in (-1, 1): lock("br", [((w - .1) * s, -.02, 1.55), ((w - .85) * s, -.02, 2.30)], [.09, .09], .08, WD2, out=(0, 9, 1.5), seg=6)
    for x in (-.9, .9):
        lock("ch", [(x, -.10, 2.3), (x, -.10, 1.98)], [.014, .014], .012, IR, seg=6)
        rings("lm", [(1.68, .08, .08), (1.74, .13, .13), (1.90, .13, .13), (1.96, .05, .05)], rgb("#ffe08a"), loc=(x, -.10, 0), seg=8, k=1, mat="glow"); rings("lh", [(1.90, .17, .17), (2.02, .04, .04)], IR, loc=(x, -.10, 0), seg=8, k=1, mat="metal")


def hoist():
    """수직 갱도 위에 선 나무 탑과 도르래, 매달린 승강기"""
    top = 3.05
    for sx in (-1, 1):
        for y0 in (-.55, .75): lock("lg", [(1.75 * sx, y0, 0), (.42 * sx, y0 * .35 + .05, top)], [.14, .12], .13, WD if y0 < 0 else WD2, out=(0, 9, 1), seg=8)
        lock("cr", [(1.35 * sx, -.45, .95), (-.95 * sx, -.30, 1.85)], [.06, .06], .055, WD2, out=(0, 9, 1), seg=6)
    box("t", -.75, .75, -.32, .42, top - .05, top + .16, WD, c2=WD2)
    rings("whl", [(-.06, .40, .40), (-.03, .44, .44), (0, .36, .36), (.03, .44, .44), (.06, .40, .40)], IR, loc=(0, -.05, top + .52), rot=(90, 0, 0), seg=26, k=1, mat="metal"); ball("hub", .10, WD2, loc=(0, -.13, top + .52), seg=12, n=5)
    lock("rp", [(.38, -.05, top + .45), (.36, -.05, 1.35)], [.022, .022], .02, rgb("#d8b98a"), out=(9, 0, 0), seg=6)
    box("cg", .02, .72, -.36, .28, .42, .52, WD, c2=WD2); box("cr1", .02, .72, -.36, .28, 1.22, 1.32, WD, c2=WD2)
    for x in (.05, .67):
        for y in (-.33, .23): box("cp", x - .03, x + .03, y - .03, y + .03, .5, 1.24, IR, mat="metal")
    boulder("ore", (.18, .16, .15), rgb("#e0a030"), rgb("#ffe890"), 5, None, (.36, -.04, .62), 14, mat="metal")
    rings("lm", [(.98, .05, .05), (1.02, .08, .08), (1.12, .08, .08), (1.17, .03, .03)], rgb("#ffe08a"), loc=(.36, -.10, 0), seg=8, k=1, mat="glow")


def cartn():
    """앞뒤로 놓인 광차"""
    turned(cart, 90)


# ── 지역을 가리지 않고 쓰는 것
def boul(seed, k=1.0):
    rk((.62 * k, .52 * k, .50 * k), seed, (0, 0, .30 * k), rgb(L["moss"]) if L.get("moss") else None, 28); rk((.30 * k, .26 * k, .24 * k), seed + 1, (.55 * k, -.26 * k, .12 * k), None, 20); rk((.20 * k, .18 * k, .15 * k), seed + 2, (-.50 * k, -.30 * k, .08 * k), None, 16)


def bigshroom(a, b, h=2.1, r=1.15, small=True):
    A, B, S = rgb(a), rgb(b), rgb("#f6ead2")
    def one(x, y, h, r, sd):
        rings("st", [(0, r * .40, r * .38), (h * .25, r * .27, r * .26), (h * .8, r * .22, r * .21), (h, r * .30, r * .30)], [mix(S, A, .25), S, S], loc=(x, y, 0), seg=22, wob=lambda t, k: 1 + .05 * math.sin(t * 5 + sd))
        rings("gl", [(h * .93, r * .30, r * .30), (h + .02, r * .92, r * .92)], mix(S, B, .3), loc=(x, y, 0), seg=30, k=1, wob=lambda t, k: 1 + .025 * math.sin(t * 26))
        rings("cp", [(h - .06, r * .97, r * .97), (h + .02, r * 1.04, r * 1.04), (h + r * .34, r * .86, r * .86), (h + r * .60, r * .46, r * .46), (h + r * .68, r * .02, r * .02)], [A, A, B, B], loc=(x, y, 0), seg=34, mat="jelly")
        q = random.Random(sd)
        for i in range(9): t, e = i * .7 + q.uniform(-.2, .2), q.uniform(.25, .75); ball("dt", (.15 * r, .13 * r, .035), rgb("#fff8e8"), loc=(x + math.cos(t) * r * .98 * math.cos(e), y + math.sin(t) * r * .98 * math.cos(e), h + r * .66 * math.sin(e) + .02), rot=(-math.sin(t) * 48 * math.cos(e), math.cos(t) * 48 * math.cos(e), 0), seg=12, n=4, line=.008)
    one(0, 0, h, r, 3)
    if small: one(r * .95, -.34, h * .42, r * .42, 7); one(-r * .85, -.42, h * .28, r * .30, 11)


def log():
    A, B = rgb("#8a5f40"), rgb("#5a3d2c")
    rings("lg", [(-1.1, .30, .30), (-.5, .33, .33), (.6, .31, .31), (1.1, .27, .27)], [B, A, A], loc=(0, 0, .28), rot=(0, 90, 18), seg=18, wob=lambda a, k: 1 + .05 * math.sin(a * 7))
    rings("in", [(-.02, .23, .23), (.02, .22, .22)], rgb("#e0b884"), loc=(-1.06, -.34, .28), rot=(0, 90, 18), seg=16, k=1)
    foliage([((-.3, -.05, .55), (.55, .26, .10)), ((.55, .15, .55), (.3, .2, .08))], 420, .07, "#4f8a3c", "#b9dc6a", 4)
    for x, y, h, r in ((.10, -.42, .20, .13), (.32, -.36, .13, .09)): rings("st", [(0, r * .35, r * .35), (h, r * .3, r * .3)], rgb("#fff0dc"), loc=(x, y, .1), seg=10); rings("cp", [(h - .02, r, r), (h + r * .4, r * .7, r * .7), (h + r * .65, .01, .01)], rgb("#ff8a5a"), loc=(x, y, .1), seg=14)


def rune(col, seed=1):
    """글자가 빛나는 선돌"""
    c = rgb(col); plate("rs", [(-.36, -.10), (.36, -.10), (.40, .60), (.26, 1.34), (.02, 1.62), (-.24, 1.42), (-.40, .66)], .17, lambda v: mix(rgb(RK[0]), rgb(RK[1]), max(0, min(1, v.z / 1.5 + .1))), bev=.14, edge=rgb(RK[0]), loc=(0, 0, .06), rot=(-4, 3 if seed % 2 else -4, 0))
    q = random.Random(seed)
    for i in range(3):
        z = 1.24 - i * .36; P = [(q.uniform(-.17, .17), z + q.uniform(-.13, .13)) for _ in range(4)]
        for a, b in zip(P, P[1:]): lock("rn", [(a[0], -.20, a[1]), (b[0], -.20, b[1])], [.026, .026], .014, c, mat="glow", line=0, seg=6, out=(0, 9, 1))
    rk((.26, .22, .16), seed, (.40, -.16, .08), None, 16); rk((.18, .16, .11), seed + 5, (-.40, -.20, .06), None, 14)


def bigcry(a, b, seed=1, k=1.0):
    A, B = rgb(a), rgb(b); q = random.Random(seed); rk((1.0 * k, .72 * k, .30 * k), seed, (0, 0, .10), None, 26)
    for x, y, rx, ry, h, r in ((0, .10, 2, 2, 3.0, .40), (-.55, .05, 6, -17, 2.05, .29), (.58, .02, 5, 19, 2.3, .31), (-.22, -.34, 20, -7, 1.25, .23), (.32, -.38, 24, 11, 1.05, .20), (-.90, -.16, 12, -40, 1.0, .19), (.96, -.14, 10, 42, .95, .18)): crystal(None, (x * k, y * k, .12), (rx, ry, 0), h * k * q.uniform(.92, 1.08), r * k, A, B)


def throne(a, b, gem, metal="#e0ae4a"):
    """왕의 자리: 계단 위 높은 등받이와 뿔"""
    A, B, G, M = rgb(a), rgb(b), rgb(gem), rgb(metal)
    for i, w in enumerate((2.0, 1.65, 1.3)): box("st", -w, w, -1.35 + i * .28, .95, i * .18, (i + 1) * .18, B, c2=A)
    box("seat", -.62, .62, -.35, .55, .54, 1.05, B, c2=A); box("cu", -.48, .48, -.38, .40, 1.03, 1.14, rgb("#a8324a"), c2=rgb("#7a2038"))
    plate("bk", [(-.74, -1.0), (.74, -1.0), (.86, .5), (.52, 1.15), (.20, 1.05), (0, 1.62), (-.20, 1.05), (-.52, 1.15), (-.86, .5)], .15, lambda v: mix(A, B, max(0, min(1, v.z * .4 + .5))), bev=.12, edge=M, loc=(0, .52, 2.0))
    for s in (-1, 1):
        box("ar", .62 * s - .13, .62 * s + .13, -.42, .5, .54, 1.42, B, c2=A); ball("kb", (.17, .17, .15), M, loc=(.62 * s, -.38, 1.48), mat="metal", seg=16, n=6)
        lock("hn", [(.80 * s, .5, 2.4), (1.30 * s, .5, 2.9), (1.22 * s, .45, 3.6)], [.20, .15, .01], .15, A, M, out=(0, 9, 2.5), seg=10); lock("tr", [(.40 * s, .34, 1.3), (.46 * s, .34, 2.4)], [.05, .05], .04, M, out=(0, 9, 2), mat="metal", seg=6)
    crystal(None, (0, .32, 2.25), (0, 0, 0), .62, .19, G, mix(G, (1, 1, 1), .6))
    for i in range(6): t = (i - 2.5) * .26; ball("jw", (.05, .04, .05), G, loc=(t, -1.33, .10), mat="glow", seg=8, n=4, line=0)


def skulls():
    rk((.42, .32, .12), 3, (0, 0, .04), None, 18)
    for x, y, z, r in ((-.24, 0, .10, .20), (.24, .02, .10, .20), (0, -.10, .34, .20), (.02, -.34, .06, .16)): skull(joint("s", None, (x, y, z)), .16, r * 3.0, L["core"])


def eldertree():
    """고대 나무: 굵은 뿌리와 빛나는 옹이"""
    c, c2 = rgb("#a5774e"), rgb("#5b3d2e"); trunk(2.3, .72, .0, 9, c, c2)
    for i in range(8): a = i * .785 + .3; d = Vector((math.cos(a), math.sin(a) * .8, 0)); lock("rt", [d * .45 + Vector((0, 0, .75)), d * 1.15 + Vector((0, 0, .26)), d * 2.0 + Vector((0, 0, -.02))], [.30, .20, .03], .22, c, c2, out=(0, 0, -9), seg=10)
    ball("kn", (.24, .10, .32), rgb("#fff0a0"), loc=(0, -.70, 1.25), mat="glow", seg=18, n=7, line=.02)
    foliage([((0, .1, 3.5), (1.5, 1.3, .95)), ((-1.45, 0, 2.9), (1.1, .95, .72)), ((1.45, 0, 3.0), (1.1, .95, .72)), ((-.6, -.6, 2.75), (.95, .8, .55)), ((.75, -.65, 2.8), (.9, .75, .55)), ((0, .2, 4.3), (1.0, .9, .6))], 9000, .13, "#3f8a43", "#ffe98a", 5)
    q = random.Random(4)
    for i in range(16): ball("lt", .06, rgb("#fff4b0"), loc=(q.uniform(-2, 2), -1.0 - q.uniform(0, .2), q.uniform(2.4, 3.8)), mat="glow", seg=8, n=4, line=0)


def barrel():
    for x, y, h in ((0, 0, .62), (.52, -.16, .52)):
        rings("br", [(0, .20, .20), (h * .5, .27, .27), (h, .20, .20)], [WD2, WD], loc=(x, y, 0), seg=18)
        for z in (h * .2, h * .8): rings("hp", [(z - .03, .245, .245), (z + .03, .245, .245)], IR, loc=(x, y, 0), seg=18, k=1, mat="metal", top=False, bottom=False)


def bones():
    A, B = rgb("#d8c8ac"), rgb("#fff6e2"); skull(joint("s", None, (-.30, -.05, .04)), .18, .8, L["core"])
    for i in range(5): lock("bn", [(-.05 + i * .13, .16 - i * .05, .04), (.10 + i * .13, -.10 - i * .02, .22 - i * .02), (.22 + i * .13, -.30, .03)], [.035, .03, .02], .03, A, B, out=(0, 9, 0), seg=6)


def gpillar():
    """돌기둥과 촛대 (묘지 · 회랑)"""
    A, B = rgb(RK[0]), rgb(RK[1]); box("bs", -.42, .42, -.42, .42, 0, .22, B, c2=A)
    rings("sh", [(.22, .34, .34), (.34, .27, .27), (2.2, .25, .25), (2.34, .36, .36), (2.5, .40, .40)], lambda v: mix(A, B, min(1, v.z / 1.6 + .15)), seg=10, k=1); box("tp", -.44, .44, -.44, .44, 2.46, 2.66, B, c2=A)
    if NAME == "temple": rings("gd", [(.36, .30, .30), (.48, .30, .30)], GD, seg=20, k=1, mat="metal"); rings("gd", [(2.12, .29, .29), (2.24, .29, .29)], GD, seg=20, k=1, mat="metal")
    else: flame(None, (0, -.46, 1.52), .32, .08, "f", {}, 4, L["fire"]); lock("cd", [(0, -.24, 1.36), (0, -.46, 1.34), (0, -.46, 1.52)], [.035] * 3, .03, rgb("#453f5c"), out=(9, 0, 0), mat="metal", seg=6)


def tinted(f, **kw):
    """같은 모양, 다른 색 (천 · 불꽃)"""
    def g():
        before = set(bpy.data.objects); f()
        for o in set(bpy.data.objects) - before:
            k = next((v for n, v in kw.items() if o.name.startswith(n)), None)
            if k is None or o.type != "MESH": continue
            a = o.data.color_attributes["col"].data; c = np.zeros(len(a) * 4, "f4"); a.foreach_get("color", c); c = c.reshape(-1, 4); l = c[:, :3].mean(1, keepdims=True); c[:, :3] = np.clip(np.array(rgb(k)) * (l / max(1e-3, float(l.max()))) ** .8 * 1.1, 0, 1); a.foreach_set("color", c.ravel())
    return g


def greenfire():
    I = rgb("#454c50"); rings("bw", [(0, .26, .26), (.10, .16, .16), (.60, .11, .11), (.74, .34, .34), (.86, .38, .38), (.86, .32, .32), (.80, .28, .28)], I, seg=20, k=1, mat="metal", top=False); flame(None, (0, 0, .76), .78, .24, "f", {}, 7, L["fire"])


env.PROPS.update(gpillar=gpillar, gcolumn=gpillar, greenfire=greenfire, bannerb=tinted(banner, cl="#3a5ab0"))
SOLID.update(gpillar=.5, gcolumn=.5, greenfire=.42, bannerb=.2)
GLOWS.update({"greenfire": (1.0, 3.8, None, .8, "fire")})
if NAME == "crypt": GLOWS["gpillar"] = (1.5, 2.8, None, .55, "fire")
env.PROPS.update(boul1=lambda: boul(31), boul2=lambda: boul(47, .72), shroomA=lambda: bigshroom("#d8405a", "#ff9a8a"), shroomB=lambda: bigshroom("#6a4fd0", "#b8a0ff", 1.6, .95), shroomC=lambda: bigshroom("#2fa8a0", "#a0ffe8", 1.2, .8, False), log=log, rune1=lambda: rune(L["core"], 1), rune2=lambda: rune(L["core"], 4),
    bigcry1=lambda: bigcry(*L["gems"][0]) if L.get("gems") else 0, bigcry2=lambda: bigcry(*L["gems"][1], 5, .8) if L.get("gems") else 0, throne=lambda: throne(*F["throne"]), skulls=skulls, eldertree=eldertree, barrel=barrel, bones=bones, ribs=ribs, brazier=brazier, candles=candles, coffin=coffin,
    ironfence=ironfence, statue=statue, banner=banner, urn=urn, column=pillar, columnb=lambda: pillar(True), cart=cart, crates=crates, goldore=goldore, spike1=lambda: spike(3), spike2=lambda: spike(9), hex1=lambda: columns(2, .8), hex2=lambda: columns(8, .6), dead1=lambda: deadtree(1), dead2=lambda: deadtree(4, 1.05), glowshroom=shrooms, tomb=lambda: turned(tomb, -30))
SOLID.update(boul1=.72, boul2=.52, shroomA=.55, shroomB=.45, shroomC=.35, log=.85, rune1=.48, rune2=.48, bigcry1=1.05, bigcry2=.85, throne=1.9, skulls=.4, eldertree=1.5, barrel=.5, bones=.4, ribs=1.0, brazier=.42, candles=.42, coffin=.7, ironfence=0, statue=.72, banner=.2, urn=.35, column=.5, columnb=.62, cart=.62, crates=.55, goldore=.5, spike1=.6, spike2=.6, hex1=.95, hex2=.8, dead1=.4, dead2=.4, glowshroom=.3, tomb=1.9)
GLOWS.update({"glowshroom": (.3, 1.9, "#7ff0e0", .5, "soft"), "shroomA": (1.6, 2.6, "#ffb0a0", .35, "soft"), "shroomB": (1.2, 2.8, "#b89aff", .55, "soft"), "shroomC": (.9, 2.4, "#7ff0e0", .55, "soft"), "rune1": (.8, 2.4, L["core"], .55, "gem"), "rune2": (.8, 2.4, L["core"], .55, "gem"),
              "bigcry1": (1.2, 4.0, (L.get("gems") or [["", "#ffffff"]])[0][1], .75, "gem"), "bigcry2": (1.0, 3.4, (L.get("gems") or [0, ["", "#ffffff"]])[-1][1] if L.get("gems") else "#ffffff", .7, "gem"), "throne": (1.6, 4.6, L["core"], .7, "core"), "eldertree": (1.4, 6.5, "#ffe9a0", .8, "core"), "column": (2.6, 3.0, "#9fe8ff", .4, "gem"), "tomb": (.8, 3.4, "#8fffb8", .6, "gem"), "spike1": (.1, 2.0, "#ff8a3a", .5, "hot"), "spike2": (.1, 2.0, "#ff8a3a", .5, "hot"), "hex1": (.3, 2.2, "#ff8a3a", .45, "hot"), "hex2": (.3, 2.0, "#ff8a3a", .45, "hot")})
BIGS |= {"bigcry1", "bigcry2", "throne", "eldertree", "tomb", "shroomA"}
if NAME != "temple": GLOWS.pop("column")
env.PROPS.update({"arch": arch, "hoist": hoist, "cartn": cartn})
SOLID.update({"arch": 0, "hoist": 0, "cartn": .6})
import props5; props5.add(NAME, L, SOLID, GLOWS, BIGS, dict(throne=throne, rune=rune, bigcry=bigcry))
POSTS = {"arch": [(-1.9, 0, .32), (1.9, 0, .32)], "hoist": [(-1.75, -.55, .3), (1.75, -.55, .3)]}


def data():
    P = layout(); st = .5; gw, gh = int(W / st), int(H / st); G = []
    X, Y = np.meshgrid(-W / 2 + (np.arange(gw) + .5) * st, H / 2 - (np.arange(gh) + .5) * st)
    fl, pt, po = floor_(X, Y), pit_(X, Y), pool_(X, Y)
    south = floor_(X, Y - .55)  # 바로 앞이 벽이면 그 벽 끝이 발을 가린다
    solid = [(x + a, y + b, q) for n, x, y in P for a, b, q in POSTS.get(n, [])] + [(x, y, SOLID[n]) for n, x, y in P if SOLID.get(n)]
    for j in range(gh):
        row = ""
        for i in range(gw):
            x, y = X[j, i], Y[j, i]; onb = any(abs(x - a) < 1.05 and abs(y - b) < 2.7 for a, b in SPAN)
            b = abs(y) > 46.2 or fl[j, i] > -.28 or south[j, i] > -.02 or (not onb and (pt[j, i] < .22 or po[j, i] < .15)) or any(math.hypot(x - a, y - c) < q + .12 for a, c, q in solid)
            b = b or any(n == "railf" and abs(x - a) < .3 and abs(y - c) < 2.8 for n, a, c in P)
            row += "#" if b else "."
        G.append(row)
    LT = lights(); amb = np.array([int(L["amb"][i:i + 2], 16) / 255 for i in (1, 3, 5)])
    hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    def tint(x, y):
        v = amb.copy()
        for a, b, z, r, c, k, _ in LT: v += hexc(c) * k * math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r * .5)) * .9
        v = np.clip(v + .10, 0, 1); return "%02x%02x%02x" % tuple(int(q * 255) for q in v)
    wet = [[round(float(p[0]), 2), round(float(p[1]), 2)] for c, _ in STREAM for p in c[::3]] + [[round(a + math.cos(t) * rx * k, 2), round(b + math.sin(t) * ry * k, 2)] for a, b, rx, ry in POOLS for k in (.3, .7) for t in np.arange(0, 6.2, .7)]
    json.dump({"w": W, "h": H, "px": PXG, "se": round(SE, 5), "ce": round(CE, 5), "cell": st, "grid": G, "props": [[n, round(x, 2), round(y, 2), tint(x, y)] for n, x, y in P], "river": wet,
               "amb": L["amb"], "dc": L["deep"], "sky": L.get("sky"), "dk": L.get("dk", [.30, .34, .52]), "bg": L["top"], "lights": [[round(float(v), 2) if not isinstance(v, str) else v for v in q] for q in LT], "falls": [[round(x, 2), round(y - .12, 2), round(L["wall"] * .86, 2), w, int(bool(L.get("hot")))] for x, y, w in FALLS], "cart": F.get("cart"), "deep": bool(PITS or HOLES or F.get("float_")),
               "drips": [[round(x, 1), round(y - 1.2, 1)] for x, y in spread(FACES, 9, 4)] if L.get("drip") else []}, open(f"{OUT}/{KEY}/{KEY}.json", "w"))
    free = sum(r.count(".") for r in G) / (gw * gh)
    print(KEY, len(P), "props", len(LT), "lights", f"걸을 수 있는 땅 {free:.0%}"); print("\n".join(G[::3]))


def put(o, x, y, z, s, rot=0):
    q = o.copy(); bpy.context.scene.collection.objects.link(q); q.location = (x, y, z); q.scale = s; q.rotation_euler = (0, 0, rot)


def deep():
    """낭떠러지 밑의 먼 바닥 (이어 붙는 그림)"""
    if L.get("sky"): return  # 구름은 pack.py 가 그린다
    S = scene_setup(size=1024, elev=ELEVG, px=48, target=0, samples=16); P = 1024 / 48; r = random.Random(NO); lo, hi = [rgb(q) for q in L["rock"]]
    base = [boulder("b", (1, .9, 1), lo, hi, i, None, (0, 0, -99), 26) for i in range(5)]
    def tile(make):
        x, y = r.uniform(-P / 2, P / 2), r.uniform(-P / 2 / SE, P / 2 / SE)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1): make(x + a * P, y + b * P / SE)
    for i in range(70):
        s, h, o, t = r.uniform(.6, 2.2), r.uniform(.5, 2.6), r.choice(base), r.uniform(0, 6)
        tile(lambda x, y: put(o, x, y, -.2, (s, s * .8, h), t))
    for i in range(16 if L.get("gems") else 0):
        A, B = [rgb(c) for c in r.choice(L["gems"])]; k = r.uniform(.8, 2.0); sd = r.randint(0, 99)
        def m(x, y):
            q = random.Random(sd)
            for _ in range(5): crystal(None, (x + q.uniform(-.4, .4) * k, y + q.uniform(-.2, .2) * k, .2), (q.uniform(-10, 30), q.uniform(-30, 30), 0), q.uniform(.7, 1.5) * k, q.uniform(.12, .2) * k, A, B)
        tile(m)
    shot(f"{OUT}/{KEY}/deep.png")


if __name__ == "__main__":
    A = sys.argv[sys.argv.index("--") + 3:]
    os.makedirs(os.path.join(OUT, KEY), exist_ok=True)
    if A[0] == "props": bake_props(A[1:] or sorted({p[0] for p in layout()} | set(F.get("also", []))), KEY)
    elif A[0] == "ground": env.ground_scene = scene; bake_ground(layout(), KEY)
    elif A[0] == "deep": deep()
    else: data()
