"""2~5지역 몬스터 16종 + 보스 4종. mobs.py 와 같은 도구 · 같은 동작 이름.
blender -P mobs2.py -- (look | bake) 이름 ..."""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import mobs
from mobs import *
from mathutils.bvhtree import BVHTree

sm = lambda x: math.sin(max(0, min(1, x)) * math.pi)      # 0 → 1 → 0
ez = lambda x: math.sin(max(0, min(1, x)) * math.pi / 2)  # 0 → 1
V3 = lambda *a: Vector(a)
GOLD, GOLD2 = rgb("#ffcf52"), rgb("#c98420")
STEEL, STEEL2 = rgb("#e6ecf6"), rgb("#8f9dbb")
BONE, BONE2 = rgb("#fff6e2"), rgb("#d3bfa4")


# ───────── 부품 ─────────
def boulder(n, s, col, col2, seed, parent, loc=(0, 0, 0), cuts=26, moss=None, mat="cloth"):
    """각진 돌: 타원 위 점들을 감싼 껍질. col 아래 · col2 위, moss 는 하늘을 보는 면에 낀다"""
    import bmesh
    r = random.Random(seed)
    bm = bmesh.new()
    for i in range(cuts):  # 고르게 흩은 점 + 흔들림
        z = 1 - 2 * (i + .5) / cuts; a = i * 2.39996 + r.uniform(-.35, .35); q = math.sqrt(1 - z * z); k = r.uniform(.90, 1.06)
        bm.verts.new((q * math.cos(a) * s[0] * k, q * math.sin(a) * s[1] * k, z * s[2] * k))
    h = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[g for g in h["geom_interior"] if isinstance(g, bmesh.types.BMVert)], context="VERTS")
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(s) * .07, segments=1, affect="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update()
    V = [v.co.copy() for v in bm.verts]; F = [tuple(v.index for v in f.verts) for f in bm.faces]; N = [f.normal.copy() for f in bm.faces]
    bm.free()
    C = []
    for f, m in zip(F, N):
        t = max(0, min(1, m.z * .5 + .5)) * r.uniform(.85, 1.1)
        C.append(mix(moss, (1, 1, .8), .12) if moss and m.z > .62 else mix(col, col2, min(1, t)))
    o = finish(n, V, F, C, parent=parent, loc=loc, mat=mat, line=.014)
    for p in o.data.polygons: p.use_smooth = False
    return o


def crack(o, pts, w, col, mat="glow", back=False):
    """돌 겉면에 딱 붙는 갈라진 금 (정면에서 쏘아 닿는 자리)"""
    T = BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    P = []
    for x, z in pts:
        h = T.ray_cast(Vector((x, 3 if back else -3, z)), Vector((0, -1 if back else 1, 0)))[0]
        if h: P.append(h + Vector((0, .004 if back else -.004, 0)))
    if len(P) > 1:
        lock("crack", P, [w * .5, w, w * .25], w * .5, col, parent=o, out=(0, 0, 0), mat=mat, line=0, k=3, seg=6)


def crystal(p, loc, rot, h, r, a, b):
    rings("cry", [(-.03, r * .75, r * .75), (h * .68, r, r), (h, .006, .006)], [a, b], seg=6, k=1, parent=p, loc=loc, rot=rot, mat="metal", line=.011)


def flame(p, loc, h, r, name, J, n=6, cols=("#ff4a1a", "#ff9a2e", "#fff08a"), seed=1):
    """불꽃: 밑은 노랗고 끝으로 갈수록 붉은 혀들이 제각각 솟는다. 이음새 이름을 J 에 넣어 두면 동작마다 흔들린다"""
    f = J["~" + name] = joint(name, p, loc)
    q = random.Random(seed)
    a, b, c = (rgb(k) for k in cols)
    ball("fc", (r * .92, r * .92, h * .30), lambda v: mix(c, b, max(0, min(1, v.z / (h * .30) * .6 + .4))), parent=f, loc=(0, 0, h * .20), mat="glow", line=.010, seg=18, n=7)
    for i in range(n + 1):
        t = 2 * math.pi * i / n + .4
        mid = i == n
        d = V3(0, 0, 0) if mid else V3(math.cos(t), math.sin(t), 0)
        H = h * (1.0 if mid else (.62, .84, .52)[i % 3] * q.uniform(.92, 1.08))
        c0 = r * (.62 if mid else .40)
        lock("fl", [d * r * .50 + V3(0, 0, h * .12), d * r * .86 + V3(0, 0, H * .42), d * r * .80 + V3(-d.y, d.x, 0) * r * .22 + V3(0, 0, H * .74), d * r * 1.02 + V3(-d.y, d.x, 0) * r * .10 + V3(r * .25 * mid, 0, H)], [c0, c0 * 1.05, c0 * .55, .004], c0 * .85, mix(c, b, .35), a, parent=f, out=(0, 0, H * .3), mat="glow", line=.008, seg=10)
    return f


def wing(p, s, k, col, col2, bone, spikes=3):
    """박쥐 · 용 날개: 뼈마디 + 막. s 좌우, k 크기"""
    O = [(0, .02), (.24, .30), (.50, .34), (.78, .16), (.66, .02), (.60, -.10), (.50, .00), (.40, -.18), (.30, -.05), (.18, -.20), (.06, -.10)]
    X = lambda q: (q[0] * s * k, q[1] * k)
    # 가운데에서 부채꼴로 나눠 오목한 테두리도 바르게 채운다
    V = [V3(.24 * s * k, .015, .12 * k)] + [V3(X(q)[0], .03 * q[0] * k, X(q)[1]) for q in O]
    n = len(O)
    F = [(0, i + 1, (i + 1) % n + 1) for i in range(n)]
    tc = lambda v: mix(col2, col, max(0, min(1, (v.z / k + .15) / .4)))
    finish("mem", V + [v + V3(0, .014, 0) for v in V], F + [tuple(j + n + 1 for j in f[::-1]) for f in F], tc, parent=p, line=.010, mat="cloth")
    a = [V3(0, -.01, .02 * k), V3(.12 * s * k, -.015, .22 * k), V3(.24 * s * k, -.015, .31 * k)]
    lock("arm", a, [.045 * k, .040 * k, .034 * k], .034 * k, bone, parent=p, out=(0, 1, 0), seg=8)
    for q in ((.78, .16), (.60, -.10), (.40, -.18), (.18, -.20))[:spikes + 1]:
        e = X(q)
        lock("fin", [V3(.24 * s * k, -.012, .30 * k), V3((.24 * s * k + e[0]) / 2 * 1.03, -.012, (.31 * k + e[1]) / 2 + .03 * k), V3(e[0], .01, e[1])], [.024 * k, .019 * k, .006 * k], .018 * k, bone, parent=p, out=(0, 1, 0), seg=6, line=.006)
    lock("claw", [V3(.24 * s * k, -.01, .30 * k), V3(.26 * s * k, -.02, .37 * k), V3(.23 * s * k, -.03, .42 * k)], [.026 * k, .02 * k, .003], .02 * k, BONE, parent=p, out=(0, 1, 0), seg=6, line=.006)


def horn(p, pts, r, c=BONE, t=BONE2):
    lock("horn", pts, [r, r * .8, r * .5, .004][:len(pts)] if len(pts) > 3 else [r, r * .7, .004], r, c, t, parent=p, out=(0, 1, 0), seg=10)


def orb(p, loc, r, a, b, J, name="orb"):
    o = J["~" + name] = joint(name, p, loc)
    ball("orb", r, lambda v: mix(a, b, max(0, min(1, v.z / r * .5 + .5))), parent=o, mat="metal", seg=20, n=8, line=.010)
    ball("os", r * .26, (1, 1, 1), parent=o, loc=(-r * .34, -r * .80, r * .38), mat="glow", seg=8, n=4, line=0)


def crown(p, loc, r, gem, k=7, h=.20):
    c = joint("crown", p, loc)
    rings("band", [(-.03, r * .94, r * .92), (.01, r * 1.02, r), (.05, r, r * .98), (.065, r * .94, r * .92)], [GOLD2, GOLD, GOLD], parent=c, mat="metal", seg=32)
    for i in range(k):
        a = 2 * math.pi * i / k - math.pi / 2
        d = V3(math.cos(a), math.sin(a), 0)
        lock("sp", [d * r * .96 + V3(0, 0, .04), d * r * 1.03 + V3(0, 0, .04 + h * .5), d * r * 1.16 + V3(0, 0, .04 + h)], [r * .30, r * .20, .005], .016, GOLD, parent=c, mat="metal")
        ball("gm", r * .15, gem if i % 2 == 0 else rgb("#8feaff"), parent=c, loc=d * r * 1.02 + V3(0, 0, .02), mat="metal", seg=10, n=4, line=.006)
        ball("gt", r * .10, rgb("#fff0b0"), parent=c, loc=d * r * 1.16 + V3(0, 0, .05 + h), mat="metal", seg=8, n=4, line=.006)


def star(R_, r_, n=5):
    return [((R_ if i % 2 == 0 else r_) * math.sin(i * math.pi / n), (R_ if i % 2 == 0 else r_) * math.cos(i * math.pi / n)) for i in range(2 * n)]


def sword(p, L, col, edge, hilt=GOLD, glow=False, w=.055):
    lock("grip", [(0, 0, -.07), (0, 0, 0), (0, 0, .06)], [.022, .024, .022], .022, rgb("#5b3b35"), parent=p, out=(0, 1, 0), seg=8)
    ball("pom", .032, hilt, parent=p, loc=(0, 0, -.085), mat="metal", seg=10, n=4, line=.008)
    lock("guard", [(-.10, 0, .075), (0, 0, .062), (.10, 0, .075)], [.022, .030, .022], .026, hilt, parent=p, out=(0, 0, 9), mat="metal", seg=8)
    plate("blade", [(-w * .85, .08), (w * .85, .08), (w, L * .72), (0, L), (-w, L * .72)], .020, col, bev=.45, edge=edge, parent=p, mat="glow" if glow else "metal", line=.012)


def shield(p, k, col, rim, sym, symc=GOLD):
    plate("sr", [(-.20 * k, .22 * k), (0, .26 * k), (.20 * k, .22 * k), (.19 * k, -.04 * k), (0, -.28 * k), (-.19 * k, -.04 * k)], .030, rim, bev=.12, parent=p, mat="metal")
    plate("sf", [(-.155 * k, .175 * k), (0, .21 * k), (.155 * k, .175 * k), (.147 * k, -.03 * k), (0, -.215 * k), (-.147 * k, -.03 * k)], .042, col, bev=.3, parent=p, mat="metal", line=.006)
    if sym == "star": plate("ss", star(.10 * k, .042 * k, 4), .056, symc, parent=p, mat="metal", line=.006)
    else: plate("ss", [(0, .12 * k), (.07 * k, 0), (0, -.13 * k), (-.07 * k, 0)], .056, symc, parent=p, mat="metal", line=.006)


