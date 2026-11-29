"use strict";
/* 펭귄 택배 대작전: 게임에 들어 있는 점검용 자동 운전(?bot=1 — js/bot.js, 사람과 같은 조작 입력)으로 스테이지를 배달한다. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "penguin-delivery",
  level: "easy",
  strategy: "E",
  genre: "action",
  hooks: ["택배 상자 떨어뜨리면 안 돼!", "얼음길 위 배달 대작전", "몇 초 만에 배달할 수 있을까?"],
  captions: { score: ["생선 냠!", "별 획득!", "아슬아슬!"], clear: ["배달 완료!"], fail: ["앗, 떨어졌다!"] },
  thumbText: ["배달 성공?", "펭귄 택배"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 20000 });
    await sleep(1200);
    await io.page.locator("#start-btn").click({ force: true }); // 버튼이 통통 튀는 애니메이션이라 "멈춘 뒤" 를 기다리지 않음
    await io.page.waitForFunction(() => window.PenguinDelivery && window.PenguinDelivery.sim && window.PenguinDelivery.sim.state === "play", null, { timeout: 15000 }).catch(() => {});
    const ok = await io.page.evaluate(() => !!(window.PenguinDelivery.sim && window.PenguinDelivery.sim.state === "play")).catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let fish = 0;
    let stars = 0;
    let state = "play";
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const sim = window.PenguinDelivery.sim;
        return sim && { state: sim.state, fish: sim.fish || 0, stars: sim.stars || 0, won: sim.result ? sim.result.won : null };
      }).catch(() => null);
      if (!s) {
        await sleep(120);
        continue;
      }
      if (s.state === "play") {
        if (s.fish > fish) io.mark("score", "생선 냠!", 1);
        if (s.stars > stars) io.mark("score", "별 획득!", 2);
        fish = s.fish;
        stars = s.stars;
      }
      if (state === "play" && s.state !== "play" && s.won !== null) io.mark(s.won ? "clear" : "fail", s.won ? "배달 완료!" : "떨어졌다!", s.won ? 4 : 2);
      state = s.state;
      if (s.won !== null && s.state !== "play") {
        await sleep(rand(1800, 2400));
        for (const b of ["#res-next", "#fail-retry", "#res-retry"]) {
          if (await io.visible(b)) {
            await io.page.locator(b).click({ force: true });
            break;
          }
        }
        fish = 0;
        stars = 0;
        await sleep(800);
      }
      await sleep(120);
    }
  },
};
