"""주인공 동작: 관절 각도표를 프레임으로 나눈다. 앞으로 = x 음수(팔다리), 몸 숙이기 = x 양수"""
from hero import *

R = math.radians
DIRS = (0, 45, 90, 135, 180)  # 아래 · 오른아래 · 오른쪽 · 오른위 · 위 (왼쪽은 뒤집어 쓴다)
REST = {"torso": (0, 0, 0), "head": (0, 0, 0), "hips": (0, 0, 0),
        "armR": (6, 9, 0), "foreR": (-24, 0, 0), "handR": (0, 0, 0), "armL": (-3, -9, 0), "foreL": (-14, 0, 0), "handL": (0, 0, 0),
        "legR": (0, 2, 0), "legL": (0, -2, 0), "shinR": (3, 0, 0), "shinL": (3, 0, 0), "footR": (0, 0, 0), "footL": (0, 0, 0),
        "cape0": (10, 0, 0), "cape1": (3, 0, 0), "cape2": (3, 0, 0),
        "bow": (0, 22, 58), "staff": (16, -32, 0), "pull": (0, 0, 0)}  # 활 · 지팡이는 팔이 아니라 몸을 기준으로 선 각도. pull: 시위 당긴 길이 · 화살 보임


def put(J, P, hip=(0, 0), z=0):
    A = {**REST, **P}
    held = {k: A.pop(k) for k in ("bow", "staff", "pull")}
    for k, v in A.items():
        J[k].rotation_euler = tuple(R(a) for a in v)
    J["hips"].location = (0, hip[0], HIP + hip[1] * 0.7)  # 자세표는 긴 다리 기준
    J["root"].location = (0, 0, z)
    drape(J)
    for k in ("bow", "staff"):
        if k in J:
            m = J["root"].matrix_world.inverted() @ J[k].parent.matrix_world
            J[k].rotation_euler = (m.to_3x3().normalized().inverted() @ Euler([R(a) for a in held[k]]).to_matrix()).to_euler()
    if "nock" in J:
        p, seen, _ = held["pull"]
        J["nock"].scale = (1, max(.001, p), 1); J["arrow"].location = (0, .10 + p, 0); J["arrow"].scale = (1 if seen > .5 else .001,) * 3


_rest = {}


def drape(J):
    """치맛자락이 들린 다리에 밀려 벌어지게 한다 (바지가 뚫고 나오지 않게)"""
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.name.split(".")[0] not in ("skirt", "hem"):
            continue
        me = o.data
        base = _rest.setdefault(o.name, [v.co.copy() for v in me.vertices])
        legs = []
        for s in "RL":
            m = J["leg" + s].matrix_basis
            legs.append((m @ Vector((0, 0, 0.02)), m @ Vector((0, 0, -THIGH))))
        for v, b in zip(me.vertices, base):
            p = b.copy()
            if p.z < 0.02:
                k = min(1, (0.02 - p.z) / 0.10)
                for a, e in legs:
                    d = e - a
                    t = max(0, min(1, (p - a).dot(d) / d.length_squared))
                    c = a + d * t
                    q = Vector((p.x - c.x, p.y - c.y))
                    out = Vector((b.x, b.y)).normalized()
                    need = 0.132 - q.dot(out)
                    if abs(q.x * out.y - q.y * out.x) < 0.12 and need > 0:
                        p.x += out.x * need * k; p.y += out.y * need * k
                        p.z += need * 0.35 * k
            v.co = p
        me.update()


def keys(K, t):
    """K: [(시각, {관절: 각도, 'y','z','jump'})] 사이를 부드럽게 잇는다"""
    for (a, A), (b, B) in zip(K, K[1:]):
        if a <= t <= b:
            u = (t - a) / (b - a)
            u = u * u * (3 - 2 * u)
            out = {}
            for k in set(A) | set(B):
                d = REST.get(k, 0)
                x, y = A.get(k, d), B.get(k, d)
                out[k] = tuple(p + (q - p) * u for p, q in zip(x, y)) if isinstance(d, tuple) else x + (y - x) * u
            return out
    return dict(K[-1][1])


def apply(J, P):
    y, z, j = P.pop("y", 0), P.pop("z", 0), P.pop("jump", 0)
    put(J, P, (y, z), j)


