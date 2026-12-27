"""지역마다 4종씩 더한 몬스터 20종. mobs · mobs2 의 몸을 빌려 색을 바꾸고 뿔 · 날개 · 모자 같은 것을 새로 단다.
blender -P mobs3.py -- (look | bake) 이름 ..."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import colorsys, kit, mobs, mobs2
from mobs2 import *


def like(base, dye, extra=None, k=1.0, **const):
    """base 몸을 dye(색상°, 채도, 밝기) 로 물들이고 extra(J) 로 꾸민다. const: 쇠 · 뼈처럼 미리 정해 둔 색"""
    def make():
        def dyed(h):
            c = h.lstrip("#"); a, l, v = colorsys.rgb_to_hsv(*(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)))
            a, l, v = dye(a * 360, l, v); q = colorsys.hsv_to_rgb((a % 360) / 360, max(0, min(1, l)), max(0, min(1, v)))
            return kit.rgb("#%02x%02x%02x" % tuple(round(x * 255) for x in q))
        old = {n: getattr(mobs2, n) for n in const}
        mobs.rgb = mobs2.rgb = dyed
        for n, h in const.items(): setattr(mobs2, n, kit.rgb(h))
        try: J, pose = base()
        finally:
            mobs.rgb = mobs2.rgb = kit.rgb
            for n, c in old.items(): setattr(mobs2, n, c)
        if extra: extra(J)
        J["root"].scale = (k, k, k)
        return J, pose
    return make


def to(hue, near=None, w=50, s=1.0, v=1.0, ds=0):
    """near 색 둘레 ±w 만 hue 로. near 가 없으면 색이 있는 것은 모두"""
    def f(a, l, b):
        d = 0 if near is None else (a - near + 180) % 360 - 180
        return ((hue + d * .5) if near is not None else hue, l * s + ds, b * v) if l > .10 and abs(d) <= w else (a, l, b)
    return f


def both(*fs):
    def f(a, l, b):
        for g in fs:
            q = g(a, l, b)
            if q != (a, l, b): return q
        return a, l, b
    return f


def petals(p, z, col, r, n=7, y=0):
    for i in range(n):
        a = 2 * math.pi * i / n
        ball("pt", (r * .5, r * .5, r * .16), rgb(col), parent=p, loc=(math.cos(a) * r * .72, y + math.sin(a) * r * .72, z), rot=(0, 0, math.degrees(a)), seg=12, n=4, line=.008)
    ball("ptc", (r * .36, r * .36, r * .24), rgb("#ffd95e"), parent=p, loc=(0, y, z + r * .06), seg=14, n=5, line=.008)


def hat(p, z, r, a, b, lamp=None):
    rings("hat", [(z, r * 1.18, r * 1.18), (z + .03, r * 1.2, r * 1.2), (z + .035, r, r), (z + r * .55, r * .86, r * .86), (z + r * .85, r * .4, r * .4)], [rgb(b), rgb(a), rgb(a)], parent=p, seg=28)
    if lamp:
        ball("lampb", .062, rgb("#6b5a4a"), parent=p, loc=(0, -r * 1.0, z + r * .42), mat="metal", seg=14, n=5, line=.008)
        ball("lamp", .050, rgb(lamp), parent=p, loc=(0, -r * 1.0 - .035, z + r * .42), mat="glow", seg=14, n=5, line=0)


def slime_berry(J):
    petals(J["b"], .83, "#ffffff", .13)
    for i, (x, z) in enumerate(((-.30, .50), (.05, .60), (.30, .46), (-.12, .22), (.20, .20))):
        d = math.sqrt(max(.01, .235 - x * x - (z - .33) ** 2 * .9)); ball("seed", (.016, .010, .024), rgb("#fff0a0"), parent=J["b"], loc=(x, -d * .93, z), mat="glow", seg=8, n=4, line=0)


def slime_gold(J):
    crown(J["b"], (0, 0, .74), .19, rgb("#ff5a6e"), 6, .16)
    for s in (-1, 1): wing(joint("gw", J["b"], (.36 * s, .12, .38)), s, .46, rgb("#ffffff"), rgb("#ffe9a8"), rgb("#f0bd58"), 2)


def poison(J):
    for i, (x, y, z, r) in enumerate(((-.24, -.20, .26, .045), (.10, -.30, .30, .055), (.30, -.02, .24, .04), (0, 0, .46, .06))): ball("bub", r, rgb("#d8ff8a"), parent=J["cap"], loc=(x, y, z), mat="metal", seg=14, n=5, line=.007)


def hornrabbit(J):
    horn(J["h"], [(0, -.14, .25), (0, -.20, .36), (0, -.25, .47)], .048, rgb("#fff0b8"), rgb("#e8a848"))
    for s in (-1, 1): lock("tuft", [(.12 * s, -.12, .06), (.20 * s, -.11, .04), (.27 * s, -.07, .07)], [.045, .035, .004], .02, rgb("#ffffff"), parent=J["h"], out=(0, 0, .2))


def fox(J):
    lock("scarf", [(0, -.20, .10), (0, -.25, -.02), (.03, -.24, -.15)], [.07, .06, .015], .025, rgb("#4fae6a"), rgb("#2f8a5a"), parent=J["n"], out=(0, 3, 0))
    petals(J["h"], .22, "#ff9fc0", .055, 5, -.02)


def hound(J):
    f = flame(J["n"], (0, .06, .12), .46, .15, "mane", J, 7, seed=4); f.rotation_euler = (R(-24), 0, 0)
    t = flame(J["t"], (0, .30, .26), .34, .10, "tail", J, 5, seed=8)


def moonwolf(J):
    for s in (-1, 1): wing(joint("mw", J["b"], (.15 * s, .06, .16)), s, .74, rgb("#ffffff"), rgb("#bfe4ff"), rgb("#f0bd58"), 3)
    plate("moon", [(0, .075), (-.055, .035), (-.055, -.035), (0, -.075), (-.018, -.03), (-.018, .03)], .018, rgb("#ffe27a"), parent=J["h"], loc=(.012, -.215, .19), mat="glow", line=.005)


def goldbug(J):
    horn(J["h"], [(0, -.16, .12), (0, -.30, .24), (0, -.32, .42)], .055, rgb("#ffe9b0"), rgb("#8a5a20"))
    for s in (-1, 1): horn(J["h"], [(.09 * s, -.14, .10), (.16 * s, -.24, .16), (.17 * s, -.27, .25)], .034, rgb("#ffe9b0"), rgb("#8a5a20"))


def lavabug(J):
    flame(J["b"], (0, .10, .24), .40, .15, "back", J, 6, seed=3)


def crystalbat(J):
    for x, rx, ry, h_ in ((0, 0, 0, .24), (-.10, 0, -22, .17), (.10, 0, 22, .17)): crystal(J["b"], (x, .02, .22), (rx, ry, 0), h_, .045, rgb("#5fd0f0"), rgb("#e8ffff"))


def vampbat(J):
    for s in (-1, 1): plate("col", [(0, 0), (.20 * s, .06), (.30 * s, .26), (.10 * s, .16)][::s], .02, rgb("#3a1a30"), edge=rgb("#c42a48"), parent=J["b"], loc=(.04 * s, .10, -.02), line=.009)
    ball("gem", (.035, .02, .045), rgb("#ff4a6a"), parent=J["b"], loc=(0, -.255, -.03), mat="metal", seg=12, n=5, line=.007)


def miner(J): hat(J["h"], .30, .235, "#ffc83a", "#c98420", "#fffbe0")


def boneking(J):
    crown(J["h"], (0, .0, .38), .19, rgb("#ff4a5a"), 7, .17); cape(J, rgb("#8a1f34"), rgb("#d8485a"), .60, .30)


def swamp(J):
    for i, (x, y, z) in enumerate(((-.10, -.10, .40), (.08, .02, .43), (.0, -.18, .37))): lock("weed", [(x, y, z), (x * 1.8, y * 1.4, z - .02), (x * 2.3, y * 1.5, z - .20)], [.045, .04, .005], .02, rgb("#3f8a5a"), rgb("#8fd07a"), parent=J["h"], out=(0, 0, .2))
    for x, y in ((-.05, -.06), (.07, .06)): rings("sw", [(0, .02, .02), (.08, .02, .02)], rgb("#fff0dc"), parent=J["h"], loc=(x, y, .40), seg=10, line=.007); rings("swc", [(-.01, .06, .06), (.03, .045, .045), (.055, .01, .01)], rgb("#b06adf"), parent=J["h"], loc=(x, y, .48), seg=14, line=.007)


def wraith(J):
    for s in (-1, 1): horn(J["hem"], [(.12 * s, -.02, .50), (.22 * s, .0, .60), (.24 * s, -.03, .72)], .045, rgb("#ffd0b0"), rgb("#7a1a34"))


def ashmage(J):
    f = flame(J["w"], (0, 0, .56), .30, .085, "staff", J, 5, seed=2)


def firedrake(J):
    flame(J["h"], (0, .10, .24), .30, .10, "crest", J, 5, seed=6)


def frostdrake(J):
    for x, rx, ry, h_ in ((0, 0, 0, .22), (-.08, 0, -24, .15), (.08, 0, 24, .15)): crystal(J["h"], (x, .04, .22), (rx - 14, ry, 0), h_, .042, rgb("#8fd8ff"), rgb("#ffffff"))


def holygolem(J):
    rings("halo", [(0, .20, .20), (.018, .235, .235), (.036, .20, .20)], rgb("#ffd95e"), parent=J["h"], loc=(0, 0, .42), mat="glow", seg=36, k=1, top=False, bottom=False)
    for s in (-1, 1): plate("rune", star(.09, .035, 4), .03, rgb("#ffcf52"), parent=J["a%d" % s], loc=(0, -.24, -.02), mat="glow", line=.006)


gray = lambda h, s, v: lambda a, l, b: (h, s * (1 if l > .08 else .4), b * v)
mobs.MOBS.update({k: (f, 1.0) for k, f in {
    "berryslime": like(slime, to(348, 135, 70, 1.05, 1.0), slime_berry, .92),
    "poisonshroom": like(mushroom, both(to(282, 5, 28, .75, .92), to(190, 105, 50, .8, .9)), poison, 1.06),
    "hornrabbit": like(rabbit, to(18, 28, 30, 1.15, .62), hornrabbit, 1.12),
    "fox": like(wolf, to(22, 218, 40, 1.75, 1.45, .12), fox, .88),
    "mossgolem": like(golem, to(92, 34, 40, 1.3, .92, .10), None, .74),
    "goldbug": like(bug, to(42, 205, 45, 1.0, 1.06), goldbug, 1.04),
    "crystalbat": like(lambda: bat(False), to(196, 275, 60, .78, 1.05), crystalbat, 1.06),
    "miner": like(skeleton, to(206, 280, 60, .9, .8), miner, 1.0),
    "vampbat": like(lambda: bat(False), to(345, 275, 60, 1.05, .72), vampbat, 1.10),
    "swampzombie": like(zombie, both(to(176, 95, 40, .95, .92), to(262, 10, 30, .8, .9)), swamp, 1.05),
    "wraith": like(ghost, to(350, 228, 60, 1.9, .92, .10), wraith, 1.08),
    "boneking": like(skeleton, to(348, 280, 60, 1.1, .8), boneking, 1.14, STEEL="#ffe08a", STEEL2="#c98420"),
    "lavabug": like(bug, to(8, 205, 45, 1.05, .82), lavabug, 1.0),
    "hellhound": like(wolf, to(355, 218, 40, .75, .55), hound, 1.10),
    "ashmage": like(cursed, both(to(14, 264, 40, 1.0, .75), to(36, 325, 40, .9, 1.05)), ashmage, 1.04),
    "firedrake": like(lambda: mobs2.dragon(False), both(to(8, 345, 30, 1.15, .72), to(28, 40, 25, 1.1, 1.0)), firedrake, 1.06),
    "goldslime": like(slime, to(47, 135, 70, 1.25, 1.1), slime_gold, .96),
    "frostdrake": like(lambda: mobs2.dragon(False), both(to(205, 345, 30, .85, 1.02), to(190, 40, 25, .45, 1.05)), frostdrake, 1.06),
    "moonwolf": like(wolf, to(212, 218, 40, .45, 1.5), moonwolf, 1.10),
    "holygolem": like(golem, both(to(44, 95, 50, .75, 1.2), to(40, 34, 40, .55, 1.32)), holygolem, 1.0),
}.items()})
if __name__ == "__main__":
    mobs.main(sys.argv[sys.argv.index("--") + 1:])
