"use strict";
/* 닌자 표창 피하기: scripts/test-four-games.js 의 "사람 봇"(경고를 보고 반응 시간 뒤 점프 · 숙이기 · 옆으로)을 실시간으로.
   조작은 게임의 입력 함수(jump · hold · moveTo · trySlash — 버튼 · 키와 같은 것). 반응 0.2초 · 실수 5%라 가끔 맞는다. */
const { sleep, rand } = require("../io");
const { clickStart } = require("./common");

function installBot() {
  const N = window.NinjaDodge;
  if (!N || window.__ndBot) return;
  const react = 0.2;
  const err = 0.05;
  const jit = 0.03;
  const eta = (o, kind) => {
    const px = N.player.x;
    if (kind === "shot") return o.lane === "top" ? (N.GROUND - 70 - o.y) / o.vy : (px - o.x) / o.vx;
    if (o.lane === "top") return o.launchAt - N.time + (N.GROUND - 70 + 24) / Math.max(250, o.speed);
    return o.launchAt - N.time + (o.dir === "left" ? px + 24 : N.W + 24 - px) / o.speed;
  };
  const seen = new Map();
  window.__ndBot = setInterval(() => {
    if (N.state !== "play") return;
    const list = [];
    for (const w of N.warnings) list.push({ o: w, e: eta(w, "warn"), since: w.warn - (w.launchAt - N.time), lane: w.lane, gold: w.gold, x: w.x, sp: w.speed });
    for (const s of N.shots) if (!s.passed) list.push({ o: s, e: eta(s, "shot"), since: 9, lane: s.lane, gold: s.gold, x: s.x, shot: s, sp: Math.abs(s.vx) || s.vy });
    let duck = false;
    let jump = false;
    let dest = null;
    for (const t of list) {
      if (t.since < react) continue;
      let m = seen.get(t.o);
      if (!m) {
        m = { miss: Math.random() < err, off: (Math.random() * 2 - 1) * jit };
        seen.set(t.o, m);
      }
      if (m.miss) continue;
      if (t.lane === "top") {
        if (Math.abs(t.x - N.player.x) < 36 && t.e > 0) {
          const tops = list.filter((q) => q.lane === "top" && q.e > -0.2).map((q) => q.x);
          let best = -1;
          for (const c of [t.x - 62, t.x + 62]) {
            if (c < 44 || c > N.W - 44) continue;
            const v = Math.min(...tops.map((x) => Math.abs(x - c)));
            if (v > best) {
              best = v;
              dest = c;
            }
          }
        }
        continue;
      }
      if (t.gold && t.shot && Math.hypot(t.shot.x - N.player.x, t.shot.y - (N.player.y - 40)) < 80) {
        N.trySlash();
        continue;
      }
      const half = 20 / t.sp;
      const tc = t.e - half + m.off;
      if (t.lane === "high" && tc < 0.16 && t.e > -half - 0.04) duck = true;
      if (t.lane !== "high" && tc < (t.lane === "mid" ? 0.17 : 0.2) && t.e > -half) jump = true;
    }
    if (jump && N.player.onGround) N.jump();
    N.hold(duck && !jump);
    if (dest != null) N.moveTo(dest);
    else if (!list.some((t) => t.lane === "top")) N.moveTo(null);
    if (seen.size > 300) seen.clear();
  }, 1000 / 60);
}

module.exports = {
  id: "ninja-dodge",
  level: "medium",
  strategy: "E",
  genre: "action",
  hooks: ["표창 사이로 쏙쏙!", "몇 초 버틸 수 있어?", "숙여! 뛰어! 지금!"],
  captions: { score: ["피했다!", "아슬아슬!", "콤보!"], fail: ["앗, 맞았다!", "윽!"] },
  thumbText: ["몇 초 버텨?", "닌자 표창 피하기"],

  async start(io) {
    const ok = await clickStart(io, { titleId: "title" });
    await io.page.evaluate(installBot);
    return ok;
  },

  async play(io) {
    let combo = 0;
    let lives = null;
    let sec = 0;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const N = window.NinjaDodge;
        return { state: N.state, combo: N.combo, lives: N.lives, t: N.time };
      }).catch(() => null);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.state === "play") {
        if (s.combo > combo && s.combo % 5 === 0) io.mark("score", `콤보 ${s.combo}`, 1.5);
        if (lives !== null && s.lives < lives) io.mark("fail", "맞았다!", 2);
        if (Math.floor(s.t / 10) > sec) io.mark("combo", `${Math.floor(s.t / 10) * 10}초 버팀`, 2);
        combo = s.combo;
        lives = s.lives;
        sec = Math.floor(s.t / 10);
      } else if (s.state === "over") {
        io.mark("fail", "게임 끝", 2);
        await sleep(rand(1500, 2000));
        for (const b of ["#retry-btn", "#again-btn", "#start-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        combo = 0;
        lives = null;
        sec = 0;
      }
      await sleep(90);
    }
  },
};
