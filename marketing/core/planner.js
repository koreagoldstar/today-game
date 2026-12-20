"use strict";
/*
 * Planner — 오늘 만들 콘텐츠 정하기 (PHASE 5: 게임 플레이 릴스 C1 만. 요일 편성표의 다른 유형은 PHASE 7)
 * 게임 고르기 (지시서 §4 C1):
 *   최근 repeatDays(14일) 안에 홍보하지 않은 게임 우선 → 신작 우선 → 오래 안 한 게임 → (성과 가중치는 PHASE 10) · 직전과 같은 게임 금지
 *   GitHub Actions 에서는 GPU 가 필요한 3D 게임은 PC 가 올린 재고가 있을 때만
 */
const path = require("path");
const { listProfiles, loadProfile } = require("../renderers/reel/record");
const { availableClips, gameHash } = require("./clips");
const { readCatalog } = require("../sources/game");
const { seoulDay, seoulWeekday } = require("./settings");
const { KO, postedGameId, GAME_SOURCES } = require("./state");
const { wantedType, canMake } = require("./strategy");
const { promotable, thumbOf } = require("../sources/new-game");
const { BRIEFS, briefFor } = require("../growth/briefs");

// 게임 소개 이미지(spotlight)는 이 칸의 게임부터 (2026-11-16 관리자: "어른이용 게임부터 올리면 반응이 좋을 것")
const SPOTLIGHT_FIRST = ["adult"];

const ROOT = path.resolve(__dirname, "../..");
const DAY = 86400000;
const USED = ["READY_FOR_APPROVAL", "APPROVED", "SCHEDULED", "PUBLISHING", "PUBLISHED"]; // 실제로 홍보에 쓰였거나 쓰일 것

/** 이미 실제 채널에 올린 게임 — 최근 콘텐츠 + 게시할 때 남긴 영구 기록(posted:games) */
async function postedGames(store, contents) {
  return new Set([...contents.map(postedGameId).filter(Boolean), ...((await store.run("SMEMBERS", "posted:games")) || [])]);
}

/** 다시 고르면 안 되는 게임: 이미 게시함 + 지금 승인 대기 · 예약 중인 게임 홍보 */
async function takenGames(store) {
  const contents = await store.listContents(200);
  const taken = await postedGames(store, contents);
  for (const d of contents) if (d.source && GAME_SOURCES.includes(d.source.sourceType) && USED.includes(d.status)) taken.add(d.source.sourceId);
  return taken;
}

/** 게임 소개 이미지로 올릴 다음 게임: 안 올린 게임 중 SPOTLIGHT_FIRST 칸 → 최근 추가 → 홈 순서. 썸네일 있는 것만 */
async function pickSpotlight(ctx) {
  const taken = await takenGames(ctx.store);
  const excluded = ctx.settings.excludeGames || [];
  const ok = new Set(promotable());
  const catalog = readCatalog();
  const rank = (g) => (SPOTLIGHT_FIRST.includes(g.category) ? 0 : 1);
  const list = catalog
    .filter((g) => ok.has(g.id) && !taken.has(g.id) && !excluded.includes(g.id) && thumbOf(g.id))
    .sort((a, b) => rank(a) - rank(b) || String(b.added || "").localeCompare(String(a.added || "")) || catalog.indexOf(a) - catalog.indexOf(b));
  return list.length ? { id: list[0].id, left: list.length - 1, first: rank(list[0]) === 0 } : null;
}

