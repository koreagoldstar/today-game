"use strict";
/* NEW 둥지디펜스: 번 코인만으로(치트 없음) 길 가까운 칸에 탑을 세우고, 남으면 강화하고, 웨이브를 시작한다. 카드는 고른다.
   탑 세우기 · 강화 · 웨이브 시작은 게임의 sim 함수(화면에서 누를 때와 같은 규칙 — 코인이 모자라면 거절됨). */
const { sleep, rand } = require("../io");

function installBot() {
  const g = window.NestDefense;
  if (!g || window.__cdBot) return;
  const TYPES = ["archer", "cannon", "archer", "ice", "bomb", "lightning"];
  let k = 0;
  let spots = null;
  let waitT = 0;
  window.__cdBot = setInterval(() => {
    const s = g.sim;
    if (!s || g.mode !== "play") return;
    if (s.phase === "cards") return g.pickCard(Math.floor(Math.random() * 2)); // 카드 화면은 멈춤 상태라 멈춤 확인보다 먼저
    if (g.paused) return;
    if (!spots) {
      spots = [];
      for (let z = 0; z < 16; z++) for (let x = 0; x < 24; x++) if (s.map.buildable(x, z) && s.map.paths[0].nearest(x + 0.5, z + 0.5).d < 2.2) spots.push([x, z, s.map.paths[0].nearest(x + 0.5, z + 0.5).t || 0]);
      spots.sort((a, b) => a[2] - b[2]);
    }
    const type = TYPES[k % TYPES.length];
    if (s.coins >= s.costOf(type)) {
      for (const [x, z] of spots) {
        if (!s.canPlace(type, x, z)) {
          if (s.place(type, x, z)) k++;
          break;
        }
      }
    } else if (s.towers.length >= 4 && Math.random() < 0.3) {
      const t = s.towers[Math.floor(Math.random() * s.towers.length)];
      s.upgrade(t.id);
    }
    if (s.phase === "build") {
      waitT += 1;
      if (waitT > 6) {
        waitT = 0;
        g.ui.closeAll();
        g.startWave();
      }
    }
  }, 350);
}

module.exports = {
  id: "chick-defense-new",
  level: "medium",
  strategy: "E",
  genre: "arcade",
  hooks: ["둥지를 지켜라!", "탑 몇 개면 막을 수 있을까?", "몰려오는 적 다 막기"],
  captions: { score: ["탑 세움!", "막았다!", "강화!"], clear: ["웨이브 방어!"], fail: ["둥지가 뚫렸다!"] },
  thumbText: ["막을 수 있어?", "NEW 둥지디펜스"],

  async start(io) {
    await io.page.waitForFunction(() => window.NestDefense && window.NestDefense.startRun, null, { timeout: 30000 });
    await sleep(1500);
    await io.page.evaluate(() => {
      const g = window.NestDefense;
      g.startRun({ world: 1, mode: "campaign" });
      g.ui.closeAll();
    });
    await sleep(800);
    await io.page.evaluate(installBot);
    io.mark("start", "게임 시작", 0);
    return true;
  },

  async play(io) {
    let towers = 0;
    let wave = 1;
    let lives = null;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const x = window.NestDefense.sim;
        return x && { phase: x.phase, towers: x.towers.length, wave: x.local, lives: x.lives };
      }).catch(() => null);
      if (!s) {
        await sleep(150);
        continue;
      }
      if (await io.visible("#nf-ok")) {
        await sleep(rand(1200, 1800)); // 새로운 적 안내
        await io.page.locator("#nf-ok").click({ force: true }).catch(() => {});
      }
      if (await io.visible("#card-row .tcard")) {
        // 전술 카드는 화면의 카드를 실제로 누른다
        await sleep(rand(900, 1500));
        await io.page.locator("#card-row .tcard").nth(Math.floor(Math.random() * 2)).click({ force: true }).catch(() => {});
        await sleep(400);
      }
      if (s.towers > towers) io.mark("score", "탑 세움!", 1.2);
      if (s.wave > wave) io.mark("clear", `${wave}웨이브 방어!`, 3);
      if (lives !== null && s.lives < lives) io.mark("fail", "뚫렸다!", 1.5);
      towers = s.towers;
      wave = s.wave;
      lives = s.lives;
      if (s.phase === "lost" || s.phase === "won") {
        await sleep(rand(1800, 2400));
        await io.page.evaluate(() => {
          window.NestDefense.restartRun();
          window.NestDefense.ui.closeAll();
        });
        towers = 0;
        wave = 1;
        lives = null;
      }
      await sleep(150);
    }
  },
};
