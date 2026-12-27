"""story-*.png 에 하늘 · 별 · 시간대의 색을 입혀 게임 그림으로 (out/story-*.png → games/…/assets/story-1..4.webp)"""
import math, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import sys; sys.argv = sys.argv[:1]
from sky import sky
W, H = 900, 1200
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "games", "today-adventure", "assets")
r = np.random.RandomState(3)


def grad(stops):
    t = np.linspace(0, 1, H); xs = [s[0] for s in stops]
    a = np.stack([np.interp(t, xs, [s[1][k] for s in stops]) for k in range(3)], -1)
    return np.repeat(a[:, None], W, 1)


def add(base, layer, k=1.0): return np.clip(base + np.asarray(layer, float) * k, 0, 255)


def glow(draw, blur):
    im = Image.new("RGB", (W * 2, H * 2)); draw(ImageDraw.Draw(im)); im = im.resize((W, H), Image.LANCZOS)
    return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im


def star(d, x, y, R, c, n=4, thin=.16, rot=0):
    d.polygon([(2 * (x + math.sin(rot + i * math.pi / n) * (R if i % 2 == 0 else R * thin)), 2 * (y - math.cos(rot + i * math.pi / n) * (R if i % 2 == 0 else R * thin))) for i in range(2 * n)], fill=c)


def night():
    a = grad([(0, (18, 22, 64)), (.30, (44, 56, 122)), (.50, (122, 104, 168)), (1, (150, 120, 170))])
    def dots(d):
        for _ in range(190):
            x, y, s = r.uniform(0, W), r.uniform(0, .5) * H, r.choice([1.2, 1.8, 2.8], p=[.6, .3, .1]); d.ellipse((2 * x - s, 2 * y - s, 2 * x + s, 2 * y + s), fill=(225, 232, 255))
    return add(a, glow(dots, 0))


def ground(f, mul, lift=0):
    """그림에 시간대의 색: 불빛(노란 창 · 등불)은 그대로 빛난다"""
    c = f[..., :3]
    lamp = np.clip((c[..., 0] - 225) / 25, 0, 1) * np.clip((c[..., 1] - 195) / 25, 0, 1) * np.clip((205 - c[..., 2]) / 40, 0, 1)
    g = c * np.array(mul) + lift
    g = g * (1 - lamp[..., None]) + np.array([255, 226, 140.]) * lamp[..., None]
    b = Image.fromarray((lamp * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(16))
    return g, np.asarray(b, float)[..., None] / 255 * np.array([255, 170, 70])


def comp(name, back, mul, lift=0, over=None):
    f = np.asarray(Image.open(f"out/story-{name}.png").convert("RGBA"), float); al = f[..., 3:] / 255
    g, b = ground(f, mul, lift)
    o = np.clip(back * (1 - al) + g * al + b * 1.1, 0, 255)
    return over(o) if over else o


def save(i, a): Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(os.path.join(DST, f"story-{i}.webp"), quality=84, method=6)


CX, CY = 450, 250
def whole(o):
    for R, bl, c, k in ((330, 60, (120, 170, 255), .9), (190, 16, (190, 225, 255), .8), (120, 0, (255, 250, 220), 1)): o = add(o, glow(lambda d: star(d, CX, CY, R, c), bl), k)
    return add(o, glow(lambda d: star(d, CX, CY, 62, (255, 255, 255), rot=math.pi / 4), 3))
def broken(o):
    o = add(o, glow(lambda d: d.ellipse((2 * CX - 330, 2 * CY - 330, 2 * CX + 330, 2 * CY + 330), fill=(110, 130, 220)), 90), .8)
    o = add(o, glow(lambda d: [star(d, CX, CY, 150, (255, 240, 210), 9, .3, .1)], 14), .8)
    for x, y, c in ((90, 470, (143, 232, 106)), (250, 610, (255, 190, 90)), (455, 660, (190, 140, 255)), (665, 590, (255, 110, 80)), (820, 440, (120, 210, 255))):
        def tail(d):
            n = 26
            for k in range(n):
                t = k / n; u = CX + (x - CX) * (.18 + .82 * t); v = CY + (y - CY) * (.18 + .82 * t) ** 1.35; s = 1 + 15 * t * t
                d.ellipse((2 * u - s, 2 * v - s, 2 * u + s, 2 * v + s), fill=tuple(int(q * (.15 + .85 * t)) for q in c))
        o = add(o, glow(tail, 7), 1.1); o = add(o, glow(lambda d: star(d, x, y, 62, c), 12)); o = add(o, glow(lambda d: star(d, x, y, 40, (255, 255, 245)), 1))
    return o
def shard(o):
    y = 408
    o = add(o, glow(lambda d: d.ellipse((900 - 260, 2 * y - 260, 900 + 260, 2 * y + 260), fill=(120, 220, 90)), 70), .8)
    return add(add(o, glow(lambda d: star(d, 450, y, 120, (180, 255, 150)), 10)), glow(lambda d: star(d, 450, y, 74, (255, 255, 240)), 1))


N = night()
save(1, comp("night", N, (.44, .50, .88), 4, whole))
save(2, comp("night", N * .86, (.36, .38, .74), 2, broken))
save(3, comp("king", grad([(0, (44, 34, 92)), (.35, (142, 74, 130)), (.52, (250, 150, 110)), (1, (250, 170, 120))]), (.80, .62, .82), 0, shard))
save(4, comp("gate", np.asarray(sky(W, H).convert("RGB"), float), (1.02, 1.0, .95)))
s = Image.new("RGB", (1500, 500))
for i in range(4): s.paste(Image.open(os.path.join(DST, f"story-{i + 1}.webp")).resize((375, 500)), (i * 375, 0))
s.save("out/t-story.png"); print([os.path.getsize(os.path.join(DST, f"story-{i}.webp")) // 1024 for i in (1, 2, 3, 4)], "KB")