def dead(J, t, back=.20):  # 뒤로 쓰러지기
    J["root"].location = (0, .06 * t, back * t); J["root"].rotation_euler = (R(-86 * t ** 1.4), 0, 0)


def flick(J, t, amp=1):
    """불꽃 · 구슬이 살아 있게"""
    for i, k in enumerate(x for x in J if x[0] == "~"):
        s = 1 + .09 * amp * S(t + i * .27)
        J[k].scale = (2 - s, 2 - s, s) if "orb" not in k else (s, s, s)


# ───────── 두 발로 서는 것 ─────────
def man(arm, arm2, hand, leg, boot, al=.24, w=.215, ar=.066, hip=.36, neck=.36, lr=.078, mat="cloth", lz=None):
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0, hip))
    J["h"] = joint("h", b, (0, 0, neck)); J["al"], J["w0"], J["hip"] = al, w, hip
    for s in (-1, 1):
        a = J["a%d" % s] = joint("a%d" % s, b, (w * s, -.01, neck - .08))
        limbm("arm", a, al, ar, ar * .86, [arm, arm, arm2, arm2], mat=mat)
        ball("hand", ar * 1.12, hand, parent=a, loc=(0, 0, -al - .045), seg=16, n=6, mat=mat)
        l = J["l%d" % s] = joint("l%d" % s, J["root"], (.10 * s, 0, hip))
        if leg:
            limbm("leg", l, hip - .13, lr, lr * .9, leg, mat=mat)
            ball("boot", (lr * 1.08, lr * 1.62, lr * .92), boot, parent=l, loc=(0, -.035, -hip + lr * .85), seg=16, n=6, mat=mat)
    J["w"] = joint("w", J["a-1"], (0, -.02, -al - .05)); J["o"] = joint("o", J["a1"], (.02, -.09, -al * .8))
    return J


def man_pose(J, kind="swing", rest=-14, off=-28, stoop=0, hover=0):
    """kind: swing 휘두르기 · pole 찌르기 · cast 지팡이 들기 · claw 두 팔 덮치기"""
    r, b, h, w0, hip = J["root"], J["b"], J["h"], J["w0"], J["hip"]
    def pose(a, t):
        s = S(t); z = y = lean = rock = nod = 0; sq = 0; A = rest; O = off; W = {"swing": 62, "pole": 6 - rest, "cast": 6 - rest, "claw": 0}[kind]; L = [0, 0]
        if a == "idle": sq = .022 * s; A += 4 * s; O -= 3 * s; nod = 2.5 * S(t - .15)
        elif a == "walk": L = [30 * s, -30 * s]; z = abs(s) * .035; rock = 4 * s; A += -16 * s; O += 14 * s; nod = 3 * S(2 * t)
        elif a == "atk":
            u, q = min(1, t / .38), max(0, (t - .38) / .62)
            lean = -10 * u * (1 - q) + 26 * sm(q); y = .05 * u - .24 * sm(q); L = [-24 * sm(q), 20 * sm(q)]
            if kind == "swing": A = rest - 150 * u + 122 * ez(q * 2.2) * (1 - max(0, q - .6)); W = 62 + 74 * sm(q)
            elif kind == "pole": A = rest + 34 * u - 100 * sm(q); W = 6 - A + 70 * max(u * .8, sm(q))
            elif kind == "cast": A = rest - 96 * ez(u) * (1 - .55 * q); W = 6 - A + 26 * sm(q); O = off - 62 * ez(u) * (1 - .5 * q); lean *= .5
            else: A = rest - 62 * u + 84 * sm(q); O = off - 62 * u + 84 * sm(q)
            if kind in ("pole", "cast"): pass
        elif a == "hit": lean = -17 * (1 - t * .5); y = .11; A -= 34; O -= 26; nod = -12
        elif a == "die": A -= 60 * t; O -= 50 * t; L = [-14 * t, 10 * t]
        if kind in ("pole", "cast") and a in ("idle", "walk", "hit"): W = 6 - A
        r.location = (0, y, z + hover * (1 + .22 * S(t)) * (1 - t if a == "die" else 1)); r.rotation_euler = (R(lean + stoop * .4), R(rock), 0)
        if a == "die": dead(J, t)
        b.scale = (1 - sq * .5, 1 - sq * .5, 1 + sq); b.rotation_euler = (R(stoop * .6), 0, 0); h.rotation_euler = (R(nod - stoop * .7), R(-rock * .7), 0)
        J["a-1"].rotation_euler = (R(A), R(17), 0); J["w"].rotation_euler = (R(W), R(-15), 0)
        J["a1"].rotation_euler = (R(O), R(-17), 0); J["o"].rotation_euler = (R(-O), R(15), 0)
        for i, k in enumerate((-1, 1)): J["l%d" % k].rotation_euler = (R(L[i]), 0, 0)
        for k, e in J.get("sway", []): J[k].rotation_euler = (R(e * (1 + .5 * S(t - .1)) + (22 if a == "walk" else 0) + lean * .3), 0, 0)
        flick(J, t, 1.6 if a == "atk" else 1)
    return pose


def cape(J, col, col2, L=.52, w=.24):
    c = J["cape"] = joint("cape", J["b"], (0, .13, .30)); J.setdefault("sway", []).append(("cape", 9))
    for i in range(5):
        x = (i - 2) / 2
        lock("cp", [(x * w * .55, 0, .04), (x * w * .8, .07, -L * .4), (x * w * 1.15, .12, -L * .75), (x * w * 1.25, .13, -L - .05 * (i % 2))], [w * .34, w * .42, w * .46, w * .30], .030, col, col2, parent=c, out=(0, -3, -L * .3), seg=10)


def ironguard():
    J = man(STEEL2, STEEL, STEEL, [rgb("#5d6b8c")], STEEL2, mat="metal", w=.26, ar=.074)
    b, h = J["b"], J["h"]
    rings("torso", [(-.08, .19, .165), (.0, .235, .205), (.16, .265, .225), (.28, .24, .20), (.35, .13, .12)], [STEEL2, STEEL, STEEL, STEEL2], parent=b, mat="metal", seg=30)
    rings("belt", [(-.03, .225, .20), (.0, .245, .215), (.035, .24, .21)], rgb("#8a5a36"), parent=b, seg=28)
    plate("crest", star(.075, .03, 4), .02, GOLD, parent=b, loc=(0, -.222, .17), mat="metal", line=.007)
    for s in (-1, 1): ball("pad", (.12, .12, .095), STEEL, parent=J["a%d" % s], loc=(.015 * s, 0, .02), mat="metal", seg=20, n=7)
    rings("helm", [(.0, .195, .18), (.03, .235, .22), (.18, .25, .235), (.32, .235, .22), (.41, .15, .14), (.44, .04, .04)], [STEEL2, STEEL, STEEL, STEEL], parent=h, mat="metal", seg=32)
    rings("visor", [(.155, .254, .240), (.235, .254, .240)], rgb("#1f2540"), parent=h, seg=32, k=1, mat="glow", line=0, top=False, bottom=False)
    lock("nose", [(0, -.248, .36), (0, -.262, .20), (0, -.232, .02)], [.022, .034, .020], .022, GOLD, parent=h, mat="metal", out=(0, 0, .2))
    eyes(h, .10, .195, -.225, .042, "#7ff0ff", False)
    for i in range(3): lock("vent", [(.07 + i * .035, -.224 + i * .012, .105), (.07 + i * .035, -.214 + i * .012, .055)], [.008, .008], .006, rgb("#1f2540"), parent=h, mat="glow", line=0); lock("vent", [(-.07 - i * .035, -.224 + i * .012, .105), (-.07 - i * .035, -.214 + i * .012, .055)], [.008, .008], .006, rgb("#1f2540"), parent=h, mat="glow", line=0)
    J["plume"] = joint("plume", h, (0, .02, .42)); J["sway"] = [("plume", 6)]
    for i in range(6): lock("pl", [(0, .02 * i, 0), (0, .05 + .03 * i, .15 - .012 * i), (0, .16 + .035 * i, .15 - .035 * i), (0, .24 + .03 * i, .04 - .05 * i)], [.035, .062, .055, .006], .045, rgb("#c0304a"), rgb("#ff8a7a"), parent=J["plume"], out=(0, .1, -.2), seg=8)
    shield(J["o"], 1.08, rgb("#3f6fd0"), rgb("#c9d3e8"), "star")
    p = J["w"]
    lock("shaft", [(0, 0, -.42), (0, 0, .1), (0, 0, .66)], [.022, .023, .020], .022, rgb("#8a5a36"), parent=p, out=(0, 1, 0), seg=8)
    plate("tip", [(-.05, .64), (.05, .64), (0, .90)], .018, STEEL, bev=.45, edge=STEEL2, parent=p, mat="metal")
    plate("axe", [(.015, .46), (.08, .42), (.20, .36), (.235, .50), (.20, .64), (.08, .58), (.015, .56)], .016, STEEL, bev=.2, edge=STEEL2, parent=p, mat="metal")
    return J, man_pose(J, "pole", -20, -34)