def walk(J, t, A, knee, arm, bob, lean, elbow):
    p = 2 * math.pi * t
    s, c = math.sin(p), math.cos(p)
    put(J, {"legR": (-A * s, 2, 0), "legL": (A * s, -2, 0),
            "shinR": (6 + knee * max(0, c), 0, 0), "shinL": (6 + knee * max(0, -c), 0, 0),
            "footR": (-10 * max(0, s) + 14 * max(0, -s), 0, 0), "footL": (-10 * max(0, -s) + 14 * max(0, s), 0, 0),
            "armR": (arm * s * 0.75, 11, 0), "armL": (-arm * s, -11, 0), "foreR": (-elbow - 8 * s, 0, 0), "foreL": (-elbow + 8 * s, 0, 0),
            "torso": (lean, 0, -7 * s), "head": (-lean * 0.7, 2 * s, 5 * s), "hips": (0, 0, 5 * s),
            "cape0": (16 + lean * 1.6 + 5 * math.sin(2 * p), 0, 0), "cape1": (7 + lean * 0.5 + 8 * math.sin(2 * p - 1.1), 0, 0), "cape2": (7 + 10 * math.sin(2 * p - 2.2), 0, 0)},
        (0, -0.035 + bob * abs(c)))


ATTACK = [
    (0.0, {"torso": (-4, 0, -22), "armR": (-50, 40, 0), "foreR": (-50, 0, 0), "armL": (-28, -14, 0), "foreL": (-50, 0, 0), "legR": (14, 3, 0), "legL": (-16, -3, 0), "shinR": (12, 0, 0), "z": -0.02}),
    (0.22, {"torso": (-10, 0, -34), "head": (4, 0, 22), "armR": (-132, -52, 0), "foreR": (-22, 0, 0), "armL": (-40, -18, 0), "foreL": (-60, 0, 0), "legR": (20, 3, 0), "legL": (-22, -3, 0), "shinR": (18, 0, 0), "z": -0.03, "y": 0.03}),
    (0.45, {"torso": (16, 0, 24), "head": (-8, 0, -14), "armR": (-86, -8, 0), "foreR": (-10, 0, 0), "handR": (12, 0, 0), "armL": (26, -22, 0), "foreL": (-34, 0, 0), "legR": (24, 3, 0), "legL": (-34, -3, 0), "shinL": (14, 0, 0), "z": -0.06, "y": -0.10, "cape0": (30, 0, 0), "cape1": (12, 0, 0)}),
    (0.62, {"torso": (22, 0, 38), "head": (-12, 0, -24), "armR": (-34, -34, 0), "foreR": (-14, 0, 0), "handR": (40, 0, 0), "armL": (32, -24, 0), "foreL": (-30, 0, 0), "legR": (26, 3, 0), "legL": (-34, -3, 0), "shinL": (14, 0, 0), "z": -0.07, "y": -0.11, "cape0": (38, 0, 0), "cape1": (18, 0, 0)}),
    (1.0, {"torso": (4, 0, 8), "armR": (-14, 4, 0), "foreR": (-24, 0, 0), "legR": (8, 3, 0), "legL": (-10, -3, 0), "z": -0.02, "y": -0.02, "cape0": (16, 0, 0)}),
]
SKILL = [
    (0.0, {"torso": (18, 0, -14), "armR": (20, 18, 0), "foreR": (-60, 0, 0), "armL": (-30, -10, 0), "foreL": (-70, 0, 0), "legR": (-34, 3, 0), "legL": (-34, -3, 0), "shinR": (62, 0, 0), "shinL": (62, 0, 0), "footR": (-26, 0, 0), "footL": (-26, 0, 0), "z": -0.15}),
    (0.28, {"torso": (-16, 0, -20), "head": (6, 0, 12), "armR": (-140, -48, 0), "foreR": (-16, 0, 0), "armL": (-140, 48, 0), "foreL": (-30, 0, 0), "legR": (20, 4, 0), "legL": (-46, -4, 0), "shinR": (50, 0, 0), "shinL": (70, 0, 0), "jump": 0.42, "cape0": (4, 0, 0), "cape1": (-6, 0, 0)}),
    (0.45, {"torso": (-20, 0, -10), "armR": (-150, -48, 0), "foreR": (-20, 0, 0), "armL": (-150, 48, 0), "foreL": (-30, 0, 0), "legR": (10, 4, 0), "legL": (-50, -4, 0), "shinR": (62, 0, 0), "shinL": (74, 0, 0), "jump": 0.50, "cape0": (60, 0, 0), "cape1": (18, 0, 0)}),
    (0.60, {"torso": (40, 0, 4), "head": (-26, 0, 0), "armR": (-62, 4, 0), "foreR": (-6, 0, 0), "handR": (24, 0, 0), "armL": (-50, -6, 0), "foreL": (-20, 0, 0), "legR": (18, 6, 0), "legL": (-52, -6, 0), "shinR": (40, 0, 0), "shinL": (58, 0, 0), "footL": (-8, 0, 0), "z": -0.17, "y": -0.06, "cape0": (86, 0, 0), "cape1": (26, 0, 0), "cape2": (14, 0, 0)}),
    (0.80, {"torso": (38, 0, 4), "head": (-24, 0, 0), "armR": (-50, 4, 0), "foreR": (-10, 0, 0), "handR": (26, 0, 0), "armL": (20, -26, 0), "foreL": (-20, 0, 0), "legR": (18, 6, 0), "legL": (-52, -6, 0), "shinR": (40, 0, 0), "shinL": (58, 0, 0), "footL": (-8, 0, 0), "z": -0.17, "y": -0.06, "cape0": (46, 0, 0)}),
    (1.0, {"torso": (8, 0, 0), "armR": (-10, 8, 0), "z": -0.03}),
]
HIT = [(0.0, {"torso": (-20, 0, 12), "head": (-10, 6, 0), "armR": (-30, 34, 0), "foreR": (-40, 0, 0), "armL": (-34, -40, 0), "foreL": (-50, 0, 0), "legR": (-18, 4, 0), "legL": (10, -4, 0), "shinR": (20, 0, 0), "z": -0.05, "y": 0.09}),
       (1.0, {"torso": (-9, 0, 5), "head": (-4, 2, 0), "armR": (-12, 20, 0), "armL": (-14, -22, 0), "legR": (-8, 3, 0), "z": -0.03, "y": 0.04})]
