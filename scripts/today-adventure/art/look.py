"""모양 확인용: 다섯 방향 × 맨몸/장비"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from hero import *
S = scene_setup(size=420, px=184, target=1.05)
J = build()
for s, x in (("R", -1), ("L", 1)):
    J["arm" + s].rotation_euler = (math.radians(8 if s == "R" else -4), math.radians(-10 * x), 0)
    J["fore" + s].rotation_euler = (math.radians(-22 if s == "R" else -12), 0, 0)
J["cape0"].rotation_euler = (math.radians(12), 0, 0)
for k, L in (("bare", BARE), ("full", FULL)):
    show(L)
    for d in (0, 45, 90, 135, 180):
        turn(J, d); shot(os.path.join(OUT, f"look-{k}-{d}.png"))
