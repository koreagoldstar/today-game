"use strict";
/*
 * 하루 한 번: 오래된 Blob 파일 지우기 — Vercel Blob Hobby 포함분(저장 1GB)을 넘으면 30일 동안 Blob 을 못 쓴다.
 *  - 콘텐츠 결과물: 끝난 상태(게시 완료 · 반려 · 실패 · 취소 · 기한 지남)로 contentDays(30일) 지난 것.
 *    플랫폼은 게시할 때 이미 파일을 가져갔으므로 지워도 게시물은 그대로다. 콘텐츠 기록은 남기고 render.mediaRemovedAt 만 표시.
 *  - PC 녹화 재고: 쓴 지 clipUsedDays(3일) 지난 것, 녹화 clipMaxDays(25일) 지난 것 (저장소 기록이 30일 뒤 사라지기 전에).
 */
const fs = require("fs");
const path = require("path");
const { listClips } = require("./clips");
const { listProfiles } = require("../renderers/reel/record");

const DAY = 86400000;
const DONE = ["PUBLISHED", "REJECTED", "FAILED", "CANCELLED", "EXPIRED"];

/**
 * 콘텐츠 하나의 공개 파일을 지운다 (게시가 끝나면 publisher 가 바로 부름 — 2026-12-10 관리자 "이미 사용한 파일은 바로바로 삭제").
 * 플랫폼은 게시할 때 이미 파일을 가져갔으므로 지워도 게시물은 그대로. 기록은 남기고 render.mediaRemovedAt 만 표시.
 */
async function removeContentMedia(ctx, doc, now = Date.now()) {
  const { store, registry } = ctx;
  const out = { files: 0, errors: 0 };
  if (!registry.has("media", "default") || typeof registry.get("media", "default").remove !== "function" || !doc.render || doc.render.mediaRemovedAt) return out;
  const media = registry.get("media", "default");
  for (const f of doc.render.files || []) {
    if (!f.url) continue;
    try {
      await media.remove(f.url);
      out.files++;
    } catch (_) {
      out.errors++;
    }
  }
  if (!out.errors) await store.updateContent(doc.id, (x) => void (x.render.mediaRemovedAt = new Date(now).toISOString()));
  return out;
}

async function cleanupMedia(ctx, now = Date.now(), { contentDays = 30, clipUsedDays = 3, clipMaxDays = 25 } = {}) {
  const { store, registry } = ctx;
  if (!registry.has("media", "default") || typeof registry.get("media", "default").remove !== "function") return { skipped: "미디어 저장소 없음" };
  const media = registry.get("media", "default");
  const out = { contents: 0, files: 0, clips: 0, errors: 0 };
  for (const d of await store.listContents(500)) {
    if (!DONE.includes(d.status) || !d.render || d.render.mediaRemovedAt || now - Date.parse(d.updatedAt) < contentDays * DAY) continue;
    const r = await removeContentMedia(ctx, d, now);
    out.files += r.files;
    out.errors += r.errors;
    if (!r.errors) out.contents++;
  }
  for (const game of listProfiles()) {
    for (const c of await listClips(store, game)) {
      const old = now - Date.parse(c.recordedAt) > clipMaxDays * DAY;
      const usedOld = c.used && now - Date.parse(c.used.at) > clipUsedDays * DAY;
      if (!old && !usedOld) continue;
      try {
        await media.remove(c.url);
        await store.batch([
          ["DEL", `clip:${c.id}`],
          ["ZREM", `clips:${game}`, c.id],
        ]);
        out.clips++;
      } catch (_) {
        out.errors++;
      }
    }
  }
  return out;
}

/**
 * 이 PC 에 두고 쓰는 파일 정리 (MKT_MEDIA=local, 2026-12-07~) — 하루 한 번.
 *  out/clips: 녹화 원본 · 재고 — 제작 때 바로 쓰고 끝나므로 clipDays(3일) 지난 것
 *  out/reels · out/images: 콘텐츠 결과물(+ 인스타용 .ig.mp4) — 승인 72시간 · 예약 최대 30일이라 contentDays(35일) 지난 것
 *  파일 수정 시각으로 판단, 빈 폴더도 지운다. out 밖은 건드리지 않는다.
 */
function cleanupLocal(outDir, now = Date.now(), { clipDays = 3, contentDays = 35 } = {}) {
  const res = { files: 0, bytes: 0, dirs: 0 };
  const walk = (dir, maxAge) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(p, maxAge);
        if (!fs.readdirSync(p).length) {
          fs.rmdirSync(p);
          res.dirs++;
        }
      } else if (e.isFile()) {
        const st = fs.statSync(p);
        if (now - st.mtimeMs > maxAge) {
          fs.unlinkSync(p);
          res.files++;
          res.bytes += st.size;
        }
      }
    }
  };
  walk(path.join(outDir, "clips"), clipDays * DAY);
  for (const d of ["reels", "images"]) walk(path.join(outDir, d), contentDays * DAY);
  return res;
}

module.exports = { cleanupMedia, cleanupLocal, removeContentMedia };
