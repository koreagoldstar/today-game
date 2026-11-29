"use strict";
/* 숫자 구멍: 먹이 · 라이벌을 읽기 전용으로 보고(instrument), 진짜 마우스로 화면을 누른 채 끄는 조이스틱으로 움직인다.
   나보다 작은 숫자는 끌리고, 큰 라이벌은 밀어낸다. 사람처럼 0.12~0.22초마다 방향을 고침. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;

function steer(s) {
  let ax = 0;
  let ay = 0;
  for (const f of s.foods) {
    const dx = f.x - s.x;
    const dy = f.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (f.power < s.power) {
      const w = (f.power + 1) / (d * d) * (f.star ? 3 : 1);
      ax += dx * w;
      ay += dy * w;
    } else if (d < 220) {
      ax -= (dx / d) * 0.0004;
      ay -= (dy / d) * 0.0004;
    }
  }
  for (const r of s.rivals) {
    const dx = r.x - s.x;
    const dy = r.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (r.power < s.power) {
      const w = (r.power * 2) / (d * d);
      ax += dx * w;
      ay += dy * w;
    } else if (d < 560) {
      const w = 0.004 * (1 - d / 560) * (r.power - s.power + 2);
      ax -= (dx / d) * w;
      ay -= (dy / d) * w;
    }
  }
  // 맵 가장자리에서 밀어냄
  const edge = (v) => (v < 300 ? (300 - v) / 300 : v > s.world - 300 ? -(v - (s.world - 300)) / 300 : 0) * 0.003;
  ax += edge(s.x);
  ay += edge(s.y);
  const len = Math.hypot(ax, ay);
  return len > 1e-9 ? [ax / len, ay / len] : [0, 0];
}

module.exports = {
  id: "number-hole",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/number-hole\/game\.js/,
    expose: "() => ({ state, stage: stageIndex, score, eaten, world: WORLD, x: player ? player.x : 0, y: player ? player.y : 0, power: player ? player.power : 0, foods: player ? foods.filter((f) => Math.abs(f.x - player.x) < 900 && Math.abs(f.y - player.y) < 900).map((f) => ({ x: f.x, y: f.y, power: f.power, star: !!f.star })) : [], rivals: rivals.map((r) => ({ x: r.x, y: r.y, power: r.power })) })",
  },
  hooks: ["작은 숫자부터 꿀꺽!", "나보다 큰 숫자는 도망쳐!", "몇까지 커질 수 있을까?"],
  captions: { score: ["꿀꺽!", "레벨 업!", "라이벌 꿀꺽!"], fail: ["앗, 먹혔다!"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇까지 커져?", "숫자 구멍"],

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
    const ox = W / 2;
    const oy = H * 0.72;
    let down = false;
    let power = 0;
    let eaten = 0;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(80);
        continue;
      }
      if (s.state === "play") {
        if (power && s.power > power) io.mark("score", `${s.power} 레벨 업!`, 2);
        else if (s.eaten >= eaten + 5) {
          io.mark("score", "꿀꺽!", 1);
          eaten = s.eaten;
        }
        if (power && s.power < power) io.mark("fail", "먹혔다!", 2);
        power = s.power;
        const [dx, dy] = steer(s);
        if (!down) {
          await io.mouse.move(...to(ox, oy));
          await io.mouse.down();
          down = true;
        }
        await io.mouse.move(...to(ox + dx * 40, oy + dy * 40), { steps: 2 });
        await sleep(rand(120, 220));
      } else {
        if (down) {
          await io.mouse.up();
          down = false;
        }
        if (state === "play" && s.state !== "paused") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
        if (s.state !== "title" && s.state !== "paused") {
          await sleep(rand(1600, 2200));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          power = 0;
          eaten = 0;
          await sleep(400);
        }
        await sleep(120);
      }
      state = s.state;
    }
  },
};
