"use strict";
/* 상자야 굴러가: 스테이지가 열리면 게임의 풀이기(SokobanSolver — 힌트 버튼이 쓰는 것)로 답을 구하고,
   걷는 길까지 펼친 경로를 한 칸씩 게임의 이동 함수(step — 방향키와 같은 함수)로 사람 속도로 따라간다. */
const { sleep, rand } = require("../io");
const { clickStart } = require("./common");

/** 페이지 안: 지금 스테이지 처음 상태의 답 → 한 칸씩 [dx, dy] 목록 */
function plan() {
  const G = window.Sokoban;
  const S = window.SokobanSolver;
  const st = G.state;
  const p = S.parse(G.LEVELS[st.stage].m);
  const r = S.solve(p, { budgetMs: 6000 });
  if (!r || !r.pushes) return null;
  const ex = S.expand(p, r.pushes);
  if (!ex) return null;
  const out = [];
  let at = p.player;
  for (const c of ex.route) {
    out.push([(c % p.w) - (at % p.w), Math.floor(c / p.w) - Math.floor(at / p.w)]);
    at = c;
  }
  return out;
}

module.exports = {
  id: "sokoban",
  level: "medium",
  strategy: "E",
  genre: "puzzle",
  hooks: ["이 상자, 어떻게 밀어야 할까?", "한 번 잘못 밀면 끝!", "머리 쓰는 퍼즐 한 판"],
  captions: { score: ["쏙!", "자리 찾았다", "하나 남았다"], clear: ["스테이지 클리어!"] },
  thumbText: ["풀 수 있어?", "상자야 굴러가"],

  async start(io) {
    const ok = await clickStart(io, { titleId: "title" });
    await sleep(600);
    await io.page.evaluate(() => window.Sokoban.skipIntro && window.Sokoban.skipIntro());
    return ok;
  },

  async play(io) {
    while (io.running()) {
      const st = await io.page.evaluate(() => ({ screen: window.Sokoban.state.screen, stage: window.Sokoban.state.stage })).catch(() => null);
      if (!st) {
        await sleep(150);
        continue;
      }
      if (st.screen === "clear") {
        io.mark("clear", "스테이지 클리어!", 4);
        await sleep(rand(1500, 2000));
        if (await io.visible("#next-btn")) await io.click("#next-btn");
        await sleep(700);
        await io.page.evaluate(() => window.Sokoban.skipIntro && window.Sokoban.skipIntro());
        continue;
      }
      if (st.screen !== "play") {
        await sleep(150);
        continue;
      }
      await io.page.evaluate(() => window.Sokoban.restart && window.Sokoban.state.moves > 0 && window.Sokoban.restart());
      const steps = await io.page.evaluate(plan).catch(() => null);
      if (!steps) {
        await sleep(500);
        continue;
      }
      let onGoal = await io.page.evaluate(() => window.Sokoban.state.crates.length);
      for (const [dx, dy] of steps) {
        if (!io.running()) return;
        for (let i = 0; i < 40; i += 1) {
          const ok = await io.page.evaluate(([x, y]) => window.Sokoban.step(x, y), [dx, dy]).catch(() => false);
          if (ok) break;
          await sleep(30);
        }
        const pushes = await io.page.evaluate(() => window.Sokoban.state.pushes).catch(() => 0);
        if (pushes !== onGoal) {
          io.mark("score", "밀었다", 0.8);
          onGoal = pushes;
        }
        await sleep(rand(110, 190));
      }
      // 다 밀면 클리어 연출이 끝날 때까지 기다림 (그 전에 다시 하기를 누르면 클리어가 사라짐)
      for (let i = 0; i < 40; i += 1) {
        if ((await io.page.evaluate(() => window.Sokoban.state.screen).catch(() => "")) === "clear") break;
        await sleep(100);
      }
    }
  },
};