async function scoreGames(ctx, { now = Date.now(), runner = process.env.MKT_RUNNER || "pc" } = {}) {
  const { store, settings } = ctx;
  const contents = await store.listContents(200);
  const posted = await postedGames(store, contents);
  const weights = require("./insights").performanceWeights(contents, settings); // 실제 조회 수가 있는 게임만
  const games = contents.filter((d) => d.source && d.source.sourceType === "game");
  const lastAt = {};
  for (const d of games) if (USED.includes(d.status)) lastAt[d.source.sourceId] = Math.max(lastAt[d.source.sourceId] || 0, Date.parse(d.createdAt));
  const last = games.find((d) => !["FAILED", "CANCELLED"].includes(d.status));
  // 검수에서 떨어진 게임(예: 화면이 거의 안 움직이는 10초 맞추기)은 7일 동안 다시 고르지 않는다 — 안 그러면 매번 같은 게임을 골라 실패
  // 검수 불합격 → 자동 다시 만들기 → 녹화본이 없어 RENDERING 에서 끝난 것도 검수 실패로 친다 (기록에 "검수 불합격"이 남음)
  const failedQc = (d) => d.failure && (d.failure.stage === "QC" || (d.history || []).some((h) => h.from === "QC" && /검수 불합격/.test(h.note || "")));
  const qcFailed = new Set(games.filter((d) => d.status === "FAILED" && failedQc(d) && now - Date.parse(d.createdAt) < 7 * DAY).map((d) => d.source.sourceId));
  // 만들기(녹화본 · 녹화) 실패는 12시간만 — 그사이 PC 가 재고를 채우면 다시 고를 수 있게
  const renderFailed = new Set(games.filter((d) => d.status === "FAILED" && d.failure && d.failure.stage === "RENDERING" && !failedQc(d) && now - Date.parse(d.createdAt) < DAY / 2).map((d) => d.source.sourceId));
  const catalog = Object.fromEntries(readCatalog().map((g) => [g.id, g]));
  const out = [];
  const excluded = settings.excludeGames || [];
  for (const id of listProfiles()) {
    if (excluded.includes(id)) {
      out.push({ id, score: -1, eligible: false, reasons: ["관리자가 홍보 제외"] });
      continue;
    }
    if (posted.has(id)) {
      out.push({ id, score: -1, eligible: false, reasons: ["이미 게시함"] });
      continue;
    }
    if (renderFailed.has(id)) {
      out.push({ id, score: -1, eligible: false, reasons: ["최근 12시간 안 만들기 실패"] });
      continue;
    }
    if (qcFailed.has(id)) {
      out.push({ id, score: -1, eligible: false, reasons: ["최근 7일 안 검수 실패"] });
      continue;
    }
    const p = loadProfile(id);
    const reasons = [];
    if (runner === "actions" && p.runner === "pc") {
      const stock = await availableClips(store, id, gameHash(ROOT, id), now);
      if (!stock.length) {
        out.push({ id, score: -1, eligible: false, reasons: ["GPU 필요 · PC 녹화 재고 없음"] });
        continue;
      }
      reasons.push(`재고 ${stock.length}개`);
    }
    let score = 0;
    const since = lastAt[id] ? (now - lastAt[id]) / DAY : Infinity;
    if (since > settings.repeatDays) {
      score += 100;
      reasons.push(lastAt[id] ? `${Math.floor(since)}일 전 홍보` : "홍보한 적 없음");
    } else reasons.push(`${since.toFixed(1)}일 전 홍보 (${settings.repeatDays}일 안)`);
    const added = catalog[id] && catalog[id].added ? (now - Date.parse(catalog[id].added)) / DAY : Infinity;
    if (added <= 30 && !lastAt[id]) {
      score += 50;
      reasons.push("신작");
    }
    score += Math.min(30, since === Infinity ? 30 : since);
    const brief = briefFor(id);
    if (brief) {
      score += (BRIEFS.length - brief.rank) / 10; // 기획표 순서 (점수가 같은 게임끼리만 갈림)
      reasons.push(`기획 ${brief.rank + 1}번째: ${brief.theme}`);
    }
    if (weights[id]) {
      score *= weights[id];
      reasons.push(`성과 x${weights[id]}`);
    }
    const eligible = !(last && last.source.sourceId === id); // 직전과 같은 게임 금지
    if (!eligible) reasons.push("직전과 같은 게임");
    out.push({ id, score: +score.toFixed(2), eligible, reasons });
  }
  return out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** 그날 그 자리를 맡은 콘텐츠 — 그날 것으로 만들었거나 그날 올리기로 예약된 것 */
const onDay = (list, day, slot = "feed") =>
  list.find((d) => d.slot === slot && !["FAILED", "CANCELLED"].includes(d.status) && (d.dateKey === day || (d.scheduledAt && seoulDay(Date.parse(d.scheduledAt)) === day)));

/** 내일부터 days 일 중 피드가 빈 날 */
function emptyDays(list, now, days) {
  const all = Array.from({ length: days }, (_, i) => seoulDay(now + (i + 1) * DAY));
  // 반려 · 기한 지남은 앞날이면 다시 채운다
  const live = list.filter((d) => !["REJECTED", "EXPIRED"].includes(d.status));
  return all.filter((day) => !onDay(live, day));
}

/** 오늘 새로 만들어도 되는지: 오늘 그 자리(피드 · 스토리)가 이미 있거나(하루 1개) 승인 대기가 상한만큼 쌓였으면 안 만든다 */
function produceGate(list, settings, today, slot = "feed") {
  if (onDay(list, today, slot)) return { ok: false, reason: `오늘 ${slot === "story" ? "스토리" : "피드"} 콘텐츠가 이미 있습니다` };
  const waiting = list.filter((d) => d.status === "READY_FOR_APPROVAL" && !(d.plan && d.plan.forDay > today)).length; // 앞날 것을 미리 만든 건 안 셈
  if (waiting >= settings.maxPending) return { ok: false, reason: `승인 대기가 ${waiting}개라 새로 만들지 않습니다 (상한 ${settings.maxPending})` };
  return { ok: true };
}

/** 앞으로 며칠의 영상 계획 (지금 고를 수 있는 게임을 점수 순으로 하루 하나씩) — 보여 주기용, 실제 선정은 그날 다시 */
async function upcoming(ctx, { now = Date.now(), days = 7, runner = "actions" } = {}) {
  const games = (await scoreGames(ctx, { now, runner })).filter((g) => g.eligible && g.score >= 0 && briefFor(g.id));
  const list = (await ctx.store.listContents(200)).filter((d) => !["REJECTED", "EXPIRED"].includes(d.status));
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = seoulDay(now + i * DAY);
    const scheduled = list.find((d) => d.slot === "feed" && d.scheduledAt && seoulDay(Date.parse(d.scheduledAt)) === day && ["SCHEDULED", "PUBLISHING", "PUBLISHED"].includes(d.status));
    const doc = scheduled || onDay(list.filter((d) => !d.scheduledAt), day);
    const b = doc ? doc.source && briefFor(doc.source.sourceId) : games.length ? briefFor(games.shift().id) : null;
    if (b) out.push({ day, ...b, state: doc ? KO[doc.status] : "만들 예정" });
  }
  return out;
}
const upcomingText = (list) =>
  [`🗓 앞으로 ${list.length}일 영상 계획 (승인한 것만 올라감)`, ...list.map((b) => `${b.day.slice(5)} · ${b.theme} [${b.state}]\n  제목: ${b.title.replace("\n", " ")}\n  도입부: ${b.hook}\n  검색어: ${b.kw.join(", ")}`)].join("\n");

