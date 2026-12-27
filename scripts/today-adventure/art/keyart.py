"""시작 화면 · 썸네일 그림: 게임에 나오는 바로 그 모델들로 한 장면을 찍는다.  blender -P keyart.py -- p w s"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
import env, hero, anim, mobs, kit
from kit import *
S = scene_setup(size=512, elev=20, px=80, target=1, samples=32)
kit._mats.clear()
env.ground_scene()
sc = S.collection
P = [p for p in env.layout() if not (abs(p[1]) < 3.2 and -13 < p[2] < -5) and p[2] > -11 and not (p[0] == "monument")] + [("monument", 0, 1.5)]
lib = {n: env.collect(n) for n in {p[0] for p in P}}
for n, os_ in lib.items():
    pos = [p for p in P if p[0] == n]
    bpy.context.view_layer.update()
    base = [(o, o.matrix_world.copy()) for o in os_ if o.type == "MESH"]
    for i, (_, x, y) in enumerate(pos):
        for o, m in base:
            q = o if i == len(pos) - 1 else o.copy()
            if q is not o: sc.objects.link(q)
            q.parent = None; q.matrix_world = Matrix.Translation((x, y, 0)) @ m


def put(J, x, y, deg, s=1.0):
    r = joint("put", None, (x, y, 0)); r.rotation_euler = (0, 0, math.radians(deg)); r.scale = (s, s, s)
    top = J["root"]
    top.parent = r


H = hero.build()
anim.ANIMS["win"][1](H, .6)
anim.face("smile")
[m for m in bpy.data.materials if m.name.startswith("skinface")][0].node_tree.nodes["face"].texture_mapping.translation[0] = .035
put(H, 0, -8.6, 18)
for o in S.objects:
    if o.get("layer") in ("cloth", "hair", "crown", "halo", "wings"): o.hide_render = True
for k, a, t, x, y, d, s in (("slime", "idle", .2, -1.02, -9.5, 22, .85), ("rabbit", "walk", .22, 1.05, -9.6, -30, .9), ("mushroom", "idle", .3, -1.35, -7.2, 26, 1.1), ("wolf", "idle", .1, 1.5, -7.6, -38, 1.15), ("kingslime", "walk", .2, 1.45, -3.4, -14, 2.3)):
    J, pose = mobs.MOBS[k][0](); pose(a, t); put(J, x, y, d, s)
cam = S.camera; cam.data.type = "PERSP"
for w in sys.argv[sys.argv.index("--") + 1:]:
    W, Hh, loc, look, lens = {"p": (900, 1600, (0, -15.2, 2.15), (0, -5, 1.95), 40), "w": (1600, 900, (0, -14.2, 1.9), (0, -5, 1.75), 34), "s": (1024, 1024, (0, -13.4, 1.75), (0, -5, 1.95), 36)}[w]
    S.render.resolution_x, S.render.resolution_y = W, Hh
    cam.data.sensor_fit = "VERTICAL" if w == "w" else "HORIZONTAL"; cam.data.sensor_width = cam.data.sensor_height = 24 if w != "s" else 30
    cam.data.lens = lens; cam.location = Vector(loc)
    cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    shot(f"{OUT}/key-{w}.png"); print("KEY", w, flush=True)
