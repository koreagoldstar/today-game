"""마을 사람들: 주인공 뼈대에 머리 · 옷 · 소품을 바꿔 입힌다.  blender -P folk.py -- [이름…]  → out/bake/npc-이름/idle-방향-번호.png"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import kit, hero, anim
from anim import *

ALL = ["body", "hair", "haircap", "g0", "b0", "x"]
X = lambda: CUR.__setitem__("layer", "x")
W = rgb("#fffaf0")


def dress(J, top, skirt, trim, sleeve, low=-.19, flare=.30, puff=.085, long=False):
    """윗옷 + 치마(긴 옷) + 소매. 색과 길이만 사람마다 다르다"""
    X(); t = J["torso"]; A, A2, B, B2, T, S1 = [rgb(c) for c in (*top, *skirt, trim, sleeve)]
    rings("tunic", [(0, .196, .160), (.10, .194, .160), (.22, .184, .150), (.33, .166, .136), (.41, .140, .120), (.46, .09, .09)], [A2, A, A, A, A], parent=t, seg=36)
    rings("skirt" if low > -.25 else "robe", [(low, flare, flare * .90), (low + .03, flare * .99, flare * .89), (low * .45, .245, .212), (.05, .200, .165)], [T, B2, B], parent=J["hips"], top=False, bottom=False, seg=48, wob=lambda a, k: 1 + .05 * math.sin(a * 8) * (1 - k))
    for s in "RL":
        ball("puff" + s, (puff, puff, puff * .95), S1, parent=J["arm" + s], loc=(0, 0, -.045), seg=20, n=7)
        limb("slv" + s, J["arm" + s], .13, .074, .088, [S1, S1, S1, T])
        if long: rings("cuffs" + s, [(-.125, .098, .098), (-.105, .098, .098), (-.03, .078, .078), (.02, .070, .070)], [T, S1, S1], parent=J["fore" + s], seg=18)


def bow(J, c, c2, z=.36, y=-.205, k=1.0, p="torso"):
    b = joint("bow", J[p], (0, y, z)); b.scale = (k,) * 3
    for s in (-1, 1):
        lock("bw", [(.01 * s, 0, 0), (.07 * s, -.01, .035), (.13 * s, 0, .03), (.15 * s, .01, 0), (.12 * s, 0, -.035), (.02 * s, 0, -.012)], [.018, .035, .04, .04, .035, .018], .03, rgb(c), rgb(c2), parent=b, out=(0, 1, 0))
        lock("bt", [(.01 * s, 0, -.01), (.04 * s, -.01, -.07), (.07 * s, 0, -.14)], [.02, .032, .03], .016, rgb(c), rgb(c2), parent=b, out=(0, 1, 0))
    ball("bk", (.034, .03, .034), rgb(c2), parent=b, loc=(0, -.012, 0), seg=14, n=6)


def tail(J, x, y, z, A, B, L=1.0, w=.13):
    """통통한 물방울 모양 묶음 머리"""
    s = 1 if x > 0 else -1
    lock("tail", [(x, y, z), (x + .13 * s * L, y + .02, z + .03), (x + .19 * s * L, y, z - .16 * L), (x + .12 * s * L, y - .02, z - .34 * L), (x + .20 * s * L, y - .03, z - .45 * L)], [.05, w * .9, w, w * .75, .02], w * .95, A, B, k=7, seg=16, parent=J["head"], mat="hair", out=(0, 0, z - .1))


def elder(J):
    dress(J, ("#7f68c4", "#5a4699"), ("#7f68c4", "#5a4699"), "#ffe3a0", "#8f79d2", low=-.40, flare=.33, puff=.09, long=True)
    muffler(J, ("#efe8ff", "#ffffff", "#ffffff"))
    h, A, B = J["head"], rgb("#d5dcec"), rgb("#ffffff")
    # 뭉게구름 수염 · 콧수염 · 눈썹
    for x, z, r in ((0, .03, .135), (-.12, .075, .11), (.12, .075, .11), (-.205, .15, .085), (.205, .15, .085), (0, -.09, .105), (-.07, -.03, .10), (.07, -.03, .10), (.0, -.19, .06)):
        ball("beard", (r, r * .75, r), lambda v, r=r: mix(A, B, max(0, min(1, .55 + v.z / r))), parent=h, loc=(x, -.285 + abs(x) * .38, z), mat="hair", seg=20, n=8, line=.010)
    for s in (-1, 1):
        lock("must", [(.005 * s, -.375, .165), (.075 * s, -.385, .165), (.155 * s, -.345, .125), (.19 * s, -.32, .155)], [.03, .046, .036, .01], .04, B, parent=h, mat="hair", out=(0, .4, .15))
        lock("eb", [(.055 * s, -.372, .415), (.13 * s, -.385, .435), (.215 * s, -.325, .395), (.25 * s, -.31, .35)], [.026, .042, .036, .012], .034, B, parent=h, mat="hair", out=(0, .4, .3))
    ball("nose", (.036, .034, .032), rgb("#ffb8a4"), parent=h, loc=(0, -.375, .225), mat="skin", seg=14, n=6)
    # 끝이 꺾인 별무늬 고깔모자
    P, P2 = rgb("#7f68c4"), rgb("#5a4699")
    rings("brim", [(.13, .56, .54), (.15, .58, .56), (.20, .46, .45)], [P2, P], parent=h, loc=HC, seg=40, wob=lambda a, k: 1 + .03 * math.sin(a * 3 + 1))
    rings("hatc", [(.15, .47, .46), (.30, .41, .40), (.46, .26, .26, .02), (.60, .12, .12, .07, .05), (.67, .05, .05, .12, .13)], P, parent=h, loc=HC, seg=32)
    rings("hband", [(.165, .485, .475), (.25, .455, .445)], rgb("#ffe3a0"), parent=h, loc=HC, seg=32, k=1, top=False, bottom=False)
    ball("star", .055, rgb("#ffe98a"), parent=h, loc=HC + Vector((.15, .13, .67)), mat="glow", seg=14, n=6)
    g = grip(J, "x"); J["held"] = (g, -17)
    rings("st", [(-.62, .026, .026), (.62, .032, .032)], [rgb("#a06a3e")], parent=g, seg=10)
    lock("crook", [(0, 0, .58), (.12, 0, .68), (.09, 0, .85), (-.07, 0, .86), (-.09, 0, .75)], [.04, .04, .036, .03, .014], .04, rgb("#a06a3e"), parent=g, out=(0, 1, .7))
    ball("orb", .062, rgb("#aef6ff"), parent=g, loc=(.01, 0, .75), mat="glow", seg=14, n=6)


def smith(J):
    dress(J, ("#fff3dc", "#e6cfa6"), ("#8a5a3a", "#6b4128"), "#d79a5c", "#fff3dc", flare=.275, puff=.092); gloves0(J); boots0(J); X()
    h, t = J["head"], J["torso"]
    lock("apron", [(0, -.150, .38), (0, -.188, .22), (0, -.205, .06), (0, -.285, -.13)], [.10, .125, .155, .15], .014, rgb("#a4683e"), rgb("#8a5230"), parent=t, out=(0, .3, .2))
    plate("pock", [(-.06, -.045), (.06, -.045), (.06, .045), (-.06, .045)], .014, rgb("#c98a52"), edge=rgb("#ffe0a0"), parent=t, loc=(0, -.212, .13))
    muffler(J, ("#e85a3c", "#ff7d52", "#ffa06e"))
    band = [(math.sin(a) * .465, -math.cos(a) * .46 + .01, HC.z + .19) for a in np_lin(-2.6, 2.6, 17)]
    lock("band", band, [.045] * 17, .02, rgb("#4c566e"), rgb("#66748f"), parent=h, out=HC)
    for s in (-1, 1):
        ball("gog", (.115, .055, .115), rgb("#ffc95a"), parent=h, loc=(.125 * s, -.462, HC.z + .21), rot=(-22, 0, 14 * s), mat="metal", seg=20, n=7)
        ball("len", (.080, .055, .080), rgb("#9beaf6"), parent=h, loc=(.130 * s, -.492, HC.z + .205), rot=(-22, 0, 14 * s), mat="metal", seg=18, n=7, line=0)
    for s in (-1, 1): tail(J, .30 * s, .12, .60, hero.HAIR, hero.HAIR2, .72, .14); ball("tie", (.06, .06, .055), rgb("#ffc95a"), parent=h, loc=(.34 * s, .12, .60), seg=12, n=5)
    g = grip(J, "x"); J["held"] = (g, -24)
    rings("haft", [(-.16, .028, .028), (.30, .03, .03)], rgb("#a06a3e"), parent=g, seg=10)
    rings("hd", [(-.18, .10, .10), (-.155, .12, .12), (.155, .12, .12), (.18, .10, .10)], [rgb("#7d8cab"), rgb("#c3d0e4"), rgb("#7d8cab")], parent=g, loc=(0, 0, .30), rot=(0, 90, 0), seg=16, k=1, mat="metal")


def guild(J):
    dress(J, ("#4f86d6", "#3563ad"), ("#4f86d6", "#3563ad"), "#ffffff", "#ffffff", low=-.21, flare=.325, puff=.105); boots0(J); X()
    h = J["head"]
    rings("cape", [(.30, .225, .200), (.33, .225, .200), (.43, .175, .160), (.48, .10, .10)], [rgb("#ffd76a"), rgb("#3563ad"), rgb("#4f86d6")], parent=J["torso"], seg=36, bottom=False)
    bow(J, "#ff6f8e", "#ff9db2", .42, -.215, .85)
    for s in (-1, 1):
        tail(J, .33 * s, .06, .60, hero.HAIR, hero.HAIR2, 1.05, .15)
        b = joint("hb", h, (.36 * s, .0, .63)); b.rotation_euler = (0, 0, math.radians(20 * s)); J["hb"] = b
        bow(J, "#ff6f8e", "#ff9db2", 0, 0, .85, "hb")
    rings("beret", [(.20, .375, .365), (.23, .41, .40), (.31, .455, .445), (.39, .34, .33), (.42, .10, .10)], [rgb("#ffd76a"), rgb("#4f86d6"), rgb("#4f86d6")], parent=h, loc=HC + Vector((.06, .02, .085)), rot=(0, 9, 0), seg=32)
    ball("pin", (.05, .03, .05), rgb("#ffe08a"), parent=h, loc=HC + Vector((-.10, -.40, .345)), mat="metal", seg=14, n=6)
    book = joint("bk", J["handL"], (-.05, -.09, -.02)); book.rotation_euler = (math.radians(100), 0, math.radians(-10))
    plate("cov", [(-.13, -.16), (.13, -.16), (.13, .16), (-.13, .16)], .05, rgb("#c8504a"), edge=rgb("#ffe0a0"), parent=book)


def cook(J):
    dress(J, ("#ffe9c2", "#f0cf98"), ("#ffb45e", "#ee9440"), "#fffaf0", "#ffe9c2", low=-.20, flare=.31, puff=.10); boots0(J); X()
    h, W1, W2, t = J["head"], rgb("#ffffff"), rgb("#e6e9f4"), J["torso"]
    lock("apron", [(0, -.150, .37), (0, -.188, .22), (0, -.206, .06), (0, -.305, -.15)], [.085, .11, .165, .19], .014, W, W, parent=t, out=(0, .3, .2))
    ball("hrt", (.035, .02, .035), rgb("#ff6f6a"), parent=t, loc=(-.018, -.196, .22), seg=12, n=5, line=0); ball("hrt", (.035, .02, .035), rgb("#ff6f6a"), parent=t, loc=(.018, -.196, .22), seg=12, n=5, line=0); ball("hrt", (.028, .02, .038), rgb("#ff6f6a"), parent=t, loc=(0, -.198, .195), seg=12, n=5, line=0)
    bow(J, "#ff6a5c", "#ff9682", .38, -.175, 1.05)
    rings("hatb", [(.20, .40, .39), (.23, .41, .40), (.36, .39, .38), (.38, .34, .33)], [W2, W1, W1], parent=h, loc=HC, seg=32, k=2)
    for i in range(7):
        a = i * 2 * math.pi / 7
        ball("puff", (.235, .235, .20), lambda v: mix(W2, W1, max(0, min(1, .5 + v.z * 4))), parent=h, loc=HC + Vector((math.cos(a) * .235, math.sin(a) * .235, .47)), seg=18, n=7)
    ball("pufft", (.29, .29, .19), W1, parent=h, loc=HC + Vector((0, 0, .57)), seg=20, n=7, line=0)
    for s in (-1, 1):  # 땋은 머리
        for i in range(4): ball("braid", (.082 - i * .008,) * 3, mix(hero.HAIR, hero.HAIR2, .35 + .12 * i), parent=h, loc=(.335 * s + .012 * i * s, -.10 - i * .012, .20 - i * .095), mat="hair", seg=16, n=6)
        ball("tie", (.045, .045, .035), rgb("#ff6a5c"), parent=h, loc=(.375 * s, -.145, -.155), seg=12, n=5); ball("tip", (.05, .05, .06), hero.HAIR2, parent=h, loc=(.38 * s, -.15, -.215), mat="hair", seg=12, n=5)
    pot = joint("pt", J["handR"], (.0, -.07, -.02)); pot.rotation_euler = (math.radians(75), 0, 0)  # 손에 든 물약
    rings("bt", [(-.10, .06, .06), (-.08, .10, .10), (.02, .11, .11), (.10, .05, .05), (.16, .045, .045), (.18, .06, .06)], [rgb("#e8455a"), rgb("#ff7a86"), rgb("#ffc2c4"), rgb("#e8f6ff"), rgb("#e8f6ff")], parent=pot, seg=20, mat="metal")
    rings("ck", [(.17, .042, .042), (.24, .04, .04)], rgb("#b57b48"), parent=pot, seg=12)


def kid(J):
    dress(J, ("#ffc84a", "#e2a22c"), ("#ffc84a", "#e2a22c"), "#fff4dc", "#ffc84a", low=-.16, flare=.27, puff=.09); boots0(J)
    muffler(J, ("#3f9a58", "#5cbc6c", "#8fdc84")); cape(J, rgb("#5cbc6c"), rgb("#3f9a58"), rgb("#fff4dc"), .15, .24)
    for m in ("cape0", "cape1", "cape2"):
        for o in J[m].children:
            if "layer" in o: o["layer"] = "x"
    g = grip(J, "x"); J["held"] = (g, -44); w, w2 = rgb("#d8a060"), rgb("#a06a3e")  # 나무 칼
    plate("bl", [(-.045, .09), (.045, .09), (.045, .50), (0, .58), (-.045, .50)], .024, w, edge=w2, parent=g)
    rings("gd", [(-.12, .03, .03), (.12, .03, .03)], w2, parent=g, loc=(0, 0, .08), rot=(0, 90, 0), seg=10, k=1); rings("gp", [(-.10, .024, .024), (.08, .026, .026)], w2, parent=g, seg=10)
    pot = [(math.sin(a) * .40, -math.cos(a) * .395 + .01, HC.z + .215) for a in np_lin(-math.pi, math.pi, 21)]  # 종이 왕관
    for i in range(8):
        a = i * math.pi / 4
        lock("cr", [(math.sin(a) * .345, -math.cos(a) * .34 + .01, HC.z + .30), (math.sin(a) * .355, -math.cos(a) * .35 + .01, HC.z + .39), (math.sin(a) * .365, -math.cos(a) * .36 + .01, HC.z + .48)], [.14, .10, .012], .014, rgb("#ffd84e"), rgb("#ffee9a"), parent=J["head"], out=HC)


def np_lin(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]


# 이름: 머리색 둘 · 꾸미기 · 머리 층 · 앞머리 · 키 · 자세(차렷 대신 저마다의 몸짓)
FOLK = {
    "elder": ("#dfe4f0", "#ffffff", elder, "haircap", "round", .96, {"armR": (-26, 36, 0), "foreR": (-36, 0, 0), "armL": (-24, -10, 0), "foreL": (-80, 0, 30), "head": (4, 3, 0)}),
    "smith": ("#d2452e", "#ff9a62", smith, "hair", "sweep", 1.0, {"armR": (-14, 42, 0), "foreR": (-74, 0, 0), "armL": (14, -44, 0), "foreL": (-74, 0, 62), "head": (0, -5, 0), "torso": (0, 0, 6)}),
    "guild": ("#4a62b0", "#a6bcf6", guild, "hair", "round", .98, {"armL": (-14, -14, 0), "foreL": (-84, 0, -30), "armR": (-96, 62, 0), "foreR": (-24, 0, 0), "head": (2, 6, 0), "legL": (0, 3, 0)}),
    "cook": ("#e2a03c", "#ffe28c", cook, "haircap", "sweep", .98, {"armR": (-60, 16, 0), "foreR": (-52, 0, 0), "armL": (-10, -34, 0), "foreL": (-60, 0, 30), "head": (0, -6, 0)}),
    "kid": ("#7a4a30", "#c08a5a", kid, "hair", "messy", .74, {"armR": (-88, 58, 0), "foreR": (-30, 0, 0), "armL": (12, -46, 0), "foreL": (-80, 0, 62), "legR": (0, 9, 0), "legL": (0, -9, 0), "head": (-4, 5, 0)}),
}


def make(name):
    a, b, dressup, cut, bang, s, pose = FOLK[name]
    hero.HAIR, hero.HAIR2 = rgb(a), rgb(b); anim.WHO = name + "-"
    J = skeleton(); body(J); hair(J, bang); dressup(J)
    J["root"].scale = (s, s, s); J["pose"] = pose
    if "held" in J:  # 손에 든 긴 물건은 팔 각도와 상관없이 세워 쥔다 (tilt: 바깥으로 기운 각도)
        stand(J, 0); bpy.context.view_layer.update()
        g, tilt = J["held"]
        g.rotation_euler = (g.parent.matrix_world.to_3x3().normalized().inverted() @ Euler((math.radians(12), math.radians(tilt), 0)).to_matrix()).to_euler()
    return J, [l for l in ALL if l != ("haircap" if cut == "hair" else "hair")]


def stand(J, t):
    """저마다의 자세로 숨 쉬듯 살랑인다"""
    s, c, P = math.sin(2 * math.pi * t), math.cos(2 * math.pi * t), dict(J["pose"])
    add = lambda k, d: P.__setitem__(k, tuple(x + y for x, y in zip(P.get(k, REST[k]), d)))
    add("head", (-1.5 * s, 2.5 * s, 0)); add("torso", (1.5 * s, 0, 0)); add("armR", (5 * s, 2 * s, 0)); add("armL", (-2 * s, -2 * s, 0))
    put(J, {**P, "cape0": (12 + 3 * c, 0, 0), "cape1": (4 + 4 * c, 0, 0), "cape2": (3 + 5 * s, 0, 0)}, (0, -.02 * (1 - c) / 2))


if __name__ == "__main__":
    A_ = sys.argv[sys.argv.index("--") + 1:]
    look = "look" in A_
    for name in [a for a in A_ if a in FOLK] or FOLK:
        kit._mats.clear()
        if look: scene_setup(size=440, px=190, target=1.1, samples=16)
        else: scene_setup(size=304, px=80, target=1.0, samples=16)
        J, L = make(name); show(L)
        d_ = os.path.join(OUT, "bake", "npc-" + name); os.makedirs(d_, exist_ok=True)
        for i in range(1 if look else 6):
            face("blink" if i == 5 else "smile"); stand(J, i / 6)
            for d in (0, 45): turn(J, d); shot(os.path.join(OUT, f"folk-{name}-{d}.png") if look else f"{d_}/idle-{d}-{i}.png")
        print("FOLK", name, flush=True)
