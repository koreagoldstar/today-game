/** 운영 중인 옛 서버에 캐릭터가 있을 때 새 서버로 옮겨도 그대로인가: node scripts/today-adventure/test-upgrade.js [옛 커밋] */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { open, now } = require("./local-db.js");
const OLD = process.argv[2] || "b828edf", show = (f) => execFileSync("git", ["show", `${OLD}:${f}`], { encoding: "utf8", maxBuffer: 1e8 });
let bad = 0;
const check = (name, ok, more = "") => { console.log(`${ok ? "✅" : "❌"} ${name}`, ok ? "" : more); if (!ok) bad++; };

(async () => {
  // 옛 balance.js 와 build-sql.js 를 그대로 꺼내 옛 설정을 만든다
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adv-old-"));
  for (const f of ["games/today-adventure/balance.js", "scripts/today-adventure/build-sql.js"]) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), show(f)); }
  const { db, call, newUser } = await open([show("scripts/today-adventure/schema.sql"), show("scripts/today-adventure/grow.sql"), require(path.join(dir, "scripts/today-adventure/build-sql.js"))]);
  const all = async (s, p) => (await db.query(s, p)).rows, U = [];
  for (const lv of [1, 5, 10, 11, 25, 44, 60]) for (const job of [0, 1, 2]) {
    const u = await newUser(); await call(u, "boot"); await call(u, "job", { job });
    await db.query("update adventure.characters set level = $2::int, gold = 1234 + $2::int, skills = adventure.learn(adventure.cfg(), skills, $2::int) where user_id = $1", [u, lv]);
    for (let s = 0; s < 6; s++) await db.query("select adventure.give_item($1, $2, $3, $4)", [u, Math.min(4, Math.floor(lv / 10)), lv, s % 5]);
    await call(u, "equip_best"); U.push({ u, lv, job });
  }
  // 지역마다 들어가 있던 사람: 예전 규칙(레벨 1·10·20·30·40 + 앞 보스)으로 열렸던 곳은 계속 갈 수 있어야 한다
  for (const x of U) { x.old = [0, 1, 2, 3, 4].filter((z) => x.lv >= [1, 10, 20, 30, 40][z] && Math.floor(x.lv / 10) >= z).pop(); await db.query("update adventure.characters set floors = $2 where user_id = $1", [x.u, x.old * 10]); const r = await call(x.u, "zone", { zone: x.old }); if (!r.ok) throw new Error("옛 서버에서 지역을 못 옮김 " + x.lv); }
  const fresh = await newUser(); await call(fresh, "boot"); // 직업을 고르기 전에 나간 사람
  const FIX = "user_id, name, job, level, xp, gold, skills, floors, kills", ST = "user_id, atk, def, hp, crit, aspd, power";
  const snap = async () => ({ fix: await all(`select ${FIX} from adventure.characters order by 1`), st: await all(`select ${ST} from adventure.characters order by 1`), inv: await all("select id, user_id, slot, tier, ilvl, rarity, roll, subs, plus, atk, def, hp, crit, aspd from adventure.inventory order by id"), eq: await all("select * from adventure.equipment order by user_id, slot") });
  const same = (a, b) => JSON.stringify(a, (k, v) => (typeof v === "bigint" ? String(v) : v)) === JSON.stringify(b, (k, v) => (typeof v === "bigint" ? String(v) : v));
  const A = await snap(), low = new Set([fresh, ...U.filter((x) => x.lv <= 10).map((x) => x.u)]);
  for (const round of [1, 2]) {
    for (const q of now()) await db.exec(q);
    const Z = await snap(), pick = (s, f) => s.st.filter((r) => f(low.has(r.user_id)));
    check(`${round}번째 올림: 이름 · 직업 · 레벨 · 경험치 · 골드 · 스킬 · 층 그대로 (${U.length + 1}명)`, same(A.fix, Z.fix));
    check(`${round}번째 올림: 장비 ${A.inv.length}개 · 착용 그대로`, A.inv.length > 0 && same(A.inv, Z.inv) && same(A.eq, Z.eq));
    check(`${round}번째 올림: 레벨 10 이하는 능력도 그대로`, same(pick(A, (x) => x), pick(Z, (x) => x)));
    check(`${round}번째 올림: 레벨 11 이상은 약해지지 않음`, A.st.every((o, i) => ["atk", "def", "hp", "crit", "aspd", "power"].every((k) => Number(Z.st[i][k]) >= Number(o[k]))), JSON.stringify(A.st.map((o, i) => [o, Z.st[i]]).filter(([o, z]) => Number(z.power) < Number(o.power))));
  }
  let ok = 0;
  for (const { u, lv, job } of U) { const r = await call(u, "boot"); if (r.ok && r.me && r.me.level === lv && r.me.job === job) ok++; else console.log(lv, job, JSON.stringify(r).slice(0, 200)); }
  check("옮긴 뒤 모두 그대로 다시 들어옴", ok === U.length, ok);
  const B = require("../../games/today-adventure/balance.js"); let open_ = 0, fit = 0;
  for (const x of U) {
    const r = await call(x.u, "boot"), f = B.fields[r.me.hunt.zone * 4 + r.me.hunt.spot];
    if (f.zone === x.old && f.lv[0] <= x.lv + 1 || f.lv[0] <= x.lv) fit++; else console.log("사냥터", x.lv, f.name);
    let all = r.me.oldZone === x.old; for (let z = 0; z <= x.old; z++) all = all && (await call(x.u, "zone", { zone: z, spot: 0 })).ok && (x.lv < B.grow.open.forge || (await call(x.u, "enter", { dungeon: z, floor: 1 })).ok); if (all) open_++; else console.log("닫힘", x.lv, x.old, r.me.oldZone);
  }
  check("예전에 갈 수 있던 지역 · 던전은 모두 계속 열려 있음", open_ === U.length, open_);
  check("지금 레벨에 맞는 사냥터로 옮겨 줌", fit === U.length, fit);
  { const snap = async () => JSON.stringify((await db.query("select c.gold, c.xp, c.level, h.* from adventure.characters c join adventure.hunting_state h using (user_id) order by 1, 2")).rows), a = await snap(), e = [await call(U[20].u, "sync", { v: undefined }), await call(U[20].u, "zone", { zone: 0, v: "1" })];
    check("배포 전에 열어 둔 화면은 기록을 바꾸지 않고 다시 접속하게 함", e.map((x) => x.error).join() === "auth,old" && a === (await snap()), e); }
  const r = await call(fresh, "job", { job: 4 }); check("직업을 안 고른 사람도 새 직업을 고를 수 있음", r.ok, JSON.stringify(r).slice(0, 200));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad ? `실패 ${bad}` : "모두 통과"); process.exit(bad ? 1 : 0);
})();
