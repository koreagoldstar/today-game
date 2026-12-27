"""직업별 모습: 궁수(1) · 마법사(2) 의 무기 · 옷 · 모자. 전사(0)는 hero.py 의 기본 모델"""
from hero import *

BOW = [(0, .10, .52), (0, -.02, .36), (0, -.07, .16), (0, -.045, 0), (0, -.07, -.16), (0, -.02, -.36), (0, .10, -.52)]


def as_layer(name, fn, *a, **k):
    """이미 있는 옷 함수를 그대로 쓰고 층 이름만 바꾼다"""
    old = set(bpy.context.scene.objects); fn(*a, **k)
    for o in bpy.context.scene.objects:
        if o not in old and "layer" in o: o["layer"] = name


def bow1(J):
    CUR["layer"] = "w1"
    b = J["bow"] = joint("bow", J["handL"], (0, -.01, -.04)); b.scale = (1.12,) * 3
    W, W2, L = rgb("#f0b552"), rgb("#c47a34"), rgb("#7cc45a")
    lock("limb", BOW, [.022, .040, .048, .040, .048, .040, .022], .034, W, W2, parent=b, out=(0, 2, 0), k=6)
    rings("wrap", [(-.075, .036, .040), (.075, .036, .040)], rgb("#5b3420"), parent=b, loc=(0, -.05, 0), seg=12)
    for s in (-1, 1):
        ball("tipb", .030, GOLD, parent=b, loc=(0, .10, .52 * s), mat="metal", seg=10, n=5)
        lock("lf", [(0, -.06, .13 * s), (.03, -.13, .20 * s), (0, -.12, .30 * s)], [.015, .05, .005], .012, L, rgb("#c6ee86"), parent=b, out=(0, 2, 0))
    n = J["nock"] = joint("nock", b, (0, .10, 0))
    for s in (-1, 1): lock("str", [(0, 0, .52 * s), (0, 1, 0)], [.009, .009], .009, rgb("#fff6dc"), k=1, seg=6, parent=n, out=(9, 0, 0), line=0)
    a = J["arrow"] = joint("arrow", b, (0, .10, 0))
    arrow(a)
    # 등에 멘 화살통
    q = joint("quiv", J["torso"], (.03, .235, .20)); q.rotation_euler = (math.radians(-8), math.radians(28), 0)
    rings("qv", [(-.20, .055, .055), (-.17, .075, .070), (.12, .085, .078), (.145, .098, .090), (.17, .092, .084)], [W2, LEATHER, LEATHER, GOLD, GOLD], parent=q, seg=18)
    for x, y in ((-.03, .0), (.035, .02), (.0, -.03)):
        rings("sh", [(.10, .010, .010), (.27, .010, .010)], rgb("#e8c89a"), parent=q, loc=(x, y, 0), seg=8, line=0)
        for r in (0, 90): lock("fl", [(x, y, .20), (x, y, .27), (x, y, .32)], [.03, .036, .012], .010, rgb("#ff7a5c"), rgb("#ffd0b0"), parent=q, out=((9, 0, .2) if r else (0, 9, .2)))


def arrow(p):
    """촉이 -Y 를 보는 화살 (오늬가 원점)"""
    a = joint("ar", p, (0, 0, 0)); a.rotation_euler = (math.radians(90), 0, 0)
    rings("shaft", [(0, .011, .011), (.56, .011, .011)], rgb("#e8c89a"), parent=a, seg=8)
    plate("head", [(-.038, .54), (.038, .54), (0, .66)], .016, rgb("#eef4fb"), edge=rgb("#9fb4cd"), parent=a, mat="metal")
    for s in (0, 90):
        f = joint("fj", a, (0, 0, 0)); f.rotation_euler = (0, 0, math.radians(s))
        plate("fl", [(-.036, .02), (.036, .02), (.036, .10), (.010, .15), (-.010, .15), (-.036, .10)], .008, rgb("#ff7a5c"), parent=f)


