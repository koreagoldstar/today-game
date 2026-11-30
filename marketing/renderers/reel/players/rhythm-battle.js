"use strict";
/* 리듬 배틀 — lane-rhythm.js 공통 (시각이 ms 라 초로 바꿔 보냄, 진짜 D F J K 키) */
module.exports = require("./lane-rhythm").make("rhythm-battle", "rhythm-battle", {
  keys: ["KeyD", "KeyF", "KeyJ", "KeyK"],
  expose: "() => ({ state, t: gameNow() / 1000, id: startTime, chart: chart.map((c) => ({ time: c.time / 1000, lane: c.lane })), combo, win: won })",
  hooks: ["네 줄 배틀, 박자 싸움!", "콤보 끊기면 진다", "몇 콤보까지 갈까?"],
  thumbText: ["몇 콤보?", "리듬 배틀"],
});