def knight(kind):
    """화염 기사 · 어둠의 기사"""
    fire = kind == "fire"
    A, B, D = (rgb("#c4342a"), rgb("#ff8152"), rgb("#54202a")) if fire else (rgb("#3a3160"), rgb("#7a6cb4"), rgb("#231c40"))
    J = man(A, B, D, [D, A], A, mat="metal", w=.235, ar=.066)
    b, h = J["b"], J["h"]
    rings("torso", [(-.08, .16, .14), (.0, .195, .17), (.16, .235, .195), (.27, .22, .18), (.35, .12, .11)], [D, A, B, A], parent=b, mat="metal", seg=30)
    rings("belt", [(-.03, .19, .17), (.0, .21, .185), (.035, .20, .18)], D, parent=b, seg=28)
    for i in range(6):
        a = 2 * math.pi * i / 6 + .52; d = V3(math.cos(a), math.sin(a), 0)
        lock("tas", [d * .17 + V3(0, 0, -.01), d * .215 + V3(0, 0, -.08), d * .22 + V3(0, 0, -.16)], [.085, .095, .05], .018, A, B, parent=b, out=(0, 0, -.1), mat="metal")
    plate("gem", [(0, .07), (.045, 0), (0, -.07), (-.045, 0)], .03, rgb("#ffd34a") if fire else rgb("#d06bff"), parent=b, loc=(0, -.192, .17), mat="metal", line=.008)
    for s in (-1, 1):
        ball("pad", (.115, .115, .09), A, parent=J["a%d" % s], loc=(.02 * s, 0, .02), mat="metal", seg=20, n=7)
        horn(J["a%d" % s], [(.05 * s, 0, .06), (.12 * s, .01, .12), (.17 * s, .02, .20)], .036, B, D)
    ball("helm", (.245, .235, .225), lambda v: mix(A, B, max(0, min(1, v.z / .22))), parent=h, loc=(0, -.01, .20), mat="metal", seg=32, n=11)
    rings("jaw", [(.02, .15, .145), (.07, .215, .205), (.13, .245, .235)], [D, A], parent=h, loc=(0, -.012, 0), mat="metal", seg=30)
    ball("dark", (.185, .10, .075), rgb("#1c1426"), parent=h, loc=(0, -.168, .185), mat="glow", seg=24, n=8, line=0)
    for s in (-1, 1):
        lock("eye", [(.045 * s, -.262, .175), (.09 * s, -.260, .195), (.135 * s, -.235, .222)], [.014, .026, .006], .012, rgb("#ffe06a") if fire else rgb("#ff5a8a"), parent=h, mat="glow", out=(0, 0, .2), line=0)
        if not fire:
            lock("wh", [(.17 * s, .0, .28), (.30 * s, .02, .42), (.44 * s, .03, .44), (.50 * s, .03, .34)], [.060, .068, .046, .005], .034, A, D, parent=h, out=(0, 1, .2), mat="metal")
        else: horn(h, [(.18 * s, 0, .30), (.27 * s, .0, .36), (.31 * s, .0, .47)], .040, rgb("#ffd98a"), rgb("#c98420"))
    lock("ridge", [(0, -.235, .30), (0, -.10, .435), (0, .10, .44), (0, .23, .30)], [.020, .030, .030, .014], .022, GOLD if fire else B, parent=h, out=(0, 0, .2), mat="metal")
    if fire: flame(h, (0, .03, .38), .42, .125, "plume", J, 6)
    else: cape(J, rgb("#4a2f86"), rgb("#7f4fc4"), .56, .26)
    shield(J["o"], .92, A if fire else rgb("#4a3f7c"), D, "dia", rgb("#ffd34a") if fire else rgb("#d06bff"))
    J["w"].location = (0, -.02, -.29)
    if fire: sword(J["w"], .66, rgb("#ffb84a"), rgb("#ff6a2a"), D, True); flame(J["w"], (0, .0, .30), .42, .055, "blade", J, 4, seed=4)
    else: sword(J["w"], .74, rgb("#e2a6ff"), rgb("#8a3fd6"), D, True, .062)
    return J, man_pose(J, "swing", -16, -34)


def zombie():
    G, G2 = rgb("#8fbf6a"), rgb("#6f9a58")
    J = man(rgb("#8a5648"), G, G, [rgb("#4d5f86")], rgb("#5b4038"), w=.20, ar=.060)
    b, h = J["b"], J["h"]
    rings("shirt", [(-.10, .185, .155), (-.04, .195, .165), (.12, .20, .165), (.27, .18, .15), (.34, .09, .085)], [rgb("#7a4438"), rgb("#9c604c"), rgb("#a86a54")], parent=b, seg=30, wob=lambda a, k: 1 + .05 * math.sin(a * 9) * (k < .2))
    for i in range(9):
        a = 2 * math.pi * i / 9; d = V3(math.cos(a), math.sin(a) * .85, 0)
        lock("rag", [d * .17 + V3(0, 0, -.07), d * .20 + V3(0, 0, -.13), d * .19 + V3(0, 0, -.19 - .03 * (i % 3))], [.055, .05, .005], .014, rgb("#7a4438"), parent=b, out=(0, 0, -.1))
    plate("patch", [(-.05, -.05), (.05, -.045), (.045, .05), (-.05, .045)], .012, rgb("#e0b060"), parent=b, loc=(.075, -.172, .10), line=.008)
    ball("head", (.265, .245, .245), lambda v: mix(G2, rgb("#b4dc84"), max(0, min(1, v.z / .4 + .45))), parent=h, loc=(0, -.02, .20), seg=32, n=12, mat="skin")
    hc, hc2 = rgb("#4a3550"), rgb("#7a5a80")
    ball("cap", (.275, .255, .235), hc, parent=h, loc=(0, .025, .245), seg=28, n=10, mat="hair", squash=lambda v: V3(v.x, v.y, max(v.z, .02 if v.y < 0 else -.12)))
    q = random.Random(3)
    for i in range(13):
        a = -math.pi * i / 12; x, y = math.cos(a) * .25, math.sin(a) * .235
        lock("hr", [(x * .6, y * .6 + .02, .44), (x * .98, y * .98, .36), (x * 1.05, y * 1.05 - .005, .24 + q.uniform(-.02, .06))], [.06, .062, .005], .028, hc, hc2, parent=h, out=(0, 0, .2), mat="hair", seg=8)
    for s, r_ in ((-1, .068), (1, .054)):  # 짝짝이 눈
        ball("ew", (r_, r_ * .5, r_), rgb("#fffbe8"), parent=h, loc=(.105 * s, -.225, .185), mat="glow", seg=18, n=7, line=.009)
        ball("ep", (r_ * .38, .012, r_ * .42), rgb("#3a2434"), parent=h, loc=(.105 * s + .008 * s, -.225 - r_ * .46, .178), mat="glow", seg=12, n=5, line=0)
        ball("chk", (.04, .012, .022), rgb("#6f9a58"), parent=h, loc=(.17 * s, -.205, .10), mat="glow", seg=10, n=4, line=0)
    lock("mouth", [(-.065, -.243, .085), (0, -.256, .068), (.065, -.243, .088)], [.014, .030, .012], .012, rgb("#5b2238"), parent=h, mat="glow", out=(0, 0, .1), line=0)
    for x in (-.03, .032): lock("tooth", [(x, -.268, .088), (x, -.270, .058)], [.013, .010], .008, BONE, parent=h, mat="glow", line=.004, seg=6)
    for z in (.30, .26): lock("scar", [(.15, -.222, z + .012), (.195, -.196, z - .012)], [.007, .007], .005, rgb("#4d6b40"), parent=h, mat="glow", line=0, seg=6)
    lock("scar2", [(.185, -.205, .325), (.165, -.218, .235)], [.007, .007], .005, rgb("#4d6b40"), parent=h, mat="glow", line=0, seg=6)
    return J, man_pose(J, "claw", -72, -84, 10)


def skull(p, z=.20, k=1.0, glow="#7ff0b0", crackc="#a58e78"):
    ball("skull", (.265 * k, .25 * k, .235 * k), lambda v: mix(BONE2, BONE, max(0, min(1, v.z / .3 + .55))), parent=p, loc=(0, -.02, z + .03 * k), seg=34, n=12)
    rings("jaw", [(z - .20 * k, .105 * k, .085 * k), (z - .17 * k, .135 * k, .11 * k), (z - .08 * k, .15 * k, .13 * k)], [BONE2, BONE], parent=p, loc=(0, -.085 * k, 0), seg=24)
    for s in (-1, 1):
        ball("sock", (.076 * k, .040, .086 * k), rgb("#2b1a34"), parent=p, loc=(.105 * k * s, -.225 * k, z + .015 * k), mat="glow", seg=20, n=8, line=0)
        ball("gl", (.034 * k, .02, .040 * k), rgb(glow), parent=p, loc=(.105 * k * s, -.262 * k, z + .012 * k), mat="glow", seg=14, n=6, line=0)
        ball("gs", (.012 * k, .01, .014 * k), (1, 1, 1), parent=p, loc=(.105 * k * s - .010, -.280 * k, z + .026 * k), mat="glow", seg=8, n=4, line=0)
        lock("nos", [(.016 * k * s, -.268 * k, z - .065 * k), (.026 * k * s, -.262 * k, z - .098 * k)], [.010, .014], .008, rgb("#2b1a34"), parent=p, mat="glow", line=0, seg=6)
    for i in range(5): lock("tt", [((i - 2) * .042 * k, -.205 * k + abs(i - 2) * .010, z - .118 * k), ((i - 2) * .040 * k, -.202 * k + abs(i - 2) * .010, z - .165 * k)], [.006, .006], .005, rgb("#4a3040"), parent=p, mat="glow", line=0, seg=6)
    lock("crk", [(.09 * k, -.215 * k, z + .20 * k), (.12 * k, -.225 * k, z + .155 * k), (.10 * k, -.24 * k, z + .125 * k)], [.006, .008, .004], .005, rgb(crackc), parent=p, mat="glow", line=0, seg=6)


def skeleton():
    J = man(BONE, BONE2, BONE, [BONE, BONE2], BONE, ar=.036, lr=.042, w=.18)
    b, h = J["b"], J["h"]
    lock("spine", [(0, .03, -.08), (0, .05, .1), (0, .03, .34)], [.04, .04, .04], .04, BONE2, parent=b, out=(0, 5, 0))
    for i, (z, r) in enumerate(((.27, .150), (.20, .165), (.13, .155), (.06, .125))):
        for s in (-1, 1): lock("rib", [(0, .06, z + .03), (r * s, .02, z + .01), (r * .75 * s, -.10, z - .02), (.025 * s, -.135, z - .015)], [.018, .022, .021, .014], .018, BONE, parent=b, out=(0, 0, z), seg=8, line=.009)
    lock("stern", [(0, -.14, .28), (0, -.148, .05)], [.022, .014], .016, BONE, parent=b, out=(0, 5, .1), line=.008)
    rings("pel", [(-.10, .12, .10), (-.05, .15, .12), (-.02, .11, .09)], BONE2, parent=b, seg=20)
    for i in range(7):
        a = 2 * math.pi * i / 7 + .2; d = V3(math.cos(a), math.sin(a) * .85, 0)
        lock("cl", [d * .14 + V3(0, 0, -.03), d * .19 + V3(0, 0, -.12), d * .19 + V3(0, 0, -.20 - .03 * (i % 2))], [.075, .08, .01], .016, rgb("#6a4a86"), rgb("#8f6cb0"), parent=b, out=(0, 0, -.1))
    skull(h)
    o = J["o"]
    rings("sh", [(-.02, .19, .19), (.0, .205, .205), (.03, .19, .19), (.05, .10, .10)], [rgb("#7a4e34"), GOLD2, rgb("#a8744a")], parent=o, rot=(90, 0, 0), seg=26)
    ball("boss", .055, GOLD, parent=o, loc=(0, -.05, 0), mat="metal", seg=14, n=5)
    sword(J["w"], .62, STEEL, STEEL2)
    return J, man_pose(J, "swing", -20, -40)


def robe(c, c2, trim, n=11, r0=.30, z0=.03):
    """치마처럼 퍼지는 로브 (다리 없음)"""
    J = man(c, c2, c, None, None, ar=.075, al=.20, w=.18, hip=.40, neck=.32)
    b = J["b"]
    rings("robe", [(z0 - .385, r0 * .93, r0 * .86), (z0 - .40, r0, r0 * .92), (z0 - .36, r0 * 1.02, r0 * .94), (-.18, r0 * .80, r0 * .74), (.05, .185, .165), (.24, .19, .165), (.32, .10, .095)], [mix(c, (0, 0, 0), .6), trim, c, c, mix(c, c2, .4), c2], parent=b, seg=44, wob=lambda a, k: 1 + .055 * math.sin(a * n) * (1 - k) ** 1.2)
    for s in (-1, 1):
        rings("slv", [(-.24, .115, .125), (-.215, .115, .12), (-.10, .085, .085), (.02, .07, .07)], [trim, c2, c], parent=J["a%d" % s], seg=20)
    return J


