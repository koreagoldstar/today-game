"use strict";
/* 다른 그림 찾기: 단계의 다른 곳 목록을 읽기 전용으로 보고(instrument, 모듈 스크립트라 append),
   사람처럼 1.2~3.5초 둘러본 뒤 진짜 마우스로 오른쪽 그림을 누른다. 가끔(6%) 엉뚱한 곳을 눌러 감점도 받음. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "diff",
  level: "easy",
  strategy: "E",
  genre: "puzzle",
  instrument: {
    script: /\/games\/diff\/game\.js/,
    append: true,
    expose: "() => ({ state, stage: stageIndex, score, timeLeft, sw: SW, sh: SH, left: st ? st.diffs.filter((d) => !found.has(d.id)).map((d) => ({ x: d.x, y: d.y })) : [] })",
  },
  hooks: ["다른 곳, 몇 초 만에 찾아?", "눈 크게 뜨고 찾아봐!", "틀리면 5초 감점!"],
  captions: { score: ["찾았다!", "또 찾았다!", "눈썰미 대박!"], fail: ["앗, 시간 끝!"], clear: ["다 찾았다!"] },
  thumbText: ["다 찾을 수 있어?", "다른 그림 찾기"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(800);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    let prev = null;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && prev.state === "play" && s.state !== "play" && s.state !== "paused") {
        if (s.state === "over") io.mark("fail", "시간 끝!", 2);
        else io.mark("clear", "다 찾았다!", 4);
      }
      if (s.state === "play" && s.left.length) {
        await sleep(rand(1200, 3500)); // 둘러보기
        const box = await io.box("#right");
        const now = await io.peek();
        if (!box || !now || now.state !== "play" || !now.left.length) continue;
        let x;
        let y;
        if (Math.random() < 0.06) {
          x = rand(0.1, 0.9) * s.sw; // 엉뚱한 곳
          y = rand(0.1, 0.9) * s.sh;
        } else {
          const d = now.left[Math.floor(Math.random() * now.left.length)];
          x = d.x + rand(-8, 8);
          y = d.y + rand(-8, 8);
        }
        await io.mouse.move(box.x + (x / s.sw) * box.width, box.y + (y / s.sh) * box.height, { steps: 10 });
        await sleep(rand(80, 200));
        await io.mouse.down();
        await io.mouse.up();
        await sleep(200);
        const after = await io.peek();
        if (after && after.left.length < now.left.length && after.left.length > 0) io.mark("score", "찾았다!", 1.5);
      } else if (s.state === "clear" || s.state === "over" || s.state === "all") {
        await sleep(rand(2200, 2800));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        await sleep(800);
      } else await sleep(150);
      prev = s;
    }
  },
};
