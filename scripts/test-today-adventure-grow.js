/**
 * 오늘의 모험가 — 레벨 11부터 열리는 화면과 새 직업 점검 (개발용 서버 · 진짜 브라우저)
 *  준비: 3456 에 사이트, 3457 에 node scripts/today-adventure/dev-server.js
 *  실행: node scripts/test-today-adventure-grow.js [그림을 남길 폴더]
 */
const { chromium } = require("playwright");
const URL = "http://localhost:3456/games/today-adventure/", OUT = process.argv[2];
let bad = 0, n = 0;
const ok = (v, name) => { n++; if (!v) bad++; console.log(v ? "  ok " : "FAIL ", name); };
const sql = (q, ...args) => fetch("http://127.0.0.1:3457/__test", { method: "POST", body: JSON.stringify({ sql: q, args }) }).then((r) => r.json());

(async () => {
  const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
  const context = (w, h) => br.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 });
  const enter = async (p) => { await p.click("#start-btn"); await p.waitForSelector("#title", { state: "hidden" }); };
  const page = async (ctx) => { const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message + ((e.stack || "").match(/\n\s+at ([^\n]+)(\n[^\n]+)?/) || [""])[0])); await p.goto(URL, { waitUntil: "domcontentloaded" }); return p; };
  const shut = async (p) => { for (let i = 0; i < 25 && (await p.isVisible("#modal")); i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(80); if (await p.isVisible("#modal")) await p.click("#modal .btn:not(:disabled)"); } };
  const row = async (p) => (await sql("select c.*, f.code_hash from adventure.characters c join adventure.profiles f using (user_id) where c.name=$1", await p.textContent("#h-name")))[0];
  const shot = (p, name) => OUT && p.screenshot({ path: `${OUT}/${name}.png` });
  const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#app button")].filter((b) => b.checkVisibility({ visibilityProperty: true }) && !b.closest(".scroll-x,.fold-top .hud,.fold-side .track,.fold-bot .tabs")).every((b) => { const r = b.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }));
  const text = (p, s = "#panel") => p.textContent(s);
  const idle = (p) => p.waitForTimeout(350);

  /** 레벨 25 · 두 번째 던전까지 깬 모험가로 */
  const raise = async (c) => {
    await sql("update adventure.characters set level=25, gold=9000000, floors=20, mats='{2000,300,60,300,400}' where user_id=$1", c.user_id);
    for (const d of [0, 1]) await sql("insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,$2,10,null) on conflict (user_id,dungeon) do update set best_floor=10", c.user_id, d);
    await sql("select adventure.recalc($1)", c.user_id);
  };
  // 새 직업: 고르기 · 모습 · 스킬
  const born = async (ctx, j) => {
    const p = await page(ctx); await enter(p); await p.click("#story [data-skip]"); await p.click(`[data-do="see"][data-j="${j}"]`); await p.waitForTimeout(500); await shot(p, "job-" + j);
    ok((await p.locator("#modal .job").count()) === 5 && (await fits(p)), "직업 다섯 가지가 화면 안에");
    await p.click('#modal [data-do="ok"]'); await p.waitForFunction(() => /어서 와요/.test(document.querySelector("#modal").textContent));
    return p;
  };
  const partMain = async () => {
  const A = await context(390, 844), p = await born(A, 3);
  const code = (await p.textContent("#modal .code")).trim();
  ok(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(code), "처음 시작하면 복구 코드를 보여 줌"); await shot(p, "hello");
  await shut(p);
  let c = await row(p);
  ok(c.job === 3 && c.code_hash && !JSON.stringify(c).includes(code.replace(/-/g, "")), "성기사로 시작 · 서버에는 코드의 해시만");
  // 레벨 10 이하는 예전 그대로
  await p.click('[data-tab="bag"]'); ok(!(await p.locator(".subs").count()) && !/신화/.test(await text(p)), "레벨 10 이하 가방은 그대로");
  await p.click('[data-tab="rank"]'); await idle(p); ok((await p.locator("[data-kind]").count()) === 4, "레벨 10 이하 랭킹은 그대로");
  await p.click('[data-tab="dungeon"]'); ok(!(await p.locator(".tower-card").count()), "레벨 10 이하 던전은 그대로");
  // 레벨 25 로 키움
  await raise(c);
  for (let k = 0; k < 20; k++) await sql("select adventure.give_item($1,1,$3,$2)", c.user_id, k < 8 ? 3 : k < 10 ? 4 : k % 2, k < 10 ? 22 : 12);
  await p.reload({ waitUntil: "domcontentloaded" }); await enter(p); await p.waitForSelector("#modal:not([hidden])");
  ok(/진짜 모험은 지금부터/.test(await text(p, "#modal")), "처음 열릴 때 한 번 안내"); await shot(p, "intro"); await shut(p);
  // 가방 · 장비
  await p.click('[data-tab="bag"]'); await idle(p); await shot(p, "bag"); ok((await p.locator(".subs button").count()) === 3 && (await fits(p)), "가방: 장비 · 대장간 · 도감");
  await p.click("[data-best]"); await idle(p); await p.click(".grid .it.r3"); await idle(p); await shot(p, "item"); ok((await p.locator(".opts button").count()) === 2, "영웅 장비에 추가 옵션 두 줄");
  const before = await text(p, ".opts"); await p.click(".opts button"); await p.click('[data-do="reroll"]'); await idle(p);
  ok((await p.locator(".opts .on").count()) === 1 && (await text(p, "#modal")).includes("옵션이 새로"), "하나를 고정하고 다시 뽑기 " + (before !== (await text(p, ".opts"))));
  await p.click('[data-do="lock"]'); await idle(p); ok(!(await p.locator('[data-do="sell"], [data-do="salvage"]').count()), "잠근 장비는 팔기 · 분해가 없음"); await shut(p);
  await p.click('[data-to="forge"]'); await idle(p); await shot(p, "forge"); ok(await fits(p), "대장간이 화면 안에");
  const inv = async () => (await sql("select count(*)::int n from adventure.inventory where user_id=$1", c.user_id))[0].n, i0 = await inv();
  await p.click("[data-scrap]"); await p.click('[data-do="yes"]'); await idle(p); const i1 = await inv(); ok(i1 < i0, `한꺼번에 분해 ${i0} → ${i1}`);
  await p.click('[data-mkset="0"]'); await p.click('[data-mkslot="2"]'); await p.click("[data-craft]"); await p.waitForSelector("#modal .wow"); await shot(p, "craft"); ok((await inv()) === i1 + 1 && /숲의 수호자 세트/.test(await text(p, "#modal")), "세트 장비 만들기"); await shut(p);
  await p.click("[data-odds]"); ok(/신화/.test(await text(p, "#modal")) && /%/.test(await text(p, "#modal")), "확률 공개"); await shot(p, "odds"); await shut(p);
  await p.click('[data-to="codex"]'); await p.waitForSelector(".dex"); await shot(p, "codex"); ok((await p.locator('.dex .it:not(.empty)').count()) > 0 && (await fits(p)), "도감에 얻은 장비가 채워짐");
  await p.click('[data-page="8"]'); await idle(p); ok((await p.locator('.dex .it:not(.empty)').count()) >= 1, "세트 도감"); await p.click('[data-page="9"]'); await idle(p); await shot(p, "codex-u");
  // 초월
  const gear = (await sql("select item_id from adventure.equipment where user_id=$1 and slot=0", c.user_id))[0].item_id;
  await sql("update adventure.inventory set plus=10 where id=$1", gear); await sql("select adventure.item_calc($1)", gear); await sql("select adventure.recalc($1)", c.user_id);
  await p.reload({ waitUntil: "domcontentloaded" }); await enter(p); await shut(p); await p.click('[data-tab="bag"]'); await p.click(`.doll [data-it="${gear}"]`); await p.click('[data-do="trans"]'); await idle(p); await shot(p, "trans");
  ok(/초월 1단계/.test(await text(p, "#modal")), "+10 장비 초월"); await shut(p);
  // 캐릭터: 특성 · 펫 · 연구 · 계정
  await p.click('[data-tab="hero"]'); await idle(p); await shot(p, "hero"); ok(await fits(p), "캐릭터 화면이 안에");
  await p.click('[data-to="trait"]'); await idle(p); for (let k = 0; k < 3; k++) { await p.click('[data-trait="0"]'); await idle(p); } await shot(p, "trait");
  ok((await row(p)).traits["3"][0] === 3 && !(await p.isDisabled('[data-trait="1"]')), "특성 3점 → 다음 칸이 열림");
  await p.click("[data-treset]"); await p.click('[data-do="yes"]'); await idle(p); ok(((await row(p)).traits["3"]?.[0] || 0) === 0, "특성 다시 찍기");
  await p.click('[data-to="pet"]'); await p.click("[data-egg]"); await p.waitForSelector("#modal .pose"); await idle(p); await shot(p, "egg"); await shut(p);
  await p.click(".pet:not(.none_)"); await idle(p); if (/데리고 다니기/.test(await text(p, "#modal"))) await p.click('[data-do="take"]'); await idle(p); await shot(p, "pet-box"); await p.click('[data-do="feed"]'); await idle(p); await shut(p); await shot(p, "pet");
  ok((await row(p)).pet != null && (await p.waitForFunction(() => !!ADV_STAGE.scene.pet, null, { timeout: 6000 }).then(() => 1, () => 0)), "펫을 만나 데리고 다님");
  await p.click('[data-to="research"]'); await idle(p); const pw = (await row(p)).power; await p.click('[data-res="0"]'); await idle(p); await shot(p, "research"); ok((await row(p)).power > pw, "연구하면 전투력이 오름");
  await p.click('[data-to=""]'); await p.click("[data-mycode]"); ok((await text(p, "#code-now")) === code, "캐릭터 창에서 복구 코드 다시 보기"); await shot(p, "code"); await shut(p);
  // 랭킹 · 퀘스트
  await p.click('[data-tab="rank"]'); await idle(p);
  for (const k of ["tower", "boss", "codex", "job", "hall"]) { await p.click(`[data-kind="${k}"]`); await p.waitForTimeout(450); ok(!/처리하지|불안정/.test(await text(p)) && (await fits(p)), "순위: " + k); if (k === "job" || k === "hall") await shot(p, "rank-" + k); }
  await p.click('[data-tab="hunt"]'); if (await p.isVisible('[data-fold="side"][aria-expanded="false"]')) await p.click('[data-fold="side"]'); await idle(p); await shot(p, "town"); await p.click('[data-go="quest"]'); await p.click('[data-do="when"][data-w="1"]'); await shot(p, "week");
  ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); ok(/5,000/.test(await text(p, "#modal")) && /월요일/.test(await text(p, "#modal")), "주간 퀘스트"); await shut(p);
  };

  // 무한의 탑 · 사냥터
  const partTower = async () => {
  const p = await born(await context(390, 844), 3); await shut(p); const c = await row(p); await raise(c); await sql("update adventure.characters set level=40, skills='{5,5,5,5,5,5,5}' where user_id=$1", c.user_id);
  await p.reload({ waitUntil: "domcontentloaded" }); await enter(p); await shut(p);
  await p.click('[data-tab="dungeon"]'); await idle(p); await shot(p, "dungeon"); await p.click(".tower-card"); await idle(p); await shot(p, "tower"); ok(/1층/.test(await text(p)) && (await fits(p)), "무한의 탑 화면");
  await sql("update adventure.characters set atk=9000, def=3000, hp=90000 where user_id=$1", c.user_id);
  await p.click("[data-tower]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "fight"); await p.waitForTimeout(1500); await shot(p, "tower-fight");
  await p.waitForFunction(() => /승리|다음에/.test(document.querySelector("#modal").textContent), null, { timeout: 90000 }); await shot(p, "tower-win");
  ok(/승리/.test(await text(p, "#modal")) && (await sql("select best from adventure.tower_records where user_id=$1", c.user_id))[0].best === 1, "탑 1층을 깨고 서버가 인정");
  await p.click('[data-do="next"]'); await p.waitForFunction(() => /2층/.test(document.querySelector("#f-name").textContent)); ok(true, "바로 다음 층으로"); await p.click("#f-quit"); await p.click('[data-do="out"]'); await p.waitForFunction(() => ADV_STAGE.scene.mode !== "fight"); await shut(p);
  await p.click('[data-tab="hunt"]'); await p.click("[data-out]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt"); await p.waitForTimeout(2500); await shot(p, "field");
  ok((await p.locator(".field-sk [data-k]").count()) === 7, "성기사 스킬 일곱 개");
  ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));

  };

  // 다른 기기에서 이어하기
  const partCode = async () => {
  const p = await born(await context(390, 844), 0), code = (await p.textContent("#modal .code")).trim(); await shut(p); const c = await row(p); await raise(c);
  await p.reload({ waitUntil: "domcontentloaded" }); await enter(p); await shut(p);
  const C = await context(820, 1180), q = await page(C); await q.click("#recover-btn"); await q.fill("#rc", "AAAA-BBBB-CCCC-DDDD"); await q.click('[data-do="yes"]'); await q.waitForFunction(() => /찾지 못했어요/.test(document.querySelector("#modal").textContent)); ok(true, "틀린 코드는 알려 줌"); await shot(q, "recover");
  await q.fill("#rc", code.toLowerCase()); await Promise.all([q.waitForEvent("load"), q.click('[data-do="yes"]')]); await enter(q); await shut(q);
  ok((await text(q, "#h-name")) === (await text(p, "#h-name")), "복구 코드로 다른 기기에서 같은 캐릭터");
  for (const [t, subs] of [["bag", ["forge", "codex"]], ["hero", ["trait", "pet", "research", "relic"]]]) { await q.click(`[data-tab="${t}"]`); for (const s of subs) { await q.click(`[data-to="${s}"]`); await idle(q); ok(await fits(q), "태블릿: " + s); await shot(q, "tab-" + s); } }
  ok(!q.errs.length, "오류 없음 " + q.errs.join(" | ")); await C.close();
  // 새 코드를 만들면 예전 코드는 못 씀 · 캐릭터가 있는 기기는 먼저 물어봄
  await p.click('[data-tab="hero"]'); await idle(p); await p.click("[data-mycode]"); await p.click('[data-do="fresh"]'); await p.click('[data-do="fresh"]'); await p.waitForFunction((o) => { const e = document.querySelector("#code-now"); return e && e.textContent !== o; }, code); const code2 = await text(p, "#code-now"); await shut(p);
  const D = await context(1280, 800), m = await born(D, 4); await shut(m); ok((await row(m)).job === 4, "무투가로 시작");
  const try_ = async (cc) => { await m.click('[data-tab="hero"]'); await idle(m); await m.click("[data-recover]"); await m.fill("#rc", cc); await m.click('[data-do="yes"]'); await idle(m); await m.waitForTimeout(300); return text(m, "#modal"); };
  ok(/찾지 못했어요/.test(await try_(code)), "새 코드를 만들면 예전 코드는 막힘"); await shut(m);
  ok(/바꿀까요/.test(await try_(code2)), "이미 캐릭터가 있으면 먼저 물어봄"); await shot(m, "recover-ask"); await shut(m); await shot(m, "pc-hero");
  await m.click("#panel-x"); await m.click("[data-out]"); await m.waitForFunction(() => ADV_STAGE.scene.mode === "hunt"); await m.click("[data-auto]"); ok(await m.waitForFunction(() => /마리/.test(document.querySelector("#pend")?.textContent || "") || ADV_STAGE.scene.mobs.some((o) => o.dead), null, { timeout: 25000 }).then(() => 1, () => 0), "무투가 자동 사냥"); await shot(m, "pc-monk");
  ok(!m.errs.length, "오류 없음 " + m.errs.join(" | "));
  };
  await Promise.all([partMain(), partTower(), partCode()]);
  await br.close();
  console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("중단:", e.message.slice(0, 600)); process.exit(1); });
