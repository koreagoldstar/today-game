"use strict";
/* 용암 괴물: 구덩이 · 적 · 적 탄 · 보스를 읽기 전용으로 보고(instrument), 진짜 키로 →(걷기) · 스페이스(물총) · ↑(점프).
   구덩이 끝에서 뛰고, 가까운 적 · 날아오는 탄은 뛰어넘음. 보스전에선 거리를 두며 쏨. 사람처럼 점프 타이밍이 조금씩 다름. */
const { sleep, rand } = require("../io");

module.exports = {
  id: "lava-monster",
  level: "normal",
  strategy: "E",
  genre: "action",
  instrument: {
    script: /\/games\/lava-monster\/game\.js/,
    expose: "() => { const p = player; if (!p) return { state, stage: stageIdx, score }; return { state, stage: stageIdx, score, hp: p.hp, x: p.x, y: p.y, h: p.h, ground: !!p.onGround, pits: pitRegions.filter((r) => r.x + r.w > p.x - 40 && r.x < p.x + 400).map((r) => ({ x: r.x, w: r.w })), enemies: enemies.filter((e) => e.hp > 0 && Math.abs(e.x - p.x) < 400).map((e) => ({ x: e.x, y: e.y })), shots: bullets.filter((b) => b.enemy).map((b) => ({ x: b.x, y: b.y, vx: b.vx })), boss: boss ? { x: boss.x, hp: boss.hp } : null }; }",
  },
  hooks: ["용암 괴물을 물총으로 식혀라!", "구덩이 조심, 폴짝!", "보스까지 갈 수 있을까?"],
  captions: { score: ["치익~ 처치!", "연속 처치!", "폴짝!"], fail: ["앗, 쓰러졌다!"], clear: ["스테이지 클리어!"] },
  thumbText: ["보스까지?", "용암 괴물"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(600);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const held = new Set();
    const set = async (k, on) => {
      if (on && !held.has(k)) {
        await io.keyboard.down(k);
        held.add(k);
      } else if (!on && held.has(k)) {
        await io.keyboard.up(k);
        held.delete(k);
      }
    };
    const releaseAll = async () => {
      for (const k of [...held]) await set(k, false);
    };
    let prev = null;
    let jumpUntil = 0;
    let lead = rand(0, 22); // 구덩이 앞 몇 px 에서 뛸지 (사람마다 다름)
    let bossOn = false;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(60);
        continue;
      }
      if (s.state === "play" && s.x !== undefined) {
        if (prev && prev.state === "play") {
          if (s.score >= prev.score + 50 && s.enemies.length < prev.enemies.length) io.mark("score", "치익~ 처치!", 1.3);
          if (s.hp < prev.hp - 0.5) io.mark("fail", "앗 뜨거!", 0.8);
        }
        if (s.boss && !bossOn) io.mark("score", "보스 등장!", 2);
        bossOn = !!s.boss;
        const now = Date.now();
        let jump = false;
        for (const r of s.pits) {
          const d = r.x - s.x;
          if (d < lead + 6 && d > -10 && s.ground) jump = true;
        }
        for (const e of s.enemies) if (e.x - s.x > 0 && e.x - s.x < 70 && s.ground) jump = true;
        for (const b of s.shots) {
          const dx = b.x - s.x;
          if (Math.abs(b.y - s.y) < s.h * 0.6 && ((dx > 0 && dx < 110 && b.vx < 0) || (dx < 0 && dx > -110 && b.vx > 0))) jump = true;
        }
        let right = true;
        let left = false;
        if (s.boss) {
          const dx = s.boss.x - s.x;
          right = dx > 210;
          left = dx < 150;
        }
        if (jump && now > jumpUntil) {
          jumpUntil = now + 260;
          lead = rand(0, 22);
        }
        await set("ArrowUp", now < jumpUntil - 120);
        await set("ArrowRight", right);
        await set("ArrowLeft", left);
        await set("Space", Math.random() > 0.03); // 가끔 손 뗌
        await sleep(rand(25, 45));
      } else {
        await releaseAll();
        if (prev && prev.state === "play" && s.state !== "paused") {
          if (s.state === "over") io.mark("fail", "쓰러졌다!", 2.5);
          else if (s.state === "clear" || s.state === "allclear") io.mark("clear", "스테이지 클리어!", 4);
        }
        if (s.state === "clear" || s.state === "over" || s.state === "allclear") {
          await sleep(rand(1800, 2400));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          await sleep(500);
        }
        await sleep(120);
      }
      prev = s;
    }
    await releaseAll();
  },
};
