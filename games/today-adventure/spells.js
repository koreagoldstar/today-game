/**
 * 오늘의 모험가 — 레벨 14 · 24 · 36 에 배우는 스킬의 화려한 효과. 보여 주기만 한다 (피해 계산은 battle.js · 서버).
 *  svg: stage.js 가 그림으로 바꿔 fx-이름 으로 올린다 · at: 첫 타격까지 걸리는 시간과 다음 타격 사이(ms)
 *  play(장면, 스킬, 맞는 몬스터들): 스킬 하나의 효과를 처음부터 끝까지 그린다
 */
(() => {
  "use strict";
  const FX = 1.7, TOP = 6300, FLOOR = 6; // FX: stage.js 이펙트 그림의 배율
  const { sin, cos, PI, random, atan2, hypot } = Math;
  const rnd = (a, b) => a + random() * (b - a);
  const poly = (n, r, a0, r2) => Array.from({ length: n }, (_, i) => { const a = a0 + (i * 2 * PI) / n, q = r2 && i % 2 ? r2 : r; return `${(150 + cos(a) * q).toFixed(1)},${(150 + sin(a) * q).toFixed(1)}`; }).join(" ");
  const svg = {
    // 마법진: 흰색으로 그려 두고 스킬마다 물들인다
    circle: [300, 300, (k) => `<circle cx="150" cy="150" r="146" fill="${k.glow("#ffffff", 0.35)}"/><g fill="none" stroke="#fff"><circle cx="150" cy="150" r="140" stroke-width="6"/><circle cx="150" cy="150" r="126" stroke-width="2"/><circle cx="150" cy="150" r="112" stroke-width="11" stroke-dasharray="4 13 18 9 7 14 26 10"/><circle cx="150" cy="150" r="100" stroke-width="3"/><polygon points="${poly(3, 98, -PI / 2)}" stroke-width="4"/><polygon points="${poly(3, 98, PI / 2)}" stroke-width="4"/><circle cx="150" cy="150" r="46" stroke-width="4"/></g><polygon points="${poly(8, 38, 0, 14)}" fill="#fff"/>`],
    wave: [200, 200, () => `<defs><radialGradient id="wv"><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#wv)"/>`],
    beam: [100, 320, () => `<defs><linearGradient id="bh"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".38" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff"/><stop offset=".62" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="bv" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="bm"><rect width="100" height="320" fill="url(#bv)"/></mask></defs><rect width="100" height="320" fill="url(#bh)" mask="url(#bm)"/>`],
    cut: [320, 60, () => `<defs><linearGradient id="ct"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M0,34 Q170,-14 320,26 Q170,16 0,34 Z" fill="url(#ct)"/><path d="M20,40 Q170,14 306,34 Q170,30 20,40 Z" fill="url(#ct)" opacity=".6"/>`],
    blade: [130, 420, (k) => `<path d="M65,416 L38,360 L42,128 L88,128 L92,360 Z" fill="${k.lin("#fffdf0", "#ffd75a", 1, 0)}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M65,400 L65,132 L86,132 L89,358 Z" fill="#fff" opacity=".55"/><path d="M58,150 L72,150 L70,336 L65,350 L60,336 Z" fill="#7fd8ff"/><path d="M8,112 Q34,136 65,118 Q96,136 122,112 L116,136 Q92,152 65,140 Q38,152 14,136 Z" fill="${k.lin("#fff2b0", "#e39a22", 0, 1)}" stroke="#a8640c" stroke-width="3"/><rect x="55" y="38" width="20" height="78" rx="8" fill="#8a5a3a" stroke="#5b3620" stroke-width="3"/><circle cx="65" cy="26" r="19" fill="${k.rad("#fff", "#7fe0ff", "#2f8fd8")}" stroke="#e39a22" stroke-width="6"/>`],
    crack: [320, 130, () => `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#4a2410" stroke-width="17"><path d="M160,65 L118,50 L84,68 L46,48 L8,58 M160,65 L196,82 L232,62 L272,80 L312,68 M160,65 L142,96 L96,104 L74,122 M160,65 L186,38 L226,30 L246,10 M118,50 L98,24 L60,16"/></g><g stroke="#ff9a2c" stroke-width="9"><path d="M160,65 L118,50 L84,68 L46,48 L8,58 M160,65 L196,82 L232,62 L272,80 L312,68 M160,65 L142,96 L96,104 L74,122 M160,65 L186,38 L226,30 L246,10 M118,50 L98,24 L60,16"/></g><g stroke="#fff3b0" stroke-width="3.5"><path d="M160,65 L118,50 L84,68 L46,48 M160,65 L196,82 L232,62 L272,80 M160,65 L142,96 L96,104 M160,65 L186,38 L226,30"/></g></g>`],
    rock: [90, 80, (k) => `<path d="M12,52 L22,18 L50,6 L78,24 L84,54 L58,74 L26,72 Z" fill="${k.lin("#c99a68", "#7a4c30", 0, 1)}" stroke="#4a2c1c" stroke-width="4" stroke-linejoin="round"/><path d="M22,18 L50,6 L56,30 L32,40 Z" fill="#e6bf8a"/>`],
    bird: [340, 260, (k) => `<path d="M176,120 Q120,20 14,6 Q40,34 34,44 Q62,56 54,70 Q88,78 78,94 Q112,98 106,116 Q132,124 168,150 Z M176,132 Q120,230 26,256 Q52,226 46,216 Q74,206 68,192 Q98,186 92,170 Q122,166 118,150 Q142,142 170,120 Z" fill="${k.lin("#ff4a1c", "#ffd24a", 1, 0)}" stroke="#fff0b0" stroke-width="4" stroke-linejoin="round"/><path d="M190,130 Q110,112 20,130 Q110,150 190,134 Z" fill="#ff7a2c"/><path d="M150,130 Q206,84 262,104 Q290,92 304,112 L334,128 L302,138 Q286,158 258,152 Q204,174 150,130 Z" fill="${k.lin("#ff9a2c", "#fff3b0", 1, 0)}" stroke="#fff6cf" stroke-width="4" stroke-linejoin="round"/><path d="M262,104 Q250,82 226,78 Q240,92 244,106 Z M276,100 Q270,78 250,66 Q258,86 260,104 Z" fill="#ffd24a"/><circle cx="288" cy="118" r="6" fill="#5b1a10"/><circle cx="290" cy="116" r="2.2" fill="#fff"/>`],
    ice: [170, 190, (k) => `<g stroke="#eafaff" stroke-width="4" stroke-linejoin="round"><path d="M34,186 L10,112 L30,70 L52,112 L62,186 Z M136,186 L160,104 L142,60 L118,108 L108,186 Z" fill="${k.lin("#d8f4ff", "#5aa8f0", 0, 1)}"/><path d="M52,186 L42,72 L84,6 L126,72 L118,186 Z" fill="${k.lin("#f2fcff", "#6cbcff", 0, 1)}"/></g><path d="M84,6 L126,72 L118,186 L88,186 Z" fill="#3f8fe0" opacity=".32"/><path d="M58,82 L82,34 L78,96 L66,170 Z" fill="#fff" opacity=".75"/>`],
    flake: [60, 60, () => `<g stroke="#fff" stroke-width="5" stroke-linecap="round">${[0, 60, 120].map((a) => `<g transform="rotate(${a} 30 30)"><path d="M30,4 V56 M21,11 L30,19 L39,11 M21,49 L30,41 L39,49" fill="none"/></g>`).join("")}</g>`],
    moon: [260, 260, (k) => `<circle cx="130" cy="130" r="128" fill="${k.glow("#bcd0ff", 0.75)}"/><path d="M162,34 A100,100 0 1 0 224,168 A82,82 0 1 1 162,34 Z" fill="${k.lin("#fffbe0", "#ffd76a", 0, 1)}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><circle cx="84" cy="150" r="10" fill="#f0c04a" opacity=".6"/><circle cx="112" cy="192" r="7" fill="#f0c04a" opacity=".6"/>`],
    hammer: [240, 330, (k) => `<rect x="108" y="116" width="24" height="206" rx="10" fill="${k.lin("#fff2c0", "#c8841e", 1, 0)}" stroke="#8a560c" stroke-width="4"/><rect x="26" y="14" width="188" height="112" rx="20" fill="${k.lin("#fffbe6", "#ffc93e", 0, 1)}" stroke="#fff" stroke-width="6"/><rect x="26" y="14" width="34" height="112" rx="14" fill="#fff" opacity=".6"/><path d="M120,30 V110 M88,62 H152" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="M120,30 V110 M88,62 H152" stroke="#f0a020" stroke-width="7" stroke-linecap="round"/><circle cx="120" cy="318" r="12" fill="#ffe28a"/>`],
    wing: [190, 230, (k) => `<g fill="${k.lin("#ffffff", "#ffe9a8", 0, 1)}" stroke="#fff" stroke-width="3" stroke-linejoin="round"><path d="M8,206 Q4,70 120,8 Q188,-4 182,34 Q120,60 70,130 Q40,170 8,206 Z"/><path d="M8,208 Q40,120 178,62 Q184,92 120,120 Q60,150 8,208 Z"/><path d="M8,212 Q60,150 158,120 Q160,150 100,168 Q50,184 8,212 Z"/><path d="M8,216 Q60,182 126,172 Q118,200 70,208 Q36,214 8,216 Z"/></g>`],
    fist: [120, 110, (k) => `<path d="M16,40 Q14,18 34,18 Q40,8 54,12 Q64,4 76,12 Q92,8 96,24 Q112,26 110,46 L106,78 Q100,100 74,100 L42,100 Q18,96 16,70 Z" fill="${k.lin("#ffffff", "#ffd79a", 0, 1)}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M36,22 V48 M56,16 V46 M77,16 V46 M22,58 Q58,48 84,58 Q92,72 74,76 H48" fill="none" stroke="#c07a34" stroke-width="5" stroke-linecap="round"/>`],
    meteor: [180, 320, (k) => `<path d="M90,4 Q150,150 158,238 Q160,310 90,316 Q20,310 22,238 Q30,150 90,4 Z" fill="${k.lin("rgba(255,70,30,0)", "#ff5a1c", 0, 1)}"/><path d="M90,90 Q130,190 134,244 Q132,304 90,306 Q48,304 46,244 Q50,190 90,90 Z" fill="${k.lin("rgba(255,220,90,0)", "#ffd84a", 0, 1)}"/><path d="M52,256 L64,222 L94,212 L124,228 L130,262 L108,292 L74,292 Z" fill="${k.lin("#8a5478", "#4a2440", 0, 1)}" stroke="#ffe9a0" stroke-width="5" stroke-linejoin="round"/><circle cx="82" cy="246" r="9" fill="#371a30"/><circle cx="106" cy="266" r="7" fill="#371a30"/>`],
  };
  const at = { combo: [230, 95], quake: [480, 0], skysword: [820, 0], volley: [330, 80], breeze: [420, 0], phoenix: [900, 0], frost: [420, 0], moon: [620, 0], meteor: [720, 230], judge: [700, 0], angel: [480, 0], heaven: [600, 260], flurry: [230, 62], uprise: [420, 0], kiwave: [720, 110] };

  function play(s, k, M) {
    const H = s.hero, dir = H.flip ? -1 : 1, lite = s.api.lite, E = s.em, big = Math.min(1.25, s.big);
    const live = M.filter((m) => m.im.active);
    // 가운데: 맞는 몬스터들의 한복판, 없으면 내 앞
    const C = live.length ? { x: live.reduce((a, m) => a + m.sx, 0) / live.length, y: live.reduce((a, m) => a + m.sy, 0) / live.length } : { x: H.sx + 90 * dir, y: H.sy };
    const spots = live.length ? live.map((m) => ({ x: m.sx, y: m.sy, h: m.K.h })) : [{ ...C, h: 60 }];
    const later = (ms, f) => s.time.delayedCall(ms, f), cam = s.cameras.main;
    const add = (n, x, y, o = {}) => s.add.image(x, y, "fx-" + n).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setDepth(o.d ?? TOP).setTint(o.t ?? 0xffffff).setBlendMode(o.b ? "ADD" : "NORMAL").setScale((o.sx ?? o.s ?? 1) / FX, (o.sy ?? o.s ?? 1) / FX).setAlpha(o.a ?? 1).setAngle(o.r ?? 0).setFlipX(!!o.f);
    /** 움직이고 나면 사라진다. scale 값도 그림 배율로 나눠 준다 */
    const go = (im, to, duration, ease = "Quad.Out", delay = 0, keep) => { const o = { ...to }; for (const q of ["scale", "scaleX", "scaleY"]) if (q in o) o[q] /= FX; s.tweens.add({ targets: im, ...o, duration, ease, delay, onComplete: () => keep || im.destroy() }); return im; };
    const pop = (E1, n, x, y, t) => { E1.setParticleTint(t ?? 0xffffff); E1.explode(lite ? Math.ceil(n / 3) : n, x, y); E1.setParticleTint(0xffffff); };
    // 화면이 통째로 번쩍이면 눈에 해롭다: 옅게 물들였다 천천히 걷는다
    const flash = (r, g, b, ms = 220) => { const f = s.add.rectangle(H.sx, H.sy, 5000, 5000, (r << 16) | (g << 8) | b, 0.3).setDepth(TOP + 60); s.tweens.add({ targets: f, alpha: 0, duration: ms + 160, onComplete: () => f.destroy() }); };
    const shake = (ms, v) => cam.shake(ms, v);
    /** 큰 기술: 둘레가 어두워졌다 밝아진다 */
    const dim = (ms, c = 0x0c0a26, a = 0.5) => { if (s.mode === "fight") a *= 0.5; // 던전은 이미 어둡다
      const r = s.add.rectangle(H.sx, H.sy, 5000, 5000, c).setDepth(TOP - 250).setAlpha(0); s.tweens.add({ targets: r, alpha: a, duration: 180, yoyo: true, hold: ms, onComplete: () => r.destroy() }); };
    /** 바닥 마법진: 돌면서 펴졌다 사라진다 (납작하게 눕힌다) */
    const sigil = (x, y, r, t, ms, flat = 0.56, d = FLOOR) => {
      const box = s.add.container(x, y).setDepth(d).setScale(0.2, 0.2 * flat), im = s.add.image(0, 0, "fx-circle").setTint(t).setScale(r / 150 / FX);
      box.add(im);
      s.tweens.add({ targets: im, angle: 200, duration: ms + 500 });
      s.tweens.add({ targets: box, scaleX: 1, scaleY: flat, duration: 320, ease: "Back.Out" });
      s.tweens.add({ targets: box, alpha: 0, delay: ms, duration: 360, onComplete: () => box.destroy() });
    };
    const wave = (x, y, r, t, ms = 520, flat = 0.56) => go(add("wave", x, y, { s: 0.2, sy: 0.2 * flat, t, b: 1, d: TOP - 5 }), { scaleX: r / 100, scaleY: (r / 100) * flat, alpha: 0 }, ms, "Cubic.Out");
    const pillar = (x, y, w, h, t, ms = 620) => go(add("beam", x, y + 14, { oy: 1, sx: w * 0.2, sy: h, t, b: 1 }), { scaleX: w, alpha: 0 }, ms, "Quad.Out");
    const blast = (x, y, r, t) => { go(add("burst", x, y, { s: 0.3 * r, r: rnd(0, 90), t }), { scale: 1.5 * r, alpha: 0 }, 360); wave(x, y + 30, 130 * r, t, 460); };

    if (k.id === "combo") {
      const T = spots[0], y = T.y - T.h * 0.5, tint = [0xfff0a0, 0xffc04a, 0x9fe8ff, 0xffa06a, 0xffffff];
      dim(420, 0x1a0e20, 0.36); sigil(H.sx, H.sy, 80, 0xffc04a, 600);
      for (let i = 0; i < 5; i++) later(at.combo[0] + i * at.combo[1], () => {
        const a = [-32, 28, -78, 8, -45][i] * dir, z = i === 4 ? 1.7 : 1.15, ms = i === 4 ? 520 : 340;
        const c = [0xffa62e, 0xff6a4a, 0x4ac8ff, 0xffa62e, 0xffd23c][i], o = { sx: 0.4 * z, r: a, f: i % 2 };
        go(add("cut", T.x, y, { ...o, sy: z * 2.1, t: c }), { scaleX: z * 1.15, alpha: 0 }, ms, "Expo.Out"); // 색 띠
        const w = add("cut", T.x, y, { ...o, sy: z }); go(w, { scaleX: z * 1.1 }, 90, "Quad.Out", 0, 1); go(w, { alpha: 0, scaleY: 0.1 }, ms - 90, "Quad.In", 90); // 흰 칼날 자국
        pop(E.star, 6, T.x, y, tint[i]);
        if (i === 4) { blast(T.x, y, 1.2 * big, 0xffd86a); shake(180, 0.008); }
      });
    } else if (k.id === "quake") {
      s.tweens.add({ targets: H, z: 95, duration: 250, ease: "Quad.Out", yoyo: true, hold: 20 }); // 뛰어올랐다가
      later(at.quake[0], () => {
        const g = add("crack", C.x, C.y + 6, { s: 0.3, d: FLOOR }); go(g, { scale: 1.35 * big }, 200, "Cubic.Out", 0, 1); go(g, { alpha: 0 }, 600, "Linear", 900);
        wave(C.x, C.y, 260 * big, 0xffb45a, 560); later(110, () => wave(C.x, C.y, 200 * big, 0xfff0b0, 520));
        for (let i = 0, n = lite ? 5 : 12; i < n; i++) {
          const x = C.x + rnd(-150, 150), y = C.y + rnd(-34, 40), r = add("rock", x, y, { s: 0.1, d: TOP - 20 }), z = rnd(0.35, 0.8);
          go(r, { y: y - rnd(70, 190), scale: z, angle: rnd(-160, 160), x: x + rnd(-40, 40) }, 330, "Quad.Out", i * 12, 1);
          s.tweens.add({ targets: r, y: y + 8, alpha: 0, delay: 350 + i * 12, duration: 340, ease: "Quad.In", onComplete: () => r.destroy() });
        }
        for (const p of spots) pillar(p.x, p.y, 0.9, 0.55, 0xff9a3c, 460);
        pop(E.puff, 22, C.x, C.y, 0xe9cfa0); shake(420, 0.015); flash(255, 210, 140, 130);
      });
    } else if (k.id === "skysword") {
      dim(1000); sigil(C.x, C.y, 190 * big, 0xffd86a, 1150); sigil(C.x, C.y - 330, 120, 0xffe9a0, 700, 0.4, TOP - 30);
      const z = 0.66 * big, b = add("blade", C.x, C.y - 420, { oy: 0.97, s: z, a: 0, d: TOP + 5 }), tail = add("beam", C.x, C.y - 720, { oy: 0.9, sx: 1.8, sy: 1.9, t: 0xffe27a, b: 1, a: 0 });
      s.tweens.add({ targets: b, alpha: 1, y: C.y - 95, duration: 460, ease: "Cubic.Out" }); s.tweens.add({ targets: b, y: C.y - 125, delay: 470, duration: 140 }); // 떠 있다가 뒤로 한 번 당겨
      s.tweens.add({ targets: [b, tail], alpha: 1, y: C.y + 14, delay: 620, duration: 200, ease: "Cubic.In" });
      later(at.skysword[0], () => {
        tail.destroy(); flash(255, 246, 200, 300); shake(520, 0.02);
        pillar(C.x, C.y, 4.2 * big, 2.3, 0xffb43c, 800);
        for (let i = 0; i < 3; i++) later(i * 100, () => wave(C.x, C.y, (300 - i * 60) * big, i ? 0xffe9a0 : 0xffffff, 640));
        const g = add("crack", C.x, C.y + 6, { s: 1.2, d: FLOOR }); go(g, { alpha: 0 }, 700, "Linear", 700);
        for (const p of spots) blast(p.x, p.y - p.h * 0.5, 1.1, 0xffd86a);
        pop(E.star, 26, C.x, C.y - 40, 0xffe27a); go(b, { alpha: 0 }, 520, "Quad.In", 620);
      });
      later(at.skysword[0] + 260, () => { pillar(H.sx, H.sy, 1.4, 0.8, 0x9fffb0, 700); pop(E.spark, 24, H.sx, H.sy - 40, 0xa8ffb0); });
    } else if (k.id === "volley") {
      const T = spots[0], y = T.y - T.h * 0.5, x0 = H.sx + 22 * dir, y0 = H.sy - 48, tint = [0x8fe8ff, 0xffe27a, 0xff9ad8, 0xa8ffb0];
      sigil(x0 + 16 * dir, y0, 62, 0x8fe8ff, 850, 1, TOP - 10);
      for (let i = 0; i < 8; i++) {
        const t = tint[i % 4], fly = 230, arc = (i % 2 ? 1 : -1) * (30 + 26 * (i % 4)), hit = { x: T.x + rnd(-16, 16), y: y + rnd(-22, 22) };
        later(at.volley[0] - fly + i * at.volley[1], () => {
          const a = s.add.image(x0, y0, "w-arrow").setDepth(TOP).setScale(0.95), g = s.add.image(x0, y0, "w-star").setOrigin(0.69, 0.5).setDepth(TOP - 1).setBlendMode("ADD").setTint(t).setScale(0.95);
          let px = x0, py = y0;
          s.tweens.addCounter({ from: 0, to: 1, duration: fly, onUpdate: (w) => {
            const v = w.getValue(), x = x0 + (hit.x - x0) * v, yy = y0 + (hit.y - y0) * v - sin(v * PI) * arc, r = atan2(yy - py, x - px) || (dir < 0 ? PI : 0);
            for (const o of [a, g]) o.setPosition(x, yy).setRotation(r);
            px = x; py = yy;
            if (!lite) pop(E.spark, 1, x, yy, t);
          }, onComplete: () => { a.destroy(); g.destroy(); go(add("burst", hit.x, hit.y, { s: 0.15, t, r: rnd(0, 90) }), { scale: i === 7 ? 1.4 : 0.65, alpha: 0 }, 260); pop(E.star, 4, hit.x, hit.y, t); if (i === 7) { wave(T.x, T.y - 20, 150, 0x8fe8ff); shake(140, 0.006); } } });
        });
      }
    } else if (k.id === "breeze") {
      sigil(H.sx, H.sy, 120, 0x8fffb0, 1000);
      for (let i = 0; i < 4; i++) { // 초록 바람이 몸을 감싸며 올라간다
        const r = add("ring", H.sx, H.sy - 4, { sx: 0.95 - i * 0.12, sy: 0.36, t: i % 2 ? 0xe8ffd8 : 0x6fe88a, b: 1, a: 0 });
        s.tweens.add({ targets: r, alpha: 1, delay: i * 90, duration: 120 }); s.tweens.add({ targets: r, y: H.sy - 125, delay: i * 90, duration: 640, ease: "Sine.Out" }); go(r, { alpha: 0 }, 240, "Linear", 480 + i * 90);
      }
      for (let i = 0, n = lite ? 8 : 22; i < n; i++) {
        const a0 = rnd(0, 2 * PI), im = add("leaf", H.sx, H.sy, { s: rnd(0.35, 0.65), t: [0x7fe08a, 0xd8ff9a, 0xffc8dc][i % 3] }), z = rnd(0, 110), end = rnd(150, 260);
        s.tweens.addCounter({ from: 0, to: 1, delay: i * 14, duration: 950, onUpdate: (w) => { const v = w.getValue(), a = a0 + v * 7, r = 26 + v * v * end; im.setPosition(H.sx + cos(a) * r, H.sy - 20 - z * v + sin(a) * r * 0.5).setAngle(a * 90).setAlpha(v > 0.7 ? (1 - v) / 0.3 : 1); }, onComplete: () => im.destroy() });
      }
      later(at.breeze[0], () => { pillar(H.sx, H.sy, 1.8, 0.85, 0x9fffb0, 760); wave(H.sx, H.sy - 10, 290 * big, 0x9fffb0, 620); pop(E.spark, 30, H.sx, H.sy - 50, 0xb0ffb8); for (const p of spots) if (live.length) go(add("slash", p.x, p.y - p.h * 0.5, { s: 0.5, t: 0x9fffb0, r: rnd(-40, 40) }), { scale: 1.1, angle: 90, alpha: 0 }, 320); });
    } else if (k.id === "phoenix") {
      const T = spots[0], y = T.y - T.h * 0.5, x0 = H.sx + 14 * dir, y0 = H.sy - 70, z = 1.05 * big;
      dim(1050, 0x240a10); sigil(H.sx, H.sy, 130, 0xff9a3c, 700);
      for (let i = 0, n = lite ? 6 : 16; i < n; i++) { const a = rnd(0, 2 * PI), r = rnd(90, 170); go(add("orb", x0 + cos(a) * r, y0 + sin(a) * r, { s: 0.7, t: 0xff9a3c, b: 1, a: 0.9 }), { x: x0, y: y0, scale: 0.15 }, 330, "Quad.In", i * 16); } // 불씨가 모인다
      const b = add("bird", x0, y0, { s: 0.1, a: 0, f: dir < 0 }), g = add("aura", x0, y0, { s: 0.2, t: 0xffa04a, b: 1, a: 0 });
      s.tweens.add({ targets: [b, g], alpha: 1, scaleX: z / FX, scaleY: z / FX, y: y0 - 50, delay: 220, duration: 300, ease: "Back.Out" });
      s.tweens.add({ targets: b, scaleY: (z * 0.62) / FX, delay: 530, duration: 75, yoyo: true, repeat: 2 }); // 날갯짓
      later(540, () => {
        const y1 = y0 - 50, r = atan2(y - y1, (T.x - x0) * dir) * dir;
        b.setRotation(r);
        s.tweens.add({ targets: [b, g], x: T.x, y, duration: at.phoenix[0] - 540, ease: "Cubic.In", onUpdate: (_, o) => { if (o === b) { pop(E.spark, 2, b.x + rnd(-30, 30), b.y + rnd(-20, 20), 0xffa04a); if (!lite) go(add("orb", b.x + rnd(-20, 20), b.y + rnd(-26, 26), { s: rnd(0.8, 1.5), t: 0xff7a2c, b: 1, a: 0.8, d: TOP - 2 }), { scale: 0.1, alpha: 0 }, 380); } } });
      });
      later(at.phoenix[0], () => {
        go(b, { x: T.x + 210 * dir, y: y - 190, alpha: 0, scaleX: 1.5 * z, scaleY: 1.5 * z }, 480, "Quad.Out"); g.destroy(); // 뚫고 날아오른다
        flash(255, 190, 110, 260); shake(460, 0.018); pillar(T.x, T.y, 3.2 * big, 1.6, 0xff9a3c, 760); pillar(T.x, T.y, 1.2, 1.6, 0xfff0b0, 520);
        blast(T.x, y, 1.9 * big, 0xffb04a); later(90, () => blast(T.x, y, 1.3, 0xfff0b0)); wave(T.x, T.y, 280, 0xff8a3c, 680);
        for (let i = 0, n = lite ? 5 : 14; i < n; i++) { const a = rnd(PI, 2 * PI), r = rnd(80, 200), im = add("leaf", T.x, y, { s: rnd(0.5, 0.9), t: i % 2 ? 0xffd24a : 0xff7a3c, r: rnd(0, 360) }); go(im, { x: T.x + cos(a) * r, angle: im.angle + 260 }, 1000, "Quad.Out", 0, 1); s.tweens.add({ targets: im, y: y + sin(a) * r, duration: 360, ease: "Quad.Out" }); go(im, { y: T.y + rnd(-10, 20), alpha: 0 }, 640, "Sine.In", 370); }
      });
    } else if (k.id === "frost") {
      sigil(C.x, C.y, 185 * big, 0x8fd8ff, 1100);
      for (let i = 0, n = lite ? 8 : 24; i < n; i++) { const x = C.x + rnd(-190, 190), y = C.y - rnd(120, 280); go(add("flake", x, y, { s: rnd(0.25, 0.6), r: rnd(0, 60), a: 0.95 }), { x: x + rnd(-40, 40), y: C.y + rnd(-30, 40), angle: 200, alpha: 0.1 }, rnd(700, 1200), "Sine.In", i * 16); }
      later(at.frost[0], () => {
        wave(C.x, C.y, 250 * big, 0xbfeaff, 600); flash(200, 236, 255, 150); shake(240, 0.008);
        // 얼음이 솟아 기절이 끝날 때까지 가둔다
        const hold = k.stun * 100;
        spots.forEach((p, i) => {
          const z = Math.max(0.75, p.h / 120), c = add("ice", p.x, p.y + 12, { oy: 1, sx: z * 0.7, sy: 0.05, a: 0.82, d: TOP - 40 });
          go(c, { scaleX: z, scaleY: z }, 240, "Back.Out", i * 40, 1); pop(E.star, 7, p.x, p.y - 20, 0xbfeaff);
          s.tweens.add({ targets: c, x: c.x + 3, delay: hold - 260, duration: 40, yoyo: true, repeat: 2 });
          later(hold, () => { c.destroy(); pop(E.star, 12, p.x, p.y - p.h * 0.4, 0xbfeaff); pop(E.puff, 6, p.x, p.y - 20, 0xe0f6ff); });
        });
      });
    } else if (k.id === "moon") {
      const T = spots[0], mx = H.sx + 40 * dir, my = H.sy - 270;
      dim(1050, 0x0a1038); sigil(H.sx, H.sy, 115, 0xaec4ff, 1100);
      const m = add("moon", mx, my + 40, { s: 0.3, a: 0, r: -30 }); go(m, { scale: 0.95 * big, alpha: 1, y: my, angle: 0 }, 420, "Back.Out", 0, 1); go(m, { alpha: 0, y: my - 40 }, 420, "Quad.In", 1250);
      for (let i = 0, n = lite ? 6 : 16; i < n; i++) go(add("star", mx + rnd(-230, 230), my + rnd(-70, 130), { s: rnd(0.15, 0.4), t: 0xdfe8ff, b: 1 }), { scale: 0.02, alpha: 0, angle: 120 }, rnd(500, 1000), "Sine.In", 200 + i * 30);
      later(430, () => { pillar(H.sx, H.sy, 2, 1.05, 0xbcd0ff, 1000); pillar(H.sx, H.sy, 0.8, 1.05, 0xffffff, 800); for (let i = 0; i < 4; i++) later(i * 110, () => pop(E.spark, 9, H.sx + rnd(-26, 26), H.sy - rnd(0, 60), 0xbcd8ff)); });
      if (live.length) later(at.moon[0], () => { const y = T.y - T.h * 0.5; pillar(T.x, T.y, 2.4, 1.1, 0xa98cff, 700); pillar(T.x, T.y, 0.9, 1.1, 0xffffff, 460); blast(T.x, y, 1.15, 0xc8b0ff); shake(200, 0.008); pop(E.star, 12, T.x, y, 0xd8c8ff); });
    } else if (k.id === "meteor") {
      const [t0, gap] = at.meteor, fall = 330;
      dim(1550, 0x1a0a30, 0.55); sigil(C.x, C.y, 210 * big, 0xff7a4a, 1650); sigil(C.x + 60, C.y - 360, 170, 0xc08aff, 1300, 0.42, TOP - 30);
      for (let w = 0; w < 4; w++) later(t0 + w * gap - fall, () => {
        const main = spots[w % spots.length], list = [{ x: main.x + rnd(-14, 14), y: main.y, z: 1.05 }];
        for (let i = 0; i < (lite ? 1 : 3); i++) list.push({ x: C.x + rnd(-210, 210), y: C.y + rnd(-60, 70), z: rnd(0.4, 0.7) });
        list.forEach((p, i) => {
          const m = add("meteor", p.x + 250, p.y - 560, { oy: 0.84, s: p.z * big, r: 24 });
          s.tweens.add({ targets: m, x: p.x, y: p.y, delay: i * 45, duration: fall, ease: "Quad.In", onComplete: () => {
            m.destroy(); blast(p.x, p.y - 14, 1.35 * p.z * big, i ? 0xff9a5a : 0xffc04a);
            if (!i) { shake(200, w === 3 ? 0.018 : 0.01); pillar(p.x, p.y, 1.7, 0.7, 0xff8a3c, 420); wave(p.x, p.y, w === 3 ? 300 : 190, 0xffa04a, 540); if (w === 3) flash(255, 200, 140, 240); pop(E.puff, 6, p.x, p.y, 0xd8b0a0); }
            pop(E.star, i ? 3 : 9, p.x, p.y - 14, 0xffc04a);
          } });
        });
      });
    } else if (k.id === "judge") {
      const T = spots[0], z = 0.62 * big, low = T.y + 8 - 250 * z; // 망치 머리 바닥이 땅에 닿는 높이
      dim(800, 0x201808, 0.42); sigil(T.x, T.y, 130 * big, 0xffd86a, 1000);
      const h = add("hammer", T.x, low - 300, { oy: 0.2, s: z, a: 0, r: -150 * dir, d: TOP + 5 }); h.setFlipY(true); // 머리가 아래로
      s.tweens.add({ targets: h, alpha: 1, angle: 0, duration: 420, ease: "Back.Out" }); s.tweens.add({ targets: h, y: low, delay: 500, duration: 200, ease: "Cubic.In" });
      later(at.judge[0], () => {
        flash(255, 240, 180, 180); shake(380, 0.016); blast(T.x, T.y - T.h * 0.4, 1.4 * big, 0xffd86a); pillar(T.x, T.y, 2.6 * big, 1.3, 0xffcf5a, 640);
        const g = add("crack", T.x, T.y + 6, { s: 0.9, d: FLOOR }); go(g, { alpha: 0 }, 600, "Linear", 500);
        wave(T.x, T.y, 280, 0xffe9a0, 620); pop(E.star, 18, T.x, T.y - 30, 0xffe27a); go(h, { alpha: 0, y: low - 34 }, 340, "Quad.In", 220);
      });
    } else if (k.id === "angel") {
      dim(620, 0x1a1a30, 0.34); sigil(H.sx, H.sy, 120, 0xfff0b0, 1000);
      for (const f of [-1, 1]) { // 등 뒤에서 하얀 날개가 펼쳐져 나를 감싼다
        const w = add("wing", H.sx + 8 * f, H.sy - 34, { ox: f < 0 ? 0.96 : 0.04, oy: 0.92, s: 0.15, a: 0, f: f < 0, d: H.im.depth - 1 });
        go(w, { scale: 0.72 * big, alpha: 1 }, 380, "Back.Out", 0, 1); s.tweens.add({ targets: w, angle: 12 * f, delay: 400, duration: 200, yoyo: true, repeat: 1 }); go(w, { alpha: 0 }, 300, "Quad.In", 1100);
      }
      for (let i = 0, n = lite ? 6 : 18; i < n; i++) go(add("leaf", H.sx + rnd(-150, 150), H.sy - rnd(130, 220), { s: rnd(0.3, 0.6), r: rnd(0, 360) }), { y: H.sy + rnd(-10, 30), angle: 300, alpha: 0.1 }, rnd(800, 1300), "Sine.In", i * 24); // 깃털
      later(at.angel[0], () => { pillar(H.sx, H.sy, 2, 1, 0xfff0b0, 820); wave(H.sx, H.sy, 280 * big, 0xfff3c0, 640); pop(E.spark, 26, H.sx, H.sy - 50, 0xfff0b0); if (live.length) for (const p of spots) { pillar(p.x, p.y, 1.1, 0.7, 0xffe27a, 480); pop(E.star, 5, p.x, p.y - p.h * 0.5, 0xffe9a0); } });
    } else if (k.id === "heaven") {
      const [t0, gap] = at.heaven;
      dim(1150, 0x1a1c3c, 0.5); sigil(C.x, C.y, 200 * big, 0xffe9a0, 1300); sigil(C.x, C.y - 340, 170, 0xffffff, 1150, 0.36, TOP - 30);
      for (let w = 0; w < 3; w++) later(t0 + w * gap, () => {
        const last = w === 2;
        for (const p of spots) { pillar(p.x, p.y, last ? 2.3 : 1.5, 1.7, 0xffdf7a, 520); pillar(p.x, p.y, 0.6, 1.7, 0xffffff, 380); pop(E.star, 5, p.x, p.y - p.h * 0.4, 0xffe9a0); }
        if (!lite) for (let i = 0; i < 4; i++) pillar(C.x + rnd(-190, 190), C.y + rnd(-50, 60), rnd(0.4, 0.8), 1.6, 0xfff3c0, 420);
        wave(C.x, C.y, last ? 310 : 200, 0xfff0b0, 560); shake(last ? 380 : 160, last ? 0.015 : 0.007);
        if (last) { flash(255, 248, 215, 280); pillar(H.sx, H.sy, 1.4, 0.9, 0x9fffb0, 700); pop(E.spark, 20, H.sx, H.sy - 40, 0xc8ffc8); }
      });
    } else if (k.id === "flurry") {
      const T = spots[0], y = T.y - T.h * 0.5;
      sigil(H.sx, H.sy, 78, 0x7fd0ff, 800);
      for (let i = 0; i < 10; i++) later(at.flurry[0] + i * at.flurry[1], () => {
        const last = i === 9, a = rnd(-0.7, 0.7), z = last ? 1.5 : rnd(0.55, 0.85), fy = y + sin(a) * 70;
        const f = add("fist", H.sx + 20 * dir, H.sy - 56 + a * 26, { s: z * 0.6, t: i % 2 ? 0xbfe8ff : 0xfff0c0, f: dir < 0, r: a * 30 * dir });
        go(f, { x: T.x - 12 * dir, y: fy, scale: z }, last ? 110 : 70, "Quad.In", 0, 1); go(f, { alpha: 0, scale: z * 1.3 }, 130, "Quad.Out", last ? 110 : 70);
        later(60, () => { go(add("burst", T.x + rnd(-22, 22), fy, { s: 0.15, r: rnd(0, 90), t: 0x9fe0ff }), { scale: last ? 1.4 : 0.6, alpha: 0 }, 220); if (last) { blast(T.x, y, 1.3 * big, 0x8fd8ff); shake(200, 0.01); pop(E.star, 14, T.x, y, 0xcfeeff); } });
      });
    } else if (k.id === "uprise") {
      s.tweens.add({ targets: H, z: 150, duration: 420, delay: 80, ease: "Quad.Out", yoyo: true, hold: 60 });
      sigil(C.x, C.y, 170 * big, 0x7fd8ff, 900);
      for (let i = 0, n = lite ? 5 : 9; i < n; i++) { // 땅에서 감겨 올라가는 회오리
        const r = add("ring", C.x, C.y, { sx: 0.5 + i * 0.13, sy: 0.2 + i * 0.045, t: i % 2 ? 0xffffff : 0x6fd0ff, b: 1, a: 0, r: i * 40 });
        s.tweens.add({ targets: r, alpha: 0.95, y: C.y - i * 30, delay: 120 + i * 35, duration: 260, ease: "Quad.Out" }); go(r, { alpha: 0, angle: r.angle + 260 }, 420, "Quad.In", 480 + i * 35);
      }
      later(at.uprise[0], () => {
        for (const m of live) if (!m.boss) s.tweens.add({ targets: m, z: 90, duration: 230, ease: "Quad.Out", yoyo: true });
        wave(C.x, C.y, 260 * big, 0x9fe4ff, 560); shake(260, 0.01); pop(E.puff, 18, C.x, C.y, 0xe4f6ff); pop(E.leaf, 14, C.x, C.y - 60, 0xbfeaff);
        for (const p of spots) blast(p.x, p.y - p.h * 0.6, 0.9, 0x9fe4ff);
      });
    } else if (k.id === "kiwave") {
      const [t0, gap] = at.kiwave, x0 = H.sx + 40 * dir, y0 = H.sy - 54, end = C.x + 260 * dir;
      dim(1250, 0x081a34); sigil(H.sx, H.sy, 120, 0x6fc8ff, 1000);
      const o = add("orb", x0, y0, { s: 0.2, t: 0x7fd8ff, b: 1 }), core = add("orb", x0, y0, { s: 0.1, b: 1 });
      go(o, { scale: 3.4 * big }, t0 - 160, "Quad.In", 0, 1); go(core, { scale: 1.7 }, t0 - 160, "Quad.In", 0, 1); // 두 손 사이로 기운이 모인다
      for (let i = 0, n = lite ? 6 : 18; i < n; i++) { const a = rnd(0, 2 * PI), r = rnd(90, 190); go(add("orb", x0 + cos(a) * r, y0 + sin(a) * r, { s: 0.6, t: 0x8fdcff, b: 1 }), { x: x0, y: y0, scale: 0.1 }, 320, "Quad.In", i * 18); }
      later(t0 - 110, () => {
        const y1 = C.y - 40, r = (atan2(y1 - y0, Math.abs(end - x0)) * 180) / PI * dir, long = hypot(end - x0, y1 - y0) / 320;
        [[2.6, 0x3f9cff], [1.5, 0x9fe4ff], [0.7, 0xffffff]].forEach(([w, t]) => { const b = add("beam", x0, y0, { oy: 1, sx: w * big, sy: 0.1, t, b: 1, r: 90 * dir + r }); go(b, { scaleY: long }, 130, "Quad.Out", 0, 1); s.tweens.add({ targets: b, scaleX: (w * big * 1.18) / FX, delay: 130, duration: 70, yoyo: true, repeat: 2 }); go(b, { scaleX: 0, alpha: 0 }, 240, "Quad.In", 90 + gap * 5); });
        go(o, { alpha: 0 }, 300, "Quad.In", gap * 5); go(core, { alpha: 0 }, 300, "Quad.In", gap * 5);
      });
      for (let i = 0; i < 5; i++) later(t0 + i * gap, () => { for (const p of spots) { go(add("burst", p.x + rnd(-20, 20), p.y - p.h * 0.5 + rnd(-16, 16), { s: 0.3, t: 0x9fe4ff, r: rnd(0, 90) }), { scale: i === 4 ? 1.7 : 0.9, alpha: 0 }, 280); pop(E.star, 4, p.x, p.y - p.h * 0.5, 0xbfecff); } shake(120, i === 4 ? 0.016 : 0.007); if (i === 4) { flash(180, 225, 255, 240); wave(C.x, C.y, 300, 0x7fd0ff, 620); } });
    }
  }
  window.ADV_SPELLS = { svg, at, play };
})();
