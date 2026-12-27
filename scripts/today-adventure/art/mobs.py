"""초보자의 숲 몬스터 4종 + 보스. 모두 같은 도구로 만들고 대기 · 이동 · 공격 · 피격 · 사망을 프레임으로 굽는다.
blender -P mobs.py -- (look | bake) 이름 ..."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from kit import *

S = lambda t: math.sin(2 * math.pi * t)
R = math.radians


def eyes(p, x, z, y, r, col="#2b1a30", shine=True, rx=1.0, depth=0.5):
    for s in (-1, 1):
        ball("eye", (r * 0.8 * rx, r * depth, r), rgb(col), parent=p, loc=(x * s, y, z), mat="glow", seg=16, n=6, line=0)
        if shine:
            ball("shine", (r * 0.28, r * 0.2, r * 0.34), (1, 1, 1), parent=p, loc=(x * s - r * 0.22, y - r * depth * 0.95, z + r * 0.36), mat="glow", seg=10, n=4, line=0)
            ball("shine2", (r * 0.13, r * 0.1, r * 0.15), (1, 1, 1), parent=p, loc=(x * s + r * 0.26, y - r * depth * 0.9, z - r * 0.38), mat="glow", seg=8, n=3, line=0)


def slime(king=False):
    """새싹 슬라임: 물방울 몸, 속에 비치는 씨앗, 머리의 떡잎"""
    k = 1
    J = {"root": joint("root", None, (0, 0, 0))}
    J["b"] = joint("b", J["root"], (0, 0, 0))
    c0, c1, c2 = (rgb("#2f9d72"), rgb("#6fd87e"), rgb("#d6f7a0")) if not king else (rgb("#1f7f86"), rgb("#4cc9a0"), rgb("#c9f7b8"))
    def body(v):
        z = v.z / 0.42
        if z > 0.2:
            t = (z - 0.2) / 0.8
            v.x *= 1 - 0.34 * t ** 1.5; v.y *= 1 - 0.34 * t ** 1.5
            v.z += 0.13 * t ** 2
        if v.z < -0.30:
            v.z = -0.30 - (abs(v.z) - 0.30) * 0.25
            v.x *= 1.05; v.y *= 1.05
        return v
    ball("jelly", (0.50, 0.47, 0.42), lambda v: mix(c0, mix(c1, c2, max(0, v.z / 0.5)), max(0, min(1, (v.z + 0.36) / 0.42))), squash=body, parent=J["b"], loc=(0, 0, 0.33), mat="jelly", seg=44, n=16, line=0.017)
    eyes(J["b"], 0.165, 0.36, -0.435, 0.095, "#1d3d44")
    for s in (-1, 1):
        ball("cheek", (0.05, 0.02, 0.028), rgb("#ff9f9a"), parent=J["b"], loc=(0.285 * s, -0.385, 0.27), mat="glow", seg=12, n=4, line=0)
    lock("mouth", [(-0.045, -0.470, 0.285), (0, -0.476, 0.262), (0.045, -0.470, 0.285)], [0.010, 0.014, 0.010], 0.010, rgb("#1d4d4c"), parent=J["b"], mat="glow", out=(0, 0, 0.3), line=0)
    for x, y, z, r in ((0.32, -0.23, 0.50, 0.04), (0.37, -0.20, 0.42, 0.024), (-0.31, -0.10, 0.60, 0.028)):
        ball("bub", r, mix(c2, (1, 1, 1), 0.6), parent=J["b"], loc=(x, y, z), mat="glow", seg=12, n=5, line=0)
    J["leaf"] = joint("leaf", J["b"], (0, 0, 0.84))
    if not king:
        lock("stem", [(0, 0, -0.04), (0.01, 0, 0.07), (0, 0, 0.15)], [0.03, 0.022, 0.02], 0.022, rgb("#4f9a45"), parent=J["leaf"], out=(0, 1, 0))
        for s in (-1, 1):
            lock("sprout", [(0, 0, 0.13), (0.11 * s, -0.02, 0.24), (0.25 * s, -0.04, 0.24), (0.34 * s, -0.05, 0.15)], [0.02, 0.10, 0.09, 0.006], 0.02, rgb("#5cb04a"), rgb("#b9e874"), parent=J["leaf"], out=(0, 0, -1.2), seg=12)
    else:
        G, D = rgb("#ffcf52"), rgb("#c98420")
        rings("crown", [(-0.04, 0.235, 0.225), (0.0, 0.255, 0.245), (0.05, 0.25, 0.24), (0.07, 0.235, 0.225)], [D, G, G], parent=J["leaf"], mat="metal", seg=36)
        for i in range(7):
            a = 2 * math.pi * i / 7 - math.pi / 2
            p = Vector((math.cos(a), math.sin(a), 0))
            lock("spike", [p * 0.235 + Vector((0, 0, 0.04)), p * 0.26 + Vector((0, 0, 0.15)), p * 0.30 + Vector((0, 0, 0.27))], [0.075, 0.055, 0.008], 0.022, G, parent=J["leaf"], mat="metal")
            ball("gem", 0.034 if i % 2 else 0.045, rgb("#ff6a5e") if i % 2 == 0 else rgb("#8feaff"), parent=J["leaf"], loc=p * 0.262 + Vector((0, 0, 0.03)), mat="metal", seg=12, n=5)
            ball("tip", 0.030, rgb("#fff0b0"), parent=J["leaf"], loc=p * 0.30 + Vector((0, 0, 0.28)), mat="metal", seg=10, n=4)
        for i in range(9):  # 몸에 감긴 덩굴과 꽃
            a = 2 * math.pi * i / 9
            p = Vector((math.cos(a) * 0.515, math.sin(a) * 0.485, 0.10 + 0.035 * math.sin(a * 3)))
            lock("vine", [p, p * 1.03 + Vector((math.cos(a + 0.35) * 0.03, math.sin(a + 0.35) * 0.03, 0.10)), Vector((math.cos(a + 0.6) * 0.53, math.sin(a + 0.6) * 0.50, 0.14))], [0.03, 0.055, 0.006], 0.016, rgb("#3f8a45"), rgb("#8fd060"), parent=J["b"], out=(0, 0, 0.1))
            if i % 3 == 0:
                flower(J["b"], p * 1.06 + Vector((0, 0, 0.07)), rgb("#ffb3cf"), 0.05)

    def pose(a, t):
        b, l, r = J["b"], J["leaf"], J["root"]
        q, z, y, lean, lf = 0, 0, 0, 0, 0
        if a == "idle": q = 0.05 * S(t); lf = 6 * S(t - 0.2)
        elif a == "walk":
            z = max(0, S(t)) * 0.24; q = 0.15 * S(t) if S(t) > 0 else 0.22 * S(t); lean = -8 * S(t + 0.25); lf = -16 * S(t - 0.1)
        elif a == "atk":
            q = -0.26 * math.sin(math.pi * min(1, t / 0.35)) if t < 0.35 else 0.30 * math.sin(math.pi * (t - 0.35) / 0.65)
            z = 0 if t < 0.35 else 0.34 * math.sin(math.pi * (t - 0.35) / 0.65)
            y = 0.06 if t < 0.35 else -0.38 * math.sin(math.pi * (t - 0.35) / 0.65); lean = 0 if t < 0.35 else 22 * math.sin(math.pi * (t - 0.35) / 0.65); lf = -lean
        elif a == "hit": q = -0.24 * (1 - t); y = 0.12; lean = -16 * (1 - t * 0.5); lf = 24 * (1 - t)
        elif a == "die": q = -0.74 * t ** 0.7; lf = 60 * t
        b.scale = (1 - q * 0.6, 1 - q * 0.6, max(0.1, 1 + q))
        r.location = (0, y, z); b.rotation_euler = (R(lean), 0, 0); l.rotation_euler = (R(lf), R(lf * 0.4), 0)
    return J, pose


def flower(p, loc, col, r):
    for i in range(5):
        a = 2 * math.pi * i / 5
        ball("petal", (r * 0.62, r * 0.3, r * 0.62), col, parent=p, loc=Vector(loc) + Vector((math.cos(a) * r * 0.75, -0.02, math.sin(a) * r * 0.75)), seg=10, n=4, line=0.008)
    ball("core", r * 0.42, rgb("#ffe27a"), parent=p, loc=Vector(loc) + Vector((0, -0.045, 0)), seg=10, n=4, line=0.006)


def mushroom():
    """버섯 요정: 커다란 갓 아래 졸린 얼굴, 잎사귀 케이프와 도토리 지팡이"""
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0, 0.10))
    C, C2 = rgb("#fff0dc"), rgb("#e6c3a4")
    rings("stem", [(-0.02, 0.15, 0.14), (0.03, 0.235, 0.215), (0.16, 0.245, 0.225), (0.34, 0.20, 0.185), (0.50, 0.17, 0.16)], [C2, C, C, C], parent=b, seg=32, mat="skin")
    cap = J["cap"] = joint("cap", b, (0, 0.01, 0.44))
    A, B = rgb("#c23a45"), rgb("#ff7a62")
    rings("cap", [(0.04, 0.20, 0.19), (-0.045, 0.43, 0.41), (-0.02, 0.50, 0.475), (0.06, 0.495, 0.47), (0.20, 0.42, 0.40), (0.34, 0.26, 0.25), (0.41, 0.09, 0.09)], [rgb("#f3d9bd"), rgb("#e9b79a"), A, mix(A, B, .4), mix(A, B, .8), B], parent=cap, seg=44, wob=lambda a, k: 1 + 0.02 * math.sin(a * 5))
    for az, el, r in ((-20, 38, 0.085), (30, 58, 0.065), (62, 26, 0.07), (-70, 34, 0.075), (110, 40, 0.085), (165, 30, 0.08), (-125, 46, 0.07), (5, 16, 0.045), (205, 55, 0.06), (-45, 66, 0.045)):
        a, e = R(az), R(el)
        ball("dot", (r, r, r * 0.75), rgb("#fff6e2"), parent=cap, loc=(math.sin(a) * math.cos(e) * 0.475, -math.cos(a) * math.cos(e) * 0.45, 0.02 + math.sin(e) * 0.375), seg=14, n=5, line=0.009)
    eyes(b, 0.095, 0.235, -0.205, 0.056, "#4a2338")
    for s in (-1, 1):
        ball("cheek", (0.042, 0.016, 0.024), rgb("#ff9f8f"), parent=b, loc=(0.165 * s, -0.165, 0.165), mat="glow", seg=10, n=4, line=0)
        J["f%d" % s] = f = joint("f%d" % s, J["root"], (0.11 * s, -0.01, 0.07))
        ball("foot", (0.085, 0.115, 0.065), rgb("#b98058"), parent=f, loc=(0, -0.03, 0), seg=16, n=6)
        J["a%d" % s] = arm = joint("a%d" % s, b, (0.205 * s, -0.03, 0.24))
        limbm("arm", arm, 0.13, 0.048, 0.042, C)
    lock("mouth", [(-0.028, -0.226, 0.165), (0, -0.230, 0.150), (0.028, -0.226, 0.165)], [0.007, 0.010, 0.007], 0.007, rgb("#7a3040"), parent=b, mat="glow", out=(0, 0, 0.2), line=0)
    for i in range(7):  # 잎사귀 목도리
        a = 2 * math.pi * i / 7 + 0.3
        p = Vector((math.cos(a), math.sin(a), 0))
        lock("collar", [p * 0.17 + Vector((0, 0, 0.12)), p * 0.265 + Vector((0, 0, 0.09)), p * 0.31 + Vector((0, 0, -0.01))], [0.05, 0.085, 0.006], 0.014, rgb("#4f9a4a"), rgb("#9ed565"), parent=b, out=(0, 0, 0))
    st = joint("staff", J["a-1"], (0, -0.03, -0.13))
    lock("rod", [(0, 0, -0.18), (0.01, 0, 0.14), (-0.05, 0, 0.50)], [0.020, 0.024, 0.020], 0.022, rgb("#8a5a36"), parent=st, out=(0, 1, 0))
    ball("nut", (0.065, 0.065, 0.075), rgb("#e2a350"), parent=st, loc=(-0.05, 0, 0.55), mat="metal", seg=16, n=6)
    rings("nutcap", [(0.0, 0.078, 0.078), (0.05, 0.06, 0.06), (0.07, 0.02, 0.02)], rgb("#8a5230"), parent=st, loc=(-0.05, 0, 0.565), seg=14)

    def pose(a, t):
        s = S(t)
        z = lean = y = wob = 0; sq = 0; arm = -18; rock = 0; fl = [0, 0]
        if a == "idle": sq = 0.03 * s; wob = 3 * S(t - 0.15); arm = -18 + 5 * s
        elif a == "walk": z = abs(S(t)) * 0.07; rock = 9 * s; wob = -7 * S(t - 0.1); fl = [0.13 * s, -0.13 * s]; arm = -18 + 14 * s
        elif a == "atk":
            u = min(1, t / 0.4); w = max(0, (t - 0.4) / 0.6)
            arm = -18 - 130 * u + 160 * math.sin(min(1, w * 1.6) * math.pi / 2) * (1 - max(0, w - .6)); lean = -10 * u + 30 * math.sin(w * math.pi); y = -0.16 * math.sin(w * math.pi); wob = -lean
        elif a == "hit": lean = -18 * (1 - t * .5); y = 0.10; wob = 20 * (1 - t); arm = -70
        elif a == "die": lean = -86 * t ** 1.4; y = 0.08 * t; z = 0.10 * t; wob = -14 * t; arm = -60
        J["root"].location = (0, y, z); J["root"].rotation_euler = (R(lean), R(rock), 0)
        b.scale = (1 - sq * .5, 1 - sq * .5, 1 + sq); cap.rotation_euler = (R(wob), R(-rock * .6), 0)
        J["a-1"].rotation_euler = (R(arm * .55), R(58), 0); st.rotation_euler = (R(-arm * .4), R(-58), 0); J["a1"].rotation_euler = (R(-20 - (arm + 18) * .3), R(-26), 0)
        for i, k in enumerate((-1, 1)):
            J["f%d" % k].location = (0.11 * k, -0.01 + fl[i], 0.07 + max(0, fl[i] * .4))
    return J, pose


def limbm(n, p, L, r0, r1, col, mat="cloth", **k):
    return rings(n, [(0.03, r0 * 0.5, r0 * 0.5), (0, r0, r0), (-L * 0.5, (r0 + r1) / 2, (r0 + r1) / 2), (-L, r1, r1), (-L - r1 * 0.8, r1 * 0.5, r1 * 0.5)], col, seg=14, parent=p, mat=mat, **k)


def rabbit():
    """숲 토끼: 솜뭉치 몸에 긴 귀, 목에 건 클로버 방울"""
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0.05, 0.24))
    A, B, W = rgb("#d9a878"), rgb("#f2d3ac"), rgb("#fff7ea")
    ball("body", (0.225, 0.29, 0.225), lambda v: W if v.z < -0.09 else mix(A, B, max(0, v.z / 0.3)), parent=b, seg=30, n=11)
    ball("chest", (0.15, 0.10, 0.13), W, parent=b, loc=(0, -0.235, 0.03), seg=22, n=8, squash=lambda v: v * (1 + 0.10 * math.sin(math.atan2(v.z, v.x) * 7)))
    ball("tail", 0.105, W, parent=b, loc=(0, 0.30, 0.09), seg=20, n=7, squash=lambda v: v * (1 + 0.09 * math.sin(v.x * 70) * math.sin(v.z * 70)))
    h = J["h"] = joint("h", b, (0, -0.19, 0.20))
    ball("head", (0.225, 0.20, 0.195), lambda v: mix(A, B, max(0, min(1, (v.z + .1) / .25))), parent=h, loc=(0, -0.03, 0.10), seg=30, n=11)
    ball("muzzle", (0.095, 0.06, 0.07), W, parent=h, loc=(0, -0.205, 0.035), seg=18, n=6, line=0.007)
    ball("nose", (0.026, 0.018, 0.018), rgb("#f07f86"), parent=h, loc=(0, -0.262, 0.068), mat="glow", seg=10, n=4, line=0)
    eyes(h, 0.115, 0.115, -0.192, 0.052, "#5a2230")
    for s in (-1, 1):
        ball("cheek", (0.034, 0.016, 0.02), rgb("#ff9f95"), parent=h, loc=(0.155 * s, -0.172, 0.045), mat="glow", seg=10, n=4, line=0)
        e = J["e%d" % s] = joint("e%d" % s, h, (0.095 * s, 0.0, 0.26))
        lock("ear", [(0, 0, -0.03), (0.035 * s, 0.01, 0.16), (0.075 * s, 0.02, 0.33), (0.10 * s, 0.02, 0.44)], [0.045, 0.085, 0.075, 0.012], 0.032, A, B, parent=e, out=(0, 1, 0.1), seg=14)
        lock("inner", [(0.004 * s, -0.026, 0.03), (0.036 * s, -0.026, 0.16), (0.07 * s, -0.018, 0.30), (0.088 * s, -0.012, 0.37)], [0.02, 0.048, 0.042, 0.006], 0.012, rgb("#f6a7a4"), parent=e, out=(0, 1, 0.1), line=0)
        J["ff%d" % s] = f = joint("ff%d" % s, J["root"], (0.105 * s, -0.16, 0.10))
        limbm("fore", f, 0.07, 0.055, 0.05, [A, A, W, W])
        J["hf%d" % s] = g = joint("hf%d" % s, J["root"], (0.155 * s, 0.17, 0.11))
        ball("thigh", (0.085, 0.14, 0.125), mix(A, B, .3), parent=g, loc=(0, 0, 0.03), seg=18, n=7)
        ball("paw", (0.055, 0.125, 0.045), W, parent=g, loc=(0.01 * s, -0.07, -0.075), seg=14, n=5)
    rings("ribbon", [(-0.02, 0.165, 0.15), (0.0, 0.178, 0.162), (0.03, 0.172, 0.156)], rgb("#4fa35a"), parent=h, loc=(0, 0.015, -0.055), rot=(-22, 0, 0), seg=26)
    ball("bell", 0.042, rgb("#ffcf52"), parent=h, loc=(0, -0.165, -0.125), mat="metal", seg=14, n=5)

    def pose(a, t):
        y = z = p = hp = 0; ear = 0; ff = hf = 0
        s = S(t)
        if a == "idle": hp = 3 * s; ear = 6 * S(t - .2); z = 0
        elif a == "walk": z = max(0, s) * 0.20; p = -20 * S(t + .22); ear = 34 * max(0, S(t - .12)) - 6; ff = -0.09 * S(t + .1); hf = 0.13 * S(t + .1); hp = -p * .5
        elif a == "atk":
            w = max(0, (t - .3) / .7); u = min(1, t / .3)
            z = -0.03 * u * (1 - w) + 0.30 * math.sin(w * math.pi); y = 0.10 * u * (1 - w) - 0.42 * math.sin(w * math.pi); p = 12 * u * (1 - w) - 26 * math.cos(w * math.pi) * (w > 0); ear = 46 * math.sin(w * math.pi); hf = 0.12 * math.sin(w * math.pi); ff = -hf
        elif a == "hit": p = -18 * (1 - t * .5); y = 0.12; ear = 50 * (1 - t); hp = -14
        elif a == "die": p = 0; ear = 60 * t
        J["root"].location = (0, y, z)
        J["root"].rotation_euler = (R(p), R(88 * t ** 1.3) if a == "die" else 0, 0)
        if a == "die": J["root"].location = (0, 0, 0.22 * t)
        h.rotation_euler = (R(hp), 0, 0)
        for k in (-1, 1):
            J["e%d" % k].rotation_euler = (R(ear), R(6 * k), 0)
            J["ff%d" % k].location = (0.105 * k, -0.16 + ff, 0.10); J["hf%d" % k].location = (0.155 * k, 0.17 + hf, 0.11)
    return J, pose


def wolf():
    """작은 늑대: 회청색 갈기와 하얀 배, 꼬리 끝이 붓처럼 하얗다"""
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0.06, 0.42))
    A, B, W, D = rgb("#7488a8"), rgb("#a9bcd2"), rgb("#f4f3ee"), rgb("#465672")
    ball("body", (0.185, 0.34, 0.195), lambda v: W if v.z < -0.07 else mix(A, D, max(0, v.z / .22) * .6), parent=b, seg=30, n=12, squash=lambda v: Vector((v.x * (1.1 - v.y * .5), v.y, v.z * (1.05 - v.y * .45))))
    n = J["n"] = joint("n", b, (0, -0.24, 0.10))
    rnd = random.Random(2)
    for row, (r0, l, dy) in enumerate(((0.16, 0.20, 0.09), (0.15, 0.19, 0.0), (0.12, 0.16, -0.08))):  # 갈기
        for i in range(11):
            a = 2 * math.pi * i / 11 + row * .3
            p = Vector((math.cos(a), 0, math.sin(a)))
            c = mix(A, B, rnd.random() * .8) if math.sin(a) > -.45 else W
            lock("mane", [p * r0 * .6 + Vector((0, dy - .04, .03)), p * (r0 + .06) + Vector((0, dy + .02, .03)), p * (r0 + l * .5) + Vector((0, dy + .13, .02 - .03))], [0.05, 0.075, 0.005], 0.035, c, mix(c, (1, 1, 1), .25), parent=n, out=(0, dy, 0), seg=8)
    h = J["h"] = joint("h", n, (0, -0.10, 0.10))
    ball("head", (0.185, 0.18, 0.165), lambda v: mix(B, A, max(0, min(1, (v.z + .02) / .12))), parent=h, loc=(0, -0.05, 0.05), seg=28, n=10)
    rings("snout", [(0, 0.105, 0.085), (0.08, 0.082, 0.066), (0.15, 0.060, 0.048), (0.175, 0.03, 0.025)], [W, W, W], parent=h, loc=(0, -0.17, 0.0), rot=(90, 0, 0), seg=20)
    ball("nose", (0.036, 0.024, 0.026), rgb("#2b2036"), parent=h, loc=(0, -0.348, 0.03), mat="metal", seg=12, n=5, line=0)
    jaw = J["jaw"] = joint("jaw", h, (0, -0.17, -0.045))
    rings("jaw", [(0, 0.075, 0.032), (0.08, 0.055, 0.028), (0.13, 0.025, 0.016)], W, parent=jaw, rot=(90, 0, 0), seg=16)
    for s in (-1, 1):
        lock("fang", [(0.038 * s, -0.10, 0.0), (0.04 * s, -0.105, 0.045)], [0.013, 0.002], 0.012, (1, 1, 1), parent=jaw, out=(0, 0, 0), line=0.005)
        ball("eye", (0.034, 0.018, 0.040), rgb("#ffd34a"), parent=h, loc=(0.092 * s, -0.200, 0.085), mat="glow", seg=14, n=5, line=0.007)
        ball("pupil", (0.012, 0.010, 0.028), rgb("#2b1a30"), parent=h, loc=(0.092 * s, -0.217, 0.083), mat="glow", seg=8, n=4, line=0)
        lock("brow", [(0.045 * s, -0.215, 0.118), (0.09 * s, -0.212, 0.142), (0.14 * s, -0.17, 0.150)], [0.010, 0.018, 0.008], 0.012, D, parent=h, out=(0, 0, 0), line=0)
        lock("ear", [(0.09 * s, 0.0, 0.15), (0.125 * s, 0.01, 0.27), (0.15 * s, 0.02, 0.38)], [0.075, 0.062, 0.005], 0.034, A, D, parent=h, out=(0, 1, 0.1))
        lock("earin", [(0.092 * s, -0.032, 0.17), (0.122 * s, -0.024, 0.255), (0.142 * s, -0.01, 0.33)], [0.040, 0.034, 0.004], 0.010, rgb("#f0b8ae"), parent=h, out=(0, 1, 0.1), line=0)
        lock("cheekfur", [(0.13 * s, -0.10, 0.05), (0.21 * s, -0.06, 0.0), (0.27 * s, -0.01, -0.03)], [0.05, 0.05, 0.004], 0.026, B, W, parent=h, out=(0, -.1, .3))
        for nm, y, rr in (("ff", -0.20, .066), ("hf", 0.24, .072)):
            J["%s%d" % (nm, s)] = f = joint(nm, J["root"], (0.115 * s, 0.06 + y, 0.33))
            limbm(nm, f, 0.23, rr, 0.05, [A, A, B, W])
            ball("paw", (0.062, 0.082, 0.045), W, parent=f, loc=(0, -0.025, -0.285), seg=14, n=5)
    t = J["t"] = joint("t", b, (0, 0.31, 0.06))
    lock("tail", [(0, -0.03, 0), (0, 0.14, 0.07), (0, 0.28, 0.20), (0, 0.33, 0.37)], [0.045, 0.10, 0.115, 0.008], 0.09, A, W, parent=t, out=(1, 0, 0), seg=14)

    def pose(a, t_):
        s, c = S(t_), S(t_ + .25)
        y = z = p = 0; hd = 0; jw = 4; tl = 0; F = [0] * 4
        if a == "idle": z = 0.008 * s; hd = 2.5 * s; tl = 9 * S(t_ - .2)
        elif a == "walk": F = [36 * s, 30 * S(t_ + .12), -38 * S(t_ + .05), -32 * S(t_ + .17)]; z = 0.05 * max(0, c); p = 6 * c; hd = -5 * c; tl = -22 + 10 * c
        elif a == "atk":
            w = max(0, (t_ - .32) / .68); u = min(1, t_ / .32); m = math.sin(w * math.pi)
            y = 0.12 * u * (1 - w) - 0.44 * m; z = -0.07 * u * (1 - w) + 0.20 * m; p = 10 * u * (1 - w) - 18 * m * (w < .5) + 6 * m; jw = 4 + 34 * m; F = [-46 * m, -40 * m, 46 * m, 40 * m]; hd = -8 * u + 4 * m; tl = -34 * m
        elif a == "hit": p = -10 * (1 - t_ * .5); y = 0.12; hd = -18 * (1 - t_); jw = 22; F = [-20, -12, -20, -12]
        elif a == "die": F = [-20 * t_, -10 * t_, 16 * t_, 22 * t_]; tl = 40 * t_; jw = 12
        J["root"].location = (0, y, z + (0.20 * t_ - 0.02 if a == "die" else 0)); J["root"].rotation_euler = (R(p), R(88 * t_ ** 1.3) if a == "die" else 0, 0)
        n.rotation_euler = (R(hd), 0, 0); jaw.rotation_euler = (R(jw), 0, 0); t.rotation_euler = (R(-tl), 0, R(tl * .6 if a == "idle" else 0))
        for k, q in zip(("ff-1", "ff1", "hf-1", "hf1"), F):
            J[k].rotation_euler = (R(q), 0, 0)
    return J, pose


MOBS = {"slime": (slime, 1.0), "mushroom": (mushroom, 1.0), "rabbit": (rabbit, 1.0), "wolf": (wolf, 1.0), "kingslime": (lambda: slime(True), 2.6)}
ANIMS = {"idle": 6, "walk": 8, "atk": 7, "hit": 2, "die": 6}
DIRS = (0, 45, 90, 135, 180)

def main(A):
    for name in A[1:]:
        import kit
        kit._mats.clear()
        make, big = MOBS[name]
        look = A[0] == "look"
        px = 80 * (1.6 if big > 1 else 1)
        kit.scene_setup(size=304 if big == 1 else 470, px=px, target=0.45 if big == 1 else 0.75, samples=12, elev=22)
        J, pose = make()
        d_ = os.path.join(OUT, "bake", name)
        os.makedirs(d_, exist_ok=True)
        for a, n in ANIMS.items():
            for i in range(n):
                t = i / n if a in ("idle", "walk") else i / (n - 1)
                if look and not ((a, i) in (("idle", 0), ("walk", 2), ("atk", 4), ("die", 5))):
                    continue
                pose(a, t)
                for d in (DIRS if big == 1 else (0, 45, 135)):
                    if look and not (a == "idle" or d == 45):
                        continue
                    J["root"].rotation_euler.rotate_axis  # 방향은 바깥 축으로
                    if "turn" not in J:
                        J["turn"] = joint("turn", None, (0, 0, 0)); J["root"].parent = J["turn"]
                    J["turn"].rotation_euler = (0, 0, R(d))
                    shot(f"{OUT}/look-{name}-{a}-{d}.png" if look else f"{d_}/{a}-{d}-{i}.png")


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:])
