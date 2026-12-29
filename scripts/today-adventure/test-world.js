/** 레벨 100 · 여덟 지역 확장 점검: node scripts/today-adventure/test-world.js (진짜 PostgreSQL 에 올려서) */
const { randomUUID } = require("crypto");
const B = require("../../games/today-adventure/balance.js");
const Battle = require("../../games/today-adventure/battle.js");
const { open } = require("./local-db.js");
const G = B.grow, R = G.relic;
let bad = 0;
const check = (name, ok, more = "") => { console.log(`${ok ? "✅" : "❌"} ${name}`, ok ? "" : JSON.stringify(more)); if (!ok) bad++; };
const sim = (run, fl) => { const g = new Battle(B, run, fl); while (!g.over) { g.auto(); if (g.t % 90 === 45) g.cast(5); g.step(); } return g; };

(async () => {
  const { db, call, newUser, setClock } = await open();
  await db.exec("update adventure.config set data = jsonb_set(data, '{limits,perMinute}', '100000')");
  const q1 = async (s, p) => (await db.query(s, p)).rows[0], all = async (s, p) => (await db.query(s, p)).rows;
  let day = 0, spent = 0; // 서버는 진짜로 흐른 시간보다 빠른 승리를 믿지 않는다: 싸운 만큼 시계를 민다
  const clock = (d) => { day = d; return setClock(day * 86400 + spent); }, play = async (run, fl) => { const g = sim(run, fl); spent += Math.ceil(g.t / 10) + 2; await setClock(day * 86400 + spent); return g; };
  const make = async (lv, job = 0, floors = 0) => {
    const u = await newUser(); await call(u, "boot"); await call(u, "job", { job });
    await db.query(`update adventure.characters set level = ${lv}, floors = ${floors}, gold = 99999999, skills = adventure.learn(adventure.cfg(), skills, ${lv}) where user_id = $1`, [u]);
    for (let d = 0; d < floors / 10; d++) await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor) values ($1, $2, 10) on conflict (user_id, dungeon) do update set best_floor = 10", [u, d]);
    for (let s = 0; s < 6; s++) await db.query("select adventure.give_item($1, $2, $3, 4, 'hunt', $4)", [u, Math.min(7, Math.floor(lv / 12)), lv, s]);
    await db.query("select adventure.recalc($1)", [u]); await call(u, "equip_best"); return u;
  };
  const me = async (u) => (await call(u, "sync")).me;

  // ── 숫자: 지역 · 사냥터 · 몬스터 · 던전
  check("8지역 · 32사냥터 · 192마리 · 80층 · 레벨 100", B.zones.length === 8 && B.fields.length === 32 && B.mobs.length === 192 && B.floors.length === 80 && B.maxLevel === 100);
  check("새 사냥터 몬스터에도 특성이 있음", B.mobs.filter((m) => m.p).length >= 24 && B.bosses.slice(5).every((b) => b.p));

  // ── 레벨 경계: 79→80, 80→81, 89→90, 99→100, 그 위는 없음
  for (const lv of [79, 80, 89, 99]) {
    const u = await make(lv), need = B.xpNeed[lv]; await db.query("update adventure.characters set xp = 0 where user_id = $1", [u]);
    await db.query("select adventure.gain($1, $2, 0)", [u, need - 1]); const a = await q1("select level, xp::int from adventure.characters where user_id = $1", [u]);
    await db.query("select adventure.gain($1, 1, 0)", [u]); const b = await q1("select level, xp::int from adventure.characters where user_id = $1", [u]);
    check(`레벨 ${lv} → ${lv + 1} (필요 경험치 ${need})`, a.level === lv && a.xp === need - 1 && b.level === lv + 1 && b.xp === 0, [a, b]);
  }
  { const u = await make(100); await db.query("select adventure.gain($1, 999999999, 5)", [u]); const a = await q1("select level from adventure.characters where user_id = $1", [u]); check("레벨 100 위로는 오르지 않음", a.level === 100 && (await me(u)).level === 100, a); }
  check("필요 경험치는 줄지 않고 계속 늘어남", B.xpNeed.slice(2, 100).every((v, i) => v > B.xpNeed[i + 1]));

  // ── 새 지역 · 던전 문턱
  { const low = await make(69, 0, 50), noBoss = await make(75, 0, 40), okk = await make(70, 0, 50);
    check("하늘섬: 레벨이 모자라면 잠김", (await call(low, "zone", { zone: 5, spot: 0 })).error === "locked"); check("하늘섬: 앞 보스를 못 이기면 잠김", (await call(noBoss, "zone", { zone: 5, spot: 0 })).error === "locked");
    check("하늘섬: 레벨 70 + 용의 성전 보스면 열림", (await call(okk, "zone", { zone: 5, spot: 0 })).ok); check("수정왕국 · 별의 심연은 아직 잠김", (await call(okk, "zone", { zone: 6, spot: 0 })).error === "locked" && (await call(okk, "enter", { dungeon: 7, floor: 1 })).error === "locked");
    check("없는 지역 · 던전 · 층은 거절", (await Promise.all([call(okk, "zone", { zone: 8, spot: 0 }), call(okk, "enter", { dungeon: 8, floor: 1 }), call(okk, "enter", { dungeon: 5, floor: 11 }), call(okk, "enter", { dungeon: 11, floor: 1 }), call(okk, "enter", { dungeon: 12, floor: 1 })])).every((r) => !r.ok)); }

  // ── 몬스터 도감: 지금 사냥터 것만, 서버가 정한 만큼만 센다
  { const u = await make(75, 0, 50); await call(u, "zone", { zone: 5, spot: 0 }); const ids = B.fields[20].mobs.filter((i) => !B.mobs[i].kind); await setClock(120);
    await call(u, "sync", { hunted: { [ids[0]]: 3, 0: 50, 150: 5, 190: 9 } }); const e = await all("select field, kills, by_mob, rares from adventure.explore where user_id = $1", [u]), f = e.find((x) => x.field === 20);
    check("잡은 몬스터를 종류별로 셈", f && f.by_mob[ids[0]] >= 1, e); check("다른 사냥터 몬스터 · 나타나지 않은 희귀는 세지 않음", e.every((x) => !(x.by_mob || {})[0] && !(x.by_mob || {})[190]) && !f.rares, e);
    const c = await call(u, "codex"); check("도감에 마릿수와 보스 기록", c.ok && c.data.mobs[ids[0]] >= 1 && typeof c.data.boss === "object", c.data && c.data.mobs); await setClock(0); }

  // ── 유물
  { const u = await make(29); check("유물: 레벨 30부터", (await call(u, "relic", { relic: 0, on: true })).error === "locked"); await db.query("select adventure.give_relic($1, adventure.cfg(), c, 0) from adventure.characters c where user_id = $1", [u]); check("레벨 30 전에는 생기지 않음", !(await all("select 1 from adventure.relics where user_id = $1", [u])).length); }
  { const u = await make(40), give = (k) => db.query("select adventure.give_relic($1, adventure.cfg(), c, $2) r from adventure.characters c where user_id = $1", [u, k]).then((r) => r.rows[0].r);
    check("없는 유물은 못 낌", (await call(u, "relic", { relic: 0, on: true })).error === "bad_request"); const p0 = (await me(u)).power; for (const k of [0, 2, 3, 4]) await give(k);
    for (const k of [0, 3, 4]) check(`유물 ${k} 끼움`, (await call(u, "relic", { relic: k, on: true })).ok); check("네 번째는 거절", (await call(u, "relic", { relic: 2, on: true })).error === "full"); const m = await me(u);
    check("같은 유물을 또 껴도 하나", (await call(u, "relic", { relic: 0, on: true })).ok && (await me(u)).relics.filter((q) => q[2]).length === 3); check("유물만큼 세짐", m.power > p0 && m.ext.dr >= R.list[3].a + R.list[3].b, [p0, m.power, m.ext]);
    for (let i = 0; i < 4; i++) await give(0); const top = (await me(u)).relics.find((q) => q[0] === 0), e0 = (await me(u)).mats[2], sp = await give(0); check("다섯 번이면 최고 레벨, 그 뒤는 별빛 정수로", top[1] === R.lv && sp.relic.spare === R.spare && (await me(u)).mats[2] === e0 + R.spare && (await me(u)).relics.length === 4, [top, sp, e0, (await me(u)).mats]);
    check("다 빼면 처음 전투력", (await Promise.all([0, 3, 4].map((k) => call(u, "relic", { relic: k, on: false })))).every((r) => r.ok) && (await me(u)).power === p0, p0); }

  // ── 숨겨진 곳
  { const u = await make(75, 0, 50); check("숨겨진 곳: 탐험이 모자라면 거절", (await call(u, "secret", { i: 0 })).error === "not_ready"); check("없는 곳 · 이상한 값 거절", !(await call(u, "secret", { i: 3 })).ok && !(await call(u, "secret", { i: -1 })).ok && !(await call(u, "secret", {})).ok);
    for (const f of [20, 21, 22, 23]) await db.query("insert into adventure.explore (user_id, field, kills, elites, rares, found) values ($1, $2, 5000, 9, 9, $3) on conflict (user_id, field) do update set kills = 5000, elites = 9, rares = 9, found = excluded.found", [u, f, B.fields[f].mobs]);
    const id = randomUUID(), two = [await call(u, "secret", { i: 0 }, id), await call(u, "secret", { i: 0 }, id)], again = await call(u, "secret", { i: 0 }); check("찾으면 칭호 · 재료 · 유물", two[0].ok && two[0].data.relic.id === B.explore.secrets[0].relic && two[0].data.title === B.explore.secrets[0].title, two[0]);
    check("같은 요청을 두 번 보내도 한 번만 · 다시 받기 거절", again.error === "already" && (await all("select lv from adventure.relics where user_id = $1", [u])).length === 1 && (await q1("select lv from adventure.relics where user_id = $1", [u])).lv === 1, again); check("다른 지역은 아직", (await call(u, "secret", { i: 1 })).error === "not_ready"); }

  // ── 특별 탐험 · 주간 지역 보스
  { const u = await make(19); check("특별 탐험: 레벨 20부터", (await call(u, "special_enter", { kind: "day" })).error === "locked"); const w = await make(24); check("주간 보스: 레벨 25부터", (await call(w, "special_enter", { kind: "week" })).error === "locked"); }
  let same = 0, n = 0, wins = 0; const kinds = new Set();
  for (let d = 0; d < 3; d++) {
    await clock(d);
    for (const lv of [20, 45, 75, 100]) for (const job of [0, 1, 2, 3, 4]) {
      if (d && (lv + job) % 3) continue; // 하루치는 모두, 나머지 날은 셋 중 하나만
      const u = await make(lv, job), s = (await me(u)).special; kinds.add(s.kind); let answer;
      if (s.kind === 2) { const a = (await q1("select adventure.puzzle($1, adventure.game_day(adventure.clock())) p", [u])).p; answer = a[5]; if (job === 0) { const no = await call(u, "special_enter", { kind: "day", answer: (answer + 1) % 4 }), none = await call(u, "special_enter", { kind: "day" }); check("틀린 문양은 들어가지 못하고 횟수도 안 줄어듦", no.error === "wrong" && none.error === "wrong" && (await me(u)).special.left === G.special.tries); check("화면에는 다섯 개만 보냄", s.puzzle.length === 5); } }
      for (const kind of ["day", "week"]) {
        const e = await call(u, "special_enter", { kind, answer }); if (!e.ok) { if (kind === "week" && lv < 25) continue; check("들어가기 " + kind, false, e); continue; }
        const g = await play(e.data.run, e.data.field), r = await call(u, "finish", { run: e.data.run.id, log: g.log }); n++;
        if (r.ok && r.data.win === (g.over === 1) && r.data.result !== 4 && (!r.data.win || r.data.ticks === g.t)) same++; else console.log("다름", lv, job, kind, g.over, g.t, JSON.stringify(r).slice(0, 200));
        if (r.data.win) wins++;
      }
    }
  }
  check(`특별 탐험 · 주간 보스 다시 돌려보기가 화면과 같음 ${same}/${n} (이김 ${wins})`, same === n && wins > 0); check("사흘 동안 세 가지가 모두 나옴", kinds.size === 3, [...kinds]);
  { await clock(0); const u = await make(60, 0), enter = async () => { const s = (await me(u)).special, a = s.kind === 2 ? (await q1("select adventure.puzzle($1, adventure.game_day(adventure.clock())) p", [u])).p[5] : undefined; return call(u, "special_enter", { kind: "day", answer: a }); };
    await db.query("update adventure.characters set atk = atk * 6, hp = hp * 6 where user_id = $1", [u]); // 꼭 이기게
    const go = async () => { const e = await enter(), g = await play(e.data.run, e.data.field); return [e, g, await call(u, "finish", { run: e.data.run.id, log: g.log })]; };
    const [e1, g1, r1] = await go(), x1 = (await me(u)).gold; check("첫 승리에 보상", r1.ok && r1.data.first && r1.data.xp > 0 && r1.data.items.length === 1 && r1.data.items[0].r >= 2, r1.data); const twice = await call(u, "finish", { run: e1.data.run.id, log: g1.log }); check("같은 판을 두 번 끝낼 수 없음", twice.error === "no_run" && (await me(u)).gold === x1, twice);
    const r2 = (await go())[2]; check("하루 두 번째 승리에는 보상 없음", r2.data.win && !r2.data.first && r2.data.xp === 0 && !r2.data.items.length, r2.data);
    const e3 = await enter(), cheat = await call(u, "finish", { run: e3.data.run.id, log: [[1, 9], [2, -1]], win: true, ticks: 5 }); check("꾸며 낸 전투 기록은 이긴 것으로 치지 않음", !cheat.data || !cheat.data.win, cheat); check("하루 세 번까지", (await enter()).error === "no_entry"); await clock(1); check("다음 날 다시 채워짐", (await me(u)).special.left === G.special.tries && !(await me(u)).special.won); check("이상한 종류는 거절", (await call(u, "special_enter", { kind: "x" })).error === "bad_request"); await clock(0); }

  // ── 새 던전 보스: 전용 장비 · 유물 · 도감 기록
  { const u = await make(100, 0, 70); await db.query("update adventure.characters set atk = atk * 9, hp = hp * 9, def = def * 9 where user_id = $1", [u]); await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor) values ($1, 7, 9) on conflict (user_id, dungeon) do update set best_floor = 9", [u]); await db.query("update adventure.characters set floors = 79 where user_id = $1", [u]);
    const e = await call(u, "enter", { dungeon: 7, floor: 10 }), g = await play(e.data.run, B.floors[79]), r = await call(u, "finish", { run: e.data.run.id, log: g.log }); check("별의 심연 보스를 이기면 80층", r.ok && r.data.win && (await me(u)).floors === 80, r.data || e); check("보스 이긴 수가 도감에", (await call(u, "codex")).data.boss[7] === 1);
    check("이야기의 끝까지: 여덟 던전", (await me(u)).dungeons.length === 8); }
  check("보스 · 희귀 전용 장비가 지역마다 하나씩, 겹치지 않음", new Set([...G.bossUniq, ...G.rareUniq]).size === 16 && G.uniques.length === 16);
  { const o = (await all("select tablename from pg_tables where schemaname = 'adventure' and not rowsecurity")); check("새 표에도 RLS", !o.length, o); const g = await all("select table_name, grantee from information_schema.role_table_grants where table_schema = 'adventure' and grantee in ('anon', 'authenticated') and (privilege_type <> 'SELECT' or grantee = 'anon')"); check("브라우저 역할은 표에 쓸 수 없음", !g.length, g); }
  console.log(bad ? `❌ ${bad}개 실패` : "모두 통과"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("❌", e.message, e.where || "", e.stack); process.exit(1); });
