"use strict";
/* 버블 팡: 올라오는 비눗방울을 읽기 전용으로 보고(instrument) 진짜 클릭으로 터뜨린다. 검은 방울은 피하고, 금색은 먼저.
   사람처럼 0.15~0.35초 간격, 조금 빗나가기도. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;

module.exports = {
  id: "bubble-pop",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/bubble-pop\/game\.js/,
    expose: "() => ({ state, score, stage: stageIndex, bubbles: bubbles.map((b) => ({ x: b.x, y: b.y, r: b.r, vy: b.vy, bad: !!b.bad, gold: !!b.gold })) })",
  },
  hooks: ["톡톡 터뜨리는 손맛!", "검은 방울은 누르지 마세요", "몇 개나 터뜨릴까?"],
  captions: { score: ["팡!", "톡!", "연속 팡팡!"], clear: ["스테이지 클리어!"], fail: ["시간 끝!"] },
  thumbText: ["몇 개 팡?", "버블 팡"],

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
    const to = (x, y) => [box.x + (x / W) * box.width, box.y + (y / H) * box.height];
    let score = 0;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(60);
        continue;
      }
      if (s.state === "play") {
        if (s.score > score) io.mark("score", `+${s.score - score}`, s.score - score >= 5 ? 2 : 1);
        score = s.score;
        // 화면 가운데쯤 올라왔을 때 터뜨림 (영상에 방울이 보이게), 금색 먼저
        const ok = s.bubbles.filter((b) => !b.bad && b.y > 60 && b.y < H * 0.68).sort((a, b) => Number(b.gold) - Number(a.gold) || a.y - b.y);
        const b = ok[0];
        if (b) {
          const lead = b.vy * 0.06; // 누르는 사이 올라가는 만큼
          const [x, y] = to(b.x + rand(-6, 6), b.y + lead + rand(-6, 6));
          await io.mouse.click(x, y);
        }
        await sleep(rand(150, 350));
      } else {
        if (state === "play" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "시간 끝!" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
        if (s.state !== "title" && s.state !== "paused") {
          await sleep(rand(1500, 2000));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          score = 0;
        }
        await sleep(100);
      }
      state = s.state;
    }
  },
};
