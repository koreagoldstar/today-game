"""세계 지도 한 장: 지역마다 이미 만든 땅 · 소품 그림을 줄여 한 대륙으로 합친다.  python worldmap.py
북쪽 세 지역(레벨 71부터)은 옛 지도 위에 이어 붙인다:  git show 32d8329:games/today-adventure/assets/worldmap.webp > old.webp; python worldmap.py old.webp"""
import json, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = '../../../games/today-adventure/assets/'
W, H = 840, 1080
rng = np.random.default_rng(7); random.seed(7)
# 이름: (가운데 x, y, 흩뿌릴 소품, 큰 소품 [(이름, dx, dy, 배율)])
Z = {
    'town': (425, 905, ['pale'], [('home1', -92, -26, .30), ('inn', 88, -30, .28), ('fountain', 0, 6, .30)]),
    'forest': (205, 705, ['oak1', 'oak2', 'oak3', 'pine1', 'pine2', 'bush1', 'bush2', 'oak1', 'pine1'], [('cottage', 0, -6, .34)]),
    'mine': (628, 660, ['stalag1', 'stalag2', 'cry1', 'cry2', 'wall1', 'crates', 'goldore'], [('house', 0, -6, .40)]),
    'crypt': (215, 440, ['dead1', 'dead2', 'pine1', 'pine2', 'grave1', 'grave2', 'grave3'], [('house', 0, -6, .40)]),
    'lava': (632, 385, ['spike1', 'spike2', 'rock1', 'dead1', 'cry1', 'wall1'], [('house', 0, -6, .40)]),
    'temple': (420, 205, ['cyp1', 'cyp2', 'pillar', 'bush1', 'statue', 'bloom1'], [('house', 0, -4, .46)]),
}
NORTH = len(sys.argv) > 1
if NORTH:
    H = 640
    Z = {
        'sky1': (190, 440, ['cloudtree', 'cloudtree', 'cloudtree', 'bush1', 'bush2', 'rock1', 'balloon'], [('windmill', 0, -4, .40)]),
        'ice1': (650, 385, ['snowpine1', 'snowpine2', 'snowpine1', 'snowpine2', 'cry1', 'icespire', 'snowman'], [('igloo', 0, -6, .46)]),
        'star1': (395, 175, ['starbloom', 'starbloom', 'cry2', 'hex1', 'hex2', 'starlamp', 'boul1'], [('hourglass', 0, 0, .44), ('meteor', 118, 34, .34)]),
    }
