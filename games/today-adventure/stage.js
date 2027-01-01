/**
 * 오늘의 모험가 — 무대를 켜고 바깥(game.js)과 잇는다. 그리기는 world.js 가 한다.
 *  ADV_STAGE.start(부모) → setHero · town · hunt(정보) · fight(전투) · stopFight
 */
(() => {
  "use strict";
  const A = window.ADV_ART;
  const RES = 1.7; // SVG 를 그림으로 바꿀 때 배율

  /** 이펙트 SVG → 텍스처 */
  async function tex(scene, key, svg, w, h) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", `<svg width="${Math.round(w * RES)}" height="${Math.round(h * RES)}" `));
    await img.decode();
    const c = document.createElement("canvas");
    c.width = Math.round(w * RES);
    c.height = Math.round(h * RES);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    scene.textures.addCanvas(key, c);
  }
  const fxSvg = (w, h, f) => { const k = A.kit(); return A.wrap(f(k), k.defs, w, h); };
  const FX = {
    slash: [200, 200, (k) => `<path d="M30,150 Q60,20 180,30 Q110,60 80,170 Q60,176 30,150 Z" fill="${k.lin("#ffffff", "#ffd97a", 1, 0)}"/><path d="M44,146 Q74,40 164,36 Q100,64 76,150 Z" fill="#fff"/>`],
    ring: [200, 200, (k) => `<circle cx="100" cy="100" r="84" fill="none" stroke="${k.lin("#ffffff", "#5ff0dc", 1, 1)}" stroke-width="20" stroke-dasharray="330 200" stroke-linecap="round"/><circle cx="100" cy="100" r="66" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="180 230" stroke-linecap="round"/>`],
    shield: [200, 200, (k) => `<circle cx="100" cy="100" r="94" fill="${k.rad("rgba(255,255,255,.1)", "rgba(120,180,255,.22)", "rgba(80,150,255,.75)", 0.5, 0.5)}"/><circle cx="100" cy="100" r="91" fill="none" stroke="#d8ecff" stroke-width="5"/><path d="M42,66 Q56,34 92,24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`],
    aura: [200, 200, (k) => `<circle cx="100" cy="100" r="98" fill="${k.glow("#c06bff", 0.95)}"/>`],
    warn: [200, 200, (k) => `<circle cx="100" cy="100" r="98" fill="${k.glow("#ff3a3a", 0.95)}"/>`],
    star: [60, 60, (k) => k.P("M30,4 L37,22 L56,23 L41,35 L46,54 L30,43 L14,54 L19,35 L4,23 L23,22 Z", "#ffe98a", 3, "#fff")],
    puff: [60, 60, (k) => `<circle cx="30" cy="30" r="26" fill="${k.rad("#fff", "#f3ecff", "#cfc3e6")}"/>`],
    spark: [40, 40, (k) => `<circle cx="20" cy="20" r="19" fill="${k.glow("#fff3b0", 1)}"/><circle cx="20" cy="20" r="6" fill="#fff"/>`],
    coin: [50, 50, (k) => k.E(25, 25, 20, 20, k.rad("#fff6b8", "#ffc93a", "#d68a12"), 4, "#a8640c") + k.E(25, 25, 11, 11, "none", 3, "#d68a12")],
    orb: [60, 60, (k) => `<circle cx="30" cy="30" r="29" fill="${k.glow("#fff", 0.9)}"/><circle cx="30" cy="30" r="12" fill="#fff"/>`],
    drop: [40, 40, (k) => k.P("M20,4 Q34,22 32,28 Q28,38 20,38 Q10,38 8,28 Q8,20 20,4 Z", k.rad("#fff", "#e4e4e4", "#bdbdbd"), 0, "none")],
    claw: [120, 120, () => `<path d="M20,12 Q70,40 92,108 Q50,60 20,12 Z M50,6 Q98,36 112,92 Q80,46 50,6 Z M6,36 Q46,60 62,114 Q28,74 6,36 Z" fill="#fff"/>`],
    leaf: [40, 40, (k) => `<path d="M4,20 Q18,2 36,18 Q22,36 4,20 Z" fill="${k.lin("#ffe9f2", "#ffa8c8")}"/>`],
    burst: [200, 200, (k) => `<path d="M100,4 L116,66 L168,28 L134,82 L196,100 L134,118 L168,172 L116,134 L100,196 L84,134 L32,172 L66,118 L4,100 L66,82 L32,28 L84,66 Z" fill="${k.rad("#fff", "#fff0a0", "#ffb03a", 0.5, 0.5)}"/>`],
  };

  // 화질 단계: 화면 배율에 곱하는 값. 느린 기기는 watch 가 한 칸씩 낮추고, 정한 값을 이 기기에 일주일 기억한다
  const Q = [1, 0.7, 0.5, 0.38], QKEY = "adv-quality";
  let q = (() => { try { const [q, d] = JSON.parse(localStorage.getItem(QKEY)); return Date.now() - d < 6048e5 && Q[q] ? q : 0; } catch (_) { return 0; } })();

  const on = {};
  let game, scene, wake;
  const booted = new Promise((r) => (wake = r));
  window.ADV_STAGE = {
    /** world.js 가 그림을 그리기 전에 부른다 */
    fx: (s) => Promise.all(Object.entries({ ...FX, ...window.ADV_SPELLS.svg }).map(([n, [w, h, f]]) => tex(s, "fx-" + n, fxSvg(w, h, f), w, h))),
    _world(s) { s.ready.then(() => { scene = s; wake(); }).catch((e) => { console.warn("adventure world:", e); on.fail && on.fail(); }); },
    cssWidth: () => window.ADV_STAGE.parent && window.ADV_STAGE.parent.clientWidth,
    canMove: () => true,
    autoHunt: () => true,
    folk: {}, mark: () => null, exitName: () => "",
    attack: () => scene && scene.attack(),
    inset: () => [0, 0],
    start(parent) {
      game = new Phaser.Game({
        type: Phaser.AUTO, parent, backgroundColor: "#7fd0ff", scene: window.ADV_WORLD, banner: false,
        scale: { mode: Phaser.Scale.NONE, width: 10, height: 10 },
        render: { antialias: true, antialiasGL: false, powerPreference: "high-performance" },
        input: { keyboard: false, mouse: false, touch: false, gamepad: false }, audio: { noAudio: true }, fps: { target: 60 },
      });
      new ResizeObserver(() => this.refit()).observe(parent);
      this.parent = parent;
      return booted.then(() => { this.refit(); this.watch(); });
    },
    /** 장식 효과(햇살 · 꽃가루 · 창 그림자)를 줄여야 하는 기기 */
    get lite() { return q > 0; },
    /** 2초씩 재서 느리면 화질을 한 칸 낮춘다. 낮춰도 안 빨라지면(절전 30fps 등) 되돌리고 그만둔다 */
    watch() {
      let n = 0, t0 = 0, slow = 0, was = 0, end = false, at = "", hold = 0;
      const set = (v) => { q = v; document.documentElement.classList.toggle("adv-lite", q > 0); this.refit(); try { localStorage.setItem(QKEY, JSON.stringify([q, Date.now()])); } catch (_) { /* 기억 못 해도 된다 */ } };
      set(q);
      const tick = (t) => {
        if (end) return;
        requestAnimationFrame(tick);
        if (document.hidden || !game.loop.running) { t0 = 0; return; }
        // 새 곳을 불러오는 동안 잠깐 끊기는 것은 느린 기기라는 뜻이 아니다
        if (scene.place !== at || scene.want !== scene.place || scene.mode === "idle") { at = scene.place; hold = t + 4000; }
        if (t < hold) { t0 = 0; return; }
        if (!t0) { t0 = t; n = 0; return; }
        n++;
        if (t - t0 < 2000) return;
        const fps = (n * 1000) / (t - t0);
        t0 = 0;
        if (was) { // 방금 낮춘 결과
          if (fps < was * 1.15) { set(q - 1); end = true; return; }
          was = 0;
        }
        slow = fps < 42 ? slow + 1 : 0;
        if (slow < 2) return;
        slow = 0;
        if (q === Q.length - 1) { end = true; return; }
        was = fps;
        set(q + 1);
      };
      requestAnimationFrame(tick);
    },
    /** 화면 배율(최대 2.5배)만큼 또렷하게 */
    refit() {
      const w = this.parent.clientWidth, h = this.parent.clientHeight;
      if (!w || !h || !game.scale) return;
      const d = Math.max(0.6, Math.min(2.5, window.devicePixelRatio || 1) * Q[q]);
      if (Math.abs(game.scale.width - w * d) > 1 || Math.abs(game.scale.height - h * d) > 1) game.scale.resize(Math.round(w * d), Math.round(h * d));
      game.canvas.style.width = w + "px";
      game.canvas.style.height = h + "px";
    },
    hp: () => 1,
    stats: () => ({ aspd: 100, crit: 50 }),
    on: (k, f) => (on[k] = f),
    emit: (k, v) => on[k] && on[k](v),
    setHero: (e, d, j) => scene.setHero(e, d, j),
    setPet: (a, e) => scene.setPet(a, e),
    /** 사냥터에서 스킬 쓰기 */
    cast: (i) => scene && scene.skill(i),
    hunt: (i) => { scene.fit(); return scene.hunt(i); },
    town: () => scene.town(),
    others: (l) => scene.others(l),
    speak: (t) => scene.speak(scene.hero, t),
    fight: (b, z, end) => scene.fight(b, z, end),
    stopFight: () => scene.stopFight(),
    sleep(v) { if (!game || !scene) return; if (v) game.loop.sleep(); else game.loop.wake(); },
    levelUp: () => scene.levelUp(),
    get scene() { return scene; },
    get fps() { return game.loop.actualFps; },
  };
})();
