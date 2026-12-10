"use strict";
/* 2026-12-10 — GitHub 릴리스 미디어 저장소 · 게시가 끝나면 파일을 바로 지움 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createGithubMedia } = require("../media/github");
const { removeContentMedia } = require("../core/cleanup");
const { makeCtx } = require("./helpers");

function fakeGithub() {
  const assets = [];
  let nextId = 1;
  const calls = [];
  async function fetchImpl(url, init = {}) {
    const u = new URL(url);
    const m = init.method || "GET";
    calls.push(`${m} ${u.host}${u.pathname}`);
    const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
    if (m === "GET" && u.pathname.endsWith("/releases/tags/mkt-media")) return reply({ message: "Not Found" }, 404);
    if (m === "POST" && u.pathname.endsWith("/releases")) return reply({ id: 77, tag_name: "mkt-media" }, 201);
    if (m === "POST" && u.host === "uploads.github.com") {
      const name = u.searchParams.get("name");
      const a = { id: nextId++, name, size: init.body.length, browser_download_url: `https://github.com/o/r/releases/download/mkt-media/${name}` };
      assets.push(a);
      return reply(a, 201);
    }
    if (m === "GET" && u.pathname.endsWith("/assets")) return reply(assets.slice());
    if (m === "DELETE") {
      const id = Number(u.pathname.split("/").pop());
      assets.splice(assets.findIndex((a) => a.id === id), 1);
      return { ok: true, status: 204, json: async () => null };
    }
    return reply({ message: `모르는 요청 ${m} ${u.pathname}` }, 500);
  }
  return { fetchImpl, assets, calls };
}

test("GitHub 릴리스: 릴리스가 없으면 만들고, 겹치지 않는 이름으로 올리고, 주소로 지움 · 토큰은 오류에 안 나옴", async () => {
  const gh = fakeGithub();
  const media = createGithubMedia({ token: "ghs_SECRET", repo: "o/r", fetchImpl: gh.fetchImpl });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ghm-")), "slide 01.jpg");
  fs.writeFileSync(file, "JPG");
  const a = await media.put({ path: file, contentType: "image/jpeg" }, { contentId: "2026-12-10-feed-abc123" });
  const b = await media.put({ path: file, contentType: "image/jpeg" }, { contentId: "2026-12-10-feed-abc123" });
  assert.match(a.url, /^https:\/\/github\.com\/o\/r\/releases\/download\/mkt-media\/contents--2026-12-10-feed-abc123--slide-01-[0-9a-f]{6}\.jpg$/);
  assert.notEqual(a.url, b.url);
  assert.equal(gh.calls.filter((c) => c.endsWith("/releases")).length, 1, "릴리스는 한 번만 만듦");
  await media.remove(a.url);
  await media.remove(a.url); // 이미 없으면 그냥 끝
  assert.deepEqual(gh.assets.map((x) => x.browser_download_url), [b.url]);
  const bad = createGithubMedia({ token: "ghs_SECRET", repo: "o/r", fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ message: "Bad credentials ghs_SECRET" }) }) });
  await assert.rejects(bad.list(), (e) => /HTTP 401/.test(e.message) && !e.message.includes("ghs_SECRET"));
});

test("게시가 끝난 콘텐츠: 공개 파일을 바로 지우고 지운 때를 남김, 두 번 지우지 않음", async () => {
  const base = makeCtx();
  const removed = [];
  base.registry.register("media", "default", { put: async () => ({}), remove: async (u) => void removed.push(u) });
  const doc = { id: "2026-12-10-feed-aaa111", slot: "feed", status: "PUBLISHED", createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", render: { kind: "carousel", meta: {}, files: [{ role: "slide", url: "https://x/1.jpg" }, { role: "slide", url: "https://x/2.jpg" }, { role: "cover", path: "/local/only.jpg" }] } };
  await base.store.saveContent(doc);
  assert.deepEqual(await removeContentMedia(base.ctx, doc, Date.parse("2026-12-10T10:00:00Z")), { files: 2, errors: 0 });
  assert.deepEqual(removed, ["https://x/1.jpg", "https://x/2.jpg"]);
  const after = await base.store.getContent(doc.id);
  assert.ok(after.render.mediaRemovedAt);
  assert.deepEqual(await removeContentMedia(base.ctx, after), { files: 0, errors: 0 });
});
