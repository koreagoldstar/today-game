"use strict";
/* 제트 스트라이크: 적 · 적 탄 · 아이템을 읽기 전용으로 보고(instrument), 진짜 마우스를 누른 채 끌어 전투기를 옮긴다(자동 발사).
   적 탄이 지나갈 곳을 0.5초 앞까지 계산해 피하고, 남으면 가장 가까운 적 아래로. 사람처럼 0.09~0.18초마다 판단. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;

function bestX(s) {
  const target = s.boss ? s.boss : s.enemies.filter((e) => e.y > 0).sort((a, b) => b.y - a.y)[0];
  let best = s.px;
  let bestCost = Infinity;
  for (let x = 32; x <= W - 32; x += 10) {
    let cost = Math.abs(x - s.px) * 0.01 + (target ? Math.abs(x - target.x) * 0.012 : 0);
    for (const b of s.shots) {
      for (let t = 0; t <= 0.6; t += 0.1) {
        const bx = b.x + b.vx * t;
        const by = b.y + b.vy * t;
        if (Math.abs(by - s.py) < 26 && Math.abs(bx - x) < b.r + 22) cost += 8 * (1 - t);
      }
    }
    for (const e of s.enemies) if (s.py - e.y < 160 && s.py - e.y > -30 && Math.abs(e.x - x) < e.r + 26) cost += 10;
    for (const it of s.items) if (s.py - it.y < 220 && s.py - it.y > 0 && Math.abs(it.x - x) < 26) cost -= 1.5;
    if (cost < bestCost) {
      bestCost = cost;
      best = x;
    }
  }
  return best;
}

module.exports = {
  bestX, // 귀요미 슈팅도 같은 피하기 계산을 씀
  id: "jet-strike",
  level: "normal",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/jet-strike\/game\.js/,
    expose: "() => ({ state, phase, stage: stageIndex, score, lives, px: player ? player.x : 0, py: player ? player.y : 0, enemies: enemies.map((e) => ({ x: e.x, y: e.y, r: e.r })), shots: ebullets.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r })), items: items.map((i) => ({ x: i.x, y: i.y })), boss: boss ? { x: boss.x, y: boss.y } : null })",
  },
  hooks: ["탄막 속을 뚫고 보스까지!", "전투기 한 대로 50단계?", "피하면서 쏘는 손맛"],
  captions: { score: ["격추!", "연속 격추!", "아슬아슬 회피!"], fail: ["피격!"], clear: ["보스 격파!"] },
  thumbText: ["몇 단계?", "제트 스트라이크"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(600);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("canvas");
    const to = (x, y) => [box.x + (x / W) * box.width, box.y + (y / H) * box.height];
    let down = false;
    let score = 0;
    let lives = null;
    let state = "play";
    let boss = false;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "play") {
        if (s.score >= score + 200) {
          io.mark("score", "격추!", 1.2);
          score = s.score;
        }
        if (s.boss && !boss) io.mark("score", "보스 등장!", 2);
        boss = !!s.boss;
        if (lives !== null && s.lives < lives) io.mark("fail", "피격!", 2);
        lives = s.lives;
        const tx = bestX(s);
        if (!down) {
          await io.mouse.move(...to(s.px, s.py));
          await io.mouse.down();
          down = true;
        }
        await io.mouse.move(...to(tx + rand(-4, 4), H - 110), { steps: 2 });
        await sleep(rand(90, 180));
      } else {
        if (down) {
          await io.mouse.up();
          down = false;
        }
        if (state === "play" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "보스 격파!", s.state === "over" ? 2 : 4);
        if (s.state !== "title" && s.state !== "paused") {
          await sleep(rand(1600, 2200));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          score = 0;
          lives = null;
          await sleep(400);
        }
        await sleep(120);
      }
      state = s.state;
    }
  },
};
