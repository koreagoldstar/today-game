"use strict";
/* 공룡 헌터: 가장 가까운 공룡 쪽을 보고 쏘며, 너무 가까우면 물러나고 멀면 다가간다 (window.DinoHunt 읽기).
   조작은 게임의 입력(D.input.left/right/fire — 화면 버튼과 같은 것). 사람처럼 0.15~0.3초마다 판단. */
const { sleep, rand } = require("../io");
const { clickStart } = require("./common");

function installBot() {
  const D = window.DinoHunt;
  if (!D || window.__dhBot) return;
  let next = 0;
  window.__dhBot = setInterval(() => {
    const S = D.S;
    const P = D.player;
    const inp = D.input;
    if (S.phase !== "play") {
      inp.left = inp.right = inp.fire = false;
      return;
    }
    const now = performance.now();
    if (now < next) return;
    next = now + 150 + Math.random() * 150;
    inp.fire = true;
    const near = S.dinos.filter((d) => d.hp > 0).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
    inp.left = inp.right = false;
    if (!near) {
      inp.right = Math.random() < 0.6; // 앞으로 걸어 다음 공룡 찾기
      return;
    }
    const dx = near.x - P.x;
    const want = Math.sign(dx) || 1;
    if (P.face !== want) {
      if (want < 0) inp.left = true;
      else inp.right = true;
    } else if (Math.abs(dx) < 130) {
      if (want < 0) inp.right = true; // 너무 가까우면 뒤로
      else inp.left = true;
    } else if (Math.abs(dx) > 420) {
      if (want < 0) inp.left = true;
      else inp.right = true;
    }
  }, 30);
}

module.exports = {
  id: "dino-hunt",
  level: "medium",
  strategy: "E",
  genre: "action",
  hooks: ["공룡 떼가 몰려온다!", "보스 공룡까지 버틸 수 있을까?", "무기 업그레이드 가즈아"],
  captions: { score: ["명중!", "한 마리 잡았다!", "연속 사냥!"], fail: ["으악, 물렸다!"], clear: ["보스 처치!"] },
  thumbText: ["몇 마리 잡아?", "공룡 헌터"],

  async start(io) {
    const ok = await clickStart(io, { titleId: "title" });
    await io.page.evaluate(installBot);
    return ok;
  },

  async play(io) {
    let kills = 0;
    let bosses = 0;
    let hp = null;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const D = window.DinoHunt;
        return { phase: D.S.phase, kills: D.S.kills, bosses: D.S.bossKills, hp: D.player.hp };
      }).catch(() => null);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.phase === "play") {
        if (s.kills > kills) io.mark("score", "잡았다!", 1.5);
        if (s.bosses > bosses) io.mark("clear", "보스 처치!", 4);
        if (hp !== null && s.hp < hp - 5) io.mark("fail", "물렸다!", 1.2);
        kills = s.kills;
        bosses = s.bosses;
        hp = s.hp;
      } else if (s.phase === "over") {
        io.mark("fail", "게임 끝", 2);
        await sleep(rand(1500, 2000));
        if (await io.visible("#retry-btn")) await io.click("#retry-btn");
        kills = 0;
        bosses = 0;
        hp = null;
      }
      await sleep(100);
    }
  },
};
