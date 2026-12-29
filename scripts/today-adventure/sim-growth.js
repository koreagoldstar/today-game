/** 진짜 서버 함수로 며칠을 살아 보는 봇: node scripts/today-adventure/sim-growth.js [날 수] [하루 접속 횟수] [직업] [시작 레벨 · 층은 레벨에 맞춤] */
const B = require("../../games/today-adventure/balance.js");
const Battle = require("../../games/today-adventure/battle.js");
const { open } = require("./local-db.js");
(async () => {
  const days = +process.argv[2] || 28, per = +process.argv[3] || 3;
  const { call, newUser, setClock, db } = await open();
  await db.exec("update adventure.config set data = jsonb_set(data, '{limits,perMinute}', '100000')");
  let off = 0, last = Date.now();
  const skip = async (s) => { off += s; await setClock(off); };
  const u = await newUser();
  const job = +process.argv[4] || 0, G = B.grow;
  await call(u, "boot"); await call(u, "job", { job });
  if (process.argv[5]) { // 높은 레벨부터: 그 레벨에 맞는 영웅 장비 +8 · 앞 던전 보스를 이긴 상태
    const L = +process.argv[5], z = Math.min(7, Math.floor(L / 10) - 1);
    for (let d = 0; d < z; d++) await db.query("insert into adventure.dungeon_records (user_id, dungeon, best_floor) values ($1, $2, 10)", [u, d]);
    await db.query("update adventure.characters set level = $2::int, floors = $3::int, gold = 2000000, skills = adventure.learn(adventure.cfg(), skills, $2::int) where user_id = $1", [u, L, z * 10]);
    for (let s = 0; s < 6; s++) await db.query("select adventure.give_item($1, $2, $3, 3, 'x', $4)", [u, z - 1, L, s]);
    await db.query("update adventure.inventory set plus = 8 where user_id = $1", [u]); await db.query("select adventure.item_calc(id) from adventure.inventory where user_id = $1", [u]);
    await db.query("update adventure.characters set research = array[6,6,6,6,6,6] where user_id = $1", [u]); await call(u, "equip_best");
  }
  let r = await call(u, "boot"), me = r.me, wins = 0, losses = 0, sp = {};
  const upd = (x) => { if (x.me) me = x.me; return x; };
  for (let d = 1; d <= days; d++) {
    for (let s = 0; s < per; s++) {
      for (let k = 0; k < 8; k++) { await skip(d === 1 && s === 0 ? 60 : 110); r = upd(await call(u, "sync")); if (d === 1 && s === 0) { upd(await call(u, "equip_best")); console.log(`  첫날 ${k + 1}분: Lv${me.level} 처치 ${me.kills} 전투력 ${me.power} 골드 ${me.gold}`); } }
      r = upd(await call(u, "equip_best"));
      const junk = r.data.bag.filter((i) => i.diff <= 0).map((i) => i.id);
      if (junk.length) upd(await call(u, me.level > 10 ? "salvage" : "sell", { ids: junk.slice(0, 100) }));
      for (let i = 0; i < 7; i++) upd(await call(u, "skill", { i }));
      for (let i = 0; i < 25; i++) {
        const e = Object.values(me.equip).filter((x) => x.plus < 10 && (x.plus < 6 || x.r >= 2)).sort((a, b) => a.plus - b.plus)[0];
        if (!e || !upd(await call(u, "enhance", { id: e.id })).ok) break;
      }
      if (me.level > 10) { // 레벨 11부터: 특성 · 연구 · 펫 · 초월 · 옵션
        for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8]) while (upd(await call(u, "trait", { i })).ok);
        for (let k = 0; k < 8; k++) { const i = me.research.indexOf(Math.min(...me.research)); if (!upd(await call(u, "research", { i })).ok) break; }
        while (me.level >= G.open.pet && upd(await call(u, "egg")).ok);
        for (const p of me.pets) upd(await call(u, "evolve", { pet: p[0] }));
        for (const e of Object.values(me.equip)) if (e.plus === 10) while (upd(await call(u, "trans", { id: e.id })).ok);
        if (me.level >= G.open.tower) while (me.tower.left) {
          const f = me.tower.best + 1; r = upd(await call(u, "tower_enter", { floor: f })); if (!r.ok) break;
          const b = new Battle(B, r.data.run, r.data.field); while (!b.over) { b.auto(); b.step(); } await skip(b.t / 10 + 3);
          if (!upd(await call(u, "finish", { run: r.data.run.id, log: b.log })).data.win) break;
        }
      }
      // 들어갈 수 있는 가장 센 사냥터로. 버거우면 한 칸 아래로
      for (let f = B.fields.length - 1; f > me.hunt.zone * 4 + me.hunt.spot; f--) if (me.level >= B.fields[f].minLevel && upd(await call(u, "zone", { zone: f >> 2, spot: f & 3 })).ok) { if (me.hunt.eff < 60 && f) upd(await call(u, "zone", { zone: (f - 1) >> 2, spot: (f - 1) & 3 })); break; }
      for (let f = me.floors; f < B.floors.length && me.power >= B.floors[f].power * 0.92; f = me.floors) {
        r = upd(await call(u, "enter", { dungeon: Math.floor(f / 10), floor: (f % 10) + 1 }));
        if (!r.ok) break;
        const b = new Battle(B, r.data.run, B.floors[f]);
        while (!b.over) { b.auto(); b.step(); }
        await skip(b.t / 10 + 3);
        r = upd(await call(u, "finish", { run: r.data.run.id, log: b.log }));
        if (r.data.win) wins++; else { losses++; if (losses % 3 === 0) break; }
      }
      if (me.level >= G.open.special) for (const kind of ["day", "week"]) for (let n = 0; n < 3 && !me.special?.[kind === "day" ? "won" : "wWon"]; n++) {
        const q = me.special.puzzle, ans = q && (q[0] === q[1] ? q[2] : q[0] === q[2] ? (q[1]) : q[2]);
        r = upd(await call(u, "special_enter", { kind, answer: ans })); if (!r.ok) break;
        const b = new Battle(B, r.data.run, r.data.field); while (!b.over) { b.auto(); b.step(); } await skip(b.t / 10 + 3);
        if (upd(await call(u, "finish", { run: r.data.run.id, log: b.log })).data.win) (sp[kind] = (sp[kind] || 0) + 1); else sp[kind + "패"] = (sp[kind + "패"] || 0) + 1;
      }
      if (me.level >= G.open.relic) for (const x of me.relics) upd(await call(u, "relic", { relic: x[0], on: true }));
      if (me.level >= 70) for (let i = 0; i < 3; i++) upd(await call(u, "secret", { i }));
      for (const m of B.missions) upd(await call(u, "mission", { id: m.id }));
      if (d === 1) console.log(`  첫날 ${s + 1}번째 접속 끝: Lv${me.level} ${me.floors}층 전투력 ${me.power}`);
      await skip(s === per - 1 ? 9 * 3600 : (14.2 * 3600) / Math.max(1, per - 1) - 900);
    }
    if (d < 6 || d % 4 === 0) console.log(`${d}일: Lv${me.level} · ${me.floors}층 · 전투력 ${me.power} · 골드 ${me.gold} · 사냥터 ${B.fields[me.hunt.zone * 4 + me.hunt.spot].name} 효율 ${me.hunt.eff}% · 처치 ${me.kills}${me.mats ? ` · 탑 ${me.tower.best} · 재료 ${me.mats} · 연구 ${me.research} · 펫 ${me.pets.length}` : ""} · 장비 ${Object.values(me.equip).map((e) => e.r + "+" + e.plus).join(" ")} · 유물 ${(me.relics || []).length} 특별 ${JSON.stringify(sp)} · 승 ${wins} 패 ${losses}`);
  }
  console.log(((Date.now() - last) / 1000).toFixed(0) + "초");
  process.exit();
})();
