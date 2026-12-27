/** 운영 중인 옛 서버에 캐릭터가 있을 때 새 서버로 옮겨도 그대로인가: node scripts/today-adventure/test-upgrade.js [옛 커밋] */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { open, now } = require("./local-db.js");
const OLD = process.argv[2] || "0717ec2", show = (f) => execFileSync("git", ["show", `${OLD}:${f}`], { encoding: "utf8", maxBuffer: 1e8 });
let bad = 0;
const check = (name, ok, more = "") => { console.log(`${ok ? "✅" : "❌"} ${name}`, ok ? "" : more); if (!ok) bad++; };

(async () => {
  // 옛 balance.js 와 build-sql.js 를 그대로 꺼내 옛 설정을 만든다
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adv-old-"));
  for (const f of ["games/today-adventure/balance.js", "scripts/today-adventure/build-sql.js"]) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), show(f)); }
  const { db, call, newUser } = await open([show("scripts/today-adventure/schema.sql"), require(path.join(dir, "scripts/today-adventure/build-sql.js"))]);
  const all = async (s, p) => (await db.query(s, p)).rows, U = [];
  for (const lv of [1, 5, 10, 11, 25, 44, 60]) for (const job of [0, 1, 2]) {
    const u = await newUser(); await call(u, "boot"); await call(u, "job", { job });
    await db.query("update adventure.characters set level = $2::int, gold = 1234 + $2::int, skills = adventure.learn(adventure.cfg(), skills, $2::int) where user_id = $1", [u, lv]);
    for (let s = 0; s < 6; s++) await db.query("select adventure.give_item($1, $2, $3, $4)", [u, Math.min(4, Math.floor(lv / 10)), lv, s % 5]);
    await call(u, "equip_best"); U.push({ u, lv, job });
  }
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
  const r = await call(fresh, "job", { job: 4 }); check("직업을 안 고른 사람도 새 직업을 고를 수 있음", r.ok, JSON.stringify(r).slice(0, 200));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad ? `실패 ${bad}` : "모두 통과"); process.exit(bad ? 1 : 0);
})();
