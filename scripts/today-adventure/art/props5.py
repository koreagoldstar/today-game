"""하늘섬 · 수정왕국 · 별의 심연에만 있는 소품. field.py 가 add() 로 더한다."""
from zones import *
from mobs2 import horn

GO, GO2 = rgb("#f0bd58"), rgb("#a8743a")
def shadeof(a, b, h): a, b = rgb(a), rgb(b); return lambda v: mix(a, b, max(0, min(1, v.z / h)))
def sail(p, r, w, a, b, n=4, rot=0):
    """바람개비 날개"""
    for i in range(n):
        j = joint("sl", p, (0, 0, 0)); j.rotation_euler = (0, math.radians(360 / n * i + rot), 0)
        plate("sv", [(.02, r * .12), (w, r * .22), (w * .9, r), (.02, r * .96)], .022, rgb(a if i % 2 else b), bev=.1, parent=j); lock("sr", [(0, -.02, 0), (0, -.02, r)], [.035, .025], .03, rgb("#a8743a"), parent=j, out=(0, 9, 0), seg=6)
    ball("hub", w * .42, GO, parent=p, mat="metal", seg=14, n=6)


# ── 하늘섬
def windmill():
    rk((.95, .70, .24), 3, (0, 0, .06)); rings("tw", [(.10, .82, .82), (.30, .78, .78), (1.4, .64, .64), (2.5, .52, .52)], shadeof("#b8c4d8", "#ffffff", 2.4), seg=20)
    rings("rf", [(2.45, .74, .74), (2.56, .74, .74), (3.0, .44, .44), (3.45, .03, .03)], [rgb("#3f8fd0"), rgb("#8fd8ff")], seg=20); plate("dr", [(-.22, 0), (.22, 0), (.22, .52), (0, .74), (-.22, .52)], .05, rgb("#a8743a"), loc=(0, -.79, .18), bev=.1)
    for z in (1.15, 1.8): ball("wn", (.13, .05, .16), rgb("#fff0a8"), loc=(.10, -.68 + z * .07, z), mat="glow", seg=14, n=5)
    sail(joint("fan", None, (0, -.86, 2.42)), 1.55, .42, "#ffffff", "#ffd0dc", 4, 22)
def vane():
    lock("po", [(0, 0, 0), (0, 0, 1.15)], [.045, .035], .04, rgb("#e8d4a8"), out=(0, 9, 0), seg=8); sail(joint("fan", None, (0, -.08, 1.18)), .48, .17, "#ff8fb0", "#ffe08a", 6); rk((.18, .15, .08), 5, (.05, -.02, .02), None, 14)
def cloudtree():
    trunk(1.25, .19, .12, 5, rgb("#d8b88a"), rgb("#8f6a4c"))
    for x, y, z, r in ((0, .1, 1.95, .72), (-.62, 0, 1.62, .50), (.64, .02, 1.70, .52), (.10, -.42, 1.55, .46), (-.28, .05, 2.42, .46), (.36, .1, 2.36, .40)): ball("cp", (r, r * .9, r * .78), shadeof("#9fc4f0", "#ffffff", .5), loc=(x, y, z), seg=22, n=9)
    for x, z in ((-.5, 1.5), (.35, 1.9), (.05, 1.4), (.7, 1.6)): ball("ds", .055, rgb("#ffe27a"), loc=(x, -.80 + abs(x) * .35, z), mat="glow", seg=8, n=4, line=.006)
def balloon():
    """매어 둔 열기구"""
    rings("bl", [(1.35, .16, .16), (1.7, .52, .52), (2.3, .88, .88), (2.9, .90, .90), (3.4, .62, .62), (3.7, .08, .08)], [rgb("#ff8a7a"), rgb("#ffd86a"), rgb("#ff8a7a"), rgb("#ffd86a"), rgb("#ff8a7a")], seg=24, wob=lambda t, k: 1 + .03 * abs(math.sin(t * 6)))
    box("bk", -.24, .24, -.20, .20, .42, .80, rgb("#c89a5c"), c2=rgb("#8a5f38"))
    for sx in (-1, 1): lock("rp", [(.22 * sx, -.16, .8), (.30 * sx, -.18, 1.6)], [.014, .014], .012, rgb("#8a5f38"), out=(9, 0, 0), seg=5)
    lock("an", [(0, 0, .42), (.42, -.2, .02)], [.014, .014], .012, rgb("#8a5f38"), out=(9, 0, 0), seg=5); rk((.18, .15, .11), 8, (.44, -.2, .04), None, 14)
