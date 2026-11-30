"use strict";
/* 짝짝 사천성: 판과 지금 이을 수 있는 짝(게임의 길 찾기 findPath — 읽기만 함)을 보고(instrument),
   그중 하나를 골라 진짜 마우스로 두 타일을 누른다. 사람처럼 짝 사이 0.5~1.4초, 가끔 더 오래 찾음. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "memory",
  level: "easy",
  strategy: "E",
  genre: "puzzle",
  instrument: {
    script: /\/games\/memory\/game\.js/,
    expose: `() => {
      const list = screen === 'play' ? allTiles() : [];
      const pairs = [];
      for (let i = 0; i < list.length && pairs.length < 12; i += 1)
        for (let j = i + 1; j < list.length && pairs.length < 12; j += 1)
          if (list[i].kind === list[j].kind && findPath(list[i], list[j])) pairs.push([[list[i].x, list[i].y], [list[j].x, list[j].y]]);
      return { screen, paused, busy: clearT >= 0, stage: info.i, score, combo, remain, timeLeft, ox, oy, cell, tileH, pairs, sel: selected ? [selected.x, selected.y] : null };
    }`,
  },
  hooks: ["같은 그림 두 개를 이어라!", "꺾이는 길은 두 번까지", "판을 다 비울 수 있을까?"],
  captions: { score: ["짝!", "콤보!", "술술 풀린다!"], fail: ["시간 끝!"], clear: ["판 클리어!"] },
  thumbText: ["다 비울 수 있어?", "짝짝 사천성"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(1500);
    const s = await io.peek();
    if (s && s.screen === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.screen === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    let prev = null;
    let combo = 0;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && prev.screen === "play" && s.screen !== "play") {
        if (s.screen === "clear") io.mark("clear", "판 클리어!", 4);
        else if (s.screen === "over") io.mark("fail", "시간 끝!", 2);
      }
      if (s.screen === "play" && !s.paused && !s.busy && s.pairs.length) {
        await sleep(Math.random() < 0.12 ? rand(1800, 2800) : rand(500, 1400)); // 찾는 시간
        const [a, b] = s.pairs[Math.floor(Math.random() * s.pairs.length)];
        const at = ([x, y]) => [box.x + s.ox + (x + 0.5) * s.cell + rand(-4, 4), box.y + s.oy + (y + 0.5) * s.tileH + rand(-4, 4)];
        if (s.sel) {
          // 이미 골라 둔 게 있으면 먼저 풀기
          await io.mouse.click(...at(s.sel));
          await sleep(rand(150, 300));
        }
        await io.mouse.move(...at(a), { steps: 6 });
        await io.mouse.down();
        await io.mouse.up();
        await sleep(rand(200, 450));
        await io.mouse.move(...at(b), { steps: 6 });
        await io.mouse.down();
        await io.mouse.up();
        await sleep(250);
        const after = await io.peek();
        if (after && after.combo > combo && after.combo >= 3 && after.combo % 3 === 0) io.mark("score", `${after.combo} 콤보!`, 2);
        else if (after && after.remain < s.remain) io.mark("score", "짝!", 0.8);
        combo = after ? after.combo : 0;
      } else if (s.screen === "clear" || s.screen === "over") {
        await sleep(rand(2200, 2800));
        for (const b of ["#next-btn", "#retry-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        combo = 0;
        await sleep(1500);
      } else await sleep(150);
      prev = s;
    }
  },
};
