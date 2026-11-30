"use strict";
/* 4줄 리듬(리듬 · 리듬 이지 — 같은 코드): 곡 악보(줄 · 시각)를 읽기 전용으로 열고, 노트마다 그 줄의 진짜 키(D F J K)를 누른다.
   사람처럼 ±0.05초 흔들리고 6% 는 놓친다. */
const { sleep, rand } = require("../io");

const KEYS = ["KeyD", "KeyF", "KeyJ", "KeyK"];

function installBot(keys) {
  const R = window.__reel;
  if (!R || window.__lrBot) return;
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code.slice(3).toLowerCase(), bubbles: true, cancelable: true }));
  let ref = null;
  let plan = [];
  let k = 0;
  window.__lrBot = setInterval(() => {
    const s = R.peek();
    if (s.state !== "play") return;
    if (s.id !== ref) {
      ref = s.id;
      plan = s.chart.map((c) => (Math.random() < 0.06 ? null : { t: c.time + (Math.random() - 0.5) * 0.1, lane: c.lane }));
      k = 0;
      while (k < plan.length && plan[k] && plan[k].t < s.t - 0.2) k++;
    }
    while (k < plan.length && (plan[k] == null || s.t >= plan[k].t)) {
      if (plan[k]) {
        send("keydown", keys[plan[k].lane]);
        send("keyup", keys[plan[k].lane]);
      }
      k++;
    }
  }, 4);
}

const EXPOSE = "() => ({ state, t: songTime, id: songIndex + ':' + (state === 'play' ? 1 : 0), chart: SONGS[songIndex].chart.map((c) => ({ time: c.time, lane: c.lane })), combo })";

// opt: keys(줄마다 키 코드) · expose(t · chart 시각은 초) · hooks · thumbText — 없으면 4줄 리듬 기본값
function make(id, folder, opt = {}) {
  const keys = opt.keys || KEYS;
  return {
    id,
    level: "easy",
    strategy: "E",
    genre: "rhythm",
    instrument: {
      script: new RegExp(`/games/${folder}/game\\.js`),
      expose: opt.expose || EXPOSE,
    },
    hooks: opt.hooks || ["네 줄 리듬, 손가락 꼬인다!", "노트 하나도 안 놓칠 수 있어?", "이 박자 따라갈 수 있어?"],
    captions: { score: ["퍼펙트!", "콤보!", "착착 맞는다"], fail: ["놓쳤다!"], clear: ["곡 완주!"] },
    thumbText: opt.thumbText || ["몇 콤보?", "리듬 게임"],

    async start(io) {
      await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
      await sleep(1000);
      await io.click("#start-btn");
      await io.page.evaluate(installBot, keys);
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) {
        await sleep(150); // 카운트다운이 있는 게임은 play 까지 기다림
        ok = await io.page.evaluate(() => window.__reel && window.__reel.peek().state === "play").catch(() => false);
      }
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
        if (state === "play" && s.state !== "play" && s.state !== "paused") {
          const lost = s.state === "over" && s.win !== true; // 미러 · 배틀은 이겨도 state 가 over
          io.mark(lost ? "fail" : "clear", lost ? "실패" : "곡 완주!", lost ? 2 : 4);
        }
        state = s.state;
        if (s.state === "clear" || s.state === "over") {
          await sleep(rand(1800, 2400));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          combo = 0;
        }
        await sleep(120);
      }
    },
  };
}

module.exports = { make };
