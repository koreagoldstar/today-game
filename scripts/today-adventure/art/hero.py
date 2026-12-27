"""주인공 모델: 몸 · 머리카락 · 장비(지역별 단계). 관절은 Empty 로 묶는다."""
from kit import *

SKIN, SKIN2 = rgb("#ffeddf"), rgb("#ffd6c2")
HAIR, HAIR2 = rgb("#8a4a2c"), rgb("#d08a4e")
LINEN, LINEN2 = rgb("#f7ecd6"), rgb("#d9c19c")
LEATHER, LEATHER2 = rgb("#9c6238"), rgb("#6d3f26")
PANTS, PANTS2 = rgb("#7b8a68"), rgb("#59684f")
GOLD = rgb("#f0bd58")
HC = Vector((0, 0, 0.41))  # 목 관절에서 머리 중심까지
HEAD, HIP, THIGH, SHIN, UPPER, LOWER = 1.30, 0.47, 0.20, 0.21, 0.15, 0.135  # 2등신: 머리 배율 · 골반 높이 · 다리 · 팔 마디


def sp(az, el, r, c=HC):
    a, e = math.radians(az), math.radians(el)
    return c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * r


def grad(a, b, z0, z1):
    return lambda v: mix(a, b, max(0, min(1, (v.z - z0) / (z1 - z0))))


def limb(n, p, L, r0, r1, col, **k):
    return rings(n, [(0.035, r0 * 0.55, r0 * 0.55), (0, r0, r0), (-L * 0.5, (r0 + r1) / 2, (r0 + r1) / 2), (-L, r1, r1), (-L - 0.03, r1 * 0.55, r1 * 0.55)], col, seg=16, parent=p, **k)


def skeleton():
    J = {}
    J["root"] = joint("root", None, (0, 0, 0))
    J["hips"] = joint("hips", J["root"], (0, 0, HIP))
    J["torso"] = joint("torso", J["hips"], (0, 0, 0))
    J["head"] = joint("head", J["torso"], (0, 0, 0.405)); J["head"].scale = (HEAD,) * 3
    for s, x in (("R", -1), ("L", 1)):
        J["arm" + s] = joint("arm" + s, J["torso"], (0.158 * x, 0, 0.385))
        J["fore" + s] = joint("fore" + s, J["arm" + s], (0, 0, -UPPER))
        J["hand" + s] = joint("hand" + s, J["fore" + s], (0, 0, -LOWER))
        J["leg" + s] = joint("leg" + s, J["hips"], (0.098 * x, 0, 0.02))
        J["shin" + s] = joint("shin" + s, J["leg" + s], (0, 0, -THIGH))
        J["foot" + s] = joint("foot" + s, J["shin" + s], (0, 0, -SHIN))
    for i in range(3):
        J["cape%d" % i] = joint("cape%d" % i, J["cape%d" % (i - 1)] if i else J["torso"], (0, 0, -0.18) if i else (0, 0.14, 0.43))
    return J


