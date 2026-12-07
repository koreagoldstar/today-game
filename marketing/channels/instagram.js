"use strict";
/*
 * Instagram 실제 게시 (CHANNEL_MODE_INSTAGRAM=live) — 공식 Instagram API (Instagram 로그인, graph.instagram.com)
 *  문서 (2026-11-08 확인, docs/API_RESEARCH.md §1): 컨테이너 POST /{ig-user}/media → GET /{container}?fields=status_code
 *  (1분에 한 번씩 최대 5분 권장) → POST /{ig-user}/media_publish → 게시물을 다시 조회해 permalink.
 *  권한: instagram_business_basic · instagram_business_content_publish · instagram_business_manage_insights
 *  토큰: Redis channel:instagram 에 암호문(core/secret.js), 만료 7일 전부터 refresh_access_token, 실패하면 알림.
 *  오류 구분: TOKEN · PERMISSION · RATE_LIMIT · MEDIA · NETWORK · INVALID · UNKNOWN
 *  비공식 API · 비밀번호 로그인 · 브라우저 매크로는 쓰지 않는다.
 */
const fs = require("fs");
const { CAPS } = require("./caps");
const { encrypt, decrypt } = require("../core/secret");

const HOST = "https://graph.instagram.com";
// 2026-11 Meta 새 앱은 "통합 로그인" — 비즈니스용 Facebook 로그인의 시스템 사용자 토큰(만료 없음)으로 graph.facebook.com 에서 같은 IG 엔드포인트를 쓴다
const FB_HOST = "https://graph.facebook.com";
const DAY = 86400000;
const METRICS = ["views", "reach", "likes", "comments", "saved", "shares", "total_interactions"];
// 형식마다 더 주는 지표 (2026-11-28 실제 확인: 릴스는 시청 시간 ms, 이미지 · 캐러셀은 프로필 방문 · 팔로우. 반대 형식에는 오류)
const EXTRA = { reel: ["ig_reels_avg_watch_time", "ig_reels_video_view_total_time"], image: ["profile_visits", "profile_activity", "follows"], carousel: ["profile_visits", "profile_activity", "follows"] };
// 계정 하루 지표 (follows_and_unfollows 는 팔로워가 적으면 값이 비어 옴)
const ACCOUNT_METRICS = ["reach", "views", "profile_views", "website_clicks", "profile_links_taps", "accounts_engaged", "total_interactions", "follows_and_unfollows"];

function classify(status, err) {
  const code = err && Number(err.code);
  const sub = err && Number(err.error_subcode);
  const msg = (err && (err.error_user_msg || err.message)) || `HTTP ${status}`;
  let kind = "UNKNOWN";
  // 2026-11-13 실제: Meta 가 관리자 Facebook 계정을 로그아웃(보안 확인)시키자 모든 요청이 code 200 · subcode 5258005 "API access blocked".
  // 관리자가 다시 로그인하자 바로 풀림 → 영구 권한 문제가 아니므로 다시 시도하고, 할 일을 알려 준다
  if (sub === 5258005 || /API access blocked/i.test(msg)) {
    return Object.assign(new Error(`Meta 가 API 를 잠시 막음 — 관리자 Facebook 계정에 다시 로그인(보안 확인)하면 풀립니다 (${msg})`), { kind: "BLOCKED", code, subcode: sub, status, retryable: true });
  }
  if ([190, 102, 463, 467].includes(code)) kind = "TOKEN";
  else if (code === 10 || code === 3 || (code >= 200 && code <= 299)) kind = "PERMISSION";
  else if ([4, 17, 32, 613, 80002].includes(code) || status === 429) kind = "RATE_LIMIT";
  else if (code === 9004 || code === 352 || code === 36003 || (sub >= 2207000 && sub < 2208000)) kind = "MEDIA";
  else if (code === 100) kind = "INVALID";
  return Object.assign(new Error(msg), { kind, code, subcode: sub, status, retryable: ["RATE_LIMIT", "NETWORK", "UNKNOWN"].includes(kind) });
}

function api({ token, fetchImpl = fetch, version = process.env.INSTAGRAM_API_VERSION || "v27.0", host = HOST }) {
  return async function call(method, path, params = {}) {
    const qs = new URLSearchParams({ ...params, access_token: token });
    const url = path.startsWith("/refresh_access_token") || path.startsWith("/access_token") ? `${host}${path}?${qs}` : method === "GET" ? `${host}/${version}${path}?${qs}` : `${host}/${version}${path}`;
    let res;
    try {
      res = await fetchImpl(url, method === "GET" ? {} : { method, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: qs.toString() });
    } catch (e) {
      throw Object.assign(new Error(`Meta 서버에 연결하지 못했습니다: ${String(e.message).split(token).join("***")}`), { kind: "NETWORK", retryable: true });
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.error) throw classify(res.status, data && data.error);
    return data;
  };
}

