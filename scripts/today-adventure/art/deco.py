import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from hero import *
scene_setup(size=300, px=110, target=1.15); J = build()
for n in ("crown", "halo", "wings"):
    show(FULL + [n])
    for d in (0, 135): turn(J, d); shot(os.path.join(OUT, f"deco-{n}-{d}.png"))
