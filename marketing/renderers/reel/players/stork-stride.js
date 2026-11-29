"use strict";
/* 서빙왕: 점검용 읽기 전용 상태(window.ServingKing.s)로 기울기를 보고, 진짜 ← → 키를 누르고 떼서 접시 탑을 바로 세운다.
   사람처럼 0.06~0.12초마다 판단하고 가끔 늦게 반응해 넘어지기도 한다. */
const { sleep, rand } = require("../io");

const peek = (io) => io.page.evaluate(() => (window.ServingKing ? window.ServingKing.s : null)).catch(() => null);

module.exports = {
  id: "stork-stride",
  level: "normal",
  strategy: "E",
  genre: "arcade",
  hooks: ["접시 12장, 안 떨어뜨리고 갈 수 있어?", "기울면 끝! 균형 잡기", "서빙왕은 몇 m까지?"],
  captions: { score: ["서빙 완료!", "균형 굿!", "아슬아슬!"], fail: ["와장창!"] },
  thumbText: ["몇 m?", "서빙왕"],

  async start(io) {
    await io.page.waitForFunction(() => window.ServingKing && window.ServingKing.ready, null, { timeout: 15000 });
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(500);
    const s = await peek(io);
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    let held = null;
    const hold = async (k) => {
      if (k === held) return;
      if (held) await io.keyboard.up(held);
      if (k) await io.keyboard.down(k);
      held = k;
    };
    let serves = 0;
    let mark = 50;
    let state = "play";
    let sloppy = 0;
    while (io.running()) {
      const s = await peek(io);
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "play") {
        if (s.serves > serves) io.mark("score", "서빙 완료!", 1.5);
        serves = s.serves;
        if (s.distance >= mark) {
          io.mark("score", `${mark}m 돌파!`, 1.2);
          mark += 50;
        }
        // 가끔 딴생각 (넘어지는 장면도 나오게)
        if (sloppy <= 0 && Math.random() < 0.004) sloppy = rand(250, 600);
        const u = -(s.lean * 2.2 + s.leanVel * 0.9);
        if (sloppy > 0) {
          sloppy -= 80;
          await hold(null);
        } else await hold(u > 0.12 ? "ArrowRight" : u < -0.12 ? "ArrowLeft" : null);
        await sleep(rand(60, 120));
      } else {
        await hold(null);
        if (state === "play" && (s.state === "falling" || s.state === "over")) io.mark("fail", "와장창!", 3);
        if (s.state === "over") {
          await sleep(rand(2200, 2800));
          if (await io.visible("#retry-btn")) await io.click("#retry-btn");
          serves = 0;
          mark = 50;
          await sleep(400);
        }
        await sleep(120);
      }
      state = s.state;
    }
    await hold(null);
  },
};
