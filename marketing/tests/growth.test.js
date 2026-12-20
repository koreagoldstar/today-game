"use strict";
/* 성장 전략: 기획표는 사실만 · 화면에 맞는 길이 · 도입부 장면 · 태그 5개 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { BRIEFS, briefFor, tagOf } = require("../growth/briefs");
const { gameFacts } = require("../sources/game");
const { listProfiles } = require("../renderers/reel/record");
const { templateCopy, factProblems, checkAi } = require("../copy/copywriter");
const { pickTeaser, TEASER_S } = require("../renderers/reel/highlight");

test("기획표: 녹화할 수 있는 게임 · 사이트에 없는 숫자/주장 없음 · 제목 두 줄 · 도입부 짧게 · 캡션 규칙 통과", () => {
  assert.equal(new Set(BRIEFS.map((b) => b.id)).size, BRIEFS.length);
  assert.equal(new Set(BRIEFS.map((b) => b.hook)).size, BRIEFS.length, "도입부는 모두 다르게");
  const profiles = listProfiles();
  for (const b of BRIEFS) {
    assert.ok(profiles.includes(b.id), b.id);
    const facts = gameFacts(b.id);
    assert.deepEqual(factProblems([b.theme, b.title, b.hook, b.open, b.ask, ...b.kw].join(" "), facts), [], b.id);
    const lines = b.title.split("\n");
    assert.ok(lines.length <= 2 && lines.every((x) => x.length <= 9), `${b.id} 제목 길이`);
    assert.ok(b.hook.length <= 18, `${b.id} 도입부 길이`);
    assert.equal(b.kw.length, 3, b.id);
    for (const k of b.kw) assert.match(tagOf(k), /^#[가-힣A-Za-z0-9]+$/, b.id);
    const source = { sourceType: "game", sourceId: b.id, facts };
    const out = templateCopy({ source, render: { kind: "reel", meta: { hook: b.hook } }, channels: ["instagram"], profileTags: [] });
    assert.deepEqual(checkAi(out, { source, channels: ["instagram"], recent: [] }), [], b.id);
    assert.equal(out.instagram.caption.split("\n")[0], b.open);
    assert.equal(out.instagram.hashtags.length, 5, b.id);
  }
  assert.equal(briefFor("no-such"), null);
});

test("도입부: 가장 큰 사건 직전에 끊음 · 앞부분 사건뿐이면 안 씀", () => {
  const hl = { start: 10, end: 26, events: [{ type: "score", rel: 1, weight: 9 }, { type: "score", rel: 6, weight: 1 }, { type: "clear", rel: 12, weight: 3 }] };
  const t = pickTeaser(hl);
  assert.equal(t.type, "clear");
  assert.ok(Math.abs(t.end - 21.3) < 0.01 && Math.abs(t.end - t.start - TEASER_S) < 0.01);
  assert.equal(pickTeaser({ ...hl, events: hl.events.slice(0, 1) }), null);
});
