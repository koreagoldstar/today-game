"""직업 모습 확인용: blender -P jobs_look.py -- 직업(1|2) [큰 그림]"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from anim import *
import jobs
n = int(sys.argv[sys.argv.index("--") + 1]); big = "big" in sys.argv
scene_setup(size=440 if big else 240, px=175 if big else 80, target=1.05, samples=16)
J = build(); at = {1: "shoot", 2: "cast", 3: "atk", 4: "punch"}[n]
if big:
    for k, L in enumerate(jobs.JOB[n]):
        show(L); face("open"); idle(J, 0)
        for d in (0, 45, 180): turn(J, d); shot(f"{OUT}/jl-{n}-{k}-{d}.png")
else:
    show(jobs.JOB[n][1])
    for a, i, f, t, fc in frames((at, "kick" if n == 4 else "skill", "run", "die", "win", "hit")):
        face(fc); f(J, t)
        for d in (0, 45, 90, 135) if a in (at, "kick") else (45,): turn(J, d); shot(f"{OUT}/js-{n}-{a}-{d}-{i}.png")
print("LOOK", n)