def staff2(J):
    CUR["layer"] = "w2"
    s = J["staff"] = joint("staff", J["handR"], (0, -.01, -.035)); s.scale = (1.1,) * 3
    W, W2 = rgb("#a4683c"), rgb("#70442a")
    rings("pole", [(-.52, .018, .018), (-.40, .026, .026), (.10, .028, .028), (.26, .036, .036), (.30, .030, .030)], [W2, W, W, W], parent=s, seg=12)
    rings("band", [(.17, .042, .042), (.21, .046, .046), (.25, .042, .042)], GOLD, parent=s, seg=14, mat="metal")
    for i in range(3):  # 별 구슬을 감싼 가지
        a = math.radians(i * 120 + 30); c = Vector((math.cos(a), math.sin(a), 0))
        lock("claw", [c * .02 + Vector((0, 0, .27)), c * .11 + Vector((0, 0, .32)), c * .125 + Vector((0, 0, .42)), c * .06 + Vector((0, 0, .53))], [.030, .034, .028, .006], .030, W, W2, parent=s, out=(0, 0, .42))
    ball("orb", .088, lambda v: mix(rgb("#5a8cff"), rgb("#c9f4ff"), max(0, min(1, .5 + v.z / .14))), parent=s, loc=(0, 0, .42), mat="glow", seg=18, n=8)
    lock("leafc", [(0, -.03, .22), (.05, -.07, .17), (.03, -.07, .06)], [.012, .042, .004], .010, rgb("#7cc45a"), rgb("#c6ee86"), parent=s, out=(0, 1, .1))


def feather_hat(J):
    """숲 사냥꾼 모자: 앞이 뾰족한 챙 + 큰 깃털"""
    CUR["layer"] = "h1"
    h, A, B, D = J["head"], rgb("#4fa06a"), rgb("#86cf86"), rgb("#2f7452")
    def brim(a, k): return 1 + (.20 * max(0, -math.sin(a)) ** 6 if k < .5 else 0) + .02 * math.sin(a * 3)
    j = joint("hj", h, HC); j.rotation_euler = (math.radians(-7), math.radians(5), 0)
    rings("brim", [(.150, .505, .495), (.170, .52, .51), (.215, .47, .46)], [D, B], parent=j, seg=44, wob=brim)
    rings("crown", [(.16, .47, .46), (.27, .425, .42, 0, .01), (.39, .30, .33, 0, .05), (.49, .13, .19, 0, .09), (.52, .04, .07, 0, .10)], [A, A, B, B], parent=j, seg=34)
    rings("hb", [(.175, .485, .475), (.245, .455, .447)], rgb("#8a5230"), parent=j, seg=34, k=1, top=False, bottom=False)
    lock("fea", [(-.40, -.16, .20), (-.49, -.05, .37), (-.50, .12, .53), (-.42, .32, .62)], [.030, .095, .105, .008], .020, rgb("#ff6f57"), rgb("#ffe0c0"), parent=j, out=(0, 0, .2), seg=12)
    lock("fea2", [(-.40, -.20, .20), (-.52, -.12, .30), (-.56, .02, .40)], [.026, .062, .006], .018, rgb("#fff3dc"), rgb("#ffffff"), parent=j, out=(0, 0, .2), seg=10)
    ball("pin", (.045, .045, .045), GOLD, parent=j, loc=(-.40, -.235, .205), mat="metal", seg=12, n=5)


def witch_hat(J):
    """나뭇잎 띠를 두른 고깔모자"""
    CUR["layer"] = "h2"
    h, P, P2, L = J["head"], rgb("#5f74dc"), rgb("#3f4fae"), rgb("#ffe3a0")
    rings("brim", [(.13, .57, .55), (.15, .59, .57), (.20, .46, .45)], [P2, P], parent=h, loc=HC, seg=40, wob=lambda a, k: 1 + .035 * math.sin(a * 3 + 2.4))
    rings("hatc", [(.15, .47, .46), (.30, .41, .40), (.46, .26, .26, .02), (.60, .12, .12, .07, .05), (.67, .05, .05, .12, .13)], P, parent=h, loc=HC, seg=32)
    rings("hband", [(.165, .485, .475), (.25, .455, .445)], L, parent=h, loc=HC, seg=32, k=1, top=False, bottom=False)
    for i in range(5):
        a = math.radians(-34 + i * 17); c = Vector((math.sin(a), -math.cos(a), 0))
        lock("lb", [c * .455 + HC + Vector((0, 0, .18)), c * .52 + HC + Vector((0, 0, .235)), c * .50 + HC + Vector((0, 0, .32))], [.03, .056, .006], .014, rgb("#6fb84e"), rgb("#c6ee86"), parent=h, out=HC)
    ball("st", .062, rgb("#ffe98a"), parent=h, loc=HC + Vector((.15, .13, .67)), mat="glow", seg=14, n=6)


