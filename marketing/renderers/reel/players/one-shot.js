"use strict";
/* 한 발 저격(2D): 조준점(흔들림 · 바람 포함)과 표적 머리 위치를 읽기 전용으로 보고(instrument),
   진짜 마우스로 화면을 끌어 조준, 스코프는 C 키, 숨 참기는 Shift, 격발은 스페이스 — 모두 진짜 입력.
   조준점이 머리 안에 들어올 때만 쏨. 사람처럼 0.25~0.6초 숨 고르기, 가끔 몸통으로 만족. */
const { sleep, rand } = require("../io");

const W = 390;

module.exports = {
  id: "one-shot",
  level: "normal",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/one-shot\/game\.js/,
    expose: `() => {
      const a = aimWorld();
      const z = viewZoom();
      const drift = (Math.sin(time * 0.85) * wind * 16) / z;
      return { state, stage: stageIndex, score, ammo, scoped, zoom: z, ax: a.x + drift, ay: a.y,
        targets: targets.filter((t) => t.alive).map((t) => { const h = targetH(t); const w = targetW(t); const top = t.y - h * 0.5;
          return { x: t.x, hy: top + h * 0.14, by: top + h * 0.42, hr: w * 0.28, bw: w * 0.3, s: t.s }; }) };
    }`,
  },
  hooks: ["한 발에 맞혀라!", "숨 참고… 탕!", "바람까지 계산해야 해"],
  captions: { score: ["헤드샷!", "명중!", "원샷 원킬!"], fail: ["빗나갔다!"], clear: ["스테이지 클리어!"] },
  thumbText: ["한 발에?", "한 발 저격"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(700);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const k = box.width / W; // 게임 좌표 1 = 화면 몇 px
    const cx = box.x + box.width * 0.5;
    const cy = box.y + box.height * 0.42;
    let breath = false;
    const setBreath = async (on) => {
      if (on === breath) return;
      if (on) await io.keyboard.down("Shift");
      else await io.keyboard.up("Shift");
      breath = on;
    };
    let prev = null;
    let aimAt = null;
    let settle = 0;
    let head = true;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (prev && prev.state === "play" && s.state === "play" && s.score > prev.score) io.mark("score", s.score - prev.score >= 150 ? "헤드샷!" : "명중!", 2.5);
      if (prev && prev.state === "play" && s.state === "play" && s.ammo < prev.ammo && s.score === prev.score) io.mark("fail", "빗나갔다!", 1.2);
      if (prev && prev.state === "play" && s.state !== "play" && s.state !== "paused") {
        await setBreath(false);
        if (s.state === "over") io.mark("fail", "총알이 다 떨어졌다", 2);
        else io.mark("clear", "스테이지 클리어!", 4);
      }
      if (s.state === "play" && s.targets.length && s.ammo > 0) {
        if (!s.scoped) {
          await sleep(rand(500, 900)); // 둘러보기
          await io.keyboard.press("KeyC");
          await sleep(rand(250, 400));
          continue;
        }
        let t = s.targets.find((x) => aimAt && Math.abs(x.x - aimAt.x) < 1);
        if (!t) {
          t = s.targets.slice().sort((a, b) => Math.hypot(a.x - s.ax, a.hy - s.ay) - Math.hypot(b.x - s.ax, b.hy - s.ay))[0];
          aimAt = t;
          head = Math.random() < 0.8;
          settle = 0;
        }
        const ty = head ? t.hy : t.by;
        const rad = head ? t.hr * 0.6 : t.bw * 0.6;
        const ex = t.x - s.ax;
        const ey = ty - s.ay;
        if (Math.hypot(ex, ey) < rad * 4) await setBreath(true);
        if (Math.hypot(ex, ey) > rad) {
          settle = 0;
          // 스코프에선 화면을 끄는 반대로 조준이 움직임: 조준 += -끈 거리 · 0.48/줌 · 1.25
          const sens = (0.48 / s.zoom) * 1.25;
          const dx = Math.max(-150, Math.min(150, (-ex / sens) * k * rand(0.85, 1)));
          const dy = Math.max(-150, Math.min(150, (-ey / sens) * k * rand(0.85, 1)));
          await io.mouse.move(cx, cy);
          await io.mouse.down();
          const n = Math.max(2, Math.min(8, Math.round(Math.hypot(dx, dy) / 15)));
          for (let i = 1; i <= n; i += 1) {
            await io.mouse.move(cx + (dx * i) / n, cy + (dy * i) / n);
            await sleep(rand(10, 20));
          }
          await io.mouse.up();
          await sleep(rand(40, 90));
        } else {
          settle += 1;
          if (settle < 2) {
            await sleep(rand(250, 600)); // 숨 고르기
            continue;
          }
          await io.keyboard.press("Space");
          await sleep(rand(500, 800));
          await setBreath(false);
          aimAt = null;
        }
      } else if (s.state === "clear" || s.state === "over" || s.state === "allclear") {
        await setBreath(false);
        await sleep(rand(1800, 2400));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        aimAt = null;
        await sleep(600);
      } else await sleep(100);
      prev = s;
    }
    await setBreath(false);
  },
};