def skyring():
    """떠 있는 바람 고리"""
    c = rgb("#7fe8ff"); rk((.62, .46, .18), 6, (0, 0, .04), None, 20); lock("rg", [(math.cos(t) * .72, 0, 1.42 + math.sin(t) * .72) for t in np.linspace(0, 2 * math.pi, 25)], [.09] * 3, .08, rgb("#e8f0fa"), out=(0, .1, 1.42)); lock("rg2", [(math.cos(t) * .54, 0, 1.42 + math.sin(t) * .54) for t in np.linspace(0, 2 * math.pi, 25)], [.03] * 3, .03, c, out=(0, .1, 1.42), mat="glow", line=0)
    for i in range(6): a = i * math.pi / 3; plate("rn", [(0, -.09), (.05, 0), (0, .09), (-.05, 0)], .03, GO, loc=(math.cos(a) * .72, -.09, 1.42 + math.sin(a) * .72), mat="metal", line=.006)
def skyarch():
    A, B = rgb("#a8b4c8"), rgb("#ffffff")
    for x in (-1.15, 1.15): box("bs", x - .34, x + .34, -.30, .30, 0, .22, B, c2=A); rings("cl", [(.22, .25, .25), (1.9, .22, .22), (2.05, .32, .32)], lambda v: mix(A, B, min(1, v.z / 1.4 + .2)), loc=(x, 0, 0), seg=14)
    box("tp", -1.60, 1.02, -.28, .28, 2.05, 2.36, B, c2=A); rk((.30, .24, .20), 4, (1.45, -.45, .12), None, 16); ball("gm", (.13, .07, .15), rgb("#5fd0ff"), loc=(0, -.30, 2.20), mat="glow", seg=14, n=6)
def stormrod():
    """번개를 부르는 기둥"""
    A, B = rgb("#4c5a80"), rgb("#b8c8ec"); box("bs", -.40, .40, -.40, .40, 0, .24, B, c2=A); rings("sh", [(.24, .28, .28), (1.8, .18, .18), (1.95, .28, .28)], [A, B], seg=10, k=1)
    for z in (.7, 1.15, 1.6): rings("cp", [(z - .04, .30, .30), (z + .04, .30, .30)], GO, seg=16, k=1, mat="metal")
    ball("or", .24, rgb("#fff07a"), loc=(0, 0, 2.22), mat="glow", seg=20, n=8); lock("tip", [(0, 0, 2.4), (0, 0, 2.95)], [.06, .005], .05, GO, out=(0, 9, 0), mat="metal")
    for sx in (-1, 1): plate("bt", [(-.03, .22), (.09, .22), (.04, .05), (.11, .05), (-.05, -.20), (-.01, .0), (-.08, .0)], .02, rgb("#fffbc0"), loc=(.40 * sx, -.05, 2.15), mat="glow", line=.006)


# ── 수정왕국
def igloo():
    c = shadeof("#9cc4e8", "#ffffff", 1.0); ball("dm", (1.25, 1.10, 1.15), c, loc=(0, .1, .0), seg=36, n=14, squash=lambda v: Vector((v.x, v.y, max(v.z, 0))))
    for i, z in enumerate((.32, .62, .88)): r = math.sqrt(1 - (z / 1.15) ** 2); lock("jn", [(math.cos(t) * 1.26 * r, .1 + math.sin(t) * 1.11 * r, z) for t in np.linspace(math.pi, 2 * math.pi, 15)], [.014] * 3, .010, rgb("#8fb8dc"), out=(0, .1, z), line=0, seg=5)
    rings("tn", [(-.55, .50, .50), (.0, .52, .52)], c, loc=(0, -1.18, .26), rot=(90, 0, 0), seg=24); rings("dk", [(.0, .36, .36), (.03, .35, .35)], rgb("#2f4a7a"), loc=(0, -1.20, .26), rot=(90, 0, 0), seg=22, line=0)
    ball("lt", .09, rgb("#ffe08a"), loc=(0, -1.22, .86), mat="glow", seg=12, n=5)
