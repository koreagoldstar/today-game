"use strict";
/* 몬스터 트럭 대소동: 게임에 들어 있는 자동 운전(?bot=1 — 첫 화면 데모에도 쓰는 Bot, 사람과 같은 운전 입력)으로 투어 스테이지를 달린다. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "monster-truck-mayhem",
  level: "easy",
  strategy: "E",
  genre: "sports",
  hooks: ["다 부수고 지나가기!", "이 점프 실화?", "트럭으로 몇 개까지 부술까?"],
  captions: { score: ["쾅!", "와장창!", "부숴라!"], clear: ["도착!"], fail: ["앗, 뒤집혔다"] },
  thumbText: ["다 부숴!", "몬스터 트럭"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(1500);
    const ok = await io.page.evaluate(() => window.MonsterTruck && window.MonsterTruck.app.screen === "play").catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let score = 0;
    let screen = "play";
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const M = window.MonsterTruck;
        return M && { screen: M.app.screen, score: M.sim ? M.sim.score : 0, finished: M.sim ? !!M.sim.finished : false };
      }).catch(() => null);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.screen === "play" && s.score >= score + 100) {
        io.mark("score", `+${s.score - score}`, Math.min(3, 1 + (s.score - score) / 600));
        score = s.score;
      }
      if (screen === "play" && s.screen === "result") io.mark(s.finished ? "clear" : "fail", s.finished ? "도착!" : "실패", s.finished ? 4 : 2);
      if (s.screen === "result") {
        await sleep(rand(1500, 2200));
        if (await io.visible("#res-next")) await io.click("#res-next");
        else if (await io.visible("#res-retry")) await io.click("#res-retry");
        score = 0;
      }
      screen = s.screen;
      await sleep(120);
    }
  },
};
