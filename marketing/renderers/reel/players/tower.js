"use strict";
/* 탑 쌓기: 흔들리는 블록이 아래 블록과 거의 겹칠 때 진짜 스페이스 키로 떨어뜨린다 (블록 위치는 읽기 전용 instrument).
   사람처럼 맞춤 정도가 조금씩 달라 가끔 크게 빗나간다. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "tower",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/tower\/game\.js/,
    expose: "() => ({ state, score, n: blocks.length, top: blocks.length ? { x: blocks[blocks.length - 1].x, w: blocks[blocks.length - 1].w } : null, cur: current ? { x: current.x, w: current.w, dropping: current.dropping } : null })",
  },
  hooks: ["딱 맞춰 쌓아 올려!", "몇 층까지 갈 수 있을까?", "한 번 삐끗하면 끝"],
  captions: { score: ["딱!", "한 층 더!", "완벽!"], fail: ["무너졌다!"] },
  thumbText: ["몇 층?", "탑 쌓기"],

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
    let n = 0;
    let tol = rand(2, 10);
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(40);
        continue;
      }
      if (s.state === "play") {
        if (s.n > n) io.mark("score", `${s.n}층`, s.n % 10 === 0 ? 3 : 1);
        n = s.n;
        if (s.cur && !s.cur.dropping) {
          const target = s.top ? s.top.x + (s.top.w - s.cur.w) / 2 : s.cur.x;
          if (!s.top || Math.abs(s.cur.x - target) < tol) {
            await io.key("Space", 20);
            tol = Math.random() < 0.12 ? rand(14, 26) : rand(2, 10); // 가끔 크게 빗나감
            await sleep(rand(250, 450));
          }
        }
      } else if (s.state === "over") {
        io.mark("fail", "무너졌다!", 2.5);
        await sleep(rand(1600, 2200));
        if (await io.visible("#retry-btn")) await io.click("#retry-btn");
        n = 0;
      }
      await sleep(8);
    }
  },
};