def snowman():
    c = shadeof("#b8d4ec", "#ffffff", .3)
    for z, r in ((.34, .40), (.86, .28), (1.24, .20)): ball("sn", r, c, loc=(0, 0, z), seg=24, n=9)
    horn(None, [(0, -.18, 1.24), (0, -.30, 1.22), (0, -.38, 1.21)], .045, rgb("#ff9a3a"), rgb("#ffb86a"))
    for s in (-1, 1): ball("ey", .026, rgb("#2b2a4a"), loc=(.075 * s, -.175, 1.31), seg=10, n=4, line=0); lock("ar", [(.22 * s, 0, .92), (.46 * s, -.04, 1.06), (.60 * s, -.04, 1.20)], [.025, .02, .008], .02, rgb("#7a5a40"), out=(0, 9, 1), seg=6)
    rings("sc", [(1.03, .22, .22), (1.08, .25, .25), (1.13, .22, .22)], rgb("#e85a6a"), seg=20); rings("ht", [(1.40, .24, .24), (1.43, .24, .24), (1.43, .15, .15), (1.66, .14, .14)], rgb("#3f5a9a"), seg=18, k=1)
def icespire(): 
    for x, y, rx, ry, h, r in ((0, .05, 0, 2, 2.3, .26), (-.30, 0, 4, -11, 1.5, .19), (.32, -.02, 4, 12, 1.7, .20), (.05, -.26, 14, 4, .9, .15)): crystal(None, (x, y, 0), (rx, ry, 0), h, r, rgb("#4f9fe0"), rgb("#f0fcff"))
    rk((.55, .42, .14), 9, (0, 0, .03), rgb("#ffffff"), 20)
def icecolumn():
    A, B = rgb("#6fa8dc"), rgb("#f0fcff"); box("bs", -.42, .42, -.42, .42, 0, .22, B, c2=A); rings("sh", [(.22, .32, .32), (.4, .25, .25), (2.3, .24, .24), (2.5, .38, .38)], lambda v: mix(A, B, min(1, v.z / 2 + .1)), seg=6, k=1); box("tp", -.44, .44, -.44, .44, 2.46, 2.66, B, c2=A)
    for i in range(5): t = i * 1.26; crystal(None, (math.cos(t) * .22, math.sin(t) * .2, 2.62), (-math.sin(t) * 18, math.cos(t) * 18, 0), .46, .09, rgb("#5fb8f0"), rgb("#ffffff"))


# ── 별의 심연
def meteor():
    rk((.72, .60, .55), 12, (0, 0, .30), None, 30)
    for x, y, h, rx, ry in ((-.25, -.30, .42, 38, -18), (.22, -.34, .36, 44, 22), (.0, -.05, .55, 6, 4), (.40, .0, .40, 6, 40)): crystal(None, (x, y, .55), (rx, ry, 0), h, .10, rgb("#8a5af0"), rgb("#ffe8ff"))
    for i in range(7): t = i * .9; lock("cr", [(math.cos(t) * .8, math.sin(t) * .66, .02), (math.cos(t + .1) * 1.15, math.sin(t + .1) * .95, .02)], [.05, .008], .012, rgb("#ffb0f0"), out=(0, 0, 9), mat="glow", line=0, seg=5)
def starlamp():
    A, B = rgb("#3a2f6a"), rgb("#a08fd8"); rings("ps", [(0, .26, .26), (.12, .24, .24), (.20, .09, .09), (1.35, .07, .07), (1.45, .18, .18)], [A, B, A], seg=12, k=1); plate("st", [((.34 if i % 2 == 0 else .15) * math.sin(i * math.pi / 5), (.34 if i % 2 == 0 else .15) * math.cos(i * math.pi / 5)) for i in range(10)], .10, rgb("#fff0a0"), bev=.3, loc=(0, 0, 1.86), mat="glow"); rings("rg", [(-.012, .44, .44), (0, .50, .50), (.012, .44, .44)], GO, loc=(0, 0, 1.84), rot=(18, 14, 0), seg=30, k=1, top=False, bottom=False, mat="metal")
def starbloom():
    for x, y, h, k, c in ((0, 0, .95, .34, "#ff9ae8"), (-.38, -.12, .62, .24, "#a0c8ff"), (.36, -.16, .70, .26, "#ffe08a")):
        lock("sm", [(x * .3, y, 0), (x * .7, y, h * .5), (x, y, h)], [.035, .03, .02], .025, rgb("#5a8ab8"), rgb("#8fd0c8"), out=(0, 9, 0), seg=6)
        for i in range(5): t = i * 1.2566; lock("pt", [(x, y, h), (x + math.cos(t) * k * .55, y + math.sin(t) * k * .4, h + .12), (x + math.cos(t) * k, y + math.sin(t) * k * .75, h + .05)], [.05, .11, .005], .02, rgb(c), rgb("#ffffff"), out=(0, 0, -9), seg=8)
        ball("ct", k * .22, rgb("#fff6c0"), loc=(x, y - .02, h + .05), mat="glow", seg=10, n=4, line=0)
