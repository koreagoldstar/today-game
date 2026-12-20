"use strict";
/*
 * Renderer "reel": 실제 플레이 원본 클립 → 15~20초 1080x1920 릴스 + 커버
 *  원본: plan.clipFile(이미 녹화된 클립) 이 있으면 그것, 없으면 지금 녹화 (3D 재고 꺼내기는 PHASE 5)
 *  0~2.2초 첫 문구 + 게임 이름 · 본편 게임 화면 가운데 · 사건 자막 · 마지막 2.2초 엔딩(로고 · 오늘의 게임에서 플레이 · 주소)
 */
const fs = require("fs");
const path = require("path");
const { recordGame, loadProfile, ROOT } = require("./record");
const { launch } = require("./browser");
const { probe } = require("./encode");
const { pickHighlight, pickCaptionMoments, pickTeaser, TEASER_S, HOOK_S, CTA_S } = require("./highlight");
const { joinTeaser, makeFinal, makeCover, motionSeries, motionFn } = require("./edit");
const ovl = require("./overlays");
const { checkReel } = require("./qc");
const { hookOptions: hookOptionsFor } = require("../../core/strategy");
const { briefFor } = require("../../growth/briefs");
const { thumbOf } = require("../../sources/new-game");
const { fileDataUrl } = require("../image");

// 사건 자막: 게임이 남긴 짧은 한국어 이름이면 그대로, 아니면 종류별 반응 (사실을 지어내지 않는 감탄만)
const REACT = { score: ["좋아!", "나이스!"], combo: ["계속 간다!", "또 획득!"], near: ["아슬아슬!", "앗!"], miss: ["아깝다!"], fail: ["앗!", "아깝다!"], clear: ["해냈다!"], drop: ["간다!"] };
const pick = (list, used) => list.find((x) => !used.includes(x)) || list[0];

function captionText(e, used) {
  const label = String(e.label || "");
  if (/^\d+ms$/.test(label)) return `${label}!`;
  if (/[가-힣]/.test(label) && label.length <= 10 && !/[a-z_]/i.test(label)) return label;
  return REACT[e.type] ? pick(REACT[e.type], used) : null;
}

function readClip(file) {
  const abs = path.isAbsolute(file) ? file : path.join(ROOT, file);
  const json = abs.replace(/\.mp4$/, ".json");
  if (!fs.existsSync(abs) || !fs.existsSync(json)) throw new Error(`원본 클립이 없습니다: ${file}`);
  const meta = JSON.parse(fs.readFileSync(json, "utf8"));
  if (!meta.ok) throw new Error(`실패한 녹화는 쓸 수 없습니다: ${file}`);
  return { file: abs, meta };
}

