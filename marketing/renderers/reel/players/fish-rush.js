"use strict";
/* 물고기 러시: 흔들리는 낚싯줄 각도 · 물고기를 읽기 전용으로 보고(instrument), 줄이 내려가는 동안 물고기가 움직일 곳을 계산해
   맞을 때 진짜로 화면을 눌러 던진다. 쓰레기가 앞을 막으면 안 던지고, 오래 기다리면 작은 물고기라도 노린다. */
const { sleep, rand } = require("../io");

const PIVOT_X = 195;
const PIVOT_Y = 118;
const DROP = 340;

// 지금 각도로 던지면 맞을 물고기 (없으면 null)
function aimHit(s) {
  const hits = [];
  for (const f of s.fishes) {
    if (f.caught) continue;
    const d0 = Math.hypot(f.x - PIVOT_X, f.y - PIVOT_Y);
    const t = Math.max(0, (d0 - 28) / DROP);
    const px = f.x + f.vx * t;
    const dx = px - PIVOT_X;
    const dy = f.y - PIVOT_Y;
    const along = dx * Math.sin(s.angle) + dy * Math.cos(s.angle);
    const off = Math.abs(dx * Math.cos(s.angle) - dy * Math.sin(s.angle));
    if (along > 0 && off < f.r * 0.7) hits.push({ f, along });
  }
  hits.sort((a, b) => a.along - b.along);
  return hits[0] ? hits[0].f : null; // 줄에 먼저 걸리는 것
}

module.exports = {
  id: "fish-rush",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/fish-rush\/game\.js/,
    expose: "() => ({ state, mode, angle, cash, stage: stageIndex, fishes: fishes.map((f) => ({ x: f.x, y: f.y, vx: f.vx, r: f.sp.r, junk: !!f.sp.junk, value: f.sp.value, caught: f.caught })) })",
  },
  hooks: ["황금잉어 낚을 수 있을까?", "장화 낚으면 망한다", "한 번에 상어까지?"],
  captions: { score: ["낚았다!", "월척!", "대박 물고기!"], fail: ["앗, 장화다…"], clear: ["목표 달성!"] },
  thumbText: ["뭐 낚을까?", "물고기 러시"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(500);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    let cash = 0;
    let state = "play";
    let waitFrom = Date.now();
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(50);
        continue;
      }
      if (s.state === "play") {
        if (s.cash > cash) {
          const gain = s.cash - cash;
          io.mark(gain <= 2 ? "fail" : "score", gain <= 2 ? "앗, 쓰레기…" : `+₩${gain}`, gain >= 90 ? 3 : gain <= 2 ? 1.2 : 1.5);
        }
        cash = s.cash;
        if (s.mode === "swing") {
          const f = aimHit(s);
          const waited = Date.now() - waitFrom;
          const want = waited > 3500 ? 1 : waited > 1800 ? 15 : 35;
          if (f && !f.junk && f.value >= want) {
            await io.mouse.click(box.x + box.width * rand(0.3, 0.7), box.y + box.height * rand(0.5, 0.8));
            waitFrom = Date.now() + 1500;
            await sleep(200);
          }
        } else waitFrom = Math.max(waitFrom, Date.now());
        await sleep(15);
      } else {
        if (state === "play" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "시간 끝!" : "목표 달성!", s.state === "over" ? 2 : 4);
        if (s.state !== "title" && s.state !== "paused") {
          await sleep(rand(1600, 2200));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          cash = 0;
          waitFrom = Date.now();
        }
        await sleep(120);
      }
      state = s.state;
    }
  },
};
