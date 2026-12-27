"use strict";
/* PHASE 5 — 텔레그램 승인 (가짜 텔레그램 서버로): 승인 · 반려 · 문구 수정 후 재승인 · 승인 없으면 게시 안 됨 · 중복 · 72시간 만료 · 허용 안 된 대화방 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { makeCtx, PLAN } = require("./helpers");
const { produce, runQueued } = require("../core/pipeline");
const { publishDue } = require("../core/publisher");
const { createTelegram } = require("../approval/telegram");

const ADMIN = 5551234;
const H = 3600 * 1000;

function fakeTelegram() {
  const calls = [];
  const updates = [];
  let mid = 100;
  let uid = 1;
  async function fetchImpl(url, init) {
    const method = url.split("/").pop();
    let params = {};
    if (init.body instanceof FormData) for (const [k, v] of init.body.entries()) params[k] = typeof v === "string" ? v : "[파일]";
    else params = JSON.parse(init.body);
    let result = true;
    if (method === "getUpdates") {
      // 진짜처럼: offset 을 주면 그보다 작은 번호는 확인된 것으로 지워짐
      if (params.offset) for (let i = updates.length - 1; i >= 0; i--) if (updates[i].update_id < params.offset) updates.splice(i, 1);
      result = updates.slice(0, params.limit || 100);
    }
    if (method === "sendMessage" || method === "sendVideo") result = { message_id: ++mid, chat: { id: Number(params.chat_id) } };
    calls.push({ method, params, result });
    return { ok: true, status: 200, json: async () => ({ ok: true, result }) };
  }
  const press = (data, { chat = ADMIN, messageId = 1 } = {}) => {
    const id = uid++;
    updates.push({ update_id: id, callback_query: { id: `cq-${id}`, from: { id: 1, username: "admin" }, data, message: { message_id: messageId, chat: { id: chat } } } });
    return `cq-${id}`;
  };
  const repeat = (cqId) => {
    const u = updates.find((x) => x.callback_query && x.callback_query.id === cqId);
    updates.push({ ...u, update_id: uid++ });
  };
  const reply = (text, toMessageId, { chat = ADMIN } = {}) => updates.push({ update_id: uid++, message: { message_id: ++mid, chat: { id: chat }, from: { id: 1, username: "admin" }, text, reply_to_message: { message_id: toMessageId } } });
  const approvals = () => calls.filter((c) => c.method === "sendMessage" && c.params.reply_markup && c.params.reply_markup.inline_keyboard && c.params.reply_markup.inline_keyboard.length);
  const lastApproval = () => approvals().pop();
  const button = (msg, prefix) => msg.params.reply_markup.inline_keyboard.flat().find((b) => b.callback_data.startsWith(prefix)).callback_data;
  const texts = () => calls.filter((c) => c.method === "sendMessage").map((c) => c.params.text);
  const resetIds = (n) => (uid = n); // 업데이트가 며칠 없으면 텔레그램이 번호를 새로 매김
  return { fetchImpl, calls, press, repeat, reply, approvals, lastApproval, button, texts, resetIds, updates };
}

function setup(opts) {
  const base = makeCtx(opts);
  const tg = fakeTelegram();
  const telegram = createTelegram({ store: base.store, approval: base.approval, settings: base.settings, token: "123:TEST-TOKEN", chatId: ADMIN, fetchImpl: tg.fetchImpl, logger: base.ctx.logger, now: base.clock.now });
  base.registry.register("notifier", "default", telegram.notifier);
  return { ...base, tg, telegram };
}

test("업데이트 번호가 낮은 값부터 새로 매겨져도 승인 버튼을 놓치지 않음 (2026-12-04 실제 사고)", async () => {
  const { ctx, tg, telegram, store } = setup();
  const doc = await produce(ctx, PLAN);
  tg.resetIds(900);
  tg.reply("안녕", 1);
  await telegram.processUpdates();
  assert.equal(tg.updates.length, 0, "처리한 것은 확인되어 사라짐");
  tg.resetIds(5); // 예전보다 작은 번호
  tg.press(tg.button(tg.lastApproval(), "ok|"));
  assert.equal((await telegram.processUpdates()).callbacks, 1);
  assert.equal((await store.getContent(doc.id)).status, "SCHEDULED");
});

test("승인 요청: 영상 + 문구 + 예정 시각 + 검수 + UTM + 버튼 (버튼 데이터 64바이트 이하)", async () => {
  const { ctx, tg } = setup();
  const doc = await produce(ctx, PLAN);
  assert.equal(doc.status, "READY_FOR_APPROVAL");
  const video = tg.calls.find((c) => c.method === "sendVideo");
  assert.ok(video && video.params.video === "[파일]" && String(video.params.chat_id) === String(ADMIN));
  const m = tg.lastApproval();
  assert.match(m.params.text, /승인 요청/);
  assert.match(m.params.text, /게시 예정: 11-09 19:00 \(서울\)/);
  assert.match(m.params.text, /검수: 통과/);
  assert.match(m.params.text, /utm_source=instagram/);
  const data = m.params.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
  assert.ok(data.length >= 9);
  for (const d of data) assert.ok(Buffer.byteLength(d) <= 64, d);
});

test("승인 버튼 → 예약 · 같은 버튼 두 번 → 한 번만 · 다른 대화방 → 무시 · 시각이 지나면 Mock 게시 + 완료 알림", async () => {
  const { ctx, tg, telegram, store, clock, instagram } = setup();
  const doc = await produce(ctx, PLAN);
  await publishDue(ctx);
  assert.equal(instagram.published, 0, "승인 전에는 게시 안 함");
  const ok = tg.button(tg.lastApproval(), "ok|");
  tg.press(ok, { chat: 999 }); // 남의 대화방
  const cq = tg.press(ok);
  tg.repeat(cq); // 같은 버튼이 다시 들어옴
  const r = await telegram.processUpdates();
  assert.deepEqual(r, { callbacks: 1, messages: 0, ignored: 1 });
  let d = await store.getContent(doc.id);
  assert.equal(d.status, "SCHEDULED");
  assert.equal(d.approval.by, "telegram:admin");
  assert.ok(tg.calls.some((c) => c.method === "answerCallbackQuery"));
  assert.deepEqual(await telegram.processUpdates(), { callbacks: 0, messages: 0, ignored: 0 }, "확인(지움) 덕분에 다시 처리 안 함");
  clock.set("2026-11-09T19:20:00+09:00");
  await publishDue(ctx);
  d = await store.getContent(doc.id);
  assert.equal(d.status, "PUBLISHED");
  assert.equal(instagram.published, 1);
  assert.ok(tg.texts().some((t) => /게시 완료/.test(t) && /\(모의\)/.test(t)));
});

test("답장으로 문구 수정 → 버전 2 · 승인 무효 · 새 승인 요청 · 옛 버튼은 거부 · 새 버튼으로 승인", async () => {
  const { ctx, tg, telegram, store } = setup();
  const doc = await produce(ctx, PLAN);
  const first = tg.lastApproval();
  tg.press(tg.button(first, "ok|"));
  await telegram.processUpdates();
  assert.equal((await store.getContent(doc.id)).status, "SCHEDULED");
  tg.reply("새로 쓴 문구예요 🎮\n프로필 링크에서 플레이!\n#오늘의게임 #무료게임 #웹게임 #미니게임 #반응속도", first.result.message_id);
  await telegram.processUpdates();
  let d = await store.getContent(doc.id);
  assert.equal(d.status, "READY_FOR_APPROVAL");
  assert.equal(d.version, 2);
  assert.equal(d.approval, null);
  assert.equal(d.copy.instagram.caption, "새로 쓴 문구예요 🎮\n프로필 링크에서 플레이!");
  assert.deepEqual(d.copy.instagram.hashtags, ["#오늘의게임", "#무료게임", "#웹게임", "#미니게임", "#반응속도"]);
  const second = tg.lastApproval();
  assert.notEqual(second, first);
  tg.press(tg.button(first, "ok|")); // 옛 버전 버튼
  await telegram.processUpdates();
  assert.equal((await store.getContent(doc.id)).status, "READY_FOR_APPROVAL");
  assert.ok(tg.texts().some((t) => /처리 못 함: 그사이 내용이 바뀌었습니다/.test(t)));
  tg.press(tg.button(second, "ok|"));
  await telegram.processUpdates();
  d = await store.getContent(doc.id);
  assert.equal(d.status, "SCHEDULED");
  assert.equal(d.approval.version, 2);
});

test("반려 → 사유를 답장으로 → REJECTED · 게시 안 됨", async () => {
  const { ctx, tg, telegram, store, clock, instagram } = setup();
  const doc = await produce(ctx, PLAN);
  tg.press(tg.button(tg.lastApproval(), "no|"));
  await telegram.processUpdates();
  const ask = tg.calls.filter((c) => c.method === "sendMessage" && c.params.reply_markup && c.params.reply_markup.force_reply).pop();
  assert.ok(ask, "반려 사유를 묻는 답장 창");
  tg.reply("게임 화면이 너무 어두워요", ask.result.message_id);
  await telegram.processUpdates();
  const d = await store.getContent(doc.id);
  assert.equal(d.status, "REJECTED");
  assert.equal(d.rejection.reason, "게임 화면이 너무 어두워요");
  clock.add(48 * H);
  await publishDue(ctx);
  assert.equal(instagram.published, 0);
});

test("게시 취소 · 문구 다시 만들기(작업 서버가 이어서 → 새 승인 요청) · 채널 고르기", async () => {
  const { ctx, tg, telegram, store } = setup();
  const a = await produce(ctx, PLAN);
  tg.press(tg.button(tg.lastApproval(), "x|"));
  await telegram.processUpdates();
  assert.equal((await store.getContent(a.id)).status, "CANCELLED");

  const b = await produce(ctx, PLAN);
  const before = tg.approvals().length;
  tg.press(tg.button(tg.lastApproval(), "cp|"));
  await telegram.processUpdates();
  assert.equal((await store.getContent(b.id)).status, "COPYWRITING");
  await runQueued(ctx);
  assert.equal((await store.getContent(b.id)).status, "READY_FOR_APPROVAL");
  assert.equal(tg.approvals().length, before + 1, "다시 만든 뒤 새 승인 요청");

  tg.press(tg.button(tg.lastApproval(), `ch|${b.id}|`).replace(/\|[a-z]+$/, "|threads"));
  await telegram.processUpdates();
  const d = await store.getContent(b.id);
  assert.deepEqual(d.channels, ["instagram", "threads"]);
  assert.match(tg.lastApproval().params.text, /Threads 문구/);
});

test("승인 대기 72시간이 지나면 EXPIRED + 알림, 게시 안 됨", async () => {
  const { ctx, tg, store, clock, instagram } = setup();
  const doc = await produce(ctx, PLAN);
  clock.add(73 * H);
  await publishDue(ctx);
  assert.equal((await store.getContent(doc.id)).status, "EXPIRED");
  assert.ok(tg.texts().some((t) => /승인 기한\(72시간\)이 지나/.test(t)));
  assert.equal(instagram.published, 0);
});

test("제작 실패는 실패 사유만 알림", async () => {
  const { ctx, tg } = setup({ sameBytes: true });
  await produce(ctx, PLAN);
  const bad = await produce(ctx, PLAN);
  assert.equal(bad.status, "FAILED");
  assert.ok(tg.texts().some((t) => /제작 실패/.test(t) && /같은 파일/.test(t)));
});

test("열쇠 · 대화방 id 가 없거나 틀리면 만들지 않음 · 토큰은 오류 문구에 안 나옴", async () => {
  const { store, approval, settings } = makeCtx();
  assert.throws(() => createTelegram({ store, approval, settings, token: "", chatId: ADMIN }), /TG_BOT_TOKEN/);
  assert.throws(() => createTelegram({ store, approval, settings, token: "1:x", chatId: "abc" }), /숫자/);
  const t = createTelegram({ store, approval, settings, token: "999:SECRET-VALUE", chatId: ADMIN, fetchImpl: async () => { throw new Error("connect ECONNREFUSED https://api.telegram.org/bot999:SECRET-VALUE/getUpdates"); } });
  await assert.rejects(() => t.processUpdates(), (e) => !/SECRET-VALUE/.test(e.message));
});

test("영상 · 썸네일 전송이 끊겨도 승인 버튼은 보낸다 (2026-12-20 실제 사고)", async () => {
  const { ctx, tg, store, approval, settings, clock } = setup();
  const doc = await produce(ctx, PLAN);
  const before = tg.approvals().length;
  let drops = 0;
  const flaky = async (url, init) => {
    if (init.body instanceof FormData) throw new Error("fetch failed");
    if (/승인|버전/.test(init.body) && /inline_keyboard/.test(init.body) && drops++ === 0) throw new Error("fetch failed"); // 버튼도 첫 번은 끊김
    return tg.fetchImpl(url, init);
  };
  const t = createTelegram({ store, approval, settings, token: "123:TEST-TOKEN", chatId: ADMIN, fetchImpl: flaky, logger: ctx.logger, now: clock.now });
  const files = [{ role: "video", path: __filename }, { role: "cover", path: __filename }];
  await t.notifier.notify("ready", { ...doc, render: { ...doc.render, files } });
  assert.equal(tg.approvals().length, before + 1);
  assert.equal(drops, 2);
});

test("웹훅: 누르는 즉시 받아 두고 다음 실행이 처리 (텔레그램은 버튼 신호를 150초만 보관 — 2026-12-27 실제 사고)", async () => {
  const { receive, QUEUE } = require("../approval/webhook");
  const { ctx, tg, telegram, store } = setup();
  const doc = await produce(ctx, PLAN);
  assert.equal((await receive(store, "아무거나", {})).status, 403, "켜기 전에는 아무도 못 넣음");
  await telegram.setWebhook("https://www.todaygame.co.kr/api/mkt-admin");
  const { secret_token: secret } = tg.calls.find((c) => c.method === "setWebhook").params;
  const update = (id, data, chat = ADMIN) => ({ update_id: id, callback_query: { id: `h${id}`, from: { username: "admin" }, data, message: { message_id: 1, chat: { id: chat } } } });
  const ok = tg.button(tg.lastApproval(), "ok|");
  assert.equal((await receive(store, "틀린 비밀값", update(1, ok))).status, 403);
  assert.deepEqual((await receive(store, secret, update(2, ok, 999))).body, {}, "다른 대화방은 넣지 않음");
  assert.deepEqual(await store.run("LRANGE", QUEUE, 0, -1), []);
  const r = await receive(store, secret, update(3, ok));
  assert.equal(r.body.method, "answerCallbackQuery");
  await receive(store, secret, update(3, ok)); // 텔레그램이 같은 것을 다시 보냄
  const polls = tg.calls.filter((c) => c.method === "getUpdates").length;
  assert.equal((await telegram.processUpdates()).callbacks, 1);
  assert.equal(tg.calls.filter((c) => c.method === "getUpdates").length, polls, "웹훅 중에는 getUpdates 를 안 부름");
  assert.equal((await store.getContent(doc.id)).status, "SCHEDULED");
  assert.deepEqual(await store.run("LRANGE", QUEUE, 0, -1), []);
});
