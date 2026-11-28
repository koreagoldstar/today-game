"use strict";
/* 핀볼팡팡: 게임에 들어 있는 점검용 자동 플레이(?bot=1, "good" 모드 — 공이 날개 위에 오면 치기)를 켜고 녹화.
   봇은 화면 버튼과 같은 입력(syncInput)으로만 움직인다. 치트 옵션 없음. */
const { sleep, rand } = require("../io");
const { clickStart } = require("./common");

module.exports = {
  id: "pinball",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  hooks: ["이 공, 몇 번 튕길 수 있을까?", "핀볼 손맛 기억나요?", "날개 타이밍이 전부다"],
  captions: { score: ["팡!", "점수 폭발!", "콤보!"], fail: ["공이 빠졌다!", "아깝다"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇 점?", "핀볼팡팡"],

  async start(io) {
    const ok = await clickStart(io, { titleId: "title" });
    await io.page.evaluate(() => window.__pin && (window.__pin.bot.on = true));
    return ok;
  },

  async play(io) {
    let score = 0;
    let balls = null;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const P = window.__pin;
        return P && { state: P.state, score: P.score, balls: P.balls };
      }).catch(() => null);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.state === "playing") {
        if (s.score >= score + 300) {
          io.mark("score", `+${s.score - score}`, Math.min(3, 1 + (s.score - score) / 1500));
          score = s.score;
        }
        if (balls !== null && s.balls < balls) io.mark("fail", "공이 빠졌다", 2);
        balls = s.balls;
      }
      if (s.state === "clear" || s.state === "over" || s.state === "allclear") {
        io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
        await sleep(rand(1300, 1800));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        score = 0;
        balls = null;
        await io.page.evaluate(() => window.__pin && (window.__pin.bot.on = true));
      }
      await sleep(100);
    }
  },
};