/** PC 가 올린 3D 녹화본 하나를 꺼내(사용함 표시) 내려받는다 — 게임 지문이 지금 사이트와 같은 것만 */
async function stockClip(store, gameId, contentId, out, media) {
  const { takeClip, gameHash } = require("../../core/clips");
  const c = await takeClip(store, gameId, gameHash(ROOT, gameId), contentId);
  if (!c) throw new Error(`${gameId}: 3D 녹화본 재고가 없습니다 (PC 를 켜면 채워집니다).`);
  const file = path.join(out, "clips", "stock", `${c.id}.mp4`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const res = await fetch(c.url);
  if (!res.ok) throw new Error(`${gameId}: 녹화본을 내려받지 못함 (HTTP ${res.status})`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  // 내려받았으면 저장소의 녹화본은 바로 지운다 (다시 쓰지 않음 — 저장소 용량)
  if (media && media.remove) {
    try {
      await media.remove(c.url);
      await store.batch([["DEL", `clip:${c.id}`], ["ZREM", `clips:${gameId}`, c.id]]);
    } catch (_) {} // 못 지우면 하루 한 번 정리가 지움
  }
  return { file, meta: { ...c, ok: true } };
}

async function recentOf(store, field, genre) {
  if (!store) return [];
  return (await store.listContents(10)).map((d) => d.render && d.render.meta).filter((m) => m && (!genre || m.genre === genre)).map((m) => m[field]).filter(Boolean);
}

module.exports = {
  kinds: ["reel"],

  async render(source, template, ctx) {
    const { doc, settings, store } = ctx;
    const profile = loadProfile(source.sourceId);
    const out = path.join(ROOT, "marketing", "out");
    const log = ctx.logger ? (m) => ctx.logger.info(m) : () => {};

    // 1) 원본 클립: 지정한 파일 → (GitHub Actions 의 3D 게임) PC 가 올린 재고 → 지금 녹화
    let clip;
    if (doc.plan.clipFile) clip = readClip(doc.plan.clipFile);
    else if (process.env.MKT_RUNNER === "actions" && profile.runner === "pc") clip = await stockClip(store, profile.id, doc.id, out, ctx.registry && ctx.registry.has("media", "default") ? ctx.registry.get("media", "default") : null);
    else {
      const meta = await recordGame(profile, { outDir: path.join(out, "clips"), render: ctx.render || process.env.MKT_RENDER, log }); // 이 PC 예약 실행은 MKT_RENDER=gpu
      if (!meta.ok) throw new Error(`녹화 실패 (${meta.stage}): ${meta.reason}`);
      clip = readClip(meta.file);
    }

    // 2) 하이라이트 15~20초
    const [min, max] = settings.qc.reelSec;
    const avoid = store
      ? (await store.listContents(30)).filter((d) => d.id !== doc.id && d.source && d.source.sourceId === source.sourceId && d.render && d.render.meta.highlight).map((d) => [d.render.meta.highlight.start, d.render.meta.highlight.end])
      : [];
    // 실패·반전형이 모자라면 실패 장면이 든 구간을 더 쳐준다 (실패 장면이 없으면 결과 유형도 실패형이 아님 — 지어내지 않음)
    const want = doc.plan.wantType;
    const events = want === "fail" ? clip.meta.events.map((e) => (e.type === "fail" ? { ...e, weight: e.weight * 2.5 } : e)) : clip.meta.events;
    const hl = pickHighlight({ events, duration: clip.meta.durationSec }, motionFn(motionSeries(clip.file)), { min, max, target: Math.min(max - TEASER_S, 16.4), avoid });
    if (!hl) throw new Error("하이라이트 구간을 찾지 못했습니다 (플레이 시간이 너무 짧음).");

    // 3) 템플릿 · 문구 (같은 장르에서 최근에 쓴 것은 피함)
    const genre = source.facts.category;
    const L = ovl.look(genre, template && ovl.TEMPLATES.includes(template) ? template : ovl.pickTemplate(await recentOf(store, "template", genre)));
    const usedHooks = await recentOf(store, "hook");
    // 후킹 문구 5개(서로 다른 관점) 중 최근에 안 쓴 첫 번째. 영상에 실패 장면이 실제로 있을 때만 실패형 문구
    const hasFail = hl.events.some((e) => e.type === "fail");
    const hookType = want === "fail" && !hasFail ? "challenge" : want && want !== "discover" ? want : null;
    const hookOptions = hookType ? hookOptionsFor({ type: hookType, facts: source.facts, profileHooks: profile.hooks || [], used: usedHooks }) : null;
    const brief = briefFor(source.sourceId); // 기획표에 있으면 그 게임만의 도입부가 먼저
    const hook = brief && !usedHooks.includes(brief.hook) ? brief.hook : hookOptions ? hookOptions[0] : (profile.hooks || [source.facts.title]).find((h) => !usedHooks.includes(h)) || profile.hooks[0];
    const teaser = pickTeaser(hl);
    const shift = teaser ? TEASER_S : 0;
    const used = [];
    const moments = pickCaptionMoments(hl)
      .map((e) => ({ ...e, rel: +(e.rel + shift).toFixed(2) }))
      .map((e) => {
        const text = captionText(e, used);
        if (text) used.push(text);
        return { ...e, text };
      })
      .filter((m) => m.text);

    const dir = path.join(out, "reels", `${doc.id}-v${doc.version}-r${doc.redoCount || 0}`);
    fs.mkdirSync(dir, { recursive: true });
    const browser = await launch({ render: "cpu", scale: 1 });
    let painter;
    try {
      painter = await ovl.createPainter(browser);
      const f = (n) => path.join(dir, n);
      const ov = {
        base: await painter.png(ovl.baseHtml(L), f("base.png")),
        mask: await painter.png(ovl.maskHtml(), f("mask.png"), ovl.GAME),
        hook: await painter.png(ovl.bandHtml({ text: hook, sub: source.facts.title, kind: "hook" }, L), f("hook.png")),
        title: await painter.png(ovl.bandHtml({ text: source.facts.title, sub: source.facts.tag, kind: "title" }, L), f("title.png")),
        cta: await painter.png(ovl.ctaHtml(L), f("cta.png")),
        captions: [],
      };
      for (let i = 0; i < moments.length; i++) ov.captions.push({ at: moments[i].rel, file: await painter.png(ovl.bandHtml({ text: moments[i].text, kind: "caption" }, L), f(`cap${i}.png`)) });

      // 4) 합성 + 커버 (가장 큰 사건 장면)
      const video = f("reel.mp4");
      const hasAudio = !!clip.meta.hasAudio;
      const raw = teaser ? await joinTeaser({ raw: clip.file, hasAudio, teaser, hl, outFile: f("joined.mp4"), logFile: f("edit.log") }) : clip.file;
      await makeFinal({ raw, hasAudio, hl: teaser ? { start: 0, end: hl.end - hl.start + shift } : hl, ov, outFile: video, logFile: f("edit.log") });
      const len = hl.end - hl.start;
      const best = [...hl.events].filter((e) => e.rel > HOOK_S && e.rel < len - CTA_S).sort((a, b) => b.weight - a.weight)[0];
      const at = best ? Math.min(len - CTA_S - 0.2, best.rel + 0.25) : len / 2;
      const coverTitle = brief ? brief.title : source.facts.title;
      const thumb = thumbOf(source.sourceId); // 사이트의 그린 포스터 (관리자: 썸네일은 화면 캡처보다 포스터)
      const poster = thumb ? fileDataUrl(thumb) : null;
      const coverPng = await painter.png(ovl.coverHtml({ title: coverTitle, name: source.facts.title, poster }, L), f("cover-text.png"));
      const cover = await makeCover({ video: clip.file, at: hl.start + at, textPng: coverPng, outFile: f("cover.jpg"), logFile: f("edit.log") });
      const info = probe(video);
      return {
        kind: "reel",
        files: [
          { role: "video", path: video, contentType: "video/mp4" },
          { role: "cover", path: cover, contentType: "image/jpeg" },
        ],
        meta: {
          title: source.facts.title,
          durationSec: info ? +info.duration.toFixed(2) : null,
          genre,
          template: L.template,
          hook,
          coverTitle: coverTitle.replace("\n", " "),
          ...(brief ? { theme: brief.theme, keywords: brief.kw } : {}),
          ...(teaser ? { teaser } : {}),
          ...(hookOptions ? { hookOptions } : {}),
          captions: moments.map((m) => ({ at: m.rel, text: m.text, type: m.type })),
          highlight: { start: hl.start, end: hl.end, score: hl.score },
          clip: { id: clip.meta.id, render: clip.meta.render, captureFps: clip.meta.captureFps, gameHash: clip.meta.gameHash },
          coverAt: +at.toFixed(2),
          fonts: ovl.FONTS,
          audio: [], // 덧붙인 배경음악 없음 (게임 원래 소리만)
          gameSound: !!clip.meta.hasAudio,
          textOverflow: painter.overflow,
          cta: ovl.SITE,
        },
      };
    } finally {
      if (painter) await painter.close().catch(() => {});
      await browser.close().catch(() => {});
    }
  },

  qc: (render, { settings }) => checkReel(render, settings),
};
