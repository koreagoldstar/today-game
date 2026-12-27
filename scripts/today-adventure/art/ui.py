"""창틀 · 단추 · 칸 · 아이콘. 캐릭터와 같은 재질 · 같은 빛으로 구워 한 게임처럼 보이게 한다.
blender -P ui.py -- frames | icons"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from hero import *
import kit
os.makedirs(os.path.join(OUT, "ui"), exist_ok=True)
G, GD, GL = rgb("#ffcf52"), rgb("#b9762a"), rgb("#fff0b8")
WD, WL, WM = rgb("#5a3826"), rgb("#a86f45"), rgb("#7d5034")
ST, SD, SL = rgb("#c9d6e6"), rgb("#7f93b0"), rgb("#f2f7fc")
V = lambda *a: Vector(a)


def rr(w, h, r, n=6):
    """둥근 네모 윤곽 (x,z)"""
    P = []
    for cx, cz, a0 in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); P.append((cx + math.cos(a) * r, cz + math.sin(a) * r))
    return P


def slab(name, w, h, r, y, th, col, edge, bev=.06, mat="cloth", **k):
    """앞을 보는 도톰한 판"""
    a, b = rr(w, h, r), rr(w - bev, h - bev, max(.01, r - bev * .6))
    n = len(a)
    Vv = [V(x, y, z) for x, z in a] + [V(x, y - th, z) for x, z in b]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]
    o = finish(name, Vv, F, [edge] * n + [col] if not callable(col) else col, mat=mat, **k)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.normal.y for f in bm.faces if len(f.verts) > 4)) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = False
    return o


def tube(name, w, h, r, y, t, col, mat="cloth", **k):
    """테두리 봉"""
    P = rr(w, h, r); P.append(P[0]); P.append(P[1])
    return lock(name, [(x, y, z) for x, z in P], [t] * len(P), t, col, k=1, mat=mat, out=(0, 90, 0), seg=10, **k)


def corner(w, h, y, s=1.0):
    for sx in (-1, 1):
        for sz in (-1, 1):
            c = V(sx * w, y, sz * h)
            ball("cap", (.105 * s, .06, .105 * s), G, loc=c, mat="metal", seg=18, n=6)
            ball("gem", (.05 * s, .05, .05 * s), rgb("#55c7b4"), loc=c + V(0, -.045, 0), mat="metal", seg=12, n=5)
            for a, b in (((-sx, 0), 1), ((0, -sz), 1)):
                d = V(a[0], 0, a[1])
                lock("leaf", [c + d * .06, c + d * .18 * s + V(0, -.03, 0), c + d * .33 * s], [.05 * s, .058 * s, .006], .03, G, GL, mat="metal", out=(0, 9, 0))


def frames_ui():
    def cam(w, h, px):
        s = kit.scene_setup(size=8, elev=0, px=px, target=0, samples=24)
        kit._mats.clear(); s.render.resolution_x, s.render.resolution_y = w, h
        s.camera.data.ortho_scale = max(w, h) / px
        return s
    # 창: 나무 틀 + 양피지 + 금 모서리
    cam(256, 256, 100)
    slab("paper", 1.13, 1.13, .1, .05, .02, rgb("#fbeed2"), rgb("#e4cda0"), line=0, mat="skin")
    tube("in", 1.075, 1.075, .08, .0, .012, rgb("#d9b77e"), line=0)
    tube("wood", 1.155, 1.155, .13, 0, .062, WL)
    tube("gold", 1.10, 1.10, .1, -.03, .018, G, mat="metal", line=.006)
    corner(1.13, 1.13, -.05); shot(OUT + "/ui/window.png")
    # 어두운 판: 필드 위 정보
    cam(160, 160, 100)
    slab("dark", .72, .72, .16, .05, .03, rgb("#3a2a33"), rgb("#2b1f28"), line=0)
    tube("gold", .73, .73, .17, 0, .026, G, mat="metal", line=.008)
    shot(OUT + "/ui/plate.png")
    # 카드: 양피지 위의 칸
    cam(128, 128, 100)
    slab("card", .57, .57, .12, .05, .02, rgb("#fff9ea"), rgb("#e6cfa2"), line=0, mat="skin")
    tube("edge", .58, .58, .12, 0, .016, rgb("#c89a5e"), line=.005)
    shot(OUT + "/ui/card.png")
    for n, a, b in (("gold", "#ffd45e", "#c47a1e"), ("blue", "#6fb7e8", "#2f6fae"), ("red", "#f28a72", "#b23c3c"), ("dim", "#d8c3a0", "#9a7f5e")):
        cam(160, 112, 100)
        slab("b", .75, .50, .16, .10, .10, rgb(a), rgb(b), bev=.075)
        lock("shine", [(-.52, -.02, .33), (0, -.02, .345), (.52, -.02, .33)], [.004, .022, .004], .01, mix(rgb(a), (1, 1, 1), .65), line=0, mat="glow", out=(0, 9, 0))
        shot(OUT + f"/ui/btn-{n}.png")
    cam(128, 128, 100)
    slab("sl", .56, .56, .13, .05, .02, rgb("#6d5140"), rgb("#4a3529"), line=0)
    tube("e", .56, .56, .13, 0, .040, WL); tube("e2", .515, .515, .1, -.02, .012, G, mat="metal", line=0)
    shot(OUT + "/ui/slot.png")
    cam(160, 160, 100)
    ball("disc", (.66, .05, .66), rgb("#4a3a5e"), seg=48, n=4, line=0)
    lock("rim", [(math.cos(t) * .68, -.02, math.sin(t) * .68) for t in np.linspace(0, 2 * math.pi, 41)], [.058] * 41, .058, G, k=1, mat="metal", out=(0, 90, 0))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        ball("g", .06, rgb("#55c7b4"), loc=(math.cos(a) * .68, -.07, math.sin(a) * .68), mat="metal", seg=12, n=5)
    shot(OUT + "/ui/orb.png")


import numpy as np


def sword(loc, rot, s=1.0, c=None):
    j = joint("j", None, loc); j.rotation_euler = [math.radians(a) for a in rot]; j.scale = (s, s, s)
    plate("bl", [(-.062, .1), (.062, .1), (.066, .72), (.04, .86), (0, .97), (-.04, .86), (-.066, .72)], .03, SL, edge=SD, bev=.5, parent=j, mat="metal")
    lock("gd", [(-.22, 0, .13), (-.11, 0, .07), (0, 0, .06), (.11, 0, .07), (.22, 0, .13)], [.03, .045, .05, .045, .03], .045, c or G, parent=j, mat="metal", out=(0, -1, 0))
    rings("gr", [(-.17, .034, .034), (.05, .038, .038)], WD, parent=j, seg=12)
    ball("pm", .055, c or G, parent=j, loc=(0, 0, -.2), mat="metal", seg=12, n=5)


def i_hunt(): sword((.27, .06, -.36), (0, -38, 0)); sword((-.27, -.06, -.36), (0, 38, 0))
def i_dungeon():
    A, B = rgb("#8f94a8"), rgb("#c6cad6")
    P = lambda r: [(-r, 0, -.55)] + [(-r * math.cos(t), 0, r * math.sin(t) + .05) for t in np.linspace(0, math.pi, 9)] + [(r, 0, -.55)]
    slab("hole", .34, .5, .1, .05, .02, rgb("#33285c"), rgb("#241c44"), loc=(0, 0, -.08), line=0)
    lock("arch", P(.43), [.12] * 11, .12, A, k=2, out=(0, 90, 0), seg=8)
    for t in np.linspace(.12, .88, 5):
        a = math.pi * t; ball("st", (.10, .1, .085), B, loc=(-.43 * math.cos(a), -.08, .43 * math.sin(a) + .05), rot=(0, 0, 0), seg=12, n=5)
    ball("key", (.12, .1, .15), G, loc=(0, -.10, .5), mat="metal", seg=12, n=5)
    for s in (-1, 1):
        ball("eye", (.055, .03, .07), rgb("#ffe27a"), loc=(.11 * s, -.05, -.02), mat="glow", seg=12, n=5, line=0)
        slab("base", .17, .07, .03, .02, .2, B, A, loc=(.43 * s, 0, -.58))
def i_bag():
    A, B = rgb("#c98a52"), rgb("#8a5532")
    ball("b", (.52, .34, .42), lambda v: mix(B, A, min(1, max(0, (v.z + .4) / .5))), loc=(0, 0, -.14), seg=32, n=10)
    lock("flap", [(0, -.05, .30), (0, -.36, .18), (0, -.40, -.10), (0, -.37, -.2)], [.42, .46, .38, .22], .05, rgb("#e0a566"), out=(0, .4, -.2), seg=16)
    lock("h", [(-.22, 0, .2), (-.2, 0, .5), (0, 0, .62), (.2, 0, .5), (.22, 0, .2)], [.045] * 5, .045, B, out=(0, 90, 0))
    slab("bk", .10, .11, .03, -.42, .04, G, GD, loc=(0, 0, -.14), mat="metal")
    for s in (-1, 1): ball("pk", (.13, .14, .17), A, loc=(.47 * s, -.06, -.28), seg=16, n=6)
def i_rank():
    rings("cup", [(-.05, .06, .06), (.02, .16, .16), (.18, .32, .32), (.50, .38, .38), (.55, .40, .40)], [GD, G, G, G], mat="metal", seg=32)
    rings("in", [(.53, .36, .36), (.545, .1, .1)], GD, mat="metal", seg=24, bottom=False)
    rings("stem", [(-.42, .28, .28), (-.34, .27, .27), (-.30, .10, .10), (-.05, .06, .06)], [WD, G, G], mat="metal", seg=24)
    rings("bs", [(-.60, .34, .34), (-.42, .30, .30)], [WD, WL], seg=24)
    for s in (-1, 1): lock("hd", [(.34 * s, 0, .46), (.58 * s, 0, .48), (.56 * s, 0, .2), (.24 * s, 0, .10)], [.045] * 4, .045, G, mat="metal", out=(0, 90, 0))
    plate("star", [(math.cos(math.pi / 2 + i * math.pi / 5) * (.17 if i % 2 == 0 else .075), math.sin(math.pi / 2 + i * math.pi / 5) * (.17 if i % 2 == 0 else .075)) for i in range(10)], .02, SL, loc=(0, -.40, .30), mat="metal", line=.006)
def i_hero():
    ball("hm", (.44, .44, .46), ST, loc=(0, 0, .06), mat="metal", seg=36, n=12, squash=lambda v: V(v.x, v.y, max(v.z, -.12)))
    slab("dk", .30, .22, .08, -.36, .05, rgb("#2b2440"), rgb("#2b2440"), loc=(0, 0, -.12), line=0)
    for s in (-1, 1):
        ball("eye", (.045, .02, .075), rgb("#9fe8ff"), loc=(.12 * s, -.42, -.09), mat="glow", seg=10, n=4, line=0)
        lock("ck", [(.36 * s, -.24, .05), (.36 * s, -.26, -.2), (.22 * s, -.36, -.42)], [.10, .12, .06], .05, SD, mat="metal", out=(0, 0, 0))
    lock("br", [(-.42, -.18, .10), (-.22, -.42, .12), (0, -.48, .13), (.22, -.42, .12), (.42, -.18, .10)], [.05] * 5, .045, G, mat="metal", out=(0, 0, .1))
    lock("crest", [(0, -.40, .30), (0, -.18, .62), (0, .2, .72), (0, .5, .42)], [.05, .10, .13, .03], .12, rgb("#e8574a"), rgb("#ff9a72"), out=(1, 0, 0))
def i_quest():
    A, B = rgb("#fff1cf"), rgb("#dcb988")
    slab("p", .36, .46, .03, 0, .03, A, B)
    for z in (.47, -.47): lock("rl", [(-.44, 0, z), (0, 0, z), (.44, 0, z)], [.075] * 3, .075, B, out=(0, 90, z), seg=14); [ball("k", .07, GD, loc=(.47 * s, 0, z), mat="metal", seg=10, n=4) for s in (-1, 1)]
    for z in (.24, .06, -.12): lock("ln", [(-.22, -.05, z), (.22, -.05, z)], [.022, .022], .012, rgb("#a87f58"), line=0, out=(0, 9, 0))
    ball("seal", (.11, .05, .11), rgb("#e0483e"), loc=(.17, -.06, -.30), mat="metal", seg=16, n=5)
def i_gold():
    for x, z, y in ((-.16, -.22, .1), (.2, -.12, 0), (-.04, .16, -.12)):
        ball("c", (.36, .09, .36), G, loc=(x, y, z), mat="metal", seg=36, n=4)
        lock("r", [(x + math.cos(t) * .27, y - .075, z + math.sin(t) * .27) for t in np.linspace(0, 2 * math.pi, 25)], [.022] * 25, .02, GD, k=1, out=(x, 90, z), line=0)
        plate("s", [(math.cos(math.pi / 2 + i * math.pi / 4) * (.17 if i % 2 == 0 else .06), math.sin(math.pi / 2 + i * math.pi / 4) * (.17 if i % 2 == 0 else .06)) for i in range(8)], .02, GL, loc=(x, y - .10, z), mat="metal", line=0)
def i_power():
    n = 10
    plate("st", [(math.cos(math.pi / 2 + i * math.pi / 5) * (.62 if i % 2 == 0 else .29), math.sin(math.pi / 2 + i * math.pi / 5) * (.62 if i % 2 == 0 else .29)) for i in range(n)], .12, rgb("#ff8a4a"), bev=.6, edge=rgb("#d8433a"), mat="metal")
    ball("c", (.15, .08, .15), GL, loc=(0, -.12, 0), mat="metal", seg=16, n=6)
def i_lock():
    slab("b", .36, .30, .08, 0, .16, G, GD, loc=(0, 0, -.2), mat="metal")
    lock("s", [(-.22, 0, .08), (-.22, 0, .34), (0, 0, .52), (.22, 0, .34), (.22, 0, .08)], [.06] * 5, .06, ST, mat="metal", out=(0, 90, 0))
    ball("k", (.07, .03, .07), WD, loc=(0, -.18, -.15), seg=12, n=4, line=0); lock("k2", [(0, -.18, -.16), (0, -.18, -.33)], [.035, .05], .02, WD, out=(0, 9, 0), line=0)
def i_smash():
    sword((-.36, 0, -.40), (0, 42, 0), 1.18)
    for a, l in ((60, .42), (22, .34), (100, .34), (-14, .26)):
        t = math.radians(a); lock("sp", [(.34 + math.cos(t) * .10, .08, .32 + math.sin(t) * .10), (.34 + math.cos(t) * l, .08, .32 + math.sin(t) * l)], [.075, .004], .04, rgb("#ffb03a"), rgb("#fff3b0"), out=(0, 90, 0), mat="glow")
def i_spin():
    for k in range(2):
        a0 = k * math.pi
        lock("arc", [(math.cos(a0 + t) * .5, 0, math.sin(a0 + t) * .5) for t in np.linspace(0, 2.4, 9)], [.01, .05, .09, .12, .13, .12, .10, .06, .01], .05, rgb("#58d8c8"), rgb("#e6fff8"), k=2, out=(0, 90, 0), mat="glow")
    sword((-.17, -.12, -.24), (0, 35, 0), .62)
def i_guard():
    P = [(-.42, .42), (0, .54), (.42, .42), (.40, -.05), (.24, -.38), (0, -.58), (-.24, -.38), (-.40, -.05)]
    plate("sh", P, .10, rgb("#5a93dc"), bev=.25, edge=G, mat="metal")
    plate("cr", [(x * .30, z * .42 + .02) for x, z in P], .04, GL, bev=.4, edge=G, loc=(0, -.12, 0), mat="metal")
def i_focus():
    ball("e", (.52, .12, .32), SL, seg=36, n=8, squash=lambda v: V(v.x, v.y, v.z * max(.05, 1 - (v.x / .56) ** 2)))
    ball("i", (.23, .10, .23), rgb("#3fb8a0"), loc=(0, -.10, 0), mat="metal", seg=24, n=7); ball("p", (.10, .05, .15), rgb("#2b1a30"), loc=(0, -.19, 0), mat="glow", seg=12, n=4, line=0)
    ball("s", .045, (1, 1, 1), loc=(-.08, -.22, .09), mat="glow", seg=8, n=4, line=0)
    for s in (-1, 1): lock("l", [(-.60, 0, 0), (-.25, 0, .36 * s), (.25, 0, .36 * s), (.60, 0, 0)], [.03, .055, .055, .03], .05, G, mat="metal", out=(0, 90, 0))
def i_ring0():
    lock("r", [(math.cos(t) * .38, math.sin(t) * .10, math.sin(t) * .38 - .12) for t in np.linspace(0, 2 * math.pi, 33)], [.075] * 33, .075, rgb("#b9814e"), k=1, out=(0, 0, -.12), seg=12)
    for s in (-1, 1): lock("lf", [(0, 0, .28), (.16 * s, -.03, .46), (.34 * s, -.02, .44)], [.03, .10, .006], .03, rgb("#6cbb52"), rgb("#c6ee86"), out=(0, 9, .3))
    ball("g", (.13, .11, .13), rgb("#ff8f5a"), loc=(0, -.06, .32), mat="metal", seg=16, n=6)


def i_w0():
    sword((-.36, 0, -.40), (0, 42, 0), 1.2)
    j = joint("c", None, (-.36, 0, -.40)); j.rotation_euler = (0, math.radians(42), 0)
    lock("charm", [(0, -.05, .12), (.05, -.09, .24), (0, -.08, .38)], [.03, .075, .006], .02, rgb("#7cc45a"), rgb("#b5e07a"), parent=j, out=(0, 9, 0))


def bottle(c, hi):
    rings("b", [(-.52, .24, .24), (-.46, .36, .36), (-.18, .42, .42), (.08, .30, .30), (.20, .15, .15), (.42, .14, .14), (.46, .19, .19), (.52, .18, .18)], [rgb(c), rgb(c), mix(rgb(c), rgb(hi), .5), rgb(hi), rgb("#d6ecf4"), rgb("#eef8fb")], seg=28, mat="metal")
    rings("cork", [(.50, .13, .13), (.66, .12, .12), (.68, .08, .08)], rgb("#b07a4a"), seg=16)
    lock("cord", [(math.cos(t) * .17, math.sin(t) * .17, .25) for t in np.linspace(0, 2 * math.pi, 17)], [.03] * 17, .03, G, out=(0, 0, .25), mat="metal")
    ball("hl", (.07, .03, .13), (1, 1, 1), loc=(-.20, -.36, -.10), rot=(0, 18, 0), mat="glow", seg=10, n=5, line=0)
def i_potion0():
    bottle("#c8283c", "#ff8a80"); lock("ht", [(-.14, -.40, -.13), (-.07, -.42, -.06), (0, -.43, -.14), (.07, -.42, -.06), (.14, -.40, -.13), (0, -.42, -.32), (-.14, -.40, -.13)], [.035] * 7, .02, rgb("#ffe3dc"), out=(0, 9, -.15), mat="glow", line=0)
def i_potion1():
    bottle("#2f5fd0", "#8fd0ff"); lock("dr", [(0, -.42, .02), (-.11, -.42, -.18), (0, -.42, -.32), (.11, -.42, -.18), (0, -.42, .02)], [.035] * 5, .02, rgb("#e2f2ff"), out=(0, 9, -.15), mat="glow", line=0)
def i_box():
    j = joint("j", None, (0, 0, -.10)); j.rotation_euler = (math.radians(14), 0, math.radians(32))
    W1, W2 = rgb("#b07a4a"), rgb("#74492f")
    def bx(n, x, y, z0, z1, c, m="cloth"): return finish(n, [V(*p) for p in ((-x, -y, z0), (x, -y, z0), (x, y, z0), (-x, y, z0), (-x, -y, z1), (x, -y, z1), (x, y, z1), (-x, y, z1))], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c, parent=j, mat=m)
    bx("b", .46, .36, -.40, .14, W1); bx("l", .50, .40, .14, .40, rgb("#c8503c")); bx("s", .09, .42, -.42, .42, G, "metal"); bx("r", .51, .41, .10, .18, G, "metal")
    ball("k", (.10, .06, .12), GL, parent=j, loc=(0, -.43, .10), mat="metal", seg=14, n=5)

def bow_(s=1.0, loc=(0, 0, 0), rot=0):
    j = joint("j", None, loc); j.rotation_euler = (0, math.radians(rot), 0); j.scale = (s, s, s)
    P = [(-.20, 0, .62), (.06, 0, .46), (.20, 0, .20), (.13, 0, 0), (.20, 0, -.20), (.06, 0, -.46), (-.20, 0, -.62)]
    lock("lb", P, [.03, .055, .07, .055, .07, .055, .03], .05, rgb("#f0b552"), rgb("#c47a34"), parent=j, out=(0, 90, 0), k=6)
    rings("wr", [(-.09, .055, .055), (.09, .055, .055)], WD, parent=j, loc=(.13, 0, 0), seg=12)
    lock("st", [(-.20, 0, .62), (-.20, 0, -.62)], [.014, .014], .014, rgb("#fff6dc"), k=1, parent=j, out=(0, 90, 0), line=0)
    for q in (-1, 1): ball("tp", .05, G, parent=j, loc=(-.20, 0, .62 * q), mat="metal", seg=12, n=5)
    return j
def arrow_(loc, rot, s=1.0, c="#ff7a5c"):
    j = joint("a", None, loc); j.rotation_euler = (0, math.radians(rot), 0); j.scale = (s, s, s)
    rings("sh", [(-.45, .028, .028), (.40, .028, .028)], rgb("#e8c89a"), parent=j, seg=8)
    plate("hd", [(-.12, .36), (0, .42), (.12, .36), (0, .66)], .04, SL, edge=SD, parent=j, mat="metal")
    for q in (-1, 1): plate("fl", [(0, -.28), (.13 * q, -.40), (.13 * q, -.60), (0, -.48)], .02, rgb(c), parent=j)
def orb_(r, a, b, loc): ball("o", r, lambda v: mix(rgb(a), rgb(b), max(0, min(1, .5 + v.z / r * .7))), loc=loc, mat="glow", seg=26, n=9)
def staff_(loc, rot, s=1.0):
    j = joint("s", None, loc); j.rotation_euler = (0, math.radians(rot), 0); j.scale = (s, s, s); W = rgb("#a4683c")
    rings("pl", [(-.62, .035, .035), (.22, .05, .05), (.32, .065, .065)], [WD, W], parent=j, seg=12); rings("bd", [(.16, .075, .075), (.24, .075, .075)], G, parent=j, seg=14, mat="metal")
    for q in (-1, 1): lock("cl", [(.02 * q, 0, .28), (.22 * q, 0, .38), (.24 * q, 0, .58), (.10 * q, 0, .78)], [.05, .06, .05, .01], .05, W, WD, parent=j, out=(0, 90, .5))
    ball("ob", .16, lambda v: mix(rgb("#5a8cff"), rgb("#c9f4ff"), max(0, min(1, .5 + v.z / .25))), parent=j, loc=(0, 0, .55), mat="glow", seg=22, n=8)
def i_w1(): bow_(1.0, (.02, .05, 0), 40); arrow_((-.04, -.10, -.03), 130, .8)
def i_w2(): staff_((-.10, 0, -.12), 38, 1.0)
def i_shot(): arrow_((-.02, 0, -.02), 48, 1.05); [lock("ln", [(-.42 + d, .1, -.30 - d), (-.10 + d, .1, -.02 - d)], [.004, .05], .02, rgb("#8ff0d8"), rgb("#e6fff8"), out=(0, 90, 0), mat="glow") for d in (-.16, .16)]
def i_rain():
    for x, z, k in ((-.34, .10, .72), (.04, -.06, .86), (.38, .14, .70)): arrow_((x, 0, z), 192, k)
def i_dodge():
    for z, l in ((.26, .86), (0, 1.05), (-.26, .74)): lock("w", [(-.52, 0, z), (-.52 + l * .6, 0, z + .05), (-.52 + l, 0, z + .10), (-.52 + l * .98, 0, z + .28), (-.52 + l * .80, 0, z + .20)], [.01, .06, .075, .06, .02], .05, rgb("#58d8c8"), rgb("#e6fff8"), out=(0, 90, 0), mat="glow")
def i_fire():
    orb_(.27, "#ff7a2c", "#ffe27a", (.10, -.05, -.16))
    for a, l, w in ((135, .78, .20), (108, .60, .15), (165, .58, .15)): t = math.radians(a); lock("f", [(.10, .06, -.16), (.10 + math.cos(t) * l * .5, .06, -.16 + math.sin(t) * l * .5), (.10 + math.cos(t) * l, .06, -.16 + math.sin(t) * l)], [w * 1.3, w, .01], .06, rgb("#ff5a2c"), rgb("#ffc24a"), out=(0, 90, 0), mat="glow")
def i_storm():
    P = [(math.sin(i * math.pi / 5) * (.34 if i % 2 == 0 else .15), math.cos(i * math.pi / 5) * (.34 if i % 2 == 0 else .15)) for i in range(10)]
    plate("st", P, .14, rgb("#ffe27a"), bev=.3, edge=rgb("#f0a83a"), loc=(-.14, 0, -.18), mat="metal")
    for d, l in ((0, .80), (.20, .62), (-.20, .62)): lock("t", [(-.08 + d, .1, -.10 - d), (-.08 + d + l * .7, .1, -.10 - d + l * .7)], [.10, .006], .03, rgb("#8fb8ff"), rgb("#ffffff"), out=(0, 90, 0), mat="glow")
def i_barrier():
    lock("r", [(math.cos(t) * .52, 0, math.sin(t) * .52) for t in np.linspace(0, 2 * math.pi, 33)], [.06] * 33, .06, rgb("#b48cff"), rgb("#e6d8ff"), k=1, out=(0, 90, 0), mat="glow")
    P = [(-.27, .27), (0, .36), (.27, .27), (.25, -.04), (.15, -.25), (0, -.38), (-.15, -.25), (-.25, -.04)]
    plate("sh", P, .10, rgb("#7c62cc"), bev=.25, edge=G, mat="metal"); ball("g", (.10, .05, .12), rgb("#c9f4ff"), loc=(0, -.10, .02), mat="glow", seg=14, n=5)


# ── 나중에 배우는 스킬 (14 · 24 · 36 레벨) ──
def glow_(n, P, W, a, b="#ffffff", th=.05, **k): lock(n, P, W, th, rgb(a), rgb(b), out=(0, 90, 0), mat="glow", **k)
def rays_(x, z, r0, r1, n, c, w=.06, a0=0):
    for i in range(n): t = math.radians(a0 + 360 * i / n); glow_("ry", [(x + math.cos(t) * r0, .12, z + math.sin(t) * r0), (x + math.cos(t) * r1, .12, z + math.sin(t) * r1)], [w, .004], c, "#fff6cf", .03)
def i_combo():
    for a, c in ((20, "#ff9a3c"), (75, "#ffd84a"), (130, "#ff6a5a")):
        t = math.radians(a); d, q = V(math.cos(t), 0, math.sin(t)), V(-math.sin(t), 0, math.cos(t))
        glow_("sl", [d * (-.62 + 1.24 * i / 6) + q * (.14 * math.sin(math.pi * i / 6)) + V(0, a * -.001, 0) for i in range(7)], [.005, .05, .085, .10, .085, .05, .005], c, k=2)
    sword((-.22, -.2, -.26), (0, 42, 0), .74)
def i_quake():
    for x, z, h, w, r in ((0, -.30, .92, .17, 0), (-.30, -.30, .62, .13, -20), (.30, -.30, .66, .13, 20), (-.50, -.32, .36, .09, -36), (.50, -.32, .38, .09, 36)):
        t = math.radians(r); u, q = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)); P = [q * -w, q * -w * .8 + u * h * .55, u * h, q * w * .75 + u * h * .6, q * w]
        plate("rk", [(p.x + x, p.z + z) for p in P], .14, rgb("#b98250"), bev=.3, edge=rgb("#6d4630"), loc=(0, abs(r) * .004, 0))
    glow_("cr", [(-.62, -.2, -.36), (-.3, -.2, -.30), (-.1, -.2, -.42), (.15, -.2, -.31), (.34, -.2, -.42), (.62, -.2, -.35)], [.01, .05, .06, .06, .05, .01], "#ff9a2c", "#fff0a0", k=1)
def i_skysword():
    rays_(0, .02, .20, .66, 10, "#ffd24a", .08, 18)
    sword((0, -.1, .40), (0, 180, 0), 1.12)
def i_volley():
    for r, x, z, c in ((20, -.24, .06, "#7fd8ff"), (48, .0, .0, "#ffe27a"), (76, .10, -.24, "#ff9ad8")):
        arrow_((x, 0, z), r, .86, c); t = math.radians(90 - r); e = V(x, -.05, z) + V(math.cos(t), 0, math.sin(t)) * .50
        rays_(e.x, e.z, .02, .20, 4, c, .06)
def i_breeze():
    for k in range(3):
        a0 = k * 2.094; glow_("sw", [(math.cos(a0 + t) * (.60 - t * .13), .1, math.sin(a0 + t) * (.60 - t * .13)) for t in np.linspace(0, 2.3, 9)], [.01, .05, .08, .10, .10, .09, .07, .05, .01], "#4fcf7a", "#e2ffd8", k=2)
    lock("ht", [(-.17, -.1, .10), (0, -.14, .02), (.17, -.1, .10)], [.12, .10, .12], .10, rgb("#ff7f95"), rgb("#ffd0d8"), mat="metal", out=(0, 9, 0)); lock("ht2", [(0, -.14, .06), (0, -.12, -.22)], [.19, .01], .10, rgb("#ff7f95"), mat="metal", out=(0, 9, 0))
def i_phoenix():
    for q in (-1, 1):
        for a, l, w in ((62, .74, .15), (38, .70, .14), (14, .58, .12)):
            t = math.radians(a); glow_("wg", [(.06 * q, .05, -.06), (q * math.cos(t) * l * .55, .05, -.02 + math.sin(t) * l * .5), (q * math.cos(t) * l, .05, math.sin(t) * l)], [w, w, .005], "#ff5a2c", "#ffd84a")
        glow_("tl", [(.05 * q, .06, -.20), (.16 * q, .06, -.42), (.30 * q, .06, -.62)], [.09, .08, .005], "#ff7a2c", "#ffe27a")
    ball("bd", (.17, .14, .27), lambda v: mix(rgb("#ff7a2c"), rgb("#ffe27a"), max(0, min(1, .5 + v.z * 2))), loc=(0, -.04, -.06), mat="glow", seg=22, n=8)
    ball("hd", .14, rgb("#ffd24a"), loc=(0, -.08, .28), mat="glow", seg=18, n=7); plate("bk", [(-.05, .27), (.05, .27), (0, .15)], .10, rgb("#ff8a2c"), loc=(0, -.22, 0), mat="metal")
    for q in (-1, 1): ball("ey", .026, rgb("#2b1a30"), loc=(.055 * q, -.21, .32), mat="glow", seg=8, n=4, line=0)
def i_frost():
    for i in range(6):
        t = math.radians(30 + 60 * i); d = V(math.cos(t), 0, math.sin(t)); lock("fl", [d * .04, d * .62], [.075, .05], .06, rgb("#7fc4ff"), rgb("#f2fbff"), mat="metal", out=(0, 90, 0))
        for q in (-1, 1): u = V(math.cos(t + q * .85), 0, math.sin(t + q * .85)); lock("fb", [d * .32, d * .32 + u * .22], [.05, .03], .05, rgb("#9fd8ff"), rgb("#ffffff"), mat="metal", out=(0, 90, 0))
    ball("c", (.15, .10, .15), rgb("#e8f8ff"), loc=(0, -.06, 0), mat="glow", seg=6, n=5)
def i_moon():
    lock("mn", [(math.cos(t) * .44 - .02, 0, math.sin(t) * .44) for t in np.linspace(.9, 5.4, 13)], [.005, .07, .12, .16, .185, .20, .205, .20, .185, .16, .12, .07, .005], .10, rgb("#ffd76a"), rgb("#fff6cf"), k=2, out=(0, 90, 0), mat="metal")
    for x, z, r in ((.26, .14, .26), (.42, -.24, .17), (.06, -.10, .13)): rays_(x, z, .01, r, 4, "#9fb8ff", r * .36)
def i_meteor():
    for a, l, w in ((45, 1.12, .26), (28, .84, .17), (62, .84, .17)): t = math.radians(a); glow_("f", [(-.22, .06, -.22), (-.22 + math.cos(t) * l * .5, .06, -.22 + math.sin(t) * l * .5), (-.22 + math.cos(t) * l, .06, -.22 + math.sin(t) * l)], [w * 1.25, w, .01], "#ff5a2c", "#ffd24a")
    ball("rk", .30, lambda v: mix(rgb("#6a3f5c"), rgb("#ff9a4a"), max(0, min(1, .15 - v.x - v.z))), loc=(-.22, -.05, -.22), seg=11, n=6)
    for x, z, r in ((-.30, -.12, .06), (-.14, -.28, .075), (-.32, -.32, .05)): ball("cr", (r, .03, r), rgb("#4b2a48"), loc=(x, -.33, z), seg=12, n=4, line=0)


# ── 성기사 · 무투가 ──
def hammer_(loc, rot, s=1.0):
    j = joint("h", None, loc); j.rotation_euler = (0, math.radians(rot), 0); j.scale = (s, s, s); W = rgb("#f4f7ff")
    rings("pl", [(-.62, .045, .045), (-.56, .055, .055), (.40, .05, .05)], [G, WD, WD], parent=j, seg=12)
    q = joint("q", j, (0, 0, .46)); q.rotation_euler = (0, math.radians(90), 0)
    rings("hd", [(-.36, .15, .15), (-.33, .20, .20), (-.21, .21, .21), (-.19, .16, .16), (.19, .16, .16), (.21, .21, .21), (.33, .20, .20), (.36, .15, .15)], [SD, W, G, W, G, W, SD], parent=q, seg=24, mat="metal")
    ball("gm", (.09, .05, .09), rgb("#ffe27a"), parent=j, loc=(0, -.17, .46), mat="glow", seg=16, n=5)
def fist_(loc, s=1.0, rot=0):
    j = joint("f", None, loc); j.scale = (s, s, s); j.rotation_euler = (0, math.radians(rot), 0); A, B, W = rgb("#ff6a4a"), rgb("#b8322e"), rgb("#fff3dc")
    ball("f", (.34, .28, .31), lambda v: mix(B, A, max(0, min(1, .5 + v.z * 2))), parent=j, loc=(0, 0, .08), seg=26, n=9)
    lock("th", [(-.26, -.12, -.02), (-.08, -.30, -.06), (.12, -.30, .0)], [.09, .10, .08], .09, A, parent=j, out=(0, 9, 0))
    for i in range(3): ball("st", .055, G, parent=j, loc=(-.18 + .18 * i, -.20, .27), mat="metal", seg=12, n=5)
    rings("wr", [(-.46, .17, .15), (-.40, .20, .17), (-.24, .21, .18), (-.18, .19, .16)], [W, rgb("#e6d2ae"), W], parent=j, seg=20)
def sun_(x, z, r): ball("sn", (r, r * .4, r), rgb("#ffe27a"), loc=(x, -.05, z), mat="glow", seg=20, n=7); rays_(x, z, r * 1.2, r * 2.3, 8, "#ffcf52", r * .36)
def shield_(s=1.0, loc=(0, 0, 0)):
    P = [(-.34 * s, .34 * s), (0, .45 * s), (.34 * s, .34 * s), (.36 * s, .02), (.23 * s, -.30 * s), (0, -.50 * s), (-.23 * s, -.30 * s), (-.36 * s, .02)]
    plate("sh", P, .12, rgb("#4f8fe0"), bev=.2, edge=G, mat="metal", loc=loc)
def wing_(q, c="#d6e4ff", x=.10, z=-.10, l=1.0):
    for a, k in ((72, .62), (50, .68), (28, .62), (6, .46)):
        t = math.radians(a); d = V(q * math.cos(t), 0, math.sin(t)); lock("wg", [(x * q, .02, z), V(x * q, .02, z) + d * k * l * .55, V(x * q, .02, z) + d * k * l], [.05, .13 * l, .01], .05, rgb(c), rgb("#ffffff"), out=(0, 90, 0), mat="leaf")
def i_w3(): hammer_((-.16, 0, -.18), 40, 1.0)
def i_w4(): fist_((.02, 0, .04), 1.35, 14)
def i_holy(): rays_(.14, .14, .24, .70, 9, "#ffd24a", .09, 12); hammer_((-.16, -.2, -.20), 42, .92)
def i_lightwave():
    for r, c in ((.62, "#ffcf52"), (.42, "#fff0a0")): lock("r", [(math.cos(t) * r, 0, math.sin(t) * r) for t in np.linspace(0, 2 * math.pi, 33)], [.05] * 33, .05, rgb(c), rgb("#ffffff"), k=1, out=(0, 90, 0), mat="glow")
    sun_(0, 0, .15)
def i_aegis(): shield_(1.15); ball("sn", (.13, .06, .13), rgb("#ffe27a"), loc=(0, -.16, .03), mat="glow", seg=20, n=7); [glow_("ry", [(math.cos(t) * .16, -.14, .03 + math.sin(t) * .16), (math.cos(t) * .27, -.14, .03 + math.sin(t) * .27)], [.045, .004], "#fff3b8") for t in np.linspace(0, 2 * math.pi, 9)[:8]]
def i_judge():
    glow_("bm", [(0, .15, .70), (0, .15, -.55)], [.30, .42], "#ffe9a0", "#ffffff", .03); hammer_((0, -.1, .22), 180, .95); rays_(0, -.42, .16, .56, 8, "#ffb43c", .08, 12)
def i_angel():
    for q in (-1, 1): wing_(q)
    lock("ht", [(-.17, -.1, .10), (0, -.14, .02), (.17, -.1, .10)], [.13, .11, .13], .11, rgb("#ff8fa8"), rgb("#ffd8e0"), mat="metal", out=(0, 9, 0)); lock("ht2", [(0, -.14, .06), (0, -.12, -.26)], [.21, .01], .11, rgb("#ff8fa8"), mat="metal", out=(0, 9, 0))
    lock("hl", [(math.cos(t) * .24, 0, .46 + math.sin(t) * .07) for t in np.linspace(0, 2 * math.pi, 25)], [.03] * 25, .03, rgb("#ffe27a"), k=1, out=(0, 90, .46), mat="glow")
def i_heaven():
    for x, w, h in ((-.40, .11, .62), (.40, .11, .62), (0, .20, 1.0)): glow_("bm", [(x, .1, .66), (x, .1, .66 - h * 1.15)], [w, w * 1.5], "#ffcf52", "#ffffff", .04)
    for q in (-1, 1): wing_(q, "#ffe9a8", .10, -.16, .92)
    sun_(0, -.10, .16)
def i_fist():
    for z, l in ((.26, .5), (.02, .62), (-.24, .46)): glow_("ln", [(-.66, .1, z), (-.66 + l, .1, z)], [.004, .07], "#ffb04a", "#fff0c0")
    fist_((.18, 0, .02), 1.05, 82)
def i_whirl():
    for k in range(3):
        a0 = k * 2.094 + .5; glow_("sw", [(math.cos(a0 + t) * (.64 - t * .10), .1, math.sin(a0 + t) * (.64 - t * .10)) for t in np.linspace(0, 2.0, 9)], [.01, .06, .10, .12, .12, .10, .08, .05, .01], "#ff8a3c", "#ffe9b0", k=2)
    ball("sh", (.20, .14, .12), rgb("#a9683a"), loc=(.02, -.1, -.08), seg=18, n=7); rings("sf", [(-.04, .10, .10), (.20, .11, .11)], rgb("#c98a52"), loc=(-.08, -.1, -.04), seg=16); rings("cf", [(.16, .13, .13), (.26, .13, .13)], rgb("#f3e2b0"), loc=(-.08, -.1, -.04), seg=16)
def i_counter():
    for a0, c in ((.35, "#5fc8ff"), (3.49, "#ff8a5c")):
        glow_("ar", [(math.cos(a0 + t) * .52, .05, math.sin(a0 + t) * .52) for t in np.linspace(0, 2.2, 9)], [.05, .08, .09, .09, .09, .08, .08, .07, .07], c, "#ffffff", k=2)
        t = a0 + 2.25; p, d, n = V(math.cos(t), 0, math.sin(t)) * .52, V(-math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, math.sin(t)); plate("hd", [((p + n * .17).x, (p + n * .17).z), ((p + d * .26).x, (p + d * .26).z), ((p - n * .17).x, (p - n * .17).z)], .06, rgb(c), mat="metal")
    fist_((0, -.1, .02), .72)
def i_flurry():
    for x, z, s in ((-.30, .30, .55), (.34, .22, .60), (-.36, -.24, .58)): fist_((x, .3, z), s, 20)
    fist_((.12, -.3, -.10), .92, 20); rays_(.12, -.06, .42, .70, 10, "#ffcf52", .06)
def i_uprise():
    for k, r in enumerate((.50, .38, .26)):
        glow_("tw", [(math.cos(t) * r, .1, -.50 + k * .26 + math.sin(t) * r * .30) for t in np.linspace(-.4, 5.4, 15)], [.01, .05, .06, .07, .07, .07, .07, .07, .07, .07, .07, .06, .05, .03, .01], "#4fb4ff", "#e2f6ff", k=2)
    fist_((0, -.2, .28), .80); glow_("up", [(0, .1, -.6), (0, .1, .1)], [.02, .16], "#8fd8ff", "#ffffff")
def i_kiwave():
    for a, l, w in ((0, 1.0, .22), (18, .80, .14), (-18, .80, .14)): t = math.radians(a); glow_("f", [(-.60, .08, 0), (-.60 + math.cos(t) * l * .5, .08, math.sin(t) * l * .5), (-.60 + math.cos(t) * l, .08, math.sin(t) * l)], [.01, w * .7, w], "#4f9fff", "#d8f4ff")
    orb_(.30, "#4fb4ff", "#ffffff", (.22, -.10, 0)); rays_(.22, 0, .34, .56, 9, "#9fe0ff", .06)


# ── 오래 키우기 (레벨 11부터): 재료 다섯 · 알 · 탑 · 도감 ──
def gem_(loc, s, a, b, tilt=0):
    j = joint("g", None, loc); j.rotation_euler = (0, math.radians(tilt), 0); j.scale = (s, s, s)
    rings("gm", [(-.52, .02, .02), (-.30, .20, .18), (.18, .24, .20), (.52, .02, .02)], [rgb(a), mix(rgb(a), rgb(b), .5), rgb(b)], parent=j, seg=6, mat="metal")
def i_dust():
    rings("jar", [(-.54, .30, .30), (-.46, .40, .40), (-.05, .42, .42), (.12, .26, .26)], [rgb("#ffb93e"), rgb("#ffd86a"), rgb("#fff0b0")], seg=26, mat="metal")
    rings("rim", [(.10, .28, .28), (.20, .30, .30), (.24, .20, .20)], ST, seg=24, mat="metal"); rings("ck", [(.22, .20, .20), (.44, .23, .23), (.47, .16, .16)], WM, seg=18)
    for x, z, r in ((-.16, -.16, .15), (.16, -.32, .11), (.12, .0, .08), (.44, .40, .15), (-.46, .34, .11)): rays_(x, z, .01, r, 4, "#fffbe0", r * .4)
def i_crystal(): gem_((.02, 0, .04), 1.05, "#2f8fe8", "#c8f4ff", 8); gem_((-.34, .05, -.24), .62, "#4aa8f0", "#d8f8ff", -22); gem_((.36, .05, -.28), .54, "#4aa8f0", "#d8f8ff", 26)
def i_essence():
    ball("c", .36, lambda v: mix(rgb("#8a4af0"), rgb("#ffd0ff"), max(0, min(1, .5 + v.z / .5))), mat="glow", seg=28, n=10)
    lock("or", [(math.cos(t) * .58, math.sin(t) * .5, math.sin(t) * .20 + math.cos(t) * .16) for t in np.linspace(0, 2 * math.pi, 29)], [.035] * 29, .03, G, k=1, out=(0, 0, 0), mat="metal")
    rays_(0, 0, .01, .30, 4, "#ffffff", .11)
def i_note():
    slab("cv", .38, .50, .06, .05, .10, rgb("#3f9a86"), rgb("#2a6e62")); slab("pg", .32, .44, .03, -.04, .03, rgb("#fff6dc"), rgb("#dcc79a"), loc=(.03, 0, 0))
    for z in (.26, .10, -.06): lock("l", [(-.16, -.09, z), (.24, -.09, z)], [.022, .022], .012, rgb("#7a9a92"), line=0, out=(0, 9, 0))
    ball("bulb", .13, rgb("#ffe27a"), loc=(.04, -.12, -.26), mat="glow", seg=16, n=6); lock("pen", [(.20, -.16, -.52), (.50, -.16, .12)], [.03, .06], .05, rgb("#ff7a5c"), out=(0, 9, 0))
def i_petbit():
    ball("m", (.27, .12, .23), rgb("#ff9ac0"), loc=(0, 0, -.18), seg=24, n=8, mat="metal")
    for x, z, r in ((-.34, .06, .115), (-.13, .27, .125), (.13, .27, .125), (.34, .06, .115)): ball("t", (r, .09, r * 1.2), rgb("#ff9ac0"), loc=(x, 0, z), seg=18, n=7, mat="metal")
    rays_(.42, .46, .01, .17, 4, "#fff3b0", .06)
def i_egg():
    ball("e", (.40, .38, .50), lambda v: rgb("#ff9a7a") if math.sin(v.x * 13) * math.sin(v.z * 11 + 1) > .35 else rgb("#fff3dc"), loc=(0, 0, .02), seg=40, n=20)
    lock("n", [(math.cos(t) * .44, math.sin(t) * .40, -.38) for t in np.linspace(0, 2 * math.pi, 21)], [.11] * 21, .10, rgb("#c98a4a"), k=1, out=(0, 0, -.38))
def i_tower():
    rings("t", [(-.60, .36, .36), (-.52, .32, .32), (-.10, .25, .25), (.16, .23, .23)], [rgb("#a8b0c8"), rgb("#dfe5f2"), rgb("#f2f6ff")], seg=20); rings("tp", [(.14, .30, .30), (.28, .31, .31)], rgb("#c2cbe0"), seg=20)
    rings("rf", [(.27, .33, .33), (.44, .20, .20), (.68, .01, .01)], [rgb("#6a5af0"), rgb("#9a8aff")], seg=20)
    for z, w in ((-.02, .055), (-.34, .07)): slab("w", w, w * 1.5, .04, -.27 if z > -.2 else -.30, .02, rgb("#ffd86a"), rgb("#8a6a30"), loc=(0, 0, z), line=0)
    for x, z, r in ((-.44, -.40, .16), (.46, -.18, .15), (.34, -.50, .18), (-.32, -.56, .14)): ball("cl", (r * 1.5, r * .7, r * .8), rgb("#ffffff"), loc=(x, -.24, z), seg=16, n=6, line=0)
def i_codex():
    slab("b", .42, .50, .06, .06, .14, rgb("#b8443c"), rgb("#7e2a2a")); slab("pg", .05, .46, .02, -.02, .05, rgb("#fff1cf"), rgb("#dcb988"), loc=(.40, 0, 0))
    plate("s", [(math.cos(math.pi / 2 + i * math.pi / 5) * (.24 if i % 2 == 0 else .11), math.sin(math.pi / 2 + i * math.pi / 5) * (.24 if i % 2 == 0 else .11)) for i in range(10)], .04, G, loc=(0, -.14, .02), mat="metal")
    for x, z in ((-.36, .44), (.36, .44), (-.36, -.44), (.36, -.44)): ball("c", (.08, .06, .08), G, loc=(x, -.10, z), mat="metal", seg=12, n=5)


def icons():
    want = sys.argv[sys.argv.index("--") + 2:]
    for n, f in list(globals().items()):
        if n.startswith("i_") and (not want or n[2:] in want):
            kit.scene_setup(size=128, elev=12, px=88, target=0, samples=32); kit._mats.clear()
            kit.CUR["layer"] = "icon"
            f(); shot(f"{OUT}/ui/{n[2:]}.png" if n not in ("i_w0", "i_w1", "i_w2", "i_w3", "i_w4", "i_ring0") else f"{OUT}/ui/item-{n[2:]}.png")
    if want and "gear" not in want: return
    # 장비 아이콘은 실제로 입는 모델 그대로
    for l, yaw in (("h0", 22), ("a0", 22), ("g0", 0), ("b0", 28), ("h1", 22), ("a1", 22), ("h2", 22), ("a2", 22), ("h3", 22), ("a3", 22), ("h4", 22), ("a4", 22)):
        if want and l not in want: continue
        s = kit.scene_setup(size=128, elev=14, px=88, target=0, samples=32); kit._mats.clear()
        J = build()
        if l == "g0":
            for q in "RL": J["arm" + q].rotation_euler = (math.radians(-168), math.radians(12 if q == "R" else -12), 0); J["arm" + q].location.x *= .55
        turn(J, yaw)
        for c in ("cape0", "cape1", "cape2"): J[c].rotation_euler = (0, 0, 0)
        show([l]); bpy.context.view_layer.update()
        P = [o.matrix_world @ v.co for o in s.objects if o.type == "MESH" and not o.hide_render for v in o.data.vertices]
        R_ = s.camera.matrix_world.to_3x3().inverted()
        Q = [R_ @ p for p in P]
        lo = [min(q[i] for q in Q) for i in range(2)]; hi = [max(q[i] for q in Q) for i in range(2)]
        c = R_ @ s.camera.location
        s.camera.location = s.camera.matrix_world.to_3x3() @ V((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, c.z)
        s.camera.data.ortho_scale = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.12
        shot(f"{OUT}/ui/item-{l}.png")


{"frames": frames_ui, "icons": icons}[sys.argv[sys.argv.index("--") + 1]]()
