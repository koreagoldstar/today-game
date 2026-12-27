/** balance.js → config.sql (서버에 넣을 밸런스 값): node scripts/today-adventure/build-sql.js */
const fs = require("fs");
const path = require("path");
const B = require("../../games/today-adventure/balance.js");
// 스킬이 새로 생겼을 때: 이미 그 레벨을 넘은 사람도 바로 배운다 (배운 것은 그대로)
const learn = `do $do$ declare r record; begin
  for r in select user_id, adventure.learn(adventure.cfg(), skills, level) s from adventure.characters where skills is distinct from adventure.learn(adventure.cfg(), skills, level) loop
    update adventure.characters set skills = r.s where user_id = r.user_id; perform adventure.recalc(r.user_id);
  end loop; end $do$;\n`;
const sql = `insert into adventure.config (id, data) values (1, $adv$${JSON.stringify(B)}$adv$::jsonb) on conflict (id) do update set data = excluded.data, updated_at = now();\n${learn}`;
module.exports = sql;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, "config.sql"), sql);
  console.log("config.sql", sql.length, "bytes");
}
