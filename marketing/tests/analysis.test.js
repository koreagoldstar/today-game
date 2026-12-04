"use strict";
/* 성장 4단계 — 비율 지표 · 강점 분류 · 표본 부족 · 다음 실험 제안(자동 적용 안 함) */
const test = require("node:test");
const assert = require("node:assert/strict");
const { makeCtx } = require("./helpers");
const a = require("../core/analysis");
const insights = require("../core/insights");

const metrics = (o) => Object.entries(o).map(([metric, value]) => ({ metric, value }));
function doc(id, { kind = "reel", game = "g1", at = "2026-11-20T10:00:00.000Z", m = {}, mock = false, type = null, dur = 18 } = {}) {
  return {
    id,
    status: "PUBLISHED",
    createdAt: at,
    updatedAt: at,
    source: { sourceType: "game", sourceId: game },
    ...(type ? { strategy: { type } } : {}),
    render: { kind, meta: { title: `${game} 제목`, durationSec: kind === "reel" ? dur : undefined } },
    posts: { instagram: { status: "PUBLISHED", platformId: "p", publishedAt: at, ...(mock ? { mock: true } : {}) } },
    insights: { instagram: { metrics: metrics(m) } },
  };
}

test("postStats: 비율 · 시청 비율 · 표본 부족, 모의 게시는 빼고, 팔로우 값이 없으면 팔로우 전환은 null", () => {
  const s = a.postStats(doc("r1", { m: { views: 200, reach: 100, likes: 5, shares: 2, saved: 1, ig_reels_avg_watch_time: 9000 } }));
  assert.equal(s.r.reachPerView, 0.5);
  assert.equal(s.r.likeRate, 0.05);
  assert.equal(s.r.avgWatchSec, 9);
  assert.equal(s.r.watchRatio, 0.5);
  assert.equal(s.r.followRate, null);
  assert.equal(s.sample, false);
  assert.equal(a.postStats(doc("m", { mock: true, m: { views: 9, reach: 9 } })), null);
  assert.equal(a.postStats(doc("e", { m: {} })), null, "지표 없음");
  assert.equal(a.postStats(doc("i", { kind: "image", m: { views: 4, reach: 3 } })).sample, true);
});

test("classify · suggest: 실제 숫자 그대로 근거를 달고, 유형이 없으면 표본 부족이라고", () => {
  const list = [
    a.postStats(doc("r1", { game: "dragon", at: "2026-11-11T10:00:00Z", m: { views: 136, reach: 121, likes: 3, ig_reels_avg_watch_time: 7550 } })),
    a.postStats(doc("r2", { game: "sky", at: "2026-11-13T10:00:00Z", m: { views: 120, reach: 115, likes: 3, ig_reels_avg_watch_time: 2972 } })),
    a.postStats(doc("r3", { game: "typing", at: "2026-11-22T10:00:00Z", m: { views: 124, reach: 106, likes: 4, ig_reels_avg_watch_time: 4754 } })),
    a.postStats(doc("i1", { kind: "image", game: "typing", m: { views: 7, reach: 3, profile_visits: 6 } })),
  ];
  a.classify(list);
  assert.deepEqual(list[0].tags, ["시청 유지 우수"]);
  assert.deepEqual(list[1].tags, ["개선 필요"]);
  assert.deepEqual(list[3].tags, ["표본 부족"]);
  const sg = a.suggest(list, { profile_views: 11, followerGain: 0 });
  const keys = sg.map((x) => x.key);
  assert.ok(keys.includes("more-reels"));
  assert.ok(keys.includes("hook-first-scene"));
  assert.ok(keys.includes("type-sample"));
  assert.ok(keys.includes("profile-cta"));
  assert.ok(keys.includes("follow-up-dragon"));
  assert.match(sg.find((x) => x.key === "more-reels").text, /114 vs 이미지 · 캐러셀 3/);
  assert.ok(!a.suggest(list, { profile_views: 11 }).some((x) => x.key === "profile-cta"), "팔로우 숫자를 모르면 판단 안 함");
});

test("suggest: 유형별 반응이 다르면 많이 퍼진 유형을, 같은 게임 도달이 줄면 다양화를 제안", () => {
  const mk = (id, type, shares, game, at, reach = 100) => a.postStats(doc(id, { type, game, at, m: { views: reach, reach, shares, saved: 0 } }));
  const list = [mk("a", "challenge", 4, "x", "2026-11-01T00:00:00Z"), mk("b", "challenge", 3, "y", "2026-11-02T00:00:00Z"), mk("c", "record", 0, "z", "2026-11-03T00:00:00Z"), mk("d", "record", 1, "z", "2026-11-04T00:00:00Z", 50)];
  a.classify(list);
  const keys = a.suggest(list, null).map((x) => x.key);
  assert.ok(keys.includes("type-challenge"));
  assert.ok(keys.includes("diversify-z"));
});

test("analyze: 30일 안 실제 게시만 · report:analysis 저장 · 주간 요약에 제안이 붙지만 설정은 그대로", async () => {
  const base = makeCtx();
  const before = JSON.stringify(base.ctx.settings);
  await base.store.saveContent(doc("2026-11-05-feed-aaaa01", { at: "2026-11-05T10:00:00.000Z", m: { views: 136, reach: 121, ig_reels_avg_watch_time: 3000 } }));
  await base.store.saveContent(doc("2026-11-06-feed-aaaa02", { kind: "image", at: "2026-11-06T10:00:00.000Z", m: { views: 4, reach: 3 } }));
  await base.store.saveContent(doc("2026-09-01-feed-aaaa03", { at: "2026-09-01T10:00:00.000Z", m: { views: 999, reach: 999 } }));
  const now = Date.parse("2026-11-09T09:00:00+09:00");
  const rep = await a.analyze(base.ctx, now);
  assert.equal(rep.posts.length, 2, "30일 지난 건 뺌");
  assert.equal(rep.applied, false);
  assert.equal((await base.store.getJson("report:analysis")).posts.length, 2);
  const w = await insights.weeklyReport(base.ctx, now);
  assert.match(w.text, /다음 주 실험 제안 \(자동 적용 안 함/);
  assert.ok(w.suggestions.includes("more-reels"));
  assert.equal(JSON.stringify(base.ctx.settings), before);
});
