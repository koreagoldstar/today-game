"""새벽마을. env.py 의 땅 만드는 법을 그대로 쓰고 길 · 광장 · 개울 자리와 건물만 바꾼다.
blender -P town.py -- props [이름…] | ground | data"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import env
from env import *

W, H, env.W, env.H, env.AREA = 30.0, 40.0, 30.0, 40.0, 1.0
env.PATHS.clear()
env.ROAD = curve([(0.4, -30), (0.3, -9), (0, -4), (0, 3), (-0.4, 8), (0, 13), (0.6, 30)])
env.SIDE = curve([(0, 0), (-5, -0.3), (-10, 0.9), (-18, 0.2)])
env.SIDE2 = curve([(0, 0), (5, 0.5), (10, -0.2), (18, 0.8)])
env.RIVER = curve([(-18, -9.0), (-11, -11.2), (-5, -12.6), (0.3, -12.2), (6, -11.0), (11, -12.4), (18, -10.6)])
env.BRIDGE = (0.3, -12.2); env.BRIDGES[:] = [env.BRIDGE]
GATE = 12.4
WOOD, WOOD2, STONE, STONE2 = rgb("#b07a4a"), rgb("#74492f"), rgb("#c9ccd6"), rgb("#8f94aa")


def fountain():
    """소원 분수: 두 단 물그릇과 물줄기, 꼭대기의 작은 별"""
    W1, W2 = rgb("#6fd0e4"), rgb("#d6fbff")
    rings("step", [(0, 1.42, 1.42), (.10, 1.42, 1.42), (.14, 1.36, 1.36), (.14, .9, .9)], [STONE2, STONE, STONE], seg=16, k=1, bottom=False)
    rings("bowl", [(.12, 1.12, 1.12), (.46, 1.20, 1.20), (.56, 1.22, 1.22), (.56, 1.03, 1.03), (.40, 1.0, 1.0)], [STONE2, STONE, rgb("#eceaea"), STONE], seg=16, k=1, bottom=False, top=False)
    rings("water", [(.44, 1.05, 1.05), (.45, .6, .6), (.46, .1, .1)], [W1, W2], seg=28, mat="glow", line=0, bottom=False)
    rings("col", [(.40, .26, .26), (.60, .17, .17), (1.10, .15, .15), (1.20, .30, .30)], [STONE2, STONE, STONE], seg=10, k=2)
    rings("cup", [(1.16, .24, .24), (1.32, .56, .56), (1.40, .58, .58), (1.40, .48, .48), (1.33, .45, .45)], [STONE, rgb("#eceaea"), STONE], seg=16, k=1, top=False)
    rings("w2", [(1.35, .49, .49), (1.37, .1, .1)], [W2], seg=20, mat="glow", line=0, bottom=False)
    for i in range(8):
        a = i * math.pi / 4 + .2
        d = Vector((math.cos(a), math.sin(a), 0))
        lock("jet", [d * .50 + Vector((0, 0, 1.38)), d * .70 + Vector((0, 0, 1.34)), d * .82 + Vector((0, 0, .95)), d * .86 + Vector((0, 0, .47))], [.05, .06, .05, .07], .03, W2, W1, out=(0, 0, .9), mat="glow", line=0)
    V = [((.30 if i % 2 == 0 else .13) * math.sin(i * math.pi / 5), (.30 if i % 2 == 0 else .13) * math.cos(i * math.pi / 5)) for i in range(10)]
    rings("pin", [(1.34, .05, .05), (1.70, .035, .035)], GOLDW, seg=8, mat="metal")
    plate("star", V, .07, rgb("#ffe08a"), edge=GOLDW, loc=(0, 0, 1.92), mat="metal")


GOLDW = rgb("#f0bd58")


def stall():
    """과일 가게: 줄무늬 차양"""
    for x in (-.95, .95):
        for y in (-.45, .5): box("p", x - .05, x + .05, y - .05, y + .05, 0, 1.95 if y < 0 else 2.15, WOOD, c2=WOOD2)
    box("counter", -1.0, 1.0, -.50, -.02, .10, .72, WOOD, c2=WOOD2); box("top", -1.08, 1.08, -.58, .04, .72, .79, rgb("#dcae74"))
    for i in range(8):
        a, b = -1.16 + i * .29, -1.16 + (i + 1) * .29
        c = rgb("#e8604f") if i % 2 == 0 else rgb("#fff4dc")
        V = [Vector(p) for p in ((a, -.62, 1.98), (b, -.62, 1.98), (b, .62, 2.22), (a, .62, 2.22), (a, -.64, 1.84), ((a + b) / 2, -.66, 1.77), (b, -.64, 1.84))]
        o = finish("awn", V, [(0, 1, 2, 3), (4, 5, 6, 1, 0)], c, line=.008)
        for p in o.data.polygons: p.use_smooth = False
    q = random.Random(2)
    for k, (cx, col, hi) in enumerate(((-.70, "#e0483c", "#ff9a7a"), (-.02, "#f0a63a", "#ffe08a"), (.68, "#8cc152", "#d6f08a"))):
        box("tray", cx - .30, cx + .30, -.54, -.06, .79, .88, WOOD, c2=WOOD2)
        for i in range(11):
            ball("fr", .085, lambda v, a=rgb(col), b=rgb(hi): mix(a, b, max(0, min(1, v.z / .08))), loc=(cx - .21 + (i % 4) * .14 + (i // 4 % 2) * .07, -.42 + (i // 4) * .13, .94 + .03 * q.random()), seg=12, n=5, line=.008)


def forge():
    """화덕과 모루"""
    rings("furn", [(0, .52, .46), (.75, .50, .44), (1.0, .36, .32), (1.65, .20, .19), (1.72, .24, .23), (1.82, .24, .23)], [rgb("#8d6a66"), rgb("#a97f74"), rgb("#b98d80"), STONE2, STONE], loc=(.35, .35, 0), seg=10, k=1)
    ball("fire", (.24, .10, .22), lambda v: mix(rgb("#ff7a2e"), rgb("#fff0a0"), max(0, min(1, .5 - v.z * 3))), loc=(.22, -.08, .40), mat="glow", line=0, seg=16, n=6)
    lock("arch", [(-.08, -.10, .16), (-.06, -.13, .52), (.22, -.16, .72), (.50, -.13, .52), (.52, -.10, .16)], [.07] * 5, .06, STONE2, out=(.22, 1, .4))
    rings("stump", [(0, .24, .24), (.06, .22, .22), (.36, .21, .21)], [WOOD2, WOOD], loc=(-.70, -.34, 0), seg=14)
    I, I2 = rgb("#8c9bb4"), rgb("#4c5a78")
    box("anv", -.14, .14, -.10, .10, .36, .50, I2, mat="metal", at=(-.70, -.34)); box("anv2", -.32, .24, -.12, .12, .50, .64, I, mat="metal", c2=I2, at=(-.70, -.34))
    lock("horn", [(-1.0, -.34, .57), (-1.14, -.34, .585), (-1.26, -.34, .60)], [.10, .07, .006], .10, I, out=(-1, -.34, -5), mat="metal")


def board():
    """의뢰 게시판"""
    for x in (-.72, .72): box("p", x - .06, x + .06, -.06, .06, 0, 1.45, WOOD, c2=WOOD2)
    box("bd", -.70, .70, -.05, .03, .48, 1.28, rgb("#d6a76c"), c2=rgb("#c08f58"))
    for s in (-1, 1):
        o = finish("rf", [Vector((-.95, s * .30, 1.36)), Vector((.95, s * .30, 1.36)), Vector((.95, 0, 1.62)), Vector((-.95, 0, 1.62))], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], rgb("#7a63b8"))
    q = random.Random(4)
    for i, (x, z) in enumerate(((-.46, 1.06), (-.05, 1.08), (.42, 1.04), (-.40, .70), (.08, .68), (.48, .70))):
        w, h = q.uniform(.13, .18), q.uniform(.12, .16)
        plate("pp", [(-w, -h), (w, -h * .94), (w * .96, h), (-w, h * .96)], .008, rgb("#fff6dc"), loc=(x, -.075, z), rot=(0, q.uniform(-8, 8), 0), line=.007)
        for k in range(2): box("ln", x - w * .6, x + w * .5, -.092, -.088, z - .03 + k * .06, z - .012 + k * .06, rgb("#a88a6a"), line=0)
        ball("pinb", .024, rgb(("#e0483c", "#4f8ac8", "#f0b63e")[i % 3]), loc=(x, -.10, z + h * .8), seg=8, n=4, line=0)


def gate():
    """마을 문: 통나무 기둥, 별 문장, 깃발"""
    for x in (-1.55, 1.55):
        rings("post", [(0, .26, .26), (.10, .22, .22), (2.55, .18, .18), (2.62, .24, .24), (2.74, .22, .22), (2.95, .02, .02)], [WOOD2, WOOD, WOOD, STONE2, rgb("#7a63b8")], loc=(x, 0, 0), seg=14, k=1)
        rings("bind", [(.95, .215, .215), (1.05, .215, .215)], WOOD2, loc=(x, 0, 0), seg=14, k=1)
        lock("flag", [(x, -.20, 2.12), (x, -.23, 1.72), (x, -.22, 1.30)], [.17, .17, .13], .012, rgb("#e06a48"), rgb("#f3a05c"), out=(x, 5, 1.7))
    box("beam", -1.95, 1.95, -.12, .12, 2.18, 2.42, WOOD, c2=WOOD2); box("beam2", -1.6, 1.6, -.08, .08, 1.92, 2.02, WOOD2)
    V = [((.36 if i % 2 == 0 else .16) * math.sin(i * math.pi / 5), (.36 if i % 2 == 0 else .16) * math.cos(i * math.pi / 5)) for i in range(10)]
    plate("star", V, .07, rgb("#ffe08a"), edge=GOLDW, loc=(0, -.18, 2.34), mat="metal")
    for i in range(9):
        x = -1.6 + i * .4
        foliage([((x, -.05, 2.46), (.18, .12, .09))], 40, .07, "#4f9a45", "#b9e066", i + 7)


def pale():
    """통나무 울타리 (문 양옆)"""
    for i in range(7):
        h = 1.05 + .10 * math.sin(i * 2.3)
        rings("log", [(0, .17, .17), (.05, .155, .155), (h, .145, .145), (h + .20, .02, .02)], [WOOD2, WOOD, rgb("#dcae74")], loc=(-.93 + i * .31, 0, 0), seg=10, k=1)
    box("bar", -1.05, 1.05, -.19, -.13, .62, .74, WOOD2)


def barrels():
    for x, y, s in ((-.30, .10, 1), (.30, .18, .92)):
        rings("brl", [(0, .22 * s, .22 * s), (.30 * s, .28 * s, .28 * s), (.60 * s, .22 * s, .22 * s), (.60 * s, .17 * s, .17 * s), (.56 * s, .16 * s, .16 * s)], [WOOD2, WOOD, WOOD2, rgb("#dcae74")], loc=(x, y, 0), seg=16)
        for z in (.13, .45): rings("hoop", [(z * s, .262 * s, .262 * s), ((z + .05) * s, .268 * s, .268 * s)], STONE2, loc=(x, y, 0), seg=16, k=1, mat="metal")
    box("crate", -.24, .24, -.22, .22, 0, .42, rgb("#dcae74"), c2=WOOD, rot=24, at=(.02, -.42)); box("lid", -.27, .27, -.25, .25, .36, .43, WOOD2, rot=24, at=(.02, -.42))


def flowers():
    """화분 상자"""
    box("bx", -.55, .55, -.16, .16, 0, .24, WOOD, c2=WOOD2)
    for i in range(8):
        p = Vector((-.45 + i * .13, -.02, .30))
        foliage([(tuple(p), (.11, .11, .09))], 40, .06, "#4f9a45", "#b9e066", i); blossom(p + Vector((.02, -.07, .10)), rgb(("#ff8fb0", "#ffffff", "#ffd95e", "#a9b4ff")[i % 4]), .06)


HOUSES = {  # 지붕 · 문 · 방향 · 크기
    "elder": (("#b5443c", "#f08a6a"), ("#7a5aa8", "#5c4488"), 45, 1.22), "smith": (("#4c566e", "#8b98b4"), ("#b5763f", "#8a5530"), -45, 1.12),
    "inn": (("#d08a34", "#f7cc72"), ("#c8503c", "#9c3a30"), 45, 1.18), "guild": (("#5f4ea0", "#a08fe0"), ("#4f8a9c", "#3d6f86"), -45, 1.22),
    "home1": (("#3f8c6a", "#86d0a0"), ("#b5763f", "#8a5530"), 45, .95), "home2": (("#3f7f8c", "#69b3ac"), ("#d0688c", "#a84c70"), -45, .95),
}
env.PROPS.update({k: (lambda v=v: cottage(*v)) for k, v in HOUSES.items()})
env.PROPS.update(fountain=fountain, stall=stall, forge=forge, board=board, gate=gate, pale=pale, barrels=barrels, flowerbox=flowers)
env.SOLID.update({k: 1.95 * v[3] for k, v in HOUSES.items()}, fountain=1.5, stall=1.0, forge=.85, board=.65, gate=0, pale=0, barrels=.6, flowerbox=.5)
NEW = [*HOUSES, "fountain", "stall", "forge", "board", "gate", "pale", "barrels", "flowerbox"]


def layout():
    P = [("fountain", 0, 0), ("elder", -5.9, 5.0), ("smith", 6.2, 5.0), ("inn", -8.0, -5.0), ("guild", 7.0, -4.6), ("home1", -10.4, 9.6), ("home2", 10.6, 9.8), ("home2", 11.6, 1.9), ("home1", -12.2, 3.6),
         ("stall", -4.9, -1.9), ("forge", 5.1, 2.0), ("board", 4.3, -2.6), ("gate", 0, GATE), ("barrels", 7.9, 2.5), ("barrels", -6.9, -1.6), ("barrels", 3.5, -5.6), ("flowerbox", -2.6, 5.0), ("flowerbox", 2.6, 5.0), ("flowerbox", -3.4, -5.4),
         ("lantern", -2.1, -4.6), ("lantern", 2.9, 3.3), ("lantern", -2.9, 3.5), ("lantern", 2.3, -4.6), ("lantern", -1.7, 10.4), ("lantern", 1.7, 10.4), ("sign", 1.6, 7.6),
         ("bloom", -3.6, 8.6), ("bloom", 3.9, 9.0), ("bloom", 3.6, -8.4), ("oak3", -4.2, -8.8), ("bush2", -8.2, 7.2), ("bush3", 8.4, 7.2), ("bush2", 9.4, -2.0), ("bush3", -9.8, -6.2), ("bush1", 1.9, -9.4), ("bush1", -1.4, -9.7), ("rock2", 9.4, -8.6)]
    P += [("railf", env.BRIDGE[0] + s * 1.02, env.BRIDGE[1]) for s in (-1, 1)]
    P += [("pale", s * (2.95 + 2.15 * i), GATE) for i in range(6) for s in (-1, 1)]
    r = random.Random(3)
    def free(x, y, gap, water=.5):
        a, b, c = fields(np.array([x]), np.array([y]))
        return a[0] > .75 and b[0] > .8 and c[0] > water and abs(y - GATE) > 1.1 and all(math.hypot(x - q[1], y - q[2]) > gap * (2.0 if q[0] in HOUSES else 1) for q in P)
    for k in range(5000):
        x, y = r.uniform(-W / 2 - 1, W / 2 + 1), r.uniform(-env.H / 2 - 3, env.H / 2 + 1)
        if (abs(x) > 11.4 or y > GATE + 1 or y < -15.2) and free(x, y, 1.75): P.append((r.choice(["oak1", "oak2", "oak3", "pine1", "pine2", "oak1", "oak3", "bloom"]), x, y))
    return P


if __name__ == "__main__":
    A = sys.argv[sys.argv.index("--") + 1:]
    os.makedirs(os.path.join(OUT, "town"), exist_ok=True)
    if A[0] == "props": bake_props(A[1:] or NEW, "town")
    elif A[0] == "ground": bake_ground(layout(), "town")
    else: bake_data(layout(), "town", lambda x, y: y > GATE + 1 or (abs(y - GATE) < .5 and abs(x) > 1.25))
