"use strict";
/* 과일 받기: 떨어지는 과일 · 폭탄을 읽기 전용으로 보고(instrument), 진짜 마우스로 바구니를 옮긴다.
   가장 먼저 닿을 과일 아래로, 폭탄이 바구니 위에 오면 비킨다. 사람처럼 조금 늦고 빗나간다. */
const { sleep, rand } = require("../io");

const W = 390;

module.exports = {
  id: "fruit-catch",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/fruit-catch\/game\.js/,
    expose: "() => ({ state, score, lives, stage: stageIndex, bx: basket.x, by: basket.y, items: items.map((i) => ({ x: i.x, y: i.y, vy: i.vy, bomb: !!i.bomb })) })",
  },
  hooks: ["폭탄은 피하고 과일만 쏙!", "몇 개나 받을 수 있어?", "손이 바구니보다 빨라야 한다"],
  captions: { score: ["냠!", "받았다!", "연속 캐치!"], fail: ["앗, 폭탄!"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇 개 받아?", "과일 받기"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(900);
    await io.click("#start-btn");
    await sleep(500);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const toX = (x) => box.x + (x / W) * box.width;
    const y = box.y + box.height * 0.85;
    let score = 0;
    let lives = null;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "play") {
        if (s.score > score) io.mark("score", `+${s.score - score}`, 1);
        if (lives !== null && s.lives < lives) io.mark("fail", "앗, 폭탄!", 2);
        score = s.score;
        lives = s.lives;
        const eta = (i) => (s.by - i.y) / Math.max(60, i.vy);
        const fruits = s.items.filter((i) => !i.bomb && i.y < s.by && eta(i) < 1.6).sort((a, b) => eta(a) - eta(b));
        let tx = fruits.length ? fruits[0].x : s.bx;
        const danger = s.items.find((i) => i.bomb && i.y < s.by && eta(i) < 0.7 && Math.abs(i.x - tx) < 60);
        if (danger) tx = danger.x > W / 2 ? danger.x - 110 : danger.x + 110;
        await io.mouse.move(toX(Math.max(44, Math.min(W - 44, tx + rand(-10, 10)))), y, { steps: 4 });
      }
      if (state === "play" && s.state !== "play" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
      state = s.state;
      if (s.state !== "play" && s.state !== "paused" && s.state !== "title") {
        await sleep(rand(1500, 2000));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        lives = null;
      }
      await sleep(40);
    }
  },
};
