/**
 * 오늘의 모험가 — 구운 그림 읽기. 원본은 scripts/today-adventure/art (Blender) 에서 만든다.
 * 주인공은 부위 · 장비 레이어마다 색과 깊이를 갖고 있어, 입은 조합대로 화소 단위로 앞뒤를 가려 한 장으로 합친다.
 */
(() => {
  "use strict";
  const DIR = "assets/", VER = "?v=1", W = 2048;
  // 깊이가 같을 때의 우선순위 (작을수록 앞)
  const UNUSED = [/^(shoot|cast)-/, /^(atk|skill|cast)-/, /^(atk|skill|shoot)-/, /^(shoot|cast)-/, /^(atk|skill|shoot|cast)-/]; // 그 직업이 쓰지 않는 동작은 합치지 않는다
  const BIAS = { body: 0, cloth: -1, hair: 1, haircap: 1, w0: -1, h0: -2, a0: -1, g0: -2, b0: -2, crown: -2, halo: -2, wings: 0 };
  const memo = {};
  const once = (k, f) => (memo[k] = memo[k] || f().catch((e) => { delete memo[k]; throw e; }));
  const json = (n) => once("j:" + n, () => fetch(DIR + n + ".json" + VER).then((r) => { if (!r.ok) throw new Error(n); return r.json(); }));
  const image = (n) => once("i:" + n, async () => { const i = new Image(); i.src = DIR + n + ".webp" + VER; await i.decode(); return i; });
  // 몬스터 그림은 한 장이 10MB 안팎이라 최근에 쓴 것만 기억한다. 화면에 있는 것은 화면이 갖고 있고, 잊은 그림은 브라우저 저장본에서 다시 읽는다
  const KEEP = 14, recent = new Set();
  const sheet = async (n) => {
    recent.delete(n); recent.add(n);
    if (recent.size > KEEP) { const old = recent.values().next().value; recent.delete(old); delete memo["i:" + old]; }
    const [img, frames] = await Promise.all([image(n), json(n)]);
    return { img, frames };
  };

  // shortcut: 지금은 첫 단계 장비 그림만 있다. 윗단계 장비를 구우면 여기에 단계별 이름을 더한다.
  // 무기 · 옷 · 모자는 직업(0 전사 · 1 궁수 · 2 마법사 · 3 성기사 · 4 무투가)마다 다르고, 장갑 · 신발은 같다
  const layers = (eq, deco, j = 0) => ["body", eq[2] ? "a" + j : "cloth" + (j || ""), eq[1] && j < 4 ? "haircap" : "hair", eq[0] && "w" + j, eq[1] && "h" + j, eq[3] && "g0", eq[4] && "b0", ["crown", "halo", "wings"].includes(deco) && deco].filter(Boolean);
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const pause = () => new Promise((r) => setTimeout(r));

  /** 입은 장비대로 합친 한 장. pick: 필요한 프레임만 고르기 */
  function hero(equip, deco, pick, job) {
    const L = layers(equip || {}, deco, job || 0);
    if (pick === "walk") return compose(L, (k) => /^(idle|run)-/.test(k)); // 마을에서 만난 사람: 걷는 그림만, 기억해 두지 않는다
    const id = L.join() + (job || 0);
    return once("h:" + id + (pick || ""), () => (pick ? compose(L, (k) => k.startsWith(pick)) : saved(id, () => compose(L, null, UNUSED[job || 0]))));
  }
  /** 합치기는 느린 기기에서 몇 초씩 걸리므로, 만든 그림을 이 기기에 넣어 두고 다음부터 꺼내 쓴다 (최근 6벌) */
  async function saved(id, make) {
    const box = await Promise.resolve(window.caches && caches.open("adv-hero")).catch(() => null), at = (e) => `/adv-hero/${encodeURIComponent(id + VER)}.${e}`;
    try {
      const [p, j] = await Promise.all([box.match(at("png")), box.match(at("json"))]);
      if (p && j) {
        const url = URL.createObjectURL(await p.blob()), img = new Image();
        img.src = url;
        await img.decode();
        return { img, frames: await j.json() };
      }
    } catch (_) { /* 저장본이 없거나 못 읽으면 새로 만든다 */ }
    const made = await make();
    if (box) setTimeout(() => made.img.toBlob(async (b) => {
      try {
        await box.put(at("png"), new Response(b));
        await box.put(at("json"), new Response(JSON.stringify(made.frames)));
        const k = await box.keys();
        await Promise.all(k.slice(0, Math.max(0, k.length - 12)).map((q) => box.delete(q)));
      } catch (_) { /* 저장 공간이 모자라면 그냥 둔다 */ }
    }), 6000);
    return made;
  }
  async function compose(L, pick, skip) {
    if (!pick && L.some((l) => /4$/.test(l))) L = [...L, ...L.filter((l) => !/4$/.test(l)).map((l) => l + "k")]; // 무투가의 주먹 · 발차기는 따로 담겨 있다
    const src = await Promise.all(L.map(async (l) => ({ l, m: await json("hero-" + l), c: await image("hero-" + l), d: await image(`hero-${l}-d`) })));
    const keys = Object.keys(Object.assign({}, ...src.map((s) => s.m))).filter((k) => (pick ? pick(k) : !skip.test(k)));
    for (const s of src) {
      if (pick) continue;
      const read = (im) => { const c = canvas(im.width, im.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint32Array(g.getImageData(0, 0, im.width, im.height).data.buffer); };
      s.cp = read(s.c); s.dp = read(s.d); s.w = s.c.width;
      await pause();
    }
    const tmp = canvas(304, 304), tg = tmp.getContext("2d", { willReadFrequently: true });
    const crop = (im, x, y, w, h) => { tg.clearRect(0, 0, 304, 304); tg.drawImage(im, x, y, w, h, 0, 0, w, h); return new Uint32Array(tg.getImageData(0, 0, w, h).data.buffer); };
    // 프레임마다 모든 레이어를 덮는 네모
    const box = {};
    for (const k of keys) {
      let a = 999, b = 999, c = -999, d = -999;
      for (const s of src) { const f = s.m[k]; if (f) { a = Math.min(a, f[4]); b = Math.min(b, f[5]); c = Math.max(c, f[4] + f[2]); d = Math.max(d, f[5] + f[3]); } }
      box[k] = [a, b, c - a, d - b];
    }
    const frames = {};
    let x = 1, y = 1, row = 0;
    for (const k of [...keys].sort((p, q) => box[q][3] - box[p][3])) {
      const [ox, oy, w, h] = box[k];
      if (x + w + 1 > W) { x = 1; y += row + 1; row = 0; }
      frames[k] = [x, y, w, h, ox, oy];
      x += w + 1; row = Math.max(row, h);
    }
    const out = canvas(W, y + row + 1), og = out.getContext("2d");
    const N = 304 * 304, S = 8, Z = new Int16Array(N * S), C = new Uint32Array(N * S), n = new Uint8Array(N);
    let done = 0;
    for (const k of keys) {
      const [fx, fy, w, h, ox, oy] = frames[k];
      n.fill(0, 0, w * h);
      for (const s of src) {
        const f = s.m[k];
        if (!f) continue;
        const l = s.l.replace(/k$/, ""), bias = BIAS[l] ?? BIAS[l.replace(/\d$/, l[0] === "c" ? "" : 0)], fw = f[2], fh = f[3], sx = f[4] - ox, sy = f[5] - oy;
        const cp = s.cp || crop(s.c, f[0], f[1], fw, fh), dp = s.dp || crop(s.d, f[0], f[1], fw, fh), st = s.cp ? s.w : fw, at = s.cp ? f[1] * s.w + f[0] : 0;
        for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
          const q = at + j * st + i, c = cp[q];
          if (c >>> 24 < 6) continue;
          const z = ((dp[q] & 255) || 999) + bias, p = (sy + j) * w + sx + i;
          let e = p * S + n[p]++;
          while (e > p * S && Z[e - 1] < z) { Z[e] = Z[e - 1]; C[e] = C[e - 1]; e--; } // 먼 것부터
          Z[e] = z; C[e] = c;
        }
      }
      const im = og.createImageData(w, h), D = im.data;
      for (let p = 0; p < w * h; p++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let e = p * S, z = e + n[p]; e < z; e++) {
          const c = C[e], A = (c >>> 24) / 255, q = 1 - A;
          r = (c & 255) * A + r * q; g = ((c >> 8) & 255) * A + g * q; b = ((c >> 16) & 255) * A + b * q; a = A + a * q;
        }
        if (a) { const o = p * 4; D[o] = r / a; D[o + 1] = g / a; D[o + 2] = b / a; D[o + 3] = a * 255; }
      }
      og.putImageData(im, fx, fy);
      if (++done % (pick ? 6 : 24) === 0) await pause(); // 화면이 멈추지 않게 나눠서
    }
    L.forEach((l) => { delete memo["i:hero-" + l]; delete memo[`i:hero-${l}-d`]; }); // 합친 뒤에는 재료 그림을 들고 있지 않는다 (다섯 직업이면 370MB)
    return { img: out, frames };
  }

  // ── 화면 글자 사이에 들어가는 살아 있는 그림: <canvas data-spr="…"> ──
  const live = (attr, cls = "") => `<canvas class="spr ${cls}" ${attr}></canvas>`;
  const heroTag = (eq, deco, job) => live(`data-spr="hero" data-job="${job || 0}" data-eq="${[0, 1, 2, 3, 4].filter((s) => eq && eq[s])}" data-deco="${deco || ""}"`);
  const mobTag = (n, tint) => live(`data-spr="${n}"${tint ? ` data-tint="${tint}"` : ""}`);
  async function paint(c) {
    if (c.busy) return;
    c.busy = true;
    try {
      const h = c.dataset.spr === "hero";
      if (!c.sh) c.sh = h ? await hero(Object.fromEntries(c.dataset.eq.split(",").map((s) => [s, 1])), c.dataset.deco, "idle-0-", +c.dataset.job) : await sheet(c.dataset.spr);
      const f = c.sh.frames, tick = Math.floor(performance.now() / 180), step = tick % 6 === 5 && tick % 18 !== 17 ? 4 : tick % 6; // 5번이 눈 감은 그림
      if (c.step === step) return;
      c.step = step;
      const all = [0, 1, 2, 3, 4, 5].map((i) => f[`idle-0-${i}`]);
      if (!c.box && c.closest(".face")) { c.box = [-43, -151]; c.width = c.height = 86; } // 위쪽 줄에는 얼굴만
      if (!c.box) {
        const l = Math.min(...all.map((q) => q[4])), t = Math.min(...all.map((q) => q[5])), r = Math.max(...all.map((q) => q[4] + q[2])), b = Math.max(...all.map((q) => q[5] + q[3]));
        c.box = [l, t]; c.width = r - l; c.height = b - t;
      }
      const q = all[step], g = c.getContext("2d");
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(c.sh.img, q[0], q[1], q[2], q[3], q[4] - c.box[0], q[5] - c.box[1], q[2], q[3]);
      if (c.dataset.tint) { // 다른 사냥터의 빛깔로 물든 몬스터
        g.globalCompositeOperation = "multiply"; g.fillStyle = c.dataset.tint; g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = "destination-in"; g.drawImage(c.sh.img, q[0], q[1], q[2], q[3], q[4] - c.box[0], q[5] - c.box[1], q[2], q[3]); g.globalCompositeOperation = "source-over";
      }
    } catch (_) { /* 그림을 못 받으면 다음 번에 다시 */ } finally { c.busy = false; }
  }
  setInterval(() => document.hidden || document.querySelectorAll("canvas[data-spr]").forEach(paint), 80);

  /** 첫 화면을 보는 동안 마을 그림을 미리 받아 둔다. last: 지난번 모습 [장비, 장식, 직업] */
  async function warm(last) {
    const m = await json("town"), cols = Math.round((m.w * 80) / 1200), rows = Math.ceil((m.h * m.se * 80) / 1200);
    await Promise.all([json("forest"), image("forest-props"), image("town-props"), ...Array.from({ length: cols * rows }, (_, i) => image(`town-ground-${i % cols}-${Math.floor(i / cols)}`))]);
    await hero(...(last ? [last[0], last[1], "", last[2]] : [{}, null, "", 0]));
  }

  /** 떠나온 사냥터의 땅 그림은 기억에서 지운다 (다시 가면 브라우저 저장본에서 읽는다) */
  const forget = (n) => Object.keys(memo).forEach((k) => (k === "j:" + n || k.startsWith(`i:${n}-`)) && delete memo[k]);
  window.ADV_SPRITE = { warm, forget, sheet, json, image, hero, heroTag, mobTag, look: (eq, deco, job) => layers(eq || {}, deco, job || 0).join() };
})();
