/** 운영 중인 옛 서버에 캐릭터가 있을 때 새 서버로 옮겨도 그대로인가: node scripts/today-adventure/test-upgrade.js [옛 커밋] */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { open, now } = require("./local-db.js");
const OLD = process.argv[2] || "32d8329", show = (f) => execFileSync("git", ["show", `${OLD}:${f}`], { encoding: "utf8", maxBuffer: 1e8 });
let bad = 0;
const gate = [1, 10, 20, 30, 40]; // 예전 지역이 열리던 레벨
const check = (name, ok, more = "") => { console.log(`${ok ? "✅" : "❌"} ${name}`, ok ? "" : more); if (!ok) bad++; };

(async () => {
  // 옛 balance.js 와 build-sql.js 를 그대로 꺼내 옛 설정을 만든다
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adv-old-"));
  for (const f of ["games/today-adventure/balance.js", "scripts/today-adventure/build-sql.js"]) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), show(f)); }
  const { db, call: raw, newUser } = await open([show("scripts/today-adventure/schema.sql"), show("scripts/today-adventure/grow.sql"), require(path.join(dir, "scripts/today-adventure/build-sql.js"))]);
  const O = require(path.join(dir, "games/today-adventure/balance.js")), split = !!O.fields; // split: 사냥터 20곳으로 나뉜 뒤의 서버
  let ver = O.version; const call = (u, a, p, r) => raw(u, a, { v: ver, ...p }, r); // 옛 화면의 번호로 부르다가 올린 뒤 새 번호로
  if (split) O.zones.forEach((z, i) => { gate[i] = z.minLevel; });
  const all = async (s, p) => (await db.query(s, p)).rows, U = [];
  for (const lv of [1, 5, 10, 11, 25, 44, 60, ...(split ? [79, 80] : [])]) for (const job of [0, 1, 2]) {
    const u = await newUser(); await call(u, "boot"); await call(u, "job", { job });
    await db.query("update adventure.characters set level = $2::int, gold = 1234 + $2::int, skills = adventure.learn(adventure.cfg(), skills, $2::int) where user_id = $1", [u, lv]);
    for (let s = 0; s < 6; s++) await db.query("select adventure.give_item($1, $2, $3, $4)", [u, Math.min(4, Math.floor(lv / 10)), lv, s % 5]);
    await call(u, "equip_best"); U.push({ u, lv, job });
  }
  // 지역마다 들어가 있던 사람: 예전 규칙(레벨 1·10·20·30·40 + 앞 보스)으로 열렸던 곳은 계속 갈 수 있어야 한다
  for (const x of U) { x.old = [0, 1, 2, 3, 4].filter((z) => x.lv >= gate[z] && Math.floor(x.lv / 10) >= z).pop(); await db.query("update adventure.characters set floors = $2 where user_id = $1", [x.u, x.old * 10]); const r = await call(x.u, "zone", { zone: x.old }); if (!r.ok) throw new Error("옛 서버에서 지역을 못 옮김 " + x.lv); }
  // 자라난 것들: 펫 · 도감 · 연구 · 탑 · 던전 기록 · 탐험 · 장식 · 함께 보스 · 복구 코드
  for (const { u, lv, old } of U.filter((x) => x.lv > 10)) {
    await db.query("update adventure.characters set mats = '{900,80,20,90,400}', research = '{3,2,1,0,1,0}', traits = '{\"0\":[2,0,0,0,0,0,0,0,0,0,0,0]}' where user_id = $1", [u]);
    for (const a of [["egg"], ["pet", { pet: null }], ["code_new"]]) await call(u, ...a);
    if (split) await db.query("insert into adventure.explore (user_id, field, kills, elites, rares, found) values ($1, 0, 120, 3, 1, '{0,1}') on conflict (user_id, field) do update set kills = 120", [u]);
    await db.query("insert into adventure.tower_records (user_id, best) values ($1, $2) on conflict (user_id) do update set best = excluded.best", [u, lv]);
    for (let d = 0; d < old; d++) await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor, best_ticks) values ($1, $2, 10, 321) on conflict (user_id, dungeon) do update set best_floor = 10", [u, d]);
    await db.query("select adventure.recalc($1)", [u]);
  }
  const tables = (await all("select table_name t, array_agg(column_name::text order by ordinal_position) c from information_schema.columns where table_schema = 'adventure' and table_name in (select tablename from pg_tables where schemaname = 'adventure') and table_name not in ('config', 'ops', 'hunting_state', 'characters', 'inventory') group by 1 order by 1"));
  const whole = async () => { const o = {}; for (const { t, c } of tables) o[t] = await all(`select ${c.map((k) => `"${k}"`)} from adventure."${t}" q order by q::text`.replace("order by q::text", `order by ${c.map((_, i) => i + 1)}`)); return o; };
  const fresh = await newUser(); await call(fresh, "boot"); // 직업을 고르기 전에 나간 사람
  const FIX = "user_id, name, job, level, xp, gold, skills, floors, kills", ST = "user_id, atk, def, hp, crit, aspd, power";
  const snap = async () => ({ fix: await all(`select ${FIX} from adventure.characters order by 1`), st: await all(`select ${ST} from adventure.characters order by 1`), inv: await all("select id, user_id, slot, tier, ilvl, rarity, roll, subs, plus, atk, def, hp, crit, aspd from adventure.inventory order by id"), eq: await all("select * from adventure.equipment order by user_id, slot") });
  const same = (a, b) => JSON.stringify(a, (k, v) => (typeof v === "bigint" ? String(v) : v)) === JSON.stringify(b, (k, v) => (typeof v === "bigint" ? String(v) : v));
  const W = await whole(), A = await snap(), low = new Set([fresh, ...U.filter((x) => x.lv <= 10).map((x) => x.u)]);
  for (const round of [1, 2]) {
    for (const q of now()) await db.exec(q);
    const Z = await snap(), pick = (s, f) => s.st.filter((r) => f(low.has(r.user_id)));
    check(`${round}번째 올림: 이름 · 직업 · 레벨 · 경험치 · 골드 · 스킬 · 층 그대로 (${U.length + 1}명)`, same(A.fix, Z.fix));
    // 도감은 가방에 있던 장비로 빈칸이 채워질 수 있다(원래 동작): 있던 줄이 빠지거나 바뀌지 않았는지 본다
    { const n = await whole(), diff = tables.filter(({ t }) => !same(W[t], t === "codex" ? n[t].filter((r) => W[t].some((o) => o.user_id === r.user_id && o.key === r.key)) : n[t])).map((q) => q.t); check(`${round}번째 올림: 표 ${tables.length}개(펫 ${W.pets.length} · 도감 ${W.codex.length} · 던전 ${W.dungeon_records.length} · 탑 ${W.tower_records.length} …)의 옛 칸이 그대로`, !diff.length && W.pets.length > 0 && W.dungeon_records.length > 0, diff); }
    check(`${round}번째 올림: 장비 ${A.inv.length}개 · 착용 그대로`, A.inv.length > 0 && same(A.inv, Z.inv) && same(A.eq, Z.eq));
    check(`${round}번째 올림: 레벨 10 이하는 능력도 그대로`, same(pick(A, (x) => x), pick(Z, (x) => x)));
    check(`${round}번째 올림: 레벨 11 이상은 약해지지 않음`, A.st.every((o, i) => ["atk", "def", "hp", "crit", "aspd", "power"].every((k) => Number(Z.st[i][k]) >= Number(o[k]))), JSON.stringify(A.st.map((o, i) => [o, Z.st[i]]).filter(([o, z]) => Number(z.power) < Number(o.power))));
  }
  ver = require("../../games/today-adventure/balance.js").version;
  let ok = 0;
  for (const { u, lv, job } of U) { const r = await call(u, "boot"); if (r.ok && r.me && r.me.level === lv && r.me.job === job) ok++; else console.log(lv, job, JSON.stringify(r).slice(0, 200)); }
  check("옮긴 뒤 모두 그대로 다시 들어옴", ok === U.length, ok);
  const B = require("../../games/today-adventure/balance.js"); let open_ = 0, fit = 0;
  for (const x of U) {
    const r = await call(x.u, "boot"), f = B.fields[r.me.hunt.zone * 4 + r.me.hunt.spot];
    if (f.zone === x.old && f.lv[0] <= x.lv + 1 || f.lv[0] <= x.lv) fit++; else console.log("사냥터", x.lv, f.name);
    let all = split || r.me.oldZone === x.old; for (let z = 0; z <= x.old; z++) all = all && (await call(x.u, "zone", { zone: z, spot: 0 })).ok && (x.lv < B.grow.open.forge || (await call(x.u, "enter", { dungeon: z, floor: 1 })).ok); if (all) open_++; else console.log("닫힘", x.lv, x.old, r.me.oldZone);
  }
  check("예전에 갈 수 있던 지역 · 던전은 모두 계속 열려 있음", open_ === U.length, open_);
  check("지금 레벨에 맞는 사냥터로 옮겨 줌", fit === U.length, fit);
  { const snap = async () => JSON.stringify((await db.query("select c.gold, c.xp, c.level, h.* from adventure.characters c join adventure.hunting_state h using (user_id) order by 1, 2")).rows), a = await snap(), e = [await call(U[20].u, "sync", { v: undefined }), await call(U[20].u, "zone", { zone: 0, v: "1" })];
    check("배포 전에 열어 둔 화면은 기록을 바꾸지 않고 다시 접속하게 함", e.map((x) => x.error).join() === "auth,old" && a === (await snap()), e); }
  const r = await call(fresh, "job", { job: 4 }); check("직업을 안 고른 사람도 새 직업을 고를 수 있음", r.ok, JSON.stringify(r).slice(0, 200));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad ? `실패 ${bad}` : "모두 통과"); process.exit(bad ? 1 : 0);
})();