DIE = [(0.0, HIT[0][1]),
       (0.35, {"hips": (-10, 0, 0), "torso": (22, 0, 0), "head": (22, 0, 0), "armR": (-20, 10, 0), "armL": (-20, -10, 0), "legR": (-52, 6, 0), "legL": (-46, -6, 0), "shinR": (112, 0, 0), "shinL": (108, 0, 0), "footR": (20, 0, 0), "footL": (20, 0, 0), "z": -0.27, "y": 0.04}),
       (0.75, {"hips": (-76, 0, 8), "torso": (-6, 0, 0), "head": (-4, 0, 16), "armR": (-24, 62, 0), "foreR": (-20, 0, 0), "armL": (-20, -70, 0), "legR": (-20, 10, 0), "legL": (-8, -10, 0), "shinR": (36, 0, 0), "shinL": (20, 0, 0), "z": -0.46, "y": 0.06, "cape0": (-4, 0, 0)}),
       (1.0, {"hips": (-86, 0, 8), "torso": (-2, 0, 0), "head": (2, 0, 20), "armR": (-6, 72, 0), "foreR": (-14, 0, 0), "handR": (84, 0, 0), "armL": (-4, -78, 0), "legR": (-10, 10, 0), "legL": (-2, -12, 0), "shinR": (24, 0, 0), "shinL": (8, 0, 0), "z": -0.49, "y": 0.06, "cape0": (-6, 0, 0), "cape1": (0, 0, 0), "cape2": (0, 0, 0)})]