def noise(cell):
    g = rng.random((H // cell + 3, W // cell + 3)).astype('f4')
    im = Image.fromarray((g * 255).astype('u1')).resize(((W // cell + 3) * cell, (H // cell + 3) * cell), Image.BICUBIC)
    return np.asarray(im, 'f4')[:H, :W] / 127.5 - 1
blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), 'f4') / 255
yy, xx = np.mgrid[0:H, 0:W].astype('f4')
nx, ny = noise(120) * 34 + noise(44) * 13, noise(120) * 34 + noise(44) * 13
land = np.full((H, W), -9, 'f4'); near = []
for x, y, *_ in Z.values():
    d = np.hypot((xx + nx - x) * .92, (yy + ny - y) * 1.12); near.append(d); land = np.maximum(land, 1 - d / (165 if NORTH else 205))
land = land + noise(26) * .02
own = np.argmin(near, 0)
sea = np.stack([np.full((H, W), v, 'f4') for v in (74, 158, 206)], 2)
shore = blur((land > 0).astype('f4'), 16)[..., None]
img = sea + shore * np.array([64, 52, 26], 'f4') + (noise(18) * 5)[..., None]
base = np.zeros((H, W, 3), 'f4')
for i, z in enumerate(Z):
    g = Image.open(f'{A}{z}-ground-{"1-1" if NORTH else "0-0"}.webp').convert('RGBA'); g = Image.alpha_composite(Image.new('RGBA', g.size, (168, 214, 240, 255)), g).convert('RGB')
    c = g.crop((int(g.width * .45), int(g.height * .4), g.width, g.height)); c = c.resize((int(c.width * .33), int(c.height * .33)), Image.LANCZOS)
    t = np.asarray(c, 'f4'); t = np.concatenate([t, t[::-1]], 0); t = np.concatenate([t, t[:, ::-1]], 1)
    t = np.tile(t, (H // t.shape[0] + 1, W // t.shape[1] + 1, 1))[:H, :W]
    base += t * blur((own == i).astype('f4'), 9)[..., None]
m = blur((land > 0).astype('f4'), 1.2)[..., None]
sand = blur((land > .035).astype('f4'), 4)[..., None]
cliff = np.roll(m, 13, 0); cliff[:13] = 0; img = img * (1 - cliff) + np.array([134, 104, 78], 'f4') * cliff # 섬 아래쪽 절벽
img = img * (1 - m) + (np.array([238, 214, 160], 'f4') * (1 - sand) + base * 1.06 * sand) * m
im = Image.fromarray(np.clip(img, 0, 255).astype('u1')).convert('RGBA')
# 길: 마을 → 숲 → 광산 → 묘지 → 화산 → 성전
P = ([(420, 700)] if NORTH else []) + [Z[z][:2] for z in Z]; road = []
for (ax, ay), (bx, by) in zip(P, P[1:]):
    for k in range(41):
        t = k / 40; bend = np.sin(t * np.pi) * 26; road.append((ax + (bx - ax) * t + bend, ay + 34 + (by - ay) * t))
S = 3; lay = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(lay)
for r, col in ((8, (92, 58, 34, 255)), (5.4, (255, 236, 178, 255))):
    for x, y in road[::3]: d.ellipse([(x - r) * S, (y - r * .72) * S, (x + r) * S, (y + r * .72) * S], fill=col)
im.alpha_composite(lay.resize((W, H), Image.LANCZOS))
todo = []
for i, (z, (cx, cy, few, big)) in enumerate(Z.items()):
    fr = json.load(open(f'{A}{z}.json', encoding='utf-8'))['frames']; at = Image.open(f'{A}{z}-props.webp').convert('RGBA')
    def put(n, x, y, s):
        f = fr[n]; todo.append((y, at.crop((f[0], f[1], f[0] + f[2], f[1] + f[3])), x, s, f))
    for n, dx, dy, s in big: put(n, cx + dx, cy + dy, s)
    spots = []
    for _ in range(900):
        x, y = cx + random.uniform(-190, 190), cy + random.uniform(-150, 150)
        if len(spots) > (6 if z == 'town' else 17) or not (0 < x < W and 0 < y < H) or own[int(y), int(x)] != i or land[int(y), int(x)] < .12: continue
        if abs(x - cx) < (150 if z == 'town' else 74) and -95 < y - cy < 74: continue # 표지 자리
        if any(np.hypot(x - a, y - b) < 24 for a, b in road) or any(np.hypot(x - a, (y - b) * 1.3) < 38 for a, b in spots): continue
        spots.append((x, y)); put(random.choice(few), x, y, random.uniform(.24, .31))
for y, s, x, k, f in sorted(todo, key=lambda q: q[0]):
    w, h = max(1, int(s.width * k)), max(1, int(s.height * k)); s = s.resize((w, h), Image.LANCZOS)
    sh = Image.new('RGBA', (w + 20, 24)); ImageDraw.Draw(sh).ellipse([8, 4, w + 12, 20], fill=(20, 20, 30, 90)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)), (max(0, int(x - w / 2 - 10)), int(y - 14)))
    im.alpha_composite(s, (max(0, int(x - w / 2)), max(0, int(y - h + 4))))
if NORTH: # 옛 지도를 아래에 두고 바다끼리 부드럽게 잇는다
    old = Image.open(sys.argv[1]).convert('RGB'); K = 520; out = Image.new('RGB', (W, K + old.height)); out.paste(old, (0, K)); top = im.convert('RGB')
    a = np.full((H, W), 255, 'f4'); a[K + 70:] = np.linspace(255, 0, H - K - 70)[:, None]
    o = np.asarray(old, 'f4')[:H - K]; a[K:] *= np.where((o[..., 2] > o[..., 0] + 55), 1, 0)
    out.paste(top, (0, 0), Image.fromarray(a.astype('u1')).filter(ImageFilter.GaussianBlur(2))); im = out; H = out.height
    Z = {**{k: (x, y) for k, (x, y, *_) in Z.items()}, 'temple': (420, 205 + K), 'lava': (632, 385 + K), 'crypt': (215, 440 + K), 'mine': (628, 660 + K), 'forest': (205, 705 + K), 'town': (425, 905 + K)}
im.convert('RGB').save(A + 'worldmap.webp', quality=84, method=6)
print({z: (round(v[0] / W * 100, 1), round(v[1] / H * 100, 1)) for z, v in Z.items()})
