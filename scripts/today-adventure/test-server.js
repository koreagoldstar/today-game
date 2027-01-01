/** 서버 규칙 점검 (진짜 PostgreSQL 에서): node scripts/today-adventure/test-server.js */
const { randomUUID } = require("crypto");
const B = require("../../games/today-adventure/balance.js");
const Battle = require("../../games/today-adventure/battle.js");
const { open } = require("./local-db.js");
let bad = 0;
const check = (n, ok, d = "") => { if (!ok) bad++; console.log(ok ? "✅" : "❌", n, ok ? "" : JSON.stringify(d).slice(0, 400)); };
const play = (run) => { const b = new Battle(B, run, B.floors[run.dungeon * 10 + run.floor - 1]); while (!b.over) { b.auto(); if (b.t % 90 === 45) b.cast(5); b.step(); } return b; };

(async () => {
  const L = await open();
  const { db, call, newUser } = L;
  let off = 0;
  const skip = async (s) => { off += s; await L.setClock(off); };
  // 다음 수요일 낮 12시(한국)부터 시작: 새벽에 돌리면 끝 무렵이 시즌 쉬는 시간(일 23:59 ~ 월 9시)에 걸려 주간 순위가 빈다
  const now = Date.now() / 1000, WEEK = 7 * 86400; await skip(((6 * 86400 + 3 * 3600 - now) % WEEK + WEEK) % WEEK);
  const u = await newUser(), v = await newUser();

  // ── 로그인 없는 계정
  check("로그인(세션) 없이는 부를 수 없다", await call(null, "boot").then(() => false, (e) => /permission/.test(e.message)));
  let r = await call(u, "boot");
  check("첫 접속: 캐릭터 자동 생성 (레벨 1 · 골드 100 · 기본 능력치 · 초보자의 검 · 초보자의 숲)", r.ok && r.data.born && r.me.level === 1 && r.me.gold === 100 && r.me.atk === 10 + r.me.equip[0].atk && r.me.def === 5 && r.me.hp === 100 && r.me.hunt.zone === 0, r);
  const again = await call(u, "boot");
  check("다시 접속하면 같은 캐릭터", !again.data.born && again.me.id === r.me.id && again.me.name === r.me.name);

  // ── 지역의 여러 몬스터
  { const m = await newUser(); let q = await call(m, "boot"); const id = q.me.hunt.mobs[0]; const fox = B.mobs.findIndex((o) => o.field === 0 && !o.kind && o.lv === 3), g = q.me.gold; await skip(60); q = await call(m, "sync", { hunted: { [fox]: 1 } }); // 레벨 1 이 레벨 3 을 잡음
    check("직접 사냥: 같은 사냥터의 센 몬스터도 잡은 만큼 보상 (레벨에 맞게 더 많이)", q.hunt.kills === 1 && q.me.gold === g + B.mobs[fox].gold && B.mobs[fox].gold > B.mobs[id].gold, q.hunt);
    check("몬스터 192종 · 사냥터마다 6종(보통 4 · 정예 1 · 희귀 1) · 자동 사냥은 지금 사냥터의 보통 몬스터만", B.mobs.length === 192 && B.fields.length === 32 && B.fields.every((f, i) => f.mobs.length === 6 && [0, 0, 0, 0, 1, 2].every((k, n) => (B.mobs[f.mobs[n]].kind || 0) === k && B.mobs[f.mobs[n]].field === i)) && q.me.hunt.mobs.every((x) => B.mobs[x].field === 0 && !B.mobs[x].kind), q.me.hunt.mobs); }
  // ── 사냥터 스무 곳 · 탐험 · 의뢰 · 희귀 몬스터
  { const m = await newUser(); let q = await call(m, "boot"); const go = (zone, spot) => call(m, "zone", { zone, spot }), F = B.fields, X = B.explore, set = (s) => db.query(`update adventure.characters set ${s} where user_id = $1`, [m]);
    const [a, b, c, d, elite, rare] = F[0].mobs;
    check("새 캐릭터는 햇살 초원에서 시작 · 다른 사냥터는 잠김", q.me.hunt.zone === 0 && q.me.hunt.spot === 0 && Object.keys(q.me.explore).join() === "0" && !(await go(0, 1)).ok && !(await go(1, 0)).ok);
    for (const w of [{ zone: 0, spot: 4 }, { zone: 0, spot: -1 }, { zone: 9 }, { zone: 0, spot: "x" }]) check("이상한 사냥터 번호는 거절 " + JSON.stringify(w), !(await call(m, "zone", w)).ok);
    await skip(30); q = await call(m, "sync", { hunted: { [elite]: 1 } }); check("정예를 잡으면 탐험 기록과 보상", q.hunt.kills === 1 && q.me.explore[0][1] === 1 && q.me.explore[0][3].includes(elite), [q.hunt, q.me.explore]);
    await skip(30); q = await call(m, "sync", { hunted: { [rare]: 1 } }); check("희귀 몬스터는 나타날 때가 되기 전에는 인정하지 않음", q.me.explore[0][2] === 0 && q.me.hunt.rareIn > 0, q.me.explore[0]);
    await db.query("update adventure.hunting_state set rare_at = adventure.clock() where user_id = $1", [m]); await skip(30);
    q = await call(m, "sync", { hunted: { [rare]: 5 } }); check("희귀 몬스터: 한 번에 하나만 · 장비 하나는 꼭 · 다음까지 기다림", q.me.explore[0][2] === 1 && q.hunt.items.length >= 1 && q.me.hunt.rareIn >= X.rareSec[0] - 1, [q.me.explore[0], q.hunt, q.me.hunt.rareIn]);
    check("의뢰: 못 채우면 거절", !(await call(m, "quest", { field: 0, i: 0 })).ok && !(await call(m, "quest", { field: 0, i: 9 })).ok && !(await call(m, "quest", { field: 7, i: 0 })).ok);
    const g = q.me.gold; q = await call(m, "quest", { field: 0, i: 2 }); check("의뢰: 희귀 몬스터 보상 받기", q.ok && q.me.gold > g && (q.me.explore[0][4] & 4) === 4, q); check("의뢰: 두 번은 못 받음", !(await call(m, "quest", { field: 0, i: 2 })).ok);
    await db.query("update adventure.explore set kills = $2, found = $3 where user_id = $1", [m, X.openKills, [a, b, c, d, elite, rare]]);
    await set(`level = ${F[1].minLevel}`); check("앞 사냥터를 충분히 돌면 다음 사냥터가 열림", (q = await go(0, 1)).ok && q.me.explore[1] && !(await go(0, 2)).ok);
    await set(`level = ${F[3].skip}`); check("레벨이 충분히 높으면 건너뛰어도 열림", (await go(0, 3)).ok);
    await set("level = 80, floors = 0"); check("레벨이 높아도 앞 지역 보스를 못 이기면 잠김", !(await go(1, 0)).ok);
    await set("level = 100, floors = 80"); let open_ = 0; for (let f = 0; f < 32; f++) { const w = await go(f >> 2, f & 3); if (w.ok && w.me.hunt.mobs.length && w.me.hunt.mobs.every((x) => B.mobs[x].field === f)) open_++; } check("레벨 100 · 보스 모두 → 서른두 곳 다 갈 수 있음", open_ === 32, open_);
    await db.query("update adventure.explore set kills = 100000, elites = 100, rares = 9, found = $2 where user_id = $1 and field = 4", [m, F[4].mobs]); q = await call(m, "sync"); check("탐험도 100%", q.me.explore[4][5] === 100, q.me.explore[4]);
    let got = 0; for (let i = 0; i < 4; i++) { const w = await call(m, "quest", { field: 4, i }); if (w.ok) got++; } check("의뢰 네 개 모두 받기", got === 4, got); }
  // ── 직접 사냥 (자동을 껐을 때)
  { const m = await newUser(); let q = await call(m, "boot"); const id = q.me.hunt.mobs[0];
    await skip(60); q = await call(m, "sync", { hunted: {} });
    check("직접 사냥: 안 잡았으면 시간이 지나도 보상 없음", q.ok && q.hunt.kills === 0 && q.me.gold === 100, q.hunt);
    await skip(30); q = await call(m, "sync", { hunted: { [id]: 3 } });
    check("직접 사냥: 잡은 만큼만 보상", q.hunt.kills === 3 && q.me.gold === 100 + 3 * B.mobs[id].gold, q.hunt);
    await skip(30); q = await call(m, "sync", { hunted: { [id]: 999999, 19: 50 } });
    const most = 50000 / ((q.me.hunt.ms[q.me.hunt.mobs.indexOf(id)] - B.hunt.spawnMs) * B.hunt.skillPct / 100) + 1; // 사냥터 스킬로 빨라지는 몫까지
    check("직접 사냥: 부풀려도 그 시간에 잡을 수 있는 만큼까지 · 다른 지역 몬스터는 무시", q.hunt.kills > 3 && q.hunt.kills <= most, [q.hunt, most]);
    for (const bad of [{ [id]: -5 }, { [id]: 1e30 }, { [id]: "x" }, [9], "9"]) { q = await call(m, "sync", { hunted: bad }); check("직접 사냥: 이상한 값은 보상 없음 " + JSON.stringify(bad), !q.ok || q.hunt.kills === 0, q); }
    await skip(3600); q = await call(m, "sync", { hunted: {} });
    check("직접 사냥이어도 자리를 비운 동안의 보상은 그대로", q.hunt.off && q.hunt.kills > 10, q.hunt);
    await call(u, "sync"); await call(v, "sync");
  }

  // ── 사냥 정산
  await skip(60);
  const id = randomUUID();
  const [a, b] = await Promise.all([call(u, "sync", {}, id), call(u, "sync", {}, id)]);
  check("같은 요청을 두 번 보내면 답도 같고 한 번만 지급", a.hunt.kills > 0 && JSON.stringify(a) === JSON.stringify(b) && b.me.gold === a.me.gold, [a.hunt, b.hunt]);
  r = await call(u, "sync");
  check("바로 다시 정산하면 받을 것이 없다", r.hunt.kills === 0 && r.me.xp === a.me.xp && r.me.gold === a.me.gold, r.hunt);
  await skip(3600);
  const kid = randomUUID();
  const off1 = await call(u, "boot", {}, kid), off2 = await call(u, "boot", {}), off3 = await call(u, "boot", {}, kid);
  check("오프라인 보상 1시간: 지급되고, 다시 접속 · 같은 요청에는 안 늘어남", off1.hunt.off && off1.hunt.kills > 100 && off2.hunt.kills === 0 && off3.hunt.kills === off1.hunt.kills && off2.me.kills === off1.me.kills, [off1.hunt, off2.hunt]);
  const w1 = await newUser(), w2 = await newUser();
  await call(w1, "boot"); await call(w2, "boot");
  await skip(8 * 3600); const h8 = await call(w1, "sync");
  await skip(60 * 3600); const h68 = await call(w2, "sync");
  check("오프라인 보상은 8시간까지만", h8.hunt.sec === 28800 && h68.hunt.sec === 28800 && Math.abs(h8.hunt.kills - h68.hunt.kills) < 3, [h8.hunt.kills, h68.hunt.kills]);
  check("오프라인에는 희귀 위 장비가 안 나온다", h68.hunt.items.every((i) => i.r <= 2));

  // ── 장비
  await db.query("update adventure.characters set gold = 100000 where user_id = $1", [u]);
  r = await call(u, "bag");
  const it = r.data.bag[0];
  const before = r.me.power;
  r = await call(u, "equip", { id: it.id });
  check("장착: 전투력 차이가 미리 보여 준 값과 같다", r.ok && r.me.power - before === it.diff && r.me.equip[it.slot].id === it.id, [before, it.diff, r.me.power]);
  let up = 0, down = 0, seen = r.me.equip[it.slot].plus;
  for (let i = 0; i < 40; i++) { const q = await call(u, "enhance", { id: it.id }); if (!q.ok) { r = q; break; } if (q.data.item.plus < seen) down++; if (q.data.ok) up++; seen = q.data.item.plus; }
  check("강화: +10 까지 오르고 실패해도 안 내려가고 안 부서짐, 그 뒤엔 막힘", up === 10 && down === 0 && r.error === "max", [up, down, r]);
  r = await call(v, "boot");
  check("남의 장비는 장착 · 판매 · 강화할 수 없다", (await call(v, "equip", { id: it.id })).error === "no_item" && (await call(v, "sell", { ids: [it.id] })).error === "no_item" && (await call(v, "enhance", { id: it.id })).error === "no_item");
  check("끼고 있는 장비는 팔리지 않는다", (await call(u, "sell", { ids: [it.id] })).error === "no_item");
  const s = (await call(u, "bag")).data.bag[0];
  const [s1, s2] = await Promise.all([call(u, "sell", { ids: [s.id, s.id] }), call(u, "sell", { ids: [s.id] })]);
  check("판매: 같은 장비를 동시에 두 번 팔아도 한 번만", [s1, s2].filter((x) => x.ok).length === 1 && (s1.ok ? s1 : s2).data.gold === s.price, [s1.data, s2]);
  r = await call(u, "unequip", { slot: it.slot });
  check("장비 해제", r.ok && !r.me.equip[it.slot] && r.data.bag.some((x) => x.id === it.id));
  await db.query("update adventure.characters set gold = 0 where user_id = $1", [v]);
  const vi = (await call(v, "boot")).me.equip[0].id;
  check("골드가 모자라면 강화 안 됨", (await call(v, "enhance", { id: vi })).error === "no_gold");

  // ── 던전: 두 계산이 같은가
  let same = 0, n = 0, wins = 0, drunk = 0;
  for (let i = 0; i < 240; i++) {
    const fl = i % B.floors.length, lv = Math.max(1, B.floors[fl].lv + Math.floor(Math.random() * 12) - 5), q = 0.25 + Math.random() * 0.75;
    const run = { seed: 1 + Math.floor(Math.random() * 2147483645), dungeon: Math.floor(fl / 10), floor: (fl % 10) + 1, skills: [0, 1, 2, 3, 4, 5, 6].map(() => Math.floor(Math.random() * 11)),
      stats: { atk: Math.floor((10 + lv * 6) * q), def: Math.floor((5 + lv * 4) * q), hp: Math.floor((100 + lv * 38) * q), crit: Math.floor(Math.random() * 600), aspd: 100 + Math.floor(Math.random() * 100), pot: [i % 4, i % 3], job: (i >> 1) % 5 } };
    const g = play(run);
    const out = (await db.query("select * from adventure.replay(adventure.cfg(), $1, $2, $3, $4, $5)", [B.floors[fl], run.stats, run.skills, run.seed, JSON.stringify(g.log)])).rows[0];
    n++; if (g.over === 1) wins++;
    const used = run.stats.pot.map((v, k) => v - g.pot[k]); drunk += used[0] + used[1];
    if (out.result === g.over && out.ticks === g.t && String(out.used) === String(used)) same++; else if (n - same < 3) console.log(run, g.over, g.t, out);
  }
  check(`던전 결과: 화면 계산 = 서버 다시 계산 (${same}/${n}, 이긴 판 ${wins} · 물약 ${drunk})`, same === n && drunk > 40 && wins > 40 && n - wins > 40);

  // ── 직업
  { const m = await newUser(); let q = await call(m, "boot"); const at = q.me;
    check("처음에는 직업이 비어 있음", at.job === null, at.job);
    for (const bad of [{ job: 5 }, { job: -1 }, {}, { job: "x" }]) check("없는 직업은 거절 " + JSON.stringify(bad), !(await call(m, "job", bad)).ok);
    for (const j of [1, 2, 3, 4, 0]) {
      q = await call(m, "job", { job: j }); const s = B.jobs[j].stat, w = q.me.equip[0], base = (k) => B.hero.base[k] + Object.values(q.me.equip).reduce((a, e) => a + (e[k] || 0), 0);
      check(`${B.jobs[j].name}: 능력치 = 설정값`, q.ok && q.me.job === j && ["atk", "def", "hp", "aspd"].every((k) => q.me[k] === Math.floor((base(k) * s[k]) / 100)) && q.me.crit === base("crit") + B.jobs[j].crit && !!w, [j, q.me]);
      await db.query("select adventure.give_item($1, 0, 5, 2)", [m]); const it = (await call(m, "bag")).data.bag[0], had = q.me.power, z = await call(m, "equip", { id: it.id });
      check(`${B.jobs[j].name}: 미리 보여 준 전투력 차이가 맞음`, z.me.power - had === it.diff, [had, it.diff, z.me.power]);
    }
    await call(m, "job", { job: 2 }); q = await call(m, "enter", { dungeon: 0, floor: 1 });
    check("던전 기록에 입장할 때 직업이 남음 (싸우는 중에 바꿔도 그대로)", q.data.run.stats.job === 2 && (await call(m, "job", { job: 1 })).ok, q.data.run.stats);
    const g = play(q.data.run); await skip(100); q = await call(m, "finish", { run: q.data.run.id, log: g.log });
    check("직업 스킬로 이긴 결과를 인정", q.ok && q.data.win === (g.over === 1), q.data);
  }

  // ── 마을 상점
  { const m = await newUser(); let q = await call(m, "boot"); const own = q.me.pot, cost = q.me.shop;
    check("처음에 물약을 조금 갖고 시작", own[0] === 3 && own[1] === 1 && cost.length === 3 && cost[0] > 0, q.me);
    check("골드가 모자라면 못 산다", (await call(m, "buy", { i: 2, n: 1 })).error === "no_gold");
    await db.query("update adventure.characters set gold = 100000 where user_id = $1", [m]);
    q = await call(m, "buy", { i: 0, n: 5 });
    check("물약 사기: 골드가 줄고 물약이 늘어남", q.ok && q.me.pot[0] === 8 && q.me.gold === 100000 - cost[0] * 5, q);
    for (const bad of [{ i: 0, n: -3 }, { i: 0, n: 0 }, { i: 3, n: 1 }, { i: -1, n: 1 }, { n: 1 }, { i: 0 }, { i: 0, n: 1e9 }]) check("이상한 구매는 거절 " + JSON.stringify(bad), !(await call(m, "buy", bad)).ok);
    for (let k = 0; k < 5; k++) q = await call(m, "buy", { i: 1, n: 10 });
    check("물약은 정해진 수까지만", q.error === "pot_full", q);
    { const had = (await call(m, "sync")).me.pot; q = await call(m, "drink", { i: 1 }); check("사냥터에서 마나 물약 한 개 마심", q.ok && q.me.pot[1] === had[1] - 1 && q.me.pot[0] === had[0], q);
      for (let k = 0; k < had[1]; k++) q = await call(m, "drink", { i: 1 }); check("없는 물약은 못 마심 (0 아래로 안 내려감)", q.error === "no_potion", q); q = await call(m, "drink", { i: 2 }); check("이상한 물약 번호는 거절", q.error === "bad_request", q); q = await call(m, "drink", {}); check("번호 없으면 거절", q.error === "bad_request", q); await call(m, "buy", { i: 1, n: 3 }); }
    q = await call(m, "buy", { i: 2, n: 2 });
    check("장비 상자: 내 레벨에 맞는 장비", q.ok && q.data.items.length === 2 && q.data.items.every((o) => o.tier === 0 && q.data.bag.some((e) => e.id === o.id)), q.data);
    let sum = 0; for (let k = 0; k < 300; k++) { const it = (await db.query("select adventure.sell_price(adventure.cfg(), i) p from adventure.inventory i where id = (adventure.give_item($1, 0, 1, adventure.pick_rarity(adventure.cfg()->'drop'->'floor'))->>'id')::bigint", [m])).rows[0]; sum += it ? +it.p : 0; await db.query("delete from adventure.inventory where user_id = $1 and id not in (select item_id from adventure.equipment)", [m]); }
    check("장비 상자를 사서 되팔아 골드를 불릴 수 없음", sum / 300 < cost[2], [sum / 300, cost[2]]);
    await db.query("update adventure.characters set hp = 60, atk = 6 where user_id = $1", [m]);
    q = await call(m, "enter", { dungeon: 0, floor: 1 }); const run = q.data.run, had = q.me.pot; await skip(100); const g = new Battle(B, run, B.floors[0]); while (!g.over) { g.cast(g.hp < g.s.hp ? 4 : 5); g.step(); }
    q = await call(m, "finish", { run: run.id, log: g.log });
    check("던전에서 마신 만큼만 줄어듦 (한 판에 3개까지)", run.stats.pot[0] === 3 && q.me.pot[0] === had[0] - (3 - g.pot[0]) && q.me.pot[1] === had[1] - (run.stats.pot[1] - g.pot[1]) && g.pot[0] < 3, [run.stats, g.pot, q.me.pot]);
  }

  // ── 던전 입장 · 검증
  await db.query("update adventure.characters set level = 20 where user_id = $1", [u]);
  await db.query("select adventure.recalc($1)", [u]);
  check("앞 층을 안 깨고 건너뛸 수 없다", (await call(u, "enter", { dungeon: 0, floor: 3 })).error === "locked");
  check("앞 던전 보스를 안 깨면 다음 던전 잠김", (await call(u, "enter", { dungeon: 1, floor: 1 })).error === "locked");
  r = await call(u, "enter", { dungeon: 0, floor: 1 });
  let run = r.data.run, g = play(run);
  r = await call(u, "finish", { run: run.id, log: g.log });
  check("시간이 안 흘렀는데 이겼다고 하면 거절 (순간 클리어 조작)", g.over === 1 && r.data.win === false && r.data.result === 4 && r.me.floors === 0, r.data);
  check("끝난 판을 다시 보내면 거절", (await call(u, "finish", { run: run.id, log: g.log })).error === "no_run");
  r = await call(u, "enter", { dungeon: 0, floor: 1 }); run = r.data.run; const left = r.me.dungeons[0].left;
  await skip(100); g = play(run);
  check("남의 판을 끝낼 수 없다", (await call(v, "finish", { run: run.id, log: g.log })).error === "no_run");
  const fid = randomUUID();
  r = await call(u, "finish", { run: run.id, log: g.log }, fid); const r2 = await call(u, "finish", { run: run.id, log: g.log }, fid);
  check("정상 클리어: 기록 · 경험치 · 골드 · 장비 · 입장 횟수 돌려줌 · 재전송해도 한 번만", r.data.win && r.data.first && r.me.floors === 1 && r.data.items.length === 1 && r.me.dungeons[0].left === left + 1 && r2.me.gold === r.me.gold, r.data);
  for (let i = 0; i < 9; i++) r = await call(u, "enter", { dungeon: 0, floor: 1 });
  check("하루 입장 횟수가 끝나면 막힘", r.error === "no_entry", r);
  await db.query("update adventure.characters set level = 1 where user_id = $1", [v]);
  await db.query("select adventure.recalc($1)", [v]);
  await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor) values ($1, 0, 9)", [v]);
  run = (await call(v, "enter", { dungeon: 0, floor: 10 })).data.run; await skip(100);
  r = await call(v, "finish", { run: run.id, log: [], win: true, floors: 50 });
  check("약한 캐릭터가 이겼다고 우겨도 서버 계산대로 진다", r.data.win === false && r.me.floors === 0, r.data);

  // ── 일일 퀘스트
  await db.query("update adventure.daily_missions set progress = 50, done_at = now() where user_id = $1 and code = 'kill50'", [u]);
  r = await call(u, "sync");
  check("퀘스트 진행이 쌓인다 (처치 · 장비 · 강화 · 던전)", ["kill50", "dun1"].every((k) => r.me.missions[k]), r.me.missions);
  const [m1, m2] = await Promise.all([call(u, "mission", { id: "dun1" }), call(u, "mission", { id: "dun1" })]);
  check("퀘스트 보상은 동시에 눌러도 한 번만", [m1, m2].filter((x) => x.ok).length === 1 && [m1, m2].some((x) => x.error === "not_ready"));
  check("안 끝난 퀘스트는 못 받음", (await call(u, "mission", { id: "boss1" })).error === "not_ready");
  const day = (await db.query("select adventure.game_day('2026-12-27T08:59:00+09') a, adventure.game_day('2026-12-27T09:00:00+09') b")).rows[0];
  check("퀘스트 하루는 오전 9시(한국)에 바뀐다", new Date(day.b) - new Date(day.a) === 86400000, day);
  await skip(86400); r = await call(u, "sync");
  check("다음 날 퀘스트 · 입장 횟수 초기화", !r.me.missions.dun1 && r.me.dungeons[0].left === 5, r.me.missions);

  // ── 시즌
  const q = (await db.query("select * from adventure.season_of('2026-12-30T12:00:00+09')")).rows[0];
  const iso = (d) => new Date(d).toISOString();
  check("시즌: 월 09:00 ~ 일 23:59 (한국)", iso(q.s) === "2026-12-28T00:00:00.000Z" && iso(q.e) === "2027-01-03T14:59:00.000Z", q);
  const e = (await db.query("select * from adventure.season_of('2026-12-28T08:59:00+09')")).rows[0];
  check("월요일 9시 전은 아직 지난 시즌", iso(e.s) === "2026-12-21T00:00:00.000Z");
  await call(v, "sync");
  await skip(8 * 86400);
  await Promise.all([call(u, "sync"), call(v, "sync")]);
  r = await call(u, "sync");
  const sn = (await db.query("select kind, count(*)::int n from adventure.leaderboard_snapshots group by 1")).rows;
  check("끝난 시즌이 한 번 정산되고 순위 4종이 남는다", r.me.season && sn.length === 4, [r.me.season, sn]);
  const sid = r.me.season.id;
  const [c1, c2] = await Promise.all([call(u, "season", { id: sid }), call(u, "season", { id: sid })]);
  check("시즌 보상은 한 번만", [c1, c2].filter((x) => x.ok).length === 1 && [c1, c2].some((x) => x.error === "already"), [c1.data, c2]);
  const cos = (await call(u, "cosmetics")).data.cosmetics;
  check("가진 꾸미기만 쓸 수 있다", (await call(u, "wear", { kind: "title", code: cos.find((x) => x[0] === "title")[1] })).ok && (await call(u, "wear", { kind: "frame", code: "없는것" })).error === "locked");

  // ── 랭킹
  for (const k of ["power", "level", "dungeon", "weekly"]) {
    const a = await call(u, "rank", { kind: k });
    check(`랭킹 ${k}: 목록 · 내 순위`, a.ok && a.data.rows.length > 0 && a.data.me.rank >= 1 && a.data.rows[a.data.me.rank - 1][2] === r.me.level, a);
  }
  const id2 = (await call(u, "rank", { kind: "power" })).data.rows.map((x) => x[0]).find((x) => x !== r.me.id);
  const pk = (await call(u, "peek", { id: id2 })).data;
  check("다른 사람 정보는 공개해도 되는 것만", pk.name && !("gold" in pk) && !("xp" in pk) && !("user_id" in pk) && !JSON.stringify(pk).includes(v), pk);

  // ── 이름
  check("이름 바꾸기 · 24시간 · 겹침 · 나쁜 말 · 기호", (await call(u, "rename", { name: "별빛용사" })).me.name === "별빛용사" && (await call(u, "rename", { name: "달빛용사" })).error === "too_soon" && (await call(v, "rename", { name: "별빛용사" })).error === "name_taken" && (await call(v, "rename", { name: "운영자임" })).error === "bad_name" && (await call(v, "rename", { name: "<b>a" })).error === "bad_name");

  // ── 보안
  const as = (uid, sql) => db.transaction(async (tx) => { await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid })]); await tx.exec("set local role authenticated"); return (await tx.query(sql)).rows; });
  const denied = (sql) => as(v, sql).then(() => false, (x) => /permission denied|row-level/.test(x.message));
  // ── 마을에서 만나기
  { const [a, b, c] = [await newUser(), await newUser(), await newUser()], ids = []; for (const x of [a, b, c]) ids.push((await call(x, "boot")).me.id);
    let q = await call(a, "town", { x: 1.5, y: -2 }); const base = q.data.n;
    q = await call(b, "town", { x: 99, y: "-5", say: 0, name: "가짜", eq: [0] });
    check("마을: 다른 사람의 자리 · 이름 · 직업 · 입은 장비가 보임, 나는 안 보임", q.ok && q.data.who.some((w) => w.id === ids[0] && w.x === 1.5 && w.y === -2 && w.name && Array.isArray(w.eq) && w.job === 0) && !q.data.who.some((w) => w.id === ids[1]), q);
    q = await call(a, "town", { x: 1.5, y: -2 }); const w = q.data.who.find((o) => o.id === ids[1]);
    check("마을: 자리는 마을 안으로 · 말은 번호로 · 보낸 이름은 무시", w && w.x === 15 && w.y === -5 && w.say === 0 && w.name !== "가짜" && q.data.n === base + 1, q);
    check("마을: 정해진 말이 아니면 거절", (await call(a, "town", { say: 99 })).error === "bad_request" && (await call(a, "town", { say: "욕" })).error === "bad_request" && (await call(a, "town", { x: "NaN?" })).error === "bad_request");
    check("마을: 캐릭터가 없으면 거절", (await call(await newUser(), "town", {})).error === "bad_request");
    await skip(8); await call(b, "town", { x: 0, y: 0 }); q = await call(a, "town", {}); check("마을: 말은 잠시 뒤 사라짐", q.data.who.find((o) => o.id === ids[1]).say === null, q);
    await skip(16); q = await call(a, "town", {}); check("마을: 소식이 끊기면 사라짐", q.data.n === 0 && q.data.who.length === 0, q);
    const many = []; for (let i = 0; i < 16; i++) { const x = await newUser(); await call(x, "boot"); many.push(call(x, "town", { x: i - 8, y: 0 })); } await Promise.all(many);
    q = await call(a, "town", {}); check("마을: 수는 모두 세고 화면에는 12명까지", q.data.n === 16 && q.data.who.length === 12, [q.data.n, q.data.who.length]);
    // 사냥터: 서버가 아는 곳이 같은 사람끼리만 보인다
    await call(b, "town", { x: 99, y: 99, field: true }); q = await call(a, "town", { x: 1, y: 30, field: true }); const near = q.data.who;
    check("사냥터: 같은 사냥터 사람만 보임 · 자리는 사냥터 안으로", near.length === 1 && near[0].id === ids[1] && near[0].x === 30 && near[0].y === 49 && q.data.n === 1, q);
    check("친구: 등록 전에는 지도에 아무도 없음", q.data.friends.length === 0 && !("where" in q.data), q.data.friends);
    await db.query("update adventure.hunting_state set spot = 1 where user_id = $1", [b]); await call(b, "town", { field: true, zone: 0, spot: 0 });
    q = await call(a, "town", { field: true }); check("사냥터: 다른 사냥터 사람은 안 보임 · 보낸 번호는 무시", q.data.n === 0 && !q.data.who.length, q);
    q = await call(c, "town", {}); check("사냥터: 사냥 나간 사람은 마을에서 안 보임", !q.data.who.some((w) => w.id === ids[1] || w.id === ids[0]), q);
    q = await call(a, "friend", { id: ids[1], on: true }); check("친구: 등록하면 있는 곳이 보임", q.ok && q.data.length === 1 && q.data[0].id === ids[1] && q.data[0].field === 1, q);
    await call(a, "friend", { id: ids[1], on: true }); q = await call(a, "town", { field: true }); check("친구: 두 번 눌러도 하나 · 다른 사냥터에 있어도 지도에는 보임", q.data.friends.length === 1 && q.data.friends[0].field === 1 && !q.data.who.length, q);
    check("친구: 상대 목록에는 저절로 생기지 않음", (await call(b, "town", { field: true })).data.friends.length === 0);
    check("친구: 나 · 없는 사람 · 이상한 값은 거절", (await call(a, "friend", { id: ids[0], on: true })).error === "bad_request" && (await call(a, "friend", { id: "00000000-0000-4000-8000-000000000000", on: true })).error === "bad_request" && (await call(a, "friend", { id: "x", on: true })).error === "bad_request" && (await call(a, "friend", {})).error === "bad_request");
    await skip(16); q = await call(a, "town", { field: true }); check("친구: 접속이 끊기면 쉬는 중", q.data.friends.length === 1 && q.data.friends[0].field === null, q);
    q = await call(a, "friend", { id: ids[1], on: false }); check("친구: 끊으면 사라짐", q.ok && q.data.length === 0, q);
    for (let i = 0; i < 12; i++) await call(await newUser(), "boot");
    await db.query("insert into adventure.friends (user_id, friend_id) select $1, user_id from adventure.characters where user_id not in ($1, $2) limit 30", [a, b]);
    const fn = (await db.query("select count(*)::int n from adventure.friends where user_id = $1", [a])).rows[0].n; check("친구: 30명까지", fn === 30 && (await call(a, "friend", { id: ids[1], on: true })).error === "friend_full", fn);
  }

  // ── 함께 보스 잡기
  { const P = []; for (let i = 0; i < 3; i++) { const x = await newUser(); await call(x, "boot"); P.push(x); }
    const hit = (run, floor) => { const g = new Battle(B, run, floor); while (!g.over) { g.auto(); g.step(); } return g; };
    let q = await call(P[0], "raid"); const R0 = q.data;
    check("함께 보스: 처음 상태", q.ok && R0.lv === 1 && R0.hp === B.raid.hp && R0.max === B.raid.hp && R0.left === B.raid.tries && R0.gift === 0 && R0.people === 0, q);
    check("함께 보스: 싸우지 않은 사람은 보상 없음", (await call(P[0], "raid_claim")).error === "not_ready");
    let e = await call(P[0], "raid_enter");
    q = await call(P[0], "finish", { run: e.data.run.id, log: hit(e.data.run, e.data.field).log, dealt: 9999, hp: 0 });
    check("함께 보스: 시간이 흐르지 않은 가짜 결과는 거절 · 체력 그대로", q.data.result === 4 && (await call(P[0], "raid")).data.hp === B.raid.hp, q);
    // 셋이 동시에 싸우고 동시에 끝낸다 (레벨 1 · 30 · 1 인데 아무것도 안 하는 사람)
    await db.query("update adventure.characters set level = 30, atk = 900, def = 400, hp = 9000, aspd = 118, crit = 150, skills = '{5,4,4,3}' where user_id = $1", [P[1]]);
    const E = await Promise.all(P.map((x) => call(x, "raid_enter"))), G = E.map((x, i) => (i === 2 ? (() => { const g = new Battle(B, x.data.run, x.data.field); while (!g.over) g.step(); return g; })() : hit(x.data.run, x.data.field)));
    const want = G.map((g) => (g.over === 1 ? 1000 : 1000 - Math.ceil((g.mobs[0].hp * 1000) / g.mobs[0].max)));
    await skip(100); const F = await Promise.all(P.map((x, i) => call(x, "finish", { run: E[i].data.run.id, log: G[i].log })));
    check("함께 보스: 화면과 서버가 같은 만큼 깎음 · 레벨이 달라도 비슷", F.every((f, i) => f.ok && f.data.dealt === want[i] && f.data.ticks === G[i].t) && want[0] === 1000 && want[1] === 1000 && want[2] > 300 && want[2] <= 1000, [want, F.map((f) => f.data)]);
    const sum = want.reduce((x, y) => x + y, 0); q = (await call(P[0], "raid")).data;
    check("함께 보스: 동시에 끝나도 하나도 안 잃음 · 쓰러지면 다음 힘으로", q.lv === 2 && q.max === B.raid.hp * 2 && q.hp === B.raid.hp * 3 - sum && q.people === 3 && q.pts === 1000 && q.left === B.raid.tries - 2, [q, sum]);
    check("함께 보스: 많이 깎은 순서로 보임", q.top.length === 3 && q.top.every((x, i) => !i || q.top[i - 1].pts >= x.pts) && !JSON.stringify(q).includes(P[1]), q.top);
    check("함께 보스: 같은 판을 다시 보내면 거절", (await call(P[0], "finish", { run: E[0].data.run.id, log: G[0].log })).error === "no_run");
    const had = (await call(P[0], "sync")).me, C = await Promise.all([call(P[0], "raid_claim"), call(P[0], "raid_claim"), call(P[0], "raid_claim")]);
    const got = C.filter((x) => x.ok);
    check("함께 보스: 보상을 동시에 세 번 눌러도 한 번만", had.raid.gift === 1 && got.length === 1 && got[0].data.n === 1 && got[0].data.gold > 0 && got[0].data.items.length === 1 && got[0].data.items[0].r >= 1 && got[0].me.gold === had.gold + got[0].data.gold + (got[0].hunt?.gold || 0) && got[0].me.raid.gift === 0, [had.gold, got.map((x) => [x.me.gold, x.data.gold, x.data.items.map((i) => i.r), x.hunt]), C.map((x) => x.error)]);
    await call(P[0], "raid_enter"); check("함께 보스: 하루 도전 횟수까지만", (await call(P[0], "raid_enter")).error === "no_entry");
    await db.query("update adventure.raids set lv = 99"); check("함께 보스: 하루 보상은 정해진 수까지", (await call(P[1], "sync")).me.raid.gift === B.raid.giftMax);
    await skip(86400); q = (await call(P[1], "raid")).data;
    check("함께 보스: 다음 날 새 보스 · 어제 보상은 아직 받을 수 있음", q.lv === 1 && q.boss !== R0.boss && q.boss < B.bosses.length && q.left === B.raid.tries && q.gift === B.raid.giftMax && q.pts === 0, q);
    await skip(86400); check("함께 보스: 이틀 지나면 못 받음", (await call(P[1], "raid_claim")).error === "not_ready");
  }
  const tables = (await db.query("select tablename t, rowsecurity r from pg_tables where schemaname = 'adventure'")).rows;
  check(`RLS: 표 ${tables.length}개 모두 켜짐`, tables.length >= 14 && tables.every((x) => x.r));
  check("RLS: 직접 읽어도 자기 것만 보인다", (await as(v, "select * from adventure.characters")).length === 1 && (await as(v, `select * from adventure.inventory where user_id = '${u}'`)).length === 0);
  const w = [];
  for (const x of ["update adventure.characters set gold = 999999", "insert into adventure.reward_claims (user_id, claim) values (auth.uid(), 'x')", "delete from adventure.equipment", "update adventure.characters set power = 99999", "select adventure.gain(auth.uid(), 99999, 99999)", "select adventure.give_item(auth.uid(), 4, 50, 4)", "select * from adventure.config"]) w.push(await denied(x));
  check("직접 쓰기 · 안쪽 함수 호출은 모두 막힘", w.every(Boolean), w);
  const junk = [];
  for (const [x, p] of [["zone", { zone: 99 }], ["zone", {}], ["zone", { zone: "x" }], ["equip", { id: "1;drop table" }], ["enter", { dungeon: -1, floor: 1 }], ["finish", { run: "abc" }], ["finish", {}], ["skill", { i: 9 }], ["skill", {}], ["sell", {}], ["sell", { ids: ["a"] }], ["mission", {}], ["season", { id: "x" }], ["wear", { kind: "name", code: "x" }], ["wear", {}], ["rank", { kind: "x" }], ["peek", { id: "x" }], ["없는것", {}]]) { const z = await call(v, x, p); junk.push(z.ok === false ? "" : x + JSON.stringify(p)); }
  check("이상한 값은 모두 거절", junk.every((x) => !x), junk);
  const w3 = await newUser(); let lim = 0;
  for (let i = 0; i < 90; i++) if ((await call(w3, "sync")).error === "rate") lim++;
  check("1분에 80번 넘게 부르면 막힘 + 비정상 기록", lim >= 1 && (await db.query("select flags from adventure.profiles where user_id = $1", [w3])).rows[0].flags === 1, lim);
  console.log(bad ? `\n실패 ${bad}` : "\n모두 통과");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