def body(J):
    CUR["layer"] = "body"
    h = J["head"]
    # 얼굴: 찐빵처럼 볼이 통통하고 턱은 짧고 둥글게
    def face(v):
        d = max(0, -v.z / 0.34)
        v.x *= 1 + 0.10 * math.sin(math.pi * min(d * 1.05, 1)) - 0.05 * d ** 4
        v.y = v.y * (1 - 0.08 * d ** 2) - 0.03 * d
        v.z *= 1.03
        return v
    ball("head", (0.345, 0.325, 0.34), grad(SKIN2, SKIN, -0.42, -0.26), squash=face, parent=h, loc=HC, mat="skin", tex="face-open.png", seg=48, n=18,
         uv=lambda v: (0.5 + math.atan2(v.x, -v.y) / math.pi * 0.90, 0.5 + (v.z + 0.075) / 0.72))
    for x in (-1, 1):
        ball("ear", (0.04, 0.055, 0.07), SKIN, parent=h, loc=(0.345 * x, 0.03, 0.31), mat="skin", seg=12, n=5)
    rings("neck", [(-0.06, 0.085, 0.085), (0.10, 0.075, 0.075)], SKIN2, parent=h, mat="skin", seg=14)
    # 상의: 아마천 셔츠 + 가죽 조끼
    t = J["torso"]
    rings("shirt", [(-0.05, 0.170, 0.135), (0.06, 0.178, 0.140), (0.18, 0.168, 0.132), (0.32, 0.150, 0.118), (0.41, 0.120, 0.10), (0.46, 0.07, 0.07)], [LINEN2, LINEN, LINEN, LINEN, LINEN], parent=t, seg=32)
    CUR["layer"] = "cloth"
    rings("hem", [(-0.115, 0.245, 0.210), (-0.03, 0.212, 0.178), (0.05, 0.180, 0.145)], [LINEN2, LINEN], parent=J["hips"], top=False, bottom=False, wob=lambda a, k: 1 + 0.035 * math.sin(a * 7) * (1 - k), seg=36)
    CUR["layer"] = "body"
    rings("belt", [(0.035, 0.186, 0.148), (0.05, 0.194, 0.156), (0.085, 0.192, 0.154), (0.10, 0.182, 0.144)], LEATHER2, parent=t, seg=32, k=1)
    plate("buckle", [(-0.035, -0.03), (0.035, -0.03), (0.035, 0.03), (-0.035, 0.03)], 0.014, GOLD, parent=t, loc=(0, -0.164, 0.067), mat="metal")
    CUR["layer"] = "cloth"
    rings("pouch", [(-0.05, 0.05, 0.032), (-0.02, 0.058, 0.038), (0.03, 0.05, 0.034), (0.045, 0.03, 0.02)], [LEATHER, LEATHER, LEATHER2], parent=t, loc=(0.165, -0.085, 0.02), rot=(0, 0, 38), seg=14)
    rings("collar", [(0.37, 0.140, 0.125), (0.405, 0.172, 0.155), (0.455, 0.160, 0.145), (0.48, 0.09, 0.09)], [rgb("#3f8f8a"), rgb("#54b3a6"), rgb("#6cc9b4")], parent=t, seg=28, wob=lambda a, k: 1 + 0.03 * math.sin(a * 5 + 1))
    lock("scarf", [(0.05, -0.15, 0.41), (0.09, -0.195, 0.33), (0.075, -0.19, 0.22)], [0.035, 0.055, 0.045], 0.02, rgb("#54b3a6"), rgb("#3f8f8a"), parent=t, out=(0, 0.2, 0.4))
    CUR["layer"] = "body"
    for s in "RL":
        limb("sleeve" + s, J["arm" + s], 0.13, 0.070, 0.082, [LINEN, LINEN, LINEN, LINEN2])
        limb("fore" + s, J["fore" + s], 0.12, 0.056, 0.052, SKIN, mat="skin")
        hand = J["hand" + s]
        ball("hand" + s, (0.062, 0.068, 0.068), SKIN, parent=hand, loc=(0, 0, -0.03), mat="skin", seg=14, n=6)
        lock("thumb" + s, [(0, -0.035, 0.0), (0, -0.078, -0.025), (0, -0.075, -0.05)], [0.026, 0.026, 0.02], 0.025, SKIN, parent=hand, mat="skin", out=(0.3, 0, 0))
        limb("thigh" + s, J["leg" + s], 0.18, 0.108, 0.094, [PANTS, PANTS, PANTS, PANTS2])
        limb("shin" + s, J["shin" + s], 0.18, 0.090, 0.076, [PANTS, PANTS, PANTS2, PANTS2])
        shoe(J["foot" + s], LEATHER2, LEATHER, "body")


def shoe(f, a, b, layer, big=1.0, high=0.02):
    def sq(v):
        if v.y < 0:
            v.z *= 0.90
        v.z = max(v.z, -0.05)
        return v
    ball("shoe", (0.092 * big, 0.128 * big, 0.090 * big), lambda v: b if v.z > -0.03 else a, parent=f, loc=(0, -0.035, -0.03), squash=sq, seg=22, n=8, layer=layer)
    rings("cuff", [(high, 0.080 * big, 0.080 * big), (high + 0.045, 0.094 * big, 0.094 * big), (high + 0.07, 0.085 * big, 0.085 * big)], [b, a], parent=f, seg=18, layer=layer)


