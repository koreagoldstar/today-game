/**
 * 오늘의 모험가 — 살아 있는 필드 (Phaser). 보여 주기만 한다: 보상과 승패는 서버가 정한다.
 * 땅은 38도로 내려다본 대각선 격자. 단위 1 = 80px, x 는 오른쪽 · y 는 화면 위쪽(멀리).
 * 바깥에서는 stage.js 의 ADV_STAGE 로 부른다.
 */
(() => {
  "use strict";
  const B = window.ADV_BALANCE, SPR = window.ADV_SPRITE, SP = window.ADV_SPELLS;
  const PX = 80, D0 = 2000, FX = 1.7; // D0: 북쪽(음수)에서도 땅보다 위에 그려지게
  // FX: stage.js 이펙트 그림의 배율
  const font = "Jua, sans-serif";
  const { sin, cos, abs, min, max, hypot, atan2, PI, random, floor, round } = Math;
  const rnd = (a, b) => a + random() * (b - a);
  const N = { idle: 6, walk: 8, run: 8, atk: 6, skill: 8, hit: 2, die: 6, win: 6, level: 6, shoot: 6, cast: 6, punch: 6, kick: 8 };
  const SWING = ["atk", "shoot", "cast", "atk", "punch"], BIG = ["skill", "shoot", "cast", "skill", "kick"], GLOW = [0xffffff, 0xffffff, 0xffffff, 0xffe08a, 0x7fd0ff]; // 직업마다 다른 공격 · 스킬 동작
  const CALM = ["breeze", "moon", "angel", "heaven"]; // 두 손을 모으는 스킬
  const MN = { idle: 6, walk: 8, atk: 7, hit: 2, die: 6 };
  // 종마다 다른 움직임: 걷는 속도 · 때리는 거리 · 몸 높이 · 맞으면 튀는 것
  const KIND = {
    slime: { v: 1.1, r: 1.0, h: 62, fx: "drop", tint: 0x8fe86a, sh: 0.75 }, mushroom: { v: 1.0, r: 0.95, h: 74, fx: "leaf", tint: 0xffc0a0, sh: 0.7 },
    rabbit: { v: 2.0, r: 1.0, h: 66, fx: "puff", tint: 0xffffff, sh: 0.62 }, wolf: { v: 2.3, r: 1.15, h: 84, fx: "claw", tint: 0xdfe8ff, sh: 0.85 },
    kingslime: { v: 1, r: 1.7, h: 215, fx: "drop", tint: 0x8fffd0, sh: 2.3 },
    bat: { v: 2.1, r: 0.95, h: 104, fx: "claw", tint: 0xb58cff, sh: 0.6 }, bug: { v: 1.5, r: 1.0, h: 58, fx: "leaf", tint: 0x7fd8ff, sh: 0.8 },
    ironguard: { v: 1.2, r: 1.1, h: 104, fx: "claw", tint: 0xe8eef6, sh: 0.8 }, golem: { v: 0.8, r: 1.15, h: 82, fx: "puff", tint: 0xc9b89a, sh: 1.15 },
    zombie: { v: 0.8, r: 1.0, h: 88, fx: "drop", tint: 0x9fd86a, sh: 0.7 }, skeleton: { v: 1.4, r: 1.1, h: 88, fx: "claw", tint: 0xf3efe0, sh: 0.7 },
    ghost: { v: 1.6, r: 1.0, h: 108, fx: "puff", tint: 0x9fd8ff, sh: 0.6 }, cursed: { v: 1.0, r: 1.15, h: 118, fx: "puff", tint: 0xff8ad8, sh: 0.8 },
    fireslime: { v: 1.2, r: 1.0, h: 84, fx: "drop", tint: 0xff8a2a, sh: 0.78 }, firebat: { v: 2.3, r: 0.95, h: 104, fx: "claw", tint: 0xffb03a, sh: 0.6 },
    fireknight: { v: 1.4, r: 1.1, h: 114, fx: "claw", tint: 0xff9a5a, sh: 0.8 }, lavagolem: { v: 0.8, r: 1.15, h: 104, fx: "drop", tint: 0xff6a1f, sh: 1.2 },
    babydragon: { v: 1.6, r: 1.05, h: 82, fx: "drop", tint: 0xff9a5a, sh: 0.85 }, dragonguard: { v: 1.5, r: 1.15, h: 100, fx: "claw", tint: 0x6ff0dc, sh: 0.75 },
    ancient: { v: 1.0, r: 1.1, h: 98, fx: "puff", tint: 0x8ff0ff, sh: 0.7 }, darkknight: { v: 1.6, r: 1.15, h: 92, fx: "claw", tint: 0xc88aff, sh: 0.8 },
    berryslime: { v: 1.2, r: 1.0, h: 66, fx: "drop", tint: 0xff9ac0, sh: 0.7 }, poisonshroom: { v: 1.0, r: 0.95, h: 80, fx: "leaf", tint: 0xc88aff, sh: 0.75 },
    hornrabbit: { v: 2.2, r: 1.0, h: 76, fx: "claw", tint: 0xffffff, sh: 0.68 }, fox: { v: 2.5, r: 1.1, h: 76, fx: "claw", tint: 0xffd0a0, sh: 0.78 },
    miner: { v: 1.3, r: 1.1, h: 92, fx: "claw", tint: 0xffe08a, sh: 0.7 }, crystalbat: { v: 2.2, r: 0.95, h: 112, fx: "claw", tint: 0x9fe8ff, sh: 0.6 },
    goldbug: { v: 1.5, r: 1.05, h: 66, fx: "leaf", tint: 0xffd86a, sh: 0.82 }, mossgolem: { v: 0.9, r: 1.15, h: 64, fx: "leaf", tint: 0x9fd86a, sh: 0.95 },
    swampzombie: { v: 0.9, r: 1.0, h: 96, fx: "drop", tint: 0x7fd8b0, sh: 0.72 }, vampbat: { v: 2.4, r: 0.95, h: 112, fx: "claw", tint: 0xff6a8a, sh: 0.62 },
    wraith: { v: 1.8, r: 1.0, h: 122, fx: "puff", tint: 0xff9ab0, sh: 0.62 }, boneking: { v: 1.5, r: 1.2, h: 122, fx: "claw", tint: 0xffe08a, sh: 0.85 },
    lavabug: { v: 1.5, r: 1.0, h: 80, fx: "drop", tint: 0xff7a3a, sh: 0.8 }, hellhound: { v: 2.6, r: 1.15, h: 104, fx: "claw", tint: 0xffa04a, sh: 0.92 },
    ashmage: { v: 1.1, r: 1.15, h: 122, fx: "drop", tint: 0xffb04a, sh: 0.8 }, firedrake: { v: 1.7, r: 1.1, h: 104, fx: "drop", tint: 0xff7a3a, sh: 0.9 },
    goldslime: { v: 1.3, r: 1.0, h: 82, fx: "drop", tint: 0xffe27a, sh: 0.76 }, moonwolf: { v: 2.6, r: 1.15, h: 92, fx: "claw", tint: 0xe8f4ff, sh: 0.92 },
    frostdrake: { v: 1.7, r: 1.1, h: 96, fx: "puff", tint: 0x9fe0ff, sh: 0.9 }, holygolem: { v: 0.9, r: 1.2, h: 116, fx: "puff", tint: 0xffe8a0, sh: 1.2 },
    crystalgolem: { v: 1, r: 1.8, h: 218, fx: "puff", tint: 0x8fe4ff, sh: 2.8 }, lich: { v: 1, r: 1.8, h: 250, fx: "puff", tint: 0x7dffb0, sh: 2.0 },
    ifrit: { v: 1, r: 1.8, h: 262, fx: "drop", tint: 0xff8a2a, sh: 2.1 }, elderdragon: { v: 1, r: 1.9, h: 215, fx: "claw", tint: 0xffe27a, sh: 3.0 },
    cloudling: { v: 1.2, r: 1.0, h: 70, fx: "puff", tint: 0xffffff, sh: 0.8 }, skybird: { v: 2.4, r: 1.05, h: 84, fx: "leaf", tint: 0x9fe0ff, sh: 0.75 },
    windy: { v: 2.0, r: 1.0, h: 80, fx: "puff", tint: 0xc8ffe8, sh: 0.7 }, skyray: { v: 1.7, r: 1.1, h: 78, fx: "claw", tint: 0xffe27a, sh: 0.9 },
    yeti: { v: 1.4, r: 1.15, h: 68, fx: "puff", tint: 0xe8f6ff, sh: 0.9 }, icecrab: { v: 1.1, r: 1.1, h: 64, fx: "claw", tint: 0x9fe4ff, sh: 0.95 },
    snowflake: { v: 1.6, r: 1.0, h: 74, fx: "puff", tint: 0xd8f4ff, sh: 0.6 }, penguin: { v: 1.7, r: 1.05, h: 76, fx: "claw", tint: 0xc8e0ff, sh: 0.65 },
    starjelly: { v: 1.4, r: 1.0, h: 70, fx: "drop", tint: 0xd0a8ff, sh: 0.6 }, clockwork: { v: 1.2, r: 1.1, h: 68, fx: "claw", tint: 0xffe08a, sh: 0.8 },
    voideye: { v: 1.5, r: 1.05, h: 68, fx: "puff", tint: 0xff9ae0, sh: 0.7 }, comet: { v: 2.6, r: 1.05, h: 78, fx: "drop", tint: 0xffc06a, sh: 0.65 },
    stormking: { v: 1, r: 1.9, h: 220, fx: "leaf", tint: 0x9fe0ff, sh: 2.9 }, frostking: { v: 1, r: 1.8, h: 252, fx: "puff", tint: 0xc8f0ff, sh: 2.2 }, starwhale: { v: 1, r: 1.9, h: 262, fx: "drop", tint: 0xc8a8ff, sh: 2.6 },
  };
  // 정예(e) · 희귀(r) 몬스터는 이 몬스터처럼 움직인다. 키는 그림에서 잰다
  const LIKE = { e: "rabbit mushroom wolf golem skeleton golem skeleton golem zombie skeleton ironguard cursed golem wolf fireknight ashmage golem wolf dragonguard darkknight skybird cloudling golem windy penguin icecrab yeti ironguard comet clockwork voideye darkknight".split(" "), r: "slime mushroom rabbit fox bat bug ironguard bug ghost bat ghost skeleton fireslime firebat babydragon bug slime babydragon babydragon ancient cloudling skyray windy skybird yeti snowflake crystalbat penguin starjelly clockwork voideye comet".split(" ") };
  const kindOf = (art, f) => KIND[art] || { ...KIND[LIKE[art[0]][art.slice(1) - 1]], h: -f["idle-0-0"][5] };
  // 사냥터 이름(지역 순서)과 그곳의 공기: 떨어지는 잎 · 떠다니는 빛 · 등불 · 가운데 기념물 · 햇살 · 땅 밖의 바탕색
  // 땅 이름 = 지역 이름 + 번호 (mine1 …). 지역마다 사냥터가 넷이다
  const AREA = ["forest", "mine", "crypt", "lava", "temple", "sky", "ice", "star"];
  const areaOf = (zone, spot = 0) => AREA[zone] + (spot + 1), zoneOf = (name) => AREA.indexOf(name.slice(0, -1)), fieldOf = (name) => zoneOf(name) * 4 + +name.slice(-1) - 1, airOf = (name) => AIR[name] || AIR[name.slice(0, -1)];
  const AIR = {
    forest: { bg: 0x3f7a4a, leaf: 0xffffff, dust: [0xfff3b0, 0xffffff], lamp: 0xffd070, gem: 0x7ff0ff, ray: 1 },
    mine: { bg: 0x4a4456, leaf: 0, dust: [0x8fe4ff, 0xe0c8ff], lamp: 0xffd070, gem: 0x7fdcff, ray: 0.5 },
    crypt: { bg: 0x34404e, leaf: 0xb49ae8, dust: [0x9fffb8, 0xc8b0ff], lamp: 0x7fffb0, gem: 0x7fffb0, ray: 0.35 },
    lava: { bg: 0x2a2028, leaf: 0, dust: [0xff9a3a, 0xffd86a], lamp: 0xffa040, gem: 0xff9a3a, ray: 0.35 },
    temple: { bg: 0xb8ab90, leaf: 0xffe6a0, dust: [0xfff0a0, 0xffffff], lamp: 0xbff6ff, gem: 0xffe08a, ray: 1.3 },
    sky: { bg: 0x8ec8ea, leaf: 0xffffff, dust: [0xffffff, 0xc8f0ff], lamp: 0xffe6a0, gem: 0x9ff0ff, ray: 1.2 },
    ice: { bg: 0xa8cfe6, leaf: 0xffffff, dust: [0xffffff, 0xbfeaff], lamp: 0xbff0ff, gem: 0x8fe8ff, ray: 0.7 },
    star: { bg: 0x1c1838, leaf: 0xc8a8ff, dust: [0xffe9a0, 0xc8a8ff], lamp: 0xc8b0ff, gem: 0xffd0ff, ray: 0.3 },
  };
  AIR.town = AIR.forest;

  // 마을 사람: 선 자리 · 키
  const FOLK = { elder: [1.7, -3.5, 0.72], smith: [3.6, 1.5, 0.72], guild: [3.0, -1.7, 0.72], cook: [-3.6, -1.5, 0.72], kid: [0.9, 3.1, 0.55] };
  const GATE = 11.6;

  /** 프레임 그림 한 명: 위치 · 방향 · 동작 */
  class Actor {
    constructor(sc, key, frames, counts, sh) {
      Object.assign(this, { sc, key, frames, counts, tone: 0xffffff, x: 0, y: 0, z: 0, d: 0, flip: false, t: 0, anim: "idle", loop: true, dur: 1, flash: 0, path: [] });
      this.shadow = sc.add.image(0, 0, "w-shadow").setDepth(2).setScale(sh);
      this.im = sc.add.image(0, 0, key);
      this.sh = sh;
      this.wide = !!frames["idle-90-0"];
      this.back = !!frames["idle-180-0"];
    }
    skin(key, frames) { this.key = key; this.frames = frames; this.last = null; }
    play(anim, dur, loop = false) {
      if (loop && this.anim === anim && this.loop) { this.dur = dur; return; }
      this.anim = anim; this.dur = dur; this.loop = loop; this.t = 0;
    }
    /** 화면에서 본 방향으로 몸을 돌린다. front: 얼굴이 보이는 쪽을 고른다 */
    look(dx, dy, front) {
      if (!dx && !dy) return;
      const a = atan2(dx, -dy) * (180 / PI), b = abs(a);
      this.flip = a < 0;
      this.d = front || !this.wide ? (b < 25 && this.wide ? 0 : b < 112 ? 45 : 135) : round(b / 45) * 45;
      if (this.d === 180 && !this.back) this.d = 135;
    }
    get busy() { return !this.loop && this.t < this.dur; }
    tick(dt) {
      this.t += dt;
      if (!this.loop && this.t >= this.dur && this.anim !== "die" && this.anim !== "win") this.play("idle", 1.1, true);
      const n = this.counts[this.anim], p = this.t / this.dur, i = this.loop ? floor((p % 1) * n) : min(n - 1, floor(p * n));
      const k = `${this.anim}-${this.d}-${i === 5 && this.anim === "idle" && floor(p) % 3 ? 4 : i}`, // 5번은 눈 감은 그림
        f = this.frames[k];
      if (f && k !== this.last) { this.last = k; this.im.setTexture(this.key, k); }
      if (f) this.im.setOrigin(this.flip ? 1 + f[4] / f[2] : -f[4] / f[2], -f[5] / f[3]).setFlipX(this.flip);
      const X = this.x * PX, Y = -this.y * PX * this.sc.se;
      this.im.setPosition(X, Y - this.z).setDepth(D0 + Y);
      this.shadow.setPosition(X, Y).setScale(this.sh * max(0.45, 1 - this.z / 500));
      if (this.halo) this.halo.setPosition(X, Y - 8);
      if (this.flash > 0 && (this.flash -= dt) <= 0) this.im.setTint(this.tone);
    }
    hit() { this.flash = 0.08; this.im.setTintFill(0xffffff); if (!["atk", "shoot", "cast", "skill", "punch", "kick"].includes(this.anim) || !this.busy) this.play("hit", 0.22); }
    get sx() { return this.x * PX; }
    get sy() { return -this.y * PX * this.sc.se - this.z; }
    show(v) { this.im.setVisible(v); this.shadow.setVisible(v); if (this.halo) this.halo.setVisible(v); return this; }
    alpha(v) { this.im.setAlpha(v); this.shadow.setAlpha(v); if (this.halo) this.halo.setAlpha(v * 0.55); }
    destroy() { this.im.destroy(); this.shadow.destroy(); if (this.plate) this.plate.destroy(); if (this.halo) this.halo.destroy(); }
  }

  class World extends Phaser.Scene {
    constructor() { super({ key: "world", active: true }); }
    create() {
      this.api = window.ADV_STAGE;
      this.t = 0; this.mobs = []; this.guests = new Map(); this.keys = {}; this.mode = "idle"; this.view = { top: 0, bottom: 0 }; this.cx = 0; this.cy = 0; this.drops = []; this.maps = {}; this.props = []; this.lamps = []; this.folk = []; this.old = []; this.job = 0; this.big = 1;
      this.sk = { mp: B.fight.mpMax, cd: [0, 0, 0, 0, 0, 0, 0], guard: 0, shield: 0, focus: 0 }; // 사냥터에서 쓰는 마나 · 다시 쓰기 시간 (0.1초 단위)
      this.scale.on("resize", () => this.fit());
      this.ready = this.boot();
      this.api._world(this);
    }
    async boot() {
      await this.api.fx(this);
      const sh = this.textures.createCanvas("w-shadow", 96, 52), g = sh.getContext(), rg = g.createRadialGradient(48, 48, 6, 48, 48, 46);
      rg.addColorStop(0, "rgba(28,44,48,.55)"); rg.addColorStop(0.6, "rgba(28,44,48,.35)"); rg.addColorStop(1, "rgba(28,44,48,0)");
      g.setTransform(1, 0, 0, 0.54, 0, 0); g.fillStyle = rg; g.fillRect(0, 0, 96, 96); sh.refresh();
      const ray = this.textures.createCanvas("w-ray", 256, 8), q = ray.getContext(), lg = q.createLinearGradient(0, 0, 256, 0);
      lg.addColorStop(0, "rgba(255,246,200,0)"); lg.addColorStop(0.5, "rgba(255,246,200,1)"); lg.addColorStop(1, "rgba(255,246,200,0)");
      q.fillStyle = lg; q.fillRect(0, 0, 256, 8); ray.refresh();
      const gl = this.textures.createCanvas("w-glow", 256, 192), gq = gl.getContext(), gg = gq.createRadialGradient(128, 128, 0, 128, 128, 126);
      gg.addColorStop(0, "rgba(255,255,255,1)"); gg.addColorStop(0.3, "rgba(255,255,255,.42)"); gg.addColorStop(0.65, "rgba(255,255,255,.1)"); gg.addColorStop(1, "rgba(255,255,255,0)");
      gq.setTransform(1, 0, 0, 0.75, 0, 0); gq.fillStyle = gg; gq.fillRect(0, 0, 256, 256); gl.refresh();
      const fa = this.textures.createCanvas("w-fall", 64, 128), fq = fa.getContext(); // 폭포 물줄기 (위아래로 이어진다)
      fq.fillStyle = "rgba(120,205,235,.85)"; fq.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 46; i++) { const x = random() * 64, y = random() * 128, l = rnd(20, 70), w2 = rnd(1, 4); fq.fillStyle = `rgba(${random() < 0.7 ? "240,253,255" : "60,150,200"},${rnd(0.25, 0.8)})`; fq.fillRect(x, y, w2, l); fq.fillRect(x, y - 128, w2, l); }
      const fe = fq.createLinearGradient(0, 0, 64, 0); fe.addColorStop(0, "rgba(0,0,0,0)"); fe.addColorStop(0.2, "#000"); fe.addColorStop(0.8, "#000"); fe.addColorStop(1, "rgba(0,0,0,0)");
      fq.globalCompositeOperation = "destination-in"; fq.fillStyle = fe; fq.fillRect(0, 0, 64, 128); fa.refresh(); // 양옆은 부드럽게
      const ar = this.textures.createCanvas("w-arrow", 64, 20), w = ar.getContext();
      w.lineWidth = 4; w.strokeStyle = "#6b4128"; w.beginPath(); w.moveTo(6, 10); w.lineTo(48, 10); w.stroke();
      w.fillStyle = "#ff7a5c"; w.strokeStyle = "#5b2b1e"; w.lineWidth = 1.5; w.beginPath(); w.moveTo(2, 3); w.lineTo(16, 10); w.lineTo(2, 17); w.closePath(); w.fill(); w.stroke();
      w.fillStyle = "#eef4fb"; w.beginPath(); w.moveTo(46, 3); w.lineTo(63, 10); w.lineTo(46, 17); w.closePath(); w.fill(); w.stroke(); ar.refresh();
      for (const [k, a, b, c] of [["orb", "#ffffff", "#7cc8ff", "60,120,255"], ["fire", "#fff3b0", "#ff9a2e", "255,70,20"], ["star", "#ffffff", "#ffe27a", "255,170,40"]]) {
        const t = this.textures.createCanvas("w-" + k, 96, 64), q = t.getContext(), tail = q.createLinearGradient(0, 0, 66, 0);
        tail.addColorStop(0, `rgba(${c},0)`); tail.addColorStop(1, `rgba(${c},.85)`); q.fillStyle = tail; q.beginPath(); q.moveTo(0, 32); q.quadraticCurveTo(44, 12, 66, 14); q.lineTo(66, 50); q.quadraticCurveTo(44, 52, 0, 32); q.fill();
        const r = q.createRadialGradient(66, 32, 2, 66, 32, 28); r.addColorStop(0, a); r.addColorStop(0.45, b); r.addColorStop(0.7, `rgba(${c},.8)`); r.addColorStop(1, `rgba(${c},0)`); q.fillStyle = r; q.fillRect(36, 2, 60, 60);
        if (k === "star") { q.fillStyle = "#fff"; q.strokeStyle = "#e08a1e"; q.lineWidth = 2; q.beginPath(); for (let i = 0; i < 10; i++) { const z = i % 2 ? 8 : 18, g = (i * PI) / 5; q.lineTo(66 + cos(g) * z, 32 + sin(g) * z); } q.closePath(); q.fill(); q.stroke(); }
        t.refresh();
      }
      const em = (key, o, d = 6000) => this.add.particles(0, 0, "fx-" + key, { emitting: false, ...o }).setDepth(d);
      this.em = {
        star: em("star", { speed: { min: 90, max: 250 }, lifespan: 460, scale: { start: 0.32, end: 0 }, rotate: { min: 0, max: 360 }, gravityY: 260 }),
        puff: em("puff", { speed: { min: 20, max: 90 }, lifespan: 560, scale: { start: 0.4, end: 0 }, alpha: { start: 0.85, end: 0 }, gravityY: -40 }),
        dust: em("puff", { speed: { min: 8, max: 34 }, lifespan: 420, scale: { start: 0.17, end: 0.02 }, alpha: { start: 0.55, end: 0 }, tint: 0xe9d9b8 }, 9),
        drop: em("drop", { speed: { min: 80, max: 190 }, angle: { min: 200, max: 340 }, lifespan: 520, scale: { start: 0.34, end: 0.08 }, gravityY: 520 }),
        leaf: em("leaf", { speed: { min: 60, max: 170 }, lifespan: 700, scale: { start: 0.26, end: 0.08 }, gravityY: 200, rotate: { min: -180, max: 180 } }),
        ember: em("spark", { speedX: { min: -10, max: 12 }, speedY: { min: -46, max: -20 }, lifespan: 900, scale: { start: 0.2, end: 0 }, tint: 0xffb04a, blendMode: "ADD" }),
        spark: em("spark", { speed: { min: 20, max: 100 }, lifespan: 800, scale: { start: 0.55, end: 0 }, blendMode: "ADD", gravityY: -60 }),
      };
      const im = (n, d) => this.add.image(0, 0, "fx-" + n).setVisible(false).setDepth(d);
      this.fx = { slash: im("slash", 6100), ring: im("ring", 6100), burst: im("burst", 6050), shield: im("shield", 6040), aura: im("aura", 8), warn: im("warn", 6200) };
      this.claw = im("claw", 6120);
      this.mark = this.add.image(0, 0, "fx-ring").setDepth(3).setVisible(false).setTint(0xffe27a);
      this.dest = this.add.image(0, 0, "fx-ring").setDepth(3).setVisible(false);
      this.hpG = this.add.graphics().setDepth(7000);
      const text = (s, c, w, d) => this.add.text(0, 0, "", { fontFamily: font, fontSize: s + "px", color: c, stroke: "#2b1d33", strokeThickness: w }).setOrigin(0.5).setDepth(d).setVisible(false).setResolution(2);
      this.numbers = Array.from({ length: 20 }, () => text(26, "#fff", 6, 7200));
      this.label = text(17, "#fff", 5, 7001);
      this.nameTag = text(16, "#fff6d8", 5, 7001).setVisible(true);
      // 공기: 햇살 · 꽃가루 · 떨어지는 잎 · 개울 반짝임
      this.rays = [0, 1, 2].map((i) => this.add.image(0, 0, "w-ray").setDepth(6500).setBlendMode("ADD").setAngle(28).setScale([1.5, 0.8, 2.2][i], 400));
      const fade = { onEmit: () => 0, onUpdate: (_, __, v) => sin(v * PI) * 0.85 };
      this.airLeaf = this.add.particles(0, 0, "fx-leaf", { x: { min: -700, max: 700 }, y: { min: -600, max: 500 }, lifespan: 5200, alpha: fade, speedX: { min: -50, max: -18 }, speedY: { min: 14, max: 36 }, rotate: { start: 0, end: 300 }, scale: { min: 0.1, max: 0.2 }, frequency: 300 }).setDepth(6400);
      this.airDust = this.add.particles(0, 0, "fx-spark", { x: { min: -700, max: 700 }, y: { min: -600, max: 600 }, lifespan: 4200, alpha: fade, speedX: { min: -10, max: 14 }, speedY: { min: -14, max: 6 }, scale: { min: 0.08, max: 0.22 }, tint: [0xfff3b0, 0xffffff], blendMode: "ADD", frequency: 120 }).setDepth(6401);
      this.fade = fade;
      // 던전: 해 질 녘 숲. 가로등과 수정만 빛난다
      this.dusk = this.add.rectangle(0, 0, 10, 10, 0x5a63a8).setBlendMode("MULTIPLY").setDepth(6600).setAlpha(0);
      this.dark = this.add.rectangle(0, 0, 10, 10, 0x0a0a22).setDepth(5000).setAlpha(0);
      await this.enter("town");
      this.input_();
      this.fit();
      this.booted = true;
    }
    /** 땅 한 곳(town · AREA)을 읽어 그려 둔다. 숲 소품은 마을에서도 함께 쓴다 */
    /** 살아 있는 배경: 깊은 바닥 · 횃불과 수정 빛 · 폭포 · 물방울 · 오가는 광차. 화면 밖의 것은 쉰다 */
    scenery(m, map, deep, name, keep) {
      const Y = (y, z = 0) => -(y * map.se + z * map.ce) * PX;
      if (deep && !this.textures.exists("w-deep-" + name)) this.textures.addImage("w-deep-" + name, deep);
      m.deep = deep ? keep(this.add.tileSprite(0, 0, 64, 64, "w-deep-" + name).setDepth(-5)) : null;
      m.glows = (map.lights || []).map(([x, y, z, r, c, k, kind]) => {
        const tint = parseInt(c.slice(1), 16), fire = kind === "fire", X = x * PX, y0 = Y(y, z);
        const im = keep(this.add.image(X, y0, "w-glow").setBlendMode("ADD").setTint(tint).setDepth(fire ? D0 + Y(y) + 2 : 5)), s = (r * PX * (fire ? 0.9 : 1.15)) / 128;
        return { im, s, fire, kind, k: fire ? 0.42 : kind === "gem" ? 0.3 : 0.24, t: random() * 9, v: fire ? 1 : rnd(0.7, 1.3), x: X, y: y0 };
      });
      m.falls = (map.falls || []).map(([x, y, h, w, hot]) => {
        const H = h * map.ce * PX, im = keep(this.add.tileSprite(x * PX, Y(y) + 6, w * PX, H, "w-fall").setTileScale((w * PX) / 64, 1.6).setOrigin(0.5, 1).setDepth(6).setAlpha(0.92).setTint(hot ? 0xff8a2a : 0xffffff));
        keep(this.add.particles(x * PX, Y(y), "fx-puff", { x: { min: -w * 36, max: w * 36 }, lifespan: 700, speedY: { min: -40, max: -8 }, speedX: { min: -26, max: 26 }, scale: { start: 0.1, end: 0.34 }, alpha: { start: 0.5, end: 0 }, tint: hot ? 0xffb050 : 0xe8fbff, frequency: 90 }).setDepth(7));
        return { im, hot };
      });
      m.drips = map.drips || [];
      if (map.cart) { m.track = map.cart; m.cart = keep(this.add.image(0, 0, "w-props-" + name, "cart")); const f = map.frames.cart; m.cart.setOrigin(-f[4] / f[2], -f[5] / f[3]); m.ride = 0; }
    }
    stepScenery(dt, cx, cy) {
      const L = cx - this.vw / 2, T = cy - this.vh / 2, seen = (x, y, r) => x + r > L && x - r < L + this.vw && y + r > T && y - r < T + this.vh, lite = this.api.lite;
      if (this.deep) this.deep.setPosition(cx, cy).setSize(this.vw + 8, this.vh + 8).setTilePosition(cx * 0.62, cy * 0.62); // 멀리 있는 바닥은 천천히 따라온다
      for (const g of this.glows || []) {
        const on = seen(g.x, g.y, g.s * 128);
        if (g.im.visible !== on) g.im.setVisible(on);
        if (!on) continue;
        g.t += dt * g.v;
        const f = g.fire ? 0.82 + sin(g.t * 11) * 0.07 + sin(g.t * 23.7) * 0.06 + sin(g.t * 5.1) * 0.05 : 0.72 + sin(g.t * 1.5) * 0.28;
        g.im.setAlpha(g.k * f).setScale(g.s * (0.92 + f * 0.1));
        if (g.fire && !lite && random() < dt * 2.2) { this.em.ember.explode(1, g.x + rnd(-6, 6), g.y - 14); }
      }
      for (const f of this.falls || []) f.im.tilePositionY -= dt * (f.hot ? 60 : 260);
      if (this.drips && this.drips.length && !lite && random() < dt * 1.5) {
        const near = this.drips.filter(([x, y]) => seen(x * PX, -y * PX * this.se, 60)), p = near[floor(random() * near.length)];
        if (p) {
          const x = p[0] * PX + rnd(-50, 50), y = -p[1] * PX * this.se + rnd(-20, 30), d = this.add.image(x, y - 420, "fx-drop").setScale(0.1, 0.2).setTint(0xbfefff).setDepth(D0 + y).setAlpha(0.8);
          this.tweens.add({ targets: d, y, duration: 520, ease: "Quad.In", onComplete: () => { d.destroy(); const r = this.add.image(x, y, "fx-ring").setTint(0xbfefff).setScale(0.02).setDepth(4).setAlpha(0.8); this.tweens.add({ targets: r, scaleX: 0.16, scaleY: 0.09, alpha: 0, duration: 480, onComplete: () => r.destroy() }); } });
        }
      }
      if (this.cart) { // 광차: 끝에서 잠깐 쉬고 되돌아온다
        const P = this.track, len = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = len.reduce((a, b) => a + b, 0), wait = 5, go = all / 3.2, m = this.maps[this.place];
        m.ride = (m.ride + dt) % ((go + wait) * 2);
        const q = m.ride % (go + wait), run = min(1, q / go), e = run * run * (3 - 2 * run); let d = (m.ride < go + wait ? e : 1 - e) * all, i = 0;
        while (i < len.length - 1 && d > len[i]) d -= len[i++];
        const k = d / len[i], x = (P[i][0] + (P[i + 1][0] - P[i][0]) * k) * PX, y = -(P[i][1] + (P[i + 1][1] - P[i][1]) * k) * PX * this.se;
        this.cart.setPosition(x, y - (run < 1 ? abs(sin(q * 14)) * 1.6 : 0)).setDepth(D0 + y);
        if (run < 1 && random() < dt * 8 && seen(x, y, 80)) this.em.dust.explode(1, x + rnd(-30, 30), y);
      }
    }
    async build(name) {
      const size = await SPR.json(name), cols = round((size.w * PX) / 1200), rows = Math.ceil((size.h * size.se * PX) / 1200);
      const [map, props, base, wood, deep, ...ground] = await Promise.all([SPR.json(name), SPR.image(name + "-props"), SPR.json(name === "town" ? "forest" : name), SPR.image((name === "town" ? "forest" : name) + "-props"), size.deep ? SPR.image(name + "-deep") : null,
        ...Array.from({ length: cols * rows }, (_, i) => SPR.image(`${name}-ground-${i % cols}-${floor(i / cols)}`))]);
      const folk = name === "town" ? await Promise.all(Object.keys(FOLK).map(async (n) => [n, await SPR.sheet("npc-" + n)])) : [];
      if (this.maps[name]) return this.maps[name];
      const objs = [], keep = (o) => (objs.push(o), o), se = map.se;
      const m = { map, se, objs, gw: map.grid[0].length, gh: map.grid.length, half: { x: cols * 600, y: (map.h / 2) * se * PX } };
      m.free = new Uint8Array(m.gw * m.gh);
      map.grid.forEach((r, j) => { for (let i = 0; i < m.gw; i++) m.free[j * m.gw + i] = r[i] === "." ? 1 : 0; });
      m.tiles = ground.map((im, i) => ({ im, k: `w-g-${name}${i}`, x: -m.half.x + (i % cols) * 1200, y: -m.half.y + floor(i / cols) * 1200, o: null }));
      const from = name === "town" ? "forest" : name;
      for (const [n, im, f] of [[from, wood, base.frames], [name, props, map.frames]]) if (!this.textures.exists("w-props-" + n)) this.addAtlas("w-props-" + n, im, f);
      m.props = map.props.map(([n, x, y, tint]) => {
        const own = map.frames[n], f = own || base.frames[n], Y = -y * PX * se;
        const im = keep(this.add.image(x * PX, Y, "w-props-" + (own ? name : from), n).setOrigin(-f[4] / f[2], -f[5] / f[3]).setDepth(D0 + Y));
        if (tint) im.setTint(parseInt(tint, 16));
        return { n, x, y, im, l: x * PX + f[4], t: Y + f[5], r: x * PX + f[4] + f[2], b: Y - 10, tall: f[3] > 130 && n !== "monument" && n !== "fountain" };
      });
      m.lamps = m.props.filter((p) => p.n === "lantern").flatMap((p) => [-1, 1].map((s) => keep(this.add.image((p.x + 0.38 * s) * PX, -p.y * PX * se - 104, "fx-orb").setBlendMode("ADD").setTint(airOf(name).lamp).setDepth(6601).setAlpha(0))));
      const R = map.river;
      if (R.length) keep(this.add.particles(0, 0, "fx-spark", { lifespan: 900, alpha: this.fade, scale: { min: 0.1, max: 0.34 }, blendMode: "ADD", frequency: 70, emitZone: { type: "random", source: { getRandomPoint: (v) => { const p = R[floor(random() * R.length)]; v.x = (p[0] + rnd(-0.9, 0.9)) * PX; v.y = -(p[1] + rnd(-0.8, 0.8)) * PX * se; return v; } } } }).setDepth(4));
      m.gem = map.props.some((p) => p[0] === "monument") && name !== "town" ? keep(this.add.image(0, -150, "fx-orb").setBlendMode("ADD").setTint(airOf(name).gem).setDepth(D0 + 1)) : null;
      this.scenery(m, map, deep, name, keep);
      m.folk = folk.map(([n, s]) => {
        const k = "w-npc-" + n;
        this.addAtlas(k, s.img, s.frames);
        const a = new Actor(this, k, s.frames, { idle: 6 }, FOLK[n][2]);
        Object.assign(a, { n, x: FOLK[n][0], y: FOLK[n][1], home: a.x, tall: { elder: 158, cook: 152, kid: 112 }[n] || 142 });
        a.play("idle", rnd(1.1, 1.4), true);
        const t = (s, c, w) => keep(this.add.text(0, 0, "", { fontFamily: font, fontSize: s + "px", color: c, stroke: "#2b1d33", strokeThickness: w }).setOrigin(0.5).setResolution(2));
        a.tag = t(16, "#bff5c8", 5).setText(this.api.folk[n]).setDepth(7001); a.bang = t(40, "#ffd84a", 8).setText("!").setDepth(7002);
        keep(a.im); keep(a.shadow);
        return a;
      });
      Object.assign(this, m);
      this.keepOneIsland();
      m.free = this.free; m.cells = this.cells;
      // 사냥터와 사냥터를 잇는 길: 북쪽 끝 = 다음 사냥터, 남쪽 끝 = 앞 사냥터 (햇살 초원은 마을)
      const zi = name === "town" ? -1 : fieldOf(name), S = this.cells.map((k) => this.spot(k)).filter((s) => abs(s.x) < 7 && abs(s.y) < map.h / 2 - 10), end = (d) => S.reduce((a, b) => (d * b.y - abs(b.x) * 0.3 > d * a.y - abs(a.x) * 0.3 ? b : a));
      m.exits = zi < 0 ? [] : [[zi - 1, -1], ...(zi < B.fields.length - 1 ? [[zi + 1, 1]] : [])].map(([to, d]) => {
        const p = end(d), X = p.x * PX, Y = -p.y * PX * se;
        keep(this.add.image(X, Y - 26, "fx-orb").setBlendMode("ADD").setTint(d > 0 ? 0xffd76a : 0x7fd8ff).setScale(3.4 / FX, 2.6 / FX).setDepth(D0 + Y - 1));
        const ring = keep(this.add.image(X, Y, "fx-ring").setTint(d > 0 ? 0xffd76a : 0x7fd8ff).setScale(0.62 / FX, 0.38 / FX).setDepth(1));
        return { to, x: p.x, y: p.y, ring, tag: keep(this.add.text(X, Y - 74, "", { fontFamily: font, fontSize: "18px", color: "#fff4c8", stroke: "#2b1d33", strokeThickness: 6, align: "center" }).setOrigin(0.5).setResolution(2).setDepth(7001)) };
      });
      m.arena = name === "town" ? null : this.clearing();
      if (this.place && this.place !== name) { Object.assign(this, this.maps[this.place]); objs.forEach((o) => o.setVisible(false)); }
      return (this.maps[name] = m);
    }
    /** 넓은 땅은 화면 가까운 조각만 그래픽 메모리에 올린다. 지금 보이는 조각이 다 오르면 끝나는 약속을 돌려준다 */
    stream(x, y) {
      const w = this.vw / 2, h = this.vh / 2, far = (t, pad) => t.x > x + w + pad || t.x + 1200 < x - w - pad || t.y > y + h + pad || t.y + 1200 < y - h - pad;
      return Promise.all(this.tiles.map((t) => {
        if (t.o || t.wait) { if (t.o && far(t, 900)) this.sink(t); return t.wait; }
        if (far(t, 350)) return null;
        return (t.wait = t.im.decode().catch(() => {}).then(() => {
          t.wait = null;
          if (!this.tiles.includes(t) || t.o) return;
          this.textures.addImage(t.k, t.im);
          t.o = this.add.image(t.x, t.y, t.k).setOrigin(0).setDepth(0);
        }));
      }));
    }
    sink(t) { if (t.o) { t.o.destroy(); t.o = null; this.textures.remove(t.k); } }
    /** 마을 ↔ 사냥터. 옮겼으면 true. 사냥터에는 남쪽 길(약한 몬스터 쪽)로 들어온다 */
    async enter(name, x = 0, y = -2.6) {
      this.want = name;
      const m = this.maps[name] || (await this.build(name));
      if (this.want !== name || this.place === name) return false;
      for (const k in this.maps) this.maps[k].objs.forEach((o) => o.setVisible(k === name));
      if (this.place) this.maps[this.place].tiles.forEach((t) => this.sink(t));
      Object.assign(this, m);
      this.place = name;
      this.others([]);
      if (name !== "town") this.hush(this.hero);
      this.clearMobs(); this.drops.forEach((d) => d.c.destroy()); this.drops = [];
      // 길로 걸어왔으면 그 길 앞에 선다
      const e = this.exits.find((q) => q.to === this.via) || this.exits[0], s = e ? this.near(e.x, e.y - Math.sign(e.y) * 1.7) : this.near(x, y);
      this.via = null; this.stay = e || null;
      if (this.hero) Object.assign(this.hero, s, { path: [] });
      this.snap = true;
      const air = airOf(name), c = this.look_(s.x * PX, -s.y * PX * this.se);
      this.airLeaf.setVisible(!!air.leaf).setParticleTint(air.leaf || 0xffffff);
      this.airDust.ops.tint.loadConfig({ tint: air.dust });
      this.ray = air.ray;
      this.cameras.main.setBackgroundColor(this.map.bg || air.bg);
      if (name !== "town") for (const k of Object.keys(this.maps)) if (k !== name && k !== "town") this.drop(k);
      if (this.vw) await this.stream(...c);
      return this.place === name;
    }
    /** 떠나온 사냥터의 땅과 몬스터 그림을 그래픽 메모리에서 내린다 (숲 소품은 마을이 쓴다) */
    drop(name) {
      this.maps[name].objs.forEach((o) => o.destroy());
      delete this.maps[name];
      const gone = [...B.fields[fieldOf(name)].mobs.map((i) => B.mobs[i].art), ...B.bosses.map((b) => b.art), "deep-" + name, "props-" + name].map((a) => "w-" + a);
      gone.forEach((k) => k !== (this.pet && this.pet.key) && this.textures.exists(k) && this.textures.remove(k));
      SPR.forget(name);
    }
    /** 이 자리를 볼 때 카메라의 가운데: 땅 밖은 보이지 않게 */
    look_(x, y) {
      const w = max(0, this.half.x - this.vw / 2), h = max(0, this.half.y - this.vh / 2);
      return [max(-w, min(w, x)), max(-h, min(h, y))];
    }
    addAtlas(key, img, frames) {
      const t = img instanceof HTMLCanvasElement ? this.textures.addCanvas(key, img) : this.textures.addImage(key, img);
      for (const k in frames) { const f = frames[k]; t.add(k, 0, f[0], f[1], f[2], f[3]); }
    }
    fit() {
      const w = this.scale.width, h = this.scale.height;
      if (w < 10 || h < 10) return;
      const css = this.api.cssWidth() || w, dpr = w / css;
      this.zoom = max(0.66, min(1.15, min(css, h / dpr) / 620)) * dpr;
      this.cameras.main.setZoom(this.zoom).setOrigin(0.5);
      this.vw = w / this.zoom; this.vh = h / this.zoom;
      const inset = this.api.inset ? this.api.inset() : [0, 0];
      this.view = { top: (inset[0] * dpr) / this.zoom, bottom: (inset[1] * dpr) / this.zoom };
      this.snap = true;
    }

    // ───────── 땅: 갈 수 있는 칸 · 길 찾기 ─────────
    cell(x, y) { return [floor((x + this.map.w / 2) / this.map.cell), floor((this.map.h / 2 - y) / this.map.cell)]; }
    spot(k) { return { x: ((k % this.gw) + 0.5) * this.map.cell - this.map.w / 2, y: this.map.h / 2 - (floor(k / this.gw) + 0.5) * this.map.cell }; }
    open(x, y) { const [i, j] = this.cell(x, y); return i >= 0 && j >= 0 && i < this.gw && j < this.gh && this.free[j * this.gw + i] === 1; }
    flood(k0, stop = -1) {
      const d = new Int32Array(this.free.length).fill(-1), q = [k0], W = this.gw;
      d[k0] = 0;
      for (let h = 0; h < q.length; h++) { const k = q[h]; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const n = k + o; if (this.free[n] && d[n] < 0 && (abs(o) === 1 || abs(o) === W || (this.free[k + (o > 0 ? W : -W)] && this.free[k + o - (o > 0 ? W : -W)]))) { d[n] = d[k] + 1; if (n === stop) return d; q.push(n); } } }
      return d;
    }
    /** 가장 넓은 땅 하나만 남기고, 거기서 걸어갈 수 없는 칸은 막는다 (광장 한가운데가 돌이어도 된다) */
    keepOneIsland() {
      let best = [], left = this.free.slice();
      left.forEach((v, k) => { if (!v || !left[k]) return; const on = []; this.flood(k).forEach((d, n) => { if (d >= 0) { left[n] = 0; on.push(n); } }); if (on.length > best.length) best = on; });
      this.free.fill(0); best.forEach((k) => (this.free[k] = 1)); this.cells = best;
    }
    clear(a, b) { const n = Math.ceil(hypot(b.x - a.x, b.y - a.y) / 0.2); for (let i = 1; i <= n; i++) if (!this.open(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false; return true; }
    near(x, y) { let best = null, bd = 1e9; for (const k of this.cells) { const s = this.spot(k), d = hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } } return best; }
    route(a, b) {
      if (!this.open(b.x, b.y)) b = this.near(b.x, b.y);
      if (this.clear(a, b)) return [b];
      if (!this.open(a.x, a.y)) a = this.near(a.x, a.y);
      const [bi, bj] = this.cell(b.x, b.y), [i, j] = this.cell(a.x, a.y);
      let k = j * this.gw + i;
      const d = this.flood(bj * this.gw + bi, k);
      if (d[k] < 0) return [];
      const p = [], W = this.gw;
      while (d[k] > 0) { let n = k; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (d[k + o] >= 0 && d[k + o] < d[n]) n = k + o; if (n === k) break; k = n; p.push(this.spot(k)); }
      p.push(b);
      // 보이는 데까지 곧장: 지그재그 없애기
      const s = []; let at = a;
      for (let q = 0; q < p.length; ) { let e = q; for (let r = min(p.length - 1, q + 24); r > q; r--) if (this.clear(at, p[r])) { e = r; break; } s.push(p[e]); at = p[e]; q = e + 1; }
      return s;
    }
    /** 광장 밖에서 가장 넓은 빈터 = 던전 싸움터 */
    clearing() {
      let best = null, bs = -1;
      for (const k of this.cells) {
        const s = this.spot(k);
        if (hypot(s.x, s.y) < 7 || abs(s.x) > this.map.w / 2 - 9 || abs(s.y) > this.map.h / 2 - 14) continue;
        let r = 1; while (r < 6 && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].every((i) => this.open(s.x + cos(i * 0.628) * r, s.y + sin(i * 0.628) * r))) r += 0.25;
        if (r > bs) { bs = r; best = s; }
      }
      return best;
    }
    walk(a, dt, v, anim = "walk") {
      const p = a.path[0];
      if (!p) return false;
      const dx = p.x - a.x, dy = p.y - a.y, d = hypot(dx, dy), s = v * dt;
      if (d <= s) { a.x = p.x; a.y = p.y; a.path.shift(); return a.path.length > 0; }
      a.x += (dx / d) * s; a.y += (dy / d) * s;
      a.look(dx, dy * this.se);
      if (!a.busy) a.play(anim, anim === "run" ? 0.62 : 0.8 / max(0.8, v * 0.7), true);
      return true;
    }

    // ───────── 등장인물 ─────────
    async setHero(equip, decor, job = 0) {
      await this.ready;
      const key = "w-hero:" + (job || 0) + SPR.look(equip, decor, job);
      this.ring = !!(equip && equip[5]);
      if (this.heroKey === key) return;
      this.heroKey = key;
      const a = await SPR.hero(equip, decor, "", job);
      if (this.heroKey !== key) return;
      this.job = job || 0; this.range = B.jobs[this.job].range;
      if (!this.textures.exists(key)) this.addAtlas(key, a.img, a.frames);
      if (!this.hero) { this.hero = new Actor(this, key, a.frames, N, 0.72); Object.assign(this.hero, (this.place === "town" ? this.near(rnd(-2.2, 2.2), -4.4) : this.near(0, -2.6))); this.hero.play("idle", 1.1, true); this.snap = true; }
      else { this.hero.skin(key, a.frames); this.em.spark.explode(18, this.hero.sx, this.hero.sy - 70); }
    }
    /** 대표 펫: 모험가 뒤를 따라다닌다 (보여 주기만) */
    async setPet(art, evo = 0) {
      await this.ready;
      const k = art ? art + evo : "";
      if (this.petKey === k) return;
      this.petKey = k;
      const s = art && (await SPR.sheet(art).catch(() => null));
      if (this.petKey !== k) return;
      if (this.pet) { this.pet.destroy(); this.pet = null; }
      if (!s) return;
      if (!this.textures.exists("w-" + art)) this.addAtlas("w-" + art, s.img, s.frames);
      const z = [0.5, 0.6, 0.7][evo];
      this.pet = Object.assign(new Actor(this, "w-" + art, s.frames, MN, KIND[art].sh * z), { K: KIND[art] });
      this.pet.im.setScale(z);
      this.pet.play("idle", 1.1, true);
    }
    stepPet(dt) {
      const p = this.pet, H = this.hero, d = hypot(H.x - p.x, H.y - p.y);
      if (d > 5) { const q = this.near(H.x - 0.7, H.y + 0.3); p.x = q.x; p.y = q.y; p.path = []; }
      else if (d > 1.15) { p.path = [{ x: H.x, y: H.y }]; this.walk(p, dt, 1 + d * 1.9); }
      else { p.path = []; p.play("idle", 1.1, true); }
      p.tick(dt);
    }
    async mob(id, x, y) {
      const D = id >= B.bossId ? B.bosses[id - B.bossId] : B.mobs[id], art = D.art, z = (D.size || 100) / 100, key = "w-" + art, s = await SPR.sheet(art);
      if (!this.textures.exists(key)) this.addAtlas(key, s.img, s.frames);
      const k = kindOf(art, s.frames), K = { ...k, h: k.h * z, r: k.r * (D.kind ? 1.15 : 1) }, m = new Actor(this, key, s.frames, MN, K.sh * z);
      m.im.setScale(z);
      if (D.tint) m.im.setTint((m.tone = parseInt(D.tint.slice(1), 16)));
      if (D.kind) m.halo = this.add.image(0, 0, "w-glow").setBlendMode("ADD").setTint(D.kind === 1 ? 0xff9a3a : 0xffe98a).setScale(K.sh * z * 0.95).setDepth(4); // 정예 · 희귀는 발밑이 빛난다
      Object.assign(m, { id, K, D, boss: id >= B.bossId, x, y, home: { x, y }, st: "idle", wait: rnd(0.5, 3), cool: rnd(0.5, 1.2), hp: 1, a: 0 });
      m.t = random();
      m.look(rnd(-1, 1), -random());
      m.play("idle", rnd(0.9, 1.3), true);
      m.alpha(0);
      return m;
    }
    clearMobs() { this.gen = (this.gen || 0) + 1; [...this.mobs, ...(this.old || [])].forEach((m) => m.destroy()); this.mobs = []; this.old = []; for (const n of ["aura", "warn", "shield"]) this.fx[n].setVisible(false); this.mark.setVisible(false); }

    number(x, y, s, color, size = 26) {
      const n = this.numbers.find((o) => !o.visible) || this.numbers[0];
      this.tweens.killTweensOf(n);
      n.setText(s).setColor(color).setFontSize(size).setPosition(x + rnd(-10, 10), y).setAlpha(1).setScale(0.4).setVisible(true);
      this.tweens.add({ targets: n, scale: 1, duration: 130, ease: "Back.Out" });
      this.tweens.add({ targets: n, y: y - 44, alpha: 0, delay: 380, duration: 420, onComplete: () => n.setVisible(false) });
    }
    strike(m, v, crit, by) {
      const h = this.hero, x = m.sx, y = m.sy - m.K.h * 0.5, big = by === "smash";
      m.hit();
      m.near = 9;
      if (!m.boss) { const d = hypot(m.x - h.x, m.y - h.y) || 1, nx = m.x + ((m.x - h.x) / d) * 0.1, ny = m.y + ((m.y - h.y) / d) * 0.1; if (this.open(nx, ny)) { m.x = nx; m.y = ny; } }
      this.em.star.explode(big ? 14 : crit ? 10 : 4, x, y);
      if (m.K.fx === "drop") { this.em.drop.setParticleTint(m.K.tint); this.em.drop.explode(crit ? 8 : 4, x, y); }
      const many = SP.at[by] && SP.at[by][1] ? 30 : 0; // 여러 번 치는 스킬은 숫자를 흩뿌린다
      this.number(x + rnd(-many, many), y - m.K.h * 0.55 - rnd(0, many), crit ? v + "!" : v, crit ? "#ffd84a" : "#ffffff", big ? 40 : crit ? 34 : 25);
      if (SP.at[by]) return; // 효과는 spells.js 가 그린다
      if (big && this.job > 2) this.light(x, m.sy);
      if (this.range || this.job === 4) this.boom(x, y, big ? 1.2 * this.big : crit ? 0.7 : 0.4); else if (by !== "spin") this.swoosh(x, y, big, crit);
      if (big || crit) this.cameras.main.shake(130, big ? 0.008 : 0.003);
    }
    /** 성기사 · 무투가의 센 한 방: 땅에서 솟는 빛 */
    light(x, y) {
      const b = this.add.image(x, y + 14, "fx-beam").setOrigin(0.5, 1).setDepth(6080).setTint(GLOW[this.job]).setBlendMode("ADD").setScale(0.4 / FX, 0.7 / FX);
      this.tweens.add({ targets: b, scaleX: 1.6 / FX, alpha: 0, duration: 420, onComplete: () => b.destroy() });
    }
    swoosh(x, y, big, crit) {
      const f = this.fx.slash, s = (big ? 1.25 * this.big : crit ? 0.85 : 0.62) / FX, r = this.hero.flip ? -1 : 1;
      this.tweens.killTweensOf(f);
      f.setPosition(x - 8 * r, y).setFlipX(r < 0).setAngle(big ? -30 * r : 20 * r).setScale(s * 0.6).setAlpha(1).setVisible(true);
      this.tweens.add({ targets: f, scale: s, angle: f.angle + 70 * r, alpha: 0, duration: big ? 330 : 210, onComplete: () => f.setVisible(false) });
      if (big || crit) this.boom(x, y, big ? 1.1 : 0.7);
    }
    /** 화살 · 마법 구슬이 날아가 닿으면 done. by: basic 곧게 · smash 크게 · spin 하늘에서 떨어짐 */
    launch(m, by, done) {
      const H = this.hero, r = H.flip ? -1 : 1, x1 = m.sx, y1 = m.sy - m.K.h * 0.45, sky = by === "spin", s = by === "basic" ? 1 : 1.5 * this.big;
      const land = () => { if (m.im.active) done(); };
      const fly = (x0, y0, x, y, wait, end) => {
        const p = this.job === 1 ? this.add.image(x0, y0, "w-arrow").setScale(0.75 * s) : this.add.image(x0, y0, sky ? "w-star" : by === "smash" ? "w-fire" : "w-orb").setOrigin(0.69, 0.5).setScale(0.7 * s);
        p.setDepth(6080).setRotation(atan2(y - y0, x - x0)).setAlpha(wait ? 0 : 1);
        this.tweens.add({ targets: p, x, y, delay: wait, duration: 90 + hypot(x - x0, y - y0) * 0.45, onStart: () => p.setAlpha(1), onUpdate: () => { if (this.job === 2 && random() < 0.6) this.em.spark.explode(1, p.x, p.y); }, onComplete: () => { p.destroy(); end && end(); } });
      };
      if (!sky) return fly(H.sx + 24 * r, H.sy - 48, x1, y1, 0, land);
      const n = this.job === 1 ? 5 : 3;
      for (let i = 0; i < n; i++) { const x = x1 + (i ? rnd(-46, 46) : 0), y = y1 + (i ? rnd(-6, 26) : 0); fly(x - 90, y - 330, x, y, i * 45, i ? () => this.em.puff.explode(2, x, y) : land); }
    }
    /** 맞히기: 전사는 바로, 궁수 · 마법사는 날아가서 닿을 때 */
    reach_(m, by, done) { if (this.range) this.launch(m, by, done); else done(); }
    ring_() {
      const r = this.fx.ring, H = this.hero, k = this.big;
      this.tweens.killTweensOf(r);
      r.setTint(GLOW[this.job]).setPosition(H.sx, H.sy - 44).setScale(0.4 / FX, 0.26 / FX).setAngle(0).setAlpha(1).setVisible(true);
      this.tweens.add({ targets: r, scaleX: (2.9 * k) / FX, scaleY: (1.9 * k) / FX, alpha: 0, duration: 480, onComplete: () => r.setVisible(false) });
    }
    boom(x, y, s) {
      const f = this.fx.burst;
      this.tweens.killTweensOf(f);
      f.setPosition(x, y).setScale((0.3 * s) / FX).setAlpha(1).setAngle(rnd(0, 90)).setVisible(true);
      this.tweens.add({ targets: f, scale: (1.1 * s) / FX, alpha: 0, duration: 300, onComplete: () => f.setVisible(false) });
    }
    /** 몬스터의 타격이 모험가에게 닿는 순간 */
    ouch(m, heavy) {
      const x = this.hero.sx, y = this.hero.sy - 66;
      this.hero.hit();
      const k = m.K.fx;
      if (k === "claw") {
        this.tweens.killTweensOf(this.claw);
        this.claw.setPosition(x, y).setFlipX(m.sx > x).setScale((heavy ? 1.1 : 0.62) / FX).setAlpha(1).setAngle(0).setVisible(true);
        this.tweens.add({ targets: this.claw, alpha: 0, angle: 30, duration: 260, onComplete: () => this.claw.setVisible(false) });
      } else { this.em[k].setParticleTint(m.K.tint); this.em[k].explode(heavy ? 18 : 6, x, y); }
    }
    kill(m, coins) {
      if (m.zone) { m.zone.destroy(); m.zone = null; }
      m.dead = true; m.hp = 0; m.path = [];
      m.play("die", 0.55);
      this.time.delayedCall(420, () => this.em.puff.explode(m.boss ? 26 : 8, m.sx, m.sy - (m.boss ? 60 : 16)));
      this.tweens.addCounter({ from: 1, to: 0, delay: m.boss ? 900 : 560, duration: 380, onUpdate: (t) => m.im.active && m.alpha(t.getValue()), onComplete: () => { m.gone = true; } });
      if (coins) for (let i = 0; i < (m.boss ? 14 : m.D.kind ? 9 : 3); i++) {
        const c = this.add.image(m.sx, m.sy - 30, "fx-coin").setScale(0.22);
        this.drops.push({ c, x: m.sx, y: m.sy, vx: rnd(-90, 90), vy: rnd(-30, 40), h: 30, vh: rnd(150, 260), t: 0 });
      }
      if (m.boss) { this.cameras.main.flash(260, 255, 246, 210); this.cameras.main.shake(420, 0.01); }
    }
    stepDrops(dt) {
      this.drops = this.drops.filter((o) => {
        o.t += dt;
        if (o.t < 0.95) {
          o.vh -= 760 * dt; o.h += o.vh * dt;
          if (o.h < 6) { o.h = 6; o.vh *= -0.42; o.vx *= 0.5; o.vy *= 0.5; }
          o.x += o.vx * dt; o.y += o.vy * dt;
          o.c.setPosition(o.x, o.y - o.h).setDepth(D0 + o.y);
          return true;
        }
        const h = this.hero, k = min(1, (o.t - 0.95) * 4.5); // 모험가에게 빨려 들어간다
        o.c.setPosition(o.x + (h.sx - o.x) * k * k, o.y - o.h + (h.sy - 60 - o.y + o.h) * k * k).setDepth(6000);
        if (k < 1) return true;
        o.c.destroy();
        return false;
      });
    }

    // ───────── 조작: 누른 곳으로 걷기 · 끌기 · 방향키 ─────────
    input_() {
      const el = this.game.canvas, at = (e) => { const r = el.getBoundingClientRect(), p = this.cameras.main.getWorldPoint(((e.clientX - r.left) / r.width) * this.scale.width, ((e.clientY - r.top) / r.height) * this.scale.height); return { x: p.x / PX, y: -p.y / PX / this.se, px: p }; };
      const go = (e, first) => {
        if ((this.mode !== "hunt" && this.mode !== "town") || !this.hero) return;
        const p = at(e);
        const who = first && this.mode === "town" && this.folk.find((q) => abs(p.px.x - q.sx) < 46 && p.px.y < q.sy + 26 && p.px.y > q.sy - q.tall - 14);
        if (who) { this.meet(who); down = false; return; }
        const m = first && this.mobs.find((q) => !q.dead && abs(p.px.x - q.sx) < 40 && p.px.y < q.sy + 14 && p.px.y > q.sy - q.K.h - 10);
        if (m) { this.aim(m); down = false; return; }
        const pal = first && [...this.guests.values()].find((q) => q.im && abs(p.px.x - q.sx) < 36 && p.px.y < q.sy + 24 && p.px.y > q.sy - 150);
        if (pal) { this.api.emit("pal", pal.id); down = false; return; }
        this.manual = 1.6; this.target = this.guest = null;
        this.hero.path = this.route(this.hero, p);
        const end = this.hero.path[this.hero.path.length - 1];
        if (first && end) { this.tweens.killTweensOf(this.dest); this.dest.setPosition(end.x * PX, -end.y * PX * this.se).setScale(0.36, 0.22).setAlpha(1).setVisible(true); this.tweens.add({ targets: this.dest, scaleX: 0.12, scaleY: 0.07, alpha: 0, duration: 520, onComplete: () => this.dest.setVisible(false) }); }
      };
      let down = false, last = 0;
      el.addEventListener("pointerdown", (e) => { down = true; go(e, true); });
      el.addEventListener("pointermove", (e) => { if (down && this.t - last > 0.12) { last = this.t; go(e); } });
      for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => (down = false));
      const K = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
      addEventListener("keydown", (e) => { if (K[e.code] && e.target.tagName !== "INPUT" && this.api.canMove() && (this.mode === "hunt" || this.mode === "town")) { this.keys[K[e.code]] = 1; e.preventDefault(); } });
      addEventListener("keyup", (e) => { delete this.keys[K[e.code]]; });
      addEventListener("blur", () => (this.keys = {}));
    }

    // ───────── 마을 ─────────
    async town() {
      await this.ready;
      if (this.mode === "town") return;
      this.mode = "idle"; this.target = this.guest = null; this.keys = {}; this.dusk.setAlpha(0);
      this.clearMobs();
      await this.enter("town", rnd(-2.2, 2.2), this.place && this.place !== "town" ? GATE - 1.6 : -4.4);
      if (this.want === "town" && this.mode === "idle") { this.mode = "town"; this.manual = 0; this.fit(); }
    }
    // ───────── 마을 · 사냥터에서 만난 다른 사람 (자리는 서버가 몇 초마다 알려 준다) ─────────
    others(list) {
      const G = this.guests, big = this.vw * this.vh > 9e5, now = new Map(list.slice(0, this.place === "town" ? (big ? 12 : 8) : big ? 8 : 5).map((w) => [w.id, w]));
      for (const [id, g] of G) if (!now.has(id)) { G.delete(id); this.bye(g); }
      for (const [id, w] of now) {
        const look = "w-guest:" + w.job + SPR.look(Object.fromEntries(w.eq.map((s) => [s, 1])), w.decor, w.job);
        let g = G.get(id);
        if (g && g.wear !== look) { this.bye(g); g = null; }
        if (!g) { G.set(id, (g = { id, wear: look, w })); this.arrive(g); }
        g.w = w;
        if (g.im) this.news(g);
      }
    }
    async arrive(g) {
      const w = g.w, a = this.textures.exists(g.wear) ? null : await SPR.hero(Object.fromEntries(w.eq.map((s) => [s, 1])), w.decor, "walk", w.job).catch(() => null);
      if (this.guests.get(g.id) !== g) return; // 그림을 만드는 사이에 떠났다
      if (!this.textures.exists(g.wear)) { if (!a) return this.guests.delete(g.id); this.addAtlas(g.wear, a.img, a.frames); this.looks = { ...this.looks, [g.wear]: a.frames }; }
      const A = new Actor(this, g.wear, this.looks[g.wear], N, 0.72), v = Object.assign(A, g, this.near(g.w.x, g.w.y));
      v.play("idle", rnd(1, 1.3), true);
      v.tag = this.add.text(0, 0, v.w.name, { fontFamily: font, fontSize: "15px", color: "#cfe6ff", stroke: "#2b1d33", strokeThickness: 5 }).setOrigin(0.5).setResolution(2).setDepth(7001);
      this.guests.set(g.id, v);
      this.em.spark.explode(12, v.sx, v.sy - 60);
      this.news(v);
    }
    news(g) {
      const { x, y, say, at } = g.w, d = hypot(x - g.x, y - g.y);
      if (d > 14) Object.assign(g, this.near(x, y), { path: [] });
      else if (d > 0.3) g.path = this.route(g, { x, y });
      if (say != null && at !== g.at) { g.at = at; this.speak(g, this.api.says[say]); }
    }
    bye(g) {
      if (!g.im) return;
      this.hush(g); g.tag.destroy(); g.destroy();
      if (![...this.guests.values()].some((o) => o.wear === g.wear)) this.textures.remove(g.wear);
    }
    speak(a, text) {
      this.hush(a);
      a.bubble = this.add.text(0, 0, text, { fontFamily: font, fontSize: "17px", color: "#43291a", backgroundColor: "#fffdf4", padding: { x: 11, y: 7 } }).setOrigin(0.5, 1).setResolution(2).setDepth(7004);
      a.hushAt = this.t + 5;
    }
    hush(a) { if (a && a.bubble) { a.bubble.destroy(); a.bubble = null; } }
    /** 지도에서 누른 곳으로 걷기 */
    walkTo(p) {
      if (!this.hero || (this.mode !== "hunt" && this.mode !== "town")) return;
      const who = this.mode === "town" && this.folk.find((a) => hypot(a.x - p.x, a.y - p.y) < 1.8);
      if (who) return this.meet(who);
      const e = (this.mode === "town" ? [{ x: 0, y: GATE + 0.6 }] : this.exits).find((q) => hypot(q.x - p.x, q.y - p.y) < 2.4);
      this.manual = 1.6; this.target = this.guest = null;
      this.hero.path = this.route(this.hero, e || p);
    }
    /** 이 지역을 위에서 본 작은 그림 (지역마다 한 번만 그린다) */
    overview() {
      const m = this.maps[this.place];
      if (m.small) return m.small;
      const k = 280 / m.half.x, c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 560; c.height = round(m.half.y * 2 * k);
      g.setTransform(k, 0, 0, k, 280, m.half.y * k);
      for (const t of m.tiles) g.drawImage(t.im, t.x, t.y);
      for (const p of [...m.props].sort((a, b) => b.y - a.y)) { const f = p.im.frame; g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, p.l, p.t, f.cutWidth, f.cutHeight); }
      return (m.small = c);
    }
    /** 이 사람 앞으로 걸어가 말을 건다 */
    meet(a) { this.guest = a; this.manual = 0; this.hero.path = this.route(this.hero, { x: a.x + (this.hero.x < a.x ? -1.05 : 1.05), y: a.y - 0.3 }); }
    stepTown(dt) {
      const H = this.hero;
      if (this.steer(dt)) { if (this.keys.u || this.keys.d || this.keys.l || this.keys.r) this.guest = null; }
      else if (this.guest) {
        const a = this.guest;
        if (!this.walk(H, dt, 3.5, "run")) { this.guest = null; H.play("idle", 1.1, true); H.look(a.x - H.x, (a.y - H.y) * this.se, true); a.look(H.x - a.x, (H.y - a.y) * this.se, true); this.api.emit("talk", a.n); }
      } else if (!H.busy) H.play("idle", 1.1, true);
      if (H.anim === "run" && random() < dt * 9) this.em.dust.explode(1, H.sx + rnd(-8, 8), H.sy);
      this.stepGuests(dt);
      const mark = this.api.mark();
      for (const a of this.folk) {
        a.tick(dt);
        if (hypot(H.x - a.x, H.y - a.y) > 2.6) a.d = 0;
        a.tag.setPosition(a.sx, a.sy + 16);
        a.bang.setVisible(a.n === mark).setPosition(a.sx, a.sy - a.tall - 26 + sin(this.t * 5) * 5);
      }
      if (H.y > GATE && abs(H.x) < 2) { H.y = GATE - 0.6; H.path = []; this.keys = {}; this.api.emit("gate"); }
    }
    stepGuests(dt) {
      for (const g of this.guests.values()) {
        if (!g.im) continue;
        if (!this.walk(g, dt, 3.6, "run") && g.anim !== "idle") g.play("idle", 1.1, true);
        g.tick(dt); g.tag.setPosition(g.sx, g.sy + 16);
      }
      for (const a of [this.hero, ...this.guests.values()]) if (a.bubble) { if (this.t > a.hushAt) this.hush(a); else a.bubble.setPosition(a.sx, a.sy - 152); }
    }
    pace() { return 3.5 * (1 + this.ex("move") / 1000); }
    /** 방향키 · 누른 곳으로 걷기 (마을 · 사냥터 공통). 직접 움직이는 중이면 true */
    steer(dt) {
      const H = this.hero, k = this.keys, dx = (k.r ? 1 : 0) - (k.l ? 1 : 0), dy = (k.u ? 1 : 0) - (k.d ? 1 : 0);
      if (dx || dy) {
        this.manual = 1.6; this.target = null; H.path = [];
        const n = hypot(dx, dy), v = this.pace() * dt, vx = (dx / n) * v, vy = ((dy / n) * v) / this.se;
        if (this.open(H.x + vx, H.y)) H.x += vx;
        if (this.open(H.x, H.y + vy)) H.y += vy;
        H.look(dx, dy); H.play("run", 0.62, true);
        return true;
      }
      if (this.manual <= 0) return false;
      if (!this.walk(H, dt, this.pace(), "run")) { this.manual -= dt; if (!H.busy) H.play("idle", 1.1, true); }
      return true;
    }

    // ───────── 사냥 ─────────
    async hunt(info) {
      await this.ready;
      const to = (this.want = areaOf(info.zone, info.spot));
      if (this.place !== to) { this.mode = "idle"; await this.enter(to); if (this.place !== to || this.want !== to || this.mode === "fight") return; this.fit(); }
      if (this.mode === "hunt" && this.h.at_ === to) { if (this.h.info !== info) this.luck(info); this.h.info = info; this.h.idx %= info.mobs.length; return; }
      this.clearMobs();
      this.mode = "hunt";
      this.h = { info, idx: info.idx % info.mobs.length, at: 0, cool: 0, at_: to };
      this.luck(info);
      this.target = null; this.manual = 0; this.resting = false;
      this.dusk.setAlpha(0);
      // 이 사냥터의 몬스터를 레벨 순으로: 남쪽 길 앞이 가장 약하고 북쪽으로 갈수록 세다. 정예는 곳곳에 하나씩
      const all = B.fields[fieldOf(to)].mobs;
      this.kinds = all.filter((i) => !B.mobs[i].kind).sort((a, b) => B.mobs[a].lv - B.mobs[b].lv);
      this.elite = all.find((i) => B.mobs[i].kind === 1); this.rare = all.find((i) => B.mobs[i].kind === 2);
      this.homes = [];
      for (let i = 0; i < this.kinds.length * B.field.each; i++) this.spawn(this.kinds[i % this.kinds.length], 3);
      for (let i = 0; i < B.field.elites; i++) this.spawn(this.elite, 9);
    }
    /** 희귀 몬스터가 나타날 때를 서버가 알려 준 대로 맞춘다. 방금 잡았으면 다음 소식까지 기다린다 */
    luck(info) { this.h.rareAt = info.rareIn == null ? Infinity : max(this.t + info.rareIn + 2, this.h.rareNo || 0); }
    async lucky() {
      this.h.rareAt = Infinity;
      const m = await this.spawn(this.rare, 4, 11);
      if (!m) return;
      this.light(m.x * PX, -m.y * PX * this.se); this.boom(m.x * PX, -m.y * PX * this.se - 40, 1.8);
      this.em.spark.explode(40, m.x * PX, -m.y * PX * this.se - 40); this.em.star.explode(20, m.x * PX, -m.y * PX * this.se - 60);
      this.api.emit("rare", m.id);
    }
    /** 그 몬스터가 사는 띠의 가운데 (y) */
    band(id) { return B.mobs[id].kind ? 0 : ((this.kinds.indexOf(id) / (this.kinds.length - 1)) * 2 - 1) * (this.map.h / 2 - 11); }
    /** near 밖에 새 몬스터를 놓는다. far 가 있으면 사는 곳과 상관없이 모험가 가까이 */
    async spawn(id, near = 7, far = 0) {
      const gen = this.gen, h = this.hero || { x: 0, y: -2.6 }, mid = this.band(id);
      const lone = !!B.mobs[id].kind, beside = (q, r) => this.homes.filter((o) => o.id === id && hypot(o.x - q.x, o.y - q.y) < r);
      const pack = far || lone ? null : this.homes.find((o) => o.id === id && beside(o, 4).length < 3); // 두세 마리씩 무리 지어 산다
      let best = null;
      for (let i = 0; i < 160 && !best; i++) {
        const g = pack && i < 80 && { x: pack.x + rnd(-2.6, 2.6), y: pack.y + rnd(-2.6, 2.6) };
        if (g && !this.open(g.x, g.y)) continue;
        const s = g || this.spot(this.cells[floor(random() * this.cells.length)]), d = hypot(s.x - h.x, s.y - h.y);
        if (d < near || (far ? d > far : lone ? beside(s, 18).length : abs(s.y - mid) > 13) || hypot(s.x, s.y) < 5.5 || this.exits.some((e) => hypot(e.x - s.x, e.y - s.y) < 3.5) || this.homes.some((o) => hypot(o.x - s.x, o.y - s.y) < (g ? 1.3 : 2))) continue;
        best = s;
      }
      best = best || this.spot(this.cells[floor(random() * this.cells.length)]);
      const home = { id, x: best.x, y: best.y };
      this.homes.push(home);
      const m = await this.mob(id, best.x, best.y);
      if (gen !== this.gen) return m.destroy();
      m.home = home;
      this.mobs.push(m);
      if (lone) m.tick(0);
      return m;
    }
    /** 이 몬스터와 싸운다 (맞힌 횟수는 몬스터마다 기억) */
    aim(m) { if (m.D.kind && this.api.autoHunt()) this.api.emit("handy"); if (this.target !== m) { this.h.swing = 0; this.h.cool = max(this.h.cool, 0.12); } this.target = m; this.manual = 0; this.hero.path = []; }
    /** 공격 단추: 가장 가까운 몬스터에게 */
    attack() {
      if (this.mode === "town" && this.hero) return this.meet([...this.folk].sort((a, b) => hypot(a.x - this.hero.x, a.y - this.hero.y) - hypot(b.x - this.hero.x, b.y - this.hero.y))[0]);
      if (this.mode !== "hunt" || !this.hero || (this.target && !this.target.dead)) return;
      const H = this.hero, near = this.mobs.filter((m) => !m.dead && !(m.D.kind && this.api.autoHunt())).sort((a, b) => hypot(a.x - H.x, a.y - H.y) - hypot(b.x - H.x, b.y - H.y))[0];
      if (near) this.aim(near);
    }
    pickTarget() {
      const ids = this.h.info.mobs, H = this.hero;
      let best = null, bd = 1e9;
      for (const m of this.mobs) if (!m.dead && ids.includes(m.id)) { const d = hypot(m.x - H.x, m.y - H.y); if (d < bd) { bd = d; best = m; } }
      if (!best && !this.calling) { this.calling = true; this.spawn(ids[this.h.idx], 3, 8).finally(() => (this.calling = false)); }
      return best;
    }
    stepHunt(dt) {
      const h = this.h, H = this.hero, st = this.api.stats();
      const ms = h.info.ms[h.idx], eff = h.info.eff / 100, auto = this.api.autoHunt();
      this.stepGuests(dt);
      h.cool -= dt;
      const sk = this.sk;
      sk.mp = min(B.fight.mpMax, sk.mp + B.fight.mpRegen * 10 * dt);
      for (let i = 0; i < sk.cd.length; i++) sk.cd[i] = max(0, sk.cd[i] - dt * 10);
      sk.guard -= dt * 10; sk.focus -= dt * 10;
      this.auras(sk.guard > 0, sk.focus > 0, dt);
      h.at = min(h.at + dt * 1000 * eff, ms * 2.5);
      // 자동 사냥은 체력이 떨어지면 물러나 쉰다
      const [low, full] = B.field.autoRest, hp = this.api.hp() * 100;
      if (auto && !this.resting && hp < low) { this.resting = true; this.target = null; h.next = null; H.path = []; this.mobs.forEach((m) => { if (m.st === "foe") { m.st = "idle"; m.path = this.route(m, m.home); } }); this.number(H.sx, H.sy - 150, "잠깐 쉬어요", "#bff5c8", 24); }
      if (this.resting && (!auto || hp >= full || this.manual > 0)) this.resting = false;
      const late = auto && h.at > ms ? 1.35 : 1; // 서버 시간보다 늦으면 조금 서두른다
      if (!this.steer(dt)) {
        if (h.next != null && (!this.target || this.target.dead)) this.attack(); // 쓰려던 몬스터가 먼저 쓰러지면 다음 몬스터에게
        let T = this.target;
        if (T && T.dead) T = this.target = null;
        if (!T && auto && !this.resting && (T = this.pickTarget())) this.aim(T);
        if (T) this.engage(T, dt, st, late, eff);
        else if (!H.busy) H.play("idle", 1.1, true);
      }
      if (H.anim === "run" && random() < dt * 9) this.em.dust.explode(1, H.sx + rnd(-8, 8), H.sy);
      for (const e of this.exits) {
        const d = hypot(H.x - e.x, H.y - e.y), t = this.api.exitName(e.to);
        if (e.tag.text !== t) e.tag.setText(t);
        e.ring.setAlpha(0.65 + sin(this.t * 4) * 0.3);
        if (this.stay === e) { if (d > 1.6) this.stay = null; }
        else if (d < 0.8 && this.manual > 0) { this.stay = e; H.path = []; this.keys = {}; this.api.emit("exit", e.to); return; } // 직접 걸어 들어갔을 때만
      }
      if (this.t > h.rareAt && !this.mobs.some((m) => m.D.kind === 2)) this.lucky();
      let foes = 0;
      const wide = max(this.vw, this.vh / this.se) / PX / 2 + 3;
      for (const m of this.mobs) if (m.far !== (m.far = !m.dead && hypot(m.x - H.x, m.y - H.y) > wide && m !== this.target)) m.show(!m.far);
      for (const m of this.mobs) if (!m.dead && !m.far && m.st === "foe") foes++;
      for (const m of this.mobs) if (!m.far) this.think(m, dt, foes, st);
      this.mobs = this.mobs.filter((m) => { if (!m.gone) return true; m.destroy(); return false; });
    }
    engage(T, dt, st, late, eff) {
      const h = this.h, H = this.hero, d = hypot(T.x - H.x, T.y - H.y), reach = max(T.K.r, this.range), swing = SWING[this.job];
      if (d > reach + 0.12 && !((H.anim === swing || H.anim === "skill") && H.busy)) {
        this.repath = (this.repath || 0) - dt;
        if (this.repath <= 0 || !H.path.length) {
          this.repath = 0.25;
          // 몬스터의 옆자리로 다가간다
          const s = H.x < T.x ? -1 : 1, a = { x: T.x + s * reach * 0.92, y: T.y - 0.12 };
          H.path = this.route(H, this.open(a.x, a.y) ? a : T);
        }
        this.walk(H, dt, (d > 2.2 ? 3.7 : 3.1) * (1 + this.ex("move") / 1000) * late, "run");
        if (d < 3 + this.range * 0.4 && T.st !== "foe") { this.rouse(T); this.notice(T); }
        return;
      }
      H.path = [];
      if (T.st !== "foe") this.rouse(T);
      if (this.api.autoHunt() && h.next == null && !h.swing) this.autoSkill(T);
      if (h.next != null && !h.swing && !(H.anim === swing && H.busy)) { const i = h.next; h.next = null; if (this.can(i)) return this.unleash(i, T); }
      const gap = 100 / st.aspd / late / (this.sk.guard > 0 && this.kit()[2].way === "dodge" ? B.fight.dodgeHaste / 100 : 1); // 약하면 느리게가 아니라 여러 번 친다
      if (!H.busy) H.look(T.x - H.x, (T.y - H.y) * this.se, true);
      if (h.cool <= 0 && !h.swing) { h.swing = 1; h.cool = gap; H.look(T.x - H.x, (T.y - H.y) * this.se, true); H.play(swing, min(0.46, gap * 0.92)); }
      if (h.swing && (H.anim !== swing || H.t > H.dur * 0.55)) { h.swing = 0; this.reach_(T, "basic", () => this.harm(T, 1, "basic")); }
    }
    /** 기본 공격 몇 번이면 쓰러지나 (서버의 adventure.duel 과 같은 식). 자동 사냥이 버거우면 여러 번 친다 */
    blows(id) {
      const st = this.api.stats(), m = B.mobs[id], hit = max(1, floor((floor((st.atk * st.atk) / (st.atk + m.def)) * (1000 + floor((st.crit * (B.hero.critDmg - 1000 + this.ex("cdmg"))) / 1000))) / 1000 * (1 + (this.ex("skd") / 4 + this.ex("aoe") / 4 + this.ex("dot") / 3 + this.ex("chain") / 9 + this.ex("exec") / 5 + (this.ex("dbl") ? 200 : 0)) / 1000)));
      return max(1, Math.ceil(Math.ceil(m.hp / hit) / (this.api.autoHunt() ? this.h.info.eff / 100 : 1) - 0.05));
    }
    /** 사냥터 몬스터에게 피해. power: 기본 공격 몇 번 어치 */
    harm(T, power, by) {
      if (T.dead || this.mode !== "hunt") return;
      const h = this.h, st = this.api.stats(), F = this.kit()[3], up = this.sk.focus > 0 ? F.mul + F.mulUp * (st.skills[3] - 1) : 0;
      const n = this.blows(T.id);
      power *= 1 + (up * 0.7) / 1000;
      T.hits = (T.hits || 0) + power;
      T.hp = max(0, 1 - T.hits / n);
      const crit = random() * 1000 < st.crit + up;
      this.strike(T, round(max(1, (B.mobs[T.id].hp / n) * power) * rnd(0.9, 1.1) * (crit ? 1.5 : 1)), crit, by);
      this.api.emit("hit", crit);
      if (T.hits < n - 0.01) { T.st = "foe"; return; }
      T.hp = 0;
      this.kill(T, true);
      this.homes = this.homes.filter((o) => o !== T.home);
      this.api.emit("kill", T.id);
      // 자동 사냥의 박자는 자동이 고르는 몬스터를 잡았을 때만 넘긴다
      if (h.info.mobs.includes(T.id)) { h.at = max(0, h.at - h.info.ms[h.idx]); h.idx = (h.idx + 1) % h.info.mobs.length; }
      if (this.target === T) this.target = null;
      if (T.D.kind === 2) { h.rareNo = this.t + B.explore.rareSec[0] - 20; h.rareAt = Infinity; return; }
      this.time.delayedCall(T.D.kind ? 40000 : 7000, () => this.mode === "hunt" && this.h === h && this.spawn(T.id));
    }
    // ───────── 사냥터 스킬 (다시 쓰기 시간 · 마나는 던전과 같은 값) ─────────
    kit() { return B.jobs[this.job].skills; }
    can(i) { return this.mode === "hunt" && this.api.stats().skills[i] > 0 && !this.sk.cd[i] && this.sk.mp >= this.cost(i); }
    /** 레벨 11부터 붙는 능력 (없으면 0) */
    ex(k) { return (this.api.stats().ext || {})[k] || 0; }
    cost(i) { return floor(this.kit()[i].mp * 10 * (1 - this.ex("flow") / 1000)); }
    skill(i) {
      if (!this.can(i) || !this.hero) return false;
      const T = this.target && !this.target.dead ? this.target : null;
      // 회복이 큰 스킬은 싸우는 중이 아니어도 바로 쓴다
      if (i === 2 || i === 3 || (this.kit()[i].heal > 250 && !(T && hypot(T.x - this.hero.x, T.y - this.hero.y) < this.range + 1))) { this.unleash(i); return true; }
      if (!this.target || this.target.dead) this.attack();
      this.manual = 0; this.h.next = i; // 닿는 거리에 들어가면 나간다
      return true;
    }
    autoSkill(T) {
      const n = this.around(T).length, big = [6, 5, 4].find((i) => { const s = this.kit()[i]; return this.can(i) && (s.heal > 250 ? this.api.hp() < 0.6 : s.all ? n > 1 : T.hp > 0.6); });
      if (this.can(3)) this.h.next = 3;
      else if (big) this.h.next = big;
      else if (this.can(1) && n > 1) this.h.next = 1;
      else if (this.can(0) && T.hp > 0.4) this.h.next = 0;
    }
    /** 한꺼번에 맞는 몬스터: 전사는 내 둘레, 궁수 · 마법사는 목표 둘레 */
    around(T, r = 2.2) { const c = (this.range && T) || this.hero; const auto = this.api.autoHunt(); return this.mobs.filter((m) => !m.dead && !(m.D.kind && auto) && (m === T || hypot(m.x - c.x, m.y - c.y) < r)); }
    unleash(i, T) {
      const H = this.hero, k = this.kit()[i], lv = this.api.stats().skills[i], power = (k.mul + k.mulUp * (lv - 1)) / 1000;
      this.sk.mp -= this.cost(i); this.sk.cd[i] = floor(k.cd * (1 - this.ex("flow") / 1000)); this.big = 1 + 0.05 * (lv - 1);
      this.api.emit("cast", i);
      this.number(H.sx, H.sy - 150, k.name, "#ffe9a0", 24);
      if (i > 3) return this.spell(k, power, k.all ? this.around(T, 3) : T ? [T] : []);
      if (i === 2 && k.heal) this.api.emit("heal", k.heal / 1000);
      if (i === 2) this.sk.shield = power; // 보호막이 대신 맞아 줄 양 (최대 체력에 대한 비율)
      if (i > 1) { this.sk[i === 2 ? "guard" : "focus"] = k.dur; if (!H.busy) H.play(i === 3 ? "level" : "hit", 0.45); this.em.spark.explode(18, H.sx, H.sy - 50); return; }
      this.h.cool = 0.6; H.path = [];
      H.look(T.x - H.x, (T.y - H.y) * this.se, true); H.play(BIG[this.job], 0.5);
      this.time.delayedCall(270, () => {
        if (this.mode !== "hunt") return;
        if (i === 1 && !this.range) this.ring_();
        for (const m of i ? this.around(T) : [T]) if (!m.dead && m.im.active) this.reach_(m, i ? "spin" : "smash", () => this.harm(m, power, i ? "spin" : "smash"));
      });
    }
    /** 나중에 배운 스킬: 효과를 그리고, 닿는 때에 맞춰 피해 · 기절 · 회복 */
    spell(k, power, M) {
      const H = this.hero, [t0, gap] = SP.at[k.id], T = M[0];
      this.h.cool = (t0 + gap * (k.hits - 1)) / 1000 + 0.25; H.path = [];
      if (T) H.look(T.x - H.x, (T.y - H.y) * this.se, true);
      H.play(CALM.includes(k.id) ? "level" : BIG[this.job], 0.6);
      SP.play(this, k, M);
      const on = (f) => () => this.mode === "hunt" && f();
      for (let r = 0; r < k.hits; r++) this.time.delayedCall(t0 + r * gap, on(() => { for (const m of M) if (!m.dead && m.im.active) this.harm(m, power, k.id); }));
      this.time.delayedCall(t0, on(() => {
        this.api.emit("boom");
        if (k.stun) for (const m of M) m.ice = k.stun / 10;
        if (k.heal) { this.api.emit("heal", k.heal / 1000); this.number(H.sx, H.sy - 128, "+" + floor((this.api.stats().hp * k.heal) / 1000), "#8ff0a0", 30); }
      }));
    }
    /** 몬스터가 때리는 순간: 피하면 아무 일도 없고, 아니면 game.js 가 체력을 깎는다 */
    hurt(m) {
      const G = this.kit()[2], H = this.hero;
      if (this.sk.guard > 0 && G.way === "dodge" && random() * 1000 < G.mul + G.mulUp * (this.api.stats().skills[2] - 1)) return this.dodge();
      if (random() * 1000 < this.ex("eva")) return this.dodge();
      this.ouch(m);
      this.api.emit("ouch", m.id);
      const back = this.ex("thorn") + (this.sk.guard > 0 && G.way === "counter" ? B.fight.counter : 0);
      if (back) this.harm(m, back / 1000, "basic");
    }
    dodge() { const H = this.hero; this.number(H.sx, H.sy - 128, "피했다!", "#a8ffd8", 26); this.em.leaf.setParticleTint(0x8fffc0); this.em.leaf.explode(7, H.sx, H.sy - 50); this.em.leaf.setParticleTint(0xffffff); }
    auras(guard, focus, dt) {
      const H = this.hero, way = this.kit()[2].way;
      if (guard && way === "dodge") { // 궁수는 보호막 대신 바람이 감싼다
        if (random() < dt * 26) { this.em.leaf.setParticleTint(0x8fffc0); this.em.leaf.explode(1, H.sx + rnd(-30, 30), H.sy - rnd(10, 90)); this.em.leaf.setParticleTint(0xffffff); }
        guard = false;
      }
      this.fx.shield.setTint(way === "barrier" ? 0xd0a8ff : way === "counter" ? 0x7fd0ff : 0xffdf9a).setVisible(guard).setPosition(H.sx, H.sy - 68).setScale((0.95 + sin(this.t * 9) * 0.02) / FX);
      this.fx.aura.setVisible(focus).setPosition(H.sx, H.sy - 50).setScale((1.05 + sin(this.t * 7) * 0.08) / FX);
      if (focus && random() < dt * 14) this.em.spark.explode(1, H.sx + rnd(-34, 34), H.sy - 20);
    }
    /** 싸움을 걸면 곁에 있던 같은 무리도 함께 덤빈다 (레벨 1·2 는 혼자) */
    rouse(T) {
      const pack = B.mobs[T.id].lv < 3 || T.D.kind ? [] : this.mobs.filter((m) => m !== T && m.id === T.id && !m.dead && m.st !== "foe" && hypot(m.x - T.x, m.y - T.y) < (T.D.way === 3 ? 6 : 4.5)).slice(0, B.field.foes - 1);
      for (const m of [T, ...pack]) { m.st = "foe"; m.path = []; m.re = 0; m.cool = rnd(0.1, 0.35); }
    }
    /** 멀리서 쏘는 몬스터의 구슬: 맞는 자리에서 벗어나면 피한다 */
    spit(m) {
      const H = this.hero, x = H.x, y = H.y, o = this.add.image(m.sx, m.sy - m.K.h * 0.6, "fx-orb").setTint(m.K.tint).setScale(0.55).setDepth(6080);
      this.tweens.add({ targets: o, x: H.sx, y: H.sy - 50, duration: 420, onComplete: () => { o.destroy(); if (this.mode === "hunt" && !m.dead && hypot(H.x - x, H.y - y) < 0.75) this.hurt(m); } });
    }
    /** 정예의 큰 기술: 바닥에 붉은 원이 차오르면 밖으로 나가야 한다 */
    slam(m, d, dt) {
      if (m.boil) {
        m.path = []; m.boil -= dt; const p = 1 - max(0, m.boil) / 1.3;
        m.zone.setAlpha(0.35 + p * 0.5).setScale((1.7 / FX) * (0.55 + p * 0.45), (1.7 / FX) * this.se * (0.55 + p * 0.45));
        if (m.boil > 0) return true;
        m.boil = 0; m.zone.destroy(); m.zone = null; m.play("atk", 0.5);
        this.cameras.main.shake(200, 0.008); this.em.puff.explode(18, m.sx, m.sy); this.boom(m.sx, m.sy - 20, 1.8);
        if (d < 2.15) { this.hurt(m); this.hurt(m); }
        return true;
      }
      m.wrath = (m.wrath ?? 3) - dt;
      if (m.wrath > 0 || d > 2.4) return false;
      m.wrath = 6; m.boil = 1.3; m.play("idle", 0.5, true);
      m.zone = this.add.image(m.sx, m.sy, "fx-warn").setDepth(3).setAlpha(0);
      const im = m.im; im.once("destroy", () => m.zone && m.zone.destroy());
      return true;
    }
    notice(m) { this.number(m.sx, m.sy - m.K.h - 6, "!", "#ff8a5a", 34); }
    /** 몬스터의 하루: 어슬렁 → 알아채고 → 쫓아와 → 때린다 → 멀어지면 돌아간다 */
    think(m, dt, foes, st) {
      if (m.a < 1 && !m.dead) m.alpha((m.a = min(1, m.a + dt * 2.4)));
      if (m.ice > 0) { m.ice -= dt; m.path = []; if (!m.dead && !m.busy) m.play("idle", 3, true); return; } // 얼거나 기절
      if (m.dead || m.busy) return;
      const H = this.hero, d = hypot(H.x - m.x, H.y - m.y);
      if (m.st === "foe") {
        if (d > 6 && m !== this.target) { m.st = "idle"; m.path = this.route(m, m.home); return; }
        if (m.D.kind === 1 && this.slam(m, d, dt)) return;
        const far = m.D.way === 2 && !m.D.kind ? 2.9 : m.K.r;
        if (m.D.way === 1 && d > 1.8 && d < 4.5 && (m.rush = (m.rush || 0) - dt) <= 0) { m.rush = 4; m.go = 0.7; this.em.puff.explode(6, m.sx, m.sy); } // 돌진
        m.go = (m.go || 0) - dt;
        if (d > far + 0.1) {
          m.re = (m.re || 0) - dt;
          if (m.re <= 0) { m.re = 0.35; const s = H.x < m.x ? 1 : -1; m.path = this.clear(m, H) ? [{ x: H.x + s * far * 0.95, y: H.y + (m === this.target ? 0.1 : 0.5) }] : this.route(m, H); }
          this.walk(m, dt, m.K.v * (m.go > 0 ? 3.2 : 1.15));
          return;
        }
        m.path = [];
        m.look(H.x - m.x, (H.y - m.y) * this.se, true);
        m.play("idle", 1, true);
        m.cool -= (dt * B.mobs[m.id].spd) / 100;
        if (m.cool <= 0) {
          m.cool = 1.15;
          m.play("atk", 0.55);
          if (far > 2) { this.time.delayedCall(260, () => this.mode === "hunt" && !m.dead && this.spit(m)); return; }
          this.time.delayedCall(290, () => { if (this.mode === "hunt" && !m.dead && hypot(this.hero.x - m.x, this.hero.y - m.y) < m.K.r + 0.6) { this.hurt(m); } });
        }
        return;
      }
      // 레벨 1·2 와 나보다 많이 약한 몬스터는 먼저 덤비지 않는다. 나보다 센 몬스터는 멀리서도 알아챈다
      const lv = B.mobs[m.id].lv, eye = lv < 3 || m.D.kind === 2 || (m.D.kind && this.api.autoHunt()) || lv < st.level - 6 ? 0 : lv > st.level ? 3.2 : 2.3;
      if (d < eye && foes < B.field.foes && !this.resting) { this.rouse(m); this.notice(m); m.look(H.x - m.x, (H.y - m.y) * this.se); return; }
      if (this.walk(m, dt, m.K.v * 0.6)) return;
      if (m.anim !== "idle") m.play("idle", rnd(0.95, 1.3), true);
      if ((m.wait -= dt) > 0) return;
      m.wait = rnd(1.2, 4);
      const p = { x: m.home.x + rnd(-1.8, 1.8), y: m.home.y + rnd(-1.8, 1.8) };
      if (this.open(p.x, p.y) && this.clear(m, p)) m.path = [p];
    }

    // ───────── 던전: battle.js 계산을 0.1초마다 한 걸음씩 ─────────
    async fight(battle, zone, onEnd) {
      await this.ready;
      this.clearMobs(); this.others([]);
      this.mode = "fight";
      // 함께 보스(0층)와 주간 보스(12)는 보스 방 · 탑(10)은 층마다 다른 곳 · 특별 탐험(11)은 나오는 몬스터가 사는 곳
      const n = battle.run.floor, zones = B.zones.length, home = B.mobs[battle.waves[0][0].m]?.field;
      await this.enter(zone < zones ? areaOf(zone, floor(((n || 10) - 1) / 3)) : zone === 10 ? areaOf((n - 1) % zones, (n - 1) % 4) : zone === 11 ? areaOf(home >> 2, home & 3) : areaOf(n - 1, 3));
      if (battle.over) return; // 길을 여는 사이에 나갔다
      this.target = null; this.keys = {};
      const f = (this.fb = { b: battle, acc: 0, onEnd, hold: 0.7, until: 0, hitAt: 0 }), A = this.arena, H = this.hero;
      Object.assign(H, { x: A.x - 3.4, y: A.y, path: [{ x: A.x - 0.75 - this.range * 0.45, y: A.y }] });
      H.play("idle", 1.1, true); H.look(1, 0);
      this.snap = true;
      this.dusk.setAlpha(0.62);
      const arts = new Set(battle.waves.flat().map((m) => (m.m >= B.bossId ? B.bosses[m.m - B.bossId] : B.mobs[m.m]).art));
      await Promise.all([...arts].map((a) => SPR.sheet(a)));
      f.go = true;
    }
    stopFight() { this.fb = null; this.clearMobs(); this.mode = "idle"; this.dusk.setAlpha(0); this.dark.setAlpha(0); if (this.hero) { this.hero.z = 0; this.hero.play("idle", 1.1, true); Object.assign(this.hero, this.near(0, -2.8), { path: [] }); this.snap = true; } }
    async wave(ms) {
      const old = this.mobs, A = this.arena, gen = this.gen, f = this.fb;
      this.mobs = [];
      this.old = old.filter((m) => m.dead || m.doomed); // 쓰러지는 모습은 끝까지 보여 준다
      old.forEach((m) => (m.dead || m.doomed ? this.time.delayedCall(1100, () => m.destroy()) : m.destroy()));
      const n = ms.length, at = [];
      for (let i = 0; i < n; i++) at.push(ms[i].boss ? [1.25, 0] : ms[0].boss ? [0.4, i === 1 ? 0.95 : -0.95] : n === 1 ? [0.45, 0] : [[0.45, -0.28], [0.95, 0.75], [1.65, -0.35]][i]);
      const list = await Promise.all(ms.map((s, i) => this.mob(s.m, A.x + at[i][0], A.y + at[i][1])));
      if (gen !== this.gen || this.fb !== f) return list.forEach((m) => m.destroy());
      list.forEach((m, i) => { m.src = ms[i]; m.max = ms[i].max; m.base = { x: m.x, y: m.y }; m.look(-1, 0, true); });
      this.mobs = list;
      if (list[0].boss) {
        const m = list[0];
        f.hold = 2.4;
        m.a = 1; m.alpha(1); m.z = 900;
        if (this.fb.b.run && !this.fb.b.run.floor) { m.im.setScale(1.25); m.sh *= 1.25; m.K = { ...m.K, h: m.K.h * 1.25 }; }
        this.api.emit("boss", m.id);
        this.tweens.add({ targets: this.dark, alpha: 0.55, duration: 350, yoyo: true, hold: 1500 });
        this.tweens.add({ targets: m, z: 0, delay: 500, duration: 420, ease: "Quad.In", onComplete: () => { if (!m.im.active) return; this.cameras.main.shake(520, 0.016); this.em.puff.explode(30, m.sx, m.sy); this.em.leaf.explode(30, m.sx, m.sy - 20); this.boom(m.sx, m.sy - 70, 2.2); m.play("hit", 0.5); } });
        list.slice(1).forEach((o) => o.alpha(0)); // 부르기 전의 동료는 보이지 않는다
      } else list.forEach((m) => { m.x += 3.6; m.path = [{ ...m.base }]; });
    }
    stepFight(dt) {
      const f = this.fb, b = f.b, H = this.hero;
      this.walk(H, dt, 3.4, "run");
      if (!H.path.length && H.anim === "run") H.play("idle", 1.1, true);
      if (!f.go) return;
      if (f.hold > 0) f.hold -= dt;
      else if (!b.over) {
        f.acc = min(f.acc + dt, 0.5);
        while (f.acc >= 0.1 && !b.over) { f.acc -= 0.1; this.api.emit("tick", b); b.step(); }
      }
      for (const e of b.ev.splice(0)) this.event(e);
      let charge = null;
      for (const m of this.mobs) {
        if (m.src.wait) { m.alpha((m.a = 0)); m.hp = 0; continue; }
        if (m.a < 1 && !m.dead) m.alpha((m.a = min(1, m.a + dt * 4)));
        if (m.dead) continue;
        if (m.path.length) this.walk(m, dt, 4.2); else if (!m.busy) { m.look(-1, 0, true); m.play("idle", m.src.stun > 0 ? 3 : 1.1, true); }
        m.hp = m.src.hp / m.max;
        if (m.src.charge > 0) { charge = m; m.x = m.base.x + rnd(-0.03, 0.03); m.im.setTint(sin(this.t * 22) > 0 ? 0xff9a8a : 0xffffff); m.red = true; }
        else if (m.src.wall > 0 || m.src.open > 0) { m.red = true; m.im.setTint(m.src.wall > 0 ? 0x9fc8ff : 0xfff0a0); } // 방패 · 빈틈
        else if (m.red) { m.red = false; m.x = m.base.x; m.im.setTint(m.tone); }
      }
      this.fx.warn.setVisible(!!charge);
      if (charge) this.fx.warn.setPosition(charge.sx, charge.sy - charge.K.h - 34).setScale(((1.3 + sin(this.t * 18) * 0.15) * 1.2) / FX);
      this.auras(b.guard > 0, b.focus > 0, dt);
    }
    event(e) {
      const m = this.mobs[e.i], H = this.hero, f = this.fb, left = f.until - this.time.now, sp = e.k === "hit" && SP.at[e.by];
      // 큰 기술이 펼쳐지는 동안 계산은 멈춰 있고(hold), 맞는 순간 · 다음 무리 · 끝은 그림에 맞춰 늦춘다
      if (!e.late && (sp || (left > 0 && (e.k === "wave" || e.k === "end" || e.k === "heal")))) {
        if (e.dead) m.doomed = true;
        return this.time.delayedCall(sp ? sp[0] + sp[1] * e.r : e.k === "heal" ? f.hitAt : left, () => { if (this.fb === f) this.event({ ...e, late: m || 1 }); });
      }
      if (sp) {
        const t = e.late;
        if (t.im && t.im.active) { this.strike(t, e.v, e.crit, e.by); if (e.dead) this.kill(t, true); }
      } else if (e.k === "heal") { if (e.v) this.number(H.sx, H.sy - 128, "+" + e.v, "#8ff0a0", 30); }
      else if (e.k === "wave") this.wave(this.fb.b.mobs);
      else if (e.k === "hit") {
        if (m) {
          if (e.by === "basic") { H.look(m.x - H.x, (m.y - H.y) * this.se, true); H.play(SWING[this.job], 0.4); H.t = this.range ? 0.22 : 0.16; }
          if (e.dead) m.doomed = true;
          this.reach_(m, e.by, () => { this.strike(m, e.v, e.crit, e.by); if (e.dead) this.kill(m, true); });
        }
      } else if (e.k === "sting") {
        if (m && m.im.active) {
          this.number(m.sx + rnd(-22, 22), m.sy - m.K.h * 0.8, e.v, { thorn: "#9fe0ff", burn: "#ffa050", chain: "#ffd84a" }[e.by], 20);
          if (e.by === "chain") this.boom(m.sx, m.sy - m.K.h * 0.5, 0.8); else if (e.by === "burn") { this.em.spark.setParticleTint(0xff8a3a); this.em.spark.explode(3, m.sx, m.sy - m.K.h * 0.4); this.em.spark.setParticleTint(0xffffff); }
          if (e.dead && !m.doomed) { m.doomed = true; this.kill(m, true); }
        }
      } else if (e.k === "hurt") {
        if (m) {
          m.im.setTint(m.tone);
          m.play("atk", e.heavy ? 0.7 : 0.5); m.t = 0.2;
          if (!m.boss) { m.x = H.x + min(0.9, (m.base.x - H.x) * 0.72); m.path = [{ ...m.base }]; }
          if (!e.miss) this.ouch(m, e.heavy);
        }
        if (e.miss) this.dodge(); else this.number(H.sx, H.sy - 128, e.v || "막았다!", e.guarded ? "#9fd0ff" : "#ff7d7d", e.heavy ? 40 : 24);
        if (e.heavy) { this.cameras.main.shake(260, e.guarded ? 0.005 : 0.014); this.boom(H.sx + 20, H.sy - 50, e.guarded ? 1.1 : 1.6); }
        if (e.parry) this.em.star.explode(22, H.sx + 40, H.sy - 60);
      } else if (e.k === "cast") {
        H.look(1, 0, true);
        this.big = 1 + 0.05 * (this.fb.b.lv[e.s] - 1);
        if (e.s < 2) { H.play(BIG[this.job], 0.55); if (this.range) H.t = 0.2; }
        if (e.s === 1 && !this.range) this.ring_();
        if (e.s > 3) {
          const b = this.fb.b, k = b.sk[e.s], [t0, gap] = SP.at[k.id], M = this.mobs.filter((o) => !o.dead && !o.doomed && o.src), ms = t0 + gap * (k.hits - 1);
          H.play(CALM.includes(k.id) ? "level" : BIG[this.job], 0.6);
          SP.play(this, k, k.all ? M : M.slice(0, 1));
          f.hold = (ms + 120) / 1000; f.hitAt = t0; f.until = this.time.now + ms + 60;
          this.number(H.sx, H.sy - 158, k.name, "#ffe9a0", 32);
          this.time.delayedCall(t0, () => this.fb === f && this.api.emit("boom"));
        } else if (e.s >= 2) { H.play(e.s === 3 ? "level" : "hit", 0.6); this.em.spark.explode(18, H.sx, H.sy - 50); }
      } else if (e.k === "potion") {
        this.em.spark.setParticleTint(e.s === 4 ? 0xff9a9a : 0x9ad0ff); this.em.spark.explode(20, H.sx, H.sy - 50); this.em.spark.setParticleTint(0xffffff);
        this.number(H.sx, H.sy - 128, "+" + (e.s === 4 ? e.v : floor(e.v / 10)), e.s === 4 ? "#8ff0a0" : "#9fd0ff", 30);
      } else if (m && m.im.active && (e.k === "phase" || e.k === "wall" || e.k === "mend" || e.k === "call")) {
        const say = { phase: ["힘을 끌어올렸다!", "#ff9a5a"], wall: ["방패!", "#9fd0ff"], mend: ["동료 회복", "#8ff0a0"], call: ["나도 있다!", "#ffe9a0"] }[e.k];
        this.number(m.sx, m.sy - m.K.h - 20, say[0], say[1], e.k === "phase" ? 34 : 22);
        if (e.k === "phase") { m.play("hit", 0.5); this.cameras.main.shake(320, 0.01); this.boom(m.sx, m.sy - 70, 1.8); this.em.star.explode(20, m.sx, m.sy - 70); }
        else if (e.k !== "wall") this.em[e.k === "call" ? "puff" : "spark"].explode(16, m.sx, m.sy - 40);
      } else if (e.k === "end") {
        for (const n of ["aura", "warn", "shield"]) this.fx[n].setVisible(false);
        if (e.r === 1) { H.look(0, -1); H.play("win", 0.9); this.em.spark.explode(30, H.sx, H.sy - 60); }
        else if (e.r === 2) H.play("die", 0.7);
        this.time.delayedCall(e.r === 1 ? 1700 : 1100, () => this.fb === f && f.onEnd(f.b));
      }
      this.api.emit("fight", e);
    }
    levelUp() {
      const H = this.hero;
      if (!H) return;
      H.look(0, -1); H.path = []; H.play("level", 1.1); this.manual = 1.1;
      this.em.spark.explode(36, H.sx, H.sy - 50); this.em.star.explode(18, H.sx, H.sy - 80); this.boom(H.sx, H.sy - 60, 1.5);
      this.number(H.sx, H.sy - 170, "레벨 업!", "#ffe45c", 42);
    }

    // ───────── 매 프레임 ─────────
    update(_, ms) {
      if (!this.booted || !this.hero || !this.vw) return;
      const dt = min(ms / 1000, 0.1), H = this.hero;
      this.t += dt;
      if (this.mode === "hunt") this.stepHunt(this.paused ? 0 : dt);
      else if (this.mode === "town") this.stepTown(this.paused ? 0 : dt);
      else if (this.mode === "fight" && this.fb) this.stepFight(dt);
      H.tick(dt);
      if (this.pet) this.stepPet(dt);
      for (const m of this.mobs) if (m.im.active && !m.far) m.tick(dt); // 화면 밖 먼 몬스터는 잠든다
      if (this.old.length) { this.old = this.old.filter((m) => m.im.active); this.old.forEach((m) => m.tick(dt)); }
      this.stepDrops(dt);
      // 카메라: 화면 위아래 창에 가려지지 않는 가운데에 모험가를 둔다
      const mid = (this.view.bottom - this.view.top) / 2, fight = this.mode === "fight" ? 0.75 * PX : 0;
      const [tx, ty] = this.look_(H.sx + fight, H.sy - 56 + mid);
      const k = this.snap ? 1 : 1 - Math.exp(-dt * 5);
      this.snap = false;
      this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k;
      const cam = this.cameras.main, cx = this.cx, cy = this.cy;
      this.stream(cx, cy);
      cam.centerOn(cx, cy);
      this.rays.forEach((r, i) => r.setPosition(cx + [-0.32, 0.02, 0.4][i] * this.vw + sin(this.t * 0.13 + i * 2) * 60, cy).setAlpha(this.ray * (this.mode === "fight" ? 0.02 : 0.075) + sin(this.t * 0.4 + i) * 0.025));
      const lite = this.api.lite;
      if (this.rays[0].visible === lite) { this.rays.forEach((r) => r.setVisible(!lite)); this.airDust.setVisible(!lite); }
      this.stepScenery(dt, cx, cy);
      this.airLeaf.setPosition(cx, cy); this.airDust.setPosition(cx, cy);
      this.dusk.setPosition(cx, cy).setSize(this.vw + 80, this.vh + 80); this.dark.setPosition(cx, cy).setSize(this.vw + 80, this.vh + 80);
      if (this.gem) this.gem.setScale(0.95 + sin(this.t * 1.7) * 0.12).setAlpha(0.5 + sin(this.t * 1.7) * 0.15);
      const lamp = this.dusk.alpha ? 0.9 + sin(this.t * 5) * 0.06 : 0;
      this.lamps.forEach((l) => l.setAlpha(lamp * 0.6).setScale(0.8));
      // 나무가 모험가를 가리면 살짝 비친다
      const L = cx - this.vw / 2, T = cy - this.vh / 2;
      for (const p of this.props) {
        const on = p.r > L && p.l < L + this.vw && p.b + 60 > T && p.t < T + this.vh; // 화면 밖의 소품은 그리지 않는다
        if (p.im.visible !== on) p.im.setVisible(on);
        if (!on || !p.tall) continue;
        const cover = H.sx > p.l + 14 && H.sx < p.r - 14 && H.sy > p.t + 20 && H.sy - 60 < p.b && p.im.depth > H.im.depth, a = p.im.alpha, g = cover ? 0.42 : 1;
        if (a !== g) p.im.setAlpha(abs(a - g) < 0.03 ? g : a + (g - a) * min(1, dt * 8));
      }
      if (this.ring && random() < dt * 1.6) { this.em.spark.setParticleTint(0xffc890); this.em.spark.explode(1, H.sx + (H.flip ? 16 : -16), H.sy - 62); this.em.spark.setParticleTint(0xffffff); } // 반지: 손에서 가끔 반짝
      this.bars();
    }
    danger(gap) { return gap < -5 ? "#c4ccd6" : gap < 2 ? "#ffffff" : gap < 5 ? "#ffbe4a" : "#ff7d66"; }
    bars() {
      const g = this.hpG.clear(), H = this.hero, T = this.target;
      const bar = (x, y, w, h, p, c) => { g.fillStyle(0x1c1426, 0.88).fillRoundedRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h / 2 + 2); if (p > 0.02) { g.fillStyle(c, 1).fillRoundedRect(x - w / 2, y, max(h, w * p), h, h / 2); g.fillStyle(0xffffff, 0.35).fillRoundedRect(x - w / 2 + 2, y + 1, max(2, w * p - 4), h * 0.35, 2); } };
      const wait = this.fb && this.fb.hold > 0.1;
      let tag = null;
      const roof = this.mode === "fight" ? this.cy - this.vh / 2 + (96 * this.vh) / innerHeight : -1e9, head = (m) => max(roof, m.sy - m.K.h - 14); // 큰 보스의 이름이 위쪽 시간 표시에 가리지 않게
      for (const m of this.mobs) {
        if (m.dead || (m.boss && wait) || (m.src && m.src.wait)) continue;
        if (this.mode === "fight" || m === T || m.hp < 1) bar(m.sx, head(m), m.boss ? 150 : 58, m.boss ? 12 : 7, m.hp, m.boss ? 0xff5a3c : 0xff6f7d);
        if (m === T || (this.mode === "fight" && this.mobs.length === 1)) tag = m;
      }
      // 가까운 몬스터의 레벨과 이름: 회색 = 쉬움 · 흰색 = 알맞음 · 주황 = 조금 셈 · 빨강 = 위험
      const my = this.api.stats().level;
      const put = []; // 가까운 것부터 적고, 겹치는 이름은 접어 둔다
      if (this.mode === "hunt") for (const m of [...this.mobs].sort((a, b) => (b.D.kind || 0) - (a.D.kind || 0) || hypot(a.x - H.x, a.y - H.y) - hypot(b.x - H.x, b.y - H.y))) {
        const on = !m.dead && !m.far && m !== T && (m.D.kind || hypot(m.x - H.x, m.y - H.y) < 6) && !put.some((q) => abs(q.sx - m.sx) < 104 && abs(q.sy - m.sy) < 19);
        if (!on) { if (m.plate) m.plate.setVisible(false); continue; }
        put.push(m);
        const d = B.mobs[m.id], c = d.kind === 2 ? "#ffe45c" : this.danger(d.lv - my);
        if (!m.plate) m.plate = this.add.text(0, 0, `${["", "정예 ", "희귀 "][d.kind || 0]}Lv.${d.lv} ${d.name}`, { fontFamily: font, fontSize: "14px", color: c, stroke: "#2b1d33", strokeThickness: 4 }).setOrigin(0.5).setResolution(2).setDepth(6999);
        else if (m.plate.style.color !== c) m.plate.setColor(c);
        m.plate.setVisible(true).setPosition(m.sx, m.sy + 14);
      }
      this.label.setVisible(!!tag);
      if (tag) { const d = tag.id >= B.bossId ? B.bosses[tag.id - B.bossId] : B.mobs[tag.id], s = tag.boss ? d.name : `Lv.${d.lv} ${d.name}`; if (this.label.text !== s) this.label.setText(s); this.label.setPosition(tag.sx, head(tag) - 14); }
      const on = T && !T.dead && this.mode === "hunt";
      this.mark.setVisible(!!on);
      if (on) this.mark.setPosition(T.sx, T.sy).setScale(0.36 + sin(this.t * 6) * 0.02, 0.22 + sin(this.t * 6) * 0.012).setAlpha(0.8);
      const hp = this.api.hp();
      if (this.mode === "hunt" && hp < 0.995) bar(H.sx, H.sy + 6, 70, 8, hp, hp < 0.35 ? 0xff5a4a : 0x7be07a);
      const me = this.api.stats();
      if (me.name && this.nameTag.text !== me.name) this.nameTag.setText(me.name);
      this.nameTag.setPosition(H.sx, -H.y * PX * this.se + 16);
    }
  }
  window.ADV_WORLD = World;
})();