/* ---------------- 토큰 (연결 · 상태 · 갱신) ---------------- */

/** 관리자가 Meta 앱 대시보드에서 받은 토큰을 확인해 암호화 저장. 비즈니스 · 크리에이터 계정만 */
async function connectInstagram(store, token, { env = process.env, fetchImpl, now = Date.now(), igUserId = env.IG_USER_ID } = {}) {
  let tok = String(token || "").trim();
  if (!tok) throw new Error("토큰이 비어 있습니다.");
  // 통합 로그인(시스템 사용자) 토큰: graph.facebook.com 에서 그 IG 계정을 읽을 수 있어야 함. 만료 없음 → 갱신 안 함
  if (/^EAA/.test(tok) || igUserId) {
    if (!/^\d+$/.test(String(igUserId || ""))) throw new Error("Facebook 그래프(통합 로그인) 토큰입니다. 인스타 계정 id 를 함께 주세요 (IG_USER_ID — 앱 대시보드 \"액세스 토큰 생성\" 표의 숫자).");
    const fb = api({ token: tok, fetchImpl, host: FB_HOST });
    const me = await fb("GET", "/me", { fields: "id,name" });
    const ig = await fb("GET", `/${igUserId}`, { fields: "id,username" });
    const rec = { mode: "facebook", host: FB_HOST, userId: String(ig.id), username: ig.username, accountType: "PROFESSIONAL", systemUser: me.name || null, tokenEnc: encrypt(tok, env), connectedAt: new Date(now).toISOString(), refreshedAt: new Date(now).toISOString(), expiresAt: null, neverExpires: true, expiresEstimated: false, status: "ok", error: null };
    await store.setJson("channel:instagram", rec);
    return { ...rec, tokenEnc: undefined };
  }
  let expiresIn = null;
  if (env.INSTAGRAM_APP_SECRET) {
    // 짧은 토큰(1시간)이면 장기 토큰(60일)으로 바꾼다. 이미 장기 토큰이면 실패하므로 그대로 쓴다
    try {
      const r = await api({ token: tok, fetchImpl })("GET", "/access_token", { grant_type: "ig_exchange_token", client_secret: env.INSTAGRAM_APP_SECRET });
      if (r.access_token) [tok, expiresIn] = [r.access_token, r.expires_in];
    } catch (_) {}
  }
  const me = await api({ token: tok, fetchImpl })("GET", "/me", { fields: "user_id,username,account_type" });
  const type = String(me.account_type || "").toUpperCase();
  if (!["BUSINESS", "MEDIA_CREATOR", "CREATOR"].includes(type)) throw new Error(`프로페셔널(비즈니스 · 크리에이터) 계정이 아닙니다: ${me.account_type || "알 수 없음"}`);
  const rec = {
    userId: String(me.user_id || me.id),
    username: me.username,
    accountType: type,
    tokenEnc: encrypt(tok, env),
    connectedAt: new Date(now).toISOString(),
    refreshedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + (expiresIn ? expiresIn * 1000 : 60 * DAY)).toISOString(),
    expiresEstimated: !expiresIn, // 대시보드 토큰은 만료 시각을 알려 주지 않아 60일로 추정 (첫 갱신 때 정확해짐)
    status: "ok",
    error: null,
  };
  await store.setJson("channel:instagram", rec);
  return { ...rec, tokenEnc: undefined };
}

async function instagramStatus(store, now = Date.now()) {
  const r = await store.getJson("channel:instagram");
  if (!r) return { connected: false };
  return { connected: true, mode: r.mode || "instagram", username: r.username, accountType: r.accountType, expiresAt: r.expiresAt, neverExpires: !!r.neverExpires, expiresEstimated: r.expiresEstimated, daysLeft: r.neverExpires ? null : Math.floor((Date.parse(r.expiresAt) - now) / DAY), status: r.status, error: r.error, refreshedAt: r.refreshedAt };
}

