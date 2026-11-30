"use strict";
/* 알까기: 내 차례에 게임 안의 수 계산(plan — 판을 복사해 굴려 보는 읽기 전용 함수)으로 고른 수를,
   진짜 마우스로 내 알을 눌러 뒤로 당겼다 놓아 쏜다. 사람처럼 가끔 덜 좋은 수 · 조준 흔들림 · 1~2초 고민. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;
const PULL_MAX = 110;
const VMAX = 1150;
const SKILL = "{ bestP: 0.75, sloppy: false, aimErr: 0.035, powErr: 0.1 }";

module.exports = {
  id: "alggagi",
  level: "easy",
  strategy: "E",
  genre: "casual",
  instrument: {
    script: /\/games\/alggagi\/game\.js/,
    expose: `(want) => {
      const out = { state, phase, turn, stage: stageIndex, score, hearts, win: roundResult ? !!roundResult.win : null,
        me: stones.filter((s) => s.team === 'me' && s.state === 'board').length,
        ai: stones.filter((s) => s.team !== 'me' && s.state === 'board').length };
      if (want && state === 'play' && phase === 'aim' && turn === 'me') {
        const c = plan('me', ${SKILL});
        out.plan = c ? { x: c.s.x, y: c.s.y, vx: c.vx, vy: c.vy } : null;
      }
      return out;
    }`,
  },
  hooks: ["손가락 한 번에 깜장이 퐁!", "알끼리 딱! 밀어내기 한판", "몇 스테이지까지 갈까?"],
  captions: { score: ["퐁! 떨어졌다", "한 번에 두 개!", "딱!"], fail: ["앗, 내 알이…"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇 판?", "알까기"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(600);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const to = (x, y) => [box.x + (x / W) * box.width, box.y + (y / H) * box.height];
    const want = () => io.page.evaluate(() => (window.__reel ? window.__reel.peek(true) : null)).catch(() => null);
    let prev = null;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && s.state === "play" && prev.state === "play") {
        const outAi = prev.ai - s.ai;
        if (outAi >= 2) io.mark("score", "한 번에 두 개!", 2.5);
        else if (outAi === 1) io.mark("score", "퐁! 떨어졌다", 1.5);
        if (s.me < prev.me && prev.turn === "me") io.mark("fail", "앗, 내 알이…", 1.2);
      }
      if (prev && prev.state === "play" && s.state !== "play" && s.state !== "paused") {
        if (s.state === "allclear" || s.win) io.mark("clear", "스테이지 클리어!", 4);
        else if (s.state === "over") io.mark("fail", "게임 끝", 2);
        else io.mark("fail", "아깝다!", 1.5);
      }
      if (s.state === "play" && s.phase === "aim" && s.turn === "me") {
        await sleep(rand(700, 1600)); // 고민
        const p = await want();
        if (!io.running()) break;
        if (p && p.plan && p.phase === "aim" && p.turn === "me") {
          const { x, y, vx, vy } = p.plan;
          const v = Math.hypot(vx, vy);
          const len = Math.min(1, v / VMAX) * PULL_MAX;
          const ex = x - (vx / v) * len;
          const ey = y - (vy / v) * len;
          await io.mouse.move(...to(x, y));
          await io.mouse.down();
          await sleep(rand(120, 220));
          await io.mouse.move(...to(ex, ey), { steps: 14 });
          await sleep(rand(250, 500)); // 겨누기
          await io.mouse.up();
          await sleep(500);
        }
      } else if (s.state === "round" || s.state === "over" || s.state === "allclear") {
        await sleep(rand(1800, 2400));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        await sleep(500);
      } else await sleep(120);
      prev = s;
    }
  },
};
