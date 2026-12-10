"use strict";
/*
 * 미디어 공개 주소 — 이 저장소의 GitHub 릴리스 "mkt-media" 첨부 파일 (2026-12-10, Vercel Blob 정지 뒤 관리자 결정).
 *  인스타가 릴리스 주소(github.com/.../releases/download/...)에서 사진 · 영상을 가져가는 것을 확인함 (게시 없는 컨테이너 FINISHED).
 *  토큰: Actions 는 GITHUB_TOKEN(워크플로 permissions contents: write), 이 PC 는 `gh auth token`.
 *  게시가 끝나면 바로 지운다 (core/cleanup.js removeContentMedia) — 저장소에 쌓이지 않게.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const TAG = "mkt-media";

function createGithubMedia({ token = process.env.GITHUB_TOKEN || process.env.GH_MEDIA_TOKEN, repo = process.env.GITHUB_REPOSITORY || "koreagoldstar/today-game", fetchImpl = fetch } = {}) {
  if (!token) throw new Error("GITHUB_TOKEN 이 없습니다 (GitHub 릴리스에 올릴 수 없음).");
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "todaygame-mkt" };
  const hide = (s) => String(s).split(token).join("***");
  async function gh(method, url, { body, type } = {}) {
    const res = await fetchImpl(url.startsWith("http") ? url : `https://api.github.com${url}`, { method, headers: { ...headers, ...(type ? { "Content-Type": type } : {}) }, body });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`GitHub ${method} 실패 (HTTP ${res.status}): ${hide((data && data.message) || "")}`);
    return data;
  }
  let release = null;
  async function rel() {
    if (release) return release;
    try {
      release = await gh("GET", `/repos/${repo}/releases/tags/${TAG}`);
    } catch (e) {
      if (!/HTTP 404/.test(e.message)) throw e;
      release = await gh("POST", `/repos/${repo}/releases`, { type: "application/json", body: JSON.stringify({ tag_name: TAG, name: "홍보 미디어 저장소 (자동 · 지우지 마세요)", body: "오늘의 게임 홍보 자동화가 인스타 게시용 파일을 잠깐 두는 곳입니다. 게시가 끝나면 바로 지웁니다.", prerelease: true }) });
    }
    return release;
  }
  async function findAsset(name) {
    const r = await rel();
    for (let page = 1; page <= 20; page++) {
      const list = await gh("GET", `/repos/${repo}/releases/${r.id}/assets?per_page=100&page=${page}`);
      const hit = list.find((a) => a.name === name);
      if (hit || list.length < 100) return hit || null;
    }
    return null;
  }
  return {
    async put(file, { contentId, folder = "contents" } = {}) {
      const r = await rel();
      // 첨부 이름은 한 폴더라 겹치지 않게: 폴더--콘텐츠--파일-무작위.확장자 (영문 · 숫자 · - . 만)
      const ext = path.extname(file.path);
      const base = path.basename(file.path, ext);
      const name = `${folder}--${contentId || "misc"}--${base}-${crypto.randomBytes(3).toString("hex")}${ext}`.replace(/[^\w.-]/g, "-");
      const body = fs.readFileSync(file.path);
      const a = await gh("POST", `https://uploads.github.com/repos/${repo}/releases/${r.id}/assets?name=${encodeURIComponent(name)}`, { body, type: file.contentType || "application/octet-stream" });
      return { url: a.browser_download_url, assetId: a.id };
    },
    /** 주소(browser_download_url)로 지운다. 이미 없으면 그냥 끝 */
    async remove(url) {
      const name = decodeURIComponent(String(url).split("/").pop());
      const a = await findAsset(name);
      if (a) await gh("DELETE", `/repos/${repo}/releases/assets/${a.id}`);
    },
    /** 저장소에 남은 첨부 (정리 · 점검용) */
    async list() {
      const r = await rel();
      const out = [];
      for (let page = 1; page <= 20; page++) {
        const list = await gh("GET", `/repos/${repo}/releases/${r.id}/assets?per_page=100&page=${page}`);
        out.push(...list.map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size, createdAt: a.created_at })));
        if (list.length < 100) break;
      }
      return out;
    },
  };
}

module.exports = { createGithubMedia, TAG };