# 앞머리: (뿌리 각도, 끝 각도, 끝 높이, 폭) — 큼직한 덩어리 몇 개로
BANGS = {"hero": ((30, -64, -6, .11), (28, -36, 8, .14), (24, -8, 13, .135), (26, 17, 17, .10), (30, 42, 6, .13), (42, 68, -10, .10)),
         "round": ((-36, -60, -4, .11), (-22, -34, 5, .12), (-7, -11, 7, .12), (7, 11, 7, .12), (22, 34, 5, .12), (36, 60, -4, .11)),
         "sweep": ((34, -58, 0, .12), (34, -30, 11, .135), (34, -2, 16, .125), (36, 30, 15, .10), (40, 64, -6, .11)),
         "messy": ((-34, -66, 4, .10), (-22, -44, 14, .12), (-6, -14, 4, .12), (8, 6, 17, .10), (20, 30, 6, .12), (36, 58, 12, .11))}


def hair(J, style="hero", back=True):
    """두 벌: 맨머리(hair) 와 투구를 썼을 때(haircap: 정수리 없이 앞머리 · 옆 · 뒤만)"""
    h = J["head"]
    rnd = random.Random(4)
    for layer in ("hair", "haircap"):
        CUR["layer"] = layer
        def cap(v):
            line = 0.10 if v.y < 0.02 else -0.24
            return v * (1.0 if v.z > line else 0.84)
        ball("cap", (0.392, 0.385, 0.375), grad(HAIR, mix(HAIR, HAIR2, 0.45), -0.2, 0.36), squash=cap, parent=h, loc=HC + Vector((0, 0.012, 0.015)), mat="hair", seg=40, n=14, line=0.0)
        kw = dict(parent=h, mat="hair", out=HC)
        def L(n, pts, w, th=0.06, dark=0.0):
            lock(n, pts, w, th, mix(HAIR, rgb("#5b2b1e"), dark), mix(HAIR2, HAIR, dark), k=7, seg=14, **kw)
        # 뒤: 복슬복슬하고 끝이 바깥으로 살짝 말린 덩어리 두 겹
        if back:
            for row, (e1, r1, dk, w, st) in enumerate(((-50, 0.50, 0.4, .13, 36), (-24, 0.55, 0.08, .14, 38))):
                for az in range(102, 262, st):
                    j, sd = rnd.uniform(-5, 5), (-1 if az > 180 else 1)
                    L("back", [sp(az, 62, 0.37), sp(az + j, 22, 0.43), sp(az + j, e1 * .45, 0.43), sp(az + j + sd * 4, e1, r1)], [0.06, w, w, 0.03], 0.07, dk)
        # 옆머리: 볼을 감싸는 통통한 가닥
        for x in (-1, 1):
            L("side2", [sp(96 * x, 60, 0.37), sp(106 * x, 18, 0.425), sp(104 * x, -18, 0.42), sp(92 * x, -44, 0.51)], [0.06, 0.12, 0.115, 0.03], 0.06, 0.25)
            L("side", [sp(66 * x, 66, 0.37), sp(80 * x, 26, 0.42), sp(80 * x, -16, 0.41), sp(66 * x, -44, 0.425)], [0.06, 0.085, 0.08, 0.026], 0.05)
        for a0, a1, e1, w in BANGS[style]:
            q = .87 if layer == "haircap" else 1  # 모자 속으로 눌러 넣는다
            L("bang", [sp(a0, 82, 0.375 * q), sp((a0 * 2 + a1) / 3, 58, 0.418 * q), sp((a0 + a1 * 2) / 3, 34, 0.438 * (q + 1) / 2), sp(a1, e1, 0.41)], [0.06, w, w, 0.032], 0.055)
        for i in range(8 if layer == "hair" else 0):
            az = i * 45 + 70
            if abs((az + 180) % 360 - 180) < 60: continue  # 앞은 앞머리가 덮는다
            L("crown", [sp(20, 88, 0.385), sp(az, 72, 0.402), sp(az + 6, 48, 0.432), sp(az + 9, 22, 0.43)], [0.04, 0.11, 0.115, 0.012], 0.045, rnd.uniform(0, .2))
        if layer == "hair":  # 더듬이 머리
            L("spike", [sp(20, 84, 0.38), sp(0, 90, 0.47) + Vector((.02, 0, 0)), Vector((.10, -.02, .52)) + HC, Vector((.17, -.03, .47)) + HC], [0.03, 0.045, 0.035, 0.006], 0.026)
            L("spike", [sp(200, 80, 0.38), Vector((-.05, .03, .45)) + HC, Vector((-.13, .03, .47)) + HC], [0.03, 0.035, 0.005], 0.022)


