"""key-*.png 뒤에 하늘을 깔고 멀리 있는 것에 옅은 공기를 준다"""
import sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw
def sky(w, h):
    t = np.linspace(0, 1, h)[:, None, None]
    a, b, c = (np.array(x, float) for x in ((74, 158, 222), (150, 214, 240), (255, 244, 214)))
    g = np.where(t < .32, a + (b - a) * (t / .32), b + (c - b) * np.clip((t - .32) / .2, 0, 1))
    im = Image.fromarray(np.broadcast_to(g, (h, w, 3)).astype("uint8")).convert("RGBA")
    r = np.random.RandomState(4)
    for k in range(6):
        cx, cy, s = r.uniform(0, w), r.uniform(.05, .34) * h, r.uniform(.05, .11) * max(w, h)
        L = Image.new("RGBA", (w, h), (255, 255, 255, 0)); d = ImageDraw.Draw(L)
        for i in range(8):
            x, y, q = cx + r.uniform(-1.5, 1.5) * s, cy + r.uniform(-.12, .22) * s, s * r.uniform(.25, .6)
            d.ellipse((x - q * 1.4, y - q * .7, x + q * 1.4, y + q * .7), fill=(255, 255, 255, 235))
        im.alpha_composite(L.filter(ImageFilter.GaussianBlur(s * .07)))
    return im
for k in sys.argv[1:]:
    f = Image.open(f"out/key-{k}.png").convert("RGBA"); s = sky(*f.size); s.alpha_composite(f); s.convert("RGB").save(f"out/title-{k}.png")
