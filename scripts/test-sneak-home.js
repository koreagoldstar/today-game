/**
 * 부장님 몰래 퇴근하기 점검 (3456 서버 필요): node scripts/test-sneak-home.js
 *  조작(꾹/떼기 · 단추 무시 · 취소 · 창 이탈 · 스페이스) · 예고 0.6초 이상 · 가짜 예고 · 시야 · 걸림/위장 · 만화 컷
 *  대사 겹침 · 벌칙 · 결과 카드 · 공유 글 · 카드 이미지 · 오늘의 퇴근 같은 판 · 저장/옮기기 · 멈춤 · 1초 안 재시작
 *  도감 · 목소리(있음/없음/끔) · 랭킹 한 번만 · 단계 통과와 엔딩 · 휴대폰 화면 사진 3장 + 시작/도감 · 오류 0
 */
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3456";
const SHOTS = path.join(__dirname, "../scratch/sneak-home-shots");
const results = [];
const check = (n, ok, d = "") => results.push({ n, ok: !!ok, d });
const URL_ = `${BASE}/games/sneak-home/?test=1`;

async function newPage(ctx, errs) {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource|fonts\.g|kakao/i.test(m.text()) && errs.push(m.text()));
  return p;
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const posts = [];
  await ctx.route("**/api/**", (r) => {
    if (r.request().method() === "POST") posts.push(r.request().postDataJSON ? r.request().postDataJSON() : r.request().postData());
    r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"scores":[],"rankDay":3}' });
  });
  await ctx.addInitScript(() => {
    window.__said = [];
    if (window.speechSynthesis) {
      const s = window.speechSynthesis;
      s.speak = (u) => window.__said.push({ text: u.text, pitch: u.pitch, rate: u.rate, lang: u.lang });
      s.cancel = () => {};
    }
  });
  const errs = [];
  const p = await newPage(ctx, errs);
  await p.goto(URL_);
  await p.waitForTimeout(700);

  // ── 시작 화면
  const t = await p.evaluate(() => ({ h1: document.querySelector("h1").textContent, boss: document.getElementById("t-boss-name").textContent, svg: !!document.querySelector("#t-boss svg"), btns: ["btn-run", "btn-daily", "btn-kal", "btn-book"].every((id) => document.getElementById(id).getBoundingClientRect().height >= 44) }));
  check("T01 시작 화면: 제목 · 오늘의 부장님 명패 · 단추 4개(44px 이상)", t.h1.includes("퇴근하기") && t.boss.includes("부장님") && t.svg && t.btns, t);
  await p.screenshot({ path: path.join(SHOTS, "0-start.png") });

  // ── 조작
  await p.tap("#btn-run");
  await p.waitForTimeout(200);
  await p.tap("#i-go");
  await p.waitForTimeout(150);
  // 부장님이 한동안 안 돌아보게 (조작만 보기)
  await p.evaluate(() => {
    const S = __SH.G.S;
    S.boss.state = "work";
    S.boss.t = 99;
    S.events.length = 0;
  });
  const fb = await p.$("#field").then((e) => e.boundingBox());
  await p.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
  const s0 = await p.evaluate(() => __SH.G.S.s);
  await p.mouse.down();
  await p.waitForTimeout(700);
  const s1 = await p.evaluate(() => ({ s: __SH.G.S.s, hold: __SH.G.hold, moving: __SH.G.S.moving }));
  await p.mouse.up();
  await p.waitForTimeout(60);
  const s2 = await p.evaluate(() => __SH.G.S.s);
  await p.waitForTimeout(400);
  const s3 = await p.evaluate(() => ({ s: __SH.G.S.s, pose: __SH.G.S.pose && __SH.G.S.pose.id, art: !!document.querySelector("#kim-art .kim.pose") }));
  check("C01 꾹 누르면 걷고 · 떼면 바로 멈춤 · 멈추면 자동 위장 포즈", s1.s > s0 + 15 && s1.hold && Math.abs(s3.s - s2) < 0.5 && s3.pose && s3.art, { s0, s1, s2, s3 });

  await p.tap("#btn-pause");
  await p.waitForTimeout(100);
  const pz = await p.evaluate(() => ({ hold: __SH.G.hold, paused: __SH.G.paused, shown: !document.getElementById("pause").hidden }));
  await p.tap("#p-resume");
  await p.waitForTimeout(100);
  check("C02 화면 위 단추(멈춤)는 걷기로 안 셈 · 멈춤 창", !pz.hold && pz.paused && pz.shown, pz);

  const cancel = await p.evaluate(() => {
    const f = document.getElementById("field");
    const ev = (type) => f.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, isPrimary: true, pointerType: "touch" }));
    ev("pointerdown");
    const a = __SH.G.hold;
    ev("pointercancel");
    const b = __SH.G.hold;
    ev("pointerdown");
    window.dispatchEvent(new Event("blur"));
    const c = __SH.G.hold;
    return { a, b, c };
  });
  check("C03 손가락 취소(pointercancel) · 창 벗어남(blur) → 바로 멈춤", cancel.a && !cancel.b && !cancel.c, cancel);

  await p.keyboard.down("Space");
  await p.waitForTimeout(300);
  const ks = await p.evaluate(() => __SH.G.hold);
  await p.keyboard.up("Space");
  check("C04 스페이스 꾹 = 걷기", ks);

  // ── 예고 · 가짜 예고 (엔진 그대로 여러 판)
  const warn = await p.evaluate(() => {
    const { E, SH } = __SH;
    let minLead = 99, turns = 0, fakes = 0, cues = 0;
    for (const b of SH.bosses)
      for (let n = 1; n <= 12; n++) {
        const R = E.newRun({ seed: n * 77 + b.id.length, boss: b.id, allowHidden: true });
        const S = E.startStage(R, n);
        let cueAt = null;
        for (let i = 0; i < 60 * 40 && !S.result; i++) {
          E.step(S, 1 / 60, false);
          for (const f of S.fx.splice(0)) {
            if (f.k === "cue" && f.w === "boss") (cueAt = S.t), cues++;
            if (f.k === "fake") fakes++;
          }
          const w = S.boss;
          if (cueAt != null && ((w.state === "turn" && w.face >= E.DETECT_AT) || w.state === "watch")) {
            minLead = Math.min(minLead, S.t - cueAt);
            turns++;
            cueAt = null;
          }
          if (w.state === "work") cueAt = null;
        }
      }
    return { minLead: +minLead.toFixed(3), turns, fakes, cues };
  });
  check("W01 모든 돌아보기 앞에 예고 · 예고부터 보이기까지 0.6초 이상 (반응 0.3초로 피할 수 있음)", warn.minLead >= 0.6 && warn.turns > 100, warn);
  check("W02 가짜 예고가 섞여 있음", warn.fakes > 10, warn);

  // ── 시야 · 걸림 · 위장
  const seen = await p.evaluate(() => {
    __SH.startRun("normal");
    document.getElementById("i-go").click();
    __SH.G.paused = true;
    const S = __SH.G.S;
    S.events.length = 0;
    let guard = 0;
    while (S.boss.state !== "watch" && guard++ < 3000) __SH.step(1 / 60, false);
    __SH.render();
    const cone = document.getElementById("cone");
    const r = { d: (cone.getAttribute("d") || "").length > 5, cls: cone.getAttribute("class"), pose: S.pose && S.pose.id, result: S.result };
    __SH.step(0.3, false);
    r.stillOk = !S.result;
    return r;
  });
  check("V01 쳐다볼 때 빨간 시야 · 가만히 있으면 위장으로 안 걸림", seen.d && seen.cls === "c-watch" && seen.pose && seen.stillOk, seen);
  const caught = await p.evaluate(async () => {
    const S = __SH.G.S;
    __SH.G.paused = false;
    __SH.G.paused = true;
    S.s = 40;
    S.covers = [];
    if (S.boss.state !== "watch") {
      S.boss.state = "watch";
      S.boss.t = 1;
      S.boss.face = 1;
    }
    S.fx.length = 0;
    __SH.step(0.2, true);
    return { result: S.result && S.result.ok === false, reason: S.result && S.result.reason };
  });
  check("V02 쳐다볼 때 움직이면 걸림 (눈 마주침)", caught.result && caught.reason === "eye", caught);

  // ── 걸림 만화 컷 (실제 시간)
  await p.goto(URL_ + "&slow=1");
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    __SH.startRun("normal", 4);
    document.getElementById("i-go").click();
    __SH.step(4, true);
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(SHOTS, "1-play.png") });
  await p.evaluate(() => __SH.forceCatch("microwave"));
  await p.waitForTimeout(250);
  const camz = await p.evaluate(() => +(document.getElementById("cam").getAttribute("transform").match(/scale\(([\d.]+)/) || [])[1]);
  await p.waitForTimeout(850);
  const z = await p.evaluate(() => ({ zoom: !document.getElementById("c-zoom").hidden, face: !!document.querySelector("#c-face .bigboss"), ttiyong: document.getElementById("ttiyong").textContent }));
  await p.screenshot({ path: path.join(SHOTS, "2-caught-zoom.png") });
  await p.waitForTimeout(1500);
  const sy = await p.evaluate(() => ({ say: !document.getElementById("c-say").hidden, line: document.getElementById("c-line").textContent, said: __said.slice(-1)[0] }));
  await p.waitForTimeout(1700);
  const kc = await p.evaluate(() => ({ kim: !document.getElementById("c-kim").hidden, why: document.getElementById("c-why").textContent, fear: !!document.querySelector("#c-kimface .st-fear") }));
  await p.waitForTimeout(1300);
  const pen = await p.evaluate(() => ({ pen: !document.getElementById("c-pen").hidden, art: !!document.querySelector("#c-pen-art svg.pcut"), name: document.getElementById("c-pen-name").textContent }));
  await p.screenshot({ path: path.join(SHOTS, "3-caught-penalty.png") });
  check("K01 걸리면: 부장님 얼굴 확대 + 띠용! → 대사 말풍선 → 벌칙 그림 컷", z.zoom && z.face && z.ttiyong === "띠용!!" && sy.say && sy.line.length > 3 && pen.pen && pen.art && pen.name.length > 1, { z, sy, pen });
  check("K01b 걸린 순간 카메라가 부장님 얼굴로 줌 → 김대리 공포 컷(걸린 이유)", camz > 1.4 && kc.kim && kc.fear && /전자레인지/.test(kc.why), { camz, kc });
  const vs = await p.evaluate(() => __SH.variants());
  check("K01c 발각 연출 10종 이상", vs.length >= 10, vs);
  check("K02 대사를 부장님 목소리로 (ko-KR · 낮은 음 0.6 · 속도 0.9)", sy.said && sy.said.lang === "ko-KR" && Math.abs(sy.said.pitch - 0.6) < 0.01 && Math.abs(sy.said.rate - 0.9) < 0.01, sy.said);
  await p.waitForTimeout(3000);
  const rc = await p.evaluate(() => ({ shown: !document.getElementById("result").hidden, card: document.getElementById("rcard").textContent, share: __SH.shareText() }));
  await p.screenshot({ path: path.join(SHOTS, "4-result.png") });
  check("R01 결과 카드: 실패 · 대사 · 사유 · 벌칙 · 진행률 · 위장 · 걸릴 뻔 · 칸", rc.shown && /퇴근 실패/.test(rc.card) && /사유/.test(rc.card) && /벌칙/.test(rc.card) && /퇴근 진행률/.test(rc.card) && /걸릴 뻔/.test(rc.card), rc.card.slice(0, 120));
  check("R02 공유 글: 결과 · 위장 n번 / 걸릴 뻔 n번 · 진행률 · 칸 줄", /위장 \d+번 \/ 걸릴 뻔 \d+번/.test(rc.share) && /퇴근 진행률 \d+%/.test(rc.share) && /[🟩🟥⬜]/u.test(rc.share), rc.share);
  const img = await p.evaluate(async () => {
    const cv = await __SH.cardCanvas();
    return { w: cv.width, h: cv.height, bottom: cv.textBottom, png: cv.toDataURL("image/png").length };
  });
  check("R03 결과 이미지 1080×1350 · 글이 꼬리말과 안 겹침", img.w === 1080 && img.h === 1350 && img.bottom < 1350 - 130 && img.png > 20000, img);

  // ── 대사 · 벌칙 · 포즈 수와 겹침
  const lines = await p.evaluate(() => {
    const { E, SH, G } = __SH;
    const seen = [];
    const recent = {};
    for (let i = 0; i < 12; i++) {
      const R = E.newRun({ seed: 500 + i });
      const S = E.startStage(R, 1 + (i % 12));
      S.t = i * 1.7;
      S.result = { ok: false, reason: "eye" };
      const sc = E.caughtScene(R, S, recent);
      recent[sc.line.id] = 1;
      recent[sc.penalty.id] = 1;
      seen.push(sc.line.id);
    }
    const poseSvg = new Set(SH.poses.map((p) => window.SHArt.kimPose(p.id).replace(/p-\w+/, "")));
    const penSvg = new Set(SH.penalties.map((p) => window.SHArt.penalty(p.id).replace(/pc-\w+/, "")));
    return { uniq: new Set(seen).size, n: seen.length, lines: SH.lines.length, pens: SH.penalties.length, poses: SH.poses.length, rare: SH.poses.filter((x) => x.rare).length, poseSvg: poseSvg.size, penSvg: penSvg.size, events: SH.events.length, bosses: SH.bosses.length, reasons: Object.keys(SH.reasons).length };
  });
  check("D01 대사 40개 이상 · 12번 연속 걸려도 같은 대사 거의 없음(11개 이상 다름)", lines.lines >= 40 && lines.uniq >= 11, lines);
  check("D02 위장 25종(희귀 5) · 그림 모두 다름 · 벌칙 15개 이상 그림 모두 다름", lines.poses >= 25 && lines.rare >= 5 && lines.poseSvg === lines.poses && lines.pens >= 15 && lines.penSvg === lines.pens, lines);
  check("D03 랜덤 이벤트 15개 이상 · 부장님 5형+히든 · 걸린 이유 8가지 이상", lines.events >= 15 && lines.bosses >= 6 && lines.reasons >= 8, lines);

  // ── 오늘의 퇴근: 같은 날 = 같은 부장님 · 단계 · 이벤트
  const daily = await p.evaluate(() => {
    const { E } = __SH;
    const a = E.newRun({ mode: "daily", date: "2026-12-13" });
    const b = E.newRun({ mode: "daily", date: "2026-12-13" });
    const c = E.newRun({ mode: "daily", date: "2026-12-14" });
    const sa = E.startStage(a, 7), sb = E.startStage(b, 7);
    const ev = (S) => S.events.map((e) => e.e.id + "@" + e.at.toFixed(2)).join(",");
    for (let i = 0; i < 600; i++) (E.step(sa, 1 / 60, false), E.step(sb, 1 / 60, false));
    return { boss: a.boss.id === b.boss.id, st: E.dailyStages("2026-12-13").join() === E.dailyStages("2026-12-13").join(), ev: ev(sa) === ev(sb), turns: sa.sawTurns === sb.sawTurns, diff: E.dailyStages("2026-12-13").join() !== E.dailyStages("2026-12-14").join() || a.boss.id !== c.boss.id };
  });
  check("Y01 오늘의 퇴근: 같은 날짜면 부장님 · 단계 · 이벤트 · 돌아보는 박자가 모두 같음", daily.boss && daily.st && daily.ev && daily.turns && daily.diff, daily);

  // ── 랭킹 (한 번만 · 연습은 없음)
  await p.goto(URL_);
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    __SH.startRun("normal");
    document.getElementById("i-go").click();
    __SH.G.R.totalT = 40;
    __SH.G.S.t = 0;
    __SH.forceClear();
  });
  await p.waitForTimeout(1300);
  await p.evaluate(() => {
    __SH.step(3, true);
    __SH.forceCatch("eye");
  });
  await p.waitForTimeout(400);
  const rf = await p.evaluate(() => ({ form: !document.getElementById("rank-form").hidden, what: document.getElementById("rank-what").textContent }));
  if (rf.form) {
    await p.fill("#rank-name", "테스트");
    await p.click("#rank-form button[type=submit]");
    await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById("rank-form").dispatchEvent(new Event("submit", { cancelable: true })));
    await p.waitForTimeout(300);
  }
  const sneakPosts = posts.filter((x) => x && x.game === "sneak-home" && x.name);
  check("K03 랭킹: 1단계 이상이면 등록 창 · 한 번만 보냄 · 점수 = 단계×10000 + 시간", rf.form && sneakPosts.length === 1 && Math.floor(sneakPosts[0].score / 10000) === 1, { rf, sneakPosts });
  await p.tap("#r-cont");
  await p.waitForTimeout(200);
  await p.evaluate(() => {
    document.getElementById("i-go").click();
    __SH.forceCatch("eye");
  });
  await p.waitForTimeout(300);
  check("K04 '이 단계부터 연습'은 순위 등록 없음", await p.evaluate(() => document.getElementById("rank-form").hidden));

  // ── 1초 안 재시작
  const rs = await p.evaluate(async () => {
    const t0 = performance.now();
    document.getElementById("r-again").click();
    await new Promise((r) => requestAnimationFrame(r));
    return { ms: performance.now() - t0, play: !document.getElementById("play").hidden, n: __SH.G.S.n };
  });
  check("S01 다시 하기 1초 안 (1단계 · 플레이 화면)", rs.ms < 1000 && rs.play && rs.n === 1, rs);

  // ── 멈춤 (탭 숨김)
  const hid = await p.evaluate(() => {
    document.getElementById("i-go").click();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    const r = { paused: __SH.G.paused, shown: !document.getElementById("pause").hidden, hold: __SH.G.hold };
    delete document.hidden;
    return r;
  });
  check("S02 다른 앱으로 가면 자동 멈춤 · 손 뗌", hid.paused && hid.shown && !hid.hold, hid);

  // ── 단계 통과 · 엔딩
  await p.goto(URL_);
  await p.waitForTimeout(300);
  const end = await p.evaluate(async () => {
    __SH.startRun("normal");
    const seen = [];
    for (let i = 0; i < 12; i++) {
      document.getElementById("i-go").click();
      seen.push(__SH.G.S.n);
      __SH.G.R.totalT += 20;
      __SH.forceClear();
      if (i < 11) await new Promise((r) => setTimeout(r, 950));
    }
    await new Promise((r) => setTimeout(r, 600));
    return { seen: seen.join(), ending: !document.getElementById("ending").hidden || !document.getElementById("result").hidden };
  });
  await p.waitForTimeout(800);
  const endR = await p.evaluate(() => ({ result: !document.getElementById("result").hidden, card: document.getElementById("rcard").textContent, best: __SH.D.best, clears: __SH.D.clears, endings: Object.keys(__SH.D.dex.endings) }));
  check("E01 12단계를 차례로 통과 → 엔딩 컷 → 성공 카드 · 기록 저장", end.seen === "1,2,3,4,5,6,7,8,9,10,11,12" && end.ending && endR.result && /퇴근 성공/.test(endR.card) && endR.best === 12 && endR.clears === 1 && endR.endings.length === 1, { end, endR });

  // ── 저장 · 옮기기 · 깨진 저장
  await p.reload();
  await p.waitForTimeout(400);
  const persist = await p.evaluate(() => ({ best: __SH.D.best, txt: document.getElementById("t-best").textContent }));
  await p.evaluate(() => localStorage.setItem("sneak-home", "{broken"));
  await p.reload();
  await p.waitForTimeout(300);
  const broken = await p.evaluate(() => ({ best: __SH.D.best, v: __SH.D.v }));
  await p.evaluate(() => localStorage.setItem("sneak-home", JSON.stringify({ best: 5, dex: { poses: { plant: 1 } } })));
  await p.reload();
  await p.waitForTimeout(300);
  const old = await p.evaluate(() => ({ best: __SH.D.best, v: __SH.D.v, plant: __SH.D.dex.poses.plant, lines: typeof __SH.D.dex.lines, voice: __SH.D.voice }));
  check("G01 저장: 다시 열어도 기록 · 깨진 저장은 새로 · 옛 형식(버전 없음)은 칸 채워 옮김", persist.best === 12 && /퇴근 1번/.test(persist.txt) && broken.best === 0 && broken.v === 1 && old.best === 5 && old.v === 1 && old.plant === 1 && old.lines === "object" && old.voice === true, { persist, broken, old });

  // ── 도감
  await p.tap("#btn-book");
  await p.waitForTimeout(200);
  const book = {};
  for (const tab of ["poses", "lines", "pens", "hidden", "endings"]) {
    await p.evaluate((t) => __SH.openBook(t), tab);
    book[tab] = await p.evaluate(() => ({ n: document.querySelectorAll("#book-grid .bk").length, on: document.querySelectorAll("#book-grid .bk.on").length, sum: document.getElementById("book-sum").textContent }));
  }
  await p.evaluate(() => __SH.openBook("poses"));
  await p.screenshot({ path: path.join(SHOTS, "5-book.png") });
  check("B01 도감: 위장 25 · 대사 40+ · 벌칙 15+ · 히든 · 엔딩 4 · 모은 것 표시", book.poses.n === 25 && book.poses.on >= 1 && book.lines.n >= 40 && book.pens.n >= 15 && book.hidden.n >= 3 && book.endings.n >= 4, book);

  // ── 목소리 끔 · 목소리 없는 브라우저
  const off = await p.evaluate(() => {
    __SH.D.voice = false;
    __said.length = 0;
    __SH.startRun("normal");
    document.getElementById("i-go").click();
    __SH.forceCatch("eye");
    return new Promise((r) => setTimeout(() => r(__said.length), 400));
  });
  check("A01 목소리 끄면 읽지 않음", off === 0, off);
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx2.route("**/api/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"scores":[]}' }));
  await ctx2.addInitScript(() => {
    try {
      delete window.speechSynthesis;
      Object.defineProperty(window, "speechSynthesis", { value: undefined });
    } catch (_) {}
  });
  const errs2 = [];
  const p2 = await newPage(ctx2, errs2);
  await p2.goto(URL_);
  await p2.waitForTimeout(400);
  const nv = await p2.evaluate(async () => {
    __SH.startRun("normal");
    document.getElementById("i-go").click();
    __SH.forceCatch("eye");
    await new Promise((r) => setTimeout(r, 400));
    return { result: !document.getElementById("result").hidden, line: document.getElementById("c-line").textContent };
  });
  check("A02 기기 음성이 없어도 글자로 진행 (오류 없음)", nv.result && nv.line.length > 3 && errs2.length === 0, { nv, errs2 });
  await ctx2.close();

  // ── 휴대폰 화면: 칸 넘침 · 가로 화면
  await p.goto(URL_);
  await p.waitForTimeout(300);
  const lay = await p.evaluate(() => {
    __SH.startRun("normal");
    const hud = document.querySelector(".hud").getBoundingClientRect();
    const f = document.getElementById("field").getBoundingClientRect();
    return { hudH: Math.round(hud.height), fieldH: Math.round(f.height), overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(200);
  const land = await p.evaluate(() => ({ w: document.getElementById("app").getBoundingClientRect().width, vb: document.getElementById("svg").getAttribute("viewBox") }));
  check("M01 휴대폰 세로: 위 줄 · 놀이판 꽉 참 · 가로 넘침 없음 / 가로로 돌리면 가운데 세로 칸", lay.fieldH > 600 && !lay.overflowX && land.w < 400, { lay, land });

  check("Z01 페이지 오류 0", errs.length === 0, errs.slice(0, 5));

  await browser.close();
  const bad = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? "✅" : "❌"} ${r.n}${r.ok ? "" : "  → " + JSON.stringify(r.d).slice(0, 400)}`);
  console.log(`\n${results.length - bad.length}/${results.length} 통과 · 화면 사진: ${SHOTS}`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