# ───────────────── 장비 (단계 0: 초보자의 숲) ─────────────────
def grip(J, layer):
    """오른손에 쥔 무기의 기준: 손에서 앞으로 뻗는다"""
    CUR["layer"] = layer
    g = joint("grip", J["handR"], (0, -0.01, -0.035))
    g.rotation_euler = (math.radians(90), 0, 0)  # 칼날(+Z)이 손 앞쪽(-Y)으로
    return g


def weapon0(J):
    g = grip(J, "w0")
    S1, S2 = rgb("#eef4fb"), rgb("#9fb4cd")
    g.scale = (1.35, 1.35, 1.28)
    plate("blade", [(-0.040, 0.09), (0.040, 0.09), (0.044, 0.52), (0.030, 0.62), (0, 0.70), (-0.030, 0.62), (-0.044, 0.52)], 0.016, S1, edge=S2, bev=0.55, parent=g, mat="metal")
    lock("guard", [(-0.13, 0, 0.115), (-0.07, 0, 0.075), (0, 0, 0.068), (0.07, 0, 0.075), (0.13, 0, 0.115)], [0.018, 0.026, 0.03, 0.026, 0.018], 0.026, GOLD, parent=g, mat="metal", out=(0, -1, 0))
    rings("grip", [(-0.09, 0.019, 0.019), (0.06, 0.021, 0.021)], LEATHER2, parent=g, seg=10)
    ball("pommel", 0.03, GOLD, parent=g, loc=(0, 0, -0.105), mat="metal", seg=12, n=5)
    lock("leafcharm", [(0, -0.02, 0.08), (0.02, -0.035, 0.13), (0.0, -0.03, 0.19)], [0.012, 0.03, 0.004], 0.008, rgb("#7cc45a"), rgb("#b5e07a"), parent=g, out=(0, 1, 0.1))


def helmet0(J):
    """나뭇잎 모자: 겹겹이 두른 커다란 잎과 산딸기"""
    CUR["layer"] = "h0"
    h = J["head"]
    A, B, D = rgb("#6fb84e"), rgb("#a9dc6c"), rgb("#3f8a45")
    rings("cap", [(0.15, 0.462, 0.452), (0.21, 0.455, 0.445), (0.31, 0.40, 0.39), (0.42, 0.27, 0.265), (0.48, 0.10, 0.10)], [D, A, A, B], parent=h, loc=HC, seg=36, wob=lambda a, k: 1 + 0.018 * math.sin(a * 8))
    for i in range(11):
        az = i * 360 / 11 + 8
        front = abs((az + 180) % 360 - 180) < 58
        up = 8
        if front:  # 앞은 짧은 잎을 살짝 들어 얼굴이 보이게
            lock("leaf", [sp(az, 66, 0.42), sp(az, 50, 0.475), sp(az + 2, 38, 0.54), sp(az + 4, 33, 0.60)], [0.05, 0.12, 0.10, 0.008], 0.022, mix(A, D, 0.35 * (i % 2)), B, parent=h, out=HC, seg=10)
            continue
        lock("leaf", [sp(az, 56, 0.40), sp(az + 4, max(34, up + 9), 0.45), sp(az + 6, up + 7, 0.52), sp(az + 9, up - 3, 0.60)], [0.05, 0.135, 0.125, 0.008], 0.022, mix(A, D, 0.35 * (i % 2)), B, parent=h, out=HC, seg=10)
    for i in range(6):
        az = i * 60 + 30
        lock("leaf2", [sp(az, 84, 0.42), sp(az, 62, 0.475), sp(az + 5, 44, 0.515), sp(az + 8, 32, 0.55)], [0.04, 0.115, 0.10, 0.008], 0.02, mix(A, B, 0.4), mix(B, (1, 1, 1), 0.15), parent=h, out=HC, seg=10)
    lock("stem", [(0, 0, 0.88), (0.02, 0.01, 0.97), (0.07, 0.02, 1.03)], [0.03, 0.022, 0.026], 0.022, rgb("#8a5a36"), parent=h, out=(0, 1, 0.9))
    for x, z in ((-0.045, 0.0), (0.035, -0.02), (-0.005, 0.045)):
        ball("berry", 0.047, lambda v: mix(rgb("#c4283c"), rgb("#ff7a6e"), max(0, min(1, (v.z + 0.02) / 0.06))), parent=h, loc=sp(-34, 33, 0.51) + Vector((x, -0.02, z)), mat="metal", seg=14, n=6)


