"use strict";
/* 우주 회피: 운석 · 레이저 경고 · 아이템을 읽기 전용으로 보고(instrument), 진짜 마우스를 누른 채 끌어 비행기를 옮긴다(누르는 동안 자동 발사).
   위험 점수가 가장 낮은 x 로, 아이템은 끌림. 사람처럼 0.09~0.18초마다 판단. */
const { sleep, rand } = require("../io");

function bestX(s) {
  let best = s.px;
  let bestCost = Infinity;
  for (let x = 30; x <= s.W - 30; x += 12) {
    let cost = Math.abs(x - s.px) * 0.02;
    for (const h of s.hazards) {
      const dy = s.py - h.y;
      if (dy < -40 || dy > 330) continue;
      const gap = Math.abs(h.x - x) - h.r - 30;
      if (gap < 0) cost += (h.type === "mine" ? 9 : 6) * (1 - dy / 400);
      else if (gap < 20) cost += 1;
    }
    for (const w of s.warnings) if (Math.abs(w.x - x) < 46) cost += w.active ? 30 : 12;
    for (const it of s.items) if (s.py - it.y < 260 && s.py - it.y > 0 && Math.abs(it.x - x) < 24) cost -= 2;
    if (cost < bestCost) {
      bestCost = cost;
      best = x;
    }
  }
  return best;
}

module.exports = {
  id: "cosmic-dodge",
  level: "normal",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/cosmic-dodge\/game\.js/,
    expose: "() => ({ state, stage, score, lives, W, H, px: player.x, py: player.y, hazards: hazards.map((h) => ({ x: h.x, y: h.y, r: h.r, type: h.type })), warnings: warnings.map((w) => ({ x: w.x, active: !!w.active })), items: items.map((i) => ({ x: i.x, y: i.y })), boss: !!boss })",
  },
  hooks: ["운석 비 속을 뚫고 간다!", "레이저 경고 뜨면 바로 피해!", "보스까지 살아남을까?"],
  captions: { score: ["격파!", "연속 격파!", "아슬아슬 회피!"], fail: ["으악, 맞았다!"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇 단계?", "우주 회피"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(600);
    const s = await io.peek();
    if (s && s.state === "playing") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "playing");
  },

  async play(io) {
    const box = await io.box("canvas");
    let down = false;
    let score = 0;
    let lives = null;
    let state = "playing";
    let boss = false;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "playing") {
        if (s.score >= score + 300) {
          io.mark("score", "격파!", 1.2);
          score = s.score;
        }
        if (s.boss && !boss) io.mark("score", "보스 등장!", 2);
        boss = s.boss;
        if (lives !== null && s.lives < lives) io.mark("fail", "맞았다!", 2);
        lives = s.lives;
        const tx = bestX(s);
        const y = box.y + s.py + 35;
        if (!down) {
          await io.mouse.move(box.x + s.px, y);
          await io.mouse.down();
          down = true;
        }
        await io.mouse.move(box.x + tx + rand(-5, 5), y, { steps: 2 });
        await sleep(rand(90, 180));
      } else {
        if (down) {
          await io.mouse.up();
          down = false;
        }
        if (state === "playing" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
        if (s.state === "clear" || s.state === "over") {
          await sleep(rand(1600, 2200));
          for (const b of ["#next-btn", "#retry-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          score = 0;
          lives = null;
          await sleep(400);
        }
        await sleep(120);
      }
      state = s.state;
    }
  },
};
