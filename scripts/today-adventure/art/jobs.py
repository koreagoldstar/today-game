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
