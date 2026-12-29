"""하늘섬 · 수정왕국 · 별의 심연의 몬스터. 새 몸 12종 + 보스 3종 + 정예(e21~e32) · 희귀(r21~r32).
blender -P mobs5.py -- (look | bake) 이름 ..."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import mobs, mobs2, mobs3, mobs4
from mobs4 import *

W1 = (1, 1, 1)
def rgb(h): return mobs2.rgb(h)  # like() 가 물들이는 동안에는 물든 색을 쓴다


def drift(J, z0=.16, flap=16, amp=.045, lunge=.42, roll=62, step=0):
    """떠다니거나 종종걸음 치는 몸의 공통 동작. w-1 · w1 날개(팔), l-1 · l1 다리, t 꼬리, s 도는 것"""
    b = J["b"]; at0 = b.location.copy()
    def pose(a, t):
        s = S(t); y = 0; z = z0 + amp * s; p = 0; q = .02 * s; f = flap * s; r = 0; L = 0
        if a == "walk": p = 8; f = flap * 1.7 * s; L = 30 * s; z = z0 + amp * abs(s) * (2 if step else 1); r = 5 * s if step else 0
        elif a == "atk":
            u, w = min(1, t / .38), max(0, (t - .38) / .62)
            p = -20 * u * (1 - w) + 30 * sm(w); y = .10 * u * (1 - w) - lunge * sm(w); f = 38 * u - 60 * sm(w); q = .10 * u * (1 - w); z = z0 + .14 * u * (1 - w)
        elif a == "hit": p = -18 * (1 - t * .5); y = .12; q = -.08; f = 30
        elif a == "die": z = z0 * (1 - t); q = -.45 * t; r = roll * t; f = 44 * t; y = .06 * t
        J["root"].location = (0, y, z); b.location = at0; b.rotation_euler = (R(p), R(r), 0); b.scale = (1 - q * .5, 1 - q * .5, max(.2, 1 + q))
        for k in (-1, 1):
            if "w%d" % k in J: J["w%d" % k].rotation_euler = (0, R(-f * k), 0)
            if "l%d" % k in J: J["l%d" % k].rotation_euler = (R(L * k), 0, 0)
        if "t" in J: J["t"].rotation_euler = (R(6 * s), 0, R(14 * s))
        if "s" in J: J["s"].rotation_euler = (0, R(360 / J["n"] * (t if a in ("idle", "walk") else t * 2)), 0)
        flick(J, t)
    return pose


def start(z=0):
    J = {"root": joint("root", None, (0, 0, 0)), "n": 8}; J["base"] = joint("base", J["root"], (0, 0, 0)); J["b"] = joint("b", J["base"], (0, 0, z)); return J


def smile(p, y, z, col="#5a3a5a", w=.04): lock("smile", [(-w, y, z), (0, y - .008, z - w * .55), (w, y, z)], [.007, .012, .007], .008, rgb(col), parent=p, mat="glow", out=(0, 0, .2), line=0)
def blush(p, x, y, z, col="#ffb0c8"):
    for s in (-1, 1): ball("chk", (.042, .014, .024), rgb(col), parent=p, loc=(x * s, y, z), mat="glow", seg=10, n=4, line=0)
def shade(a, b, z0, z1): a, b = rgb(a), rgb(b); return lambda v: mix(a, b, max(0, min(1, (v.z - z0) / (z1 - z0))))


def feathers(p, s, k, a, b, n=5):
    """깃털 날개"""
    for i in range(n):
        t = R(38 - i * 24); L = k * (1 - .10 * i)
        lock("fe", [(.02 * s, .01 * i, 0), (math.cos(t) * L * .55 * s, .02 + .012 * i, math.sin(t) * L * .55 + .03), (math.cos(t) * L * s, .03 + .012 * i, math.sin(t) * L)], [.05 * k * 2, .075 * k * 2, .006], .022, rgb(a), rgb(b), parent=p, out=(0, 1, 0), seg=8)


# ───────── 하늘섬 군도 ─────────
def cloudling():
    J = start(.34); b = J["b"]; c = shade("#a9c6ee", "#ffffff", -.25, .15)
    for x, y, z, r in ((0, 0, 0, .27), (-.24, .03, -.06, .18), (.24, .03, -.06, .18), (-.13, .06, .16, .19), (.15, .05, .15, .17), (0, .16, -.02, .22), (0, .02, .25, .13)): ball("pf", (r, r * .92, r * .92), c, parent=b, loc=(x, y, z), seg=22, n=9)
    eyes(b, .092, .03, -.255, .055, "#3f4a7a"); smile(b, -.268, -.06); blush(b, .165, -.215, -.045)
    for s in (-1, 1): J["w%d" % s] = w = joint("w", b, (.36 * s, 0, -.02)); ball("hand", (.10, .09, .08), c, parent=w, loc=(.05 * s, -.03, 0), seg=16, n=6)
    plate("bolt", [(-.02, .15), (.07, .15), (.03, .04), (.08, .04), (-.04, -.13), (-.01, .0), (-.07, .0)], .028, rgb("#ffd84a"), bev=.2, parent=b, loc=(.13, -.10, .36), mat="glow", line=.010)
    return J, drift(J, .06)


def bird(big=False):
    J = start(.36); b = J["b"]
    ball("body", (.25, .24, .28), shade("#3f8fd0", "#8fdcff", -.25, .2), parent=b, seg=30, n=11); ball("belly", (.18, .10, .20), rgb("#fff6e0"), parent=b, loc=(0, -.165, -.05), seg=22, n=9, line=0)
    h = J["h"] = joint("h", b, (0, -.05, .26)); ball("head", (.20, .19, .18), shade("#4f9fdc", "#a8e6ff", -.1, .15), parent=h, loc=(0, 0, .06), seg=28, n=11)
    for s in (-1, 1): ball("mask", (.075, .04, .085), rgb("#ffffff"), parent=h, loc=(.085 * s, -.155, .075), seg=16, n=6, line=0)
    eyes(h, .088, .08, -.185, .046, "#2b2a4a"); horn(h, [(0, -.17, .035), (0, -.27, .02), (0, -.29, -.045)], .052, rgb("#ffc84a"), rgb("#e08a2a"))
    for i, x in enumerate((-.06, 0, .06)): lock("cr", [(x * .5, 0, .20), (x * 1.6, .05, .32), (x * 2.6, .13, .38 + .04 * (i == 1))], [.03, .045, .004], .02, rgb("#ffd86a"), rgb("#ff9a5a"), parent=h, out=(0, 0, .2))
    for s in (-1, 1):
        J["w%d" % s] = w = joint("w", b, (.21 * s, .03, .08)); feathers(w, s, .52 if big else .42, "#2f7ac0", "#e8faff", 6 if big else 5)
        J["l%d" % s] = l = joint("l", J["base"], (.10 * s, 0, .14)); lock("lg", [(0, 0, 0), (0, -.01, -.11)], [.022, .020], .02, rgb("#f0a040"), parent=l, out=(0, 1, 0), seg=8)
        for q in (-1, 0, 1): lock("toe", [(0, 0, -.11), (.05 * q, -.08, -.125)], [.022, .010], .018, rgb("#f0a040"), parent=l, out=(0, 0, 1), seg=6, line=.007)
    J["t"] = t = joint("t", b, (0, .20, -.08))
    for q in (-1, 0, 1): lock("tf", [(0, 0, 0), (.08 * q, .16, .04), (.14 * q, .32, .02)], [.04, .06, .005], .02, rgb("#2f7ac0"), rgb("#bff0ff"), parent=t, out=(0, 0, 1))
    return J, drift(J, .0, 20, .02, step=1)


def windy():
    """작은 회오리"""
    J = start(.06); b = J["b"]
    for i in range(6):
        r = .07 + i * .052; z = i * .115; o = .035 * math.sin(i * 1.7)
        rings("wd", [(z - .055, r * .86, r * .84), (z, r, r * .96), (z + .06, r * .94, r * .92)], shade("#58c8b8", "#eafff8", -.05, .6), parent=b, loc=(o, 0, 0), seg=30, k=1, mat="jelly", line=.011)
    for i in range(4):
        t = i * 1.6; z = .16 + i * .14; r = .20 + i * .05; lock("cu", [(math.cos(t) * r, math.sin(t) * r, z), (math.cos(t + .7) * (r + .10), math.sin(t + .7) * (r + .10), z + .03), (math.cos(t + 1.3) * (r + .10), math.sin(t + 1.3) * (r + .10), z + .10)], [.03, .026, .004], .02, rgb("#ffffff"), rgb("#a8fff0"), parent=b, out=(0, 0, 9), mat="glow", line=.007)
    eyes(b, .10, .50, -.285, .060, "#1f5a5a"); smile(b, -.30, .40); blush(b, .185, -.235, .425)
    lock("tip", [(0, 0, .66), (.06, .02, .80), (-.05, .02, .90)], [.12, .07, .005], .06, rgb("#c8fff0"), rgb("#ffffff"), parent=b, out=(0, 0, .2))
    for s in (-1, 1): J["w%d" % s] = w = joint("w", b, (.32 * s, 0, .40)); lock("arm", [(0, 0, 0), (.12 * s, -.05, .03), (.20 * s, -.06, .12)], [.05, .045, .005], .035, rgb("#8fe8d8"), rgb("#ffffff"), parent=w, out=(0, 1, 0))
    return J, drift(J, .02, 24, .03)


def skyray():
    """하늘을 헤엄치는 가오리"""
    J = start(.34); b = J["b"]
    ball("body", (.21, .30, .11), shade("#5a6ad8", "#a8b8ff", -.1, .1), parent=b, seg=28, n=10); ball("bl", (.15, .22, .05), rgb("#fff0f8"), parent=b, loc=(0, -.03, -.075), seg=20, n=7, line=0)
    for s in (-1, 1):
        J["w%d" % s] = w = joint("w", b, (.12 * s, .02, .0)); ball("wg", (.27, .19, .042), shade("#4f5cc8", "#b8c8ff", -.04, .04), parent=w, loc=(.22 * s, .02, 0), rot=(0, 0, -16 * s), seg=26, n=8)
        for q in range(3): ball("sp", (.030, .026, .012), rgb("#fff2a0"), parent=w, loc=((.14 + q * .11) * s, .02 - q * .015, .040), mat="glow", seg=10, n=4, line=0)
        lock("hn", [(.09 * s, -.25, .02), (.12 * s, -.35, .03), (.08 * s, -.42, .02)], [.035, .028, .005], .025, rgb("#8f9cf0"), parent=b, out=(0, 0, 1))
    eyes(b, .10, .055, -.255, .046, "#20204a"); smile(b, -.295, -.02)
    J["t"] = t = joint("t", b, (0, .27, .0)); lock("tl", [(0, 0, 0), (.03, .20, .05), (-.04, .42, .12)], [.045, .028, .010], .03, rgb("#5a6ad8"), parent=t, out=(0, 0, 1)); plate("ts", star(.085, .036, 4), .03, rgb("#fff2a0"), parent=t, loc=(-.04, .44, .14), mat="glow", line=.008)
    return J, drift(J, .14, 26, .06)


# ───────── 얼어붙은 수정왕국 ─────────
def yeti():
    J = start(.36); b = J["b"]; c = shade("#a8c4e4", "#ffffff", -.3, .2); q = random.Random(4)
    ball("body", (.31, .27, .33), c, parent=b, seg=30, n=12)
    for i in range(26):
        t, z = q.uniform(0, 6.28), q.uniform(-.24, .22); r = math.sqrt(max(.05, 1 - (z / .33) ** 2)); x, y = math.cos(t) * .30 * r, math.sin(t) * .26 * r
        if y < -.12 and z > -.12: continue
        lock("fu", [(x, y, z), (x * 1.22, y * 1.22, z - .05), (x * 1.26, y * 1.26, z - .13)], [.05, .045, .004], .025, rgb("#ffffff"), rgb("#c4dcf6"), parent=b, out=(0, 0, -.5), line=.007)
    ball("face", (.19, .07, .15), rgb("#7fb4e8"), parent=b, loc=(0, -.225, .09), seg=24, n=9); eyes(b, .078, .125, -.285, .046, "#22305a"); smile(b, -.302, .03, "#2f4a7a", .05)
    for s in (-1, 1):
        lock("fg", [(.035 * s, -.300, .025), (.035 * s, -.306, -.012)], [.014, .003], .010, W1, parent=b, line=0, seg=6); horn(b, [(.15 * s, -.02, .27), (.25 * s, -.03, .34), (.26 * s, -.06, .46)], .050, rgb("#d8f4ff"), rgb("#5fb0e8"))
        J["w%d" % s] = w = joint("w", b, (.27 * s, -.02, .08)); ball("up", (.11, .11, .14), c, parent=w, loc=(.05 * s, -.02, -.08), seg=18, n=7); ball("fi", (.11, .11, .10), rgb("#7fb4e8"), parent=w, loc=(.08 * s, -.07, -.23), seg=18, n=7)
        J["l%d" % s] = l = joint("l", J["base"], (.14 * s, 0, .12)); ball("ft", (.11, .15, .08), rgb("#7fb4e8"), parent=l, loc=(0, -.04, -.05), seg=18, n=7)
    return J, drift(J, .0, 14, .02, .40, step=1)


def icecrab():
    J = start(.20); b = J["b"]
    ball("body", (.28, .22, .15), shade("#3f7fc0", "#9fe0f8", -.12, .12), parent=b, seg=28, n=9)
    for x, y, rx, ry, h, r in ((0, .08, -8, 0, .46, .115), (-.14, .08, -6, -24, .34, .09), (.14, .08, -6, 24, .34, .09), (-.05, .20, -34, -8, .28, .08), (.09, .20, -34, 12, .26, .07)): crystal(b, (x, y, .08), (rx, ry, 0), h, r, rgb("#58b8f0"), rgb("#f0feff"))
    for s in (-1, 1):
        lock("st", [(.08 * s, -.16, .08), (.09 * s, -.20, .19)], [.022, .020], .02, rgb("#6fb8e0"), parent=b, out=(0, 1, 0), seg=8); ball("ey", .050, W1, parent=b, loc=(.09 * s, -.21, .22), seg=16, n=6); ball("pu", (.026, .014, .032), rgb("#1f2a4a"), parent=b, loc=(.088 * s, -.255, .222), mat="glow", seg=12, n=5, line=0)
        J["w%d" % s] = w = joint("w", b, (.24 * s, -.12, .02)); lock("ar", [(0, 0, 0), (.11 * s, -.08, .04)], [.045, .04], .04, rgb("#4f98d0"), parent=w, out=(0, 1, 0)); ball("cl", (.10, .11, .085), rgb("#7fccf0"), parent=w, loc=(.15 * s, -.15, .06), seg=18, n=7)
        for q in (-1, 1): lock("pn", [(.15 * s + .03 * q, -.22, .06), (.15 * s + .055 * q, -.31, .07), (.15 * s + .01 * q, -.35, .08)], [.035, .028, .004], .03, rgb("#d8f6ff"), parent=w, out=(0, 0, 1), line=.008)
        J["l%d" % s] = l = joint("l", J["base"], (.20 * s, .04, .14))
        for y in (-.02, .09, .18): lock("lg", [(0, y, 0), (.13 * s, y, .05), (.20 * s, y, -.13)], [.03, .028, .006], .025, rgb("#3f7fc0"), parent=l, out=(0, 1, 0), seg=8, line=.008)
    smile(b, -.225, .0, "#1f3a5a")
    return J, drift(J, .0, 12, .015, .38, 40, 1)


def snowflake():
    J = start(.40); b = J["b"]; J["n"] = 6; s_ = J["s"] = joint("s", b, (0, .06, 0))
    for i in range(6):
        a = joint("arm", s_, (0, 0, 0)); a.rotation_euler = (0, R(60 * i), 0); plate("ra", [(-.026, 0), (.026, 0), (.020, .36), (0, .42), (-.020, .36)], .030, rgb("#bfeaff"), bev=.3, edge=rgb("#ffffff"), parent=a, mat="metal", line=.009)
        for z, L in ((.20, .10), (.30, .07)):
            for q in (-1, 1): lock("br", [(0, 0, z), (L * q, 0, z + L * .8)], [.020, .008], .018, rgb("#e6f8ff"), parent=a, out=(0, 1, 0), seg=6, line=.007)
    ball("core", (.20, .17, .20), shade("#7fc4f4", "#ffffff", -.15, .12), parent=b, mat="jelly", seg=28, n=11); eyes(b, .078, .02, -.158, .050, "#2a4a8a"); smile(b, -.172, -.065); blush(b, .135, -.12, -.045)
    return J, drift(J, .06, 0, .06)


def penguin():
    J = start(.34); b = J["b"]
    ball("body", (.25, .22, .32), shade("#1f3a6a", "#4a78b8", -.3, .25), parent=b, seg=30, n=12); ball("bl", (.185, .10, .235), rgb("#f8fcff"), parent=b, loc=(0, -.150, -.05), seg=24, n=9, line=0)
    for s in (-1, 1): ball("ma", (.085, .05, .085), rgb("#ffffff"), parent=b, loc=(.075 * s, -.170, .155), seg=16, n=6, line=0)
    eyes(b, .080, .165, -.215, .042, "#1a2038"); horn(b, [(0, -.20, .105), (0, -.285, .09), (0, -.30, .06)], .045, rgb("#ffb84a"), rgb("#e88a2a")); blush(b, .145, -.185, .10)
    rings("helm", [(.20, .245, .22), (.25, .255, .23), (.27, .225, .20), (.36, .13, .12), (.40, .02, .02)], [rgb("#8fb8d8"), rgb("#e0f4ff")], parent=b, seg=28, mat="metal"); crystal(b, (0, .0, .37), (0, 0, 0), .20, .055, rgb("#4fb0f0"), rgb("#f0feff"))
    for s in (-1, 1):
        J["w%d" % s] = w = joint("w", b, (.23 * s, 0, .08)); ball("fl", (.050, .09, .17), rgb("#2a4a80"), parent=w, loc=(.05 * s, 0, -.13), rot=(0, -14 * s, 0), seg=18, n=8)
        J["l%d" % s] = l = joint("l", J["base"], (.10 * s, 0, .08)); ball("ft", (.085, .13, .035), rgb("#ffa83a"), parent=l, loc=(0, -.06, -.05), seg=16, n=5)
    w = J["w1"]; lock("spear", [(.10, -.10, -.42), (.10, -.10, .30)], [.018, .018], .018, rgb("#8a6a4a"), parent=w, out=(0, 1, 0), seg=8); crystal(w, (.10, -.10, .28), (0, 0, 0), .26, .06, rgb("#58b8f0"), rgb("#ffffff"))
    return J, drift(J, .0, 16, .015, .42, step=1)


# ───────── 별의 심연 ─────────
def starjelly():
    J = start(.46); b = J["b"]
    rings("dome", [(-.06, .27, .27), (-.03, .30, .30), (.08, .29, .29), (.20, .21, .21), (.28, .09, .09), (.30, .01, .01)], shade("#6a3fd0", "#f0b0ff", -.08, .28), parent=b, seg=36, mat="jelly", wob=lambda t, k: 1 + .03 * math.sin(t * 8))
    for i in range(7):
        t = i * .9 + .3; x, y = math.cos(t) * .19, math.sin(t) * .19; j = J["~t%d" % i] = joint("tn", b, (x, y, -.05)); lock("te", [(0, 0, 0), (.04 * math.sin(i), 0, -.13), (-.03 * math.sin(i * 2), 0, -.27)], [.034, .028, .006], .024, rgb("#d890ff"), rgb("#80e0ff"), parent=j, out=(0, 1, 0), seg=8, mat="glow", line=.008)
    eyes(b, .105, .04, -.275, .056, "#2a1450"); smile(b, -.298, -.02, "#4a2070"); blush(b, .19, -.225, -.01, "#ff9ae0")
    plate("st", star(.085, .038), .03, rgb("#fff2a0"), parent=b, loc=(0, -.215, .185), mat="glow", line=.008)
    for t, z in ((.6, .16), (2.4, .12), (4.0, .16), (5.3, .10)): ball("dt", .020, W1, parent=b, loc=(math.cos(t) * .25, math.sin(t) * .25, z), mat="glow", seg=8, n=4, line=0)
    return J, drift(J, .06, 0, .07)


def clockwork():
    J = start(.38); b = J["b"]; J["n"] = 10; s_ = J["s"] = joint("s", b, (0, .05, 0)); BR, BR2 = rgb("#e8b04a"), rgb("#8a5a2a")
    pts = [((.33 if (i // 2) % 2 else .27) * math.sin(math.pi * 2 * i / 40), (.33 if (i // 2) % 2 else .27) * math.cos(math.pi * 2 * i / 40)) for i in range(40)]; plate("gear", pts, .075, BR, bev=.10, edge=BR2, parent=s_, mat="metal")
    rings("case", [(-.10, .23, .23), (-.06, .25, .25), (.03, .25, .25), (.07, .22, .22)], [BR2, BR], parent=b, rot=(90, 0, 0), seg=36, mat="metal"); rings("dial", [(.072, .205, .205), (.085, .19, .19)], rgb("#fff8e0"), parent=b, rot=(90, 0, 0), seg=32, k=1, line=0)
    for i in range(12): a = math.pi * i / 6; ball("tk", (.012, .008, .012) if i % 3 else (.020, .010, .020), rgb("#6a4aa8"), parent=b, loc=(math.sin(a) * .165, -.092, math.cos(a) * .165), mat="glow", seg=8, n=4, line=0)
    eyes(b, .075, .03, -.105, .042, "#3a2060"); smile(b, -.110, -.06, "#3a2060")
    for a, L in ((-50, .09), (62, .12)): h = joint("hd", b, (0, -.108, -.005)); h.rotation_euler = (0, R(a), 0); lock("ha", [(0, 0, 0), (0, 0, L)], [.012, .005], .008, rgb("#d84a7a"), parent=h, out=(0, 1, 0), seg=6, line=0, mat="glow")
    ball("bell", (.075, .075, .06), BR, parent=b, loc=(0, 0, .33), mat="metal", seg=18, n=7); ball("bb", .024, rgb("#fff2a0"), parent=b, loc=(0, 0, .405), mat="glow", seg=10, n=4)
    for s in (-1, 1):
        J["w%d" % s] = w = joint("w", b, (.27 * s, -.02, -.02)); lock("ar", [(0, 0, 0), (.10 * s, -.05, -.06)], [.030, .030], .03, BR2, parent=w, out=(0, 1, 0), mat="metal", seg=8); ball("fi", .070, BR, parent=w, loc=(.13 * s, -.07, -.09), mat="metal", seg=16, n=6)
        J["l%d" % s] = l = joint("l", J["base"], (.11 * s, 0, .13)); lock("lg", [(0, 0, 0), (0, 0, -.08)], [.03, .03], .03, BR2, parent=l, out=(0, 1, 0), mat="metal", seg=8); ball("ft", (.075, .105, .045), BR, parent=l, loc=(0, -.03, -.09), mat="metal", seg=16, n=5)
    return J, drift(J, .0, 16, .015, .40, step=1)


def voideye():
    J = start(.42); b = J["b"]; q = random.Random(2)
    ball("orb", .25, shade("#1c1440", "#6a4ac0", -.25, .2), parent=b, seg=36, n=14, mat="metal"); ball("wh", (.165, .07, .165), rgb("#fff8ff"), parent=b, loc=(0, -.195, .02), seg=30, n=11, line=.008); ball("ir", (.105, .04, .105), rgb("#ff7ad0"), parent=b, loc=(0, -.248, .02), mat="glow", seg=26, n=9, line=.006); ball("pu", (.052, .03, .070), rgb("#1a0c30"), parent=b, loc=(0, -.276, .02), mat="glow", seg=18, n=7, line=0); ball("hl", (.026, .012, .026), W1, parent=b, loc=(-.042, -.302, .062), mat="glow", seg=10, n=4, line=0)
    rg = joint("rg", b, (0, 0, 0)); rg.rotation_euler = (R(-14), R(18), 0); rings("rin", [(-.012, .345, .345), (0, .43, .43), (.012, .345, .345)], [rgb("#ffd06a"), rgb("#fff4c0")], parent=rg, seg=44, k=1, top=False, bottom=False, mat="glow", line=.008)
    for i in range(9): t, p = q.uniform(0, 6.28), q.uniform(.2, 1.2); ball("sr", q.uniform(.010, .020), rgb("#fff8c0"), parent=b, loc=(math.cos(t) * math.cos(p) * .25, abs(math.sin(t)) * math.cos(p) * .25, math.sin(p) * .25), mat="glow", seg=8, n=4, line=0)
    for s in (-1, 1): J["w%d" % s] = w = joint("w", b, (.18 * s, .04, .18)); wing(w, s, .34, rgb("#8a6ae0"), rgb("#2a1c60"), rgb("#ffd06a"), 2)
    return J, drift(J, .06, 20, .06)


def comet():
    """다섯 모서리 별 아이와 혜성 꼬리"""
    J = start(.36); b = J["b"]
    plate("star", star(.36, .20), .13, shade("#ffb83a", "#fff6b0", -.3, .3), bev=.30, parent=b, line=.014); eyes(b, .080, .045, -.150, .052, "#5a3a20"); smile(b, -.158, -.045, "#8a4a2a"); blush(b, .145, -.140, -.03)
    f = flame(b, (0, .10, .02), .60, .15, "tail", J, 7, ("#5a6aff", "#9ad8ff", "#ffffff"), 3); f.rotation_euler = (R(-62), 0, 0)
    for x, z, k in ((-.30, .30, .05), (.33, .22, .036), (.26, -.30, .042)): plate("ts", star(k, k * .42, 4), .018, rgb("#ffffff"), parent=b, loc=(x, .02, z), mat="glow", line=.005)
    return J, drift(J, .04, 0, .06, .5)


# ───────── 보스 ─────────
def stormking():
    """폭풍의 왕 그리폰: 큰 날개와 갈기, 번개 왕관"""
    J, _ = bird(True); b, h = J["b"], J["h"]; J["base"].scale = (1.72,) * 3; crown(h, (0, .01, .21), .13, rgb("#5fe0ff"), 7, .13)
    for i in range(13):
        t = math.pi * 2 * i / 13; lock("mn", [(math.cos(t) * .13, math.sin(t) * .12, .24), (math.cos(t) * .27, math.sin(t) * .25, .19), (math.cos(t) * .31, math.sin(t) * .29, .06)], [.05, .065, .005], .03, rgb("#fff4d0"), rgb("#ffc860"), parent=b, out=(0, 0, .6))
    for s in (-1, 1):
        w = J["w%d" % s]; feathers(joint("w2", w, (.02 * s, .05, .05)), s, .66, "#ffc860", "#fffbe8", 5)
        plate("bolt", [(-.02, .15), (.07, .15), (.03, .04), (.08, .04), (-.04, -.13), (-.01, .0), (-.07, .0)], .024, rgb("#fff07a"), bev=.2, parent=b, loc=(.36 * s, .10, .40), mat="glow", line=.008)
    ball("gem", (.05, .03, .06), rgb("#5fe0ff"), parent=b, loc=(0, -.262, .10), mat="metal", seg=16, n=6); return J, drift(J, .0, 22, .03, .55, 50, 1)


def frostking():
    """수정왕 글라시오: 얼음 망토를 두르고 떠 있는 거인"""
    J = start(.34); b = J["b"]; J["base"].scale = (1.62,) * 3; J["n"] = 6
    rings("robe", [(-.24, .36, .32), (-.18, .35, .31), (.02, .25, .22), (.22, .22, .18), (.30, .13, .11)], shade("#2a4f9a", "#a8e4ff", -.24, .3), parent=b, seg=40, wob=lambda t, k: 1 + .05 * math.sin(t * 9))
    for i in range(11): t = math.pi * 2 * i / 11; crystal(b, (math.cos(t) * .33, math.sin(t) * .29, -.16), (math.degrees(-math.sin(t)) * .5 + 180, math.degrees(math.cos(t)) * -.2, 0), .17, .05, rgb("#5fbcf0"), rgb("#f4ffff"))
    h = J["h"] = joint("h", b, (0, -.03, .40)); ball("hd", (.17, .16, .165), shade("#7fbce8", "#e0f6ff", -.1, .12), parent=h, loc=(0, 0, .04), seg=28, n=11); eyes(h, .068, .055, -.150, .036, "#173a7a")
    for i in range(7): x = (i - 3) * .045; crystal(h, (x, -.120 + abs(x) * .4, -.055), (180 - 12, x * 160, 0), .20 - abs(x) * .7, .030, rgb("#b8ecff"), rgb("#ffffff"))
    for i in range(9): t = math.pi * 2 * i / 9; crystal(h, (math.cos(t) * .13, math.sin(t) * .12, .15), (-math.sin(t) * 16, math.cos(t) * 16, 0), .30 if i % 2 == 0 else .20, .042, rgb("#4f9ff0"), rgb("#ffffff"))
    s_ = J["s"] = joint("s", b, (0, .16, .16))
    for i in range(6): t = math.pi / 3 * i; crystal(s_, (math.sin(t) * .52, 0, math.cos(t) * .52), (0, math.degrees(t), 0), .18, .055, rgb("#6fd0ff"), rgb("#ffffff"))
    for s in (-1, 1):
        for q in range(3): crystal(b, (.20 * s, .02, .22), (0, (30 + q * 22) * s, 0), .30 - q * .05, .065, rgb("#58b0ee"), rgb("#f0feff"))
        J["w%d" % s] = w = joint("w", b, (.26 * s, -.04, .18)); lock("sl", [(0, 0, 0), (.10 * s, -.06, -.10), (.14 * s, -.10, -.20)], [.07, .08, .09], .07, rgb("#4f86cc"), rgb("#c8f0ff"), parent=w, out=(0, 1, 0)); ball("fi", .070, rgb("#a8dcf8"), parent=w, loc=(.15 * s, -.12, -.23), seg=16, n=6)
    w = J["w1"]; lock("st", [(.17, -.17, -.44), (.17, -.17, .36)], [.020, .022], .02, rgb("#dcecff"), parent=w, out=(0, 1, 0), mat="metal", seg=8)
    for a in (-34, 0, 34): crystal(w, (.17, -.17, .34), (0, a, 0), .26 if a == 0 else .17, .055, rgb("#58c0ff"), rgb("#ffffff"))
    ball("ht", (.05, .03, .06), rgb("#7ff0ff"), parent=b, loc=(0, -.215, .16), mat="glow", seg=16, n=6); return J, drift(J, .08, 14, .05, .45, 40)


def starwhale():
    """별을 삼킨 고래 노크티스: 밤하늘 무늬 몸"""
    J = start(.44); b = J["b"]; J["base"].scale = (1.75,) * 3; q = random.Random(8)
    ball("body", (.33, .46, .29), shade("#17103c", "#6a50d0", -.25, .3), parent=b, loc=(0, .06, 0), seg=40, n=16); ball("bl", (.255, .38, .15), rgb("#e8d8ff"), parent=b, loc=(0, .0, -.155), seg=30, n=10, line=.008)
    for i in range(5): x = (i - 2) * .085; lock("gr", [(x, -.335 + abs(x) * .5, -.14), (x * 1.1, -.18, -.285), (x, .08, -.30)], [.006, .010, .004], .006, rgb("#9a7ad8"), parent=b, out=(0, 0, 0), line=0, seg=6)
    eyes(b, .205, .01, -.295, .050, "#fff2a0"); smile(b, -.402, -.055, "#fff0ff", .09)
    for i in range(34):
        t, p = q.uniform(0, 6.28), q.uniform(.15, 1.4); x, y, z = math.cos(t) * math.cos(p) * .335, math.sin(t) * math.cos(p) * .465 + .06, math.sin(p) * .295; ball("sr", q.choice((.008, .012, .020)), rgb(q.choice(("#fff8c0", "#a8e8ff", "#ffc0f0"))), parent=b, loc=(x, y, z), mat="glow", seg=8, n=4, line=0)
    crown(b, (0, -.10, .27), .15, rgb("#ff7ad0"), 7, .16)
    for s in (-1, 1): J["w%d" % s] = w = joint("w", b, (.27 * s, -.02, -.08)); lock("fn", [(0, 0, 0), (.22 * s, .05, -.05), (.40 * s, .16, -.02)], [.09, .12, .008], .035, rgb("#4a34a8"), rgb("#c8b0ff"), parent=w, out=(0, 0, 1))
    J["t"] = t = joint("t", b, (0, .46, .02)); lock("tl", [(0, 0, 0), (0, .20, .08), (0, .34, .20)], [.15, .09, .05], .08, rgb("#3a2890"), parent=t, out=(0, 0, 1))
    for s in (-1, 1): lock("fk", [(0, .32, .19), (.14 * s, .38, .28), (.28 * s, .36, .42)], [.06, .09, .006], .035, rgb("#4a34a8"), rgb("#d8c0ff"), parent=t, out=(0, 1, 0))
    for i in range(3): plate("sp", star(.070, .030), .022, rgb("#fff2a0"), parent=b, loc=((i - 1) * .13, .10, .62 - abs(i - 1) * .10), mat="glow", line=.006)
    return J, drift(J, .10, 20, .07, .5, 34)


TOP.update(cloud=("b", .03, .36, .16), brd=("h", 0, .22, .12), wind=("b", 0, .66, .16), ray=("b", .02, .10, .13), yeti=("b", 0, .32, .17), crab=("b", 0, .52, .11), flake=("b", 0, .42, .13), peng=("b", 0, .36, .12), jelly=("b", 0, .29, .13), clock=("b", 0, .40, .12), eye=("b", 0, .25, .14), star=("b", 0, .34, .11))
ICEFIRE, STARFIRE = ("#3f8fe0", "#a0e8ff", "#ffffff"), ("#7a3ae0", "#ff8ae0", "#fff0ff")
NEW = {"cloudling": cloudling, "skybird": bird, "windy": windy, "skyray": skyray, "yeti": yeti, "icecrab": icecrab, "snowflake": snowflake, "penguin": penguin, "starjelly": starjelly, "clockwork": clockwork, "voideye": voideye, "comet": comet}
mobs.MOBS.update({k: (f, 1.0) for k, f in NEW.items()})
mobs.MOBS.update({"stormking": (stormking, 2.6), "frostking": (frostking, 2.6), "starwhale": (starwhale, 2.6)})
same = lambda a, l, b: (a, l, b)
mobs.MOBS.update({k: (f, 1.0) for k, f in {
    # 하늘섬
    "e21": like(bird, to(130, 205, 60, .8, .95), on(garland("brd", ("#ff8fb0", "#ffffff", "#ffd95e"), 9), collar("b", .17, .20, "#ffcf52", "#7fffd0")), 1.34),
    "r21": like(cloudling, wash(330, .22, 1.12), on(halo("cloud", "#fff0a0", .12), garland("cloud", ("#ffd95e", "#8fe8a0", "#8fd0ff", "#ff9ab8"), 9)), 1.12),
    "e22": like(cloudling, wash(225, .55, .62), on(kingly("cloud", "#ffe27a", 6), fly(.55, "#8fa0e0", "#4a5aa8", "#ffe27a", .10, .16, .24)), 1.36),
    "r22": like(skyray, to(45, 235, 60, 1.2, 1.15), on(halo("ray", "#ffffff", .16), stars("ray", "#ffffff", 1)), 1.12),
    "e23": like(golem, both(to(170, 95, 60, .9, 1.0), to(205, 34, 40, .35, 1.25)), on(fly(.80, "#ffffff", "#b8e0ff", "#f0bd58", .36, .22, .30), garland("golem", ("#8fd86a", "#ffffff"), 10), collar("b", .36, .31, "#f0bd58", "#7fffe0")), 1.10),
    "r23": like(windy, to(285, 165, 70, .7, 1.1), on(stars("wind", "#fff6b0"), garland("wind", ("#ffd0f0", "#c8a0ff"), 8, .7)), 1.08),
    "e24": like(windy, wash(230, .60, .62), on(antlers("wind", "#ffe27a", "#ffffff", 1.1), collar("b", .30, .27, "#ffcf52", "#ffe27a"), gemback("#ffd84a", "#fffbe0", .42, .24, .8)), 1.32),
    "r24": like(bird, wash(48, .45, 1.45), on(halo("brd", "#fff0a0", .22), fire("t", (0, .20, .0), .34, .09, WHITEFIRE)), 1.12),
    # 수정왕국
    "e25": like(penguin, to(330, 215, 60, .9, .9), on(antlers("peng", "#e8f4ff", "#ffd0e0", .9), collar("b", .02, .25, "#ffcf52", "#ff7a9a")), 1.40),
    "r25": like(yeti, wash(335, .24, 1.06), on(garland("yeti", ("#ffffff", "#ffd0e0", "#ffe88a"), 10), halo("yeti", "#ffe0f0", .22)), 1.02),
    "e26": like(icecrab, to(285, 200, 70, .95, .9), on(gemback("#a05ae8", "#fbe8ff", .14, .12, 1.15), kingly("crab", "#ff7ad0", 5)), 1.42),
    "r26": like(snowflake, to(45, 205, 70, .9, 1.1), on(halo("flake", "#ffffff", .14)), 1.15),
    "e27": like(yeti, wash(215, .50, .62), on(antlers("yeti", "#9fe0ff", "#ffffff", 1.5), collar("b", -.10, .32, "#5f7aa8", "#7ff0ff"), fire("b", (0, .22, .20), .50, .13, ICEFIRE)), 1.20),
    "r27": like(lambda: bat(False), wash(190, .30, 1.45), on(gemback("#7fe0ff", "#ffffff", .10, .16, .75), stars("bat", "#ffffff", 1)), 1.14),
    "e28": like(M("ironguard"), wash(205, .35, 1.12), on(kingly("helm", "#5fc8ff", 8), gemback("#58b8f0", "#ffffff", .42, .22, 1.0), collar("b", .44, .26, "#dff4ff", "#5fe0ff")), 1.24),
    "r28": like(penguin, to(48, 215, 60, 1.1, 1.35), on(fly(.55, "#ffffff", "#fff0c0", "#f0bd58", .10, .16, .16), halo("peng", "#fff0a0", .32)), 1.14),
    # 별의 심연
    "e29": like(comet, wash(12, .62, .95), on(kingly("star", "#7fe0ff", 5), fire("b", (0, .12, .06), .60, .17, ("#c4201a", "#ff6a2a", "#ffd06a"))), 1.42),
    "r29": like(starjelly, to(170, 280, 70, .8, 1.15), on(halo("jelly", "#ffffff", .16), garland("jelly", ("#ffffff", "#fff2a0"), 8, .7)), 1.14),
    "e30": like(clockwork, to(215, 40, 40, .7, .9), on(kingly("clock", "#ff7ad0", 6), collar("b", -.02, .30, "#b0c8ff", "#ff7ad0"), gemback("#7a8af0", "#ffffff", .10, .20, 1.0)), 1.36),
    "r30": like(clockwork, wash(45, .16, 1.4), on(fly(.60, "#ffffff", "#ffe8b0", "#f0bd58", .10, .16, .20), stars("clock", "#fff2a0")), 1.10),
    "e31": like(voideye, to(350, 255, 70, 1.05, .9), on(antlers("eye", "#2a1030", "#ff8ac0", 1.4), fire("b", (0, .20, .10), .50, .14, STARFIRE)), 1.34),
    "r31": like(voideye, to(165, 255, 70, .8, 1.35), on(kingly("eye", "#ffffff", 5)), 1.12),
    "e32": like(M("darkknight"), spin(20, .9, .85), on(kingly("helm", "#ff8ae0", 8), fly(1.0, "#8a5ae0", "#1c1048", "#ffd06a", .34, .20), fire("b", (0, .24, .40), .56, .14, STARFIRE), stars("helm", "#fff2a0")), 1.24),
    "r32": like(comet, wash(210, .16, 1.25), on(halo("star", "#fff2a0", .14), fly(.62, "#ffffff", "#d8e8ff", "#b0c8ff", .06, .16, .18), garland("star", ("#ffb0e0", "#a0e0ff", "#fff2a0"), 8, .7)), 1.18),
}.items()})
ALL = [*NEW, *(f"{a}{i}" for a in "er" for i in range(21, 33)), "stormking", "frostking", "starwhale"]
if __name__ == "__main__":
    A = sys.argv[sys.argv.index("--") + 1:]
    mobs.main([A[0], *(A[1:] or ALL)])
