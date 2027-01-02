/**
 * 오늘의 모험가 화면 점검 (개발용 서버 · 진짜 브라우저)
 *  준비: 3456 에 사이트, 3457 에 node scripts/today-adventure/dev-server.js
 *  실행: node scripts/test-today-adventure.js
 */
const { chromium } = require("playwright");
const mine = new (require("async_hooks").AsyncLocalStorage)(); // 점검마다 연 화면: 끝나면 닫는다
const URL = "http://localhost:3456/games/today-adventure/";
let bad = 0, n = 0;
const ok = (v, name) => { n++; if (!v) bad++; console.log(v ? "  ok " : "FAIL ", name); };
const T = (j) => fetch("http://127.0.0.1:3457/__test", { method: "POST", body: JSON.stringify(j) }).then((r) => r.json());
const sql = (q, ...args) => T({ sql: q, args });

(async () => {
  const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
  const open = async (w, h, ctx, story, job = 0) => {
    const ctxGiven = ctx;
    ctx = ctx || (await br.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 }));
    const p = await ctx.newPage(); mine.getStore()?.push(p);
    p.setDefaultTimeout(15000);
    p.errs = [];
    p.on("pageerror", (e) => p.errs.push(e.message));
    await p.goto(URL, { waitUntil: "domcontentloaded" });
    await p.click("#start-btn");
    await p.waitForSelector("#title", { state: "hidden" });
    if (!ctxGiven && !story) { await p.click("#story [data-skip]"); await choose(p, job); }
    return p;
  };
  /** 처음 고르는 직업 */
  const choose = async (p, j) => { await p.click(`[data-do="see"][data-j="${j}"]`); await p.click('#modal [data-do="ok"]'); await p.waitForFunction(() => /어서 와요/.test(document.querySelector("#modal").textContent)); };
  const shut = async (p) => { for (let i = 0; i < 25 && (await p.isVisible("#modal")); i++) { await p.click("#modal .btn:not(:disabled)"); await p.waitForTimeout(120); } };
  const row = async (p) => (await sql("select c.*, h.zone, h.spot from adventure.characters c join adventure.hunting_state h using (user_id) where name=$1", await p.textContent("#h-name")))[0];
  const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#app button")].filter((b) => b.checkVisibility({ visibilityProperty: true }) && !b.closest(".scroll-x,.panel,.modal")).every((b) => { const r = b.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.height >= 38; }));
  /** 다시 들어와서 서버 상태를 새로 받는다 */
  const reload = async (p) => { await p.reload({ waitUntil: "domcontentloaded" }); await p.click("#start-btn"); await p.waitForSelector("#title", { state: "hidden" }); await p.waitForTimeout(250); };

  /** 마을에서 사냥터로 */
  const field = async (p) => { await p.click("[data-out]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt"); await unfold(p); };
  /** 넣어 둔 묶음을 모두 꺼낸다 */
  const unfold = async (p) => { for (let b; (b = p.locator('[data-fold][aria-expanded="false"]').first()) && (await b.count()); ) await b.click(); await p.waitForTimeout(320); };
  /** 사냥 화면의 정보 · 할 일 · 메뉴 넣었다 꺼내기 */
  async function folds() {
    for (const [w, h] of [[360, 640], [390, 844], [1280, 760]]) {
      const p = await open(w, h), phone = w < 760; await shut(p);
      const seen = (q) => p.evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, q);
      const all = async () => [await seen("#h-name"), await seen(".goal.main"), await seen('[data-tab="bag"]')].map(Number).join("");
      const tap = async (k) => { await p.click(`[data-fold="${k}"]`); await p.waitForTimeout(330); };
      ok((await all()) === "101" && (await fits(p)), `${w}: 마을에서는 할 일만 넣어져 있음`);
      await p.click("[data-out]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt"); await p.waitForTimeout(400);
      ok((await all()) === (phone ? "100" : "101"), `${w}: 사냥터 처음 모습 ${await all()}`);
      await unfold(p); ok((await all()) === "111" && (await fits(p)), `${w}: 모두 꺼내기`);
      ok((await seen('[data-k="3"]')) && (await seen("[data-auto]")) && (await seen("[data-p]")) && (await seen("#pend")), `${w}: 스킬 · 물약 · 사냥 기록이 화면 안에`);
      for (const k of ["top", "side", "acts", "bot"]) await tap(k);
      ok((await all()) === "000" && (await fits(p)) && (await seen("[data-hit]")) && !(await seen('[data-k="3"]')) && !(await seen("[data-auto]")) && !(await seen("#pend")), `${w}: 모두 넣으면 공격 · 손잡이만 남음`);
      ok(await p.evaluate(() => [...document.querySelectorAll("[data-fold]")].every((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })), `${w}: 손잡이가 다른 것에 안 가림`);
      await reload(p); await shut(p); ok((await all()) === "101", `${w}: 마을은 따로 기억`);
      await p.click("[data-out]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt"); await p.waitForTimeout(400);
      ok((await all()) === "000", `${w}: 사냥터에서 넣어 둔 것을 기억`);
      await tap("bot"); await p.click('[data-tab="bag"]'); let out = false; for (let i = 0; i < 20 && !out; i++) { await p.waitForTimeout(100); out = (await seen("#h-name")) && (await seen('[data-tab="hunt"]')); } ok(out, `${w}: 가방을 열면 정보와 메뉴가 나옴`);
      for (const t of ["bag", "hero", "dungeon", "rank"]) {
        await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(200); const was = await p.isVisible("#panel"), fit = await fits(p);
        if (process.env.SHOT) await p.screenshot({ path: `scratch/adventure/px-${w}-${t}.png` });
        if (t === "hero" && !phone) await p.keyboard.press("Escape"); else await p.click("#panel-x");
        ok(was && fit && (await p.isHidden("#panel")) && (await p.isHidden("#panel-x")) && (await p.evaluate(() => ADV_STAGE.scene.mode === "hunt")), `${w}: ${t} 창 닫기 → 사냥 화면`);
        if (!(await seen(`[data-tab="${t}"]`))) await tap("bot");
      }
      ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
      await p.close();
    }
  }

  /** 세계 지도 · 사냥터 물약 · 쓰러지기 */
  async function map() {
    for (const [w, h] of [[360, 640], [820, 1180], [1280, 760]]) {
      const p = await open(w, h); await shut(p); await p.click("#ribbon"); await p.waitForTimeout(400);
      ok(await p.evaluate(() => { const c = document.querySelector("#area"), r = c.getBoundingClientRect(), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, b = document.querySelector(".modal-box").getBoundingClientRect(); let blue = 0; for (let i = 0; i < d.length; i += 4) blue += d[i] === 47 && d[i + 1] === 123 && d[i + 2] === 255; return blue > 100 && r.bottom < b.bottom && r.right <= b.right; }), `${w}: 지역 지도에 내 위치(파란 점)`);
      if (process.env.SHOT) await p.screenshot({ path: `scratch/adventure/area-${w}.png` });
      await p.click('[data-do="world"]'); await p.waitForTimeout(200);
      const inside = await p.evaluate(() => { const box = document.querySelector(".modal-box").getBoundingClientRect(); return [...document.querySelectorAll(".pin")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= box.left && r.right <= box.right && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }); });
      ok((await p.locator(".pin").count()) === 9 && inside && /지금 여기/.test(await p.textContent(".pin.here")), `${w}: 지도에 아홉 곳 · 지금 자리 · 서로 안 가림`);
      await p.click('.pin[data-z="1"]'); ok(/레벨 10부터/.test(await p.textContent(".wm-info")) && (await p.isDisabled('[data-do="go"]')), `${w}: 잠긴 지역은 이유를 알려 주고 못 감`);
      if (process.env.SHOT) await p.screenshot({ path: `scratch/adventure/map-${w}.png` }); 
      ok(await p.evaluate(() => { const b = document.querySelector("#modal .x"), r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), `${w}: ✕ 가 눌리는 자리`);
      await p.click("#modal .x"); ok(await p.isHidden("#modal"), `${w}: ✕ 로 지도 닫기`);
      if (w === 820) { await field(p); ok(await fits(p), "태블릿 사냥 화면이 다 들어옴"); ok(await p.evaluate(() => [...document.querySelectorAll("#tabs button, .acts button")].filter((b) => b.checkVisibility({ visibilityProperty: true })).every((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })), "태블릿: 메뉴와 사냥 단추가 안 겹침"); }
      ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.close();
    }
    const p = await open(390, 844); await shut(p); await p.click("#ribbon"); await p.click('[data-do="world"]'); await p.click('.pin[data-z="0"]'); await p.click('[data-do="go"]');
    await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt" && ADV_STAGE.scene.mobs.length); await unfold(p); const c = await row(p);
    const hurt = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) ADV_STAGE.emit("ouch", 1); }, n), hp = () => p.evaluate(() => ADV_STAGE.hp());
    await p.click('[data-p="0"]'); await p.waitForTimeout(300); ok((await row(p)).potions[0] === c.potions[0], "체력이 가득하면 물약을 안 씀");
    for (let i = 0; i < 40 && (await hp()) > 0.5; i++) await hurt(1);
    const a = await hp(); await p.click('[data-p="0"]'); await p.waitForTimeout(600); const b = await hp();
    ok(b > a + 0.35 && (await row(p)).potions[0] === c.potions[0] - 1, `사냥터에서 체력 물약: ${a.toFixed(2)} → ${b.toFixed(2)} · 서버에서 한 개 줄어듦`);
    await p.click('[data-p="0"]'); await p.waitForTimeout(300); ok((await row(p)).potions[0] === c.potions[0] - 1, "연달아 마실 수 없음");
    await p.evaluate(() => { ADV_STAGE.scene.sk.mp = 0; }); await p.click('[data-p="1"]'); await p.waitForTimeout(600); ok((await p.evaluate(() => ADV_STAGE.scene.sk.mp)) >= 400 && (await row(p)).potions[1] === c.potions[1] - 1, "마나 물약");
    await p.click("[data-auto]"); await hurt(60); ok((await hp()) >= 0.12 && (await p.evaluate(() => ADV_STAGE.scene.place)) !== "town", "자동 사냥은 쓰러지지 않음");
    await p.click("[data-auto]"); await hurt(60); await p.waitForFunction(() => ADV_STAGE.scene.mode === "town"); ok(/쓰러졌어요/.test(await p.textContent("#modal")) && +(await row(p)).gold >= +c.gold, "직접 사냥: 체력이 다하면 마을로 · 잃는 것 없음");
    await p.click('[data-do="buy"]'); ok(/보리의 상점/.test(await p.textContent("#modal")), "물약 사러 가기");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.close();
  }

  /** 사냥터 지도 · 의뢰 · 정예와 희귀 · 몬스터 도감 */
  async function fields() {
    const p = await open(390, 844); await shut(p); const c = await row(p), F = await p.evaluate(() => ADV_BALANCE.fields);
    await sql("update adventure.characters set level=16, floors=10, gold=5000 where user_id=$1", c.user_id); await sql("insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,0,10,null)", c.user_id);
    await sql("update adventure.explore set kills=300, elites=5, rares=1, found=$2 where user_id=$1", c.user_id, F[0].mobs); await reload(p); await shut(p);
    await p.click("#ribbon"); await p.click('[data-do="world"]'); await p.click('.pin[data-z="0"]'); const text = () => p.textContent(".wm-info"), open_ = async (f) => { await p.click(`.pin[data-z="${f >> 2}"]`); await p.click(`[data-do="pick"][data-f="${f}"]`); };
    ok((await p.locator(".spots button").count()) === 4 && (await p.locator(".book figure").count()) === 6 && !(await p.locator(".book .unseen").count()) && /탐험도 100%/.test(await text()), "지역에 사냥터 네 곳 · 몬스터 여섯 · 탐험도");
    ok(await p.evaluate(() => { const b = document.querySelector(".modal-box").getBoundingClientRect(); return [...document.querySelectorAll(".spots button, .book figure, .fq .li")].every((e) => { const r = e.getBoundingClientRect(); if (!(r.left >= b.left && r.right <= b.right && e.scrollWidth <= e.clientWidth + 1)) window.__bad = [e.textContent, e.scrollWidth, e.clientWidth, r.left, r.right, b.left, b.right]; return r.left >= b.left && r.right <= b.right && e.scrollWidth <= e.clientWidth + 1; }); }), "글자와 칸이 창 밖으로 안 나감 " + (await p.evaluate(() => window.__bad || "")));
    ok(await p.evaluate(() => [...document.querySelectorAll(".book figure")].every((e) => { const c = e.querySelector("canvas").getBoundingClientRect(), r = e.getBoundingClientRect(); return c.width > 20 && c.left >= r.left - 1 && c.right <= r.right + 1 && c.top >= r.top - 1 && c.bottom <= r.bottom + 1; })), "몬스터 그림이 저마다 제 칸 안에");
    const g = +(await row(p)).gold; for (let i = 0; i < 4; i++) { await p.click(`[data-do="claim"][data-i="${i}"]`); await p.waitForFunction((k) => !document.querySelector(`[data-do="claim"][data-i="${k}"]`), i); }
    ok(+(await row(p)).gold > g && (await sql("select claimed from adventure.explore where user_id=$1 and field=0", c.user_id))[0].claimed === 15, "의뢰 네 개 보상 받기");
    if (process.env.SHOT) await p.screenshot({ path: "scratch/adventure/fields-map.png" });
    await open_(7); ok(/레벨 23부터|더 잡거나|갈 수 있어요/.test(await p.textContent('[data-do="go"]')) && (await p.isDisabled('[data-do="go"]')), "잠긴 사냥터는 여는 방법을 알려 줌: " + (await p.textContent('[data-do="go"]')));
    await p.click('.pin[data-z="2"]'); ok(await p.isDisabled('[data-do="go"]'), "앞 보스를 못 이긴 지역은 잠김");
    await open_(4); await p.click('[data-do="go"]'); await p.waitForFunction(() => ADV_STAGE.scene.place === "mine1" && ADV_STAGE.scene.mobs.length > 70, null, { timeout: 30000 }); await shut(p);
    ok((await p.evaluate(() => ADV_STAGE.scene.mobs.filter((m) => m.D.kind === 1).length)) === 3 && !(await p.evaluate(() => ADV_STAGE.scene.mobs.some((m) => m.D.kind === 2))), "정예 셋 · 희귀 몬스터는 아직 안 나타남");
    // 정예: 자동 사냥으로는 안 잡고, 직접 잡으면 서버가 기록
    await sql("update adventure.characters set atk=9000, hp=90000, def=9000 where user_id=$1", c.user_id); await sql("update adventure.hunting_state set rare_at=now() where user_id=$1", c.user_id); await reload(p); await shut(p); await field(p); await p.waitForFunction(() => ADV_STAGE.scene.mobs.length > 70, null, { timeout: 30000 });
    ok(await p.waitForFunction(() => ADV_STAGE.scene.mobs.some((m) => m.D.kind === 2), null, { timeout: 20000 }).then(() => 1, () => 0), "때가 되면 희귀 몬스터가 나타남"); await shut(p);
    for (const k of [1, 2]) {
      await p.evaluate((k) => { const s = ADV_STAGE.scene, m = s.mobs.find((o) => o.D.kind === k && !o.dead); Object.assign(s.hero, s.near(m.x - 1.2, m.y), { path: [] }); s.snap = true; clearInterval(window.__h); window.__h = setInterval(() => { if (!m.dead) { s.aim(m); ADV_STAGE.attack(); } }, 150); }, k);
      let n = 0; for (let i = 0; i < 40 && !n; i++) { await p.waitForTimeout(700); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); n = ((await sql("select elites, rares from adventure.explore where user_id=$1 and field=4", c.user_id))[0] || {})[k === 1 ? "elites" : "rares"]; }
      ok(n >= 1, `${k === 1 ? "정예" : "희귀"} 몬스터를 직접 잡으면 서버에 기록 (${n})`); await p.evaluate(() => clearInterval(window.__h)); await shut(p);
    }
    await p.evaluate(() => (document.querySelector('[data-fold="bot"][aria-expanded="false"]') || { click() {} }).click()); await p.waitForTimeout(350); await p.click('[data-tab="bag"]'); await p.locator("#panel button", { hasText: "도감" }).first().click(); await p.click('[data-page="10"]'); await p.click('[data-bk="4"]'); await p.waitForTimeout(400);
    ok(/몬스터 도감 \d+ \/ 192/.test(await p.textContent("#panel")) && /잊혀진 광산.*정예 [1-9]/.test(await p.textContent("#panel")) && (await p.locator("#panel .book figure").count()) === 6 && (await fits(p)), "몬스터 도감: 사냥터 고르기 · 잡은 기록");
    if (process.env.SHOT) await p.screenshot({ path: "scratch/adventure/fields-codex.png" });
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.close();
  }

  /** 길로 걸어서 지역 옮기기: 숲 → 광산 → 숲 → 마을 · 지도 눌러 걷기 */
  async function roads() {
    const p = await open(390, 844); await shut(p); const c = await row(p);
    const at = () => p.evaluate(() => { const s = ADV_STAGE.scene; return { place: s.place, mode: s.mode, x: s.hero.x, y: s.hero.y, n: s.mobs.length }; });
    const walk = (to) => p.evaluate((z) => { const s = ADV_STAGE.scene, e = s.exits.find((q) => q.to === z); Object.assign(s.hero, s.near(e.x, e.y - Math.sign(e.y) * 2.4)); s.stay = null; s.walkTo(e); }, to);
    const be = (n) => p.waitForFunction((k) => ADV_STAGE.scene.place === k && ADV_STAGE.scene.mode !== "idle", n, { timeout: 15000 }).then(() => 1, () => 0);
ok(await p.evaluate(async () => { const s = ADV_STAGE.scene; for (const [i, f] of ADV_BALANCE.fields.entries()) { const m = await s.build(["forest", "mine", "crypt", "lava", "temple", "sky", "ice", "star"][f.zone] + (f.spot + 1)); if (m.exits.map((e) => e.to).join() !== (i === 31 ? "30" : `${i - 1},${i + 1}`)) return false; if (m.cells.length < 4500) return false; } return true; }), "사냥터 서른두 곳이 모두 앞뒤로 이어지고 걸을 땅이 넓음"); await reload(p); await shut(p);
    await p.click("#ribbon"); const b = await p.locator("#area").boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.22);
    ok(await be("forest1"), "마을 지도에서 문을 누르면 걸어 나가 햇살 초원에 도착");
    await p.waitForFunction(() => ADV_STAGE.scene.mobs.length >= 3); const a0 = await at();
    await p.click("#ribbon"); const q = await p.locator("#area").boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height * 0.68); await p.waitForTimeout(1500);
    const a1 = await at(); ok(Math.hypot(a1.x - a0.x, a1.y - a0.y) > 1.5 && (await p.isHidden("#modal")), "지역 지도를 누르면 그곳으로 걸어감");
    await walk(1); await p.waitForTimeout(1800); { const e = await at(), z = await row(p); ok(e.place === "forest1" && z.zone === 0 && z.spot === 0, "레벨이 모자라면 다음 사냥터 길이 안 열림" + (e.place === "forest1" ? "" : JSON.stringify(e))); }
    await sql("update adventure.characters set level=12, floors=10 where user_id=$1", c.user_id); await sql("insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,0,10,null)", c.user_id);
    await sql("update adventure.hunting_state set spot=3 where user_id=$1", c.user_id); await reload(p); await shut(p); await field(p); ok(await be("forest4"), "마지막에 있던 사냥터에서 다시 시작");
    await walk(4); ok((await be("mine1")) && (await row(p)).zone === 1, "고대 나무의 심장 북쪽 길 → 폐광 입구"); await p.waitForTimeout(700);
    const m = await at(); ok(m.y < -12, `폐광 입구 남쪽 길 앞에 도착 (${m.y.toFixed(1)})`); ok(await p.evaluate(() => ADV_STAGE.scene.mobs.length >= 9 && ADV_STAGE.scene.mobs.every((o) => ADV_BALANCE.mobs[o.id].field === 4)), "폐광 입구 몬스터로 바뀜");
    if (process.env.SHOT) await p.screenshot({ path: "scratch/adventure/road.png" });
    await walk(3); ok(await be("forest4"), "폐광 입구 남쪽 길 → 고대 나무의 심장"); await p.waitForTimeout(500); ok((await at()).y > 12, "북쪽 길 앞에 도착");
    for (const k of [2, 1, 0]) { await walk(k); ok(await be("forest" + (k + 1)), `걸어서 forest${k + 1}`); await p.waitForTimeout(500); }
    await walk(-1); ok(await be("town"), "숲 남쪽 길 → 마을");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.close();
  }

  async function village() {
    const p = await open(390, 844, null, true);
    const pic = () => p.getAttribute("#story img", "src");
    ok(/story-1/.test(await pic()) && (await p.isHidden("#modal")), "처음 온 사람에게 이야기 그림부터");
    for (let i = 0; i < 3; i++) await p.click("#story [data-next]");
    ok(/story-4/.test(await pic()), "이야기 네 장 넘기기");
    await p.click("#story [data-next]");
    ok(/어떤 모험가/.test(await p.textContent("#modal")) && (await p.locator("#modal .job").count()) === 5, "마을에 들어가기 전에 직업 고르기 (다섯 가지)");
    await p.keyboard.press("Escape"); ok(await p.isVisible("#modal .job"), "직업은 꼭 고르고 시작");
    await reload(p); ok(await p.isVisible("#modal .job"), "고르다 나갔다 와도 다시 고르기");
    await choose(p, 2); await shut(p);
    ok((await row(p)).job === 2 && (await p.waitForFunction(() => /w2/.test(ADV_STAGE.scene.hero.key), null, { timeout: 5000 }).then(() => 1, () => 0)), "마법사로 시작 · 지팡이를 든 모습");
    await p.waitForFunction(() => ADV_STAGE.scene.mode === "town");
    ok(await p.evaluate(() => ADV_STAGE.scene.place === "town" && !ADV_STAGE.scene.mobs.length && ADV_STAGE.scene.folk.length === 5), "마을에서 시작 · 몬스터 없음 · 마을 사람 다섯");
    ok(/촌장/.test(await p.textContent(".goal.main")), "목표: 촌장과 이야기");
    const c = await row(p);
    await sql("update adventure.hunting_state set settled_at = settled_at - interval '30 seconds' where user_id=$1", c.user_id);
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(600);
    ok(+(await row(p)).kills === 0, "마을에 서 있는 동안에는 사냥 보상이 없음");
    const spot = (id) => p.evaluate((n) => { const s = ADV_STAGE.scene, a = s.folk.find((f) => f.n === n), r = s.game.canvas.getBoundingClientRect(), v = s.cameras.main.worldView; return { x: r.left + ((a.sx - v.x) / v.width) * r.width, y: r.top + ((a.sy - 50 - v.y) / v.height) * r.height }; }, id);
    const e = await spot("elder"); await p.touchscreen.tap(e.x, e.y); await p.waitForSelector(".talk");
    ok(/촌장 하람/.test(await p.textContent(".talk")), "촌장을 누르면 걸어가 말을 검");
    for (let i = 0; i < 3; i++) await p.click('[data-do="next"]');
    await p.click('#modal .btns [data-do="close"]');
    ok(/수련/.test(await p.textContent(".goal.main")), "이야기를 들으면 다음 목표로 바뀜");
    for (const [n, what, look] of [["smith", "루다", ".doll"], ["guild", "세라", '[data-d="0"]']]) {
      await p.evaluate((k) => { const s = ADV_STAGE.scene; s.meet(s.folk.find((a) => a.n === k)); }, n); await p.waitForSelector(".talk");
      const t = await p.textContent(".talk"); await p.click('[data-do="end"]');
      ok(t.includes(what) && (await p.isVisible(look)), `${what} → 제 할 일 화면`);
      await p.click('[data-tab="hunt"]');
    }
    await sql("update adventure.characters set gold=1500 where user_id=$1", c.user_id);
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(600);
    await p.evaluate(() => { const s = ADV_STAGE.scene; s.meet(s.folk.find((a) => a.n === "cook")); }); await p.waitForSelector(".talk"); await p.click('[data-do="end"]');
    await p.click('[data-i="0"][data-n="5"]'); await p.waitForTimeout(500);
    const b = await row(p);
    ok(b.potions[0] === c.potions[0] + 5 && +b.gold < 1500 && /가진 것 8/.test(await p.textContent("#modal")), "상점: 물약 다섯 개 사기");
    await p.click('[data-i="2"]:not(:disabled)'); await p.waitForTimeout(500);
    ok((await sql("select count(*)::int n from adventure.inventory where user_id=$1", c.user_id))[0].n >= 2, "상점: 장비 상자");
    ok(await p.isDisabled('#modal [data-i="2"]'), "골드가 모자라면 못 누름");
    await p.click('#modal .btns [data-do="close"], #modal [data-do="close"]'); await shut(p);
    ok(await fits(p), "마을 화면이 390 에 다 들어옴");
    await p.evaluate(() => { const h = ADV_STAGE.scene.hero; h.x = 0; h.y = 10.4; h.path = []; });
    await p.keyboard.down("w"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "hunt" && ADV_STAGE.scene.mobs.length); await p.keyboard.up("w");
    ok(/햇살 초원/.test(await p.textContent("#ribbon")), "마을 문을 걸어 나가면 사냥터");
    await shut(p); await p.click("[data-home]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "town");
    ok(!(await p.evaluate(() => ADV_STAGE.scene.mobs.length)), "마을로 돌아오기");
    await p.click('[data-tab="dungeon"]'); await p.click('[data-d="0"]'); await p.click("[data-enter]"); await p.waitForSelector("#f-pots b");
    await p.waitForFunction(() => { const b = ADV_STAGE.scene.fb && ADV_STAGE.scene.fb.b; return b && b.pause === 0 && b.hp < b.s.hp && b.hp > 0; }, null, { timeout: 30000 });
    const h0 = await p.evaluate(() => { const g = ADV_STAGE.scene.fb.b; return g.pot[0]; });
    await p.dispatchEvent('#f-pots [data-s="4"]', "pointerdown"); await p.waitForTimeout(400);
    ok(h0 === 3 && (await p.textContent('#f-pots [data-s="4"] b')) === "2", "던전에서 체력 물약 마시기");
    await p.waitForSelector("#modal", { state: "visible", timeout: 95000 });
    ok((await row(p)).potions[0] < b.potions[0] && /승리|다음에/.test(await p.textContent("#modal")), "마신 물약이 서버에서 줄고 결과가 인정됨");
    await shut(p); await reload(p);
    ok(await p.isHidden("#story"), "이야기는 한 번만");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }
  async function basics() {
    const p = await open(390, 844), name = await p.textContent("#h-name");
    let c = await row(p);
    ok(c && c.level === 1 && +c.gold === 100 && c.atk >= 10, "로그인 없이 시작 · 캐릭터 자동 생성");
    ok((await sql("select is_anonymous a from adventure.profiles where user_id=$1", c.user_id))[0].a, "익명 계정으로 구분");
    ok(/브라우저 기록/.test(await p.textContent("#modal")), "계정 분실 안내");
    await shut(p); await field(p);
    await p.waitForTimeout(4500);
    ok((await p.textContent("#pend")) === "-" && (await p.evaluate(() => !ADV_STAGE.scene.target)), "처음에는 직접 사냥: 누르기 전에는 싸우지 않음");
    const hunted = () => p.waitForFunction(() => /마리/.test(document.querySelector("#pend").textContent), null, { timeout: 9000 }).then(() => 1, () => 0);
    await p.tap("[data-hit]");
    ok(await hunted(), "공격 단추 → 몬스터를 잡으면 확정 전 보상으로 보임");
    const got = async () => +(await row(p)).kills;
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(700); // 정산을 바로 부른다
    const k0 = await got();
    ok(k0 >= 1 && k0 <= 2, "직접 잡은 만큼만 서버에 저장 " + k0);
    await p.waitForTimeout(1500);
    const at = await p.evaluate(() => { const s = ADV_STAGE.scene, r = s.game.canvas.getBoundingClientRect(), v = s.cameras.main.worldView; const l = s.mobs.filter((m) => !m.dead).map((m) => ({ x: r.left + ((m.sx - v.x) / v.width) * r.width, y: r.top + ((m.sy - m.K.h / 2 - v.y) / v.height) * r.height })); const hit = l.filter((q) => q.x > 20 && q.x < 370 && q.y > 210 && q.y < 520).map((q) => ({ ...q, on: document.elementFromPoint(q.x, q.y) })); if (hit.some((q) => q.on !== s.game.canvas)) console.log("가려진 몬스터", hit.map((q) => q.on.className || q.on.tagName).join()); const free = hit.find((q) => [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].every(([a, b]) => document.elementFromPoint(q.x + a, q.y + b) === s.game.canvas)); return free ? { x: free.x, y: free.y } : null; }); // 단추나 카드에 가린 몬스터는 누를 수 없다 (손가락 터치는 6px 안의 단추로 끌려가므로 그 옆도 뺀다)
    if (at) { await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(150); }
    ok(!at || (await p.evaluate(() => !!ADV_STAGE.scene.target)), "몬스터를 누르면 그 몬스터와 싸움" + (at ? "" : " (화면에 없어 건너뜀)"));
    await p.tap("[data-auto]");
    ok((await p.getAttribute("[data-auto]", "aria-pressed")) === "true", "자동 사냥 켜기");
    await p.waitForTimeout(600);
    ok(await hunted(), "자동 사냥은 스스로 잡음");
    await reload(p);
    ok((await p.textContent("#h-name")) === name, "새로고침 뒤 같은 캐릭터");
    await shut(p);

    await T({ skip: 7200 });
    const g0 = +(await row(p)).gold;
    await reload(p);
    const t = await p.textContent("#modal");
    ok(/다녀오셨어요/.test(t) && /마리를 잡았어요/.test(t), "오프라인 보상 창이 따로 뜸");
    c = await row(p);
    ok(+c.gold > g0 && c.level > 1, "경험치 · 골드 · 레벨업이 서버에 저장");
    await shut(p);
    const g1 = +(await row(p)).gold;
    await reload(p);
    ok(!/다녀오셨어요/.test(await p.textContent("#modal")) && +(await row(p)).gold - g1 < 30, "오프라인 보상 중복 없음");
    await shut(p);

    for (let s = 0; s < 6; s++) await sql("select adventure.give_item($1,1,12,3)", c.user_id);
    await sql("update adventure.characters set gold=900000 where user_id=$1", c.user_id);
    await reload(p); await shut(p);
    await p.click('[data-tab="bag"]');
    const p0 = (await row(p)).power;
    await p.click("[data-best]"); await p.waitForTimeout(500); await shut(p);
    ok((await row(p)).power > p0, "좋은 장비 착용 → 전투력 상승");
    const look = () => p.getAttribute(".pose [data-eq]", "data-eq"), hero = await look();
    await p.click('.doll .it'); await p.click('#modal [data-do="up"]'); await p.waitForTimeout(500);
    ok(/강화 성공|실패/.test(await p.textContent("#modal")) && +(await row(p)).gold < 900000, "강화 (골드가 서버에서 줄어듦)");
    await p.click('#modal [data-do="off"]'); await p.waitForTimeout(500);
    ok((await look()) !== hero, "장비를 벗으면 겉모습이 바뀜");
    await p.click('[data-sort="rarity"]'); await p.click('[data-r="3"]');
    ok(await p.$$eval(".grid .it", (l) => l.length > 0 && l.every((e) => e.classList.contains("r3"))), "등급 필터 · 정렬");
    const count = (await sql("select count(*)::int n from adventure.inventory where user_id=$1", c.user_id))[0].n;
    await p.click(".grid .it"); await p.click('#modal [data-do="sell"]'); await p.click('#modal [data-do="sell"]'); await p.waitForTimeout(500);
    ok((await sql("select count(*)::int n from adventure.inventory where user_id=$1", c.user_id))[0].n === count - 1, "비싼 장비는 두 번 눌러야 팔림");

    await p.click('[data-tab="hunt"]'); await unfold(p); await p.click('[data-go="quest"]');
    const q0 = (await sql("select count(*)::int n from adventure.daily_missions where user_id=$1 and claimed_at is not null", c.user_id))[0].n;
    await p.click('#modal [data-do="take"]:not(:disabled)'); await p.waitForTimeout(500);
    ok((await sql("select count(*)::int n from adventure.daily_missions where user_id=$1 and claimed_at is not null", c.user_id))[0].n === q0 + 1, "일일 퀘스트 보상 받기");
    await p.evaluate(() => { while (!document.querySelector("#modal").hidden) document.querySelector('#modal [data-do="close"]').click(); });

    await p.click('[data-tab="hero"]'); await p.waitForTimeout(500);
    const sk = (await row(p)).skills[0];
    await sql("update adventure.characters set level=20 where user_id=$1", c.user_id);
    await reload(p); await shut(p); await p.click('[data-tab="hero"]');
    await p.click('[data-skill="0"]'); await p.waitForTimeout(500);
    ok((await row(p)).skills[0] === sk + 1, "스킬 올리기");
    await p.click("[data-rename]"); await p.fill("#nm", "씩씩한" + (Date.now() % 100000)); await p.click('#modal [data-do="yes"]'); await p.waitForTimeout(500);
    ok(/^씩씩한/.test(await p.textContent("#h-name")), "이름 바꾸기");
    ok(/복구 코드 보기/.test(await p.textContent("#panel")), "계정: 복구 코드 보기");
    ok(await fits(p), "390 화면에 다 들어옴");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
    return p;
  }

  async function network() {
    const p = await open(360, 640);
    await shut(p);
    ok(await fits(p), "360 화면에 다 들어옴");
    await field(p); await p.click("[data-auto]"); await p.waitForTimeout(600);
    const x0 = +(await row(p)).xp;
    // 이 화면만 서버와 끊는다
    await p.route("http://127.0.0.1:3457/**", (r) => r.abort());
    await p.click('[data-tab="bag"]'); await p.click('[data-tab="hunt"]');
    const cid = await p.evaluate(() => { window.__p = ADV_NET.call("sync"); return document.querySelector("#h-xpt").textContent; });
    await p.waitForSelector("#net", { state: "visible" });
    await p.waitForTimeout(3500);
    await p.waitForFunction(() => /마리/.test(document.querySelector("#pend").textContent), null, { timeout: 10000 }).catch(() => {}); // 넓은 지도라 첫 몬스터까지 걷는 시간이 다르다
    ok((await p.textContent("#h-xpt")) === cid && /마리/.test(await p.textContent("#pend")), "끊겨도 멈추지 않고, 보상은 확정하지 않음");
    await p.unroute("http://127.0.0.1:3457/**");
    await p.waitForSelector("#net", { state: "hidden", timeout: 20000 });
    ok(+(await row(p)).xp > x0, "다시 연결되면 저절로 확정");
    // 답만 잃어버린 요청: 같은 번호로 다시 보내므로 한 번만 처리된다
    const c = await row(p);
    await sql("select adventure.give_item($1,0,1,0)", c.user_id);
    const id = (await sql("select max(id)::int id from adventure.inventory where user_id=$1", c.user_id))[0].id;
    let lost = 0;
    await p.route("**/rpc/adv_call", async (r) => { if (!lost && /"sell"/.test(r.request().postData())) { lost = 1; await r.fetch(); return r.abort(); } return r.continue(); });
    const res = await p.evaluate((i) => ADV_NET.call("sell", { ids: [i] }), id);
    ok(lost && res.ok && res.data.n === 1, "답을 잃어버려도 다시 보내 한 번만 처리");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  async function social() {
    const p = await open(1280, 800);
    await shut(p);
    const c = await row(p);
    await sql("update adventure.characters set floors=3, floors_at=now() where user_id=$1", c.user_id);
    await p.keyboard.press("4");
    for (const k of ["power", "level", "dungeon", "weekly"]) {
      if (k === "weekly") await sql("insert into adventure.season_scores(season_id,user_id,xp,at) select id,$1,5000,now() from adventure.season_of(adventure.clock()) on conflict (season_id,user_id) do update set xp=5000", c.user_id);
      await p.click(`[data-kind="${k}"]`);
      await p.waitForSelector(".mine .rk .n");
      ok(/^\d/.test(await p.textContent(".mine .n")) && (await p.$$(".panel > .rk")).length > 0, `${k} 랭킹 · 내 순위`);
    }
    await p.click(".panel > .rk"); await p.waitForSelector("#modal .stats6");
    ok(!/골드|경험치/.test(await p.textContent("#modal")), "다른 사람은 공개 정보만 보임");
    await p.keyboard.press("Escape");
    // 시즌이 끝난 뒤
    await sql("insert into adventure.seasons select ('2026-01-05'::date), starts_at - interval '1 year', ends_at - interval '1 year', now() from adventure.seasons limit 1 on conflict do nothing");
    await sql("insert into adventure.leaderboard_snapshots select '2026-01-05','weekly',2,user_id,name,level,power,5000 from adventure.characters where user_id=$1", c.user_id);
    await reload(p);
    await p.waitForSelector('#modal [data-do="take"]').catch(() => {});
    ok(/시즌 결과/.test(await p.textContent("#modal")), "시즌 결과 창");
    await p.click('#modal [data-do="take"]').catch(() => {}); await p.waitForTimeout(500);
    ok((await sql("select count(*)::int n from adventure.reward_claims where user_id=$1 and claim like 'season:%'", c.user_id))[0].n === 1, "시즌 보상은 한 번만");
    await shut(p); await reload(p);
    ok(!/시즌 결과/.test(await p.textContent("#modal")), "다시 들어와도 시즌 창이 또 뜨지 않음");
    ok(await fits(p), "PC 화면에 다 들어옴");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  /** 사냥터 스킬 · 전직 */
  async function skills() {
    const p = await open(1280, 760, null, false, 1);
    await shut(p);
    const c = await row(p);
    await sql("update adventure.characters set level=9, skills='{2,2,1,1}', gold=5000 where user_id=$1", c.user_id);
    for (let s = 0; s < 24; s++) await sql("select adventure.give_item($1,0,8,1)", c.user_id);
    await reload(p); await shut(p); await p.click('[data-tab="bag"]'); await p.click("[data-best]"); await p.waitForTimeout(600); await shut(p); await p.click('[data-tab="hunt"]'); await field(p); await p.waitForTimeout(2500);
    ok((await p.locator(".field-sk [data-k]").count()) === 4 && /꿰뚫는 화살/.test(await p.getAttribute('[data-k="0"]', "aria-label")), "사냥터에 궁수 스킬 네 개");
    const S = () => p.evaluate(() => { const s = ADV_STAGE.scene; return { ...s.sk, cd: [...s.sk.cd] }; }), cd = (i) => p.waitForFunction((k) => ADV_STAGE.scene.sk.cd[k] > 0, i, { timeout: 9000 }).then(() => 1, () => 0);
    await p.keyboard.press("1"); ok(await cd(0), "1 번 키 → 가까운 몬스터에게 다가가 스킬");
    const a = await S(); ok(a.mp < 1000, "마나를 씀");
    await p.click('[data-k="2"]'); ok(await cd(2), "단추로 막기 스킬");
    const b = await S(); await p.click('[data-k="2"]'); await p.waitForTimeout(200); ok((await S()).cd[2] < b.cd[2], "다시 쓰기 시간 동안은 안 나감");
    // 스킬을 쉬지 않고 쓰며 25초 사냥한 것을 서버가 모두 인정하는가
    const now = () => p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))).then(() => p.waitForTimeout(700));
    const calm = () => p.waitForFunction(() => { const s = ADV_STAGE.scene; return !s.target && s.h.next == null; }); // 싸우던 것을 마저 잡아야 셈이 딱 맞는다
    await calm(); await now(); const k0 = +(await row(p)).kills;
    await p.evaluate(() => { window.__k = 0; const e = ADV_STAGE.emit; ADV_STAGE.emit = (k, v) => { if (k === "kill") window.__k++; return e(k, v); }; window.__bot = setInterval(() => { for (const i of [3, 1, 0]) ADV_STAGE.cast(i); ADV_STAGE.attack(); }, 100); });
    await p.waitForTimeout(25000); await p.evaluate(() => clearInterval(window.__bot)); await calm(); await p.waitForTimeout(900); await now();
    if (process.env.DBG) console.log(await p.evaluate(() => { const s = ADV_STAGE.scene, h = s.h; return JSON.stringify({ st: s.api.stats(), info: h.info, next: h.next, swing: h.swing, sk: s.sk, T: s.target && { hits: s.target.hits, hp: s.target.hp, d: Math.hypot(s.target.x - s.hero.x, s.target.y - s.hero.y) }, anim: s.hero.anim }); }));
    const saw = await p.evaluate(() => window.__k), paid = +(await row(p)).kills - k0;
    ok(saw >= 5 && paid === saw, `스킬로 잡은 것을 서버가 모두 인정 (화면 ${saw} · 서버 ${paid})`);
    await shut(p); await p.click("[data-home]"); await p.waitForFunction(() => ADV_STAGE.scene.mode === "town");
    await p.evaluate(() => { const s = ADV_STAGE.scene; s.meet(s.folk.find((f) => f.n === "guild")); }); await p.waitForSelector(".talk"); await p.click('[data-do="end"][data-k="1"]');
    ok(await p.isDisabled('#modal [data-do="ok"]'), "지금 직업으로는 전직 안 됨");
    await p.click('[data-j="0"]'); await p.click('#modal [data-do="ok"]'); await p.waitForTimeout(700);
    const d = await row(p); ok(d.job === 0 && d.level >= 9 && d.skills[0] === 2 && d.hp > c.hp, "세라에게 전직: 레벨 · 스킬은 그대로");
    ok(await p.waitForFunction(() => /w0/.test(ADV_STAGE.scene.hero.key), null, { timeout: 5000 }).then(() => 1, () => 0), "전직하면 모습도 바뀜");
    await unfold(p); await p.click('[data-go="skill"]'); ok(await p.isVisible('[data-skill="0"]:not(:disabled)'), "「스킬 강화」 알림 → 스킬 화면");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  async function boss(D, manual) {
    const p = await open(390, 780, null, false, D % 5);
    await shut(p);
    const c = await row(p), lv = [10, 25, 40, 55, 70, 80, 90, 100][D];
    await sql(`update adventure.characters set level=${lv}, skills='{7,7,6,6}', floors=${D * 10 + 9} where user_id=$1`, c.user_id);
    for (let d = 0; d <= D; d++) await sql(`insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,${d},${d < D ? 10 : 9},null)`, c.user_id);
    for (let s = 0; s < 36; s++) await sql(`select adventure.give_item($1,${D},${lv},4)`, c.user_id);
    if (D > 4) { await sql("update adventure.characters set skills = adventure.learn(adventure.cfg(), '{8,8,8,8,8,8,8}', level) where user_id=$1", c.user_id); await sql("update adventure.inventory set plus=9 where user_id=$1", c.user_id); await sql("select adventure.item_calc(id) from adventure.inventory where user_id=$1", c.user_id); }
    await reload(p); await shut(p);
    await p.click('[data-tab="bag"]'); await p.click("[data-best]"); await p.waitForTimeout(500); await shut(p);
    await p.click('[data-tab="hunt"]'); await p.click("#ribbon"); await p.click('[data-do="world"]'); await p.click(`.pin[data-z="${D}"]`); ok(/던전의 왕/.test(await p.textContent(".wm-info")) && !(await p.isDisabled('[data-do="go"]')), "지도에서 지역 고르기"); await p.click('[data-do="go"]');
    const land = ["forest", "mine", "crypt", "lava", "temple", "sky", "ice", "star"][D] + 1;
    await p.waitForFunction((n) => { const s = ADV_STAGE.scene; return s.place === n && s.mode === "hunt" && s.mobs.length >= 9; }, land); await unfold(p);
    ok((await row(p)).zone === D, `${D + 1}지역으로 옮겨 사냥`);
    ok(await p.evaluate((d) => { const s = ADV_STAGE.scene; return s.mobs.every((m) => ADV_BALANCE.mobs[m.id].zone === d && s.open(m.home.x, m.home.y)) && Object.keys(s.maps).filter((k) => k !== "town").length === 1 && document.querySelectorAll(".field-sk [data-k]").length === (d > 4 ? 7 : 4); }, D), `${D + 1}지역 땅 · 몬스터 · 스킬 단추 (떠난 지역은 내려놓음)`);
    await p.click("[data-auto]"); ok(await p.waitForFunction(() => +document.querySelector("#pend").textContent.replace(/\D/g, "") > 0, null, { timeout: 40000 }).then(() => 1, () => 0), `${D + 1}지역 자동 사냥으로 몬스터를 잡음`);
    if (process.env.SHOT) await p.screenshot({ path: `scratch/adventure/z${D}-hunt.png` });
    await p.click('[data-tab="dungeon"]'); await p.click(`[data-d="${D}"]`);
    ok(/권장 전투력.*첫 클리어 보상.*최고 기록.*오늘 남은 입장/s.test(await p.textContent("#panel")), `${D + 1}던전 입장 전 정보`);
    await p.click("[data-enter]");
    if (manual) await p.click("#f-auto");
    await p.waitForSelector("#boss-in", { state: "visible", timeout: 45000 });
    if (process.env.SHOT) { await p.waitForTimeout(3300); await p.screenshot({ path: `scratch/adventure/z${D}-boss.png` }); }
    if (manual) { await p.waitForTimeout(3900); const a = await p.textContent(`[data-s="0"] u`); await p.dispatchEvent('[data-s="0"]', "pointerdown"); await p.waitForTimeout(250); ok(!a && +(await p.textContent('[data-s="0"] u')) > 0, "직접 누른 스킬이 나감 (자동 끔)"); await p.click("#f-auto"); }
    await p.waitForSelector("#modal", { state: "visible", timeout: 95000 });
    ok(/승리/.test(await p.textContent("#modal")) && (await row(p)).floors === D * 10 + 10, `보스 ${D + 1} 처치 · 서버가 같은 결과로 인정`);
    ok((await p.evaluate(() => ADV_STAGE.fps)) > 45, `부드러움 ${Math.round(await p.evaluate(() => ADV_STAGE.fps))}fps`);
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  /** 입장할 때 밀린 사냥 보상이 와도 전투를 가리지 않는다 · 나가기 · 패배 */
  async function leave() {
    const p = await open(390, 844);
    await shut(p);
    const c = await row(p);
    await sql("insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,0,8,null)", c.user_id);
    await reload(p); await shut(p);
    await p.click('[data-tab="dungeon"]'); await p.click('[data-d="0"]');
    await sql(`update adventure.hunting_state set settled_at = settled_at - interval '1 hour' where user_id=$1`, c.user_id);
    await p.click("[data-enter]"); await p.waitForSelector("#f-auto"); await p.waitForTimeout(700);
    ok(await p.isHidden("#modal"), "입장 때 온 사냥 보상 창이 전투를 가리지 않음");
    await p.click("#f-quit"); await p.click('#modal [data-do="out"]');
    await p.waitForSelector("#modal", { state: "visible" });
    ok(/다녀오셨어요/.test(await p.textContent("#modal")), "나간 뒤에 미뤄 둔 보상 창이 뜸");
    ok((await sql("select status from adventure.battle_logs where user_id=$1", c.user_id))[0].status !== "win", "나가면 승리로 치지 않음");
    await shut(p);
    await sql("update adventure.characters set hp=20, atk=1, def=0 where user_id=$1", c.user_id);
    await p.click("[data-enter]");
    await p.waitForSelector("#modal .banner", { timeout: 100000 });
    ok(/다음에 다시/.test(await p.textContent("#modal")), "지면 패배 화면과 도움말");
    await p.click('#modal [data-do="grow"]');
    ok(await p.isVisible(".doll"), "장비 키우기 → 가방");
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  /** 마을에서 만나기: 두 사람이 동시에 들어와 서로 보고 · 인사하고 · 떠난다 */
  async function meet() {
    const [a, b] = await Promise.all([open(390, 844), open(1280, 760, null, false, 2)]); await shut(a); await shut(b);
    const nb = await b.textContent("#h-name"), na = await a.textContent("#h-name");
    const see = (p, n) => p.waitForFunction((k) => [...ADV_STAGE.scene.guests.values()].some((g) => g.im && g.tag.text === k), n, { timeout: 20000 }).then(() => 1, () => 0);
    const guest = (p, n, f) => p.evaluate(([k, s]) => { const g = [...ADV_STAGE.scene.guests.values()].find((q) => q.im && q.tag.text === k); return g && new Function("g", "return " + s)(g); }, [n, f]);
    ok((await see(a, nb)) && (await see(b, na)), "두 사람이 마을에서 서로 보임 · 이름표");
    ok(/w2/.test(await guest(a, nb, "g.key")), "직업에 맞는 모습");
    await b.evaluate(() => { const s = ADV_STAGE.scene, far = [[0, 0], [3, -1], [-3, -1], [0, 7], [4, -5], [-4, -5]].map(([x, y]) => ({ x, y })).filter((q) => s.open(q.x, q.y) && s.folk.every((f) => Math.hypot(f.x - q.x, f.y - q.y) > 2.5)).sort((m, n) => Math.hypot(n.x - s.hero.x, n.y - s.hero.y) - Math.hypot(m.x - s.hero.x, m.y - s.hero.y))[0]; s.walkTo(far); }); await b.waitForTimeout(9000);
    const me = await b.evaluate(() => ({ x: ADV_STAGE.scene.hero.x, y: ADV_STAGE.scene.hero.y })), at = await guest(a, nb, "({ x: g.x, y: g.y })");
    ok(Math.hypot(me.x - at.x, me.y - at.y) < 1.2, `걸어간 자리로 따라 걸음 (${JSON.stringify(me)} · ${JSON.stringify(at)})`);
    await b.click("[data-hi]"); ok((await b.locator(".says button").count()) === 8 && !(await b.locator("#modal input, #modal textarea").count()), "정해진 인사 여덟 가지 · 글 쓰는 칸 없음");
    if (process.env.SHOT) await b.screenshot({ path: "scratch/adventure/says.png" });
    await b.click('.says [data-i="2"]');
    ok(await a.waitForFunction((k) => [...ADV_STAGE.scene.guests.values()].some((g) => g.bubble && g.tag.text === k && /같이 보스/.test(g.bubble.text)), nb, { timeout: 9000 }).then(() => 1, () => 0), "인사말이 상대 화면에 말풍선으로");
    ok(await b.evaluate(() => !!ADV_STAGE.scene.hero.bubble), "내 머리 위에도 말풍선");
    if (process.env.SHOT) { await a.evaluate(() => { const s = ADV_STAGE.scene, g = [...s.guests.values()][0]; s.walkTo({ x: g.x + 1.6, y: g.y - 0.6 }); }); await a.waitForTimeout(2500); await a.screenshot({ path: "scratch/adventure/meet-390.png" }); await b.screenshot({ path: "scratch/adventure/meet-1280.png" }); }
    const id = await guest(a, nb, "g.id"); await a.evaluate((i) => ADV_STAGE.emit("pal", i), id); await a.waitForSelector("#modal .pose"); ok((await a.textContent("#modal")).includes(nb), "이웃을 누르면 그 사람 소개");
    await a.click('#modal [data-do="friend"]'); await a.waitForFunction(() => /친구 끊기/.test(document.querySelector("#modal").textContent)); ok(await fits(a), "소개 창에서 친구 등록"); await a.click("#modal .x");
    ok((await a.evaluate(() => ADV_STAGE.fps)) > 45, `사람이 있어도 부드러움 ${Math.round(await a.evaluate(() => ADV_STAGE.fps))}fps`);
    await field(b); ok(await a.waitForFunction((k) => ![...ADV_STAGE.scene.guests.values()].some((g) => g.im && g.tag.text === k), nb, { timeout: 25000 }).then(() => 1, () => 0), "사냥 나가면 마을에서 사라짐");
    ok(!(await guest(b, na, "1")), "마을에 있는 사람은 사냥터에서 안 보임");
    await field(a); ok((await see(a, nb)) && (await see(b, na)), "같은 사냥터에 가면 서로 보임");
    await b.evaluate(() => { const s = ADV_STAGE.scene; s.walkTo(s.near(s.hero.x + 4, s.hero.y + 1)); }); await b.waitForTimeout(9000);
    const fm = await b.evaluate(() => ({ x: ADV_STAGE.scene.hero.x, y: ADV_STAGE.scene.hero.y })), fa = await guest(a, nb, "({ x: g.x, y: g.y })");
    ok(Math.hypot(fm.x - fa.x, fm.y - fa.y) < 1.5, `사냥터에서도 따라 걸음 (${JSON.stringify(fm)} · ${JSON.stringify(fa)})`);
    ok(!/이웃/.test(await a.textContent("#ribbon span")) && (await a.evaluate(() => ADV_STAGE.scene.mobs.length)) > 0, "지도 이름에 이웃 수 없음 · 몬스터는 그대로");
    await a.click("#ribbon"); await a.click('[data-do="world"]'); ok(/친구 1명/.test(await a.textContent('.pin[data-z="0"]')) && /친구 1명/.test(await a.textContent('.spots button.on')) && (await a.textContent('#modal [data-do="pal"]')).includes(nb) && (await fits(a)), "세계 지도에 친구가 있는 곳");
    if (process.env.SHOT) await a.screenshot({ path: "scratch/adventure/meet-map-390.png" }); await a.click('[data-do="area"]'); if (process.env.SHOT) { await a.waitForTimeout(400); await a.screenshot({ path: "scratch/adventure/meet-area-390.png" }); } await a.click("#modal .x");
    await b.click("#ribbon"); await b.click('[data-do="world"]'); ok(!/친구 \d|명/.test(await b.textContent('.pin[data-z="0"]')) && !(await b.locator('#modal [data-do="pal"]').count()), "등록하지 않은 사람은 지도에 안 보임"); await b.click("#modal .x");
    if (process.env.SHOT) { await a.evaluate(() => { const s = ADV_STAGE.scene, g = [...s.guests.values()][0]; s.walkTo(s.near(g.x - 1.6, g.y - 0.6)); }); await a.waitForTimeout(3000); await a.screenshot({ path: "scratch/adventure/meet-field-390.png" }); await b.screenshot({ path: "scratch/adventure/meet-field-1280.png" }); }
    ok((await a.evaluate(() => ADV_STAGE.fps)) > 45, `사냥터에 이웃이 있어도 부드러움 ${Math.round(await a.evaluate(() => ADV_STAGE.fps))}fps`);
    await a.click("[data-home]"); await a.waitForFunction(() => ADV_STAGE.scene.mode === "town"); ok(!(await a.evaluate((k) => [...ADV_STAGE.scene.guests.values()].some((g) => g.im && g.tag.text === k), nb)), "마을로 돌아오면 사냥터 이웃은 안 보임");
    for (const p of [a, b]) { ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.context().close(); }
  }

  /** (보스 체력은 서버에 남으니 개발 서버를 새로 켜고 한 번만) 함께 보스 잡기: 두 사람이 따로 싸워 같은 체력을 깎고 · 둘 다 보상 */
  async function raid() {
    const [a, b] = await Promise.all([open(360, 640), open(1280, 760, null, false, 1)]); await shut(a); await shut(b);
    await unfold(a); await a.click('[data-go="raid"]'); await a.waitForSelector(".raid"); await a.waitForTimeout(400);
    ok(/함께 보스/.test(await a.textContent("#modal")) && /도전하기 \(3번/.test(await a.textContent("#modal")) && (await fits(a)), "할 일에서 함께 보스 창 열기");
    if (process.env.SHOT) await a.screenshot({ path: "scratch/adventure/raid-360.png" });
    await b.click('[data-tab="dungeon"]'); await b.click("[data-raid]"); await b.waitForSelector(".raid");
    if (process.env.SHOT) await b.screenshot({ path: "scratch/adventure/raid-1280.png" });
    await Promise.all([a, b].map((p) => p.click('[data-do="fight"]')));
    await Promise.all([a, b].map((p) => p.waitForSelector("#boss-in", { state: "visible", timeout: 20000 })));
    if (process.env.SHOT) { await a.waitForTimeout(6000); await a.screenshot({ path: "scratch/adventure/raid-fight-360.png" }); await b.screenshot({ path: "scratch/adventure/raid-fight-1280.png" }); }
    await Promise.all([a, b].map((p) => p.waitForSelector("#modal .banner", { timeout: 110000 })));
    for (const p of [a, b]) ok(/체력 [\d,]+ 을 깎았어요/.test(await p.textContent("#modal")), "전투가 끝나고 깎은 체력이 나옴 · 서버가 인정");
    if (process.env.SHOT) await a.screenshot({ path: "scratch/adventure/raid-result.png" });
    const s = (await sql("select lv, hp from adventure.raids"))[0], h = await sql("select sum(pts)::int n, count(*)::int c from adventure.raid_hits where pts > 0");
    ok(s.lv === 2 && s.hp === 4500 - h[0].n && h[0].c === 2, `둘이 깎은 만큼 한 보스에서 빠짐 (${JSON.stringify([s, h[0]])})`);
    for (const p of [a, b]) {
      await p.click('#modal [data-do="see"]'); await p.waitForSelector('[data-do="gift"]'); const g = +(await row(p)).gold;
      await p.click('[data-do="gift"]'); await p.waitForTimeout(900);
      ok(+(await row(p)).gold > g && !(await p.locator('[data-do="gift"]').count()), "함께 싸운 사람 모두 보상을 한 번씩 받음");
      if (process.env.SHOT && p === b) await p.screenshot({ path: "scratch/adventure/raid-after.png" });
      while (await p.isVisible("#modal")) { await p.click("#modal .x"); await p.waitForTimeout(150); } ok(await p.waitForFunction(() => ADV_STAGE.scene.mode === "town", null, { timeout: 8000 }).then(() => 1, () => 0), "전투가 끝나면 마을로");
      ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.context().close();
    }
  }

  /** 레벨 14 · 24 · 36 스킬 · 직업마다 다른 막기 · 스킬 설명 창. 다섯 직업을 각각 */
  async function late(j) {
    const phone = j === 1, p = await open(phone ? 390 : 1280, phone ? 780 : 760, null, false, j);
    await shut(p);
    const c = await row(p), K = await p.evaluate((q) => ADV_BALANCE.jobs[q].skills, j);
    ok(c.skills.length === 7 && c.skills.slice(4).every((v) => !v), "처음에는 나중 스킬이 잠겨 있음");
    await p.click('[data-tab="hero"]'); await p.click("[data-book]");
    ok((await p.locator(".book .li").count()) === 7 && (await p.locator(".book").textContent()).includes("레벨 36에 배움"), "스킬 설명 창: 못 배운 것까지 일곱 개");
    await p.click(`#modal [data-j="${(j + 1) % 5}"]`); ok((await p.locator(".book b").first().textContent()) !== K[0].name, "설명 창에서 다른 직업도 봄");
    ok(await p.evaluate(() => { const r = document.querySelector(".modal-box").getBoundingClientRect(), i = document.querySelector(".modal-in"); i.scrollTop = 9999; return r.right <= innerWidth + 1 && r.top >= 0 && document.querySelector("#modal .btns .btn").getBoundingClientRect().bottom <= innerHeight; }), "설명 창이 화면 안에, 끝까지 내려짐");
    await p.click("#modal .x"); ok(!(await p.isVisible("#modal")), "✕ 로 닫힘");
    // 예전 사람(스킬 네 칸)이 그대로 놀 수 있고, 레벨이 되면 배운다
    await sql("update adventure.characters set level=39, xp=0, skills='{4,4,4,4}', floors=20, gold=99999999 where user_id=$1", c.user_id);
    for (let s = 0; s < 18; s++) await sql("select adventure.give_item($1,2,36,2)", c.user_id);
    await reload(p); await shut(p); await p.click('[data-tab="bag"]'); await p.click("[data-best]"); await p.waitForTimeout(600); await shut(p); await p.click('[data-tab="hunt"]'); await field(p); await p.waitForTimeout(600);
    ok((await p.locator(".field-sk [data-k]").count()) === 4, "네 칸짜리 예전 저장도 그대로 열림");
    await sql("update adventure.characters set mats='{12,34,5,678,90}' where user_id=$1", c.user_id); await reload(p); await shut(p); await p.click('[data-tab="hero"]');
    for (const k of await p.locator('[data-sub="hero"]').evaluateAll((l) => l.map((b) => b.dataset.to))) { await p.click(`[data-sub="hero"][data-to="${k}"]`); ok(/빛나는 결정/.test(await p.textContent(".mats-bar")) && /678연구 노트/.test(await p.textContent(".mats-bar")) && /90펫 조각/.test(await p.textContent(".mats-bar")) && (await fits(p)), `캐릭터 창 ${k}: 모은 재료 다섯 가지`); if (process.env.SHOT && ["info", "pet"].includes(k) || process.env.SHOT && k === "") await p.screenshot({ path: `scratch/adventure/mats-${phone ? 390 : 1280}-${k}.png` }); }
    await p.click(".mats-bar"); ok(/펫 조각 \d+/.test(await p.textContent("#modal")), "누르면 얻는 곳까지"); if (process.env.SHOT) await p.screenshot({ path: `scratch/adventure/mats-${phone ? 390 : 1280}-box.png` }); await p.click("#modal .x"); await p.locator('[data-sub="hero"]').first().click();
    await sql("select adventure.gain($1, (adventure.cfg()->'xpNeed'->>39)::bigint, 0)", c.user_id);
    ok((await row(p)).skills.join() === "4,4,4,4,1,1,1", "레벨이 오르면 세 스킬을 배움 " + (await row(p)).skills);
    await sql("insert into adventure.dungeon_records(user_id,dungeon,best_floor,day) values ($1,2,9,now()::date - 1) on conflict (user_id,dungeon) do update set best_floor=9", c.user_id); // 보스 층에서 큰 기술까지 쓰게
    await reload(p); await shut(p); await p.click("[data-tab=hunt]"); if (await p.isVisible("[data-out]")) await field(p); else await unfold(p); await p.waitForTimeout(1500);
    ok((await p.locator(".field-sk [data-k]").count()) === 7 && (await fits(p)), "배우면 단추 세 개가 윗줄에, 화면 안에");
    ok(await p.evaluate(() => { const R = [...document.querySelectorAll(".acts button")].filter((b) => b.checkVisibility()).map((b) => b.getBoundingClientRect()); return R.every((a, i) => R.every((b, k) => k <= i || Math.min(a.right, b.right) - Math.max(a.left, b.left) < 6 || Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < 8)); }), "단추끼리 안 겹침");
    for (const i of [4, 5, 6]) {
      await p.evaluate(() => { const k = ADV_STAGE.scene.sk; k.mp = 1000; k.cd.fill(0); });
      if (phone) await p.tap(`[data-k="${i}"]`); else await p.keyboard.press(String(i + 3));
      ok(await p.waitForFunction((q) => ADV_STAGE.scene.sk.cd[q] > 0, i, { timeout: 12000 }).then(() => 1, () => 0), `사냥터에서 「${K[i].name}」`);
      await p.waitForTimeout(2000);
    }
    // 막기: 전사는 줄이고, 궁수는 피하고, 마법사는 보호막이 대신 맞는다
    const g = await p.evaluate(async () => {
      const s = ADV_STAGE.scene, m = s.mobs.find((o) => !o.dead), pow = ADV_BALANCE.mobs[m.id], keep = pow.atk; let miss = 0;
      const d = s.dodge; s.dodge = function () { miss++; }; const ex = s.ex; s.ex = (k) => (k === "eva" ? 0 : ex.call(s, k)); // 장비 옵션의 우연한 회피는 빼고 막기만 잰다
      pow.atk = 60; s.sk.guard = 1e6; s.sk.shield = 0.02; const h0 = ADV_STAGE.hp(); for (let i = 0; i < 60; i++) s.hurt(m);
      const r = { miss, drop: h0 - ADV_STAGE.hp(), left: s.sk.shield, guard: s.sk.guard }; s.dodge = d; s.ex = ex; s.sk.guard = 0; pow.atk = keep; return r;
    });
    ok(j === 1 ? g.miss > 10 && g.miss < 50 : g.miss === 0, `막기: ${["줄이기", "피하기", "보호막", "줄이기", "맞받아치기"][j]} ${JSON.stringify(g)}`);
    if (j === 2) ok(g.left <= 0 && g.guard === 0, "보호막은 정해진 만큼 맞으면 깨짐");
    // 자동 사냥으로 새 스킬까지 써도 서버가 모두 인정
    await p.evaluate(() => { window.__k = 0; const e = ADV_STAGE.emit; ADV_STAGE.emit = (k, v) => { if (k === "kill") window.__k++; return e(k, v); }; });
    const now = () => p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))).then(() => p.waitForTimeout(800)), calm = () => p.waitForFunction(() => { const s = ADV_STAGE.scene; return !s.target && s.h.next == null; }, null, { timeout: 15000 }).catch(() => {});
    await calm(); await p.waitForTimeout(1500); await now(); const k0 = +(await row(p)).kills, w0 = await p.evaluate(() => window.__k);
    await p.evaluate(() => { window.__bot = setInterval(() => { for (const i of [6, 5, 4, 3, 1, 0]) ADV_STAGE.cast(i); ADV_STAGE.attack(); }, 100); });
    await p.waitForTimeout(15000); await p.evaluate(() => clearInterval(window.__bot)); await calm(); await p.waitForTimeout(1800); await now();
    const saw = (await p.evaluate(() => window.__k)) - w0, paid = +(await row(p)).kills - k0;
    ok(saw >= 3 && paid === saw, `새 스킬로 잡은 것도 서버가 인정 (화면 ${saw} · 서버 ${paid})`);
    // 던전: 일곱 스킬을 모두 쓰고 서버 계산과 결과가 같아야 이긴다
    await shut(p); await p.click('[data-tab="dungeon"]'); await p.click('[data-d="2"]'); await p.click("[data-enter]"); await p.waitForSelector("#fight:not([hidden])");
    ok((await p.locator("#f-skills [data-s]").count()) === 7 && (await fits(p)), "던전에도 단추 일곱 개, 화면 안에");
    ok(await p.evaluate(() => { const a = document.querySelector("#f-skills .late").getBoundingClientRect(), b = document.querySelector("#f-pots").getBoundingClientRect(); return a.right <= b.left + 1; }), "큰 기술과 물약이 안 겹침");
    await p.evaluate(() => { window.__used = new Set(); const e = ADV_STAGE.emit; ADV_STAGE.emit = (k, v) => { if (k === "fight" && v.k === "cast") window.__used.add(v.s); return e(k, v); }; });
    if (!(await p.evaluate(() => document.querySelector("#f-auto").classList.contains("on")))) await p.click("#f-auto");
    await p.waitForSelector("#modal:not([hidden])", { timeout: 90000 });
    ok(/클리어|승리|이겼|성공/.test(await p.textContent("#modal")) || (await sql("select status from adventure.battle_logs where user_id=$1 order by started_at desc limit 1", c.user_id))[0].status === "win", "던전 결과를 서버도 똑같이 인정");
    ok(await p.evaluate(() => [...window.__used].some((s) => s > 3)), "자동 스킬이 새 스킬도 씀 " + (await p.evaluate(() => [...window.__used].join())));
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | "));
  }

  /** 한꺼번에 팔기: 희귀는 켰을 때만 · 잠근 것 · 영웅은 남음 */
  async function junk() {
    const p = await open(360, 640); await shut(p); const c = await row(p);
    await sql("update adventure.characters set level=30, gold=0 where user_id=$1", c.user_id);
    await sql("select adventure.give_item($1,2,30,3,'hunt',0)", c.user_id);
    await reload(p); await shut(p); await p.click('[data-tab="bag"]'); await p.click("[data-best]"); await p.waitForTimeout(600); await shut(p);
    await sql("delete from adventure.inventory i where user_id=$1 and not exists (select 1 from adventure.equipment e where e.item_id=i.id)", c.user_id);
    for (const [r, n] of [[0, 3], [2, 6], [3, 1]]) for (let i = 0; i < n; i++) await sql("select adventure.give_item($1,0,1,$2,'hunt',0)", c.user_id, r);
    await sql("update adventure.inventory i set set_id=case when id=(select min(id) from adventure.inventory where user_id=$1 and rarity=2) then 0 end where user_id=$1 and not exists (select 1 from adventure.equipment e where e.item_id=i.id)", c.user_id); // 희귀 하나는 세트
    await sql("update adventure.inventory set locked=true where id=(select max(id) from adventure.inventory where user_id=$1 and rarity=2)", c.user_id);
    await sql("update adventure.hunting_state set settled_at = settled_at + interval '1 hour' where user_id=$1", c.user_id); // 그사이 사냥에서 장비가 안 떨어지게
    const left = async () => (await sql("select string_agg(rarity::text || case when locked then 'L' else '' end, ',' order by rarity, locked) s from adventure.inventory i where user_id=$1 and not exists (select 1 from adventure.equipment e where e.item_id=i.id)", c.user_id))[0].s;
    await reload(p); await shut(p); await p.click('[data-tab="bag"]'); await p.click("[data-junk]");
    const say = () => p.textContent("#modal"), pick = p.locator('[data-do="rare"]');
    ok(/장비 3개를/.test(await say()) && /희귀 4개도/.test(await say()) && (await pick.getAttribute("aria-pressed")) === "false", "한꺼번에 팔기: 처음에는 일반 · 고급만");
    await pick.click(); ok(/장비 7개를/.test(await say()) && (await pick.getAttribute("aria-pressed")) === "true", "희귀를 켜면 함께 셈");
    await p.waitForTimeout(400); // 창이 튀어나오는 움직임이 끝난 뒤
    ok(await p.evaluate(() => { const b = document.querySelector(".modal-box").getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && [...document.querySelectorAll("#modal button:not(.x)")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right; }); }), "휴대폰(360)에서 창이 화면 안에");
    if (process.env.SHOT) await p.screenshot({ path: "scratch/adventure/junk.png" });
    await pick.click(); ok(/장비 3개를/.test(await say()), "다시 끄면 희귀는 빠짐"); await p.click('#modal [data-do="yes"]'); await p.waitForTimeout(600);
    ok((await left()) === "2,2,2,2,2,2L,3", "끄고 팔면 희귀는 그대로 " + (await left()));
    await p.click("[data-junk]"); ok(await p.isDisabled('#modal [data-do="yes"]'), "희귀만 남았을 때도 창이 열리고, 켜기 전에는 못 팖"); await pick.click(); await p.click('#modal [data-do="yes"]'); await p.waitForTimeout(600);
    ok((await left()) === "2,2L,3" && +(await row(p)).gold > 0, "켜고 팔면 희귀까지 · 잠근 것 · 세트 · 영웅은 남음 " + (await left()));
    ok(!p.errs.length, "오류 없음 " + p.errs.join(" | ")); await p.close();
  }

  const jobs = { basics, junk, late0: () => late(0), late1: () => late(1), late2: () => late(2), late3: () => late(3), late4: () => late(4), village, folds, map, fields, roads, skills, network, social, leave, meet, raid, boss0: () => boss(0, true), boss1: () => boss(1), boss2: () => boss(2), boss3: () => boss(3), boss4: () => boss(4), boss5: () => boss(5), boss6: () => boss(6), boss7: () => boss(7) };
  // 시계를 앞으로 돌리는 basics 가 다른 점검의 시간을 흔들지 않게 먼저, 나머지는 함께
  const only = process.argv.slice(2); // 이름을 주면 그 점검만: node test-today-adventure.js skills village
  const run = (k) => { const l = []; return mine.run(l, jobs[k]).catch((e) => ok(false, `${k} 중단: ${e.message.split("\n").slice(0, 4).join(" ")}`)).finally(() => Promise.all(l.map((p) => p.close().catch(() => {})))); };
  if (!only.length || only.includes("basics")) await run("basics");
  const rest = Object.keys(jobs).slice(1).filter((k) => !only.length || only.includes(k)); // 세 개씩: 더 많이 열면 컴퓨터가 못 따라가 가짜 실패가 난다
  await Promise.all(Array.from({ length: 3 }, async () => { while (rest.length) await run(rest.shift()); }));
  await br.close();
  console.log(`${n - bad}/${n} 통과`);
  process.exit(bad ? 1 : 0);
})();
