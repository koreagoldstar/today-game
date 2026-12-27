"""얼굴 확인용: 방향 × 표정을 크게  (blender -P headshot.py)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from anim import *
S = scene_setup(size=400, px=420, target=1.45)
J = build()
for i, (L, fc, d) in enumerate([(BARE, "open", 0), (BARE, "open", 45), (FULL, "open", 0), (FULL, "open", 45), (FULL, "smile", 20), (FULL, "blink", 45), (BARE, "shout", 45), (BARE, "hurt", 45), (BARE, "happy", 0), (FULL, "open", 90)]):
    show(L); face(fc); turn(J, d); shot(os.path.join(OUT, f"head-{i}.png"))
