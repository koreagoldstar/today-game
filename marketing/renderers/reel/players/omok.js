"use strict";
/* 오목: 판을 읽기 전용으로 보고(instrument), 봇 쪽에서 공격 · 수비 점수로 둘 곳을 골라 진짜 마우스로 둔다(흑).
   사람처럼 0.45~1.1초 고민, 점수에 작은 흔들림. 쉬움은 금방 끝나서 제목 화면에서 '보통'을 눌러 고름. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;
const SIZE = 15;
const ORIGIN = { x: 14 + 17, y: 84 + 17 };
const CELL = (362 - 34) / (SIZE - 1);
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

function lineValue(b, r, c, color) {
  let total = 0;
  for (const [dr, dc] of DIRS) {
    let n = 1;
    let open = 0;
    for (const s of [1, -1]) {
      let rr = r + dr * s;
      let cc = c + dc * s;
      while (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && b[rr][cc] === color) {
        n += 1;
        rr += dr * s;
        cc += dc * s;
      }
      if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && b[rr][cc] === 0) open += 1;
    }
    if (n >= 5) total += 1e6;
    else if (n === 4) total += open === 2 ? 1e5 : open ? 1e4 : 0;
    else if (n === 3) total += open === 2 ? 5000 : open ? 400 : 0;
    else if (n === 2) total += open === 2 ? 200 : open ? 30 : 0;
    else total += open * 8;
  }
  return total;
}

function bestMove(b, me) {
  const foe = me === 1 ? 2 : 1;
  let any = false;
  let best = null;
  let bestS = -Infinity;
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (b[r][c]) {
        any = true;
        continue;
      }
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr += 1) for (let dc = -2; dc <= 2; dc += 1) if (b[r + dr] && b[r + dr][c + dc]) near = true;
      if (!near) continue;
      const s = lineValue(b, r, c, me) * 1.1 + lineValue(b, r, c, foe) + Math.random() * 25;
      if (s > bestS) {
        bestS = s;
        best = { r, c };
      }
    }
  }
  return best || (any ? null : { r: 7, c: 7 });
}

module.exports = {
  id: "omok",
  level: "easy",
  strategy: "E",
  genre: "casual",
  bestMove, // 시험용
  instrument: {
    script: /\/games\/omok\/game\.js/,
    expose: "() => ({ state, turn, aiBusy, win: winColor, board: board.map((row) => row.join('')) })",
  },
  hooks: ["다섯 개만 이으면 끝!", "AI 랑 한 판 붙어 볼까?", "막을까, 공격할까?"],
  captions: { score: ["딱!", "네 개 연결!", "막았다!"], fail: ["앗, 졌다!"], clear: ["오목 완성!"] },
  thumbText: ["이길 수 있을까?", "오목"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click('[data-diff="normal"]');
    await sleep(500);
    await io.click("#start-btn");
    await sleep(800);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const to = (r, c) => [box.x + ((ORIGIN.x + c * CELL) / W) * box.width, box.y + ((ORIGIN.y + r * CELL) / H) * box.height];
    let prev = null;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && prev.state !== s.state && (s.state === "ending" || s.state === "result") && prev.state === "play") {
        if (s.win === 1) io.mark("clear", "오목 완성!", 4);
        else io.mark("fail", "앗, 졌다!", 2.5);
      }
      if (s.state === "play" && s.turn === 1 && !s.aiBusy) {
        const b = s.board.map((row) => [...row].map(Number));
        const m = bestMove(b, 1);
        if (m) {
          const threat = lineValue(b, m.r, m.c, 2) >= 1e4;
          const four = lineValue(b, m.r, m.c, 1) >= 1e4;
          await sleep(rand(450, 1100));
          await io.mouse.move(...to(m.r, m.c), { steps: 8 });
          await sleep(rand(80, 200));
          await io.mouse.down();
          await sleep(rand(60, 120));
          await io.mouse.up();
          if (four) io.mark("score", "네 개 연결!", 2);
          else if (threat) io.mark("score", "막았다!", 1.5);
          await sleep(400);
        }
      } else if (s.state === "result") {
        await sleep(rand(2200, 2800));
        if (await io.visible("#retry-btn")) await io.click("#retry-btn");
        await sleep(800);
      } else await sleep(150);
      prev = s;
    }
  },
};