def cursed():
    P, P2, T = rgb("#4b2f86"), rgb("#7f57c0"), rgb("#ff63b8")
    J = robe(P, P2, T); b, h = J["b"], J["h"]
    ball("face", (.215, .20, .20), rgb("#241a3c"), parent=h, loc=(0, -.02, .16), seg=28, n=10)
    for s in (-1, 1):
        ball("eye", (.040, .02, .050), rgb("#ff7ad0"), parent=h, loc=(.088 * s, -.205, .155), mat="glow", seg=16, n=6, line=0)
        ball("es", (.018, .012, .024), (1, .92, .98), parent=h, loc=(.088 * s, -.222, .158), mat="glow", seg=10, n=4, line=0)
    lock("smile", [(-.05, -.215, .072), (0, -.222, .055), (.05, -.215, .072)], [.006, .012, .006], .006, T, parent=h, mat="glow", out=(0, 0, .2), line=0)
    rings("brim", [(.235, .30, .28), (.25, .44, .42), (.27, .43, .41), (.30, .235, .22)], [P, P2, P], parent=h, seg=40, wob=lambda a, k: 1 + .03 * math.sin(a * 3), rot=(-8, 0, 0))
    rings("bandh", [(.285, .235, .222), (.345, .215, .205)], T, parent=h, seg=32, rot=(-8, 0, 0))
    lock("cone", [(0, .02, .30), (0, .05, .52), (.10, .09, .70), (.26, .10, .70), (.32, .08, .60)], [.215, .145, .085, .05, .012], .20, P, P2, parent=h, out=(0, 3, .5), seg=18)
    ball("pom", .042, T, parent=h, loc=(.33, .08, .575), mat="metal", seg=12, n=5)
    plate("brch", [(0, .05), (.04, 0), (0, -.05), (-.04, 0)], .02, T, parent=b, loc=(0, -.172, .22), mat="metal", line=.007)
    p = J["w"]
    lock("rod", [(0, 0, -.40), (.01, 0, .1), (0, 0, .50)], [.022, .025, .022], .022, rgb("#7a4a50"), parent=p, out=(0, 1, 0), seg=8)
    for s in (-1, 1): lock("cl", [(0, 0, .48), (.09 * s, 0, .55), (.06 * s, 0, .68)], [.02, .022, .004], .018, rgb("#5b3560"), parent=p, out=(0, 1, .5), seg=8)
    orb(p, (0, 0, .60), .075, rgb("#d63ca0"), rgb("#ffb0e8"), J)
    return J, man_pose(J, "cast", -26, -18, 0, .05)


def ancient():
    P, P2 = rgb("#2f55a8"), rgb("#5f93dc")
    J = robe(P, P2, GOLD); b, h = J["b"], J["h"]
    lock("stole", [(0, -.175, .26), (0, -.20, .0), (0, -.285, -.30)], [.055, .06, .085], .02, rgb("#fff0cc"), parent=b, out=(0, 3, 0))
    ball("head", (.225, .21, .215), rgb("#ffd9b8"), parent=h, loc=(0, -.02, .16), seg=30, n=11, mat="skin")
    W1, W2 = rgb("#dfe6f4"), (1, 1, 1)
    ball("nose", (.030, .034, .028), rgb("#ffb99a"), parent=h, loc=(0, -.235, .125), seg=12, n=5, mat="skin", line=.006)
    for s in (-1, 1):
        ball("eye", (.030, .016, .036), rgb("#3fd8f0"), parent=h, loc=(.085 * s, -.208, .175), mat="glow", seg=14, n=5, line=.006)
        ball("es", (.012, .01, .014), (1, 1, 1), parent=h, loc=(.078 * s, -.224, .188), mat="glow", seg=8, n=4, line=0)
        lock("brow", [(.035 * s, -.222, .225), (.10 * s, -.218, .252), (.175 * s, -.16, .225)], [.018, .028, .006], .016, W1, W2, parent=h, out=(0, 0, .1), line=.007)
        for i in range(4): lock("hair", [(.13 * s, .02 + i * .05, .32), (.235 * s, .02 + i * .055, .20), (.245 * s, .02 + i * .05, .0), (.20 * s, .0 + i * .05, -.12)], [.05, .07, .06, .005], .035, W1, W2, parent=h, out=(0, 0, .1), mat="hair", seg=8)
        lock("must", [(.0, -.238, .092), (.07 * s, -.245, .075), (.15 * s, -.215, .02)], [.022, .030, .004], .02, W2, parent=h, out=(0, 0, .1), line=.007)
    ball("back", (.23, .16, .22), W1, parent=h, loc=(0, .09, .17), seg=24, n=9, mat="hair")
    for i in range(5):
        x = (i - 2) * .058
        lock("beard", [(x * .9, -.20, .08), (x * 1.25, -.225, -.04), (x * .9, -.225, -.17), (x * .3, -.215, -.30 + abs(i - 2) * .05)], [.045, .058, .046, .005], .030, W1, W2, parent=h, out=(0, 1, 0), seg=8)
    crown(h, (0, -.01, .30), .185, rgb("#4fd8f0"), 5, .15)
    p = J["w"]
    lock("rod", [(0, 0, -.40), (0, 0, .1), (0, 0, .46)], [.020, .023, .020], .020, GOLD2, parent=p, out=(0, 1, 0), seg=8, mat="metal")
    lock("ringm", [(math.cos(t) * .115, 0, .59 + math.sin(t) * .115) for t in np_lin(0, 2 * math.pi, 15)], [.017, .017, .017], .017, GOLD, parent=p, out=(0, 9, .59), mat="metal", seg=6)
    orb(p, (0, 0, .59), .068, rgb("#38b8e8"), rgb("#c8fbff"), J)
    bk = J["o"]; bk.location = (-.02, -.13, -.19)
    for s in (-1, 1):
        plate("pg", [(0, -.085), (.15 * s, -.075), (.15 * s, .085), (0, .075)], .018, rgb("#fff8e4"), bev=.08, edge=rgb("#7a4a36"), parent=bk, rot=(-18, 0, 14 * s), line=.009)
        for i in range(3): lock("ln", [(.03 * s, -.022 - .01, .045 - i * .035), (.12 * s, -.022 - .03, .05 - i * .035)], [.005, .005], .004, rgb("#7f93c4"), parent=bk, rot=(-18, 0, 0), mat="glow", line=0, seg=5)
    return J, man_pose(J, "cast", -26, -52, 0, .05)


def np_lin(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]


def lich():
    P, P2 = rgb("#3a2670"), rgb("#6d49b4")
    J = robe(P, P2, GOLD, 13, .36, .0); J["root"].scale = (1.34, 1.34, 1.34); b, h = J["b"], J["h"]
    lock("front", [(0, -.17, .26), (0, -.205, .0), (0, -.35, -.38)], [.06, .075, .11], .02, rgb("#1f7a5e"), rgb("#4fd8a0"), parent=b, out=(0, 3, 0))
    cape(J, rgb("#2c1c58"), rgb("#8a3fb8"), .66, .34)
    for s in (-1, 1):
        ball("pad", (.14, .13, .09), P2, parent=J["a%d" % s], loc=(.02 * s, 0, .04), seg=20, n=7)
        for i in range(3): horn(J["a%d" % s], [(.02 * s + .05 * s * i, 0, .09 - .02 * i), (.06 * s + .07 * s * i, 0, .19 - .03 * i), (.08 * s + .10 * s * i, .01, .28 - .05 * i)], .030)
    for i in range(9):
        a = 2 * math.pi * i / 9 + .17; d = V3(math.cos(a), math.sin(a) * .9, 0)
        lock("coll", [d * .12 + V3(0, .02, .28), d * .22 + V3(0, .02, .32), d * .27 + V3(0, .03, .42 if math.sin(a) > -.3 else .34)], [.06, .085, .01], .018, P2, GOLD, parent=b, out=(0, 0, .2))
    skull(h, .22, 1.06, "#6affb0"); crown(h, (0, -.01, .42), .205, rgb("#4fe89a"), 7, .23)
    p = J["w"]
    lock("rod", [(0, 0, -.42), (0, 0, .1), (0, 0, .62)], [.024, .027, .024], .024, GOLD2, parent=p, out=(0, 1, 0), seg=8, mat="metal")
    for i in range(4):
        a = i * math.pi / 2 + .78; d = V3(math.cos(a), math.sin(a), 0)
        lock("cl", [d * .02 + V3(0, 0, .60), d * .13 + V3(0, 0, .70), d * .10 + V3(0, 0, .88)], [.025, .028, .004], .02, GOLD, parent=p, out=(0, 0, .7), seg=8, mat="metal")
    orb(p, (0, 0, .75), .095, rgb("#1f9a62"), rgb("#a8ffd0"), J)
    for i in range(3): flame(J["a1"], (.0, 0, -.25), .24, .055, "ghost", J, 4, ("#1f9a62", "#4fe89a", "#d8ffe8")) if i == 0 else None
    return J, man_pose(J, "cast", -30, -62, 0, .08)


