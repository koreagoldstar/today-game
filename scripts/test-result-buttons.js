/**
 * 결과 창(랭킹 등록 · 도전장 · 카카오 공유가 붙는 창)에서 다시 하기 · 홈 버튼에 손이 닿는지 모든 게임 점검
 * 서버 없이 이 폴더의 파일을 그대로 읽는다. 실행: node scripts/test-result-buttons.js [조각/전체] [게임,게임…]
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const HOST = "http://localhost:3999";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".wasm": "application/wasm" };
const VIEWS = [["패드 세로", 820, 1180], ["패드 가로", 1180, 820], ["작은 패드 가로", 1024, 700], ["휴대폰", 390, 844], ["작은 휴대폰", 360, 640]];
const [shard, only] = [process.argv[2] || "1/1", process.argv[3]];
const [si, sn] = shard.split("/").map(Number);
/** 결과 창에 점수 공유가 붙는 게임만 */
// 상식퀴즈는 공유 카드 없이 자기 결과 창(홈 버튼 있음)을 쓰는 하루 한 번 퀴즈라 뺀다
const uses = (g) => g !== "wisdom-quiz" && fs.readdirSync(path.join(ROOT, "games", g), { recursive: true }).some((f) => /\.(js|html)$/.test(f) && !/vendor|min\.js/.test(f) && /TodayGameRank\.(mount|open|afterSubmit)|TodayDuel\.report/.test(fs.readFileSync(path.join(ROOT, "games", g, f), "utf8")));
const games = (only ? only.split(",") : fs.readdirSync(path.join(ROOT, "games")).filter(uses)).filter((_, i) => i % sn === si - 1);

/** 페이지 안: 결과 창을 열고 점수 · 랭킹 · 도전장을 모두 붙인다 */
function openResult(k) {
  document.querySelectorAll('.today-pause-overlay').forEach((e) => (e.hidden = true));
  const form = () => document.getElementById("today-rank-form");
  const start = form() && form().parentElement;
  const cands = ["record-panel", "over", "win", "all", "result", "gameover", "gameover-screen", "clear", "allclear"].map((i) => document.getElementById(i)).filter(Boolean);
  // 랭킹 칸이 먼저 붙어 있으면 그 창부터, 그다음 다른 결과 창 (서로 품고 있는 것은 하나로)
  window.__L = window.__L || [start && start !== document.body && start, ...cands].filter(Boolean).filter((e, i, l) => l.findIndex((q) => q === e || q.contains(e) || e.contains(q)) === i);
  const P = window.__L[k];
  if (!P) return k ? null : "결과 창을 못 찾음";
  if (k) window.__L[k - 1].style.setProperty("display", "none", "important");
  const chain = [];
  for (let e = P; e && e !== document.body; e = e.parentElement) chain.push(e);
  document.querySelectorAll(".overlay, .screen, #title, #start, #intro").forEach((e) => { if (!chain.includes(e) && !e.contains(P) && !P.contains(e)) e.style.setProperty("display", "none", "important"); });
  let forced = "";
  for (const e of chain.reverse()) {
    e.hidden = false;
    e.removeAttribute("aria-hidden");
    e.inert = false;
    e.classList.remove("hidden", "is-hidden", "hide", "off");
    const seen = () => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && +c.opacity > 0; };
    for (const k of ["show", "on", "is-on", "active", "visible", "open", "is-open", "is-active"]) { if (seen()) break; e.classList.add(k); if (!seen()) e.classList.remove(k); }
    if (!seen()) { e.style.setProperty("display", "flex", "important"); e.style.setProperty("opacity", "1", "important"); e.style.setProperty("visibility", "visible", "important"); forced = " (강제로 엶)"; }
  }
  if (window.TodayGameRank && (!form() || !P.contains(form()))) TodayGameRank.mount({ gameId: location.pathname.split("/")[2], gameTitle: "점검", formParent: P });
  if (window.TodayGameRank && form()) { TodayGameRank.open(1234, { label: "1,234점" }); form().querySelector("#today-rank-share-row").hidden = false; form().querySelector("#today-rank-msg").textContent = "오늘 3위 · 이번 주 12위에 등록됐어요!"; }
  else if (window.TodayDuel) TodayDuel.report(1234, { label: "1,234점", parent: P });
  window.__P = P;
  return forced;
}

