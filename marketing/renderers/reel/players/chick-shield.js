"use strict";
/* 삐약이 방패: 적 · 탄을 읽기 전용으로 보고(instrument), 진짜 마우스를 누른 채 끌어 가장 가까운 적 아래로 (자동 발사),
   내려오는 탄이 가까우면 옆으로 비킨다. 사람처럼 0.12~0.22초마다 판단. */
const { sleep, rand } = require("../io");

const W = 390;

module.exports = {
  id: "chick-shield",
  level: "easy",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/chick-shield\/game\.js/,
    expose: "() => ({ state, score, lives, px: player.x, py: player.y, enemies: enemies.map((e) => ({ x: e.x, y: e.y })), shots: bullets.filter((b) => b.vy > 0).map((b) => ({ x: b.x, y: b.y })) })",
  },
  hooks: ["삐약이가 하늘을 지킨다!", "적을 몇 마리나 막을까?", "탄을 피하며 쏘기"],
  captions: { score: ["명중!", "격추!", "연속 명중!"], fail: ["윽, 맞았다!"] },
  thumbText: ["몇 점?", "삐약이 방패"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(900);
    await io.click("#start-btn");
    await sleep(600);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const toX = (x) => box.x + (x / W) * box.width;
    const y = box.y + box.height * 0.85;
    let down = false;
    let score = 0;
    let lives = null;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "play") {
        if (s.score >= score + 50) {
          io.mark("score", "명중!", 1.2);
          score = s.score;
        }
        if (lives !== null && s.lives < lives) io.mark("fail", "맞았다!", 2);
        lives = s.lives;
        const near = s.enemies.filter((e) => e.y > 0).sort((a, b) => b.y - a.y)[0];
        let tx = near ? near.x : W / 2;
        const threat = s.shots.find((b) => b.y > s.py - 160 && b.y < s.py && Math.abs(b.x - s.px) < 34);
        if (threat) tx = threat.x > s.px ? s.px - 70 : s.px + 70;
        if (!down) {
          await io.mouse.move(toX(s.px), y);
          await io.mouse.down();
          down = true;
        }
        await io.mouse.move(toX(Math.max(30, Math.min(W - 30, tx + rand(-8, 8)))), y);
        await sleep(rand(120, 220));
      } else {
        if (down) {
          await io.mouse.up();
          down = false;
        }
        if (s.state === "over") {
          io.mark("fail", "게임 끝", 2);
          await sleep(rand(1600, 2200));
          if (await io.visible("#retry-btn")) await io.click("#retry-btn");
          score = 0;
          lives = null;
        }
        await sleep(120);
      }
    }
  },
};
