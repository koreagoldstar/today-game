"use strict";
/* 폴짝 하늘: 캐릭터 · 발판을 읽기 전용으로 보고(instrument), 진짜 방향키를 눌러 다음 발판 위로 옮긴다.
   올라가는 중엔 꼭대기 아래에서 가장 높은 발판, 떨어지는 중엔 바로 아래 발판을 노림(용수철 우선). 가끔 사람처럼 늦게 반응. */
const { sleep, rand } = require("../io");

const W = 390;
const G = 2100;

const wrapDx = (dx) => (dx > W / 2 ? dx - (W + 40) : dx < -W / 2 ? dx + (W + 40) : dx);

// 지금 속도로 닿을 수 있는 발판 중 가장 높은 것(용수철은 조금 더 높게 침). 없으면 가장 가까운 아래 발판.
function pickTarget(s, bold) {
  const p = s.p;
  const feet = p.y + p.h / 2;
  const peak = p.vy < 0 ? feet - (p.vy * p.vy) / (2 * G) : feet;
  const up = p.vy < 0 ? -p.vy / G : 0;
  let best = null;
  let bestKey = Infinity;
  for (const q of s.pads) {
    if (q.y < peak + 2) continue; // 꼭대기보다 높으면 못 감
    if (p.vy >= 0 && q.y < feet - 2) continue; // 떨어지는 중엔 발 아래만
    const t = up + Math.sqrt((2 * Math.max(0, q.y - peak)) / G);
    const dx = Math.abs(wrapDx(q.x + q.w / 2 - p.x)) - q.w / 2;
    if (dx > (bold ? 520 : 300) * t + 6) continue; // 오래 제자리면 과감하게
    const key = q.y - (q.t === "spring" ? 40 : 0) + (q.t === "break" ? 12 : 0);
    if (key < bestKey) {
      bestKey = key;
      best = q;
    }
  }
  return best;
}

module.exports = {
  id: "doodle",
  level: "easy",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/doodle\/game\.js/,
    expose: "() => ({ state, score, p: player ? { x: player.x, y: player.y, h: player.h, vx: player.vx, vy: player.vy } : null, pads: platforms.filter((q) => q.alive && q.breaking <= 0).map((q) => ({ x: q.x, y: q.y, w: q.w, t: q.type })) })",
  },
  hooks: ["발판만 밟고 하늘 끝까지!", "용수철 밟으면 슝~", "어디까지 올라갈 수 있을까?"],
  captions: { score: ["폴짝!", "슝~ 용수철!", "쑥쑥 올라간다!"], fail: ["으앗, 떨어졌다!"] },
  thumbText: ["몇 미터?", "폴짝 하늘"],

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
    let held = null;
    const hold = async (k) => {
      if (held === k) return;
      if (held) await io.keyboard.up(held);
      if (k) await io.keyboard.down(k);
      held = k;
    };
    let score = 0;
    let state = "play";
    let lazyUntil = 0;
    let springing = false;
    let lastScore = -1;
    let lastClimb = Date.now();
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(60);
        continue;
      }
      if (s.state === "play" && s.p) {
        if (s.score >= score + 150) {
          io.mark("score", "쑥쑥!", 1.2);
          score = s.score;
        }
        const spring = s.p.vy < -900;
        if (spring && !springing) io.mark("score", "슝~ 용수철!", 1.5);
        springing = spring;
        const now = Date.now();
        if (now < lazyUntil) {
          await sleep(50);
          continue;
        }
        if (Math.random() < 0.004) lazyUntil = now + rand(250, 500); // 가끔 멍
        if (s.score !== lastScore) {
          lastScore = s.score;
          lastClimb = now;
        }
        const t = pickTarget(s, now - lastClimb > 2500);
        let k = null;
        if (t) {
          const dx = wrapDx(t.x + t.w / 2 - s.p.x); // 양옆이 이어져 있음
          const brake = s.p.vx * 0.12; // 미끄러지는 거리
          const want = dx - brake;
          if (want > 10) k = "ArrowRight";
          else if (want < -10) k = "ArrowLeft";
        }
        await hold(k);
        await sleep(rand(35, 60));
      } else {
        await hold(null);
        if (state === "play" && s.state === "over") io.mark("fail", "떨어졌다!", 2.5);
        if (s.state === "over") {
          await sleep(rand(2200, 2800));
          if (await io.visible("#retry-btn")) await io.click("#retry-btn");
          score = 0;
          await sleep(400);
        }
        await sleep(120);
      }
      state = s.state;
    }
    await hold(null);
  },
};