def dragonguard():
    G, G2, Y = rgb("#1f8f88"), rgb("#58d0b4"), rgb("#f2cf6a")
    J = man(G, G2, G2, [G], G2, w=.225, ar=.070, lr=.085)
    b, h = J["b"], J["h"]
    rings("torso", [(-.10, .17, .155), (.0, .205, .18), (.16, .225, .19), (.28, .20, .17), (.36, .11, .105)], [G, G, G2, G], parent=b, seg=30)
    lock("belly", [(0, -.165, .28), (0, -.192, .13), (0, -.182, -.04)], [.10, .14, .11], .03, Y, rgb("#d8a63c"), parent=b, out=(0, 3, .1))
    for z in (.21, .13, .05): lock("sc", [(-.11, -.196, z + .015), (0, -.226, z - .01), (.11, -.196, z + .015)], [.007, .010, .007], .006, rgb("#b57f2a"), parent=b, mat="glow", line=0, seg=6)
    rings("belt", [(-.09, .19, .175), (-.05, .215, .195), (-.02, .205, .185)], rgb("#a8323c"), parent=b, seg=28)
    lock("tab", [(0, -.20, -.05), (0, -.215, -.15), (0, -.205, -.26)], [.07, .075, .02], .016, rgb("#a8323c"), rgb("#e0604a"), parent=b, out=(0, 3, 0))
    for s in (-1, 1): ball("pad", (.115, .115, .08), Y, parent=J["a%d" % s], loc=(.02 * s, 0, .03), mat="metal", seg=20, n=7)
    ball("head", (.215, .205, .195), lambda v: mix(G, G2, max(0, min(1, v.z / .3 + .5))), parent=h, loc=(0, 0, .19), seg=30, n=11)
    rings("snout", [(0, .155, .115), (.10, .125, .095), (.19, .095, .072), (.23, .05, .04)], [G2, G2, G], parent=h, loc=(0, -.13, .145), rot=(90, 0, 0), seg=22)
    lock("lip", [(-.115, -.24, .108), (0, -.362, .098), (.115, -.24, .108)], [.008, .012, .008], .008, rgb("#0f4a50"), parent=h, mat="glow", out=(0, 0, .15), line=0)
    for s in (-1, 1):
        lock("fang", [(.06 * s, -.315, .112), (.062 * s, -.322, .06)], [.014, .003], .012, (1, 1, 1), parent=h, line=.005, seg=6)
        ball("nos", (.012, .008, .010), rgb("#0f4a50"), parent=h, loc=(.032 * s, -.352, .175), mat="glow", seg=8, n=4, line=0)
        ball("eye", (.036, .022, .046), rgb("#ffd34a"), parent=h, loc=(.115 * s, -.175, .235), mat="glow", seg=16, n=6, line=.008)
        ball("pup", (.012, .012, .036), rgb("#2b1a30"), parent=h, loc=(.119 * s, -.194, .235), mat="glow", seg=8, n=5, line=0)
        lock("brow", [(.05 * s, -.20, .275), (.12 * s, -.18, .298), (.18 * s, -.12, .30)], [.012, .022, .008], .014, G, parent=h, out=(0, 0, 0), line=.006)
        horn(h, [(.11 * s, .05, .34), (.17 * s, .10, .46), (.20 * s, .15, .58)], .048, rgb("#ffe9b8"), rgb("#d8a45a"))
        for i in range(3): lock("fin", [(.185 * s, .04, .22 - i * .06), (.27 * s, .08, .24 - i * .075), (.33 * s, .12, .27 - i * .10)], [.035, .035, .004], .012, rgb("#ff7a5c"), rgb("#ffb48a"), parent=h, out=(0, 0, .2))
    t = J["tail"] = joint("tail", b, (0, .13, -.04)); J["sway"] = [("tail", 4)]
    lock("tl", [(0, 0, 0), (0, .20, -.14), (0, .42, -.20), (.0, .60, -.10)], [.10, .085, .055, .006], .09, G, G2, parent=t, out=(5, 0, 0), seg=14)
    for i in range(4): lock("ts", [(0, .10 + i * .11, -.02 - .03 * i), (0, .15 + i * .11, .06 - .035 * i)], [.035, .004], .012, Y, parent=t, out=(5, 0, 0), seg=6)
    p = J["w"]
    lock("shaft", [(0, 0, -.42), (0, 0, .1), (0, 0, .58)], [.023, .024, .022], .023, GOLD2, parent=p, out=(0, 1, 0), seg=8, mat="metal")
    for x in (-1, 0, 1): lock("tr", [(0, 0, .55), (.10 * x, 0, .62), (.105 * x, 0, .84 if x else .92)], [.026, .030, .004], .018, rgb("#4fc8c0"), rgb("#d6fff2"), parent=p, out=(0, 1, .6), seg=8, mat="metal")
    return J, man_pose(J, "pole", -22, -20)


# ───────── 골렘 셋 ─────────
def golem(kind="stone"):
    D, C, M, E = {"stone": (rgb("#8b7f74"), rgb("#d3c6b2"), rgb("#7fb552"), "#ffd34a"), "lava": (rgb("#4a2f36"), rgb("#85575a"), None, "#ffe06a"), "crystal": (rgb("#6a6488"), rgb("#b9b2d2"), None, "#7ff0ff")}[kind]
    J = {"root": joint("root", None, (0, 0, 0))}
    k = 1.32 if kind == "crystal" else 1
    base = J["base"] = joint("base", J["root"], (0, 0, 0)); base.scale = (k, k, k)
    b = J["b"] = joint("b", base, (0, 0, .36))
    torso = boulder("torso", (.40, .31, .37), D, C, 5, b, (0, .02, .24), 34, M)
    h = J["h"] = joint("h", b, (0, -.13, .50))
    head = boulder("head", (.205, .185, .165), D, C, 12, h, (0, -.03, .07), 26, M)
    ball("sock", (.150, .06, .046), rgb("#2b2030"), parent=h, loc=(0, -.160, .085), mat="glow", seg=22, n=7, line=0)
    for s in (-1, 1):
        ball("eye", (.034, .02, .030), rgb(E), parent=h, loc=(.070 * s, -.208, .085), mat="glow", seg=14, n=5, line=0)
        a = J["a%d" % s] = joint("a%d" % s, b, (.42 * s, 0, .40))
        up = boulder("up", (.155, .155, .165), D, C, 20 + s, a, (.02 * s, 0, -.02), 22, M)
        boulder("mid", (.105, .105, .13), D, mix(D, C, .5), 30 + s, a, (.05 * s, -.02, -.20), 18)
        fist = boulder("fist", (.185, .185, .175), D, C, 40 + s, a, (.06 * s, -.05, -.40), 26)
        for i in range(3): boulder("fg", (.050, .055, .06), D, C, 60 + i, a, (.06 * s + (i - 1) * .085, -.19, -.44), 12)
        l = J["l%d" % s] = joint("l%d" % s, base, (.19 * s, 0, .30))
        boulder("leg", (.155, .165, .185), D, C, 50 + s, l, (0, -.02, -.13), 22)
        if kind == "lava":
            crack(up, [(-.06, .08), (0, .0), (-.03, -.09)], .022, rgb("#ff9a2e")); crack(fist, [(.04, .10), (-.02, .02), (.05, -.08)], .022, rgb("#ffb84a"))
        if kind == "crystal":
            A_, B_ = rgb("#4fb0e8"), rgb("#d8f8ff")
            for x, z, rx, ry, hh, rr in ((.02, .08, -8, 22, .34, .068), (.10, .04, -4, 48, .24, .052), (-.05, .08, 12, 4, .24, .050)): crystal(a, (x * s, .02, z), (rx, ry * s, 0), hh, rr, A_, B_)
    lock("mouth", [(-.055, -.196, -.005), (-.02, -.205, .012), (.018, -.205, -.006), (.055, -.196, .010)], [.009, .011, .009], .008, rgb("#2b2030"), parent=h, mat="glow", out=(0, 0, .1), line=0)
    if kind == "stone":
        crack(torso, [(-.16, .22), (-.08, .10), (-.14, -.02), (-.06, -.12)], .014, rgb("#5b5050")); crack(torso, [(.20, .02), (.13, -.08), (.17, -.18)], .012, rgb("#5b5050"))
        crystal(b, (.17, -.24, .26), (78, 0, 20), .15, .065, rgb("#3fa8e0"), rgb("#c8f4ff"))
        lock("sprout", [(-.02, .02, .58), (.03, .01, .68), (.12, -.01, .72)], [.018, .055, .005], .014, rgb("#5cb04a"), rgb("#b9e874"), parent=b, out=(0, 0, -1))
        lock("sprout", [(-.02, .02, .58), (-.07, .01, .67), (-.15, -.01, .69)], [.018, .055, .005], .014, rgb("#5cb04a"), rgb("#b9e874"), parent=b, out=(0, 0, -1))
    if kind == "lava":
        for P in ([(-.20, .25), (-.10, .12), (-.17, -.02), (-.07, -.16)], [(.22, .20), (.12, .08), (.20, -.08), (.12, -.20)], [(.0, .02), (.04, -.12), (-.01, -.24)]): crack(torso, P, .030, rgb("#ff8a2a")); crack(torso, P, .014, rgb("#ffe27a")); crack(torso, P, .028, rgb("#ff8a2a"), back=True)
        flame(b, (0, .06, .54), .46, .17, "top", J, 7)
        for s in (-1, 1): horn(h, [(.13 * s, 0, .17), (.20 * s, 0, .25), (.21 * s, 0, .35)], .042, rgb("#d8a08a"), rgb("#7a4a48"))
    if kind == "crystal":
        A_, B_ = rgb("#4fb0e8"), rgb("#d8f8ff")
        for x, y, z, rx, ry, hh, rr in ((0, .10, .50, 6, 0, .52, .095), (-.15, .10, .48, 8, -20, .40, .075), (.15, .10, .48, 8, 20, .40, .075), (-.25, .10, .42, 8, -40, .28, .058), (.25, .10, .42, 8, 40, .28, .058)): crystal(b, (x, y, z), (rx, ry, 0), hh, rr, A_, B_)
        plate("heart", [(-.075, .06), (0, .105), (.075, .06), (.085, 0), (0, -.125), (-.085, 0)], .05, rgb("#8ff0ff"), bev=.45, edge=rgb("#3f9fe0"), parent=b, loc=(0, -.285, .20), mat="metal", line=.010)
        for P in ([(-.12, .14), (-.20, .22), (-.24, .10)], [(.12, .14), (.21, .20), (.24, .08)], [(0, -.14), (.05, -.20), (.0, -.27)]): crack(torso, P, .018, rgb("#7ff0ff"))
        for s in (-1, 1): crystal(h, (.12 * s, .0, .15), (0, 26 * s, 0), .20, .045, A_, B_)

    def pose(a, t):
        s = S(t); y = z = lean = rock = 0; sq = 0; A = [-6, -6]; L = [0, 0]; nod = 0; spl = 8
        if a == "idle": sq = .018 * s; A = [-6 + 3 * s, -6 - 3 * s]; nod = 2 * S(t - .2)
        elif a == "walk": L = [22 * s, -22 * s]; A = [-20 * s, 20 * s]; rock = 6 * s; z = abs(s) * .03
        elif a == "atk":
            u, q = min(1, t / .42), max(0, (t - .42) / .58)
            A = [-160 * u + 118 * ez(q * 2.4)] * 2; lean = -12 * u * (1 - q) + 26 * sm(q); y = .05 * u - .18 * sm(q); sq = .04 * u * (1 - q) - .08 * sm(q); spl = 8 - 4 * u
        elif a == "hit": lean = -12 * (1 - t * .5); y = .09; A = [-26, -26]; nod = -10
        elif a == "die": A = [30 * t, 30 * t]; spl = 8 + 50 * t
        J["root"].location = (0, y, z); J["root"].rotation_euler = (R(lean), R(rock), 0)
        if a == "die":  # 주저앉아 무너진다
            b.location = (0, -.05 * t, .36 - .20 * t); b.rotation_euler = (R(24 * t), R(9 * t), 0); h.location = (0, -.13 - .14 * t, .50 - .20 * t); nod = 26 * t
            for k_ in (-1, 1): J["l%d" % k_].location = (.19 * k_ * (1 + .8 * t), 0, .30 - .05 * t); J["a%d" % k_].location = (.42 * k_ * (1 + .2 * t), 0, .40 - .12 * t)
        else:
            b.location = (0, 0, .36); b.rotation_euler = (0, 0, 0); h.location = (0, -.13, .50)
            for k_ in (-1, 1): J["l%d" % k_].location = (.19 * k_, 0, .30); J["a%d" % k_].location = (.42 * k_, 0, .40)
        b.scale = (1 - sq * .5, 1 - sq * .5, 1 + sq); h.rotation_euler = (R(nod), 0, 0)
        for i, k_ in enumerate((-1, 1)):
            J["a%d" % k_].rotation_euler = (R(A[i]), R(-spl * k_), 0); J["l%d" % k_].rotation_euler = (R(L[i]), 0, 0)
        flick(J, t)
    return J, pose