def armor0(J, c=("#4f9a5b", "#2f6b49", "#f3e2b0"), scarf=("#c8503c", "#e06a48", "#f08a5c"), back=("#e0694a", "#a83c36")):
    """여행자의 옷: 초록 튜닉 + 가죽 어깨 덮개 + 짧은 망토"""
    CUR["layer"] = "a0"
    t = J["torso"]
    G, G2, TR = map(rgb, c)
    rings("tunic", [(0.00, 0.196, 0.160), (0.10, 0.198, 0.162), (0.22, 0.186, 0.150), (0.33, 0.166, 0.136), (0.41, 0.140, 0.120), (0.46, 0.09, 0.09)], [G2, G, G, G, G], parent=t, seg=36)
    rings("skirt", [(-0.185, 0.292, 0.258), (-0.160, 0.288, 0.252), (-0.07, 0.240, 0.205), (0.05, 0.200, 0.165)], [TR, G2, G], parent=J["hips"], top=False, bottom=False, seg=44, wob=lambda a, k: 1 + 0.05 * math.sin(a * 7) * (1 - k))
    rings("belt", [(0.02, 0.206, 0.170), (0.035, 0.216, 0.180), (0.085, 0.214, 0.178), (0.10, 0.202, 0.166)], LEATHER2, parent=t, seg=36, k=1)
    plate("buckle", [(-0.05, -0.02), (-0.02, -0.05), (0.02, -0.05), (0.05, -0.02), (0.05, 0.02), (0.02, 0.05), (-0.02, 0.05), (-0.05, 0.02)], 0.016, GOLD, parent=t, loc=(0, -0.190, 0.062), mat="metal")
    for z in (.17, .27): ball("btn", .020, GOLD, parent=t, loc=(0, -.166, z), mat="metal", seg=10, n=4)
    muffler(J, scarf)
    for s, x in (("R", -1), ("L", 1)):
        a = J["arm" + s]
        def cut(v):
            v.z = max(v.z, -0.040)
            return v
        ball("pad" + s, (0.094, 0.100, 0.076), lambda v: LEATHER2 if v.z < -0.02 else LEATHER, parent=a, loc=(0.02 * x, 0, 0.0), squash=cut, seg=22, n=8)
        limb("slv" + s, a, 0.13, 0.080, 0.096, [G, G, G, TR])
    cape(J, rgb(back[0]), rgb(back[1]), TR, 0.17, 0.27)


def muffler(J, c):
    rings("scarf", [(0.35, 0.165, 0.150), (0.395, 0.205, 0.188), (0.45, 0.190, 0.176), (0.485, 0.11, 0.11)], list(map(rgb, c)), parent=J["torso"], seg=30, wob=lambda a, k: 1 + 0.035 * math.sin(a * 5 + 1))


def cape(J, c1, c2, trim, w0, w1):
    """세 마디로 나뉘어 펄럭이는 망토"""
    for i in range(3):
        a, b = w0 + (w1 - w0) * i / 3, w0 + (w1 - w0) * (i + 1) / 3
        V, F, C = [], [], []
        n, m = 13, 5
        for r in range(m):
            t = r / (m - 1)
            for j in range(n):
                u = j / (n - 1) * 2 - 1
                w = a + (b - a) * t
                V.append(Vector((u * w, 0.012 * math.cos(u * 9) * (0.4 + (i + t) / 3) - 0.055 * abs(u) ** 2.2, -0.182 * t)))
        for r in range(m - 1):
            for j in range(n - 1):
                q = r * n + j
                F.append((q, q + 1, q + n + 1, q + n))
                edge = (i == 2 and r == m - 2) or j in (0, n - 2)
                C.append(trim if edge else mix(c1, c2, (i + r / m) / 3))
        base = len(V)
        V += [v + Vector((0, 0.012, 0)) for v in V]
        F += [tuple(q + base for q in f[::-1]) for f in F]
        C += C[:]
        finish("cape%d" % i, V, F, C, parent=J["cape%d" % i])


