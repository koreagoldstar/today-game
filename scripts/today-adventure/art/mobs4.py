"""사냥터 20곳의 정예(e1~e20)와 희귀 몬스터(r1~r20). mobs · mobs2 · mobs3 의 몸에 새 색과 왕관 · 뿔 · 날개 · 수정 · 불꽃을 단다.
blender -P mobs4.py -- (look | bake) 이름 ..."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import mobs, mobs2, mobs3
from mobs3 import *

M = lambda n: mobs.MOBS[n][0]
spin = lambda d, s=1.0, v=1.0: lambda a, l, b: (a + d, l * s, b * v) if l > .10 else (a, l, b * v)       # 색을 모두 d° 돌린다
wash = lambda h, s, v: lambda a, l, b: (h, s * (1 if l > .08 else .45), b * v)                              # 한 가지 색으로
# 머리 꼭대기: [이음새, 앞뒤, 높이, 둘레]
TOP = {"slime": ("b", 0, .74, .19), "mush": ("cap", 0, .40, .17), "rabbit": ("h", -.02, .23, .13), "wolf": ("h", -.02, .19, .12), "bat": ("b", 0, .22, .13), "bug": ("h", 0, .13, .12), "golem": ("h", 0, .22, .16), "bone": ("h", 0, .40, .19), "helm": ("h", 0, .44, .19), "hood": ("h", 0, .40, .24), "ghost": ("b", 0, .72, .16), "dragon": ("h", 0, .22, .14)}


def at(k): j, y, z, r = TOP[k]; return lambda J: (J[j], y, z, r)
def on(*fs): return lambda J: [f(J) for f in fs]
def kingly(k, gem, n=6):
    def f(J): p, y, z, r = at(k)(J); crown(p, (0, y, z), r, rgb(gem), n, r * .95)
    return f
def antlers(k, a, b, s=1.0):
    def f(J):
        p, y, z, r = at(k)(J)
        for q in (-1, 1):
            horn(p, [(r * .5 * q, y, z - .04), (r * 1.3 * q, y, z + .16 * s), (r * 1.5 * q, y - .02, z + .34 * s)], .042 * s, rgb(a), rgb(b))
            horn(p, [(r * 1.05 * q, y, z + .09 * s), (r * 1.7 * q, y - .05, z + .15 * s), (r * 2.0 * q, y - .07, z + .24 * s)], .028 * s, rgb(a), rgb(b))
    return f
def garland(k, cols, n=9, s=1.0):
    def f(J):
        p, y, z, r = at(k)(J)
        for i in range(n):
            a = 2 * math.pi * i / n; ball("gl", (r * .30 * s,) * 3, rgb(cols[i % len(cols)]), parent=p, loc=(math.cos(a) * r * 1.05, y + math.sin(a) * r * 1.05, z - .02), seg=10, n=5, line=.007)
    return f
def halo(k, col, up=.16):
    def f(J): p, y, z, r = at(k)(J); rings("halo", [(0, r * 1.1, r * 1.1), (.016, r * 1.3, r * 1.3), (.032, r * 1.1, r * 1.1)], rgb(col), parent=p, loc=(0, y, z + up), mat="glow", seg=32, k=1, top=False, bottom=False)
    return f
def gemback(col, col2, z=.30, y=.14, s=1.0):
    def f(J):
        for x, rx, ry, h, r in ((0, -24, 0, .46, .085), (-.15, -20, -26, .33, .065), (.15, -20, 26, .33, .065), (-.24, -10, -46, .22, .05), (.24, -10, 46, .22, .05)): crystal(J["b"], (x * s, y, z), (rx, ry, 0), h * s, r * s, rgb(col), rgb(col2))
    return f
def fly(k, a, b, bone, z=.22, y=.12, x=.16):
    def f(J):
        for s in (-1, 1): wing(joint("xw", J["b"], (x * s, y, z)), s, k, rgb(a), rgb(b), rgb(bone), 3)
    return f
def fire(j, loc, h, r, cols, n=6): return lambda J: flame(J[j], loc, h, r, "x" + j, J, n, cols, 7)
def stars(k, col, n=3):
    def f(J):
        p, y, z, r = at(k)(J)
        for i in range(n): x = (i - (n - 1) / 2) * r * 1.1; plate("st", star(.065, .028, 5), .02, rgb(col), parent=p, loc=(x, y - .02, z + .13 - abs(x) * .5), mat="glow", line=.006)
    return f
def beard(col):
    def f(J):
        for x, h in ((0, -.42), (-.08, -.34), (.08, -.34), (-.14, -.24), (.14, -.24)): lock("bd", [(x, -.22, -.02), (x * 1.1, -.29, h * .5), (x * .8, -.24, h)], [.06, .055, .006], .03, rgb(col), rgb("#ffffff"), parent=J["b"], loc=(0, 0, .34), out=(0, 9, 0))
    return f
def collar(j, z, r, col, gem=None):
    def f(J):
        rings("clr", [(z - .035, r, r), (z, r * 1.08, r * 1.08), (z + .035, r, r)], rgb(col), parent=J[j], mat="metal", seg=26, k=1)
        if gem: ball("cg", (.05, .035, .06), rgb(gem), parent=J[j], loc=(0, -r * 1.06, z), mat="glow", seg=12, n=5, line=.006)
    return f
BLUEFIRE, GREENFIRE, WHITEFIRE = ("#2a5fe0", "#5ab8ff", "#e6f8ff"), ("#1f9a62", "#5af0a0", "#e6ffe0"), ("#ffb03a", "#ffe58a", "#ffffff")

mobs.MOBS.update({k: (f, 1.0) for k, f in {
    # 숲
    "e1": like(rabbit, to(24, 28, 40, 1.35, .80), on(garland("rabbit", ("#ff8fb0", "#ffffff", "#ffd95e"), 8), antlers("rabbit", "#c98a52", "#f4dcae", .8)), 1.22),
    "r1": like(slime, to(150, 135, 70, .55, 1.25), on(halo("slime", "#ffe88a", .20), stars("slime", "#fff0a0")), 1.0),
    "e2": like(mushroom, both(to(268, 5, 28, .85, .78), to(35, 105, 50, .8, .9)), on(beard("#e8dcff"), kingly("mush", "#7ff0ff", 5)), 1.18),
    "r2": like(mushroom, both(to(325, 5, 28, .60, 1.25), to(185, 105, 50, .8, 1.1)), on(garland("mush", ("#ff9ab8", "#ffd95e", "#8fe8a0", "#8fd0ff", "#c8a0ff"), 10, .8), fly(.50, "#ffffff", "#ffd0f0", "#ff9ad0", .30)), 1.0),
    "e3": like(wolf, to(140, 218, 40, .70, .60, .10), on(antlers("wolf", "#6a5238", "#d8e88a", 1.15), garland("wolf", ("#6fae4a", "#a8d860"), 8, .8)), 1.24),
    "r3": like(rabbit, to(215, 28, 40, .30, 1.35), on(fly(.55, "#ffffff", "#cfe4ff", "#9ab8ff", .30), stars("rabbit", "#fff2a0", 1)), 1.05),
    "e4": like(golem, both(to(80, 95, 50, 1.2, .95), to(28, 34, 40, 1.2, .72)), on(antlers("golem", "#8a5f3a", "#ffe98a", 1.3), garland("golem", ("#7fbf4a", "#ffd95e", "#c8e86a"), 9), collar("b", .36, .30, "#8a5f3a", "#ffe98a")), 1.10),
    "r4": like(wolf, to(45, 218, 40, 1.7, 1.55, .20), on(fly(.62, "#fff6c8", "#ffd35a", "#f0a83a", .20, .06), halo("wolf", "#fff0a0", .14)), 1.06),
    # 광산
    "e5": like(skeleton, to(36, 280, 60, 1.1, .85), on(lambda J: hat(J["h"], .30, .25, "#e2563a", "#8a2f24", "#fff0a0"), collar("h", -.06, .15, "#ffcf52", "#7fdcff"), gemback("#3f8fe8", "#c0f0ff", .30, .20, .8)), 1.24),
    "r5": like(lambda: bat(False), to(165, 275, 60, .85, 1.35), on(kingly("bat", "#ff5a8a", 5), gemback("#ff6fa8", "#ffe0f0", .10, .16, .7)), 1.05),
    "e6": like(golem, both(to(200, 95, 50, .9, 1.05), to(222, 34, 40, .8, .95)), on(gemback("#2f9fe8", "#d0f8ff", .42, .20, 1.35), antlers("golem", "#5fc8f0", "#ffffff", .9)), 1.12),
    "r6": like(bug, to(300, 205, 45, .8, 1.4), on(gemback("#ffd95e", "#fff8d0", .20, .12, .7), stars("bug", "#a0fff0")), 1.08),
    "e7": like(skeleton, to(10, 280, 60, 1.3, .72), on(lambda J: hat(J["h"], .30, .25, "#5a4650", "#2f2430", "#ffb03a"), fire("b", (0, .20, .34), .55, .15, ("#ff4a1a", "#ff9a2e", "#fff08a"))), 1.24, BONE="#6f5a5a", BONE2="#4a383e"),
    "r7": like(M("ironguard"), wash(255, .55, .62), on(fire("h", (0, .06, .44), .34, .10, BLUEFIRE), collar("b", .42, .24, "#8a6cff", "#d0c0ff")), 1.05),
    "e8": like(golem, both(to(46, 95, 50, 1.6, 1.25), to(42, 34, 40, 1.9, 1.35)), on(kingly("golem", "#ff4a5e", 7), gemback("#ffb82a", "#fff6c0", .44, .20, 1.1)), 1.14),
    "r8": like(bug, wash(195, .28, 1.45), on(gemback("#8fe0ff", "#ffffff", .22, .12, 1.0), halo("bug", "#e0faff", .18)), 1.06),
    # 묘지
    "e9": like(zombie, both(to(230, 95, 40, .6, .75), to(275, 10, 30, .9, .8)), on(lambda J: hat(J["h"], .36, .24, "#3a3450", "#1f1a30", "#8fffb8"), antlers("bone", "#8a84a0", "#e0dcf0", .7), collar("b", .40, .22, "#8f8aa4", "#7fffb0")), 1.24),
    "r9": like(ghost, to(50, 228, 60, 1.3, 1.25, .12), on(stars("ghost", "#fff6b0"), halo("ghost", "#fff0a0", .30)), 1.05),
    "e10": like(skeleton, to(265, 280, 60, 1.4, .8), on(kingly("bone", "#b08aff", 7), collar("b", .42, .23, "#7a5ae0", "#e0d0ff"), gemback("#7a5ae0", "#e0d0ff", .34, .20, .9)), 1.26, BONE="#e0d8ff", BONE2="#9a8cd0"),
    "r10": like(lambda: bat(False), wash(220, .14, 1.55), on(halo("bat", "#d8ecff", .14), stars("bat", "#ffffff", 1)), 1.08),
    "e11": like(M("ironguard"), wash(218, .55, .72), on(antlers("helm", "#33405f", "#9fd0ff", 1.1), fire("b", (0, .22, .36), .50, .13, BLUEFIRE), collar("b", .44, .25, "#5a8ae0", "#c0e4ff")), 1.22),
    "r11": like(ghost, to(295, 228, 60, 1.6, 1.05, .12), on(kingly("ghost", "#ffd95e", 5), fly(.62, "#e8c8ff", "#a870f0", "#7a48d0", .46)), 1.05),
    "e12": like(M("cursed"), both(to(140, 264, 40, 1.0, .72), to(95, 325, 40, .9, 1.0)), on(antlers("hood", "#2f3a30", "#a0ffa8", 1.2), fire("b", (0, .22, .40), .55, .14, GREENFIRE), collar("b", .40, .25, "#c8d0a0", "#7fff9a")), 1.18),
    "r12": like(skeleton, wash(45, .10, 1.4), on(halo("bone", "#fff6c0", .16), fly(.66, "#ffffff", "#f4ecd8", "#e8c870", .36, .16)), 1.05),
    # 용암
    "e13": like(golem, both(to(20, 95, 50, .9, .9), to(300, 34, 40, .18, .62)), on(fire("h", (0, .04, .22), .44, .14, ("#ff4a1a", "#ff9a2e", "#fff08a")), gemback("#3a2c34", "#ff8a3a", .44, .20, 1.2)), 1.12),
    "r13": like(M("fireslime"), spin(190, 1.0, 1.1), on(fire("b", (0, 0, .72), .42, .13, BLUEFIRE), stars("slime", "#e0f8ff", 1)), 1.02),
    "e14": like(wolf, to(8, 218, 40, 2.0, .62, .25), on(lambda J: hound(J), antlers("wolf", "#2f2028", "#ff9a3a", 1.1)), 1.26),
    "r14": like(lambda: bat(True), spin(185, .95, 1.1), on(kingly("bat", "#ffffff", 5)), 1.08),
    "e15": like(M("fireknight"), spin(-18, 1.2, .72), on(antlers("helm", "#2a1a20", "#ff7a2a", 1.35), fire("b", (0, .24, .38), .60, .15, ("#c4201a", "#ff6a2a", "#ffd06a"))), 1.18),
    "r15": like(lambda: mobs2.dragon(False), both(to(265, 345, 30, .75, .42), to(20, 40, 25, 1.3, 1.0)), on(gemback("#ff5a2a", "#ffe08a", .40, .16, .8), antlers("dragon", "#2a1c30", "#ff8a3a", .8)), 1.10),
    "e16": like(M("ashmage"), spin(0, 1.35, 1.15), on(kingly("hood", "#ff3a2a", 8), fire("b", (0, .24, .42), .62, .15, WHITEFIRE), collar("b", .40, .26, "#ffcf52", "#ff5a3a")), 1.12),
    "r16": like(bug, to(48, 205, 45, 1.5, 1.6), on(fire("b", (0, .10, .24), .44, .15, WHITEFIRE), halo("bug", "#fff0a0", .20)), 1.08),
    # 성전
    "e17": like(golem, both(to(110, 95, 50, .9, 1.05), to(50, 34, 40, .35, 1.35)), on(garland("golem", ("#6fae4a", "#ff9fb8", "#a8d860", "#ffffff"), 12), gemback("#5fae5a", "#e0ffb0", .42, .20, .9), collar("b", .36, .31, "#f0bd58", "#7fe0ff")), 1.10),
    "r17": like(slime, to(330, 135, 70, .60, 1.45), on(garland("slime", ("#ffd95e", "#8fd8ff", "#ffffff", "#c8a0ff"), 9), stars("slime", "#fff6b0")), 1.0),
    "e18": like(wolf, to(20, 218, 40, 1.4, .85, .2), on(antlers("wolf", "#7a4a30", "#ffe0a0", 1.3), collar("n", -.02, .20, "#f0bd58", "#4fd8c8")), 1.28),
    "r18": like(lambda: mobs2.dragon(False), both(to(310, 345, 30, .55, 1.25), to(175, 40, 25, .8, 1.15)), on(garland("dragon", ("#ff9ab8", "#ffd95e", "#8fe8a0", "#8fd0ff"), 8), stars("dragon", "#ffffff", 1)), 1.06),
    "e19": like(M("dragonguard"), spin(170, .9, 1.05), on(kingly("helm", "#4fd0ff", 7), fly(.85, "#fff0c0", "#f0b84a", "#a8702a", .34, .18), collar("b", .44, .26, "#ffcf52", "#4fd0ff")), 1.20),
    "r19": like(lambda: mobs2.dragon(False), wash(215, .16, 1.35), on(gemback("#b0c8e8", "#ffffff", .40, .16, .7), halo("dragon", "#ffffff", .24)), 1.10),
    "e20": like(M("darkknight"), spin(150, 1.0, .9), on(kingly("helm", "#ffd95e", 8), fly(.95, "#5a4a80", "#2a2048", "#e8b84a", .34, .20), fire("b", (0, .24, .40), .50, .12, WHITEFIRE)), 1.20),
    "r20": like(M("ancient"), wash(48, .22, 1.40), on(halo("hood", "#fff0a0", .26), fly(.90, "#ffffff", "#fff0c8", "#f0bd58", .40, .18), stars("hood", "#ffffff", 1)), 1.08),
}.items()})
if __name__ == "__main__":
    mobs.main(sys.argv[sys.argv.index("--") + 1:])