# ───────── 날개 달린 것 ─────────
def bat(fire=False):
    A, B, M, M2 = (rgb("#6a3bb0"), rgb("#b48cf0"), rgb("#8a5ad0"), rgb("#d8a8ff")) if not fire else (rgb("#7a2430"), rgb("#d8503a"), rgb("#e8622e"), rgb("#ffc85a"))
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0, .78))
    fz = lambda v: v * (1 + .035 * math.sin(math.atan2(v.z, v.x) * 13) * (abs(v.y) < .2))
    ball("body", (.265, .245, .255), lambda v: mix(A, B, max(0, min(1, v.z / .4 + .45))), parent=b, seg=40, n=13, squash=fz)
    ball("tummy", (.165, .06, .15), rgb("#efdcff") if not fire else rgb("#ffcf9a"), parent=b, loc=(0, -.205, -.085), seg=22, n=8, line=0)
    eyes(b, .098, .055, -.232, .062, "#b01f4a" if not fire else "#fff08a", True)
    if fire: eyes(b, .098, .050, -.262, .024, "#5b1a20", False)
    lock("mouth", [(-.06, -.250, -.045), (0, -.266, -.068), (.06, -.250, -.045)], [.012, .024, .012], .010, rgb("#5b1a38"), parent=b, mat="glow", out=(0, 0, .2), line=0)
    for s in (-1, 1):
        lock("fang", [(.034 * s, -.272, -.045), (.034 * s, -.274, -.088)], [.012, .002], .010, (1, 1, 1), parent=b, line=.004, seg=6)
        lock("ear", [(.12 * s, 0, .18), (.18 * s, .01, .34), (.20 * s, .02, .48)], [.085, .070, .005], .035, A, B, parent=b, out=(0, 1, .2))
        lock("earin", [(.125 * s, -.034, .21), (.172 * s, -.025, .33), (.19 * s, -.012, .42)], [.045, .038, .004], .010, rgb("#ffb3d2") if not fire else rgb("#ffb35a"), parent=b, out=(0, 1, .2), line=0)
        w = J["w%d" % s] = joint("w%d" % s, b, (.20 * s, .04, .03))
        wing(w, s, .82, M, M2, A)
        lock("foot", [(.07 * s, -.03, -.22), (.075 * s, -.06, -.29), (.08 * s, -.11, -.30)], [.022, .026, .006], .02, rgb("#5b3a58"), parent=b, out=(0, 1, 0), seg=8)
        if not fire: ball("chk", (.036, .012, .020), rgb("#ff8fc0"), parent=b, loc=(.185 * s, -.185, -.02), mat="glow", seg=10, n=4, line=0)
    if fire:
        flame(b, (0, .04, .20), .30, .11, "hair", J, 6)
        t = J["tail"] = joint("tail", b, (0, .16, -.14)); flame(t, (0, .06, -.04), .34, .075, "tl", J, 5, seed=5); J["~tl"].rotation_euler = (R(-118), 0, 0)
    else:
        for i in range(5): lock("tuft", [((i - 2) * .04, -.10, .24), ((i - 2) * .06, -.13, .31), ((i - 2) * .085, -.12, .35 - abs(i - 2) * .02)], [.028, .026, .003], .018, B, parent=b, out=(0, 1, .2), seg=6)

    def pose(a, t):
        fl = 34 * S(t) + 8; y = 0; z = -.05 * S(t + .2); p = 0; roll = 0
        if a == "walk": fl = 44 * S(t) + 6; p = 14; z *= 1.4
        elif a == "atk":
            u, q = min(1, t / .35), max(0, (t - .35) / .65)
            y = .12 * u * (1 - q) - .46 * sm(q); z = .16 * u * (1 - q) - .26 * sm(q); p = -20 * u * (1 - q) + 34 * sm(q); fl = 52 * u * (1 - q) - 30 * sm(q)
        elif a == "hit": p = -26 * (1 - t * .5); y = .13; fl = 58
        elif a == "die": z = -.56 * t ** 1.6; roll = 150 * t; fl = 46 + 20 * t; y = .05 * t
        J["root"].location = (0, y, z)
        b.rotation_euler = (R(p), R(roll), 0)
        for k in (-1, 1): J["w%d" % k].rotation_euler = (0, R(-fl * k), R(20 * k))
        flick(J, t)
    return J, pose


def dragon(big=False):
    """새끼 드래곤 · 고대룡"""
    A, B, C, M, M2 = (rgb("#d84a68"), rgb("#ff9a9a"), rgb("#ffe9c0"), rgb("#ffb04a"), rgb("#ffe08a")) if not big else (rgb("#d8922a"), rgb("#ffe07a"), rgb("#fff3cc"), rgb("#1f9a98"), rgb("#8ff0d8"))
    J = {"root": joint("root", None, (0, 0, 0))}
    base = J["base"] = joint("base", J["root"], (0, 0, 0)); k = 1.42 if big else 1; base.scale = (k, k, k)
    b = J["b"] = joint("b", base, (0, .04, .36))
    skin = lambda v: mix(A, B, max(0, min(1, v.z / .4 + .5)))
    ball("body", (.235, .29, .245), skin, parent=b, seg=32, n=12)
    lock("belly", [(0, -.21, .13), (0, -.275, -.02), (0, -.17, -.19)], [.12, .155, .12], .04, C, parent=b, out=(0, 0, .02))
    for i, z in enumerate((.08, .01, -.06, -.12)): lock("bl", [(-.10, -.245 + i * .012, z), (0, -.305 + i * .016 + (.02 if i == 3 else 0), z - .012), (.10, -.245 + i * .012, z)], [.005, .009, .005], .006, mix(C, A, .35), parent=b, mat="glow", out=(0, 0, z), line=0, seg=6)
    n = J["n"] = joint("n", b, (0, -.12, .16))
    rings("neck", [(-.06, .16, .16), (.08, .125, .125), (.20, .115, .115)], [A, mix(A, B, .5)], parent=n, seg=24)
    h = J["h"] = joint("h", n, (0, -.05, .22))
    ball("head", (.225, .215, .195), skin, parent=h, loc=(0, 0, .10), seg=32, n=12)
    rings("snout", [(0, .150, .105), (.09, .125, .088), (.16, .095, .066), (.19, .05, .035)], [B, B, B], parent=h, loc=(0, -.14, .055), rot=(90, 0, 0), seg=22)
    jaw = J["jaw"] = joint("jaw", h, (0, -.12, .01))
    rings("jw", [(0, .125, .045), (.10, .100, .036), (.16, .05, .022)], C, parent=jaw, rot=(90, 0, 0), seg=18)
    ball("tongue", (.05, .08, .014), rgb("#e0506a"), parent=jaw, loc=(0, -.08, .035), seg=12, n=4, line=0, mat="glow")
    for s in (-1, 1):
        ball("nos", (.013, .008, .011), rgb("#7a2a3a"), parent=h, loc=(.035 * s, -.330, .082), mat="glow", seg=8, n=4, line=0)
        lock("fang", [(.066 * s, -.285, .018), (.068 * s, -.29, -.028)], [.014, .003], .012, (1, 1, 1), parent=h, line=.005, seg=6)
        if big:
            ball("eye", (.034, .02, .050), rgb("#3ff0d0"), parent=h, loc=(.118 * s, -.182, .145), mat="glow", seg=16, n=6, line=.008)
            ball("pup", (.011, .012, .040), rgb("#1c2a3a"), parent=h, loc=(.122 * s, -.200, .145), mat="glow", seg=8, n=5, line=0)
            lock("brow", [(.045 * s, -.212, .185), (.12 * s, -.195, .215), (.19 * s, -.12, .22)], [.014, .028, .008], .016, A, parent=h, out=(0, 0, 0), line=.007)
            horn(h, [(.10 * s, .07, .24), (.17 * s, .15, .36), (.19 * s, .28, .44), (.15 * s, .40, .42)], .060, rgb("#fff6dc"), rgb("#c98a4a"))
            horn(h, [(.18 * s, .05, .12), (.27 * s, .11, .15), (.32 * s, .19, .22)], .036, rgb("#fff6dc"), rgb("#c98a4a"))
            lock("whisk", [(.10 * s, -.28, .05), (.20 * s, -.33, .02), (.28 * s, -.30, .10), (.33 * s, -.24, .06)], [.012, .012, .009, .002], .010, M, parent=h, out=(0, 0, 0), seg=6, line=.005)
        else:
            horn(h, [(.10 * s, .03, .25), (.13 * s, .06, .34), (.13 * s, .08, .42)], .042, rgb("#fff0c8"), rgb("#e8a45a"))
            ball("chk", (.038, .014, .022), rgb("#ff6a80"), parent=h, loc=(.17 * s, -.165, .045), mat="glow", seg=10, n=4, line=0)
        lock("earf", [(.19 * s, .03, .14), (.28 * s, .06, .18), (.34 * s, .10, .26)], [.045, .050, .005], .014, M, M2, parent=h, out=(0, 0, .1))
        w = J["w%d" % s] = joint("w%d" % s, b, (.13 * s, .10, .17))
        wing(w, s, 1.12 if big else .62, M, M2, A)
        for nm, y in (("f", -.15), ("k", .17)):
            l = J["%s%d" % (nm, s)] = joint(nm, base, (.155 * s, .04 + y, .25))
            ball("th", (.085, .11, .12), skin, parent=l, loc=(0, 0, 0), seg=18, n=7)
            limbm("lg", l, .13, .065, .058, [A])
            ball("ft", (.075, .10, .05), B, parent=l, loc=(0, -.03, -.20), seg=14, n=5)
            for i in range(3): lock("cl", [((i - 1) * .040, -.10, -.205), ((i - 1) * .042, -.145, -.225)], [.014, .003], .012, BONE, parent=l, out=(0, 0, 0), seg=6, line=.005)
    if not big: eyes(h, .105, .125, -.190, .060, "#7a2a20")
    t = J["t"] = joint("t", b, (0, .22, -.06))
    lock("tail", [(0, -.05, 0), (0, .16, -.10), (0, .36, -.10), (0, .50, .06), (0, .52, .22)], [.125, .105, .075, .045, .012], .11, A, B, parent=t, out=(5, 0, 0), seg=14)
    lock("tt", [(0, .52, .17), (0, .56, .27), (0, .51, .40)], [.03, .085, .005], .016, M, M2, parent=t, out=(5, 0, 0))
    for y, z, q, p in [(-.04, .0, 0, h)] and [(.10, .26, .09, h), (.17, .16, .08, h)]: lock("sp", [(0, y - .03, z - .02), (0, y + .06, z + q)], [.045, .004], .014, M, M2, parent=p, out=(5, 0, 0), seg=6)
    for y, z in ((-.02, .235), (.10, .23), (.20, .17)): lock("sp", [(0, y, z - .02), (0, y + .07, z + .10)], [.055, .004], .016, M, M2, parent=b, out=(5, 0, 0), seg=6)
    if big:
        for i in range(7):
            a = 2 * math.pi * i / 7 - math.pi / 2; d = V3(math.cos(a), math.sin(a), 0)
            plate("cl", [(0, .06), (.05, 0), (0, -.07), (-.05, 0)], .016, GOLD, parent=n, loc=d * .15 + V3(0, 0, .02), rot=(0, 0, math.degrees(a) + 90), mat="metal", line=.007)
        ball("jew", .055, rgb("#3ff0d0"), parent=n, loc=(0, -.17, -.03), mat="metal", seg=16, n=6)

    def pose(a, t_):
        s = S(t_); y = z = p = nk = hd = 0; jw = 5; tl = 0; F = [0] * 4; fl = 6 + 5 * S(t_ - .1)
        if a == "idle": z = .006 * s; hd = 2.5 * s; tl = 7 * S(t_ - .2)
        elif a == "walk": F = [26 * s, -26 * s, -26 * s, 26 * s]; z = .03 * abs(s); fl = 18 * S(t_); tl = 8 * s; hd = 3 * S(2 * t_)
        elif a == "atk":  # 몸을 젖혔다가 앞으로 내뿜는다
            u, q = min(1, t_ / .4), max(0, (t_ - .4) / .6)
            p = 10 * u * (1 - q) * -1 + 8 * sm(q); y = .08 * u * (1 - q) - .24 * sm(q); nk = -26 * u * (1 - q) + 34 * sm(q); jw = 5 + 34 * sm(q * 1.1); fl = 42 * u * (1 - q) - 14 * sm(q); hd = -8 * sm(q)
        elif a == "hit": p = -9 * (1 - t_ * .5); y = .10; hd = -16; jw = 24; fl = 40
        elif a == "die": F = [-24 * t_, -16 * t_, 20 * t_, 26 * t_]; jw = 14; nk = 20 * t_; fl = -24 * t_
        J["root"].location = (0, y, z + (.20 * k * t_ if a == "die" else 0)); J["root"].rotation_euler = (R(p), R(84 * t_ ** 1.3) if a == "die" else 0, 0)
        n.rotation_euler = (R(nk), 0, 0); h.rotation_euler = (R(hd - nk * .6), 0, 0); jaw.rotation_euler = (R(jw), 0, 0); t.rotation_euler = (0, 0, R(tl))
        for e, v in zip(("f-1", "f1", "k-1", "k1"), F): J[e].rotation_euler = (R(v), 0, 0)
        for e in (-1, 1): J["w%d" % e].rotation_euler = (0, R(-(fl + 12) * e), R(26 * e))
    return J, pose