/** 만료 7일 전부터 갱신 (발급 24시간 뒤부터 가능). 결과 { action: none|refreshed|failed|expired } */
async function refreshInstagram(store, { env = process.env, fetchImpl, now = Date.now(), notify = async () => {} } = {}) {
  const r = await store.getJson("channel:instagram");
  if (!r) return { action: "none", reason: "연결 안 됨" };
  if (r.neverExpires) return { action: "none", reason: "만료 없는 토큰 (통합 로그인 시스템 사용자)" };
  const left = Date.parse(r.expiresAt) - now;
  if (left <= 0) {
    await store.setJson("channel:instagram", { ...r, status: "expired", error: "토큰 만료" });
    await notify("token_expired", { username: r.username });
    return { action: "expired" };
  }
  if (left > 7 * DAY) return { action: "none", daysLeft: Math.floor(left / DAY) };
  if (now - Date.parse(r.refreshedAt) < DAY) return { action: "none", reason: "발급 24시간 전이라 아직 갱신 불가" };
  try {
    const out = await api({ token: decrypt(r.tokenEnc, env), fetchImpl })("GET", "/refresh_access_token", { grant_type: "ig_refresh_token" });
    const rec = { ...r, tokenEnc: encrypt(out.access_token, env), refreshedAt: new Date(now).toISOString(), expiresAt: new Date(now + Number(out.expires_in || 60 * 86400) * 1000).toISOString(), expiresEstimated: !out.expires_in, status: "ok", error: null };
    await store.setJson("channel:instagram", rec);
    return { action: "refreshed", expiresAt: rec.expiresAt };
  } catch (e) {
    await store.setJson("channel:instagram", { ...r, status: "error", error: `${e.kind || "UNKNOWN"}: ${e.message}` });
    await notify("token_refresh_failed", { username: r.username, error: e.message, daysLeft: Math.floor(left / DAY) });
    return { action: "failed", error: e.message };
  }
}

