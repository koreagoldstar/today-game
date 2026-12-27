"""주인공 레이어 굽기: blender -P bake.py -- body hair ...  → out/bake/레이어/동작-방향-번호(.png 색 · d.png 깊이)"""
import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from anim import *
SIZE, NEAR, SPAN = 304, 18.4, 3.2
S = scene_setup(size=SIZE, px=80, target=1.0, samples=12)
J = build()
dm = bpy.data.materials.new("depth"); dm.use_nodes = True
n, l = dm.node_tree.nodes, dm.node_tree.links
n.clear()
cd, mr, em, out = n.new("ShaderNodeCameraData"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = NEAR, NEAR + SPAN, 0, 1
l.new(cd.outputs["View Z Depth"], mr.inputs[0]); l.new(mr.outputs[0], em.inputs[0]); l.new(em.outputs[0], out.inputs[0])
A = sys.argv[sys.argv.index("--") + 1:]
NEW = "new" in A  # 모두가 함께 쓰는 층에 무투가의 주먹 · 발차기만 더 굽기
_F = ("punch", "kick")
SKIP = {"1": ("atk", "skill", "cast", *_F), "2": ("atk", "skill", "shoot", *_F), "3": ("shoot", "cast", *_F), "4": ("atk", "skill", "shoot", "cast"), **{k: ("shoot", "cast", *_F) for k in ("w0", "h0", "a0")}, "cloth": _F, "haircap": _F}  # 그 직업이 쓰지 않는 동작
for L in [a for a in A if a != "new"]:
    p = os.path.join(OUT, "bake", L)
    os.makedirs(p, exist_ok=True)
    show([L])
    for a, i, f, t, fc in frames(_F if NEW else None):
        if a in SKIP.get(L, SKIP.get(L[-1], ())): continue
        face(fc); f(J, t)
        for d in DIRS:
            turn(J, d)
            shot(f"{p}/{a}-{d}-{i}.png")
            bpy.context.view_layer.material_override = dm
            S.view_settings.view_transform = "Raw"; S.eevee.taa_render_samples = 1; S.render.filter_size = 0.01
            shot(f"{p}/{a}-{d}-{i}d.png")
            bpy.context.view_layer.material_override = None
            S.view_settings.view_transform = "Standard"; S.eevee.taa_render_samples = 12; S.render.filter_size = 1.5
print("BAKED")
