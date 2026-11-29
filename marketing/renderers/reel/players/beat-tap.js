"use strict";
/* 펄스 탭(리듬 톡톡): 곡을 시작하고, 노트 시각에 맞춰 게임의 탭 함수(화면을 누를 때와 같은 함수)를 부른다.
   사람처럼 ±0.06초 흔들리고 6% 는 놓친다 (점검 봇의 "사람" 모드보다 조금 잘함 — 영상이 보기 좋게). */
const { sleep, rand } = require("../io");

function installBot() {
  const P = window.PulseTap;
  if (!P || window.__ptBot) return;
  let plan = null;
  let k = 0;
  let notesRef = null;
  window.__ptBot = setInterval(() => {
    if (P.state !== "play") return;
    if (P.notes !== notesRef) {
      notesRef = P.notes;
      plan = P.notes.map((n) => (Math.random() < 0.06 ? null : n.time + (Math.random() - 0.5) * 0.12));
      k = 0;
    }
    while (k < plan.length && (plan[k] == null || P.time >= plan[k])) {
      if (plan[k] != null) P.tap();
      k++;
    }
  }, 5);
}

module.exports = {
  id: "beat-tap",
  level: "easy",
  strategy: "E",
  genre: "rhythm",
  hooks: ["박자 맞춰 톡톡!", "끝까지 하나도 안 놓칠 수 있어?", "손가락 리듬감 테스트"],
  captions: { score: ["퍼펙트!", "콤보!", "딱 맞았다"], fail: ["놓쳤다!"], clear: ["곡 완주!"] },
  thumbText: ["몇 콤보?", "펄스 탭"],

  async start(io) {
    await io.page.waitForFunction(() => window.PulseTap && window.PulseTap.start, null, { timeout: 15000 });
    await sleep(800);
    await io.page.evaluate(() => window.PulseTap.start(Math.floor(Math.random() * 3)));
    await io.page.evaluate(installBot);
    await sleep(500);
    const ok = await io.page.evaluate(() => window.PulseTap.state === "play").catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let hits = 0;
    let n = 0;
    while (io.running()) {
      const s = await io.page.evaluate(() => ({ state: window.PulseTap.state, hits: window.PulseTap.hits })).catch(() => null);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.state === "play" && s.hits >= hits + 8) {
        io.mark("score", `${s.hits} 콤보`, 1.5);
        hits = s.hits;
      }
      if (s.state !== "play" && s.state !== "title") {
        io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "실패" : "곡 완주!", s.state === "over" ? 2 : 4);
        await sleep(rand(1800, 2400));
        n += 1;
        await io.page.evaluate((i) => window.PulseTap.start(i % 4), n);
        hits = 0;
      }
      await sleep(120);
    }
  },
};