/** 오늘의 계획. 고를 게임이 없으면 null */
async function planToday(ctx, opts = {}) {
  const ranked = await scoreGames(ctx, opts);
  const pick = ranked.find((g) => g.eligible && g.score >= 0);
  if (!pick) return { plan: null, ranked };
  return {
    ranked,
    plan: {
      slot: "feed",
      kind: "reel",
      sourceType: "game",
      sourceId: pick.id,
      renderer: "reel",
      channels: ctx.settings.channels,
      reason: `게임 선정: ${pick.id} (${pick.reasons.join(", ")})`,
    },
  };
}

/* ---------- 요일 편성 (지시서 §8) ---------- */
// 편성표 이름 → 만들 방법. daily: 그날만 맞는 콘텐츠 (다음 날로 미루지 않음)
const TYPES = {
  reel: { kind: "reel", renderer: "reel", sourceType: "game" },
  "new-game": { kind: "reel", renderer: "reel", sourceType: "new-game" },
  quiz: { kind: "carousel", renderer: "image", sourceType: "quiz" },
  ranking: { kind: "image", renderer: "image", sourceType: "ranking" },
  fortune: { kind: "story", renderer: "image", sourceType: "fortune", daily: true },
  challenge: { kind: "story", renderer: "image", sourceType: "challenge", daily: true },
  recycle: { kind: "story", renderer: "image", sourceType: "recycle" },
  spotlight: { kind: "image", renderer: "image", sourceType: "spotlight" },
};

/** 기본 채널 중 이 형식을 받는 채널만 (스토리는 인스타만 등) */
const channelsFor = (ctx, kind) => ctx.settings.channels.filter((ch) => !ctx.registry || !ctx.registry.has("channel", ch) || ctx.registry.get("channel", ch).capabilities().kinds.includes(kind));

