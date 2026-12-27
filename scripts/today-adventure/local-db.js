/** 진짜 PostgreSQL(PGlite)에 Supabase 와 같은 역할 · auth.uid() 를 만들고 schema.sql 을 올린다 (개발 · 점검용) */
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const B = require("../../games/today-adventure/balance.js");
const { PGlite } = require("@electric-sql/pglite");

const SHIM = `
create role anon nologin; create role authenticated nologin;
create schema auth; create table auth.users (id uuid primary key, is_anonymous boolean default true, created_at timestamptz default now());
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema auth, public to anon, authenticated;`;

const now = () => ["schema.sql", "grow.sql"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).concat(require("./build-sql.js"));
async function open(sqls = now()) {
  const db = new PGlite();
  await db.exec(SHIM);
  for (const q of sqls) await db.exec(q);
  /** 시계 옮기기 (점검용): 실제 서버에는 없다 */
  const setClock = (offsetSec) =>
    db.exec(`create or replace function adventure.clock() returns timestamptz language sql volatile as $$ select clock_timestamp() + interval '${offsetSec} seconds' $$`);
  const newUser = async (id = randomUUID()) => {
    await db.query("insert into auth.users (id) values ($1)", [id]);
    return id;
  };
  /** 브라우저가 부르는 것과 똑같이: authenticated 역할 + JWT */
  const call = (uid, action, payload = {}, req = randomUUID()) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, is_anonymous: true } : {})]);
      await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
      return (await tx.query("select public.adv_call($1, $2, $3) r", [action, req, { v: B.version, ...payload }])).rows[0].r;
    });
  return { db, call, newUser, setClock };
}
module.exports = { open, now };
