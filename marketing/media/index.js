"use strict";
/*
 * 미디어 저장소 고르기 — MKT_MEDIA: github(기본, GitHub 릴리스) · blob(Vercel Blob) · local(이 PC 에만, 공개 주소 없음)
 *  2026-12-10: Blob 정지 뒤 GitHub 릴리스로. 이 PC 에서 GITHUB_TOKEN 이 없으면 `gh auth token` (관리자 gh 로그인)을 쓴다.
 */
function mediaMode(env = process.env) {
  return env.MKT_MEDIA || "github";
}

function createMedia(env = process.env) {
  const mode = mediaMode(env);
  if (mode === "local") return null;
  if (mode === "blob") return env.BLOB_READ_WRITE_TOKEN ? require("./blob").createBlobMedia() : null;
  let token = env.GITHUB_TOKEN || env.GH_MEDIA_TOKEN;
  if (!token) {
    try {
      token = require("child_process").execFileSync("gh", ["auth", "token"], { encoding: "utf8", windowsHide: true }).trim();
    } catch (_) {}
  }
  return token ? require("./github").createGithubMedia({ token }) : null;
}

module.exports = { createMedia, mediaMode };
