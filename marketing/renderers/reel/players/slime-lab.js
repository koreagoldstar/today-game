"use strict";
/* 말랑팡! 슬라임 연구소: 매달린 슬라임과 같은 단계인 슬라임 위에 겨눠 떨어뜨린다 (window.SlimeLab 읽기).
   겨누기 · 떨어뜨리기는 게임의 입력 함수(aimX · drop — 화면을 끌고 놓을 때와 같은 것). 사람처럼 조금씩 빗나감. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "slime-lab",
  level: "easy",
  strategy: "E",
  genre: "puzzle",
  hooks: ["같은 슬라임끼리 말랑 합체!", "가장 큰 슬라임까지 갈 수 있을까?", "이거 은근 중독돼요"],
  captions: { score: ["말랑!", "합체!", "쑥쑥 커진다"], combo: ["연쇄 합체!"], fail: ["넘쳤다!"] },
  thumbText: ["합체!", "슬라임 연구소"],

  async start(io) {
    await io.page.waitForSelector("#classic-btn", { state: "visible", timeout: 10000 });
    await sleep(800);
    await io.click("#classic-btn");
    await sleep(800);
    const ok = await io.page.evaluate(() => window.SlimeLab && window.SlimeLab.state === "play").catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let merges = 0;
    let combo = 0;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const G = window.SlimeLab;
        return { state: G.state, cur: G.cur, cool: G.cool, merges: G.keeper.merges, combo: G.keeper.maxCombo, bodies: G.world.bodies.filter((b) => b.alive !== false).map((b) => ({ l: b.level, x: b.x, y: b.y })) };
      }).catch(() => null);
      if (!s) {
        await sleep(120);
        continue;
      }
      if (s.state === "over") {
        io.mark("fail", "넘쳤다!", 2);
        await sleep(rand(1500, 2000));
        if (await io.visible("#over-again")) await io.click("#over-again");
        merges = 0;
        continue;
      }
      if (s.state !== "play") {
        await sleep(120);
        continue;
      }
      if (s.merges > merges) io.mark(s.combo > combo ? "combo" : "score", "합체!", Math.min(4, 1 + (s.merges - merges)));
      merges = s.merges;
      combo = s.combo;
      if (!s.cur || s.cool > 0) {
        await sleep(60);
        continue;
      }
      const same = s.bodies.filter((b) => b.l === s.cur).sort((a, b) => a.y - b.y)[0];
      const x = same ? same.x + rand(-14, 14) : rand(60, 330);
      await io.page.evaluate((ax) => {
        window.SlimeLab.aimX = ax;
      }, x);
      await sleep(rand(250, 650));
      await io.page.evaluate(() => window.SlimeLab.drop());
      await sleep(rand(200, 500));
    }
  },
};
