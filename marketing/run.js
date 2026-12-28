#!/usr/bin/env node
"use strict";
/*
 * 자동 실행 명령 (GitHub Actions · 이 PC 공용)
 *   node marketing/run.js produce [--force] [--slot story|feed] [--type quiz|ranking|…] [--game <id>]
 *        매일 08:00 — 스토리(운세 · 챌린지 · 재활용 돌아가며) + 피드(요일 편성표) → 편집 → 문구 → 검수 → 승인 요청
 *   node marketing/run.js publish                            매일 19:03 — 텔레그램 답 처리 → 기한 지남 · 멈춘 제작 정리 → 승인 + 시각 지난 것만 게시
 *   node marketing/run.js redo                               관리자가 누른 "문구 다시 · 다시 제작" 처리
 *   node marketing/run.js status                             최근 콘텐츠 상태
 *   node marketing/run.js channels                           채널별 연결 상태 (mock · live)
 *   node marketing/run.js weekly [--monday YYYY-MM-DD]       주간 요약 (보통은 publish 가 월요일에 자동으로)
 *   node marketing/run.js tg-webhook [on|off]              텔레그램 버튼을 사이트가 바로 받기 (끄면 하루 한 번 확인 — 신호를 놓침)
 *   node marketing/run.js resend <id>                      승인 요청 메시지 다시 보내기
 *   node marketing/run.js ahead [--days 7]                  앞으로 며칠치 릴스를 미리 만들어 승인 요청 (PC 가 켜질 때 자동)
 *   node marketing/run.js plan                              앞으로 7일 영상 계획 (주제 · 제목 · 도입부 · 검색어)
 *   node marketing/run.js analyze [--save]                   최근 30일 성과 분석 · 다음 실험 제안 (보기만, 설정은 안 바꿈)
 *   node marketing/run.js ig-connect | threads-connect       토큰 연결 (IG_NEW_TOKEN · THREADS_NEW_TOKEN 환경 변수로)
 * 필요한 환경 변수: UPSTASH_REDIS_REST_URL · UPSTASH_REDIS_REST_TOKEN (없으면 멈춤)
 *   선택: TG_BOT_TOKEN · TG_ADMIN_CHAT_ID (없으면 콘솔 알림) · BLOB_READ_WRITE_TOKEN · LLM_API_KEY · CHANNEL_MODE_*
 * 공개 저장소라 Actions 로그는 누구나 본다 → 문구 · 미디어 주소 · 토큰은 찍지 않는다.
 */
const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("./core/env");
loadEnvFile(path.join(__dirname, ".env.local"));

const { createStore } = require("./core/store");
const { createRegistry } = require("./core/registry");
const { createLogger } = require("./core/logger");
const { loadSettings, seoulDay } = require("./core/settings");
const { createApproval } = require("./core/approval");
const { produce, runQueued } = require("./core/pipeline");
const { publishDue } = require("./core/publisher");
const { writeSnapshot } = require("./core/snapshot");
const insights = require("./core/insights");
const { KO } = require("./core/state");
const { registerChannels } = require("./channels");
const { createCopywriter } = require("./copy/copywriter");
const { createTelegram, consoleNotifier } = require("./approval/telegram");

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);

async function setup() {
  const store = createStore();
  const settings = await loadSettings(store);
  const registry = createRegistry();
  const modes = registerChannels(registry, process.env, { store });
  const logger = createLogger(store);
  for (const s of ["game", "new-game", "quiz", "ranking", "fortune", "challenge", "recycle", "spotlight"]) registry.register("source", s, require(`./sources/${s}`));
  registry.register("renderer", "image", require("./renderers/image"));
  registry.register("copywriter", "default", createCopywriter({ store, profileTags: (id) => (require("./renderers/reel/record").loadProfile(id).hashtags || []) }));
  // 공개 주소 저장소: 기본 GitHub 릴리스 (2026-12-10). MKT_MEDIA=local 이면 이 PC 파일을 인스타에 직접 올림
  const media = require("./media").createMedia();
  if (media) registry.register("media", "default", media);
  const approval = createApproval({ store, settings, registry });
  let telegram = null;
  if (process.env.TG_BOT_TOKEN && process.env.TG_ADMIN_CHAT_ID) {
    telegram = createTelegram({ store, approval, settings, token: process.env.TG_BOT_TOKEN, chatId: process.env.TG_ADMIN_CHAT_ID, logger });
    registry.register("notifier", "default", telegram.notifier);
  } else registry.register("notifier", "default", consoleNotifier);
  const ctx = { store, registry, settings, logger };
  console.log(`채널 ${Object.entries(modes).map(([k, v]) => `${k}:${v}`).join(" ")} · 텔레그램 ${telegram ? "연결" : "미연결"} · 미디어 ${media ? require("./media").mediaMode() : "이 PC"} · 문구 ${process.env.LLM_API_KEY ? "AI" : "틀"}`);
  return { ctx, store, settings, registry, telegram, approval };
}

