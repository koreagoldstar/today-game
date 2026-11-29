"use strict";
/* 슬라이드 비트: 게임 안의 노트 시각을 읽기 전용으로 열고(instrument), 노트마다 진짜 스페이스 키 이벤트를 보낸다.
   사람처럼 ±0.05초 흔들리고 6% 는 놓친다. 시작 · 다음 곡도 스페이스 / 화면 버튼. */
const { sleep, rand } = require("../io");

function installBot() {
  const R = window.__reel;
  if (!R || window.__sbBot) return;
  const send = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: "Space", key: " ", bubbles: true, cancelable: true }));
  let ref = null;
  let plan = [];
  let k = 0;
  window.__sbBot = setInterval(() => {
    const s = R.peek();
    if (s.state !== "play") return;
    if (s.n !== ref) {
      ref = s.n;
      plan = s.times.map((t) => (Math.random() < 0.06 ? null : t + (Math.random() - 0.5) * 0.1));
      k = 0;
      while (k < plan.length && plan[k] != null && plan[k] < s.t - 0.2) k++;
    }
    while (k < plan.length && (plan[k] == null || s.t >= plan[k])) {
      if (plan[k] != null) {
        send("keydown");
        send("keyup");
      }
      k++;
    }
  }, 4);
}

module.exports = {
  id: "slide-beat",
  level: "easy",
  strategy: "E",
  genre: "rhythm",
  // 노트 목록이 바뀌면(새 곡) 다른 객체가 되므로 첫 노트 시각 + 개수로 곡을 구분
  instrument: {
    script: /\/games\/slide-beat\/game\.js/,
    expose: "() => ({ state, t: songTime(), n: notes.length + ':' + (notes[0] ? notes[0].time : 0) + ':' + songIndex, times: notes.map((x) => x.time), combo, score })",
  },
  hooks: ["박자에 맞춰 톡!", "콤보 끊지 마세요", "이 리듬, 따라갈 수 있어?"],
  captions: { score: ["퍼펙트!", "콤보!", "딱 맞았다"], fail: ["놓쳤다!"], clear: ["곡 완주!"] },
  thumbText: ["몇 콤보?", "슬라이드 비트"],

  async start(io) {
    await io.page.waitForFunction(() => window.__reel, null, { timeout: 15000 });
    await sleep(1200);
    await io.key("Space");
    await sleep(800);
    await io.page.evaluate(installBot);
    const ok = await io.page.evaluate(() => window.__reel.peek().state === "play").catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let combo = 0;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (s.state === "play" && s.combo >= combo + 8) {
        io.mark("score", `${s.combo} 콤보`, 1.5);
        combo = s.combo;
      } else if (s.combo < combo) combo = s.combo;
      if (state === "play" && s.state !== "play") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "실패" : "곡 완주!", s.state === "over" ? 2 : 4);
      state = s.state;
      if (s.state === "clear" || s.state === "over" || s.state === "allclear") {
        await sleep(rand(1800, 2400));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        await sleep(600);
        if ((await io.peek().catch(() => null) || {}).state === "title") await io.key("Space");
        combo = 0;
      }
      await sleep(120);
    }
  },
};