UP = {"armR": (-116, 70, 0), "foreR": (-10, 0, 0), "handR": (76, 0, 0)}
WIN = [(0.0, {"torso": (12, 0, 0), "armR": (-40, 10, 0), "foreR": (-80, 0, 0), "armL": (-30, -14, 0), "foreL": (-80, 0, 0), "legR": (-28, 3, 0), "legL": (-28, -3, 0), "shinR": (52, 0, 0), "shinL": (52, 0, 0), "footR": (-22, 0, 0), "footL": (-22, 0, 0), "z": -0.10}),
       (0.4, {"torso": (-10, 0, 8), "head": (-8, -6, 0), **UP, "armL": (-30, -46, 0), "foreL": (-70, 0, 0), "legR": (16, 6, 0), "legL": (-40, -6, 0), "shinR": (46, 0, 0), "shinL": (70, 0, 0), "jump": 0.26, "cape0": (30, 0, 0)}),
       (0.7, {"torso": (4, 0, 6), "head": (-6, -6, 0), **UP, "armL": (-16, -40, 0), "foreL": (-84, 0, 0), "legR": (-12, 6, 0), "legL": (-12, -6, 0), "shinR": (24, 0, 0), "shinL": (24, 0, 0), "z": -0.05, "cape0": (40, 0, 0)}),
       (1.0, {"torso": (-5, 0, 8), "head": (-6, -8, 0), **UP, "armL": (12, -34, 0), "foreL": (-80, 0, 0), "legR": (0, 8, 0), "legL": (0, -8, 0)})]
LEVEL = [(0.0, WIN[0][1]),
         (0.35, {"torso": (-12, 0, 0), "head": (-14, 0, 0), "armR": (-60, 74, 0), "foreR": (-10, 0, 0), "armL": (-60, -74, 0), "foreL": (-10, 0, 0), "handR": (60, 0, 0), "legR": (10, 8, 0), "legL": (-16, -8, 0), "shinR": (30, 0, 0), "shinL": (36, 0, 0), "jump": 0.16, "cape0": (54, 0, 0), "cape1": (20, 0, 0)}),
         (0.75, {"torso": (-14, 0, 0), "head": (-16, 0, 0), "armR": (-80, 84, 0), "foreR": (-6, 0, 0), "armL": (-80, -84, 0), "foreL": (-6, 0, 0), "handR": (60, 0, 0), "legR": (8, 8, 0), "legL": (-10, -8, 0), "shinR": (24, 0, 0), "shinL": (28, 0, 0), "jump": 0.22, "cape0": (66, 0, 0), "cape1": (30, 0, 0)}),
         (1.0, {"torso": (0, 0, 0), "armR": (-10, 30, 0), "armL": (-10, -30, 0), "cape0": (24, 0, 0)})]

DIE[2][1].update(bow=(70, 10, 60), staff=(74, -20, 0)); DIE[3][1].update(bow=(88, 0, 70), staff=(88, 0, -30))
_STEP = {"legR": (18, 4, 0), "legL": (-24, -4, 0), "shinR": (10, 0, 0), "shinL": (8, 0, 0)}
_AIM = {**_STEP, "torso": (0, 0, -34), "head": (0, 0, 30), "armL": (-88, 26, 0), "foreL": (-4, 0, 0), "bow": (0, 52, 0), "z": -.03}
SHOOT = [
    (0.0, {**_STEP, "torso": (4, 0, -16), "head": (0, 0, 12), "armL": (-60, 10, 0), "foreL": (-20, 0, 0), "armR": (-62, -10, 0), "foreR": (-50, 0, 0), "bow": (0, 46, 10), "pull": (.03, 1, 0)}),
    (0.42, {**_AIM, "armR": (-70, 66, 0), "foreR": (-112, 0, 0), "pull": (.27, 1, 0), "y": .02}),
    (0.52, {**_AIM, "armR": (-70, 66, 0), "foreR": (-112, 0, 0), "pull": (.27, 1, 0), "y": .02}),
    (0.60, {**_AIM, "torso": (-6, 0, -40), "armR": (-44, 84, 0), "foreR": (-60, 0, 0), "pull": (0, 0, 0), "y": .05, "cape0": (24, 0, 0)}),
    (1.0, {**_STEP, "torso": (0, 0, -14), "head": (0, 0, 12), "armL": (-50, 0, 0), "foreL": (-16, 0, 0), "armR": (-10, 24, 0), "bow": (0, 36, 24), "pull": (0, 0, 0)}),
]
CAST = [
    (0.0, {"torso": (6, 0, 14), "armR": (-30, 26, 0), "foreR": (-60, 0, 0), "armL": (-30, -20, 0), "foreL": (-70, 0, 0), "staff": (0, -44, 0), "z": -.03}),
    (0.38, {"torso": (-12, 0, 16), "head": (-4, 0, -10), "armR": (-96, 84, 0), "foreR": (-14, 0, 0), "armL": (-40, -34, 0), "foreL": (-60, 0, 0), "staff": (-6, -62, 0), "legR": (14, 3, 0), "legL": (-14, -3, 0), "y": .03}),
    (0.56, {**_STEP, "torso": (14, 0, -14), "head": (-10, 0, 10), "armR": (-86, 14, 0), "foreR": (-6, 0, 0), "armL": (22, -40, 0), "foreL": (-30, 0, 0), "staff": (52, -30, 0), "z": -.05, "y": -.07, "cape0": (34, 0, 0), "cape1": (14, 0, 0)}),
    (0.80, {**_STEP, "torso": (14, 0, -14), "head": (-10, 0, 10), "armR": (-84, 14, 0), "foreR": (-6, 0, 0), "armL": (24, -40, 0), "foreL": (-30, 0, 0), "staff": (48, -30, 0), "z": -.05, "y": -.07, "cape0": (26, 0, 0)}),
    (1.0, {"torso": (4, 0, 0), "armR": (-20, 16, 0), "foreR": (-30, 0, 0), "staff": (22, -28, 0), "z": -.02}),
]

