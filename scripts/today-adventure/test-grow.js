/** 레벨 11부터의 성장 점검: node scripts/today-adventure/test-grow.js (진짜 PostgreSQL 에 올려서) */
const { randomUUID } = require("crypto");
const B = require("../../games/today-adventure/balance.js");
const Battle = require("../../games/today-adventure/battle.js");
const { open } = require("./local-db.js");
const G = B.grow, KEYS = Object.keys(G.cap);
let bad = 0;
const check = (name, ok, more = "") => { console.log(`${ok ? "✅" : "❌"} ${name}`, ok ? "" : more); if (!ok) bad++; };
const play = (run, fl) => { const g = new Battle(B, run, fl); while (!g.over) { g.auto(); if (g.t % 90 === 45) g.cast(5); g.step(); } return g; };
const sum = (a) => a.reduce((x, y) => x + y, 0);

(async () => {
  const { db, call, newUser, setClock } = await open();
  await db.exec("update adventure.config set data = jsonb_set(data, '{limits,perMinute}', '100000')"); // 시험은 한꺼번에 많이 부른다
  const q1 = async (s, p) => (await db.query(s, p)).rows[0];
  const set = (u, s) => db.query(`update adventure.characters set ${s} where user_id = $1`, [u]);
  const make = async (lv, job = 0, more = "") => { const u = await newUser(); await call(u, "boot"); await call(u, "job", { job }); await set(u, `level = ${lv}, skills = adventure.learn(adventure.cfg(), skills, ${lv})${more}`); await db.query("select adventure.recalc($1)", [u]); return u; };
  const RICH = ", gold = 99999999, mats = '{9000,9000,9000,9000,9000}'";
  const give = async (u, tier, lv, r, slot, st = null, uq = null) => (await q1("select adventure.give_item($1,$2,$3,$4,'hunt',$5,$6,$7) x", [u, tier, lv, r, slot, st, uq])).x;
  const me = async (u) => (await call(u, "sync")).me;

  // ── 레벨 10 이하는 그대로
  {
    const u = await make(10, 0, RICH);
    for (const a of ["salvage", "lock", "reroll", "trans", "craft", "trait", "research", "egg", "tower_enter"]) { const r = await call(u, a, { ids: [1], id: 1, i: 0, set: 0, slot: 0, floor: 1 }); check(`레벨 10: ${a} 은 아직 잠김`, r.error === "locked", r); }
    const it = await give(u, 0, 10, 3, 2); check("레벨 10: 장비에 옵션이 안 붙음", !it.opts && !it.set, it);
    const m = await me(u); check("레벨 10: 받는 정보도 예전 그대로", !("mats" in m) && !("ext" in m));
    await set(u, "level = 11"); await db.query("select adventure.recalc($1)", [u]);
    check("레벨 11: 새 정보가 온다", (await me(u)).mats.length === 5);
  }

  // ── 옵션 · 세트 · 보스 전용 · 도감
  const u = await make(45, 0, ", floors = 40" + RICH);
  {
    let ok = true, n = 0;
    for (let i = 0; i < 90; i++) {
      const r = 2 + (i % 4), slot = i % 6, it = await give(u, 3, 40, r, slot);
      if (it.r !== r || (it.opts || []).length !== G.optN[r] || new Set(it.opts.map((o) => o[0])).size !== it.opts.length || it.opts.some(([k, v]) => !G.opts[k].slots.includes(slot) || v < 1 || v > Math.ceil(G.opts[k].v[1] * 1.1))) ok = false;
      if (it.set != null) n++;
      await db.query("delete from adventure.inventory where id = $1", [it.id]);
    }
    check(`옵션: 등급마다 개수 · 부위 · 범위가 맞다 (세트 ${n}/90)`, ok && n > 8 && n < 45);
    check("신화는 앞 지역에서 전설로 내려간다", (await give(u, 0, 10, 5, 0)).r === 4);
    const base = (await me(u)).ext;
    for (let s = 0; s < 6; s++) { const it = await give(u, 3, 40, 2, s, 3); await db.query("update adventure.inventory set opts = '[]' where id = $1", [it.id]); await call(u, "equip", { id: it.id }); const x = (await me(u)).ext; if (s === 1) check("세트 2개 효과", (x.atkp || 0) - (base.atkp || 0) >= 35, x); if (s === 3) check("세트 4개 효과", x.skd === 100, x); if (s === 5) check("세트 6개 효과", x.dot === 180 && x.atkp >= 75, x); }
    const uq = await give(u, 1, 40, 3, 5, null, 1);
    const bag = (await call(u, "bag")).data.bag, one = bag.find((i) => i.id === uq.id), before = (await me(u)).power;
    await call(u, "equip", { id: uq.id });
    const m = await me(u); check("보스 전용 능력이 붙고, 미리 보여 준 전투력 차이와 같다", m.ext.skd >= 170 && m.power - before === one.diff, [m.power - before, one.diff]);
    const cx = (await call(u, "codex")).data; check("도감에 지역 장비 · 세트 · 전용이 적힌다", cx.have[901] === 1 && cx.have[830] >= 1 && cx.have[302] >= 1, cx.have);
    const f = await q1("select count(*)::int n, count(distinct key)::int k from adventure.firsts"); const hall = (await call(u, "hall")).data;
    check("명예의 전당: 전설 이상 처음 발견은 한 번만", f.n === f.k && hall.firsts.length > 0 && hall.firsts.every((x) => x.name && !x.user_id));
  }

  // ── 재료 · 분해 · 잠금 · 다시 뽑기 · 초월 · 만들기
  {
    const a = await give(u, 3, 40, 4, 0), b2 = await give(u, 3, 40, 1, 1), eq = (await me(u)).equip[0];
    await call(u, "lock", { id: a.id, on: true });
    let r = await call(u, "salvage", { ids: [a.id] }); check("잠근 장비는 분해되지 않는다", r.error === "no_item", r);
    r = await call(u, "sell", { ids: [a.id] }); check("잠근 장비는 팔리지 않는다", r.error === "no_item", r);
    r = await call(u, "salvage", { ids: [eq.id] }); check("낀 장비는 분해되지 않는다", r.error === "no_item");
    const m0 = (await me(u)).mats, id = randomUUID(); r = await call(u, "salvage", { ids: [b2.id] }, id); const r2 = await call(u, "salvage", { ids: [b2.id] }, id);
    check("분해: 재료를 받고, 같은 요청은 한 번만", (await me(u)).mats[0] - m0[0] === 3 && JSON.stringify(r) === JSON.stringify(r2));
    await call(u, "lock", { id: a.id, on: false });
    const keep = a.opts[0]; r = await call(u, "reroll", { id: a.id, keep: keep[0] });
    check("다시 뽑기: 하나를 지키고 나머지가 바뀐다 · 결정 두 배", r.data.item.opts.length === 3 && r.data.item.opts.some((o) => o[0] === keep[0] && o[1] === keep[1]) && m0[1] - r.me.mats[1] === 16, [r.data?.item, m0, r.me?.mats]);
    r = await call(u, "trans", { id: a.id }); check("초월은 +10 뒤에만", r.error === "locked");
    await db.query("update adventure.inventory set plus = 10 where id = $1", [a.id]); await db.query("select adventure.item_calc($1)", [a.id]);
    const was = (await q1("select atk from adventure.inventory where id = $1", [a.id])).atk; for (let i = 0; i < 5; i++) r = await call(u, "trans", { id: a.id });
    check("초월 5번: 실패 없이 약 +40%", r.data.item.trans === 5 && Math.abs(r.data.item.atk / was - 1.4) < 0.03, [was, r.data?.item?.atk]);
    check("초월은 5단계까지", (await call(u, "trans", { id: a.id })).error === "max");
    const e0 = (await me(u)).mats[2]; await call(u, "salvage", { ids: [a.id] }); check("초월한 장비를 분해하면 정수 70% 를 돌려준다", (await me(u)).mats[2] - e0 === G.salvage[4][2] + Math.floor(sum(G.trans.essence) * 0.7));
    r = await call(u, "craft", { set: 2, slot: 4 }); const it = r.data.items[0]; check("세트 만들기: 고른 지역 · 부위 · 희귀 이상", it.set === 2 && it.slot === 4 && it.r >= 2 && it.lv === (await me(u)).level, it);
    check("만들기: 못 가 본 지역은 잠김", (await call(await make(12, 0, RICH), "craft", { set: 3, slot: 0 })).error === "locked");
    const poor = await make(20); await set(poor, "gold = 99999999"); const p1 = await give(poor, 1, 20, 3, 0);
    r = await call(poor, "reroll", { id: p1.id }); check("재료가 모자라면 골드도 안 나간다", r.error === "no_mats" && Number((await me(poor)).gold) >= 99999999, r);
    check("남의 장비는 다시 뽑기 · 초월 · 분해 · 잠금 불가", (await Promise.all(["reroll", "trans", "lock"].map((k) => call(u, k, { id: p1.id, on: true })))).every((x) => x.error === "no_item") && (await call(u, "salvage", { ids: [p1.id] })).error === "no_item");
    const w = await give(u, 3, 40, 2, 0), d0 = (await me(u)).mats[0]; r = await call(u, "enhance", { id: w.id, dust: true }); check("강화에 가루를 쓰면 가루가 줄어든다", d0 - r.me.mats[0] === G.dust.base, [d0, r.me?.mats]);
  }

  // ── 특성
  {
    const t = await make(30, 1, RICH); let r = await call(t, "trait", { i: 1 }); check("특성: 앞 칸을 채워야 다음이 열린다", r.error === "locked");
    for (let i = 0; i < 5; i++) r = await call(t, "trait", { i: 0 }); check("특성 5점까지", (await call(t, "trait", { i: 0 })).error === "max" && r.me.ext.aspd === 10, r.me?.ext);
    for (let i = 0; i < 5; i++) await call(t, "trait", { i: 1 }); check("특성 점수가 모자라면 막힘 (레벨 30 = 10점)", (await call(t, "trait", { i: 2 })).error === "no_point");
    check("10점을 써도 핵심에는 11점째가 필요", (await call(t, "trait", { i: 3 })).error === "no_point"); await set(t, "level = 32"); r = await call(t, "trait", { i: 3 }); check("핵심 특성이 켜진다", r.me.ext.dbl === 1, r);
    r = await call(t, "job", { job: 4 }); check("직업을 바꾸면 그 직업의 특성만 쓴다", !r.me.ext.dbl && sum(r.me.traits) === 0); r = await call(t, "job", { job: 1 }); check("돌아오면 찍어 둔 특성이 그대로", r.me.ext.dbl === 1);
    r = await call(t, "trait_reset"); check("특성 다시 찍기", sum(r.me.traits) === 0 && !r.me.ext.aspd);
  }
  // ── 펫 · 연구
  {
    const t = await make(20, 2, ", gold = 99999999"); let r = await call(t, "egg"); check("첫 펫 알은 공짜이고 바로 데리고 다닌다", r.ok && r.me.pets.length === 1 && r.me.pet === r.data.pet, r);
    check("두 번째 알은 조각이 필요", (await call(t, "egg")).error === "no_mats"); await set(t, "mats = '{9000,9000,9000,9000,9000}'");
    let n = 0; for (let i = 0; i < 40; i++) { r = await call(t, "egg"); if (r.data.new) n++; } check("알 41개: 새 펫과 겹친 펫이 맞게 세어진다", r.me.pets.length === n + 1 && sum(r.me.pets.map((p) => p[4])) === 40 - n, r.me?.pets);
    const p = [...r.me.pets].sort((x, y) => y[4] - x[4])[0]; await call(t, "pet", { pet: p[0] }); for (let i = 0; i < 60; i++) r = await call(t, "feed", { pet: p[0] }); const now = r.me ? r.me.pets.find((x) => x[0] === p[0]) : (await me(t)).pets.find((x) => x[0] === p[0]);
    check("펫은 레벨 10에서 멈춘다", now[1] === 10, now); r = await call(t, "evolve", { pet: p[0] }); check("진화하면 겹친 펫이 줄고 더 자란다", r.ok && r.me.pets.find((x) => x[0] === p[0])[3] === 1 && (await call(t, "feed", { pet: p[0] })).ok, r);
    check("없는 펫은 못 데려온다", !(await call(t, "pet", { pet: 99 })).ok);
    const x0 = (await me(t)).ext.gold || 0; for (let i = 0; i < 20; i++) r = await call(t, "research", { i: 4 }); check("연구 20단계 = 골드 +16%", r.me.research[4] === 20 && r.me.ext.gold - x0 === 160, r.me?.ext); check("연구는 20단계까지", (await call(t, "research", { i: 4 })).error === "max");
  }
  // ── 능력 한도
  {
    const t = await make(60, 0, RICH + ", research = '{20,20,20,20,20,20}', traits = '{\"0\":[5,5,5,1,5,5,5,1,5,5,5,1]}'"); for (let s = 0; s < 6; s++) { const it = await give(t, 4, 50, 5, s); await db.query("update adventure.inventory set opts = $2, plus = 10, trans = 5 where id = $1", [it.id, JSON.stringify(KEYS.map((k) => [k, 500]))]); await db.query("select adventure.item_calc($1)", [it.id]); await call(t, "equip", { id: it.id }); }
    await db.query("select adventure.recalc($1)", [t]); const m = await me(t); check("능력은 모두 한도까지만", KEYS.every((k) => m.ext[k] <= G.cap[k]) && m.crit <= B.hero.critMax && m.aspd <= B.hero.aspdMax, m.ext);
  }

  // ── 전투: 새 능력을 섞어도 화면 계산 = 서버 계산
  {
    let same = 0, n = 0, wins = 0; const all = [...KEYS.filter((k) => !["atkp", "defp", "hpp", "crit", "aspd", "gold", "xp", "move"].includes(k)), "rage", "exec", "thorn", "dbl", "crmp", "hunt", "chain", "flow", "spread", "holy"];
    const val = { rage: 250, exec: 350, thorn: 700, dbl: 1, crmp: 25, hunt: 12, chain: 900, flow: 180, spread: 1, holy: 120 };
    for (let i = 0; i < 240; i++) {
      const tower = i % 3 === 0, no = tower ? 1 + Math.floor(Math.random() * 60) : 0, fl = tower ? (await q1("select adventure.tower_floor(adventure.cfg(), $1) x", [no])).x : B.floors[i % 50], lv = Math.max(11, fl.lv - 4 + Math.floor(Math.random() * 10)), q = 0.3 + Math.random() * 0.8, x = {};
      for (const k of all) if (Math.random() < 0.4) x[k] = val[k] || 1 + Math.floor(Math.random() * G.cap[k]);
      const run = { seed: 1 + Math.floor(Math.random() * 2147483645), skills: [0, 0, 0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * 11)), stats: { atk: Math.floor((10 + lv * 7) * q), def: Math.floor((5 + lv * 4) * q), hp: Math.floor((100 + lv * 40) * q), crit: Math.floor(Math.random() * 600), aspd: 90 + Math.floor(Math.random() * 110), pot: [i % 4, i % 3], job: i % 5, x } };
      const g = play(run, fl), o = await q1("select * from adventure.replay(adventure.cfg(), $1, $2, $3, $4, $5)", [fl, run.stats, run.skills, run.seed, JSON.stringify(g.log)]);
      n++; if (g.over === 1) wins++; if (o.result === g.over && o.ticks === g.t) same++; else if (n - same < 4) console.log(JSON.stringify(run), g.over, g.t, o);
    }
    check(`특성 · 옵션을 섞은 전투 (${same}/${n}, 이긴 판 ${wins})`, same === n && wins > 50 && wins < n - 30);
  }

  // ── 무한의 탑
  let clock = 0; const later = async (s) => { clock += s; await setClock(clock); };
  {
    const t = await make(40, 3, ", floors = 30" + RICH); await db.query("update adventure.characters set atk = 90000, hp = 900000, def = 9000 where user_id = $1", [t]); // 이기는 판만 보려고 세게
    check("탑: 건너뛸 수 없다", (await call(t, "tower_enter", { floor: 2 })).error === "locked"); check("탑: 레벨 16부터", (await call(await make(15), "tower_enter", { floor: 1 })).error === "locked");
    let r; for (let f = 1; f <= 6; f++) { r = await call(t, "tower_enter", { floor: f }); const g = play(r.data.run, r.data.field); await later(g.t / 10 + 1); r = await call(t, "finish", { run: r.data.run.id, log: g.log }); if (f === 5) check("탑 5층 보스: 장비와 결정", r.data.items.length === 1 && r.data.mats[1] === 2, r.data); await db.query("update adventure.characters set atk = 90000, hp = 900000, def = 9000 where user_id = $1", [t]); }
    check("탑: 처음 깬 층은 도전 횟수가 줄지 않는다", r.data.win && r.data.first && r.me.tower.best === 6 && r.me.tower.week === 6 && r.me.tower.left === G.tower.tries, r.me?.tower);
    for (let i = 0; i < 5; i++) { r = await call(t, "tower_enter", { floor: 1 }); } check("탑: 하루 5번까지", (await call(t, "tower_enter", { floor: 1 })).error === "no_entry");
    r = await call(t, "finish", { run: r.data.run.id, log: [] }); check("탑: 시간이 흐르지 않은 결과는 인정하지 않는다", !r.data.win, r.data);
    const rk = (await call(t, "rank", { kind: "tower" })).data; check("탑 주간 순위", rk.me.rank === 1 && rk.rows[0][4] === 6, rk);
    for (const k of ["codex", "job3", "boss"]) { const x = (await call(t, "rank", { kind: k })).data; check(`순위 ${k}`, x.kind === k && (k === "boss" || x.me.rank >= 1), x); } check("없는 순위는 거절", !(await call(t, "rank", { kind: "job9" })).ok);
  }
  // ── 던전 보스 전리품 · 사냥 재료 · 축복
  {
    const t = await make(50, 0, ", floors = 0"); await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor) values ($1, 0, 9)", [t]); await set(t, "floors = 9"); let r = await call(t, "enter", { dungeon: 0, floor: 10 }); const g = play(r.data.run, B.floors[9]); await later(g.t / 10 + 1); r = await call(t, "finish", { run: r.data.run.id, log: g.log });
    check("레벨 11 이상 보스: 재료 + 옵션 있는 장비", r.data.win && r.data.mats[4] === 6 && r.data.items[0].lv >= 12, r.data);
    await later(60); await call(t, "sync"); await later(8 * 3600); r = await call(t, "sync"); check("자리를 비운 8시간에도 재료가 쌓인다", r.hunt.mats && sum(r.hunt.mats) > 0, r.hunt);
    const z = (await me(t)).bless; check("축복 지역은 갈 수 있는 곳만", z >= 0 && z < 5);
  }
  // ── 매주 미션
  { const t = await make(20, 0, RICH); const it = await give(t, 1, 20, 1, 0); for (let i = 0; i < 10; i++) { await db.query("update adventure.inventory set plus = 0 where id = $1", [it.id]); await call(t, "enhance", { id: it.id }); } let r = await call(t, "mission", { id: "w_enh" }); check("주간 퀘스트 보상 (재료 포함)", r.ok && r.data.mats[0] === 80 && r.me.missions.w_all[0] === 1, r); check("주간 퀘스트는 한 번만", (await call(t, "mission", { id: "w_enh" })).error === "not_ready"); const s = await make(5, 0, RICH); const j = await give(s, 0, 5, 1, 0); await call(s, "enhance", { id: j.id }); check("레벨 10 이하에는 주간 퀘스트가 없다", !(await me(s)).missions.w_enh); }
  // ── 함께 보스 순위 보상
  { const t = await make(25), d = (await q1("select (adventure.game_day(adventure.clock()) - 1)::text d")).d; await db.query("insert into adventure.raids values ($1, 1, 1500) on conflict do nothing", [d]); await db.query("insert into adventure.raid_hits (day, user_id, pts, dmg) values ($1, $2, 500, 12345)", [d, t]); let r = await call(t, "raid_rank"); check("어제 함께 보스 1등 보상", r.ok && r.data.rank === 1 && r.me.mats[4] === 25, r); check("순위 보상은 한 번만", (await call(t, "raid_rank")).error === "not_ready"); }

  // ── 복구 코드
  {
    const a = await newUser(), born = (await call(a, "boot")).data.code; check("새 캐릭터에 복구 코드가 바로 나온다", /^([A-HJ-NP-Z2-9]{4}-){3}[A-HJ-NP-Z2-9]{4}$/.test(born), born);
    const dump = JSON.stringify((await db.query("select * from adventure.request_log where user_id = $1", [a])).rows) + JSON.stringify((await db.query("select * from adventure.profiles where user_id = $1", [a])).rows); check("DB 어디에도 코드 원문이 없다", !dump.includes(born) && !dump.includes(born.replace(/-/g, "")));
    const name = (await me(a)).name, b2 = await newUser(); let r = await call(b2, "recover", { code: born.toLowerCase().replace(/-/g, " ") }); check("새 기기에서 코드로 잇기 (소문자 · 띄어쓰기도)", r.ok && r.data.name === name, r);
    r = await call(b2, "boot"); check("두 기기가 같은 캐릭터를 쓴다", r.me.name === name && !r.data.born); await call(b2, "job", { job: 4 }); check("한쪽에서 바꾸면 다른 쪽에도", (await me(a)).job === 4);
    const it = (await me(a)).equip[0]; await set(a, "gold = 100000"); const two = await Promise.all([call(a, "buy", { i: 0, n: 1 }), call(b2, "buy", { i: 0, n: 1 })]); check("두 기기에서 동시에 사도 두 번 다 바르게", two.every((x) => x.ok) && (await me(a)).pot[0] === 5, it);
    const c2 = await newUser(); await call(c2, "boot"); const mine = (await me(c2)).name; r = await call(c2, "recover", { code: born }); check("이미 캐릭터가 있는 기기는 먼저 물어본다", r.error === "has_char" && r.data.name === name && (await me(c2)).name === mine, r); r = await call(c2, "recover", { code: born, force: true }); check("그래도 하겠다면 잇고, 있던 캐릭터는 지우지 않는다", r.ok && (await me(c2)).name === name && (await q1("select count(*)::int n from adventure.characters where user_id = $1", [c2])).n === 1);
    r = await call(b2, "code_new"); const next = r.data.code; check("코드를 새로 만들면 예전 코드는 못 쓴다", next !== born && (await call(await newUser(), "recover", { code: born })).error === "bad_code"); check("새로 만든 기기는 이어져 있고 다른 연결은 끊긴다", (await me(b2)).name === name && (await me(c2)).name === mine);
    const z = await newUser(); for (let i = 0; i < 10; i++) r = await call(z, "recover", { code: "AAAA-BBBB-CCCC-DDD" + (i % 8 + 2) }); check("틀린 코드는 한 시간에 10번까지", r.error === "bad_code" && (await call(z, "recover", { code: next })).error === "many_tries"); check("모르는 사람은 캐릭터가 저절로 생기지 않는다", (await q1("select count(*)::int n from adventure.characters where user_id = $1", [z])).n === 0);
  }
  // ── 사본과 되돌리기
  {
    const t = await make(33, 2, ", floors = 12" + RICH); await db.query("delete from adventure.backups where user_id = $1", [t]); await give(t, 2, 30, 4, 1); await call(t, "egg"); await call(t, "sync"); await db.query("delete from adventure.backups where user_id = $1", [t]); await call(t, "sync");
    const b = await q1("select week::text from adventure.backups where user_id = $1", [t]), was = await q1("select level, power, mats, (select count(*)::int from adventure.inventory i where i.user_id = c.user_id) n from adventure.characters c where user_id = $1", [t]);
    await db.query("delete from adventure.inventory where user_id = $1", [t]); await set(t, "level = 1, gold = 0, mats = '{0,0,0,0,0}'"); await db.query("select adventure.restore($1, $2)", [t, b.week]);
    const now = await q1("select level, power, mats, (select count(*)::int from adventure.inventory i where i.user_id = c.user_id) n from adventure.characters c where user_id = $1", [t]); check("주간 사본으로 되돌리면 레벨 · 장비 · 재료 · 전투력이 같다", JSON.stringify(was) === JSON.stringify(now) && (await call(t, "sync")).ok, [was, now]);
    let r = null; try { await db.transaction(async (tx) => { await tx.exec("set local role authenticated"); await tx.query("select adventure.restore($1, $2)", [t, b.week]); }); r = "뚫림"; } catch { r = "막힘"; } check("되돌리기는 브라우저에서 부를 수 없다", r === "막힘");
  }
  // ── 주간 마감
  { await later((await q1("select extract(epoch from s + interval '8 days' - adventure.clock())::int x from adventure.season_of(adventure.clock())")).x); // 다음 주 화요일로
    const u2 = await make(20); await db.query("insert into adventure.seasons (id, starts_at, ends_at) select * from adventure.season_of(adventure.clock()) on conflict do nothing"); await db.query("insert into adventure.tower_records (user_id, best, week, week_best, week_at) select $1, 50, id, 50, adventure.clock() from adventure.season_of(adventure.clock()) on conflict do nothing", [u2]); await call(u2, "sync"); await later(7 * 86400); await call(u2, "sync"); check("주간 1위에게 칭호", (await q1("select count(*)::int n from adventure.cosmetics where user_id = $1 and code = $2", [u2, G.titles.tower])).n === 1); check("영구 기록은 남고 주간 기록만 처음부터", (await me(u2)).tower.best === 50 && (await me(u2)).tower.week === 0); }
  // ── 운영자 통계
  {
    const st = (key) => db.transaction(async (tx) => { await tx.exec("set local role anon"); return (await tx.query("select public.adv_stats($1, 14) r", [key])).rows[0].r; });
    const k = "k".repeat(64), r = await st(k); check("통계: 합계만 나온다", r.ok && r.days.length === 14 && r.total > 10 && !/[0-9a-f]{8}-[0-9a-f]{4}-4/.test(JSON.stringify(r)), JSON.stringify(r).slice(0, 300)); check("통계: 다른 열쇠는 거절", !(await st("x".repeat(64))).ok && !(await st("짧음")).ok); console.log(JSON.stringify(r.days.filter((d) => d.users)), JSON.stringify([r.levels, r.jobs, r.left]));
  }
  // ── 다시 올려도 안전
  { const fs = require("fs"), path = require("path"), s = async () => JSON.stringify((await db.query("select name, level, power, gold, mats, ext from adventure.characters order by name")).rows), a = await s(); for (const f of ["schema.sql", "grow.sql"]) await db.exec(fs.readFileSync(path.join(__dirname, f), "utf8")); await db.exec(require("./build-sql.js")); const b = await s(); const A = JSON.parse(a), C = JSON.parse(b); check("다시 올려도 아무것도 잃지 않는다", A.every((x, i) => x.name === C[i].name && x.level === C[i].level && x.gold === C[i].gold && String(x.mats) === String(C[i].mats)));
    const open_ = (await db.query("select tablename from pg_tables where schemaname = 'adventure' and not rowsecurity")).rows; check("모든 표에 RLS", open_.length === 0, open_); }
  console.log(bad ? `❌ ${bad}개 실패` : "모두 통과"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error("❌", e.message, e.where || "", (e.stack || "").split("\n").filter((l) => l.includes("test-grow")).join()); process.exit(1); });