/** 페이지 안: 사람이 손가락으로 굴릴 수 있는 만큼만 굴려서 버튼에 닿는지 */
function reach() {
  const P = window.__P;
  const shell = P.closest(".overlay, .screen, [role=dialog], .modal, #over, #result") || P;
  const card = document.getElementById("tduel-card");
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const clip = [];
  for (let e = shell; e; e = e.parentElement) clip.push(e);
  const hit = (b) => {
    if (!vis(b)) return "안 보임";
    b.scrollIntoView({ block: "center" });
    for (let e = b.parentElement; e; e = e.parentElement) if (!/auto|scroll/.test(getComputedStyle(e).overflowY) && e !== document.scrollingElement && e.scrollTop) e.scrollTop = 0;
    const root = document.scrollingElement;
    if (/hidden|clip/.test(getComputedStyle(document.body).overflowY + (getComputedStyle(document.documentElement).overflowY))) root.scrollTop = 0;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return "화면 밖";
    const at = document.elementFromPoint(x, y);
    return at && (b === at || b.contains(at) || at.contains(b)) ? "" : "가려짐 " + (at ? at.id || at.className || at.tagName : "");
  };
  const all = [...document.querySelectorAll("button, a[href], [role=button]")].filter((b) => !b.closest(".seo-about, .today-pause-overlay, #today-rank-form") && vis(b));
  const inside = all.filter((b) => shell.contains(b));
  const name = (b) => (b.textContent.trim() || b.getAttribute("aria-label") || b.id).replace(/\s+/g, " ").slice(0, 18);
  const again = inside.filter((b) => /다시|한 ?번 ?더|한 ?판 ?더|재도전|처음부터|새 게임|새 퍼즐|계속|다음|retry|again|restart/i.test(name(b) + b.id) && !/도전장/.test(name(b)));
  const home = all.filter((b) => (b.matches('a[href="/"], a[href="../../"], a[href="/index.html"], [data-today-home]') || /오늘의 ?게임|홈|메뉴|목록|지도|처음 화면/.test(name(b))) );
  const test = (l) => { const t = l.map((b) => [name(b), hit(b)]); return t.some((q) => !q[1]) ? "" : t.length ? t.map((q) => q.join(":")).join(", ") : "없음"; };
  const out = { again: test(again), home: test(home), card: card ? test([...card.querySelectorAll("button")]) : "카드 없음" };
  const sc = [shell, ...shell.querySelectorAll("*"), ...clip].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4 && (shell.contains(e) || e.contains(shell)));
  if (sc) { sc.scrollTop = 0; const r = sc.getBoundingClientRect(); out.scroll = [r.left + r.width / 2, Math.min(innerHeight, r.bottom) - 40]; window.__S = sc; }
  return out;
}

(async () => {
  const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
  const bad = [];
  let n = 0;
  /** 크기를 도중에 바꾸면 손가락 끌기 흉내가 먹지 않아서, 끌기는 처음부터 작은 화면으로 연 창(views 하나)에서만 본다 */
  const one = async (g, views) => {
    const swipes = views.length === 1;
    const size = { width: views[0][1], height: views[0][2] };
    const ctx = await br.newContext({ viewport: size, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.route(HOST + "/**", (r) => {
      let f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
      if (f.endsWith(path.sep)) f += "index.html";
      return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || "application/octet-stream" }) : r.fulfill({ status: 404, body: "" });
    });
    try {
      await p.goto(`${HOST}/games/${g}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await p.waitForTimeout(1300);
      for (let k = 0; k < 4; k++) {
      if (!swipes) await p.setViewportSize(size);
      const how = await p.evaluate(openResult, k);
      await p.waitForTimeout(450);
      if (how === null) break;
      if (how && !/강제/.test(how)) return bad.push(`${g} · ${how}`);
      for (const [label, w, h] of views) {
      if (!swipes) await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(180);
      const r = await p.evaluate(reach);
      // 스크롤이 필요한 창은 손가락으로 실제로 밀리는지
      let swipe = "";
      if (r.scroll && swipes) {
        const cdp = await ctx.newCDPSession(p);
        const touch = (type, dy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: r.scroll[0], y: r.scroll[1] - dy }] });
        await touch("touchStart", 0);
        for (let i = 1; i <= 8; i++) { await touch("touchMove", i * 14); await p.waitForTimeout(16); }
        await touch("touchEnd");
        await p.waitForTimeout(150);
        if (!(await p.evaluate(() => window.__S.scrollTop > 0))) swipe = "손가락으로 안 밀림";
      }
      n++;
      const why = [r.again && `다시 하기 ${r.again}`, r.home && `홈 ${r.home}`, r.card && `도전장 ${r.card}`, swipe].filter(Boolean);
      if (why.length) { bad.push(`${g} · ${label} · ${await p.evaluate(() => window.__P.id || window.__P.className)}${how}: ${why.join(" / ")}`); if (process.env.SHOT) await p.screenshot({ path: path.join(process.env.SHOT, `${g}-${w}-${k}.png`) }); }
      }
      }
    } catch (e) { bad.push(`${g} · 점검 멈춤 ${e.message.slice(0, 120)}`); } finally { await ctx.close(); }
  };
  const jobs = games.flatMap((g) => [[g, VIEWS.filter((v) => v[1] !== 1024)], [g, VIEWS.filter((v) => v[1] === 1024)]]);
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
  await br.close();
  bad.sort().forEach((b) => console.log("FAIL ", b));
  console.log(`${games.length}개 게임 · ${n}번 확인 · 문제 ${bad.length}`);
  process.exit(bad.length ? 1 : 0);
})();
