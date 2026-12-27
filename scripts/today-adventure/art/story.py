"""여는 이야기 그림.  blender -P story.py -- night | king | gate   → out/story-*.png  (하늘과 별은 story_sky.py)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
MODE = sys.argv[sys.argv.index("--") + 1]
import env, hero, anim, mobs, kit
from kit import *
if MODE != "king": import town, folk
S = scene_setup(size=512, elev=20, px=80, target=1, samples=32)
kit._mats.clear()
env.ground_scene()


def scatter(P):
    lib = {n: env.collect(n) for n in {p[0] for p in P}}
    bpy.context.view_layer.update()
    for n, os_ in lib.items():
        pos = [p for p in P if p[0] == n]
        for o, m in [(o, o.matrix_world.copy()) for o in os_ if o.type == "MESH"]:
            for i, (_, x, y) in enumerate(pos):
                q = o if i == len(pos) - 1 else o.copy()
                if q is not o: S.collection.objects.link(q)
                q.parent = None; q.matrix_world = Matrix.Translation((x, y, 0)) @ m


def put(J, x, y, deg, s=1.0):
    r = joint("put", None, (x, y, 0)); r.rotation_euler = (0, 0, math.radians(deg)); r.scale = (s, s, s); J["root"].parent = r


def person(name, x, y, deg, pose="idle", t=0):
    old = set(S.objects); kit._mats.pop("skinface-open.png", None); anim.WHO = ""  # 얼굴은 사람마다 따로
    if name == "hero": J, L = hero.build(), hero.FULL
    else:
        keep = hero.HAIR, hero.HAIR2
        J, L = folk.make(name); hero.HAIR, hero.HAIR2 = keep
    for o in set(S.objects) - old:
        if "layer" in o: o.hide_render = o["layer"] not in L
    kit._mats["skinface-open.png"].node_tree.nodes["face"].image = bpy.data.images.load(os.path.join(OUT, f"face-{anim.WHO}smile.png"), check_existing=True)
    (anim.ANIMS[pose][1] if name == "hero" else folk.stand)(J, t); put(J, x, y, deg)


def beast(k, a, t, x, y, d, s):
    J, pose = mobs.MOBS[k][0](); pose(a, t); put(J, x, y, d, s)


if MODE == "night":
    scatter([p for p in town.layout() if not (p[2] < -7.5 and abs(p[1]) < 9.5) and p[0] != "stall"])
    loc, look, lens = (0, -15.5, 4.6), (0, 4, 4.4), 30
elif MODE == "gate":
    scatter([p for p in town.layout() if not (p[2] > 13 and abs(p[1]) < 4.2)])
    person("hero", -.72, 14.6, 8, "walk", .1); person("elder", 1.35, 10.2, 192); person("kid", .30, 11.0, 184, "idle", .3)
    loc, look, lens = (-.6, 20.4, 2.3), (-.1, 8, 1.75), 34
else:
    scatter([p for p in env.layout() if not (abs(p[1]) < 3.6 and -14 < p[2] < -2) and p[2] > -11 and p[0] not in ("monument", "sign", "lantern", "cottage", "fence")])
    beast("kingslime", "idle", .2, 0, -5.4, 0, 2.6)
    for k, x, y, d, s in (("slime", -1.7, -8.6, 14, 1.0), ("rabbit", 1.65, -8.8, -18, 1.05), ("mushroom", -2.3, -6.9, 22, 1.2), ("wolf", 2.35, -7.0, -26, 1.25)): beast(k, "atk" if k == "wolf" else "idle", .2, x, y, d, s)
    loc, look, lens = (0, -14.6, 1.7), (0, -5, 2.1), 34
cam = S.camera; cam.data.type = "PERSP"; cam.data.clip_end = 90
S.render.resolution_x, S.render.resolution_y = 900, 1200
cam.data.sensor_fit = "HORIZONTAL"; cam.data.sensor_width = 24; cam.data.lens = lens; cam.location = Vector(loc)
cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
shot(f"{OUT}/story-{MODE}.png"); print("STORY", MODE, flush=True)