def plain(J, c, scarf, low=-.115):
    """장비가 없을 때 입는 옷: 짧은 겉옷 + 목도리"""
    A, A2, T = map(rgb, c); t = J["torso"]
    rings("tunic", [(.09, .190, .154), (.22, .180, .145), (.33, .162, .131), (.41, .134, .114), (.46, .085, .085)], [A2, A, A, A], parent=t, seg=36)
    rings("skirt", [(low - .02, .262, .228), (low + .005, .258, .224), (-.03, .216, .182), (.05, .186, .150)], [T, A2, A], parent=J["hips"], top=False, bottom=False, seg=44, wob=lambda a, k: 1 + .04 * math.sin(a * 7) * (1 - k))
    muffler(J, scarf)


ARCHER = dict(c=("#efbd55", "#c08a34", "#fff6dc"), scarf=("#2f7452", "#4fa06a", "#86cf86"), back=("#4fa06a", "#2f7452"))
MAGE = dict(c=("#6f83e6", "#4757ba", "#ffe3a0"), scarf=("#d9c8ff", "#f3ecff", "#ffffff"), back=("#7c62cc", "#4b3a94"))


def add(J):
    bow1(J); staff2(J); feather_hat(J); witch_hat(J)
    as_layer("cloth1", plain, J, ("#5cad78", "#37805a", "#fff0c4"), ("#e09a4a", "#f0b060", "#ffd08a"))
    as_layer("cloth2", plain, J, ("#7f90ea", "#5565c6", "#ffe3a0"), MAGE["scarf"], -.15)
    as_layer("a1", armor0, J, **ARCHER); as_layer("a2", armor0, J, **MAGE)


JOB = {1: (["body", "cloth1", "hair", "w1"], ["body", "haircap", "w1", "h1", "a1", "g0", "b0"]),
       2: (["body", "cloth2", "hair", "w2"], ["body", "haircap", "w2", "h2", "a2", "g0", "b0"])}


# ───────────────── 성기사(3) · 무투가(4) ─────────────────
def hammer3(J):
    """햇살 망치(오른손) + 해 무늬 방패(왼팔)"""
    g = grip(J, "w3"); g.scale = (1.25,) * 3
    S1, S2, B = rgb("#f4f7ff"), rgb("#a9b8d6"), rgb("#4f8fe0")
    rings("pole", [(-.16, .020, .020), (-.13, .026, .026), (.42, .024, .024)], [GOLD, LEATHER2, LEATHER], parent=g, seg=12)
    ball("pommel", .036, GOLD, parent=g, loc=(0, 0, -.17), mat="metal", seg=12, n=5)
    h = joint("hh", g, (0, 0, .49)); h.rotation_euler = (0, math.radians(90), 0)
    rings("hd", [(-.215, .080, .080), (-.20, .112, .112), (-.13, .118, .118), (-.115, .092, .092), (.115, .092, .092), (.13, .118, .118), (.20, .112, .112), (.215, .080, .080)], [S2, S1, GOLD, S1, GOLD, S1, S2], parent=h, seg=22, mat="metal")
    for y in (-1, 1): ball("gem", (.050, .024, .050), rgb("#ffe27a"), parent=g, loc=(0, .094 * y, .49), mat="glow", seg=14, n=5)
    s = joint("shj", J["foreL"], (.085, -.02, -.10)); s.rotation_euler = (0, 0, math.radians(68)); s.scale = (1.15,) * 3
    P = [(-.17, .19), (0, .235), (.17, .19), (.185, .02), (.12, -.15), (0, -.25), (-.12, -.15), (-.185, .02)]
    plate("sh", P, .040, B, bev=.25, edge=GOLD, parent=s, mat="metal")
    ball("sun", (.062, .022, .062), rgb("#ffe27a"), parent=s, loc=(0, -.045, .02), mat="glow", seg=16, n=5)
    for i in range(8):
        a = math.radians(i * 45); d = Vector((math.cos(a), 0, math.sin(a)))
        lock("ray", [d * .070 + Vector((0, -.043, .02)), d * .118 + Vector((0, -.040, .02))], [.022, .003], .012, rgb("#fff3b8"), parent=s, out=(0, 9, 0), mat="glow", k=1)


