#!/usr/bin/env node
"use strict";
/*
 * 이 PC(GPU)에서 3D 게임 녹화본을 만들어 재고로 올린다 (ARCHITECTURE §11, 결정 1 ④)
 *   node marketing/pc/record-stock.js            게임마다 쓸 수 있는 재고가 없으면 녹화 → 압축 → GitHub 릴리스(media/github.js) → 재고 등록
 *   node marketing/pc/record-stock.js --dry      녹화 · 압축만 (올리지 않음)
 * 필요: marketing/.env.local 의 UPSTASH_REDIS_REST_URL · UPSTASH_REDIS_REST_TOKEN (+ gh 로그인)
 * 녹화는 이 저장소 사본의 로컬 서버에서 (운영 사이트 아님) · /api 막음 · 봇 치트 옵션 끔 — record.js 그대로
 */
const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("../core/env");
loadEnvFile(path.join(__dirname, "..", ".env.local"));

const { recordGame, listProfiles, loadProfile, ROOT } = require("../renderers/reel/record");
const { run, FFMPEG, probe } = require("../renderers/reel/encode");
const { addClip, availableClips, listClips, gameHash } = require("../core/clips");

const KEEP = 1; // 게임마다 이만큼 재고를 채워 둔다
// Blob Hobby 저장 1GB 를 넘으면 저장소가 정지된다 (2026-12-07 녹화본 911MB 로 정지). 콘텐츠 결과물 자리를 남기고 녹화본은 이 안에서만
const CLIP_BUDGET = 450e6;
const dry = process.argv.includes("--dry");

(async () => {
  const store = dry ? null : require("../core/store").createStore();
  const media = dry ? null : require("../media").createMedia({ ...process.env, MKT_MEDIA: process.env.MKT_MEDIA === "local" ? "github" : process.env.MKT_MEDIA });
  if (!dry && !media) throw new Error("녹화본을 올릴 저장소가 없습니다 (gh 로그인 또는 GITHUB_TOKEN).");
  const out = path.join(ROOT, "marketing", "out", "clips");
  // 이미 인스타에 올린 게임 · 홍보 제외 게임은 다시 쓰지 않으니 녹화하지 않는다 (GPU 시간 · Blob 용량 아끼기)
  const skip = new Set();
  if (store) {
    const { postedGames } = require("../core/planner");
    for (const id of await postedGames(store, await store.listContents(200))) skip.add(id);
    for (const id of (await require("../core/settings").loadSettings(store)).excludeGames) skip.add(id);
  }
  const pcGames = listProfiles().filter((x) => loadProfile(x).runner === "pc");
  // 다시 쓸 일이 없는 녹화본(게시한 · 제외한 게임, 게임이 바뀌어 지문이 다른 것)은 먼저 지운다. 쓰는 중(used)인 것은 cleanup 이 3일 뒤 지움
  let total = 0;
  if (store) {
    for (const id of pcGames) {
      const hash = gameHash(ROOT, id);
      for (const c of await listClips(store, id)) {
        if (c.used || (!skip.has(id) && c.gameHash === hash)) {
          total += c.bytes || 0;
          continue;
        }
        try {
          await media.remove(c.url);
          await store.batch([["DEL", `clip:${c.id}`], ["ZREM", `clips:${id}`, c.id]]);
          console.log(`${id}: 안 쓸 녹화본 지움 ${c.id}`);
        } catch (e) {
          total += c.bytes || 0;
          console.log(`${id}: 녹화본 지우기 실패 — ${e.message}`);
        }
      }
    }
    console.log(`녹화 재고 ${(total / 1e6).toFixed(0)}MB / 한도 ${CLIP_BUDGET / 1e6}MB`);
  }
  for (const id of pcGames) {
    if (skip.has(id)) {
      console.log(`${id}: 이미 게시했거나 홍보 제외 — 녹화 안 함`);
      continue;
    }
    const hash = gameHash(ROOT, id);
    if (store) {
      const have = (await availableClips(store, id, hash)).length;
      if (have >= KEEP) {
        console.log(`${id}: 재고 ${have}개 — 건너뜀`);
        continue;
      }
    }
    if (store && total > CLIP_BUDGET - 25e6) {
      console.log(`녹화 재고가 한도에 거의 찼습니다 (${(total / 1e6).toFixed(0)}MB) — 녹화 멈춤`);
      break;
    }
    const meta = await recordGame(loadProfile(id), { outDir: out, render: "gpu", log: (m) => console.log(m) });
    if (!meta.ok) {
      console.log(`${id}: 녹화 실패 — ${meta.reason}`);
      process.exitCode = 1;
      continue;
    }
    // 올리기 전에 압축 (원본 45~62MB → Blob 무료 1GB 안에 맞게)
    const raw = path.join(ROOT, meta.file);
    const small = raw.replace(/\.mp4$/, ".stock.mp4");
    await run(FFMPEG, ["-y", "-i", raw, "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", small]);
    const info = probe(small);
    console.log(`${id}: 압축 ${(meta.bytes / 1e6).toFixed(1)}MB → ${(fs.statSync(small).size / 1e6).toFixed(1)}MB (${info.width}x${info.height})`);
    if (dry) continue;
    const size = fs.statSync(small).size;
    if (total + size > CLIP_BUDGET) {
      console.log(`${id}: 녹화 재고가 한도(${CLIP_BUDGET / 1e6}MB)에 차서 올리지 않음`);
      continue;
    }
    total += size;
    const up = await media.put({ path: small, contentType: "video/mp4" }, { folder: "clips", contentId: id });
    await addClip(store, {
      id: meta.id,
      gameId: id,
      url: up.url,
      gameHash: hash,
      recordedAt: meta.recordedAt,
      durationSec: meta.durationSec,
      captureFps: meta.captureFps,
      hasAudio: meta.hasAudio,
      render: meta.render,
      events: meta.events,
      bytes: fs.statSync(small).size,
    });
    console.log(`${id}: 재고 등록 ${meta.id}`);
  }
})().catch((e) => {
  console.error(`실패: ${e.message}`);
  process.exit(1);
});
