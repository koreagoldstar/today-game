"use strict";
/* 듀얼 패드 — lane-rhythm.js 공통 (줄 = 왼쪽 · 오른쪽 패드, 진짜 F · J 키) */
module.exports = require("./lane-rhythm").make("dual-pad", "dual-pad", {
  keys: ["KeyF", "KeyJ"],
  expose: "() => ({ state, t: songTime, id: songIndex + ':' + (state === 'play' ? 1 : 0), chart: SONGS[songIndex].chart.map((c) => ({ time: c.time, lane: c.side })), combo })",
  hooks: ["왼손 오른손 동시에!", "두 손 박자, 따라올 수 있어?", "양손 리듬 몇 콤보?"],
  thumbText: ["몇 콤보?", "듀얼 패드"],
});
