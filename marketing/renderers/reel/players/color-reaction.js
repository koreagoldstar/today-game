"use strict";
/* 색깔 반응 테스트: 제시된 색(읽기 전용 instrument)이 뜨면 0.28~0.45초 뒤 그 색 버튼을 진짜로 누른다. 속임 색에는 안 누름, 가끔 틀림. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "color-reaction",
  level: "easy",
  strategy: "E",
  genre: "sports",
  instrument: {
    script: /\/games\/color-reaction\/game\.js/,
    expose: "() => ({ state, phase, round, target: target ? target.id : null })",
  },
  hooks: ["이 색 맞추기, 몇 초 걸려?", "속는 색 조심!", "눈보다 손이 빨라야 한다"],
  captions: { score: ["빠르다!", "정답!", "반사신경 굿"], fail: ["앗, 틀렸다!"], clear: ["기록 완성!"] },
  thumbText: ["몇 초?", "색깔 반응"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(400);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    let lastRound = -1;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(50);
        continue;
      }
      if (s.state === "play" && s.phase === "show" && s.round !== lastRound && s.target) {
        lastRound = s.round;
        await sleep(rand(280, 450));
        const wrong = Math.random() < 0.08;
        const sel = wrong ? `#pads .pad:not([data-color="${s.target}"])` : `#pads .pad[data-color="${s.target}"]`;
        await io.page.locator(sel).first().dispatchEvent("pointerdown").catch(() => {});
        io.mark(wrong ? "fail" : "score", wrong ? "틀렸다!" : "정답!", wrong ? 1.5 : 1.2);
        if (wrong) {
          await sleep(rand(250, 400));
          await io.page.locator(`#pads .pad[data-color="${s.target}"]`).first().dispatchEvent("pointerdown").catch(() => {});
        }
      }
      if (state === "play" && s.state !== "play") io.mark("clear", "기록 완성!", 4);
      if (s.state !== "play" && s.state !== "title") {
        await sleep(rand(2500, 3200));
        await io.page.locator("button", { hasText: "다시" }).first().click({ force: true }).catch(() => {});
        lastRound = -1;
        await sleep(500);
      }
      state = s.state;
      await sleep(30);
    }
  },
};
