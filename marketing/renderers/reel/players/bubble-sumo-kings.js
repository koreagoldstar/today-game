"use strict";
/* 통통 동물 씨름왕: 캠페인 첫 경기를 열고, 내 쪽에도 게임의 씨름 AI(BoutAI — 상대와 같은 입력으로 움직임)를 붙여 한 판씩 겨룬다. */
const { sleep, rand } = require("../io");

async function begin(io, n) {
  return io.page.evaluate(async (i) => {
    const A = window.BubbleSumo;
    const d = await import("/games/bubble-sumo-kings/js/data.js?v=1");
    const { BoutAI } = await import("/games/bubble-sumo-kings/js/ai.js?v=1");
    A.save.tutorial = true;
    A.startDuel(d.CAMPAIGN[i % Math.min(6, d.CAMPAIGN.length)]);
    await new Promise((r) => setTimeout(r, 400));
    if (A.bout) A.ais = [...(A.ais || []).filter((x) => x.side !== 0 && x.i !== 0), new BoutAI(A.bout, 0, { level: 2, style: ["fury", "swift", "guard"][i % 3] })];
    return !!A.bout;
  }, n);
}

module.exports = {
  id: "bubble-sumo-kings",
  level: "medium",
  strategy: "E",
  genre: "sports",
  hooks: ["누가 먼저 떨어질까?", "통통 튕겨 내보내기!", "이 한 방이면 끝"],
  captions: { score: ["밀어붙여!", "통!", "버텼다!"], clear: ["한 판 승!"], fail: ["떨어졌다!"] },
  thumbText: ["누가 이길까?", "동물 씨름왕"],

  async start(io) {
    await io.page.waitForFunction(() => window.BubbleSumo && window.BubbleSumo.startDuel, null, { timeout: 15000 });
    await sleep(800);
    const ok = await begin(io, 0).catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let n = 0;
    let wins = [0, 0];
    let hits = 0;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const A = window.BubbleSumo;
        const b = A.bout;
        return b && { screen: A.screen, wins: b.wins, hits: A.m ? A.m.hits || 0 : 0, done: !!(A.m && A.m.done) };
      }).catch(() => null);
      if (!s) {
        await sleep(150);
        continue;
      }
      if (s.hits > hits) io.mark("score", "통!", 1.5);
      hits = s.hits;
      if (s.wins[0] > wins[0]) io.mark("clear", "한 판 승!", 4);
      if (s.wins[1] > wins[1]) io.mark("fail", "떨어졌다!", 2.5);
      wins = s.wins.slice();
      if (s.done || s.screen !== "fight") {
        await sleep(rand(1500, 2200));
        n += 1;
        await begin(io, n).catch(() => {});
        wins = [0, 0];
        hits = 0;
      }
      await sleep(120);
    }
  },
};