/**
 * 한 자리(feed · story)의 후보 계획들 — 앞에서부터 시도하고, 자료가 모자라면(NO_DATA) 다음 것.
 *  feed: 그 요일 편성표 순서 · story: settings.story 를 날마다 하나씩 돌려 가며
 *  opts.types 로 유형을 직접 정할 수 있다 (관리자 지정 · 시험)
 */
async function planSlot(ctx, slot, opts = {}) {
  const now = opts.now || (ctx.now ? ctx.now() : Date.now());
  opts = { ...opts, now };
  const day = seoulDay(now);
  let types = opts.types;
  if (!types && slot === "story") {
    const list = ctx.settings.story;
    const n = Math.round(Date.parse(day) / DAY);
    types = list.map((_, i) => list[(n + i) % list.length]);
  }
  if (!types) types = ctx.settings.schedule[seoulWeekday(now)];
  const plans = [];
  let ranked = [];
  for (const name of types) {
    const T = TYPES[name];
    if (!T || (T.kind === "story") !== (slot === "story")) continue;
    if (ctx.registry && !ctx.registry.has("source", T.sourceType)) continue; // 아직 없는 유형
    const channels = channelsFor(ctx, T.kind);
    if (!channels.length) continue;
    const base = { slot, kind: T.kind, sourceType: T.sourceType, renderer: T.renderer, channels, ...(T.daily ? { validDay: day } : {}) };
    if (name === "reel") {
      const r = await planToday(ctx, opts);
      ranked = r.ranked;
      if (r.plan) plans.push({ ...base, sourceId: r.plan.sourceId, reason: r.plan.reason });
    } else if (name === "new-game") {
      // 신작: 녹화할 수 있으면 릴스 (Actions 에서는 PC 재고가 있을 때만), 아니면 썸네일 + 설명 이미지
      const taken = await takenGames(ctx.store);
      const fresh = (await ctx.registry.get("source", "new-game").detect({ store: ctx.store })).fresh.filter((g) => !(ctx.settings.excludeGames || []).includes(g) && !taken.has(g));
      const id = fresh[0];
      if (!id) continue;
      let reel = listProfiles().includes(id);
      const runner = opts.runner || process.env.MKT_RUNNER || "pc";
      if (reel && runner === "actions" && loadProfile(id).runner === "pc") reel = (await availableClips(ctx.store, id, gameHash(ROOT, id), now)).length > 0;
      const kind = reel ? "reel" : "image";
      const ch = channelsFor(ctx, kind);
      if (ch.length) plans.push({ ...base, kind, renderer: reel ? "reel" : "image", channels: ch, sourceId: id, reason: `신작 감지: ${id} (${reel ? "릴스" : "썸네일 이미지"})${fresh.length > 1 ? ` · 대기 신작 ${fresh.length - 1}개` : ""}` });
    } else if (name === "spotlight") {
      const pick = await pickSpotlight(ctx);
      if (pick) plans.push({ ...base, sourceId: pick.id, reason: `게임 소개: ${pick.id} (${pick.first ? "어른이용 먼저 · " : ""}안 올린 게임 ${pick.left}개 더 남음)` });
    } else plans.push({ ...base, sourceId: name, reason: `편성: ${name} (${slot === "story" ? "스토리" : seoulWeekday(now)})` });
  }
  if (slot === "feed" && plans.length) {
    // 유형 비율: 최근 피드 20개의 실제 유형과 목표 비율을 비교해 가장 모자란 유형을 만들 수 있는 후보를 앞으로 (그날 편성 안에서만)
    const recent = (await ctx.store.listContents(60)).filter((d) => d.slot === "feed" && d.strategy && d.strategy.type).slice(0, 20).map((d) => d.strategy.type);
    const want = wantedType(recent, ctx.settings.typeMix);
    for (const p of plans) Object.assign(p, { wantType: want.type, wantReason: want.reason });
    plans.sort((a, b) => Number(canMake(b, want.type)) - Number(canMake(a, want.type)));
  }
  return { plans, ranked };
}

module.exports = { emptyDays, upcoming, upcomingText, planToday, planSlot, scoreGames, produceGate, postedGames, pickSpotlight, TYPES };
