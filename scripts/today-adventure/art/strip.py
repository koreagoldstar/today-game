"""동작 확인용 한 장: blender -P strip.py -- 방향 옷(bare|full)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from anim import *
d, L = int(sys.argv[-2]), sys.argv[-1]
scene_setup(size=256, px=80)
J = build(); show(FULL if L == "full" else BARE); turn(J, d)
for a, i, f, t, fc in frames():
    face(fc); f(J, t); shot(os.path.join(OUT, f"st-{a}{i}.png"))