/** 그림 한 장 → 5초짜리 영상 (무음 트랙 포함). 같은 파일 옆에 한 번만 만든다 */
async function stillVideo(file) {
  const out = file.replace(/\.\w+$/, "") + ".ig.mp4";
  if (fs.existsSync(out)) return out;
  const { run, FFMPEG } = require("../renderers/reel/encode");
  await run(FFMPEG, ["-y", "-loop", "1", "-framerate", "30", "-t", "5", "-i", file, "-f", "lavfi", "-t", "5", "-i", "anullsrc=r=44100:cl=stereo", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", out + ".tmp.mp4"]);
  fs.renameSync(out + ".tmp.mp4", out);
  return out;
}

/* ---------------- 채널 ---------------- */

const finalCaption = (copy) => [String(copy.caption || "").trim(), (copy.hashtags || []).join(" ")].filter(Boolean).join("\n\n");
const fileOf = (item, role) => (item.files || []).find((f) => f.role === role);

function create({ env = process.env, store, fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pollMs = 30000, pollMax = 10 } = {}) {
  if (!store) throw new Error("instagram live 에는 저장소가 필요합니다.");
  async function session() {
    const r = await store.getJson("channel:instagram");
    if (!r) throw Object.assign(new Error("인스타그램 계정이 연결되지 않았습니다 (node marketing/run.js ig-connect)."), { kind: "TOKEN", retryable: false });
    if (r.status === "expired" || (!r.neverExpires && Date.parse(r.expiresAt) <= Date.now())) throw Object.assign(new Error("인스타그램 토큰이 만료되었습니다. 다시 연결해 주세요."), { kind: "TOKEN", retryable: false });
    const token = decrypt(r.tokenEnc, env);
    return { call: api({ token, fetchImpl, host: r.host || HOST }), uid: r.userId, mode: r.mode || "instagram", token };
  }

  async function waitFinished(call, id) {
    for (let i = 0; i < pollMax; i++) {
      const s = await call("GET", `/${id}`, { fields: "status_code,status" });
      if (s.status_code === "FINISHED") return "FINISHED";
      if (s.status_code === "PUBLISHED") return "PUBLISHED";
      if (s.status_code === "ERROR") throw Object.assign(new Error(`Meta 가 미디어를 처리하지 못함: ${s.status || "ERROR"}`), { kind: "MEDIA", retryable: false });
      if (s.status_code === "EXPIRED") throw Object.assign(new Error("컨테이너가 만료됨 (24시간)"), { kind: "MEDIA", retryable: true, expired: true });
      await sleep(pollMs);
    }
    throw Object.assign(new Error("Meta 미디어 처리 시간이 길어 다음 실행에서 이어서 확인"), { kind: "UNKNOWN", retryable: true });
  }

  /** 이 PC 에 있는 파일(공개 주소 없음)을 Meta 로 직접 올린다 — resumable 업로드 (통합 로그인 graph.facebook.com 만, 영상만 받음) */
  async function upload(s, params, file) {
    if (s.mode !== "facebook") throw Object.assign(new Error("파일 직접 올리기는 통합 로그인(Facebook) 토큰에서만 됩니다."), { kind: "INVALID", retryable: false });
    const id = (await s.call("POST", `/${s.uid}/media`, { ...params, upload_type: "resumable" })).id;
    const body = fs.readFileSync(file);
    let res;
    try {
      res = await fetchImpl(`https://rupload.facebook.com/ig-api-upload/${process.env.INSTAGRAM_API_VERSION || "v27.0"}/${id}`, { method: "POST", headers: { Authorization: `OAuth ${s.token}`, offset: "0", file_size: String(body.length) }, body });
    } catch (e) {
      throw Object.assign(new Error(`Meta 업로드 서버에 연결하지 못했습니다: ${String(e.message).split(s.token).join("***")}`), { kind: "NETWORK", retryable: true });
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.error || data.success === false) throw classify(res.status, (data && data.error) || { message: (data && data.message) || `업로드 실패 HTTP ${res.status}` });
    return id;
  }

  /** 공개 주소가 있으면 주소로, 없으면 이 PC 파일을 올린다. 인스타는 이미지 파일 직접 올리기를 받지 않아 이미지는 5초 영상으로 바꾼다 (2026-12-07 관리자) */
  async function media(s, f, what, params, { image = false } = {}) {
    if (f && /^https:\/\//.test(f.url || "")) return (await s.call("POST", `/${s.uid}/media`, { ...params, [image ? "image_url" : "video_url"]: f.url })).id;
    if (!f || !f.path || !fs.existsSync(f.path)) throw Object.assign(new Error(`${what} 파일이 없습니다 (공개 주소도 없음).`), { kind: "INVALID", retryable: false });
    if (image) params = { ...params, media_type: params.media_type || "VIDEO" };
    return upload(s, params, image ? await stillVideo(f.path) : f.path);
  }

  async function container(s, item) {
    const caption = finalCaption(item.copy);
    if (item.kind === "reel") {
      const cover = fileOf(item, "cover");
      return media(s, fileOf(item, "video"), "영상", { media_type: "REELS", caption, share_to_feed: "true", ...(cover && cover.url ? { cover_url: cover.url } : {}) });
    }
    if (item.kind === "image") {
      const f = fileOf(item, "image");
      return f && f.url ? media(s, f, "이미지", { caption }, { image: true }) : media(s, f, "이미지", { media_type: "REELS", caption, share_to_feed: "true" }, { image: true });
    }
    if (item.kind === "story") {
      const v = fileOf(item, "video");
      return v ? media(s, v, "영상", { media_type: "STORIES" }) : media(s, fileOf(item, "image"), "이미지", { media_type: "STORIES" }, { image: true });
    }
    if (item.kind === "carousel") {
      const slides = item.files.filter((f) => f.role === "slide");
      if (slides.length < 2 || slides.length > CAPS.instagram.carousel.maxItems) throw Object.assign(new Error(`캐러셀은 2~${CAPS.instagram.carousel.maxItems}장입니다.`), { kind: "INVALID", retryable: false });
      const call = s.call;
      const children = [];
      for (const x of slides) children.push(await media(s, x, "슬라이드", { is_carousel_item: "true" }, { image: true }));
      for (const c of children) await waitFinished(call, c);
      return (await call("POST", `/${s.uid}/media`, { media_type: "CAROUSEL", children: children.join(","), caption })).id;
    }
    throw Object.assign(new Error(`인스타그램이 받지 않는 형식: ${item.kind}`), { kind: "INVALID", retryable: false });
  }

  /** 게시 한도(24시간)를 먼저 확인 */
  async function quotaOk(call, uid) {
    try {
      const q = await call("GET", `/${uid}/content_publishing_limit`, { fields: "quota_usage,config" });
      const d = (q.data && q.data[0]) || {};
      if (d.config && Number(d.quota_usage) >= Number(d.config.quota_total)) throw Object.assign(new Error(`게시 한도 도달 (${d.quota_usage}/${d.config.quota_total}, 24시간)`), { kind: "RATE_LIMIT", retryable: true });
    } catch (e) {
      if (e.kind === "RATE_LIMIT" || e.kind === "TOKEN") throw e; // 한도 조회 자체가 안 되는 건 게시를 막지 않음
    }
  }

  async function findPublished(call, uid, item) {
    const first = finalCaption(item.copy).split("\n")[0];
    const recent = (await call("GET", `/${uid}/media`, { fields: "id,caption,timestamp", limit: "10" })).data || [];
    const hit = recent.find((m) => String(m.caption || "").split("\n")[0] === first);
    return hit ? { postId: hit.id } : null;
  }

  return {
    name: "instagram",
    mock: false,
    capabilities: () => CAPS.instagram,
    async publish(item, { save } = {}) {
      const s = await session();
      const { call, uid } = s;
      await quotaOk(call, uid);
      const containerId = await container(s, item);
      if (save) await save({ containerId });
      const st = await waitFinished(call, containerId);
      if (st === "PUBLISHED") return (await findPublished(call, uid, item)) || { postId: containerId };
      const mediaId = (await call("POST", `/${uid}/media_publish`, { creation_id: containerId })).id;
      if (save) await save({ platformId: mediaId });
      return { postId: mediaId };
    },
    /** 중간에 멈춘 게시 이어가기: 게시 id 가 있으면 끝난 것 · 컨테이너만 있으면 상태를 다시 물어 이어서 게시 */
    async resume(post, item) {
      if (post.platformId) return { postId: post.platformId };
      if (!post.containerId) return null;
      const { call, uid } = await session();
      let st;
      try {
        st = await waitFinished(call, post.containerId);
      } catch (e) {
        if (e.expired || e.kind === "MEDIA") return null; // 새 컨테이너로 다시
        throw e;
      }
      if (st === "PUBLISHED") return item ? findPublished(call, uid, item) : null;
      return { postId: (await call("POST", `/${uid}/media_publish`, { creation_id: post.containerId })).id };
    },
    async verify(postId) {
      const { call } = await session();
      const m = await call("GET", `/${postId}`, { fields: "id,permalink,media_product_type,timestamp" });
      return { ok: String(m.id) === String(postId), permalink: m.permalink || null, productType: m.media_product_type };
    },
    /** 팔로워 수 (instagram_business_basic) */
    async followers() {
      const { call, uid } = await session();
      return Number((await call("GET", `/${uid}`, { fields: "followers_count" })).followers_count);
    },
    /** 게시물에 첫 댓글 (퀴즈 정답) — 권한 instagram_business_manage_comments */
    async comment(postId, text) {
      const { call } = await session();
      return { id: (await call("POST", `/${postId}/comments`, { message: String(text).slice(0, 2200) })).id };
    },
    /** 실제로 주는 지표만. 하나라도 지원 안 되면 요청 전체가 오류일 수 있어 지표별로 다시 묻는다 */
    async insights(postId, kind) {
      const { call } = await session();
      const list = [...METRICS, ...(EXTRA[kind] || [])];
      try {
        return parseInsights(await call("GET", `/${postId}/insights`, { metric: list.join(",") }));
      } catch (e) {
        if (e.kind !== "INVALID") throw e;
        const out = [];
        for (const m of list) out.push(...(await call("GET", `/${postId}/insights`, { metric: m }).then(parseInsights).catch(() => [])));
        return out;
      }
    },
    /** 계정 하루 지표 (since ~ until, 초). 지원 안 되는 지표는 빼고 다시 묻는다 */
    async accountInsights({ since, until }) {
      const { call, uid } = await session();
      const ask = (ms) => call("GET", `/${uid}/insights`, { metric: ms.join(","), period: "day", metric_type: "total_value", since, until }).then(parseInsights);
      try {
        return await ask(ACCOUNT_METRICS);
      } catch (e) {
        if (e.kind !== "INVALID") throw e;
        const out = [];
        for (const m of ACCOUNT_METRICS) out.push(...(await ask([m]).catch(() => [])));
        return out;
      }
    },
    async health() {
      const st = await instagramStatus(store);
      if (!st.connected) return { ok: false, mode: "live", reason: "계정 연결 안 됨" };
      try {
        const { call, uid, mode } = await session();
        const me = mode === "facebook" ? await call("GET", `/${uid}`, { fields: "id,username,followers_count" }) : await call("GET", "/me", { fields: "user_id,username,account_type,followers_count" });
        return { ok: true, mode: "live", login: mode, username: me.username, accountType: me.account_type || st.accountType, followers: me.followers_count, daysLeft: st.daysLeft };
      } catch (e) {
        return { ok: false, mode: "live", reason: `${e.kind}: ${e.message}`, daysLeft: st.daysLeft };
      }
    },
  };
}

/** 지표 응답 → [{ metric, value }] (값이 없는 지표는 뺌) */
function parseInsights(r) {
  return (r.data || []).map((x) => ({ metric: x.name, value: x.values ? x.values[0].value : x.total_value ? x.total_value.value : null })).filter((x) => x.value != null);
}

module.exports = { FB_HOST, create, classify, connectInstagram, refreshInstagram, instagramStatus, finalCaption, METRICS };