# ───────── 나머지 ─────────
def bug():
    """광산 벌레: 푸른 수정 등딱지"""
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, .08, .27))
    A, B = rgb("#2f7fc0"), rgb("#8fdcf4")
    ball("under", (.27, .33, .13), rgb("#7a5442"), parent=b, loc=(0, 0, -.05), seg=26, n=9)
    ball("shell", (.315, .37, .29), lambda v: mix(A, B, max(0, min(1, v.z / .3))) if abs(v.x) > .016 else rgb("#1d4a7a"), parent=b, loc=(0, .02, .0), seg=48, n=15, mat="metal", squash=lambda v: V3(v.x, v.y, max(v.z, -.05)))
    for x, y, z, rx, ry, hh, r in ((0, .04, .27, 6, 0, .24, .060), (-.13, .0, .24, 0, -24, .20, .050), (.13, .0, .24, 0, 24, .20, .050), (-.07, .20, .22, -24, -12, .17, .044), (.08, .20, .22, -24, 14, .17, .044)): crystal(b, (x, y, z), (rx, ry, 0), hh, r, rgb("#4fa8e8"), rgb("#e0faff"))
    h = J["h"] = joint("h", b, (0, -.32, .02))
    T, T2 = rgb("#e0a052"), rgb("#ffd890")
    ball("head", (.185, .16, .165), lambda v: mix(T, T2, max(0, min(1, v.z / .25 + .4))), parent=h, loc=(0, -.03, .03), seg=28, n=10)
    eyes(h, .085, .055, -.165, .058, "#2b2a50")
    for s in (-1, 1):
        ball("chk", (.030, .012, .018), rgb("#ff9f8f"), parent=h, loc=(.135 * s, -.145, -.012), mat="glow", seg=10, n=4, line=0)
        lock("mand", [(.05 * s, -.165, -.05), (.10 * s, -.235, -.06), (.035 * s, -.285, -.07)], [.028, .026, .004], .02, BONE, BONE2, parent=h, out=(0, 0, 5), seg=8)
        e = J["an%d" % s] = joint("an", h, (.07 * s, -.05, .17))
        lock("ant", [(0, 0, 0), (.03 * s, -.05, .13), (.10 * s, -.10, .19)], [.013, .012, .011], .012, rgb("#8a5a36"), parent=e, out=(0, 1, 0), seg=6)
        ball("tipb", .034, rgb("#ffb84a"), parent=e, loc=(.105 * s, -.105, .20), seg=12, n=5, mat="metal")
        for i, y in enumerate((-.17, .02, .20)):
            l = J["l%d%d" % (i, s)] = joint("l", b, (.20 * s, y, -.07))
            lock("leg", [(0, 0, 0), (.13 * s, -.01, .06), (.20 * s, -.03, -.17)], [.034, .032, .014], .03, rgb("#8a5a3c"), rgb("#5b3a30"), parent=l, out=(0, 0, -9), seg=8)

    def pose(a, t):
        s = S(t); y = z = p = nod = 0; an = 6 * S(t - .2); g = 0; roll = 0
        if a == "idle": z = .008 * s; nod = 3 * s
        elif a == "walk": g = 20; z = .015 * abs(S(2 * t)); nod = 4 * S(2 * t); an = 12 * S(2 * t)
        elif a == "atk":
            u, q = min(1, t / .35), max(0, (t - .35) / .65)
            y = .14 * u * (1 - q) - .42 * sm(q); p = 8 * u * (1 - q) - 14 * sm(q); nod = 16 * u * (1 - q) - 18 * sm(q); an = -30 * sm(q); g = 14 * sm(q)
        elif a == "hit": p = -12 * (1 - t * .5); y = .11; nod = -16; an = 30
        elif a == "die": roll = 176 * ez(t * 1.15); z = .26 * sm(t) + .10 * t; an = 30 * t; g = 8
        J["root"].location = (0, y, z)
        b.rotation_euler = (R(p), R(roll), 0); h.rotation_euler = (R(nod), 0, 0)
        for k in (-1, 1):
            J["an%d" % k].rotation_euler = (R(an), R(an * .4 * k), 0)
            for i in range(3): J["l%d%d" % (i, k)].rotation_euler = (0, R(-abs(g) * .5 * max(0, S(t + i * .33 + (k > 0) * .5)) * k), R(g * S(t + i * .33 + (k > 0) * .5 + .25)))
    return J, pose


def ghost():
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0, .22))
    A, B = rgb("#a9b8f0"), rgb("#ffffff")
    J["hem"] = joint("hem", b, (0, 0, .30))
    rings("sheet", [(-.30, .30, .27), (-.24, .295, .265), (-.05, .285, .26), (.20, .285, .265), (.42, .235, .22), (.54, .12, .11), (.565, .02, .02)], lambda v: mix(A, B, max(0, min(1, (v.z + .30) / .55))), parent=J["hem"], seg=56, wob=lambda a, k: 1 + .10 * math.sin(a * 7) * max(0, 1 - k * 2.2), mat="skin")
    f = J["f"] = joint("f", J["hem"], (0, 0, .20))
    eyes(f, .098, .045, -.262, .062, "#4a3a86")
    ball("mth", (.046, .02, .056), rgb("#6a3a78"), parent=f, loc=(0, -.272, -.075), mat="glow", seg=16, n=6, line=0)
    ball("tng", (.028, .014, .020), rgb("#ff8fb0"), parent=f, loc=(0, -.286, -.105), mat="glow", seg=12, n=4, line=0)
    for s in (-1, 1):
        ball("chk", (.042, .012, .024), rgb("#ffb0d0"), parent=f, loc=(.185 * s, -.215, -.030), mat="glow", seg=10, n=4, line=0)
        a = J["a%d" % s] = joint("a", J["hem"], (.25 * s, -.03, .12))
        lock("arm", [(0, 0, 0), (.12 * s, -.05, .0), (.21 * s, -.08, .05)], [.07, .062, .03], .055, B, parent=a, out=(0, 0, -9), mat="skin")
    # 머리 위 푸른 도깨비불
    flame(J["hem"], (.0, .02, .56), .22, .055, "wisp", J, 5, ("#5a8aff", "#8fd0ff", "#eaffff"))

    def pose(a, t):
        s = S(t); y = 0; z = .10 + .05 * s; p = 0; arm = 8 * s; q = .02 * s; x = 0
        if a == "walk": p = 14; z = .12 + .05 * s; arm = 20 * s
        elif a == "atk":
            u, w = min(1, t / .38), max(0, (t - .38) / .62)
            p = -18 * u * (1 - w) + 34 * sm(w); y = .10 * u * (1 - w) - .44 * sm(w); z = .10 + .14 * u * (1 - w); arm = 58 * u - 20 * sm(w); q = .10 * u * (1 - w)
        elif a == "hit": p = -20 * (1 - t * .5); y = .12; arm = 50; q = -.08
        elif a == "die": z = .10 + .30 * t; q = -.62 * t; arm = 60 * t; x = 8 * S(t * 2)
        J["root"].location = (0, y, z); J["hem"].rotation_euler = (R(p), R(x), 0)
        J["hem"].scale = (1 - q * .4, 1 - q * .4, max(.2, 1 + q)) if a != "die" else (1 + q * 1.1, 1 + q * 1.1, 1 + t * .25)
        for k in (-1, 1): J["a%d" % k].rotation_euler = (0, R(-arm * k), 0)
        flick(J, t)
    return J, pose


