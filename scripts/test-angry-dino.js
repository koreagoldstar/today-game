/**
 * 화난 공룡 달래주기 점검 (3456 서버 필요): node scripts/test-angry-dino.js
 *  10개 상황 끝까지 · 표정 4단계 · 하트 · 스티커 저장 · 10개 파티 · 스티커북(컬러/실루엣 · 다시 하기)
 *  같은 선택 연속 반응 · 소리로 읽기 호출 · 음성 없는 브라우저 · 저장 실패 · 휴대폰 단추 크기 · 오류 0
 */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3456";
const results = [];
const check = (n, ok, d = "") => results.push({ n, ok: !!ok, d });

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.route("**/api/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
  // 읽어 준 말 기록
  await ctx.addInitScript(() => {
    window.__said = [];
    window.__clips = [];
    const O = window.Audio;
    window.Audio = function (src) {
      const a = new O(src);
      window.__clips.push(String(src));
      return a;
    };
    if (window.speechSynthesis) {
      const s = window.speechSynthesis;
      s.speak = (u) => window.__said.push(u.text);
      s.cancel = () => {};
    }
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`${BASE}/games/angry-dino/?test=1&act=off`);
  await p.waitForTimeout(1000);

  check("T1 시작 화면: 제목 · 화난 용용이 · 시작 · 스티커북 0/10", (await p.textContent("h1")).includes("달래주기") && (await p.getAttribute("#title-dino svg", "data-mood")) === "0" && (await p.textContent("#book-count")) === "0/10");
  const hb = await p.$$eval("#start-btn, #book-btn", (e) => e.map((x) => x.getBoundingClientRect().height));
  check("T2 큰 단추 (64px 이상)", hb.every((h) => h >= 64), hb);

  await p.tap("#start-btn");
  await p.waitForTimeout(500);
  const first = await p.evaluate(() => ({ sit: __dino.G.sit.id, line: document.getElementById("line").textContent, n: document.querySelectorAll("#choices .choice").length, kinds: [...document.querySelectorAll("#choices .choice")].map((b) => b.className.match(/k-(\w+)/)[1]).sort().join(","), said: __said.slice(-1)[0], clip: __clips.slice(-1)[0], key: __dino.voiceKey(document.getElementById("line").textContent) }));
  check("P1 시작하면 상황 대사 · 선택지 4개 (상황 2 + 공통 1 + 엉뚱 1) · 대사를 녹음 파일로 (없으면 기기 목소리)", first.n === 4 && first.kinds === "common,silly,spec,spec" && ((first.clip || "").includes(`voice/${first.key}.mp3`) || first.said === first.line), first);
  const cb = await p.$$eval("#choices .choice", (e) => e.map((x) => Math.round(x.getBoundingClientRect().height)));
  check("P2 선택지 단추 64px 이상 · 화면 안", cb.every((h) => h >= 64) && (await p.evaluate(() => document.querySelector("#choices").getBoundingClientRect().bottom <= innerHeight + 1)), cb);

  // 엉뚱한 것 → 반응 · 점수 조금
  const silly = await p.evaluate(async () => {
    const i = __dino.G.offer.findIndex((c) => c.kind === "silly");
    const before = __dino.G.mood;
    __dino.choose(i);
    await new Promise((r) => setTimeout(r, 600));
    return { gain: __dino.G.mood - before, line: document.getElementById("line").textContent };
  });
  check("P3 엉뚱한 선택 = 웃긴 반응 · 점수 조금 (실패 없음)", silly.gain > 0 && silly.gain <= 10 && silly.line.length > 3, silly);
  // 같은 것 연속
  const again = await p.evaluate(async () => {
    const G = __dino.G;
    G.offer[0] = { ...G.last };
    const before = G.mood;
    __dino.choose(0);
    await new Promise((r) => setTimeout(r, 600));
    return { gain: __dino.G.mood - before, line: document.getElementById("line").textContent };
  });
  check("P4 같은 선택 연속 = 효과 줄고 '다른 거 해줘' 반응", /또\?|다른 거|방금/.test(again.line) && again.gain <= 3, again);

  // 10개 상황을 좋은 선택 위주로 끝까지
  const moods = new Set();
  const turns = [];
  for (let k = 0; k < 10; k++) {
    if (k > 0) {
      await p.tap("#next-btn");
      await p.waitForTimeout(400);
    }
    const r = await p.evaluate(async () => {
      const seen = [];
      let t = 0;
      while (!__dino.G.done && t < 20) {
        const G = __dino.G;
        seen.push(document.querySelector("#dino svg").dataset.mood);
        // 아이처럼: 대부분 좋은 것, 가끔 공통 · 엉뚱
        let i = G.offer.findIndex((c) => c.kind === "spec");
        if (t === 1) i = G.offer.findIndex((c) => c.kind === "common");
        __dino.choose(Math.max(0, i));
        t++;
        await new Promise((r) => setTimeout(r, 520));
      }
      seen.push(document.querySelector("#dino svg").dataset.mood);
      await new Promise((r) => setTimeout(r, 2500));
      return { id: __dino.G.sit.id, turns: t, seen, endOpen: !document.getElementById("end").hidden, lesson: document.getElementById("lesson").textContent };
    });
    r.seen.forEach((m) => moods.add(m));
    turns.push(r.turns);
    if (k === 0) {
      await p.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/dino-end.png` : "/dev/null" }).catch(() => {});
      check("E1 100점 = 엔딩 (활짝 웃음 · 교훈 · 스티커)", r.endOpen && r.lesson.length > 5 && (await p.getAttribute("#end-dino svg", "data-mood")) === "3", r);
    }
  }
  const sv = await p.evaluate(() => __dino.save());
  check("G1 10개 상황 모두 풀고 스티커 10개 저장", sv.got.length === 10, sv.got);
  check("G2 표정 4단계가 모두 나옴 (화남 · 시무룩 · 살짝 웃음 · 활짝)", ["0", "1", "2", "3"].every((m) => moods.has(m)), [...moods]);
  check("G3 4~6턴이면 100점 (좋은 선택 위주)", turns.every((t) => t >= 3 && t <= 6), turns);
  // 10개째 → 파티
  await p.tap("#next-btn");
  await p.waitForTimeout(600);
  check("G4 10개 다 모으면 친구들과 파티 화면", !(await p.isHidden("#party")) && (await p.$$eval("#party-dinos svg", (e) => e.length)) === 3);
  await p.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/dino-party.png` : "/dev/null" }).catch(() => {});
  await p.tap("#party-btn");
  await p.waitForTimeout(400);
  check("G5 파티 뒤에도 전체 상황 중 랜덤으로 계속", !(await p.isHidden("#play")) && (await p.evaluate(() => !!__dino.G.sit)));

  // 스티커북
  await p.tap("#play-back");
  await p.waitForTimeout(300);
  await p.tap("#book-btn");
  await p.waitForTimeout(300);
  const book = await p.evaluate(() => ({ n: document.querySelectorAll(".sticker").length, got: document.querySelectorAll(".sticker.got").length }));
  check("B1 스티커북: 10칸 모두 컬러 (모음)", book.n === 10 && book.got === 10, book);
  await p.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/dino-book.png` : "/dev/null" }).catch(() => {});
  await p.tap(".sticker:nth-child(3)");
  await p.waitForTimeout(400);
  check("B2 스티커 누르면 그 상황 다시 하기", !(await p.isHidden("#play")) && (await p.evaluate(() => __dino.G.sit.id)) === "rain");

  // 새로고침 뒤 저장 유지 · 저장 비우면 회색 실루엣
  await p.reload();
  await p.waitForTimeout(800);
  check("S1 새로고침 뒤 스티커 유지", (await p.textContent("#book-count")) === "10/10");
  await p.evaluate(() => localStorage.setItem("tg-angry-dino", JSON.stringify({ v: 1, got: ["meat"] })));
  await p.reload();
  await p.waitForTimeout(800);
  await p.tap("#book-btn");
  await p.waitForTimeout(300);
  const b2 = await p.evaluate(() => ({ got: document.querySelectorAll(".sticker.got").length, no: document.querySelectorAll(".sticker.no").length, f: getComputedStyle(document.querySelector(".sticker.no .st-ic")).filter }));
  check("S2 못 모은 스티커는 회색 실루엣", b2.got === 1 && b2.no === 9 && /grayscale|brightness/.test(b2.f), b2);

  // 음성 없는 브라우저 · 저장 막힘
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: "block" });
  await ctx2.addInitScript(() => {
    try {
      delete window.speechSynthesis;
      Object.defineProperty(window, "speechSynthesis", { value: undefined });
    } catch (_) {}
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
  });
  const q = await ctx2.newPage();
  const qe = [];
  q.on("pageerror", (e) => qe.push(e.message));
  await q.goto(`${BASE}/games/angry-dino/?test=1&act=off`);
  await q.waitForTimeout(800);
  await q.click("#start-btn");
  const done = await q.evaluate(async () => {
    let t = 0;
    while (!__dino.G.done && t < 20) {
      __dino.choose(__dino.G.offer.findIndex((c) => c.kind === "spec"));
      t++;
      await new Promise((r) => setTimeout(r, 520));
    }
    await new Promise((r) => setTimeout(r, 2500));
    return !document.getElementById("end").hidden;
  });
  check("N1 음성 미지원 · 저장 막힘에서도 끝까지 플레이 (오류 0)", done && qe.length === 0, qe);

  // PC
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 820 }, serviceWorkers: "block" });
  const d = await ctx3.newPage();
  await d.goto(`${BASE}/games/angry-dino/?test=1&act=off`);
  await d.waitForTimeout(800);
  await d.click("#start-btn");
  await d.waitForTimeout(300);
  const pc = await d.evaluate(() => ({ w: document.querySelector("#play").getBoundingClientRect().width, overflow: document.documentElement.scrollWidth > innerWidth }));
  check("D1 PC: 가운데 정렬 · 넘침 없음", pc.w <= 560 && !pc.overflow, pc);
  const vr = await p.evaluate(async () => {
    const keys = window.DINO_VOICE || [];
    const r = await fetch(`voice/${keys[0]}.mp3`);
    return { n: keys.length, ok: r.ok, type: r.headers.get("content-type") };
  });
  check("V1 녹음 파일 목록 176개 · 파일이 열림", vr.n >= 170 && vr.ok, vr);
  check("X1 페이지 오류 0", errs.length === 0, errs);

  await browser.close();
  let bad = 0;
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.n}${r.d !== "" ? " · " + JSON.stringify(r.d) : ""}`);
    if (!r.ok) bad++;
  }
  console.log(`\n${results.length - bad}/${results.length} ${bad ? "FAIL" : "PASS"}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
