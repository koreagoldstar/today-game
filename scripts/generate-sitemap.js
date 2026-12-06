/**
 * Builds sitemap.xml from js/main.js GAMES plus static pages.
 * Usage: node scripts/generate-sitemap.js
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://www.todaygame.co.kr";

const STATIC_PAGES = [
  { path: "/", priority: "1.0" },
  { path: "/rankings/", priority: "0.8" },
  { path: "/fame/", priority: "0.6" },
  { path: "/board/", priority: "0.4" },
  // 개인정보처리방침 · 이용약관은 잠시 숨김 (다시 보이면 아래 두 줄을 되살림)
  // { path: "/privacy/", priority: "0.3" },
  // { path: "/terms/", priority: "0.3" },
];

/** Per-path overrides. New games default to 0.7 (archive: 0.6). */
const PRIORITY_BY_PATH = {
  "/games/rhythm-easy/": "0.5",
  "/games/wordle/": "0.9",
  "/games/minesweeper/": "0.9",
  "/games/tetris/": "0.8",
  "/games/suika/": "0.8",
  "/games/slide-2048/": "0.8",
};

function loadGames() {
  const src = fs.readFileSync(path.join(ROOT, "js/main.js"), "utf8");
  const match = src.match(/const GAMES = (\[[\s\S]*?\n  \]);/);
  if (!match) throw new Error("GAMES array not found in js/main.js");
  return Function(`"use strict"; return (${match[1]});`)();
}

function gamePriority(game) {
  if (PRIORITY_BY_PATH[game.href]) return PRIORITY_BY_PATH[game.href];
  if (game.category === "archive") return "0.6";
  return "0.7";
}

/** 그 주소 폴더(홈은 index.html)의 마지막 커밋 날짜. git 이 없으면 생략 */
function lastmod(urlPath) {
  const target = urlPath === "/" ? "index.html" : urlPath.replace(/^\/|\/$/g, "");
  try {
    return execFileSync("git", ["log", "-1", "--format=%cs", "--", target], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch (_) {
    return "";
  }
}

function urlTag(loc, priority) {
  const day = lastmod(loc.slice(ORIGIN.length));
  return `  <url><loc>${loc}</loc>${day ? `<lastmod>${day}</lastmod>` : ""}<priority>${priority}</priority></url>`;
}

function buildSitemap(games = loadGames()) {
  const seen = new Set();
  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ];

  for (const page of STATIC_PAGES) {
    const loc = `${ORIGIN}${page.path}`;
    seen.add(loc);
    lines.push(urlTag(loc, page.priority));
  }

  lines.push("");

  for (const game of games) {
    const loc = `${ORIGIN}${game.href}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    lines.push(urlTag(loc, gamePriority(game)));
  }

  lines.push(`</urlset>`, "");
  return lines.join("\n");
}

function writeSitemap() {
  const xml = buildSitemap();
  const out = path.join(ROOT, "sitemap.xml");
  fs.writeFileSync(out, xml);
  return out;
}

if (require.main === module) {
  writeSitemap();
  const games = loadGames();
  console.log(`Wrote sitemap.xml (${STATIC_PAGES.length} pages + ${games.length} games)`);
}

module.exports = { buildSitemap, writeSitemap };
