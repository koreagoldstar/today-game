"use strict";
/*
 * 텔레그램 웹훅 받기 (api/mkt-admin.js 가 부른다)
 *  텔레그램 서버는 버튼 신호(callback_query)를 150초만 보관하고 버린다 (tdlib/telegram-bot-api Client.cpp add_update 의 150).
 *  10분마다 도는 Actions 의 getUpdates 로는 대부분 놓친다 (2026-12-23~27 승인이 사라진 원인) → 누르는 즉시 여기서 받아 줄에 넣고, 처리는 Actions 가 한다.
 *  설정: tg:webhook = { hash: 비밀값의 sha256, chat: 관리자 대화방 } — run.js tg-webhook on 이 만든다. 비밀값 원문은 텔레그램에만 있다.
 */
const crypto = require("crypto");

const HEADER = "x-telegram-bot-api-secret-token";
const QUEUE = "tg:queue";
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

/** @returns {{ status: number, body: object }} */
async function receive(store, secret, update) {
  const conf = await store.getJson("tg:webhook");
  if (!conf || !crypto.timingSafeEqual(Buffer.from(sha(secret)), Buffer.from(conf.hash))) return { status: 403, body: { ok: false } };
  const q = update && update.callback_query;
  const m = q ? q.message : update && update.message;
  if (!Number.isInteger(update && update.update_id) || !m || !m.chat || String(m.chat.id) !== conf.chat) return { status: 200, body: {} }; // 다른 대화방 — 200 을 줘야 다시 보내지 않음
  await store.run("LPUSH", QUEUE, JSON.stringify(update)); // 실패하면 오류 → 텔레그램이 다시 보냄
  // 응답 본문으로 바로 답한다 (봇 열쇠를 사이트에 둘 필요 없음)
  return { status: 200, body: q ? { method: "answerCallbackQuery", callback_query_id: q.id, text: "✅ 접수했어요 — 10분 안에 처리 결과를 보내 드려요" } : {} };
}

module.exports = { receive, HEADER, QUEUE, sha };
