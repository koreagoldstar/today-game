"use strict";
/* 10초 맞추기: 스페이스로 시작하고, 머릿속으로 센 것처럼 10초 ±0.35초쯤에 다시 스페이스. 결과를 보고 "다시 도전". */
const { sleep, rand } = require("../io");

module.exports = {
  id: "10-second",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  hooks: ["눈 감고 정확히 10초!", "시계 없이 10초 맞출 수 있어?", "0.1초 차이에 웃고 운다"],
  captions: { score: ["거의 완벽!", "아깝다!", "감 좋다"], clear: ["PERFECT!"] },
  thumbText: ["10초 맞춰?", "10초 맞추기"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.key("Space");
    await sleep(300);
    const ok = await io.page.evaluate(() => document.body.classList.contains("is-play"));
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    while (io.running()) {
      const inPlay = await io.page.evaluate(() => document.body.classList.contains("is-play")).catch(() => false);
      if (inPlay) {
        const err = (Math.random() < 0.15 ? rand(-60, 60) : rand(-380, 380)) / 1000;
        await sleep((10 + err) * 1000 - 300);
        await io.key("Space");
        io.mark(Math.abs(err) < 0.06 ? "clear" : "score", Math.abs(err) < 0.06 ? "PERFECT!" : `${Math.abs(err).toFixed(2)}초 차이`, Math.abs(err) < 0.1 ? 4 : 2);
        await sleep(rand(2600, 3400));
        const again = io.page.locator("#record-panel button", { hasText: "다시" }).first();
        if (await again.isVisible().catch(() => false)) await again.click({ force: true });
        else await io.page.locator("button", { hasText: "다시" }).first().click({ force: true }).catch(() => {});
        await sleep(500);
        continue;
      }
      await sleep(150);
    }
  },
};
