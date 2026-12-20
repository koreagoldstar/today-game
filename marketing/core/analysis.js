"use strict";
/*
 * 성과 분석 · 다음 실험 제안 (성장 최적화 4단계, 지시 6 · 7장).
 *  - 조회 순위가 아니라 비율로 본다: 도달/조회 · 좋아요/도달 · 공유/도달 · 저장/도달 · 프로필 방문/도달 ·
 *    팔로우/프로필 방문(팔로우 값이 있을 때만) · 평균 시청 시간 · 영상 길이 대비 평균 시청.
 *  - 실제 게시(모의 제외) · 플랫폼이 준 숫자만. 도달이 MIN_REACH 미만이면 "표본 부족" — 비율을 매기지 않는다.
 *  - 제안은 근거 숫자와 함께 남기기만 하고 자동으로 설정을 바꾸지 않는다 (관리자 승인 뒤 적용).
 */
const { seoulDay } = require("./settings");

const DAY = 86400000;
const MIN_REACH = 30; // 이보다 적게 닿은 게시물은 비율이 흔들려서 판단하지 않음
const WINDOW_DAYS = 30;
const TYPE_KO = { challenge: "도전형", fail: "실패·반전형", record: "기록경쟁형", discover: "발견형" };
const KIND_KO = { reel: "릴스", image: "이미지", carousel: "캐러셀" };
const TAGS = ["도달 우수", "시청 유지 우수", "공유 우수", "저장 우수", "프로필 방문 우수", "팔로우 전환 우수", "개선 필요"];