def wing_helm(J):
    """양옆에 하얀 날개가 달린 은빛 투구"""
    CUR["layer"] = "h3"
    h, S1, S2 = J["head"], rgb("#f0f4ff"), rgb("#aebcda")
    rings("cap", [(.13, .470, .458), (.20, .474, .462), (.32, .415, .405), (.43, .28, .275), (.49, .10, .10)], [S2, S1, S1, S1], parent=h, loc=HC, seg=40, mat="metal")
    rings("rim", [(.115, .478, .466), (.135, .496, .484), (.185, .496, .484), (.205, .478, .466)], GOLD, parent=h, loc=HC, seg=40, k=1, top=False, bottom=False, mat="metal")
    lock("crest", [(0, -.45, .24), (0, -.32, .44), (0, 0, .545), (0, .30, .43), (0, .44, .22)], [.030, .046, .050, .046, .020], .040, GOLD, rgb("#ffe9a0"), parent=joint("cj", h, HC), out=(9, 0, 0), mat="metal")
    ball("jem", (.055, .035, .062), rgb("#7fd0ff"), parent=h, loc=HC + Vector((0, -.485, .175)), mat="glow", seg=16, n=6)
    for x in (-1, 1):
        for i, (l, up) in enumerate(((.36, 66), (.32, 44), (.24, 20))):
            a = math.radians(up); p = HC + Vector((.455 * x, .02, .17 - i * .035)); d = Vector((math.cos(a) * x * .75, .42, math.sin(a)))
            lock("wf", [p, p + d * l * .5, p + d * l], [.045, .080, .006], .020, rgb("#d6e4ff"), rgb("#ffffff"), parent=h, out=HC + Vector((0, 0, -.3)), mat="leaf")
        ball("wb", (.050, .058, .058), GOLD, parent=h, loc=HC + Vector((.475 * x, 0, .15)), mat="metal", seg=14, n=5)


HOLY = dict(c=("#f4f1ea", "#9fb0d6", "#ffd566"), scarf=("#2f62b4", "#4f8fe0", "#9fd0ff"), back=("#4f8fe0", "#2b4fa0"))


def armor3(J):
    armor0(J, **HOLY)
    t, S = J["torso"], rgb("#eef3ff")
    ball("chest", (.150, .070, .125), S, parent=t, loc=(0, -.115, .235), mat="metal", seg=24, n=8)
    ball("cj", (.040, .022, .040), rgb("#ffe27a"), parent=t, loc=(0, -.186, .245), mat="glow", seg=14, n=5)
    for s, x in (("R", -1), ("L", 1)):
        for k, (r, z) in enumerate(((.108, .015), (.100, -.045))):
            ball("pl", (r, r * 1.02, r * .62), S if k == 0 else rgb("#c3d0ea"), parent=J["arm" + s], loc=(.022 * x, 0, z), mat="metal", seg=20, n=7)


def fists4(J):
    """두 손에 낀 커다란 무투 장갑"""
    CUR["layer"] = "w4"
    J = {**J, **{k: joint("big", J[k], (0, 0, 0)) for k in ("handR", "handL")}}
    for k in ("handR", "handL"): J[k].scale = (1.28,) * 3
    R1, R2, W = rgb("#ff6a4a"), rgb("#b8322e"), rgb("#fff3dc")
    for s in "RL":
        h, f = J["hand" + s], J["fore" + s]
        ball("fist", (.112, .122, .112), lambda v: mix(R2, R1, max(0, min(1, .5 + v.z * 5))), parent=h, loc=(0, -.012, -.050), seg=22, n=8)
        lock("thumb", [(0, -.05, .015), (0, -.130, -.030), (0, -.128, -.075)], [.044, .046, .036], .042, R1, parent=h, out=(.3, 0, 0))
        for q in (-1, 0, 1): ball("stud", .026, GOLD, parent=h, loc=(.052 * q, -.075, -.142), mat="metal", seg=10, n=5)
        rings("wrap", [(-.135, .064, .064), (-.110, .078, .078), (-.060, .086, .086), (-.030, .090, .090)], [W, rgb("#e6d2ae"), W], parent=f, seg=18, k=1)