function output(key, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

const brief = (d) => `${d.id} ${KO[d.status] || d.status}${d.failure ? ` [${d.failure.stage}] ${d.failure.reason}` : ""}`;

// 게임 영상이 검수에서 떨어지면(화면이 거의 안 움직이는 게임 등) 그 게임은 planner 가 7일 빼므로 다시 계획해 다른 게임으로 — 최대 3번
// 녹화본 재고가 없어 만들기 실패한 것(RENDERING)도 같은 실행 안에서 다른 게임으로 (2026-12-17: 10초 맞추기 · 알까기로 피드가 이틀 비었다)
const qcFailedGame = (p, doc) => p.sourceType === "game" && doc.status === "FAILED" && doc.failure && ["QC", "RENDERING"].includes(doc.failure.stage);
const QC_TRIES = 3;

/** 한 자리(story · feed) 만들기: 후보를 앞에서부터, 자료가 모자라 취소되면(NO_DATA) 다음 후보 */
async function produceSlot(ctx, slot) {
  const { planSlot, produceGate, TYPES } = require("./core/planner");
  const { store, settings } = ctx;
  const gate = produceGate(await store.listContents(100), settings, seoulDay(), slot);
  if (!gate.ok && !argv.includes("--force")) return { slot, skipped: gate.reason };
  const type = opt("--type");
  if (type && !TYPES[type]) throw new Error(`유형은 ${Object.keys(TYPES).join(" · ")} 중 하나입니다.`);
  const game = opt("--game");
  if (game && !/^[\w-]{1,60}$/.test(game)) throw new Error("게임 id 형식이 올바르지 않습니다.");
  const skipped = [];
  tries: for (let n = 0; n < QC_TRIES; n++) {
    const { plans, ranked } = await planSlot(ctx, slot, type ? { types: [type] } : {});
    if (ranked.length) console.log(`게임 순위: ${ranked.map((g) => `${g.id}(${g.eligible ? g.score : "제외"})`).join(" ")}`);
    if (game && slot === "feed") {
      // 관리자 지정 게임: --clip 이미 녹화한 원본 · --copy 관리자가 쓴 문구 JSON ({ instagram: { caption, hashtags } })
      const clip = opt("--clip");
      const copyFile = opt("--copy");
      plans.unshift({ slot: "feed", kind: "reel", sourceType: "game", sourceId: game, renderer: "reel", channels: settings.channels, reason: `관리자 지정: ${game}`, ...(clip ? { clipFile: path.resolve(clip) } : {}), ...(copyFile ? { copyOverride: JSON.parse(fs.readFileSync(copyFile, "utf8")) } : {}) });
    }
    for (const p of plans) {
      const doc = await produce(ctx, p);
      if (doc.status === "CANCELLED" && doc.skipped) {
        skipped.push(`${p.sourceType}: ${doc.skipped}`);
        continue;
      }
      if (!game && n < QC_TRIES - 1 && qcFailedGame(p, doc)) {
        skipped.push(`${p.sourceId}: 검수 실패`);
        continue tries;
      }
      return { slot, doc, skipped };
    }
    break;
  }
  return { slot, skipped: skipped.length ? skipped.join(" / ") : "만들 수 있는 후보가 없습니다" };
}

/** 내일부터 days 일 중 빈 날의 릴스를 미리 만든다 — 이미지 · 퀴즈와 스토리는 그날 만든다. 하나마다 잠금 (PC 를 중간에 꺼도 오래 안 막힘) */
async function produceAhead(ctx, days) {
  const { planSlot, emptyDays } = require("./core/planner");
  const { store } = ctx;
  const results = [];
  for (const day of emptyDays(await store.listContents(200), Date.now(), days)) {
    let made = null;
    for (let n = 0; n < QC_TRIES && !made; n++) {
      made = await store.withLock("produce", 900, async () => {
        if (!emptyDays(await store.listContents(200), Date.now(), days).includes(day)) return { day, skipped: "그사이 채워짐" };
        const p = (await planSlot(ctx, "feed", { types: ["reel"] })).plans[0];
        if (!p) return { day, skipped: "쓸 수 있는 녹화본이 없습니다", stop: true };
        const doc = await produce(ctx, { ...p, forDay: day, reason: `${p.reason} (${day} 것 미리)` });
        return qcFailedGame(p, doc) && n < QC_TRIES - 1 ? null : { day, doc };
      });
    }
    results.push(made);
    console.log(`미리 ${day}: ${made.doc ? brief(made.doc) : `건너뜀 (${made.skipped})`}`);
    if (made.stop) break;
  }
  return results;
}

/** 텔레그램 버튼을 누르는 즉시 사이트가 받게 (켜기 · 끄기 · 상태) */
async function runTgWebhook() {
  const { telegram } = await setup();
  if (!telegram) throw new Error("텔레그램이 연결되지 않았습니다.");
  if (argv[1] === "on") await telegram.setWebhook(`${require("./core/links").SITE}/api/mkt-admin`);
  if (argv[1] === "off") await telegram.setWebhook(null);
  const i = await telegram.webhookInfo();
  console.log(`웹훅 ${i.url ? "켜짐" : "꺼짐"} · 밀린 신호 ${i.pending_update_count}${i.last_error_message ? ` · 마지막 오류 ${new Date(i.last_error_date * 1000).toISOString()} ${i.last_error_message}` : ""}`);
}

/** 승인 요청 메시지 다시 보내기 (전송이 끊겼을 때) */
async function runResend() {
  const { ctx, store } = await setup();
  const doc = await store.getContent(argv[1] || "");
  if (!doc || doc.status !== "READY_FOR_APPROVAL") throw new Error("승인 대기 중인 콘텐츠 id 를 주세요.");
  await ctx.registry.get("notifier", "default").notify("ready", doc);
  console.log(`다시 보냄: ${brief(doc)}`);
}

/** PC 가 켜질 때: 앞으로 7일(--days N) 피드를 채워 둔다 */
async function runAhead() {
  process.env.MKT_RUNNER = "actions"; // 이 PC 에서도 새로 녹화하지 않고 쌓아 둔 녹화본으로 (빠름)
  const days = Number(opt("--days") || 7);
  if (!(Number.isInteger(days) && days >= 1 && days <= 14)) throw new Error("--days 는 1~14 입니다.");
  const { ctx, store } = await setup();
  ctx.registry.register("renderer", "reel", require("./renderers/reel"));
  const job = await store.jobStart("ahead");
  try {
    const r = await produceAhead(ctx, days);
    if (!r.length) console.log(`앞으로 ${days}일 피드가 다 차 있습니다.`);
    await store.jobEnd(job, { status: "DONE", result: r.map((x) => `${x.day}: ${x.doc ? x.doc.id : x.skipped}`).join(" · ") });
  } catch (e) {
    await store.jobEnd(job, { status: "FAILED", error: e.message });
    throw e;
  }
}

async function runProduce() {
  const { ctx, store } = await setup();
  ctx.registry.register("renderer", "reel", require("./renderers/reel"));
  const job = await store.jobStart("produce");
  const only = opt("--slot");
  const slots = ["story", "feed"].filter((s) => !only || s === only); // 스토리(08:30 게시)를 먼저 — 빨리 끝남
  const results = [];
  try {
    await store.withLock("produce", 3600, async () => {
      for (const slot of slots) results.push(await produceSlot(ctx, slot));
    });
  } catch (e) {
    await store.jobEnd(job, { status: "FAILED", error: e.message });
    throw e;
  }
  const failed = results.some((r) => r.doc && r.doc.status === "FAILED");
  await store.jobEnd(job, { status: failed ? "FAILED" : "DONE", result: results.map((r) => `${r.slot}: ${r.doc ? r.doc.id : `건너뜀 (${r.skipped})`}`).join(" · ") });
  for (const r of results) console.log(`${r.slot === "story" ? "스토리" : "피드"} ${r.doc ? `제작: ${brief(r.doc)}${r.skipped && r.skipped.length ? ` (앞 후보 건너뜀: ${r.skipped.join(" / ")})` : ""}` : `건너뜀: ${r.skipped}`}`);
  if (failed) process.exitCode = 1;
}

async function runPublish() {
  const { ctx, store, telegram } = await setup();
  const job = await store.jobStart("publish");
  if (telegram) {
    // 텔레그램이 잠깐 안 닿아도(fetch failed · Bad Gateway) 게시는 계속 — 누른 버튼은 텔레그램에 24시간 남아 다음 실행이 받는다
    const tg = await telegram.processUpdates().catch(async (e) => {
      await ctx.logger.warn(`텔레그램 확인 실패 (다음 실행에서 다시): ${e.message}`);
      return { error: e.message };
    });
    console.log(`텔레그램: ${JSON.stringify(tg)}`);
  }
  // 하루 한 번: 인스타 토큰 만료 확인 · 7일 전부터 갱신 (실패하면 텔레그램)
  if (await store.setJson(`ig:checked:${seoulDay()}`, 1, { nx: true, ex: 2 * 86400 })) {
    const { refreshInstagram } = require("./channels/instagram");
    const notify = (event, extra) => ctx.registry.get("notifier", "default").notify(event, { id: "instagram" }, extra);
    console.log(`인스타 토큰: ${JSON.stringify(await refreshInstagram(store, { notify }))}`);
    if ((await store.getJson("channel:threads")) !== null) console.log(`Threads 토큰: ${JSON.stringify(await require("./channels/threads").refreshThreads(store, { notify }))}`);
    console.log(`팔로워: ${JSON.stringify(await insights.recordFollowers(ctx))}`);
    console.log(`계정 지표(그제 · 어제): ${JSON.stringify(await insights.recordAccount(ctx))}`);
    console.log(`오래된 미디어 정리: ${JSON.stringify(await require("./core/cleanup").cleanupMedia(ctx, Date.now(), { contentDays: 1, clipUsedDays: 1 }).catch((e) => ({ error: e.message })))}`);
    if (process.env.MKT_MEDIA === "local") {
      try {
        console.log(`이 PC 오래된 파일 정리: ${JSON.stringify(require("./core/cleanup").cleanupLocal(path.join(__dirname, "out")))}`);
      } catch (e) {
        console.log(`이 PC 파일 정리 실패: ${e.message}`);
      }
    }
  }
  const r = await publishDue(ctx);
  // 성과: 게시 1 · 3 · 7일 뒤 지표 (실제 게시만), 월요일엔 지난주 요약을 텔레그램으로
  console.log(`지표 수집: ${JSON.stringify(await insights.collectInsights(ctx).catch((e) => ({ error: e.message })))}`);
  const weekly = await insights.weeklyReport(ctx).catch((e) => console.log(`주간 요약 실패: ${e.message}`));
  if (weekly) await ctx.registry.get("notifier", "default").notify("weekly", { id: "weekly" }, { text: weekly.text }).catch(() => {});
  await writeSnapshot(ctx).catch((e) => console.log(`관리자 화면 자료 저장 실패: ${e.message}`));
  await store.jobEnd(job, { result: r });
  console.log(`게시: ${JSON.stringify(r)}`);
  const queued = (await store.listContents(100)).filter((d) => d.redo).length;
  output("redo", queued ? "true" : "false");
  if (queued) console.log(`다시 만들기 대기 ${queued}개`);
  if (r.failed && r.failed.length) process.exitCode = 1; // GitHub 가 실패 메일을 보낸다 (텔레그램 알림과 별도)
}

async function runRedo() {
  const { ctx, store } = await setup();
  ctx.registry.register("renderer", "reel", require("./renderers/reel"));
  const out = await store.withLock("produce", 3600, () => runQueued(ctx));
  for (const d of out) console.log(`다시 만들기: ${brief(d)}`);
}

async function runStatus() {
  const { store } = await setup();
  for (const d of await store.listContents(20)) console.log(brief(d));
}

/** 인스타 계정 연결: 토큰은 명령 인자가 아니라 환경 변수 IG_NEW_TOKEN 으로 (프로세스 목록 · 로그에 안 남게) */
async function runIgConnect() {
  const { store } = await setup();
  const { connectInstagram } = require("./channels/instagram");
  // 통합 로그인(시스템 사용자) 토큰이면 인스타 계정 id 도: --ig-user <숫자> 또는 IG_USER_ID
  const igUserId = opt("--ig-user") || process.env.IG_USER_ID;
  const r = await connectInstagram(store, process.env.IG_NEW_TOKEN, igUserId ? { igUserId } : {});
  console.log(`연결됨: @${r.username} (${r.accountType}) · ${r.neverExpires ? `만료 없음 (통합 로그인 · 시스템 사용자 ${r.systemUser || ""})` : `만료 ${r.expiresAt.slice(0, 10)}${r.expiresEstimated ? " (60일 추정)" : ""}`}`);
}

async function runIgStatus() {
  const { store, ctx } = await setup();
  const { instagramStatus } = require("./channels/instagram");
  console.log(JSON.stringify(await instagramStatus(store)));
  console.log(JSON.stringify(await ctx.registry.get("channel", "instagram").health()));
}

/** Threads 연결: 장기 토큰을 환경 변수 THREADS_NEW_TOKEN 으로 */
async function runThreadsConnect() {
  const { store } = await setup();
  const r = await require("./channels/threads").connectThreads(store, process.env.THREADS_NEW_TOKEN);
  console.log(`Threads 연결됨: @${r.username} · 만료 ${r.expiresAt.slice(0, 10)} (60일 추정)`);
}

/** 최근 30일 성과 분석 — 화면에만. --save 면 report:analysis 에도 저장 (제안은 자동 적용 안 함) */
async function runAnalyze() {
  const { ctx } = await setup();
  const rep = await require("./core/analysis").analyze(ctx, Date.now(), { save: argv.includes("--save") });
  console.log(require("./core/analysis").analysisText(rep, { max: 9 }));
}

/** 주간 요약 직접 보내기: --monday YYYY-MM-DD (그 월요일 기준 지난주). 이미 보낸 주는 저장된 요약만 보여 줌 */
async function runWeekly() {
  const { ctx, store } = await setup();
  const day = opt("--monday");
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("--monday 는 YYYY-MM-DD 입니다.");
  const r = await insights.weeklyReport(ctx, day ? Date.parse(`${day}T09:00:00+09:00`) : Date.now());
  if (!r) {
    console.log(`보내지 않음 (월요일이 아니거나 이미 보낸 주). 저장된 요약: ${JSON.stringify(await store.getJson("report:weekly"))}`);
    return;
  }
  await ctx.registry.get("notifier", "default").notify("weekly", { id: "weekly" }, { text: r.text });
  console.log(`보냄 (${r.week}):\n${r.text}`);
}

/** 관리자가 이 PC 에서 승인: approve <콘텐츠 id> --version N [--at ISO] [--by 이름] (텔레그램 · 웹과 같은 규칙) */
async function runApprove() {
  const { approval } = await setup();
  const id = argv[1];
  const version = Number(opt("--version"));
  if (!id || !Number.isInteger(version)) throw new Error("approve <콘텐츠 id> --version <보고 승인한 버전> [--at ISO]");
  const d = await approval.approve(id, { version, by: opt("--by") || "admin", via: "cli", ...(opt("--at") ? { scheduledAt: opt("--at") } : {}) });
  console.log(`승인: ${brief(d)} · 게시 예정 ${d.scheduledAt} · 채널 ${d.channels.join(", ")}`);
}

/** 모든 채널 상태 (연결 · 토큰 · 모드) */
async function runChannels() {
  const { ctx } = await setup();
  for (const name of ctx.registry.names("channel")) console.log(`${name}: ${JSON.stringify(await ctx.registry.get("channel", name).health())}`);
}

/** 앞으로 7일 영상 계획 보기 */
async function runPlan() {
  const { upcoming, upcomingText } = require("./core/planner");
  const { createStore } = require("./core/store");
  const { loadSettings } = require("./core/settings");
  const store = createStore();
  console.log(upcomingText(await upcoming({ store, settings: await loadSettings(store) })));
}

const COMMANDS = { plan: runPlan, resend: runResend, "tg-webhook": runTgWebhook, ahead: runAhead, approve: runApprove, weekly: runWeekly, analyze: runAnalyze, "threads-connect": runThreadsConnect, channels: runChannels, produce: runProduce, publish: runPublish, redo: runRedo, status: runStatus, "ig-connect": runIgConnect, "ig-status": runIgStatus };
if (!COMMANDS[cmd]) {
  console.error(`명령: ${Object.keys(COMMANDS).join(" | ")}`);
  process.exit(2);
}
COMMANDS[cmd]().catch((e) => {
  console.error(`실패: ${e.message}`);
  process.exit(1);
});