def gloves0(J):
    CUR["layer"] = "g0"
    A, B = rgb("#b5763f"), rgb("#7a4526")
    for s in "RL":
        f, h = J["fore" + s], J["hand" + s]
        rings("cuff" + s, [(-0.14, 0.060, 0.060), (-0.09, 0.070, 0.070), (-0.05, 0.084, 0.084), (-0.03, 0.086, 0.086)], [A, A, B], parent=f, seg=16)
        ball("glove" + s, (0.074, 0.080, 0.080), A, parent=h, loc=(0, 0, -0.03), seg=16, n=6)
        lock("gthumb" + s, [(0, -0.035, 0.005), (0, -0.092, -0.025), (0, -0.088, -0.055)], [0.032, 0.032, 0.026], 0.03, A, parent=h, out=(0.3, 0, 0))


def boots0(J):
    CUR["layer"] = "b0"
    A, B = rgb("#a9683a"), rgb("#6f3f25")
    for s in "RL":
        shoe(J["foot" + s], B, A, "b0", 1.12, 0.02)
        rings("shaft" + s, [(-0.19, 0.090, 0.090), (-0.13, 0.094, 0.094), (-0.09, 0.102, 0.102), (-0.075, 0.116, 0.116), (-0.035, 0.116, 0.116), (-0.02, 0.104, 0.104)], [A, A, B, rgb("#f3e2b0"), rgb("#f3e2b0")], parent=J["shin" + s], seg=20)


def decor(J):
    """주간 시즌 장식: 왕관 · 빛의 날개 · 천사 고리 (모자를 써도 겹치지 않게 머리 위에 띄운다)"""
    h, G, GL = J["head"], rgb("#ffcf52"), rgb("#fff3b8")
    CUR["layer"] = "crown"
    c = joint("crownj", h, (0, 0, 1.10))
    rings("band", [(0, .17, .165), (.035, .185, .18), (.08, .18, .175)], G, parent=c, seg=28, mat="metal", top=False, bottom=False)
    for i in range(6):
        a = 2 * math.pi * i / 6 - math.pi / 2
        p = Vector((math.cos(a), math.sin(a), 0))
        lock("pt", [p * .172 + Vector((0, 0, .05)), p * .195 + Vector((0, 0, .14)), p * .22 + Vector((0, 0, .23))], [.055, .04, .006], .018, G, GL, parent=c, mat="metal")
        ball("tip", .024, GL, parent=c, loc=p * .22 + Vector((0, 0, .235)), mat="metal", seg=10, n=4)
        ball("gem", .028, rgb("#ff5a6e" if i % 2 == 0 else "#5ad0ff"), parent=c, loc=p * .186 + Vector((0, 0, .045)), mat="metal", seg=10, n=4)
    CUR["layer"] = "halo"
    lock("halo", [(math.cos(t * math.pi / 16) * .27, math.sin(t * math.pi / 16) * .25, 1.17 + math.sin(t * math.pi / 16) * .03) for t in range(33)], [.030] * 33, .030, rgb("#ffe68a"), k=1, parent=h, out=(0, 0, 1.17), mat="glow", line=.007)
    CUR["layer"] = "wings"
    for s in (-1, 1):
        for i in range(6):
            a = math.radians(62 - i * 21)
            L = (.72, .74, .66, .54, .42, .30)[i]
            p = Vector((.07 * s, .20, .36 - i * .028))
            d = Vector((math.cos(a) * s, .22, math.sin(a)))
            lock("fe", [p, p + d * L * .45 + Vector((0, 0, .05)), p + d * L * .8 + Vector((0, 0, .02)), p + d * L + Vector((0, 0, -.04))], [.045, .10, .085, .006], .016, rgb("#bfe6ff"), rgb("#ffffff"), parent=J["torso"], out=(0, -3, .3), mat="leaf")


def build():
    J = skeleton()
    body(J); hair(J); weapon0(J); helmet0(J); armor0(J); gloves0(J); boots0(J); decor(J)
    import jobs; jobs.add(J); jobs.add2(J)
    return J


BARE = ["body", "cloth", "hair", "w0"]
FULL = ["body", "haircap", "w0", "h0", "a0", "g0", "b0"]


def turn(J, deg):
    J["root"].rotation_euler = (0, 0, math.radians(deg))
    # 비스듬한 방향은 이목구비를 카메라 쪽으로 조금 돌려 먼 쪽 눈이 찌그러지지 않게 한다
    m = [m for m in bpy.data.materials if m.name.startswith("skinface")][0]
    m.node_tree.nodes["face"].texture_mapping.translation[0] = {45: 0.11, 90: 0.05}.get(deg, 0)