def headband4(J):
    """붉은 머리띠: 머리카락 위에 두르고 끈이 뒤로 날린다"""
    CUR["layer"] = "h4"
    j = joint("hbj", J["head"], HC); j.rotation_euler = (math.radians(-5), 0, 0)
    A, B = rgb("#e8483c"), rgb("#ff8a5c")
    rings("hb", [(.110, .474, .474), (.122, .492, .492), (.195, .484, .486), (.207, .466, .468)], [B, A, B], parent=j, seg=44, k=1, top=False, bottom=False)
    plate("pl", [(-.085, -.045), (.085, -.045), (.100, 0), (.085, .045), (-.085, .045), (-.100, 0)], .022, GOLD, edge=rgb("#c98a2c"), parent=j, loc=(0, -.500, .158), mat="metal")
    ball("kn", (.062, .046, .054), A, parent=j, loc=(0, .505, .155), seg=14, n=5)
    for x, dz in ((-1, 0), (1, -.09)):
        lock("rib", [(.02 * x, .51, .15), (.10 * x, .62, .10 + dz), (.13 * x, .66, -.08 + dz), (.22 * x, .74, -.24 + dz)], [.030, .056, .056, .040], .014, A, B, parent=j, out=(0, 0, .1))


def gi4(J):
    """소매 없는 도복 + 검은 띠"""
    CUR["layer"] = "a4"
    t, O, O2, W, K = J["torso"], rgb("#ff9a3c"), rgb("#d8642a"), rgb("#fff3dc"), rgb("#3a3350")
    rings("tunic", [(0, .196, .160), (.10, .198, .162), (.22, .188, .152), (.33, .170, .140), (.41, .146, .124), (.45, .10, .10)], [O2, O, O, O, O], parent=t, seg=36)
    rings("skirt", [(-.165, .285, .250), (-.140, .280, .246), (-.06, .236, .202), (.05, .200, .165)], [W, O2, O], parent=J["hips"], top=False, bottom=False, seg=44, wob=lambda a, k: 1 + .05 * math.sin(a * 5) * (1 - k))
    for x in (-1, 1):
        lock("lap", [(.125 * x, -.06, .43), (.080 * x, -.150, .34), (-.020 * x, -.176, .20), (-.055 * x, -.182, .10)], [.030, .036, .036, .030], .016, W, parent=t, out=(0, .3, .2))
        rings("arm", [(-.030, .098, .100), (.010, .104, .106), (.055, .070, .072)], [W, O], parent=J["arm" + ("R" if x < 0 else "L")], seg=20)
        lock("bt", [(.015 * x, -.195, .055), (.055 * x, -.235, -.03), (.075 * x, -.262, -.13)], [.030, .034, .030], .014, K, rgb("#6a5f8c"), parent=t, out=(0, 2, 0))
    rings("belt", [(.015, .204, .168), (.030, .218, .182), (.090, .216, .180), (.105, .202, .166)], K, parent=t, seg=36, k=1)
    ball("knot", (.046, .032, .040), K, parent=t, loc=(0, -.198, .060), seg=12, n=5)


def add2(J):
    hammer3(J); wing_helm(J); fists4(J); headband4(J); gi4(J)
    as_layer("a3", armor3, J)
    as_layer("cloth3", plain, J, ("#f4f1ea", "#a9b8d6", "#ffd566"), HOLY["scarf"], -.15)
    as_layer("cloth4", plain, J, ("#ffb45c", "#d8702e", "#fff3dc"), ("#b8322e", "#e8483c", "#ff8a5c"))


JOB[3] = (["body", "cloth3", "hair", "w3"], ["body", "haircap", "w3", "h3", "a3", "g0", "b0"])
JOB[4] = (["body", "cloth4", "hair", "w4"], ["body", "hair", "w4", "h4", "a4", "g0", "b0"])
