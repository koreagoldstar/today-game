/** balance.js → config.sql (서버에 넣을 밸런스 값): node scripts/today-adventure/build-sql.js */
const fs = require("fs");
const path = require("path");
const B = require("../../games/today-adventure/balance.js");
const sql = `insert into adventure.config (id, data) values (1, $adv$${JSON.stringify(B)}$adv$::jsonb) on conflict (id) do update set data = excluded.data, updated_at = now();\n`;
module.exports = sql;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, "config.sql"), sql);
  console.log("config.sql", sql.length, "bytes");
}