def fireslime():
    """불꽃 슬라임: 숯 받침 위 말랑한 불"""
    J = {"root": joint("root", None, (0, 0, 0))}
    b = J["b"] = joint("b", J["root"], (0, 0, 0))
    q = random.Random(4)
    for i in range(9):
        a = 2 * math.pi * i / 9; r = boulder("coal", (.15, .13, .10), rgb("#4a2c30"), rgb("#7a4a44"), i + 3, b, (math.cos(a) * .36, math.sin(a) * .33, .09), 16)
        if i % 2 == 0: crack(r, [(-.06, .03), (0, -.01), (.05, .03)], .014, rgb("#ffb84a"))
    c0, c1, c2 = rgb("#ff5a1e"), rgb("#ff9a2e"), rgb("#ffe06a")
    ball("core", (.40, .37, .38), lambda v: mix(c0, mix(c1, c2, max(0, min(1, .5 - v.z / .4))), max(0, min(1, .75 - v.z / .8))), parent=b, loc=(0, 0, .34), mat="glow", seg=36, n=13, line=.015)
    ball("belly", (.25, .10, .22), rgb("#ffe894"), parent=b, loc=(0, -.30, .26), mat="glow", seg=24, n=9, line=0)
    f = flame(b, (0, .03, .46), .66, .27, "top", J, 8)
    for s in (-1, 1):
        e = flame(b, (.36 * s, .0, .26), .34, .09, "sd%d" % s, J, 5, seed=3 + s); e.rotation_euler = (0, R(28 * s), 0)
        lock("brow", [(.065 * s, -.392, .465), (.13 * s, -.385, .495), (.20 * s, -.35, .515)], [.012, .020, .006], .012, rgb("#8a2418"), parent=b, mat="glow", out=(0, 0, .3), line=0)
    eyes(b, .13, .395, -.375, .062, "#6a1a18")
    lock("mouth", [(-.07, -.405, .285), (0, -.415, .255), (.07, -.405, .285)], [.012, .030, .012], .012, rgb("#8a2418"), parent=b, mat="glow", out=(0, 0, .3), line=0)
    for s in (-1, 1): lock("fg", [(.035 * s, -.425, .285), (.035 * s, -.428, .250)], [.013, .003], .010, (1, 1, .92), parent=b, mat="glow", line=0, seg=6)
    base = slime_pose(J)
    return J, base


def slime_pose(J):
    def pose(a, t):
        q = z = y = lean = 0
        if a == "idle": q = .045 * S(t)
        elif a == "walk": z = max(0, S(t)) * .20; q = .13 * S(t) if S(t) > 0 else .20 * S(t); lean = -8 * S(t + .25)
        elif a == "atk":
            u, w = min(1, t / .35), max(0, (t - .35) / .65)
            q = -.24 * sm(u) if t < .35 else .26 * sm(w); z = .30 * sm(w); y = .06 * (1 - w) - .38 * sm(w); lean = 20 * sm(w)
        elif a == "hit": q = -.22 * (1 - t); y = .12; lean = -15 * (1 - t * .5)
        elif a == "die": q = -.70 * t ** .7
        J["b"].scale = (1 - q * .6, 1 - q * .6, max(.1, 1 + q)); J["root"].location = (0, y, z); J["b"].rotation_euler = (R(lean), 0, 0)
        flick(J, t, 1.6)
    return pose


def ifrit():
    """이프리트: 불로 된 아랫몸, 우람한 붉은 상체, 뿔과 금팔찌"""
    A, B, D = rgb("#b8321f"), rgb("#ff7a42"), rgb("#6a1c20")
    k = 1.32
    J = {"root": joint("root", None, (0, 0, 0)), "w0": 0, "hip": 0}
    base = J["base"] = joint("base", J["root"], (0, 0, 0)); base.scale = (k, k, k)
    b = J["b"] = joint("b", base, (0, 0, .50))
    f = flame(b, (0, 0, .02), .56, .235, "skirt", J, 9); f.rotation_euler = (R(180), 0, 0)
    sk = lambda v: mix(A, B, max(0, min(1, v.z / .5 + .35)))
    rings("waist", [(-.04, .15, .13), (.06, .165, .14), (.18, .22, .17), (.34, .285, .20), (.46, .20, .15)], sk, parent=b, seg=32)
    for s in (-1, 1):
        ball("pec", (.125, .07, .095), sk, parent=b, loc=(.105 * s, -.155, .33), seg=20, n=8, line=.008)
        for i in range(2): ball("abs", (.052, .03, .038), B, parent=b, loc=(.052 * s, -.150 + i * .006, .185 - i * .075), seg=12, n=5, line=.005)
    rings("belt", [(-.05, .165, .145), (-.01, .195, .17), (.03, .185, .16)], [GOLD2, GOLD], parent=b, seg=30, mat="metal")
    plate("bk", [(0, .06), (.05, 0), (0, -.07), (-.05, 0)], .03, rgb("#ff5a3c"), parent=b, loc=(0, -.175, -.01), mat="metal", line=.008)
    h = J["h"] = joint("h", b, (0, -.05, .48))
    ball("head", (.205, .195, .195), sk, parent=h, loc=(0, -.02, .13), seg=32, n=12)
    rings("chin", [(-.075, .06, .06), (-.03, .125, .115), (.05, .17, .16)], [A, A], parent=h, loc=(0, -.05, .03), seg=22)
    lock("beard", [(0, -.13, -.03), (0, -.17, -.11), (0, -.15, -.21)], [.06, .05, .004], .04, rgb("#ffb03a"), rgb("#ffe890"), parent=h, mat="glow", out=(0, 1, 0))
    ball("mth", (.090, .03, .044), rgb("#4a1018"), parent=h, loc=(0, -.198, .045), mat="glow", seg=18, n=7, line=0)
    for s in (-1, 1):
        lock("fgu", [(.045 * s, -.228, .080), (.046 * s, -.232, .035)], [.015, .003], .012, (1, 1, 1), parent=h, line=.004, seg=6); lock("fgd", [(.070 * s, -.215, .008), (.071 * s, -.224, .062)], [.016, .003], .012, (1, 1, 1), parent=h, line=.004, seg=6)
        lock("eye", [(.035 * s, -.212, .142), (.085 * s, -.208, .162), (.135 * s, -.175, .186)], [.014, .030, .006], .014, rgb("#fff08a"), parent=h, mat="glow", out=(0, 0, .1), line=.006)
        lock("brow", [(.025 * s, -.222, .185), (.09 * s, -.215, .215), (.165 * s, -.15, .235)], [.020, .032, .008], .020, D, parent=h, out=(0, 0, 0), line=.006)
        horn(h, [(.15 * s, .0, .22), (.29 * s, .0, .27), (.37 * s, -.03, .40), (.32 * s, -.07, .53)], .062, rgb("#ffe9c0"), rgb("#a8623a"))
        lock("ear", [(.19 * s, .0, .12), (.28 * s, .03, .13), (.35 * s, .05, .18)], [.045, .036, .004], .02, A, B, parent=h, out=(0, 0, 0))
        a = J["a%d" % s] = joint("a", b, (.31 * s, 0, .37))
        ball("sh", (.135, .13, .125), sk, parent=a, loc=(.02 * s, 0, 0), seg=22, n=8)
        limbm("up", a, .20, .095, .078, [A])
        fo = J["fo%d" % s] = joint("fo", a, (.02 * s, 0, -.24))
        rings("fore", [(.04, .07, .07), (-.06, .105, .10), (-.17, .085, .08)], [A, B], parent=fo, seg=20)
        rings("band", [(-.13, .10, .095), (-.09, .115, .11), (-.05, .112, .107)], [GOLD2, GOLD], parent=fo, seg=24, mat="metal")
        ball("fist", (.095, .10, .09), B, parent=fo, loc=(0, -.01, -.22), seg=18, n=7)
        flame(fo, (0, -.01, -.20), .30, .10, "fist%d" % s, J, 6, seed=6 + s)
    flame(h, (0, .03, .26), .46, .16, "hair", J, 7, seed=9)

    def pose(a, t):
        s = S(t); y = 0; z = .03 * s; p = 0; A_ = [-24, -24]; Fo = [-62, -62]; spl = 26; nod = 2 * s; tw = 0
        if a == "idle": A_ = [-24 + 4 * s, -24 - 4 * s]
        elif a == "walk": p = 9; A_ = [-24 + 16 * s, -24 - 16 * s]
        elif a == "atk":
            u, q = min(1, t / .42), max(0, (t - .42) / .58)
            A_ = [-24 - 130 * u + 96 * ez(q * 2.2)] * 2; Fo = [-62 + 20 * sm(q)] * 2; p = -14 * u * (1 - q) + 26 * sm(q); y = .08 * u * (1 - q) - .24 * sm(q); z = .10 * u * (1 - q); spl = 26 + 14 * u * (1 - q); nod = -12 * u * (1 - q) + 8 * sm(q)
        elif a == "hit": p = -14 * (1 - t * .5); y = .10; A_ = [-50, -50]; spl = 40; nod = -12
        elif a == "die": p = 34 * t; z = -.32 * t; A_ = [-24 + 20 * t] * 2; Fo = [-62 + 40 * t] * 2; nod = 24 * t
        J["root"].location = (0, y, z); b.rotation_euler = (R(p), 0, 0); h.rotation_euler = (R(nod - p * .4), 0, 0)
        for i, e in enumerate((-1, 1)): J["a%d" % e].rotation_euler = (R(A_[i]), R(-spl * e), 0); J["fo%d" % e].rotation_euler = (R(Fo[i]), R(8 * e), 0)
        flick(J, t, 1.5)
        for e in (-1, 1): J["~fist%d" % e].rotation_euler = (R(-(A_[0] + Fo[0]) - p), 0, 0)
        if a == "die":
            g = 1 - .8 * t; J["~skirt"].scale = (1 + .5 * t, 1 + .5 * t, g); J["~hair"].scale = (g, g, g)
    return J, pose


mobs.MOBS.update({
    "bat": (bat, 1.0), "bug": (bug, 1.0), "ironguard": (ironguard, 1.0), "golem": (golem, 1.0),
    "zombie": (zombie, 1.0), "skeleton": (skeleton, 1.0), "ghost": (ghost, 1.0), "cursed": (cursed, 1.0),
    "fireslime": (fireslime, 1.0), "firebat": (lambda: bat(True), 1.0), "fireknight": (lambda: knight("fire"), 1.0), "lavagolem": (lambda: golem("lava"), 1.0),
    "babydragon": (dragon, 1.0), "dragonguard": (dragonguard, 1.0), "ancient": (ancient, 1.0), "darkknight": (lambda: knight("dark"), 1.0),
    "crystalgolem": (lambda: golem("crystal"), 2.6), "lich": (lich, 2.6), "ifrit": (ifrit, 2.6), "elderdragon": (lambda: dragon(True), 2.6),
})

if __name__ == "__main__":
    mobs.main(sys.argv[sys.argv.index("--") + 1:])