const pct = (x) => (x == null ? "-" : `${(x * 100).toFixed(1)}%`);
const div = (a, b) => (Number.isFinite(a) && b > 0 ? a / b : null);
const median = (xs) => {
  const v = xs.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const avg = (xs) => {
  const v = xs.filter((x) => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** 게시물 하나의 지표 · 비율. 지표가 없는 것(스토리 · 모의 · 아직 안 모음)은 null */
function postStats(d, ch = "instagram") {
  const p = d.posts && d.posts[ch];
  if (!p || p.status !== "PUBLISHED" || p.mock || !p.publishedAt) return null;
  const ins = d.insights && d.insights[ch];
  if (!ins || !(ins.metrics || []).length) return null;
  const m = Object.fromEntries(ins.metrics.map((x) => [x.metric, x.value]));
  if (!Number.isFinite(m.views) && !Number.isFinite(m.reach)) return null;
  const kind = (d.render && d.render.kind) || "image";
  const dur = d.render && d.render.meta && Number(d.render.meta.durationSec || d.render.meta.duration);
  const watch = Number.isFinite(m.ig_reels_avg_watch_time) ? m.ig_reels_avg_watch_time / 1000 : null;
  const reach = m.reach || 0;
  const r = {
    reachPerView: div(m.reach, m.views),
    likeRate: div(m.likes, reach),
    shareRate: div(m.shares, reach),
    saveRate: div(m.saved, reach),
    profileRate: div(m.profile_visits, reach),
    followRate: Number.isFinite(m.follows) && m.profile_visits > 0 ? m.follows / m.profile_visits : null,
    avgWatchSec: watch,
    watchRatio: watch != null && dur > 0 ? watch / dur : null,
  };
  return {
    id: d.id,
    day: seoulDay(Date.parse(p.publishedAt)),
    publishedAt: p.publishedAt,
    kind,
    source: d.source ? d.source.sourceType : null,
    game: d.source && ["game", "new-game", "spotlight"].includes(d.source.sourceType) ? d.source.sourceId : null,
    type: (d.strategy && d.strategy.type) || null,
    title: (d.render && d.render.meta && d.render.meta.title) || d.id,
    durationSec: dur || null,
    teaser: !!(d.render && d.render.meta && d.render.meta.teaser),
    m,
    r,
    sample: reach < MIN_REACH, // 표본 부족
  };
}

/** 같은 형식(릴스 · 이미지 …)끼리 견주어 강점 태그. 표본 부족은 ["표본 부족"] */
function classify(list) {
  const ok = list.filter((s) => !s.sample);
  const byKind = {};
  for (const s of ok) (byKind[s.kind] = byKind[s.kind] || []).push(s);
  const med = Object.fromEntries(Object.entries(byKind).map(([k, xs]) => [k, { reach: median(xs.map((x) => x.m.reach)) }]));
  const allReach = median(ok.map((x) => x.m.reach));
  for (const s of list) {
    if (s.sample) {
      s.tags = ["표본 부족"];
      continue;
    }
    const t = [];
    // 도달: 전체 중앙값의 1.5배 이상 (형식이 다르면 도달 차이가 커서 전체와 견줌)
    if (ok.length >= 3 && s.m.reach >= 1.5 * allReach) t.push("도달 우수");
    if (s.r.watchRatio != null && s.r.watchRatio >= 0.4) t.push("시청 유지 우수");
    if (s.m.shares >= 2 && s.r.shareRate >= 0.01) t.push("공유 우수");
    if (s.m.saved >= 2 && s.r.saveRate >= 0.01) t.push("저장 우수");
    if (s.m.profile_visits >= 2 && s.r.profileRate >= 0.02) t.push("프로필 방문 우수");
    if (s.m.follows >= 1 && s.r.followRate >= 0.1) t.push("팔로우 전환 우수");
    s.tags = t.length ? t : ["개선 필요"];
    s.median = med[s.kind];
  }
  return list;
}

/** 최근 30일 → 다음 실험 제안 [{ key, text, evidence }]. 숫자가 모자라면 "표본 부족" 제안으로 남김 */
function suggest(list, account) {
  const out = [];
  const ok = list.filter((s) => !s.sample);
  const reels = list.filter((s) => s.kind === "reel");
  const still = list.filter((s) => s.kind !== "reel");

  // 1. 형식별 도달 — 새 사람에게 닿는 형식
  if (reels.length && still.length) {
    const rr = avg(reels.map((s) => s.m.reach));
    const sr = avg(still.map((s) => s.m.reach));
    if (rr > 0 && sr >= 0 && rr >= 3 * Math.max(1, sr)) {
      out.push({ key: "more-reels", text: `릴스 비중 늘리기 — 릴스 평균 도달 ${Math.round(rr)} vs 이미지 · 캐러셀 ${Math.round(sr)}. 새 사람에게 닿는 건 릴스뿐이에요.`, evidence: { reelReach: rr, stillReach: sr, reels: reels.length, still: still.length } });
    }
  }

  // 2. 시청 유지 — 영상 길이 대비 평균 시청
  const wr = reels.filter((s) => s.r.watchRatio != null);
  if (wr.length) {
    const a = avg(wr.map((s) => s.r.watchRatio));
    const best = wr.slice().sort((x, y) => y.r.watchRatio - x.r.watchRatio)[0];
    if (a < 0.35) {
      out.push({ key: "hook-first-scene", text: `영상 첫 장면 · 편집 구조 개선 — 평균 시청이 길이의 ${pct(a)} (${wr.length}개). 가장 오래 본 것: ${best.title} ${best.r.avgWatchSec.toFixed(1)}초. 첫 2초에 가장 극적인 장면을 두는 실험.`, evidence: { avgWatchRatio: a, n: wr.length, best: best.id } });
    }
  }

  // 2-1. 도입부 실험: 결정적 장면 먼저(teaser) vs 처음부터 순서대로
  const on = wr.filter((s) => s.teaser);
  const off = wr.filter((s) => !s.teaser);
  if (on.length >= 3 && off.length >= 3) {
    const [a, b] = [avg(on.map((s) => s.r.avgWatchSec)), avg(off.map((s) => s.r.avgWatchSec))];
    out.push({ key: "teaser-result", text: `도입부 실험 — 결정적 장면 먼저 평균 시청 ${a.toFixed(1)}초 (${on.length}개) vs 예전 방식 ${b.toFixed(1)}초 (${off.length}개). ${a > b ? "새 도입부가 더 오래 봄." : "효과가 안 보임 — 도입부를 다시 바꿔 볼 것."}`, evidence: { teaser: a, plain: b, n: [on.length, off.length] } });
  }

  // 3. 콘텐츠 유형별 반응 (공유 + 저장 비율) — 유형이 기록된 표본이 2개 이상인 유형이 둘 이상일 때만
  const byType = {};
  for (const s of ok) if (s.type) (byType[s.type] = byType[s.type] || []).push(s);
  const typed = Object.entries(byType).filter(([, xs]) => xs.length >= 2);
  if (typed.length >= 2) {
    const score = typed.map(([t, xs]) => [t, avg(xs.map((s) => (s.r.shareRate || 0) + (s.r.saveRate || 0))), xs.length]).sort((a, b) => b[1] - a[1]);
    const [top, low] = [score[0], score[score.length - 1]];
    if (top[1] > 0 && top[1] >= 1.5 * low[1]) out.push({ key: `type-${top[0]}`, text: `${TYPE_KO[top[0]] || top[0]} 비중 확대 검토 — 공유+저장 비율 ${pct(top[1])} (${top[2]}개) vs ${TYPE_KO[low[0]] || low[0]} ${pct(low[1])} (${low[2]}개).`, evidence: { byType: score } });
  } else {
    out.push({ key: "type-sample", text: `유형별 비교는 표본 부족 — 도달 ${MIN_REACH} 이상이면서 유형이 기록된 게시물이 유형마다 2개 이상 필요해요 (지금 ${Object.entries(byType).map(([t, xs]) => `${TYPE_KO[t] || t} ${xs.length}`).join(", ") || "0"}).`, evidence: { byType: Object.fromEntries(Object.entries(byType).map(([t, xs]) => [t, xs.length])) } });
  }

  // 4. 프로필 방문은 있는데 팔로우가 적으면 → 프로필 · CTA
  // 팔로우: 계정 지표에 없으면 팔로워 수 기록(followers:*)의 30일 변화로 — 둘 다 없으면 판단 안 함
  const visits = account && Number.isFinite(account.profile_views) ? account.profile_views : list.reduce((a, s) => a + (s.m.profile_visits || 0), 0);
  const follows = account && Number.isFinite(account.follows) ? account.follows : account && Number.isFinite(account.followerGain) ? Math.max(0, account.followerGain) : null;
  if (visits >= 10 && follows != null && follows / visits < 0.1) {
    out.push({ key: "profile-cta", text: `프로필 · 행동 유도 문구 개선 — 30일 프로필 방문 ${visits}회에 팔로우 ${follows}명 (${pct(follows / visits)}).`, evidence: { visits, follows } });
  }

  // 5. 성과 좋은 게임 → 다른 장면 후속 (단, '이미 게시한 게임은 다시 안 고름' 규칙 때문에 관리자 결정 필요)
  const goodReel = ok.filter((s) => s.kind === "reel" && s.game).sort((a, b) => (b.r.watchRatio || 0) - (a.r.watchRatio || 0))[0];
  if (goodReel && goodReel.r.watchRatio != null && wr.length >= 2 && goodReel.r.watchRatio >= 1.3 * avg(wr.map((s) => s.r.watchRatio))) {
    out.push({ key: `follow-up-${goodReel.game}`, text: `${goodReel.title}: 시청 유지가 다른 릴스보다 높음 (${pct(goodReel.r.watchRatio)}) — 같은 게임 다른 장면 후속을 검토. 지금은 '이미 올린 게임 제외' 규칙 때문에 자동으로 만들지 않아요(관리자 결정).`, evidence: { id: goodReel.id, game: goodReel.game } });
  }

  // 6. 같은 게임을 여러 번 올렸는데 도달이 줄면 → 소재 다양화
  const byGame = {};
  for (const s of ok) if (s.game) (byGame[s.game] = byGame[s.game] || []).push(s);
  for (const [g, xs] of Object.entries(byGame)) {
    if (xs.length < 2) continue;
    const sorted = xs.slice().sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
    const first = sorted[0].m.reach;
    const lastR = sorted[sorted.length - 1].m.reach;
    if (lastR < 0.7 * first) out.push({ key: `diversify-${g}`, text: `${g}: 반복 게시에서 도달이 ${first} → ${lastR} 로 줄어듦 — 소재 다양화.`, evidence: { game: g, reach: sorted.map((s) => s.m.reach) } });
  }
  return out;
}

/** 서울 날짜 범위의 계정 하루 지표 합 (account:{ch}:{날짜}) */
async function accountTotals(store, ch, days) {
  const docs = await store.mget(days.map((d) => `account:${ch}:${d}`));
  const sum = {};
  let n = 0;
  for (const doc of docs.map(store.parse)) {
    if (!doc || !doc.metrics) continue;
    n += 1;
    for (const m of doc.metrics) {
      // follows_and_unfollows 는 { follows, unfollows } 같은 묶음으로 올 수 있어 팔로우만 꺼냄
      if (m.value && typeof m.value === "object") sum.follows = (sum.follows || 0) + Number(m.value.follows ?? m.value.follower ?? 0);
      else if (Number.isFinite(m.value)) sum[m.metric] = (sum[m.metric] || 0) + m.value;
    }
  }
  return n ? { ...sum, days: n } : null;
}

/** 최근 30일 분석 → report:analysis 저장 · 반환 */
async function analyze(ctx, now = Date.now(), { save = true } = {}) {
  const { store } = ctx;
  const since = now - WINDOW_DAYS * DAY;
  const list = (await store.listContents(300))
    .map((d) => postStats(d))
    .filter((s) => s && Date.parse(s.publishedAt) >= since && Date.parse(s.publishedAt) < now);
  classify(list);
  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => seoulDay(now - (i + 1) * DAY));
  const account = await accountTotals(store, "instagram", days).catch(() => null);
  const fol = (await store.mget(days.map((d) => `followers:instagram:${d}`))).map(store.parse).filter(Boolean); // 최근 → 예전 순
  if (account && fol.length >= 2) account.followerGain = fol[0].n - fol[fol.length - 1].n;
  const suggestions = suggest(list, account);
  const tagCount = Object.fromEntries([...TAGS, "표본 부족"].map((t) => [t, list.filter((s) => s.tags.includes(t)).length]));
  const report = {
    at: new Date(now).toISOString(),
    window: { from: seoulDay(since), to: seoulDay(now - 1), days: WINDOW_DAYS },
    minReach: MIN_REACH,
    posts: list,
    tagCount,
    account,
    suggestions,
    applied: false, // 제안만 — 설정은 관리자가 바꿈
  };
  if (save) await store.setJson("report:analysis", report, { ex: 60 * 86400 });
  return report;
}

/** 텔레그램 · 콘솔용 짧은 글 */
function analysisText(rep, { max = 4 } = {}) {
  const lines = [`🔎 최근 ${rep.window.days}일 성과 분석 (${rep.window.from.slice(5)}~${rep.window.to.slice(5)}, 실제 게시 ${rep.posts.length}개 · 도달 ${rep.minReach} 미만은 표본 부족 ${rep.tagCount["표본 부족"]}개)`];
  const top = rep.posts.filter((s) => !s.sample).sort((a, b) => b.m.reach - a.m.reach).slice(0, 3);
  for (const s of top) {
    const w = s.r.avgWatchSec != null ? ` · 평균 시청 ${s.r.avgWatchSec.toFixed(1)}초${s.r.watchRatio != null ? ` (${pct(s.r.watchRatio)})` : ""}` : "";
    lines.push(`- ${KIND_KO[s.kind] || s.kind} ${s.title}: 도달 ${s.m.reach} · 좋아요 ${pct(s.r.likeRate)} · 공유 ${pct(s.r.shareRate)} · 저장 ${pct(s.r.saveRate)}${w} → ${s.tags.join(", ")}`);
  }
  if (rep.account) lines.push(`계정 ${rep.account.days}일: 조회 ${rep.account.views ?? "-"} · 도달 ${rep.account.reach ?? "-"} · 프로필 방문 ${rep.account.profile_views ?? "-"} · 링크 ${rep.account.website_clicks ?? rep.account.profile_links_taps ?? "-"}`);
  if (rep.suggestions.length) {
    lines.push("🧪 다음 주 실험 제안 (자동 적용 안 함 — 승인하면 적용):");
    rep.suggestions.slice(0, max).forEach((x, i) => lines.push(`${i + 1}. ${x.text}`));
  }
  return lines.join("\n");
}

module.exports = { analyze, analysisText, postStats, classify, suggest, accountTotals, MIN_REACH, TAGS };
