"""구운 프레임 → 게임용 그림: python pack.py [hero] [mobs] [env]
주인공: 레이어마다 색(webp) + 깊이(무손실 webp) · 몬스터/소품: 색 아틀라스 하나. 모두 여백을 잘라 촘촘히 담는다."""
import glob, json, os, re, sys
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "out", "bake")
DST = os.path.join(HERE, "..", "..", "..", "games", "today-adventure", "assets")
os.makedirs(DST, exist_ok=True)
LAYERS = ["body", "cloth", "hair", "haircap", "w0", "h0", "a0", "g0", "b0", "crown", "halo", "wings", "w1", "h1", "a1", "cloth1", "w2", "h2", "a2", "cloth2", "w3", "h3", "a3", "cloth3", "w4", "h4", "a4", "cloth4"]


def shelves(sizes, width):
    """높이 순으로 줄 세워 담기"""
    at, x, y, row = {}, 1, 1, 0
    for k in sorted(sizes, key=lambda k: -sizes[k][1]):
        w, h = sizes[k]
        if x + w + 1 > width:
            x, y, row = 1, y + row + 1, 0
        at[k] = (x, y)
        x, row = x + w + 1, max(row, h)
    return at, y + row + 1


def frames(d):
    return sorted(f for f in os.listdir(d) if re.match(r"\w+-\d+-\d+\.png$", f))


def pack(name, files, foot, depth=False, width=2048, q=88):
    def one(f):
        im = Image.open(f).convert("RGBA")
        a = np.array(im)
        a[a[..., 3] < 8] = 0
        im = Image.fromarray(a)
        b = im.getbbox()
        if not b:
            return None
        dp = Image.open(f[:-4] + "d.png").convert("L").crop(b) if depth else None
        return im.crop(b), b, dp
    with ThreadPoolExecutor(8) as ex:
        got = dict(zip(files, ex.map(one, files.values())))
    got = {k: v for k, v in got.items() if v}
    at, H = shelves({k: v[0].size for k, v in got.items()}, width)
    col, dep = Image.new("RGBA", (width, H)), Image.new("L", (width, H))
    meta = {}
    for k, (im, b, dp) in got.items():
        x, y = at[k]
        col.paste(im, (x, y))
        if dp:
            dep.paste(dp, (x, y))
        # x, y, 폭, 높이, 발 기준 왼쪽 위
        meta[k] = [x, y, im.width, im.height, b[0] - foot[0], b[1] - foot[1]]
    col.save(os.path.join(DST, name + ".webp"), quality=q, alpha_quality=95, method=6)
    if depth:
        dep.save(os.path.join(DST, name + "-d.webp"), lossless=True, method=6)
    print(name, len(meta), col.size, round(os.path.getsize(os.path.join(DST, name + ".webp")) / 1024), "KB")
    return meta


def foot(size, elev, target, px):
    """원점(발)이 찍히는 자리. 카메라는 (0,0,target) 을 화면 가운데에 둔다."""
    import math
    return [size // 2, round(size / 2 + target * math.cos(math.radians(elev)) * px)]


if __name__ == "__main__":
    what = sys.argv[1:] or ["hero", "mobs", "env", "town", "mine", "crypt", "lava", "temple", "folk", "ui"]
    if "hero" in what:
        F = foot(304, 18, 1.0, 80)
        for l in LAYERS:
            d = os.path.join(SRC, l)
            # 모두가 함께 쓰는 층에서 무투가만 쓰는 동작은 따로 담아, 다른 직업은 내려받지 않게 한다
            K = [f for f in frames(d) if re.match("punch|kick", f)] if not l.endswith("4") else []
            for n, fs in ((l, [f for f in frames(d) if f not in K]), (l + "k", K)):
                if not fs or os.environ.get("ONLY") and n not in os.environ["ONLY"].split(): continue
                m = pack("hero-" + n, {f[:-4]: os.path.join(d, f) for f in fs}, F, True)
                json.dump(m, open(os.path.join(DST, f"hero-{n}.json"), "w"), separators=(",", ":"))
    if "mobs" in what:
        NEW = ("berryslime", "poisonshroom", "hornrabbit", "fox", "mossgolem", "goldbug", "crystalbat", "miner", "vampbat", "swampzombie", "wraith", "boneking", "lavabug", "hellhound", "ashmage", "firedrake", "goldslime", "frostdrake", "moonwolf", "holygolem")
        BIG = ("kingslime", "crystalgolem", "lich", "ifrit", "elderdragon")
        for n in os.environ.get("ONLY", "").split() or ("slime", "mushroom", "rabbit", "wolf", "bat", "bug", "ironguard", "golem", "zombie", "skeleton", "ghost", "cursed", "fireslime", "firebat", "fireknight", "lavagolem", "babydragon", "dragonguard", "ancient", "darkknight", *NEW, *BIG):
            d = os.path.join(SRC, n)
            big = n in BIG
            m = pack(n, {f[:-4]: os.path.join(d, f) for f in frames(d)}, foot(470, 22, .75, 128) if big else foot(304, 22, .45, 80), width=2048 if big else 1024)
            json.dump(m, open(os.path.join(DST, n + ".json"), "w"), separators=(",", ":"))
    if "folk" in what:
        for n in ("elder", "smith", "guild", "cook", "kid"):
            d = os.path.join(SRC, "npc-" + n)
            m = pack("npc-" + n, {f[:-4]: os.path.join(d, f) for f in frames(d)}, foot(304, 18, 1.0, 80), width=1024)
            json.dump(m, open(os.path.join(DST, f"npc-{n}.json"), "w"), separators=(",", ":"))
    for name, sub in (("forest", "env"), ("town", "town"), *((z, z) for z in ("mine", "crypt", "lava", "temple"))):
        if sub not in what: continue
        E = os.path.join(HERE, "out", sub)
        fs = {os.path.basename(f)[:-4]: f for f in glob.glob(E + "/*.png") if "ground" not in f}
        m = pack(name + "-props", fs, foot(512, 38, 1.5, 80), width=1024)
        world = json.load(open(f"{E}/{name}.json"))
        world["frames"] = m
        json.dump(world, open(os.path.join(DST, name + ".json"), "w"), separators=(",", ":"))
        n = 0
        for f in glob.glob(E + "/ground-*.png"):
            o = os.path.join(DST, name + "-" + os.path.basename(f)[:-4] + ".webp")
            im = Image.open(f)
            im.crop(im.getbbox()).convert("RGB").save(o, quality=80, method=6)
            n += os.path.getsize(o)
        print("ground", round(n / 1024), "KB")
    if "ui" in what:
        os.makedirs(os.path.join(DST, "ui"), exist_ok=True)
        for f in glob.glob(os.path.join(HERE, "out", "ui", "*.png")):
            Image.open(f).convert("RGBA").save(os.path.join(DST, "ui", os.path.basename(f)[:-4] + ".webp"), quality=90, method=6)
