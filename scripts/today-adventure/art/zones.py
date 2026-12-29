"""2~5지역 땅과 소품. env.py(초보자의 숲) 의 지형 · 굽기 도구를 그대로 쓰고 길 · 색 · 소품만 지역마다 바꾼다.
blender -P zones.py -- (mine|crypt|lava|temple) (props [이름…] | ground | data)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import env
from env import *
from mobs2 import boulder, crystal, flame, crack, star, skull, crown

NAME = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "mine"
C = lambda *a: [np.array(rgb(q)) for q in a]
lerp = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
THEMES = {
    "mine": dict(base=("#6f6878", "#8d8494", "#a89c9c", "#5b566c"), seam="#4a465a", dirt=("#b08a5e", "#cba674", "#8f6c4a"), plaza=("#7d7684", "#978e98"), bank=("#8a7c78", "#6c6470"),
                 water=("#7fe8e0", "#2f8fb4", "#d6fffa", "#e8fffb"), stones=("#a7a0ae", "#beb4b4", "#8f8a9c", "#cbbfb4", "#d4ccc8"), edge="#6d6684", dots=("#6fd8ff", "#c79bff", "#ffd86a"), tuft=None,
                 road=[(3.5, -30), (2.5, -22), (-2.0, -15), (-.6, -8), (0, -3), (0, 3), (-1.6, 8.5), (-2.2, 13), (1.5, 19), (1, 30)], side=[(0, 0), (5, 1.6), (9, -1), (17, -3)], side2=[(0, 0), (-4.5, 1.2), (-8.4, 4.2)],
                 river=[(18, 17.5), (11, 15.2), (5.5, 11.6), (-1.9, 10.8), (-6.5, 8.6), (-11.5, 8.0), (-18, 9.5)], bridge=(-1.9, 10.75)),
    "crypt": dict(base=("#4c5f6e", "#5f7a7c", "#7d9682", "#443f66"), seam=None, dirt=("#7a6c86", "#93849a", "#5c4f6e"), plaza=("#6b6680", "#837d94"), bank=("#6a5d74", "#4d4560"),
                  water=("#a8f0a0", "#3f8f6c", "#e6ffd0", "#d8ffc8"), stones=("#9a96ae", "#aeaabc", "#827e9a", "#b8b0b4", "#c6c2cc"), edge="#5f5880", dots=("#c9a8ff", "#ffffff", "#8ff0c0"), tuft=("#3d5a66", "#8fb09a", .9),
                  road=[(-3, -30), (-3.4, -21), (-1.0, -14), (1.0, -8), (0, -3), (0, 3), (.8, 9), (-1.6, 15), (-3.2, 21), (-2, 30)], side=[(0, 0), (-5, -1.4), (-9.5, .8), (-17, 2)], side2=[(0, 0), (5, -.6), (9, -3.2), (17, -4)],
                  river=[(-18, -9), (-11, -10.6), (-5.4, -12.6), (-.3, -11.3), (5.5, -12.4), (11, -10), (18, -11)], bridge=(-.1, -11.3)),
    "lava": dict(base=("#4a3a40", "#5f4a4c", "#775a54", "#38303a"), seam="#241c26", dirt=("#8a6a5c", "#a58270", "#66483f"), plaza=("#584850", "#70595c"), bank=("#ff8a3a", "#5a2e2c"),
                 water=("#ffe27a", "#ff7a1e", "#fff3b0", "#ffd05a"), stones=("#7d6a6c", "#93797a", "#665659", "#a88a80", "#b59a90"), edge="#53434e", dots=("#ff9a3a", "#ffd05a", "#ff6a3a"), tuft=None,
                 road=[(4, -30), (3.4, -21), (.8, -14), (-1.0, -8), (0, -3), (0, 3), (2.0, 8), (2.4, 13), (.4, 19), (1, 30)], side=[(0, 0), (-5, 1.8), (-9, .6), (-17, 2)], side2=[(0, 0), (4.8, -1.4), (9, -.6), (17, 1)],
                 river=[(-18, 13), (-11, 11.4), (-4.5, 12.2), (2.3, 10.9), (7.5, 11.8), (11.5, 9.0), (18, 8)], bridge=(2.3, 10.9)),
    "temple": dict(base=("#cdbfa4", "#ddd0b4", "#ece2ca", "#b9b59a"), seam="#a3947c", dirt=("#efe6d8", "#fbf5ea", "#ddcfb8"), plaza=("#cfc4b4", "#e0d6c6"), bank=("#e8c878", "#b98f45"),
                   water=("#a8f0f0", "#3fa8cc", "#e6ffff", "#f4ffff"), stones=("#f0eadf", "#fbf6ec", "#ddd4c6", "#e8d8b8", "#fffaf0"), edge="#d8a848", dots=("#ffd86a", "#ffffff", "#ff9fb8"), tuft=("#7fa05a", "#c8dc8a", .16),
                   road=[(-2, -30), (-1.6, -21), (1.0, -14), (.5, -8), (0, -3), (0, 3), (-.5, 9), (1.2, 15), (1.6, 21), (0, 30)], side=[(0, 0), (5, 0), (9.6, 1.0), (17, 0)], side2=[(0, 0), (-5, 0), (-9.6, -1.0), (-17, 0)],
                   river=[(-18, -10.6), (-11, -12.4), (-5, -11.4), (.7, -12.0), (6, -11.4), (11, -12.6), (18, -10)], bridge=(.8, -12.0)),
}
for n_, o_ in (("sky", "temple"), ("ice", "mine"), ("star", "crypt")): THEMES[n_] = THEMES[o_]  # 새 세 지역은 사냥터만 있어 색은 fields.py 가 정한다
T = THEMES.get(NAME)  # 숲(forest)은 env.py 의 것을 쓴다
if T: env.land(*(T[k] for k in ("road", "side", "side2", "river", "bridge")))
if NAME == "crypt": env.PLANK[:] = ["#8a8398", "#575070"]; env.LAMP[:] = ["#453f5c", "#6d6690", "#b0ffc0", "#7ff0a8"]
if NAME == "lava": env.PLANK[:] = ["#7a5f60", "#43333c"]; env.LAMP[:] = ["#3a2c36", "#6b4a4c", "#ffb84a", "#ff7a3a"]
if NAME == "temple": env.PLANK[:] = ["#f4ecdc", "#c9b48c"]; env.LAMP[:] = ["#d8a848", "#f6e2a8", "#bff6ff", "#fff0b0"]
if NAME == "sky": env.PLANK[:] = ["#e8d4a8", "#a88a5c"]; env.LAMP[:] = ["#c8a45a", "#f6e2a8", "#fff6c0", "#ffe08a"]
if NAME == "ice": env.PLANK[:] = ["#cfe8f8", "#7fa8cc"]; env.LAMP[:] = ["#5f88b4", "#cfe8f8", "#c8f4ff", "#7fdcff"]
if NAME == "star": env.PLANK[:] = ["#7a68b8", "#40347a"]; env.LAMP[:] = ["#3a2f6a", "#8f7fd0", "#fff2a0", "#ffb0f0"]
if NAME == "mine": env.PLANK[:] = ["#b98a58", "#704a34"]


def worley(x, y, s, seed):
    """갈라진 바위판: 두 번째로 가까운 점까지의 거리 차 (0 = 틈), 판마다 다른 값"""
    r = np.random.RandomState(500 + seed); A = r.rand(128, 128, 2) * .8 + .1; I = r.rand(128, 128)
    x, y = x / s + 40, y / s + 40; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    d1 = np.full(x.shape, 9.); d2 = d1.copy(); v = np.zeros(x.shape)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            a, b = (xi + i) % 128, (yi + j) % 128
            d = np.hypot(xi + i + A[a, b, 0] - x, yi + j + A[a, b, 1] - y)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d)); v = np.where(near, I[a, b], v); d1 = np.where(near, d, d1)
    return (d2 - d1) * s, v


def tiles(x, y, s):
    """대각선으로 놓인 네모 판: 줄눈까지 거리, 판마다 다른 값"""
    u, v = (x + y) * .7071 / s, (x - y) * .7071 / s
    a, b = np.floor(u).astype(int), np.floor(v).astype(int)
    q = np.random.RandomState(77).rand(256, 256)
    return np.minimum.reduce([u - a, 1 - u + a, v - b, 1 - v + b]) * s, q[a % 256, b % 256]


# ───────── 땅 ─────────
def ground():
    st = .045
    gx, gy = np.meshgrid(np.arange(-W / 2 - 1, W / 2 + 1, st), np.arange(-H / 2 - 2, H / 2 + 1, st))
    rd, pl, rv = fields(gx, gy)
    n1, n2, n3 = fbm(gx, gy, 5, 1), fbm(gx, gy, 1.2, 9), fbm(gx, gy, .35, 14)
    G = C(*T["base"])
    c = lerp(G[0], G[1], (n1 - .3) * 2.4); c = lerp(c, G[2], (n2 - .52) * 2.4); c = lerp(c, G[3], (n1 * .5 + n3 * .5 - .56) * 3.0)
    if T["seam"]:
        e, v = tiles(gx, gy, 1.15) if NAME == "temple" else worley(gx + (n2 - .5) * .5, gy + (n3 - .5) * .3, 1.05, 3)
        c = c * (.88 + .22 * v)[..., None]
        w = .035 + .03 * n2
        c = lerp(c, np.array(rgb(T["seam"])), 1 - (e - w * .4) / w)
        c = c * (1 + .13 * np.clip(1 - np.abs(e - w * 2.2) / .05, 0, 1))[..., None]  # 판 가장자리의 밝은 턱
        if NAME == "lava":  # 용암 가까이의 틈은 붉게 달아오른다
            hot = np.clip(1.35 - rv / 2.6 + (n1 - .5) * 2.2, 0, 1) * np.clip(1 - e / .055, 0, 1)
            c = lerp(c, np.array(rgb("#ff7a2a")), hot); c = lerp(c, np.array(rgb("#ffd86a")), (hot - .72) * 3)
        if NAME == "temple":  # 오래된 이끼
            c = lerp(c, np.array(rgb("#a3b478")), (n1 * .6 + n3 * .4 - .56) * 4 * (.5 + .5 * (e < .12)))
    D = C(*T["dirt"])
    dirt = lerp(D[0], D[1], (n2 - .35) * 2); dirt = lerp(dirt, D[2], (n3 - .55) * 2.4); dirt = lerp(dirt, D[2], 1 - np.clip(-rd / .35, 0, 1) * 1.6)
    if NAME == "temple":
        e, v = tiles(gx, gy, .62); dirt = (dirt * (.95 + .08 * v)[..., None]); dirt = lerp(dirt, D[2] * .86, 1 - e / .022)
        dirt = lerp(dirt, np.array(rgb("#e0ae4a")), 1 - np.abs(rd + .22) / .055)  # 금테
        c = lerp(c, dirt, (.03 - rd) / .05)
    else: c = lerp(c, dirt, (.10 - rd + (n3 - .5) * .35) / .14)
    a, b = C(*T["plaza"]); c = lerp(c, lerp(a, b, n3), (.05 - pl) / .06)
    a, b = C(*T["bank"]); c = lerp(c, lerp(a, b, np.clip(rv / .34, 0, 1) if NAME == "lava" else n3), (.34 - rv + (n3 - .5) * .2) / .12)
    a, b, s1, foamc = C(*T["water"])
    wat = lerp(a, b, (.02 - rv) / .85)
    if NAME == "lava":
        flow = fbm(gx + n2 * 1.4, gy * 1.5, .8, 30); wat = lerp(b, a, (flow - .42) * 4)
        e, _ = worley(gx + n2, gy, .8, 9); crust = np.clip((e - .10) * 8, 0, 1) * np.clip((flow - .30) * -9 + 1.4, 0, 1) * np.clip(-rv * 3, 0, 1)
        wat = lerp(wat, np.array(rgb("#7a2a20")), crust * .85)
    wat = lerp(wat, s1, (fbm(gx, gy * 1.7, .5, 30) - .60) * 4.5 * np.clip(-rv, 0, 1))
    foam = np.clip(1 - np.abs(rv + .02 + (n3 - .5) * .12) / .055, 0, 1)
    wat = wat + (foamc - wat) * foam[..., None] * .9
    c = np.where((rv < .03)[..., None], wat, c)
    z = np.where(rv < .03, -.13, height(gx, gy) * .4)
    h_, w_ = gx.shape
    idx = np.arange(h_ * w_).reshape(h_, w_)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    mass("ground", np.stack([gx, gy, z], -1).reshape(-1, 3), F, c.reshape(-1, 3), GROUND())
    if T["tuft"]:  # 풀잎 (묘지는 가득, 성전은 이끼 낀 곳만)
        lo, hi, den = rgb(T["tuft"][0]), rgb(T["tuft"][1]), T["tuft"][2]
        N = int(52000 * AREA)
        x, y = rs.uniform(-W / 2 - .5, W / 2 + .5, N), rs.uniform(-H / 2 - 1.5, H / 2 + .5, N)
        a, b, r_ = fields(x, y); d = fbm(x, y, 2.2, 40); q = fbm(x, y, 5, 1)
        ok = (a > .10) & (b > .16) & (r_ > .22) & (rs.rand(N) < ((.30 + d * .9) * den if den > .5 else np.clip((q - .55) * 5, 0, 1)))
        x, y, q = x[ok], y[ok], fbm(x, y, 1.2, 9)[ok]; m = len(x); V, K, FF = [], [], []
        for b in range(5):
            a = rs.uniform(0, 2 * np.pi, m); hh = rs.uniform(.07, .20, m); ww = rs.uniform(.013, .024, m); lean = rs.uniform(.02, .11, m)
            bx, by = x + rs.normal(0, .06, m), y + rs.normal(0, .06, m); dx, dy = np.cos(a), np.sin(a)
            p = lambda k, w, z: np.stack([bx + dx * lean * k + w * ww, by + dy * lean * k, z * hh], -1)
            V.append(np.stack([p(0, -1, 0), p(0, 1, 0), p(.4, .75, .55), p(1.2, 0, 1), p(.4, -.75, .55)], 1).reshape(-1, 3))
            top = lerp(np.array(lo), np.array(hi), q * rs.uniform(.6, 1.5, m)); K.append(np.stack([top * .62, top * .62, top * .82, top, top * .82], 1).reshape(-1, 3))
            FF.append(np.arange(m * 5).reshape(-1, 5) + b * m * 5)
        mass("grass", np.concatenate(V), np.concatenate(FF), np.concatenate(K), GROUND())
    # 자잘한 것: 광산 수정 조각 · 묘지의 도깨비꽃 · 불티 · 성전 꽃
    q = random.Random(9); DC = [rgb(k) for k in T["dots"]]
    for k in range(int((120 if NAME != "crypt" else 190) * AREA)):
        cx, cy, kk = q.uniform(-W / 2 + 2, W / 2 - 2), q.uniform(-H / 2 + 2, H / 2 - 2), q.choice(DC)
        for i in range(q.randint(2, 6)):
            x, y = cx + q.gauss(0, .35), cy + q.gauss(0, .35)
            a, b, r_ = fields(np.array([x]), np.array([y]))
            if a[0] < .2 or b[0] < .25 or r_[0] < .35: continue
            if NAME == "mine": crystal(None, (x, y, 0), (q.uniform(-24, 24), q.uniform(-24, 24), 0), q.uniform(.08, .20), q.uniform(.022, .042), kk, (1, 1, 1))
            elif NAME == "lava": ball("em", q.uniform(.018, .040), kk, loc=(x, y, .02), mat="glow", seg=7, n=3, line=0)
            else: blossom(Vector((x, y, q.uniform(.08, .16))), kk, q.uniform(.045, .065))
    # 포석: 가운데 광장 + 길에 드문드문 + 돌부스러기
    def stone(x, y, rx, ry, a, col, z=.055):
        ball("st", (rx, ry, .06), col, loc=(x, y, z - .035), rot=(0, 0, math.degrees(a)), seg=14, n=4, line=.012, squash=lambda v: Vector((v.x * (1.12 if abs(v.x) * abs(v.y) > rx * ry * .22 else 1), v.y * (1.12 if abs(v.x) * abs(v.y) > rx * ry * .22 else 1), min(v.z, .045))))
    SC = [rgb(k) for k in T["stones"]]; q = random.Random(5); ED = rgb(T["edge"])
    for ox, oy, n, ring in [(x, y, n, k) for x, y, n in rounds() for k in range(1, n + 1)]:
        r = 1.0 + ring * .385; k = max(8, int(2 * math.pi * r / .47))
        for i in range(k):
            a = 2 * math.pi * (i + (ring % 2) * .5 + q.uniform(-.10, .10)) / k; edge = ring == n
            stone(ox + math.cos(a) * r, oy + math.sin(a) * r, .14 if edge else .165, math.pi * r / k * .90, a, mix(q.choice(SC), ED if edge else (1, 1, 1), .6 if edge else q.uniform(0, .12)))
    for i in range(-115, 115):
        for j in range(-115, 115):
            x, y = (i - j) * .36 + q.uniform(-.07, .07), (i + j) * .36 + q.uniform(-.07, .07)
            if abs(x) > W / 2 or abs(y) > H / 2 or NAME == "temple": continue
            a, b_, c_ = fields(np.array([x]), np.array([y]))
            if a[0] < -.35 and b_[0] > .22 and c_[0] > .45 and q.random() < (.14 if NAME == "mine" else .32): stone(x, y, q.uniform(.13, .20), q.uniform(.12, .17), math.pi / 4 + q.uniform(-.2, .2), mix(q.choice(SC), rgb(T["dirt"][0]), .28), .035)
    for i in range(int(420 * AREA)):  # 돌부스러기
        x, y = q.uniform(-W / 2 + 1, W / 2 - 1), q.uniform(-H / 2 + 1, H / 2 - 1); a, b_, c_ = fields(np.array([x]), np.array([y]))
        if b_[0] > .3 and c_[0] > .25 and a[0] > -.2: stone(x, y, q.uniform(.04, .12), q.uniform(.04, .10), q.uniform(0, 6), mix(q.choice(SC), rgb(T["base"][0]), .45), .03)
    if NAME == "mine": tracks()
    bridges()


def tracks():
    """광차 길: 가운데 큰길을 따라 침목과 쇠줄 (광장과 물에서는 끊긴다)"""
    P = [Vector((x, y, 0)) for x, y in env.ROAD]; W1, W2, I = rgb("#8a5f40"), rgb("#5b3c2c"), rgb("#b9c4d8")
    run, last, d = [], None, 0
    def rail_(R):
        if len(R) < 3: return
        for s in (-1, 1):
            L = []
            for i, p in enumerate(R):
                t = (R[min(len(R) - 1, i + 1)] - R[max(0, i - 1)]).normalized(); L.append(p + Vector((-t.y, t.x, 0)) * .30 * s + Vector((0, 0, .085)))
            lock("rl", L, [.028] * len(L), .030, I, out=(0, 0, -99), mat="metal", k=1, seg=6, line=.008)
    for a, b in zip(P, P[1:]):
        n = max(1, int((b - a).length / .1))
        for i in range(n):
            p = a.lerp(b, i / n); _, pl, rv = fields(np.array([p.x]), np.array([p.y]))
            if pl[0] < .35 or rv[0] < .9: rail_(run); run = []; continue
            if last is None or (p - last).length > .34:
                last = p.copy(); run.append(p.copy()); t = (b - a).normalized(); g = math.degrees(math.atan2(t.y, t.x)) + 90
                box("tie", -.46, .46, -.075, .075, .0, .055, W1, c2=W2, rot=g + random.Random(int(p.y * 90)).uniform(-5, 5), at=(p.x, p.y), line=.010)
    rail_(run)


# ───────── 소품: 광산 ─────────
RK = {"mine": ("#5d5668", "#a89eaa"), "crypt": ("#565070", "#a19ab4"), "lava": ("#3d2f38", "#7d625f"), "temple": ("#b9aa90", "#f0e6d2"), "forest": ("#6f7568", "#c2c4a8"), "sky": ("#9aa8bc", "#f4f8ff"), "ice": ("#6f9cc8", "#eaf8ff"), "star": ("#3a2f6a", "#a08fd8")}[NAME]
def rk(s, seed, loc, moss=None, cuts=26): return boulder("rk", s, rgb(RK[0]), rgb(RK[1]), seed, None, loc, cuts, moss)


def wall(seed, h=1.0):
    """지역 테두리의 높은 바위"""
    q = random.Random(seed)
    rk((.95, .72, 1.25 * h), seed, (0, 0, .95 * h), None, 34); rk((.62, .55, .80 * h), seed + 1, (-.72, -.22, .55 * h)); rk((.60, .50, .62 * h), seed + 2, (.74, -.26, .42 * h)); rk((.40, .32, .30), seed + 3, (.10, -.66, .18), None, 18)
    if NAME == "mine":
        A, B = q.choice([(rgb("#3f8fe0"), rgb("#c8f4ff")), (rgb("#8a4fd0"), rgb("#f0d0ff"))])
        for i in range(5): crystal(None, (q.uniform(-.35, .5), -.55 + q.uniform(-.1, .1), .7 * h + q.uniform(-.3, .5)), (q.uniform(35, 60), q.uniform(-35, 35), 0), q.uniform(.22, .42), q.uniform(.05, .09), A, B)
    if NAME == "lava":
        for o in [o for o in bpy.data.objects if o.name.startswith("rk") and "layer" in o][-4:-1]:
            crack(o, [(-.22, .5 * h), (-.10, .25 * h), (-.18, 0), (-.05, -.3 * h)], .035, rgb("#ff7a2a")); crack(o, [(.25, .35 * h), (.16, .1 * h), (.22, -.12 * h)], .030, rgb("#ffb84a"))


def stalag(seed):
    q = random.Random(seed)
    for x, y, h, r in ((0, 0, 1.55, .36), (-.42, -.16, .85, .24), (.40, -.10, 1.05, .26), (.12, -.40, .48, .17)):
        rings("sg", [(0, r * 1.25, r * 1.15), (h * .18, r * .86, r * .8), (h * .45, r * .55, r * .52), (h * .75, r * .27, r * .26), (h, .015, .015)], lambda v, h=h: mix(rgb(RK[0]), rgb(RK[1]), min(1, v.z / h * 1.1)), loc=(x, y, 0), seg=16, wob=lambda a, k, s=q.random() * 6: 1 + .10 * math.sin(a * 5 + s + k * 9))


def crystals(seed, a, b, k=1.0):
    q = random.Random(seed); A, B = rgb(a), rgb(b)
    rk((.46 * k, .38 * k, .20 * k), seed, (0, 0, .08), None, 20)
    for i, (x, y, rx, ry, h, r) in enumerate(((0, .04, 4, 0, 1.15, .17), (-.20, 0, 6, -20, .82, .13), (.21, -.02, 6, 22, .88, .13), (-.05, -.20, 26, -8, .56, .10), (.16, -.18, 28, 16, .46, .09), (-.32, -.08, 12, -40, .46, .09), (.34, -.06, 10, 42, .42, .08))): crystal(None, (x * k, y * k, .08), (rx, ry, 0), h * k * q.uniform(.9, 1.1), r * k, A, B)


WD, WD2, IR = rgb("#b07a4a"), rgb("#6d452f"), rgb("#8c9bb4")
def cart():
    for x in (-.36, .36):
        for y in (-.30, .30): rings("wh", [(-.03, .13, .13), (.03, .13, .13)], IR, loc=(x, y, .13), rot=(90, 0, 0), seg=16, k=1, mat="metal")
    V = [Vector(p) for p in ((-.46, -.28, .20), (.46, -.28, .20), (.46, .28, .20), (-.46, .28, .20), (-.62, -.40, .72), (.62, -.40, .72), (.62, .40, .72), (-.62, .40, .72))]
    o = finish("tub", V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], lambda v: mix(WD2, WD, min(1, max(0, (v.z - .2) * 2))))
    for p in o.data.polygons: p.use_smooth = False
    for z, k in ((.70, 1.0), (.30, .80)): lock("bnd", [Vector((x * .64 * k, y * .42 * k, z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], [.035] * 5, .030, IR, k=1, out=(0, 0, z), mat="metal", seg=6)
    q = random.Random(2)
    for i in range(16):
        g = i % 3 == 0
        boulder("ore", (.12, .11, .10), rgb("#e0a030") if g else rgb("#6d6678"), rgb("#ffe890") if g else rgb("#aaa2b2"), i, None, (q.uniform(-.42, .42), q.uniform(-.24, .24), .76 + q.uniform(0, .10)), 14, mat="metal" if g else "cloth")


def props_frame():
    """갱목: 나무 기둥 문틀과 매단 등불"""
    for x in (-.95, .95): box("p", x - .11, x + .11, -.11, .11, 0, 1.95, WD, c2=WD2)
    box("b", -1.25, 1.25, -.13, .13, 1.90, 2.14, WD, c2=WD2)
    for s in (-1, 1): lock("br", [(.90 * s, -.02, 1.42), (.48 * s, -.02, 1.90)], [.07, .07], .06, WD2, out=(0, 9, 1.5), seg=6)
    lock("ch", [(.0, -.05, 1.92), (.0, -.05, 1.64)], [.012, .012], .010, IR, seg=6)
    rings("lm", [(1.34, .07, .07), (1.40, .11, .11), (1.54, .11, .11), (1.60, .05, .05)], rgb("#ffe08a"), loc=(0, -.05, 0), seg=8, k=1, mat="glow"); rings("lh", [(1.54, .14, .14), (1.64, .04, .04)], IR, loc=(0, -.05, 0), seg=8, k=1, mat="metal")


def crates():
    box("c1", -.30, .30, -.28, .28, 0, .52, WD, c2=WD2, rot=20, at=(-.24, .10)); box("l1", -.33, .33, -.31, .31, .44, .53, WD2, rot=20, at=(-.24, .10))
    box("c2", -.22, .22, -.20, .20, 0, .38, rgb("#c9955c"), c2=WD, rot=-18, at=(.36, -.18)); box("l2", -.24, .24, -.22, .22, .32, .39, WD2, rot=-18, at=(.36, -.18))
    # 기대 놓은 곡괭이
    lock("hd", [(.10, -.44, .02), (.22, -.12, .70)], [.028, .026], .026, WD2, out=(9, 0, 0), seg=8)
    lock("pk", [(-.06, -.18, .60), (.10, -.14, .72), (.22, -.12, .74), (.36, -.13, .70), (.50, -.16, .56)], [.008, .034, .044, .034, .006], .030, IR, out=(.2, 0, 0), mat="metal", seg=8)


def goldore():
    o = rk((.52, .42, .44), 21, (0, 0, .26)); q = random.Random(6)
    for i in range(9): boulder("g", (.085, .08, .075), rgb("#e0a030"), rgb("#fff0a0"), i, None, (q.uniform(-.34, .34), -.34 + q.uniform(0, .10), .14 + q.uniform(0, .42)), 12, mat="metal")


def shrooms():
    for x, y, h, r in ((-.16, 0, .42, .21), (.18, -.08, .30, .16), (.02, -.24, .18, .11)):
        rings("st", [(0, r * .32, r * .32), (h, r * .22, r * .22)], rgb("#e6f4ff"), loc=(x, y, 0), seg=12)
        rings("cp", [(h - .03, r * .95, r * .95), (h, r, r), (h + r * .45, r * .7, r * .7), (h + r * .72, r * .15, r * .15)], [rgb("#4fd8d0"), rgb("#6ff0e0"), rgb("#c8fff4")], loc=(x, y, 0), seg=20, mat="glow")


def shaft():
    """갱도 입구: 바위 언덕 속 어두운 굴과 갱목"""
    for p in (((1.75, 1.1, 1.75), 3, (0, .75, .85)), ((1.0, .85, 1.15), 4, (-1.65, .35, .55)), ((1.0, .85, 1.0), 5, (1.65, .35, .50)), ((.55, .5, .45), 6, (-1.55, -.50, .22)), ((.5, .45, .4), 7, (1.65, -.55, .20))): rk(p[0], p[1], p[2], None, 36)
    box("hole", -.80, .80, -.62, .2, 0, 1.42, rgb("#17121f"), mat="glow", line=0)
    for x in (-.92, .92): box("p", x - .15, x + .15, -.80, -.50, 0, 1.55, WD, c2=WD2)
    box("b", -1.25, 1.25, -.84, -.48, 1.50, 1.80, WD, c2=WD2)
    plate("sg", [(-.46, -.17), (.46, -.17), (.50, 0), (.46, .17), (-.46, .17), (-.50, 0)], .05, rgb("#e6b878"), edge=WD2, loc=(0, -.92, 1.66))
    for s in (-1, 1): lock("pk", [(-.20 * s, -1.0, 1.58), (.16 * s, -1.0, 1.75)], [.018, .018], .012, rgb("#6d452f"), mat="glow", line=0, seg=6); lock("pi", [(.05 * s, -1.02, 1.79), (.17 * s, -1.02, 1.755), (.24 * s, -1.02, 1.67)], [.005, .024, .004], .012, rgb("#6b7a94"), mat="glow", line=0, seg=6)
    for x, y, r in ((-.55, -.78, .10), (.60, -.80, .09)): rings("lm", [(1.02, .06, .06), (1.08, r, r), (1.22, r, r), (1.28, .05, .05)], rgb("#ffe08a"), loc=(x * 1.45, y - .12, 0), seg=8, k=1, mat="glow")
    A, B = rgb("#3f8fe0"), rgb("#c8f4ff")
    for i, (x, y, z, rx, ry) in enumerate(((-1.7, -.2, 1.25, 25, -15), (-1.45, -.3, 1.2, 35, 10), (1.75, -.2, 1.2, 25, 18), (.5, .1, 2.35, 12, 12), (.25, .0, 2.4, 14, -8))): crystal(None, (x, y, z), (rx, ry, 0), .55, .11, A, B)


def pedestal(A, B, D, r0=1.10):
    for z, r, h in ((0, r0, .16), (.16, r0 * .75, .16)): rings("step", [(z, r, r), (z + h * .7, r, r), (z + h, r * .97, r * .97), (z + h, r * .7, r * .7)], [D, A, B], seg=8, k=1, bottom=False)


def monument_():
    if NAME == "mine":  # 거대한 수정 심장
        pedestal(rgb("#9a93a4"), rgb("#c4bcc4"), rgb("#6d6680"))
        for x, y, rx, ry, h, r in ((0, .05, 0, 0, 2.05, .30), (-.34, 0, 4, -16, 1.40, .21), (.35, 0, 4, 17, 1.50, .21), (-.10, -.32, 22, -8, .90, .16), (.26, -.28, 24, 12, .74, .14), (-.52, -.10, 10, -38, .72, .13), (.54, -.08, 8, 40, .66, .13)): crystal(None, (x, y, .26), (rx, ry, 0), h, r, rgb("#3f9fe8") if abs(ry) < 20 else rgb("#9a5ae0"), rgb("#d8fbff") if abs(ry) < 20 else rgb("#f4dcff"))
        lock("rg", [(math.cos(t) * .72, math.sin(t) * .72, .36) for t in np.linspace(0, 2 * math.pi, 17)], [.05] * 3, .05, rgb("#f0bd58"), out=(0, 0, .36), mat="metal")
    elif NAME == "crypt":  # 초록 불꽃을 인 수호 석상
        A, B, D = rgb("#8f8aa4"), rgb("#bdb8cc"), rgb("#5f5a7a")
        pedestal(A, B, D)
        rings("ped", [(.32, .44, .44), (.42, .42, .42), (.50, .32, .32), (.86, .30, .30), (.94, .42, .42), (1.02, .42, .42)], [D, A, B, A, B], seg=8, k=1)
        rings("rb", [(1.0, .34, .30), (1.3, .25, .22), (1.75, .20, .17), (1.95, .22, .17), (2.02, .08, .08)], [D, A, B], seg=24, wob=lambda a, k: 1 + .07 * math.sin(a * 9) * (1 - k))
        ball("hd", (.19, .18, .20), B, loc=(0, -.03, 2.18)); ball("hood", (.225, .20, .24), A, loc=(0, .03, 2.21), squash=lambda v: Vector((v.x, max(v.y, -.06), v.z)))
        for s in (-1, 1):
            lock("arm", [(.20 * s, -.02, 1.88), (.27 * s, -.16, 1.66), (.06 * s, -.32, 1.64)], [.08, .075, .06], .07, A, out=(0, 0, 1.7))
            for i in range(5): lock("wg", [(.12 * s, .12, 1.72 + i * .05), (.42 * s, .20, 2.05 + i * .10 - .1), ((.62 + .05 * i) * s, .22, 1.62 + i * .24)], [.05, .10, .008], .025, A, B, out=(0, -4, 1.8))
        J = {}; flame(None, (0, -.40, 1.66), .50, .13, "f", J, 6, ("#1f9a62", "#5af0a0", "#e6ffe0")); rings("bowl", [(1.58, .06, .06), (1.68, .17, .17), (1.72, .16, .16)], rgb("#d8a848"), loc=(0, -.40, 0), seg=16, mat="metal")
    elif NAME == "lava":  # 타오르는 불의 제단
        A, B, D = rgb("#6b5458"), rgb("#93767a"), rgb("#3d2f38")
        pedestal(A, B, D)
        rings("ped", [(.32, .46, .46), (.55, .34, .34), (.95, .30, .30), (1.10, .58, .58), (1.30, .74, .74), (1.36, .74, .74), (1.36, .60, .60), (1.26, .55, .55)], [D, A, A, B, A, B, D], seg=8, k=1, top=False)
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4; d = Vector((math.cos(a), math.sin(a), 0)); lock("sp", [d * .80 + Vector((0, 0, .20)), d * 1.02 + Vector((0, 0, .75)), d * .88 + Vector((0, 0, 1.30))], [.14, .10, .008], .10, D, B, out=(0, 0, .5), seg=8)
        J = {}; flame(None, (0, 0, 1.20), 1.45, .48, "f", J, 9)
        for i in range(8):
            a = i * math.pi / 4 + math.pi / 8; plate("rn", [(0, -.10), (.05, 0), (0, .10), (-.05, 0)], .012, rgb("#ffb84a"), loc=(math.cos(a) * .315, math.sin(a) * .315, .74), rot=(0, 0, math.degrees(a) + 90), mat="glow", line=0)
    else:  # 황금 용의 알
        A, B, D = rgb("#ece4d4"), rgb("#fffaf0"), rgb("#c9b890")
        pedestal(A, B, D); G = rgb("#f0bd58")
        rings("ped", [(.32, .46, .46), (.44, .44, .44), (.52, .32, .32), (.92, .28, .28), (1.02, .44, .44), (1.12, .46, .46)], [A, G, B, A, G], seg=16, k=1)
        for i in range(9):
            a = 2 * math.pi * i / 9; d = Vector((math.cos(a), math.sin(a), 0)); lock("nest", [d * .22 + Vector((0, 0, 1.10)), d * .44 + Vector((0, 0, 1.24)), d * .50 + Vector((0, 0, 1.52))], [.13, .10, .006], .03, G, rgb("#fff0b0"), out=(0, 0, 1.3), mat="metal")
        ball("egg", (.38, .38, .54), lambda v: mix(rgb("#e08a2a"), rgb("#fff0a8"), max(0, min(1, v.z / .9 + .5))), loc=(0, 0, 1.72), mat="metal", seg=34, n=13, squash=lambda v: Vector((v.x * (1 - .18 * v.z), v.y * (1 - .18 * v.z), v.z)))
        for i in range(13):
            a, e = i * 2.4, -.9 + i * .14; d = Vector((math.cos(a) * math.cos(e) * .375, math.sin(a) * math.cos(e) * .375, math.sin(e) * .53)); ball("sc", (.07, .07, .05), rgb("#4fd0c8"), loc=Vector((0, 0, 1.72)) + d, seg=10, n=4, line=.006, mat="metal")
        lock("hal", [(math.cos(t) * .74, .1, 1.80 + math.sin(t) * .74) for t in np.linspace(0, 2 * math.pi, 21)], [.035] * 3, .035, G, out=(0, .1, 1.8), mat="metal")
        for i in range(10): a = 2 * math.pi * i / 10; lock("ray", [(math.cos(a) * .76, .1, 1.8 + math.sin(a) * .76), (math.cos(a) * (.98 if i % 2 else 1.10), .1, 1.8 + math.sin(a) * (.98 if i % 2 else 1.10))], [.06, .004], .03, G, out=(0, 9, 1.8), mat="metal", seg=6)


# ───────── 소품: 묘지 ─────────
GS, GS2 = rgb("#7d7894"), rgb("#bdb8cc")
def grave(kind):
    c = lambda v: mix(GS, GS2, max(0, min(1, v.z * .9 + .5)))
    box("bs", -.36, .36, -.16, .16, 0, .14, GS2, c2=GS)
    if kind == 0:
        o = plate("hs", [(-.27, -.40), (.27, -.40), (.27, .18), (.20, .34), (.07, .43), (-.07, .43), (-.20, .34), (-.27, .18)], .09, c, bev=.10, edge=GS, loc=(0, 0, .52), rot=(-4, 3, 0))
        for i, w in enumerate((.13, .16, .10)): lock("tx", [(-w, -.105, .66 - i * .10), (w, -.105, .66 - i * .10)], [.012, .012], .008, rgb("#5b5676"), mat="glow", line=0, seg=6)
    elif kind == 1:
        box("cv", -.085, .085, -.08, .08, .10, 1.18, GS2, c2=GS); box("ch", -.33, .33, -.085, .085, .74, .90, GS2, c2=GS)
        rings("rn", [(-.03, .20, .20), (.03, .20, .20), (.03, .14, .14), (-.03, .14, .14)], GS2, loc=(0, 0, .82), rot=(90, 0, 0), seg=20, k=1, top=False, bottom=False)
    else:
        plate("hs", [(-.27, -.40), (.27, -.40), (.27, .02), (.10, .12), (.02, .02), (-.12, .20), (-.27, .10)], .09, c, bev=.10, edge=GS, loc=(0, 0, .52), rot=(-8, -5, 0)); rk((.16, .13, .10), 4, (.42, -.26, .07), None, 14); rk((.10, .10, .08), 7, (.18, -.36, .05), None, 12)
    q = random.Random(kind)
    foliage([((-.30, -.14, .05), (.16, .10, .08)), ((.30, -.12, .05), (.14, .10, .07))], 130, .065, "#3d5a66", "#8fb09a", kind + 3)
    for i in range(3): blossom(Vector((q.uniform(-.2, .2), -.24, .10)), rgb("#c9a8ff"), .05)


def deadtree(seed, s=1.0, leaf=None):
    c, c2 = (rgb("#6a5a72"), rgb("#3a3048")) if NAME != "lava" else (rgb("#4a383c"), rgb("#241b24"))
    trunk(1.5 * s, .19 * s, .12, 5, c, c2); q = random.Random(seed)
    for i in range(7):
        a = i * 2.3 + seed; z = (1.0 + .11 * i) * s; d = Vector((math.cos(a), math.sin(a) * .7, 0)); L = q.uniform(.55, .95) * s
        p0, p1, p2 = Vector((0, .02 * i, z)), d * L * .55 + Vector((0, 0, z + .22 * s)), d * L + Vector((0, 0, z + q.uniform(.42, .72) * s))
        lock("br", [p0, p1, p2], [.075 * s, .050 * s, .008], .06 * s, c2, c, out=(0, 0, 9), seg=8)
        t = d.cross(Vector((0, 0, 1))); lock("tw", [p1, p1 + (d * .2 + t * .24 * (1 if i % 2 else -1)) * s + Vector((0, 0, .26 * s))], [.032 * s, .005], .028 * s, c2, c, out=(0, 0, 9), seg=6)
        if leaf: foliage([(tuple(p2), (.34 * s, .30 * s, .22 * s))], 240, .085, leaf[0], leaf[1], seed + i)
        if NAME == "lava" and i % 2: ball("emb", .035, rgb("#ff8a2a"), loc=p2, mat="glow", seg=8, n=4, line=0)


def pinec(seed, s, lo, hi):
    trunk(1.0 * s, .15 * s, 0, 4, rgb("#5d4c62"), rgb("#35293f"))
    foliage([((0, 0, (.95 + i * .55) * s), ((1.02 - i * .185) * s, (.98 - i * .18) * s, .40 * s)) for i in range(5)], int(4300 * s), .11, lo, hi, seed)


def tomb():
    """납골당: 기둥 둘, 뾰족 지붕, 푸른 빛이 새는 문"""
    A, B, D = rgb("#9a95ac"), rgb("#c9c4d6"), rgb("#5b5676")
    for i, (w, z) in enumerate(((1.75, 0), (1.55, .16))): box("st", -w, w, -1.30 + i * .18, 1.2, z, z + .17, B, c2=A)
    box("wl", -1.25, 1.25, -.75, 1.0, .32, 1.75, A, c2=D)
    for x in (-1.12, 1.12):
        rings("cl", [(.32, .20, .20), (.44, .16, .16), (1.62, .14, .14), (1.72, .21, .21), (1.80, .21, .21)], [B, A, B], loc=(x, -.92, 0), seg=14, k=1)
    o = finish("ped", [Vector((-1.55, -1.12, 1.78)), Vector((1.55, -1.12, 1.78)), Vector((0, -1.12, 2.62)), Vector((-1.55, 1.05, 1.78)), Vector((1.55, 1.05, 1.78)), Vector((0, 1.05, 2.62))], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (2, 1, 4, 5), (0, 3, 4, 1)], [B, A, rgb("#6d63a0"), rgb("#6d63a0"), A])
    for p in o.data.polygons: p.use_smooth = False
    box("dr", -.46, .46, -.82, -.7, .32, 1.42, rgb("#bfffd0"), mat="glow", c2=rgb("#4fd890")); box("drl", -.62, -.44, -.90, -.70, .32, 1.50, D); box("drr", .44, .62, -.90, -.70, .32, 1.50, D); box("drt", -.62, .62, -.90, -.70, 1.40, 1.56, D)
    for i in range(4): box("bar", -.36 + i * .22, -.32 + i * .22, -.86, -.83, .32, 1.40, rgb("#2f2944"), line=.006)
    skull(joint("sk", None, (0, -1.16, 1.88)), .20, .72, "#6affb0"); rings("top", [(2.55, .10, .10), (2.75, .06, .06), (2.95, .10, .10), (3.05, .01, .01)], B, loc=(0, -1.0, 0), seg=8, k=1)
    for x in (-1.5, 1.5): rings("cd", [(.34, .07, .07), (.62, .065, .065)], rgb("#fff0dc"), loc=(x, -1.02, 0), seg=10); J = {}; flame(None, (x, -1.02, .64), .24, .055, "f", J, 4, ("#1f9a62", "#5af0a0", "#e6ffe0"))


def candles():
    rk((.36, .28, .14), 3, (0, 0, .05), None, 18); skull(joint("s", None, (.02, .02, .10)), .20, .66, "#6affb0")
    for i, (x, y, h) in enumerate(((-.32, -.08, .34), (.34, -.04, .26), (-.18, -.24, .18), (.22, -.24, .14))): rings("cd", [(0, .06, .06), (h, .052, .052)], rgb("#fff0dc"), loc=(x, y, .05), seg=10); J = {}; flame(None, (x, y, h + .05), .18, .040, "f%d" % i, J, 4)


def coffin():
    O = [(-.26, -.70), (.26, -.70), (.40, .28), (.22, .72), (-.22, .72), (-.40, .28)]
    for k, z, c in ((1.0, .13, rgb("#6d4a5c")), (.90, .30, rgb("#8f6478"))): plate("cf", [(x * k, y * k) for x, y in O], .13 if k == 1 else .06, c, bev=.05, edge=rgb("#4a3044"), loc=(0, 0, z), rot=(-90, 0, 28))
    R_ = Matrix.Rotation(math.radians(28), 3, "Z"); G = rgb("#d8a848")
    for a, b in (((0, -.40), (0, .46)), ((-.18, .18), (.18, .18))): lock("cx", [R_ @ Vector((a[0], a[1], .375)), R_ @ Vector((b[0], b[1], .375))], [.035, .035], .016, G, out=(0, 0, -9), mat="metal", seg=6, line=.007)


def ironfence():
    I = rgb("#453f5c")
    for i in range(7):
        x = (i - 3) * .28; big = i % 6 == 0
        rings("ps", [(0, .04 if big else .022, .04 if big else .022), (.72, .04 if big else .020, .04 if big else .020), (.76, .06 if big else .035, .06 if big else .035), (.92, .003, .003)], I, loc=(x * .7071, x * .7071, 0), seg=8, k=1, mat="metal", line=.009)
    for z in (.18, .60): lock("rl", [(-.86 * .7071, -.86 * .7071, z), (.86 * .7071, .86 * .7071, z)], [.022, .022], .02, I, out=(0, 0, -9), mat="metal", seg=6, line=.009)


# ───────── 소품: 용암동굴 ─────────
def columns(seed, k=1.0):
    """주상절리: 여섯모 돌기둥 묶음"""
    q = random.Random(seed); A, B = rgb("#3a2d38"), rgb("#8a6c6c")
    for i, (x, y) in enumerate(((0, .25), (-.42, .10), (.42, .12), (-.21, -.22), (.23, -.20), (-.66, -.20), (.66, -.18), (0, -.60))):
        h = q.uniform(1.4, 2.5) * k * (1 - .45 * max(0, -y)) * (1 - .3 * abs(x)); r = .245
        rings("hx", [(0, r, r), (h - .05, r, r), (h, r * .86, r * .86)], lambda v, h=h: B if v.z > h - .02 else mix(A, B, v.z / h * .55), loc=(x, y, 0), rot=(0, 0, 30), seg=6, k=1)
    for i in range(3): a = q.uniform(-.6, .6); lock("lv", [(a, -.55, q.uniform(.5, .9)), (a + .05, -.72, .35), (a - .02, -.82, .02)], [.035, .06, .09], .03, rgb("#ffe27a"), rgb("#ff7a2a"), out=(a, 5, .4), mat="glow", seg=8)


def spike(seed):
    q = random.Random(seed)
    for x, y, h, r, l in ((0, 0, 1.7, .34, .18), (-.38, -.12, 1.05, .24, -.22), (.38, -.10, 1.2, .25, .30), (.05, -.36, .6, .18, 0)): lock("sp", [(x, y, -.05), (x + l * .4, y, h * .5), (x + l * 1.4, y, h)], [r, r * .7, .012], r * .85, rgb("#2f2530"), rgb("#93706c"), out=(x, 9, 0), seg=8)
    rk((.50, .40, .22), seed, (0, 0, .08), None, 20); ball("pool", (.30, .16, .03), rgb("#ffb84a"), loc=(.05, -.50, .02), mat="glow", seg=18, n=4, line=0)


def ribs():
    """땅에 묻힌 용의 갈비뼈"""
    A, B = rgb("#e8d8bc"), rgb("#fff6e2")
    lock("spn", [(-1.05, .28, .06), (0, .34, .16), (1.05, .28, .05)], [.10, .13, .07], .10, A, out=(0, 0, -9))
    for i in range(5):
        x = -.84 + i * .42; h = 1.0 - abs(i - 2) * .16
        for s in (-1, 1): lock("rb", [(x, .30, .12), (x + .05, .30 + .48 * s, h * .75), (x + .10, .30 + .30 * s - .05, h * 1.1)], [.075, .065, .010], .06, A, B, out=(x, .30, .3), seg=8)


def brazier():
    I = {"lava": rgb("#54424c"), "temple": rgb("#e0ae4a")}.get(NAME, rgb("#54424c"))
    for i in range(3): a = i * 2.094 + .5; d = Vector((math.cos(a), math.sin(a), 0)); lock("lg", [d * .34, d * .12 + Vector((0, 0, .38)), d * .26 + Vector((0, 0, .72))], [.035, .032, .035], .03, I, out=(0, 0, .3), mat="metal", seg=8)
    rings("bw", [(.60, .12, .12), (.74, .34, .34), (.84, .38, .38), (.86, .33, .33), (.80, .28, .28)], I, seg=20, k=1, mat="metal", top=False)
    J = {}; flame(None, (0, 0, .76), .78, .24, "f", J, 7, ("#ff4a1a", "#ff9a2e", "#fff08a") if NAME == "lava" else ("#3f9fe0", "#8fe4ff", "#f0ffff"))


def tower():
    """이프리트의 불문: 흑요석 성문과 용암 폭포"""
    A, B, D = rgb("#4a3a44"), rgb("#7f666a"), rgb("#2a2029")
    for s in (-1, 1):
        rings("tw", [(0, .78, .78), (.3, .66, .66), (1.9, .56, .56), (2.0, .72, .72), (2.25, .72, .72)], [A, A, D, B], loc=(1.35 * s, .3, 0), seg=8, k=1)
        for i in range(8): a = i * math.pi / 4 + .39; lock("mr", [(1.35 * s + math.cos(a) * .60, .3 + math.sin(a) * .60, 2.2), (1.35 * s + math.cos(a) * .72, .3 + math.sin(a) * .72, 2.62)], [.16, .02], .12, A, B, out=(1.35 * s, .3, 2.3), seg=6)
        box("wn", 1.35 * s - .11, 1.35 * s + .11, -.32, -.24, 1.05, 1.50, rgb("#ffd05a"), mat="glow", c2=rgb("#ff8a2a"))
        lock("hn", [(1.35 * s, .3, 2.2), (1.55 * s, .3, 2.9), (1.10 * s, .2, 3.35)], [.24, .16, .01], .2, rgb("#ffe9c0"), rgb("#a8623a"), out=(0, 9, 2.5))
    box("wl", -1.0, 1.0, .0, .7, 0, 1.75, A, c2=D); box("lt", -1.1, 1.1, -.12, .75, 1.65, 2.05, B, c2=A)
    box("gt", -.62, .62, -.08, .05, 0, 1.42, rgb("#ffe27a"), mat="glow", c2=rgb("#ff7a2a"))
    for i in range(5): box("br", -.52 + i * .24, -.46 + i * .24, -.14, -.09, 0, 1.44, D, line=.007)
    plate("em", [(0, .22), (.12, 0), (0, -.20), (-.12, 0)], .05, rgb("#ff5a3c"), edge=rgb("#e0ae4a"), loc=(0, -.18, 1.85), mat="metal")


# ───────── 소품: 성전 ─────────
MB, MB2, GD = rgb("#fbf6ea"), rgb("#cbbfa8"), rgb("#f0bd58")
def pillar(broken=False):
    h = 1.05 if broken else 2.5
    box("bs", -.40, .40, -.40, .40, 0, .18, MB, c2=MB2, rot=45)
    L = [(.18, .34, .34), (.28, .30, .30), (.34, .255, .255), (h, .225, .225)]
    rings("sh", L, lambda v: mix(MB2, MB, min(1, v.z / 1.2 + .3)), seg=40, k=1, wob=lambda a, k: 1 - .055 * abs(math.sin(a * 6)))
    if broken:
        rk((.24, .24, .14), 3, (0, 0, h), None, 18); rings("fl", [(-.42, .22, .22), (.42, .22, .22)], MB, loc=(.62, -.32, .22), rot=(0, 90, 32), seg=30, k=1, wob=lambda a, k: 1 - .055 * abs(math.sin(a * 6))); rk((.17, .15, .12), 5, (-.46, -.36, .07), None, 14)
        foliage([((-.10, -.24, .30), (.22, .14, .20))], 180, .07, "#7fa05a", "#d0e48f", 4)
    else:
        rings("nk", [(h - .02, .25, .25), (h + .06, .27, .27)], GD, seg=30, k=1, mat="metal"); rings("cp", [(h + .05, .25, .25), (h + .20, .38, .38)], MB, seg=30, k=2); box("ab", -.42, .42, -.42, .42, h + .18, h + .34, MB, c2=MB2, rot=45)
        J = {}; flame(None, (0, 0, h + .30), .50, .15, "f", J, 6, ("#3f9fe0", "#8fe4ff", "#f0ffff"))


def cypress(seed, s=1.0):
    trunk(.55 * s, .13 * s, 0, 4)
    foliage([((0, 0, (.75 + i * .42) * s), ((.52 - i * .070) * s, (.50 - i * .070) * s, .42 * s)) for i in range(6)], int(3300 * s), .095, "#4f8a6a", "#cfe88a", seed, warm="#fff0a8")


def statue():
    """앉은 용 석상"""
    A, B = rgb("#b9ac94"), rgb("#fff8ea"); c = lambda v: mix(A, B, max(0, min(1, v.z * 1.3 + .5)))
    box("b1", -.62, .62, -.52, .52, 0, .30, MB, c2=MB2); box("b2", -.52, .52, -.42, .42, .30, .46, GD, mat="metal")
    ball("bd", (.33, .32, .42), c, loc=(0, .06, .84)); lock("nk", [(0, -.02, 1.05), (0, -.10, 1.38), (0, -.20, 1.58)], [.22, .17, .17], .17, B, out=(0, 5, 1.2)); ball("hd", (.21, .21, .18), c, loc=(0, -.24, 1.68)); rings("sn", [(0, .13, .10), (.18, .08, .065), (.21, .03, .03)], B, loc=(0, -.40, 1.64), rot=(90, 0, 0), seg=18)
    for s in (-1, 1):
        ball("ey", (.03, .02, .035), rgb("#6ff0ff"), loc=(.10 * s, -.42, 1.72), mat="glow", seg=10, n=4, line=0)
        lock("hn", [(.09 * s, -.14, 1.80), (.17 * s, .0, 1.98), (.15 * s, .16, 2.06)], [.06, .045, .005], .05, GD, out=(0, 9, 1.8), mat="metal", seg=8)
        ball("ft", (.12, .20, .10), B, loc=(.20 * s, -.26, .54)); lock("ar", [(.22 * s, -.10, 1.0), (.25 * s, -.26, .78), (.20 * s, -.32, .54)], [.10, .085, .07], .08, B, out=(0, 0, .8))
        for i in range(4): lock("wg", [(.16 * s, .22, 1.12), ((.50 + .06 * i) * s, .34, 1.62 - i * .10), ((.80 - .02 * i) * s, .36, 1.52 - i * .30)], [.06, .11, .01], .03, A, B, out=(0, -5, 1.2))


def banner():
    rings("pl", [(0, .13, .13), (.08, .10, .10), (.12, .04, .04), (2.2, .032, .032), (2.26, .07, .07), (2.42, .01, .01)], GD, seg=12, k=1, mat="metal")
    lock("ar", [(-.40, -.02, 2.05), (.40, -.02, 2.05)], [.03, .03], .03, GD, out=(0, 9, 2), mat="metal", seg=6)
    lock("cl", [(0, -.06, 2.04), (0, -.10, 1.45), (0, -.05, .82)], [.34, .34, .27], .018, rgb("#c8384a"), rgb("#8a2444"), out=(0, 9, 1.4)); plate("em", star(.17, .075, 5), .02, rgb("#ffe08a"), edge=GD, loc=(0, -.13, 1.50), mat="metal", line=.008)


def urn():
    rings("ur", [(0, .20, .20), (.06, .17, .17), (.12, .12, .12), (.32, .27, .27), (.56, .29, .29), (.74, .17, .17), (.82, .22, .22), (.86, .20, .20)], [GD, MB, MB, rgb("#4fb8c0"), MB, GD], seg=26, k=2)
    foliage([((0, 0, .98), (.27, .25, .19))], 330, .075, "#5f9a5a", "#d0e88f", 8)
    for i in range(6): a = i * 1.05 - 2.6; blossom(Vector((math.cos(a) * .22, -.12 + math.sin(a) * .12, 1.05 + .04 * (i % 2))), rgb(("#ff9fb8", "#ffffff", "#ffd86a")[i % 3]), .06)


def shrine():
    """작은 신전: 계단, 기둥 넷, 금빛 박공지붕"""
    for i, w in enumerate((1.85, 1.65, 1.45)): box("st", -w, w, -1.35 + i * .16, 1.2, i * .13, (i + 1) * .13, MB, c2=MB2)
    box("in", -1.05, 1.05, -.35, .95, .39, 1.95, rgb("#e6d8bc"), c2=MB2); box("dr", -.42, .42, -.42, -.33, .39, 1.55, rgb("#c8f6ff"), mat="glow", c2=rgb("#5fc0e0"))
    for s in (-1, 1): box("dj", .42 * s - .07, .42 * s + .07, -.46, -.32, .39, 1.62, GD, mat="metal")
    box("dt", -.52, .52, -.46, -.32, 1.52, 1.66, GD, mat="metal")
    for x in (-1.22, -.72, .72, 1.22): rings("cl", [(.39, .17, .17), (.50, .13, .13), (1.82, .115, .115), (1.92, .18, .18), (2.0, .18, .18)], [MB, MB, MB, GD], loc=(x, -.88, 0), seg=16, k=1)
    box("ar", -1.55, 1.55, -1.12, 1.1, 1.98, 2.16, MB, c2=MB2)
    o = finish("ped", [Vector((-1.68, -1.22, 2.15)), Vector((1.68, -1.22, 2.15)), Vector((0, -1.22, 2.95)), Vector((-1.68, 1.2, 2.15)), Vector((1.68, 1.2, 2.15)), Vector((0, 1.2, 2.95))], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (2, 1, 4, 5), (0, 3, 4, 1)], [MB, MB2, rgb("#e0a03c"), rgb("#f4c868"), MB2])
    for p in o.data.polygons: p.use_smooth = False
    ball("sun", (.21, .06, .21), rgb("#ffe08a"), loc=(0, -1.24, 2.44), mat="metal", seg=20, n=8)
    for s in (-1, 1): lock("cr", [(1.62 * s, -1.2, 2.2), (1.86 * s, -1.2, 2.34), (1.82 * s, -1.2, 2.58)], [.09, .07, .006], .06, GD, out=(0, 9, 2.4), mat="metal", seg=8)
    lock("fn", [(0, -1.2, 2.90), (0, -1.2, 3.10), (0, -1.2, 3.36)], [.07, .09, .004], .07, GD, out=(0, 9, 3), mat="metal", seg=8)


def turned(f, deg):
    """마당을 비스듬히 바라보게 돌린 건물"""
    before = set(bpy.data.objects); f(); R_ = Matrix.Rotation(math.radians(deg), 4, "Z"); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        if o.parent is None: o.matrix_world = R_ @ o.matrix_world


SETS = {
    "mine": dict(wall1=lambda: wall(3), wall2=lambda: wall(11, .82), stalag1=lambda: stalag(1), stalag2=lambda: stalag(6), cry1=lambda: crystals(4, "#3f8fe0", "#c8f4ff"), cry2=lambda: crystals(9, "#8a4fd0", "#f0d0ff", .85), cart=cart, frame=props_frame, crates=crates, goldore=goldore, shrooms=shrooms, house=lambda: turned(shaft, 32)),
    "crypt": dict(pine1=lambda: pinec(2, 1, "#2a4458", "#6f9a94"), pine2=lambda: pinec(7, .82, "#33405e", "#7f8fae"), dead1=lambda: deadtree(1), dead2=lambda: deadtree(4, 1.05, ("#4a3a78", "#a88ad0")), grave1=lambda: grave(0), grave2=lambda: grave(1), grave3=lambda: grave(2), candles=candles, coffin=coffin, fence=ironfence, rock1=lambda: rk((.45, .38, .34), 5, (0, 0, .20)), house=lambda: turned(tomb, -36)),
    "lava": dict(col1=lambda: columns(2), col2=lambda: columns(8, .72), wall1=lambda: wall(5), spike1=lambda: spike(3), spike2=lambda: spike(9), dead1=lambda: deadtree(2, .95), ribs=ribs, brazier=brazier, cry1=lambda: crystals(5, "#c4302a", "#ffd08a", .8), rock1=lambda: rk((.48, .40, .36), 5, (0, 0, .20)), house=lambda: turned(tower, 32)),
    "temple": dict(pillar=pillar, broken=lambda: pillar(True), cyp1=lambda: cypress(3), cyp2=lambda: cypress(8, .8), bloom1=lambda: oak(12, "#d8a04a", "#fff0b0", .92, True), statue=statue, banner=banner, urn=urn, brazier=brazier, bush1=lambda: bush(3, ("#5f8f5a", "#cfe08a"), "#ffd86a"), house=lambda: turned(shrine, -36)),
}.get(NAME, {})
env.PROPS.update(SETS)
if NAME != "forest": env.PROPS["monument"] = monument_
NEW = [*SETS, "monument", "lantern", "railf"]
env.SOLID.update(wall1=1.05, wall2=1.0, stalag1=.6, stalag2=.6, cry1=.5, cry2=.45, cart=.62, frame=0, crates=.55, goldore=.5, shrooms=.3, house=1.95, pine1=.45, pine2=.4, dead1=.4, dead2=.4, grave1=.42, grave2=.4, grave3=.42, candles=.42, coffin=.7, rock1=.5, col1=.95, col2=.9, spike1=.6, spike2=.6, ribs=1.0, brazier=.42, pillar=.5, broken=.62, cyp1=.45, cyp2=.4, bloom1=.5, statue=.72, banner=.2, urn=.35, bush1=.5)
PLAN = {  # 손으로 놓은 것 · 빽빽한 테두리 · 빈터에 흩뿌릴 것
    "mine": ([("house", -5.6, -5.6), ("cart", 1.9, -5.6), ("cart", -5.2, 14.2), ("frame", 6.4, 5.2), ("crates", -7.6, -7.4), ("crates", 5.6, 5.9), ("goldore", 5.0, -7.2), ("goldore", -5.0, 5.4), ("cry1", 7.6, -10.5), ("cry2", -7.6, 13.0), ("cry2", 5.6, 3.4), ("cry1", -4.8, 2.9), ("shrooms", 4.4, -4.0), ("shrooms", 4.6, 14.6)], ["wall1", "wall1", "wall2", "wall2", "stalag1", "stalag2", "cry1"], ["stalag1", "stalag2", "goldore", "cry1", "cry2", "shrooms", "shrooms", "crates"]),
    "crypt": ([("house", 5.6, 6.0), ("grave1", -4.8, 5.0), ("grave2", -6.3, 5.0), ("grave3", -7.8, 5.0), ("grave2", -4.8, 7.0), ("grave1", -6.3, 7.0), ("grave1", -7.8, 7.0), ("fence", -9.0, 5.2), ("coffin", 3.9, 12.6), ("candles", 3.2, 3.9), ("candles", -4.4, -5.0), ("dead1", 5.2, -4.8), ("dead2", -6.4, -6.6), ("dead2", 7.6, 14.0), ("grave3", 7.0, -7.2), ("grave1", 8.5, -7.4)], ["pine1", "pine1", "pine2", "pine2", "dead1", "dead2"], ["grave1", "grave2", "grave3", "dead1", "rock1", "candles", "rock1", "coffin"]),
    "lava": ([("house", -5.6, 6.0), ("brazier", -3.0, 5.2), ("brazier", 4.6, 4.4), ("ribs", 5.6, -5.6), ("ribs", -6.4, -9.8), ("spike1", -5.0, -4.6), ("cry1", 5.0, 7.2), ("dead1", 7.6, 3.4), ("dead1", -7.6, 15.0), ("spike2", 7.4, -11.5), ("cry1", -4.6, -13.5)], ["col1", "col1", "col2", "col2", "wall1", "spike1", "spike2"], ["spike1", "spike2", "rock1", "cry1", "dead1", "rock1", "brazier"]),
    "temple": ([("house", 5.8, 6.4), ("statue", -3.6, 5.2), ("statue", 2.6, 8.4), ("pillar", -4.6, -3.2), ("pillar", 4.6, -3.2), ("pillar", -4.6, 3.0), ("broken", 4.6, 2.9), ("banner", -2.0, -6.2), ("banner", 2.8, -6.2), ("urn", -2.6, 8.6), ("urn", 2.9, 5.0), ("brazier", -6.6, 8.0), ("bloom1", -8.0, 11.5), ("bloom1", 7.0, -8.0), ("broken", -6.6, -7.4), ("bloom1", 6.6, 14.0)], ["cyp1", "cyp1", "cyp2", "bloom1", "pillar", "cyp2", "bush1"], ["bush1", "urn", "broken", "cyp2", "bush1", "brazier"]),
}.get(NAME, {})


WILD = {  # 쉼터 가운데 넷 · 둘레 · 작은 숲
    "mine": (("cart", "cry1", "goldore", "cry2"), ("crates", "shrooms", "cry2", "goldore"), ("stalag1", "stalag2", "wall2", "stalag1", "cry1")),
    "crypt": (("coffin", "dead2", "candles", "grave1"), ("grave1", "candles", "grave2", "grave3"), ("pine1", "pine2", "dead1", "dead2", "pine2")),
    "lava": (("ribs", "brazier", "cry1", "spike1"), ("brazier", "spike2", "cry1", "rock1"), ("col1", "col2", "spike1", "spike2", "dead1")),
    "temple": (("statue", "pillar", "bloom1", "statue"), ("pillar", "urn", "broken", "bush1"), ("cyp1", "cyp2", "bloom1", "cyp1", "bush1")),
}.get(NAME, {})


def layout():
    P = [("monument", 0, 0), *[("lantern", x, y) for x, y in ((-2.9, -3.3), (2.9, 3.3), (-2.9, 3.5), (3.1, -3.1))], *[("railf", x + s * 1.02, y) for x, y in env.BRIDGES for s in (-1, 1)], *PLAN[0]]
    for n, x, y in PLAN[0]:  # 손으로 놓은 것이 길이나 물 위면 알려 준다
        a, b, c = fields(np.array([x]), np.array([y]))
        if a[0] < .3 or c[0] < .5 or b[0] < .2: print("!! on path/water:", n, x, y, a, b, c)
    r = random.Random(3)
    big = lambda n: 1.35 if n in ("wall1", "wall2", "col1", "col2") else 1
    def free(x, y, gap, water=.9):
        a, b, c = fields(np.array([x]), np.array([y]))
        return a[0] > .8 and b[0] > .8 and c[0] > water and all(math.hypot(x - q[1], y - q[2]) > gap * (1.9 if q[0] == "house" else big(q[0])) for q in P)
    wilds(P, r, free, *WILD)
    for k in range(int(5000 * AREA)):
        x, y = r.uniform(-W / 2 - 1, W / 2 + 1), r.uniform(-H / 2 - 3, H / 2 + 1); n = r.choice(PLAN[1])
        if edge(x, y) > .2 and free(x, y, 1.75 * (1.12 if big(n) > 1 else 1), .7): P.append((n, x, y))
    for k in range(int(240 * AREA)):
        x, y = r.uniform(-W / 2 + 4.7, W / 2 - 4.7), r.uniform(-H / 2 + 5, H / 2 - 5); n = r.choice(PLAN[2])
        if free(x, y, 3.0): P.append((n, x, y))
    return P


if __name__ == "__main__":
    A = sys.argv[sys.argv.index("--") + 2:]
    os.makedirs(os.path.join(OUT, NAME), exist_ok=True)
    if A[0] == "props": bake_props(A[1:] or NEW, NAME)
    elif A[0] == "ground": env.ground_scene = ground; bake_ground(layout(), NAME)
    else: bake_data(layout(), NAME)
