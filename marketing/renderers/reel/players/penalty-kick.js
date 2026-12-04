"use strict";
/* 승부차기 히어로(3D): 게임이 열어 둔 window.PenaltyHero 를 읽기만 하고,
   슛은 진짜 마우스로 화면을 위로 밀었다 놓기(마지막 손 빠르기 = 세기), 골키퍼는 화면의 방향 버튼을 진짜로 누름.
   골키퍼는 공이 떠난 뒤 0.12~0.3초 늦게 반응하고, 가끔 미리 찍어서 넘어지기도 함(사람처럼). */
const { sleep, rand } = require("../io");

const GOAL = { hw: 3.66, h: 2.44 };
const PADS = [[-2.6, 1.8], [0, 1.9], [2.6, 1.8], [-2.6, 0.55], [0, 0.6], [2.6, 0.55]];

const peek = (io) =>
  io.page
    .evaluate(() => {
      const g = window.PenaltyHero;
      if (!g) return null;
      const t = g.turn || {};
      const m = g.match || {};
      return {
        state: g.state,
        score: g.score,
        type: t.type || null,
        result: t.result || null,
        kicked: !!t.kicked,
        shot: g.shot ? { tx: g.shot.tx, ty: g.shot.ty } : null,
        us: (m.us || []).filter(Boolean).length,
        them: (m.them || []).filter(Boolean).length,
      };
    })
    .catch(() => null);

function nearestPad(x, y) {
  let best = 0;
  let bd = Infinity;
  PADS.forEach(([px, py], i) => {
    const d = Math.hypot(px - x, (py - y) * 1.3);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

module.exports = {
  id: "penalty-kick",
  level: "normal",
  strategy: "E",
  genre: "sports",
  hooks: ["구석으로 꽂아 넣어!", "막을 수 있을까? 몸을 날려!", "승부차기 한 판 승부"],
  captions: { score: ["골!", "구석에 꽂혔다!", "막았다!"], fail: ["아깝다!", "막혔다!"], clear: ["경기 승리!"] },
  thumbText: ["넣을 수 있어?", "승부차기 히어로"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 20000 });
    await sleep(1500);
    await io.click("#start-btn");
    await sleep(1000);
    const s = await peek(io);
    const ok = !!(s && s.state !== "title");
    if (ok) io.mark("start", "경기 시작", 0);
    return ok;
  },

  async play(io) {
    const box = await io.box("#game");
    let prev = null;
    let dove = false;
    while (io.running()) {
      const s = await peek(io);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && !prev.result && s.result) {
        const mine = s.type === "shoot";
        if (s.result === "goal") io.mark(mine ? "score" : "fail", mine ? "골!" : "먹혔다!", mine ? 2.5 : 1.2);
        else io.mark(mine ? "fail" : "score", mine ? "막혔다!" : "막았다!", mine ? 1.5 : 2.5);
      }
      if (prev && prev.state !== "matchEnd" && s.state === "matchEnd") {
        if (s.us > s.them) io.mark("clear", "경기 승리!", 4);
        else io.mark("fail", "경기 패배", 2);
      }
      if (s.state === "aim") {
        dove = false;
        await sleep(rand(700, 1500)); // 골문 노려보기
        const side = Math.random() < 0.5 ? -1 : 1;
        const tx = side * rand(1.3, 2.8);
        const ty = rand(0.5, 1.9);
        const W = box.width;
        const H = box.height;
        const x0 = box.x + W / 2 + rand(-10, 10);
        const y0 = box.y + H * 0.82;
        const dx = (tx / GOAL.hw) * W * 0.32;
        const dy = -((ty - 0.32) / GOAL.h) * H * 0.3;
        await io.mouse.move(x0, y0);
        await io.mouse.down();
        const n = 14;
        for (let i = 1; i <= n; i += 1) {
          const f = i / n;
          await io.mouse.move(x0 + dx * f, y0 + dy * f);
          await sleep(i < n - 4 ? rand(18, 30) : rand(10, 16)); // 끝에 휙
        }
        await io.mouse.up();
        await sleep(600);
      } else if ((s.state === "keepRun" || s.state === "keepFlight") && !dove) {
        let pick = null;
        if (s.state === "keepRun" && Math.random() < 0.02) pick = Math.floor(Math.random() * PADS.length); // 미리 찍기
        else if (s.state === "keepFlight" && s.shot) {
          await sleep(rand(120, 300));
          pick = nearestPad(s.shot.tx + rand(-1.2, 1.2), s.shot.ty + rand(-0.4, 0.4));
        }
        if (pick !== null) {
          dove = true;
          const b = await io.box(`#keep-pad button:nth-child(${pick + 1})`).catch(() => null);
          if (b) {
            await io.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
            await io.mouse.down();
            await io.mouse.up();
          }
        }
        await sleep(40);
      } else if (s.state === "matchEnd") {
        await sleep(rand(2500, 3200));
        for (const b of ["#win-btn", "#lose-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        await sleep(1000);
      } else await sleep(80);
      prev = s;
    }
  },
};
