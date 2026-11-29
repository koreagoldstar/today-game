"use strict";
/* 귀요미 슈팅: 적 · 적 탄 · 아이템을 읽기 전용으로 보고(instrument), 진짜 마우스를 누른 채 끌어 캐릭터를 옮긴다(자동 발사).
   피하기 계산은 제트 스트라이크와 같음. 첫 캐릭터 그대로 시작. */
const { sleep, rand } = require("../io");
const { bestX } = require("./jet-strike");

const W = 390;
const H = 700;
const Y = H - 110;

module.exports = {
  id: "cute-shoot",
  level: "normal",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/cute-shoot\/js\/game\.js/,
    expose: "() => ({ state, score: game.score, lives: game.lives, px: game.player ? game.player.x : W / 2, py: game.player ? game.player.y : H - 110, enemies: (game.enemies || []).map((e) => ({ x: e.x, y: e.y, r: e.r })), shots: (game.enemyBullets || []).map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r })), items: (game.items || []).map((i) => ({ x: i.x, y: i.y })), boss: game.bossActive ? (game.enemies.find((e) => e.tough) || null) : null })",
  },
  hooks: ["귀여운데 탄막은 매콤!", "한 대만 맞아도 끝", "보스까지 몇 초 버틸까?"],
  captions: { score: ["격파!", "연속 격파!", "아슬아슬!"], fail: ["으앙, 맞았다!"] },
  thumbText: ["몇 점?", "귀요미 슈팅"],

  async start(io) {
    await io.page.waitForSelector("#start-btn:not([disabled])", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(700);
    const s = await io.peek();
    if (s && s.state === "playing") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "playing");
  },

  async play(io) {
    const box = await io.box("canvas");
    const to = (x, y) => [box.x + (x / W) * box.width, box.y + (y / H) * box.height];
    let down = false;
    let score = 0;
    let state = "playing";
    let boss = false;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "playing") {
        if (s.score >= score + 200) {
          io.mark("score", "격파!", 1.2);
          score = s.score;
        }
        if (s.boss && !boss) io.mark("score", "보스 등장!", 2);
        boss = !!s.boss;
        const tx = bestX(s);
        if (!down) {
          await io.mouse.move(...to(s.px, Y));
          await io.mouse.down();
          down = true;
        }
        await io.mouse.move(...to(tx + rand(-4, 4), Y), { steps: 2 });
        await sleep(rand(90, 180));
      } else {
        if (down) {
          await io.mouse.up();
          down = false;
        }
        if (state === "playing" && s.state === "gameover") io.mark("fail", "맞았다!", 2.5);
        if (s.state === "gameover") {
          await sleep(rand(2000, 2600));
          if (await io.visible("#retry-btn")) await io.click("#retry-btn");
          score = 0;
          await sleep(500);
        }
        await sleep(120);
      }
      state = s.state;
    }
  },
};
