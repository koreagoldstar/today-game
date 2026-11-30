"use strict";
/* 미러 리듬 — lane-rhythm.js 공통 (시각이 ms 라 초로 바꿔 보냄, 진짜 Q W O P 키) */
module.exports = require("./lane-rhythm").make("mirror-rhythm", "mirror-rhythm", {
  keys: ["KeyQ", "KeyW", "KeyO", "KeyP"],
  expose: "() => ({ state, t: gameNow() / 1000, id: startTime, chart: chart.map((c) => ({ time: c.time / 1000, lane: c.lane })), combo, win: true })",
  hooks: ["양쪽 거울 박자, 손이 꼬인다!", "왼쪽 오른쪽 따로 놀기", "이 리듬 따라갈 수 있어?"],
  thumbText: ["몇 콤보?", "미러 리듬"],
});