# 무투가: 오른 주먹 → 왼 주먹 지르기 · 뛰어올라 돌려차기
_HORSE = {"legR": (22, 5, 0), "legL": (-26, -5, 0), "shinR": (14, 0, 0), "shinL": (16, 0, 0)}
PUNCH = [
    (0.0, {**_HORSE, "torso": (4, 0, -26), "head": (0, 0, 18), "armR": (28, 14, 0), "foreR": (-100, 0, 0), "armL": (-58, -4, 0), "foreL": (-62, 0, 0), "z": -.05}),
    (0.30, {**_HORSE, "torso": (12, 0, 40), "head": (-6, 0, -28), "armR": (-92, 14, 0), "foreR": (0, 0, 0), "armL": (30, -16, 0), "foreL": (-104, 0, 0), "z": -.06, "y": -.20, "cape0": (30, 0, 0)}),
    (0.46, {**_HORSE, "torso": (12, 0, 40), "head": (-6, 0, -28), "armR": (-90, 14, 0), "foreR": (-4, 0, 0), "armL": (30, -16, 0), "foreL": (-104, 0, 0), "z": -.06, "y": -.20, "cape0": (26, 0, 0)}),
    (0.72, {**_HORSE, "torso": (12, 0, -38), "head": (-6, 0, 28), "armL": (-92, -14, 0), "foreL": (0, 0, 0), "armR": (30, 16, 0), "foreR": (-104, 0, 0), "z": -.06, "y": -.22, "cape0": (30, 0, 0)}),
    (1.0, {"torso": (4, 0, -10), "armR": (-40, 10, 0), "foreR": (-80, 0, 0), "armL": (-44, -8, 0), "foreL": (-70, 0, 0), "legR": (10, 4, 0), "legL": (-14, -4, 0), "z": -.03, "y": -.03}),
]
_TUCK = {"armR": (-40, 30, 0), "foreR": (-90, 0, 0), "armL": (-50, -30, 0), "foreL": (-90, 0, 0)}
KICK = [
    (0.0, {**_TUCK, "torso": (16, 0, -20), "legR": (-34, 3, 0), "legL": (-34, -3, 0), "shinR": (62, 0, 0), "shinL": (62, 0, 0), "footR": (-26, 0, 0), "footL": (-26, 0, 0), "z": -.15}),
    (0.25, {**_TUCK, "torso": (-8, 0, -40), "hips": (0, 0, -30), "legR": (-70, 0, 0), "legL": (10, -4, 0), "shinR": (100, 0, 0), "shinL": (40, 0, 0), "jump": .34, "cape0": (30, 0, 0)}),
    (0.45, {"torso": (-24, 0, -14), "head": (16, 0, 10), "hips": (0, 0, -8), "armR": (30, 50, 0), "foreR": (-30, 0, 0), "armL": (-40, -56, 0), "foreL": (-40, 0, 0), "legR": (-98, 0, 0), "legL": (26, -4, 0), "shinR": (2, 0, 0), "shinL": (70, 0, 0), "footR": (-10, 0, 0), "jump": .42, "y": -.18, "cape0": (60, 0, 0), "cape1": (24, 0, 0)}),
    (0.66, {"torso": (-24, 0, -4), "head": (16, 0, 4), "hips": (0, 0, 2), "armR": (34, 54, 0), "foreR": (-30, 0, 0), "armL": (-30, -60, 0), "foreL": (-40, 0, 0), "legR": (-96, 0, 0), "legL": (28, -4, 0), "shinR": (2, 0, 0), "shinL": (74, 0, 0), "footR": (-10, 0, 0), "jump": .32, "y": -.22, "cape0": (56, 0, 0), "cape1": (20, 0, 0)}),
    (0.85, {**_TUCK, **_HORSE, "torso": (18, 0, 10), "head": (-12, 0, 0), "z": -.12, "y": -.10, "cape0": (40, 0, 0)}),
    (1.0, {"torso": (4, 0, 0), "armR": (-34, 10, 0), "foreR": (-70, 0, 0), "armL": (-38, -10, 0), "foreL": (-70, 0, 0), "z": -.03}),
]


