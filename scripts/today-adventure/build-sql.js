/** balance.js → config.sql (서버에 넣을 밸런스 값): node scripts/today-adventure/build-sql.js */
const fs = require("fs");
const path = require("path");
const B = require("../../games/today-adventure/balance.js");
// 스킬이 새로 생겼을 때: 이미 그 레벨을 넘은 사람도 바로 배운다 (배운 것은 그대로)
const learn = `do $do$ declare r record; begin
  for r in select user_id, adventure.learn(adventure.cfg(), skills, level) s from adventure.characters where skills is distinct from adventure.learn(adventure.cfg(), skills, level) loop
    update adventure.characters set skills = r.s where user_id = r.user_id; perform adventure.recalc(r.user_id);
  end loop;
  -- 이미 가진 장비를 도감에 옮기고, 레벨 11 이상은 새 계산으로 다시 센다 (여러 번 해도 같다)
  insert into adventure.codex (user_id, key, first_at, n) select i.user_id, k, min(i.created_at), count(*) from adventure.inventory i, unnest(adventure.codex_keys(i)) k group by 1, 2 on conflict do nothing;
  insert into adventure.firsts (key, user_id, name, job, src, at) select distinct on (k) k, i.user_id, h.name, coalesce(h.job, 0), 'hunt', i.created_at from adventure.inventory i join adventure.characters h using (user_id), unnest(adventure.codex_keys(i)) k where i.rarity >= 4 order by k, i.created_at on conflict do nothing;
  for r in select user_id from adventure.characters where level > 10 loop perform adventure.recalc(r.user_id); end loop;
  end $do$;\n`;
const sql = `insert into adventure.config (id, data) values (1, $adv$${JSON.stringify(B)}$adv$::jsonb) on conflict (id) do update set data = excluded.data, updated_at = now();\n${learn}`;
module.exports = sql;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, "config.sql"), sql);
  console.log("config.sql", sql.length, "bytes");
}