def hourglass():
    A, B = rgb("#4a3f80"), rgb("#b8a8ec")
    for z in (0, 2.05): rings("pl", [(z, .62, .62), (z + .14, .66, .66), (z + .22, .56, .56)], [GO2, GO], seg=20, k=1, mat="metal")
    for i in range(4): t = i * math.pi / 2 + .78; lock("po", [(math.cos(t) * .52, math.sin(t) * .52, .2), (math.cos(t) * .52, math.sin(t) * .52, 2.1)], [.05, .05], .05, B, A, out=(0, 0, 0), seg=8)
    rings("gl", [(.22, .40, .40), (.6, .38, .38), (1.0, .14, .14), (1.12, .07, .07), (1.24, .14, .14), (1.65, .38, .38), (2.05, .40, .40)], lambda v: mix(rgb("#ffd86a"), rgb("#d8e8ff"), 1 if .75 < v.z < 1.5 or v.z > 1.8 else 0), seg=26, mat="jelly"); ball("sd", (.05, .05, .30), rgb("#fff0a0"), loc=(0, -.1, .95), mat="glow", seg=8, n=5, line=0)
def gear():
    """땅에 박힌 큰 톱니바퀴"""
    n = 12; pts = [((.98 if (i // 2) % 2 else .80) * math.sin(math.pi * 2 * i / (n * 4)), (.98 if (i // 2) % 2 else .80) * math.cos(math.pi * 2 * i / (n * 4))) for i in range(n * 4)]
    plate("gr", pts, .16, GO, bev=.10, edge=GO2, loc=(0, 0, .62), rot=(-14, 10, 12), mat="metal"); rings("in", [(.10, .52, .52), (.20, .48, .48)], rgb("#4a3f80"), loc=(0, 0, .62), rot=(76, 10, 12), seg=26, k=1); ball("hb", .16, GO, loc=(0, -.24, .66), mat="metal", seg=14, n=6); rk((.60, .40, .20), 7, (0, .05, .02), None, 22)
def rift():
    """허공이 찢어진 틈"""
    P = [(0, 1.35), (.20, .72), (.34, .15), (.20, -.45), (.05, -1.0), (-.16, -.50), (-.32, .10), (-.18, .75)]
    for k, y, c, m in ((1.22, .06, "#8a4ae8", "glow"), (1.0, .0, "#ff9af0", "glow"), (.76, -.06, "#1a0c40", "glow")): plate("rf", [(x * k * 1.25, z * k) for x, z in P], .02, rgb(c), loc=(0, y, 1.45), mat=m, line=0, bev=.02)
    q = random.Random(3)
    for i in range(9): ball("sr", q.uniform(.015, .035), rgb("#fff8d0"), loc=(q.uniform(-.2, .2), -.12, 1.45 + q.uniform(-.6, .7)), mat="glow", seg=8, n=4, line=0)
    for x, z, s in ((-.75, .55, .16), (.78, .95, .14), (.62, 2.35, .12), (-.66, 2.0, .15)): rk((s, s * .8, s), int(x * 9) + 20, (x, 0, z), None, 14)


# ── 쉼터 기념물
def mon_sky():
    pedestal(rgb("#dfe8f4"), rgb("#ffffff"), rgb("#a8b4c8")); rings("ps", [(.32, .30, .30), (1.7, .17, .17), (1.8, .28, .28)], [rgb("#c8d4e4"), rgb("#ffffff")], seg=10, k=1); sail(joint("fan", None, (0, -.20, 2.15)), 1.05, .36, "#7fd8ff", "#ffe08a", 8); lock("rg", [(math.cos(t) * 1.22, .04, 2.15 + math.sin(t) * 1.22) for t in np.linspace(0, 2 * math.pi, 31)], [.05] * 3, .05, GO, out=(0, .1, 2.15), mat="metal")
def mon_ice():
    pedestal(rgb("#c8e4f8"), rgb("#ffffff"), rgb("#7fa8d0"))
    for x, y, rx, ry, h, r in ((0, .05, 0, 0, 2.2, .32), (-.36, 0, 4, -16, 1.45, .22), (.37, 0, 4, 17, 1.55, .22), (-.12, -.34, 22, -8, .92, .17), (.28, -.30, 24, 12, .78, .15)): crystal(None, (x, y, .30), (rx, ry, 0), h, r, rgb("#4fa8f0"), rgb("#f4ffff"))
    for i in range(6):
        a = joint("fl", None, (0, -.30, 2.3)); a.rotation_euler = (0, math.radians(60 * i), 0); plate("ra", [(-.035, 0), (.035, 0), (.02, .62), (0, .70), (-.02, .62)], .03, rgb("#ffffff"), bev=.2, edge=rgb("#8fd8ff"), parent=a, mat="glow", line=.008)
        for q in (-1, 1): lock("br", [(0, 0, .36), (.15 * q, 0, .50)], [.028, .010], .02, rgb("#ffffff"), parent=a, out=(0, 9, 0), seg=6, mat="glow", line=.006)
def mon_star():
    pedestal(rgb("#6a5ab0"), rgb("#a898e0"), rgb("#2c2458")); rings("ps", [(.32, .30, .30), (1.0, .16, .16), (1.1, .30, .30)], [rgb("#3a2f6a"), GO], seg=10, k=1, mat="metal"); ball("sun", .40, rgb("#ffe88a"), loc=(0, 0, 1.95), mat="glow", seg=26, n=10)
    for r, rx, ry, c in ((.72, 20, 14, "#f0bd58"), (.98, -24, -16, "#c0a8ff"), (1.24, 10, -26, "#f0bd58")):
        j = joint("ob", None, (0, 0, 1.95)); j.rotation_euler = (math.radians(rx), math.radians(ry), 0); rings("or", [(-.018, r - .03, r - .03), (0, r + .03, r + .03), (.018, r - .03, r - .03)], rgb(c), parent=j, seg=44, k=1, top=False, bottom=False, mat="metal", line=.008); ball("pl", .12, rgb({.72: "#7fe0ff", .98: "#ff9ad8", 1.24: "#a0f0b0"}[r]), parent=j, loc=(math.cos(r * 5) * r, -abs(math.sin(r * 5)) * r, 0), mat="metal", seg=16, n=6)


NEW5 = dict(windmill=(windmill, 1.0, (1.5, 2.4, "#fff0a8", .35, "lamp")), vane=(vane, .22), cloudtree=(cloudtree, .42), balloon=(balloon, .55), skyring=(skyring, .60, (1.4, 2.6, "#7fe8ff", .5, "gem")), skyarch=(skyarch, 0), stormrod=(stormrod, .5, (2.2, 3.8, "#fff07a", .75, "core")), igloo=(igloo, 1.35, (.7, 2.6, "#ffe08a", .5, "lamp")), snowman=(snowman, .45), icespire=(icespire, .55, (.8, 2.4, "#8fe0ff", .4, "gem")), icecolumn=(icecolumn, .5, (2.7, 2.8, "#9fe8ff", .45, "gem")),
            meteor=(meteor, .85, (.6, 3.0, "#d08aff", .65, "gem")), starlamp=(starlamp, .3, (1.8, 3.8, "#ffe8a0", .75, "lamp")), starbloom=(starbloom, .3, (.8, 2.0, "#ffb0f0", .45, "soft")), hourglass=(hourglass, .72, (1.2, 2.8, "#ffd86a", .6, "core")), gear=(gear, .85), rift=(rift, .55, (1.4, 4.2, "#d07aff", .85, "core")),
            snowpine1=(lambda: pinec(2, 1, "#7fb0d8", "#ffffff"), .45), snowpine2=(lambda: pinec(7, .8, "#8fbce0", "#ffffff"), .4))
def add(name, L, SOLID, GLOWS, BIGS, f):
    if name not in ("sky", "ice", "star"): return
    for k, (fn, solid, *g) in NEW5.items():
        env.PROPS[k] = fn; SOLID[k] = solid
        if g: GLOWS[k] = g[0]
    env.PROPS["monument"] = {"sky": mon_sky, "ice": mon_ice, "star": mon_star}[name]
    g = L.get("gems")
    env.PROPS.update(cry1=lambda: crystals(4, *(g[0] if g else ("#3f8fe0", "#c8f4ff"))), cry2=lambda: crystals(9, *(g[1] if g else ("#8a4fd0", "#f0d0ff")), .85)); SOLID.update(cry1=.5, cry2=.45); BIGS |= {"windmill", "igloo", "skyarch", "balloon"}