def idle(J, t):
    s, c = math.sin(2 * math.pi * t), math.cos(2 * math.pi * t)
    put(J, {"torso": (1.5 * s, 0, 0), "head": (-1.5 * s, 0, 0), "armR": (6 + 2 * s, 10 + 1.5 * s, 0), "armL": (-3 - 2 * s, -10 - 1.5 * s, 0), "cape0": (10 + 2 * c, 0, 0), "cape1": (4 + 3 * c, 0, 0), "cape2": (3 + 4 * s, 0, 0)}, (0, -0.012 * (1 - c) / 2))


# 이름: (프레임 수, 자세 함수, 프레임별 표정)
ANIMS = {
    "idle": (6, idle, ["open"] * 5 + ["blink"]),
    "walk": (8, lambda J, t: walk(J, t, 30, 38, 26, 0.035, 3, 18), ["open"] * 8),
    "run": (8, lambda J, t: walk(J, t, 50, 78, 46, 0.075, 12, 46), ["open"] * 8),
    "atk": (6, lambda J, t: apply(J, keys(ATTACK, t)), ["shout"] * 5 + ["open"]),
    "skill": (8, lambda J, t: apply(J, keys(SKILL, t)), ["shout"] * 8),
    "shoot": (6, lambda J, t: apply(J, keys(SHOOT, t)), ["open"] * 3 + ["shout"] * 2 + ["open"]),
    "cast": (6, lambda J, t: apply(J, keys(CAST, t)), ["open"] + ["shout"] * 4 + ["open"]),
    "punch": (6, lambda J, t: apply(J, keys(PUNCH, t)), ["shout"] * 5 + ["open"]),
    "kick": (8, lambda J, t: apply(J, keys(KICK, t)), ["shout"] * 7 + ["open"]),
    "hit": (2, lambda J, t: apply(J, keys(HIT, t)), ["hurt"] * 2),
    "die": (6, lambda J, t: apply(J, keys(DIE, t)), ["hurt"] * 4 + ["blink"] * 2),
    "win": (6, lambda J, t: apply(J, keys(WIN, t)), ["happy"] * 6),
    "level": (6, lambda J, t: apply(J, keys(LEVEL, t)), ["happy"] * 6),
}
LOOP = {"idle", "walk", "run"}


WHO = ""  # 마을 사람은 저마다 다른 얼굴


def face(kind):
    import bpy
    m = [m for m in bpy.data.materials if m.name.startswith("skinface")][0]
    m.node_tree.nodes["face"].image = bpy.data.images.load(os.path.join(OUT, f"face-{WHO}{kind}.png"), check_existing=True)


def frames(names=None):
    for a, (n, f, fc) in ANIMS.items():
        if names and a not in names:
            continue
        for i in range(n):
            yield a, i, f, (i / n if a in LOOP else i / (n - 1)), fc[i]
