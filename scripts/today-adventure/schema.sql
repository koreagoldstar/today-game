-- 오늘의 모험가 — 서버 (Supabase PostgreSQL)
-- 표는 모두 adventure 스키마에 두어 API 로 직접 열리지 않는다. 브라우저가 부를 수 있는 것은 public.adv_call 하나뿐이다.
-- 여러 번 실행해도 안전하다. 밸런스 값은 config.sql (balance.js 에서 만들어짐) 이 넣는다.

set check_function_bodies = off; -- grow.sql 의 함수를 먼저 부르는 곳이 있다 (grow.sql 끝에서 되돌린다)
create schema if not exists adventure;
revoke all on schema adventure from public;

-- ───────────────────────── 표 ─────────────────────────
create table if not exists adventure.config (id int primary key check (id = 1), data jsonb not null, updated_at timestamptz not null default now());

create table if not exists adventure.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  public_id uuid not null unique default gen_random_uuid(),
  is_anonymous boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  flags int not null default 0            -- 비정상 요청 횟수
);

create table if not exists adventure.characters (
  user_id uuid primary key references adventure.profiles(user_id) on delete cascade,
  name text not null,
  renamed_at timestamptz,
  level int not null default 1 check (level >= 1),
  xp bigint not null default 0 check (xp >= 0),
  gold bigint not null default 0 check (gold >= 0),
  skills int[] not null default '{1,0,0,0,0,0,0}',
  atk int not null default 0, def int not null default 0, hp int not null default 0, crit int not null default 0, aspd int not null default 0,
  power int not null default 0,
  floors int not null default 0,          -- 깬 층 수 (0~50)
  kills bigint not null default 0,
  best_plus int not null default 0,
  best_rarity int not null default 0,
  title text, frame text, decor text,
  power_at timestamptz not null default now(),
  level_at timestamptz not null default now(),
  floors_at timestamptz not null default now()
);
create unique index if not exists characters_name_key on adventure.characters (lower(name));
create index if not exists characters_power on adventure.characters (power desc, power_at, user_id);
create index if not exists characters_level on adventure.characters (level desc, xp desc, level_at, user_id);
create index if not exists characters_floors on adventure.characters (floors desc, floors_at, user_id) where floors > 0;

-- 마을 상점의 물약 (체력 · 마나). 처음 온 사람은 조금 갖고 시작한다
alter table adventure.characters alter column skills set default '{1,0,0,0,0,0,0}'; -- 스킬 7칸
alter table adventure.characters add column if not exists potions int[] not null default '{3,1}';
-- 직업: 0 전사 · 1 궁수 · 2 마법사 · 3 성기사 · 4 무투가 (null = 아직 안 고름, 계산은 전사로)
alter table adventure.characters add column if not exists job int;
alter table adventure.characters drop constraint if exists characters_job_check;
alter table adventure.characters add constraint characters_job_check check (job between 0 and 4);
-- 레벨 11부터 쓰는 값: ext 덧붙는 능력 합계(천분율) · mats 재료 5가지 · traits {직업: [12칸]} · research 6가지 · pet 데리고 다니는 펫 번호
alter table adventure.characters add column if not exists ext jsonb not null default '{}';
alter table adventure.characters add column if not exists mats int[] not null default '{0,0,0,0,0}' check (0 <= all (mats));
alter table adventure.characters add column if not exists traits jsonb not null default '{}';
alter table adventure.characters add column if not exists research int[] not null default '{0,0,0,0,0,0}';
alter table adventure.characters add column if not exists pet int;
alter table adventure.characters add column if not exists pet_kills int not null default 0;

create table if not exists adventure.inventory (
  id bigint generated always as identity primary key,
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  slot int not null check (slot between 0 and 5),
  tier int not null, ilvl int not null, rarity int not null check (rarity between 0 and 4),
  roll int not null, subs jsonb not null default '{}',
  plus int not null default 0 check (plus between 0 and 10),
  fails int not null default 0,
  atk int not null default 0, def int not null default 0, hp int not null default 0, crit int not null default 0, aspd int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

alter table adventure.inventory drop constraint if exists inventory_rarity_check;
alter table adventure.inventory add constraint inventory_rarity_check check (rarity between 0 and 5);
-- opts 추가 옵션 [[이름, 값]…] · set_id 지역 세트 · uniq 보스 전용 · trans +10 뒤의 초월 · locked 잠금
alter table adventure.inventory add column if not exists opts jsonb not null default '[]';
alter table adventure.inventory add column if not exists set_id int;
alter table adventure.inventory add column if not exists uniq int;
alter table adventure.inventory add column if not exists trans int not null default 0 check (trans between 0 and 5);
alter table adventure.inventory add column if not exists locked boolean not null default false;

create table if not exists adventure.equipment (
  user_id uuid not null, slot int not null, item_id bigint not null unique,
  primary key (user_id, slot),
  foreign key (user_id, item_id) references adventure.inventory(user_id, id) on delete cascade
);

create table if not exists adventure.hunting_state (
  user_id uuid primary key references adventure.characters(user_id) on delete cascade,
  zone int not null default 0,
  idx int not null default 0,             -- 지금 싸우는 몬스터 순번
  carry_ms int not null default 0,        -- 지금 몬스터에게 이미 쓴 시간
  settled_at timestamptz not null default now()
);
alter table adventure.hunting_state add column if not exists spot int not null default 0;  -- 지역 안의 사냥터 0~3 (사냥터 번호 = zone * 4 + spot)
alter table adventure.hunting_state add column if not exists rare_at timestamptz;          -- 희귀 몬스터가 다시 나타나는 때

-- 사냥터마다 영원히 남는 탐험 기록. 줄이 있으면 한 번 열린 곳
create table if not exists adventure.explore (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  field int not null, kills bigint not null default 0, elites int not null default 0, rares int not null default 0,
  found int[] not null default '{}', claimed int not null default 0, -- 받은 의뢰 보상 (비트)
  primary key (user_id, field)
);

-- 레벨 100 확장: 몬스터마다 잡은 수 · 던전 보스를 이긴 수 (옛 사본을 되돌려도 되게 비어 있을 수 있다)
alter table adventure.explore add column if not exists by_mob jsonb;
-- 유물 · 오늘의 특별 탐험과 주간 지역 보스 (kind: day · week, period 가 바뀌면 다시 센다)
create table if not exists adventure.relics (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  relic int not null, lv int not null default 1, worn boolean not null default false, at timestamptz not null default now(),
  primary key (user_id, relic)
);
create table if not exists adventure.special_records (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  kind text not null, period date not null, used int not null default 0, won int not null default 0, total int not null default 0,
  primary key (user_id, kind)
);

-- 사냥터를 20곳으로 나누면서 딱 한 번: 이미 들어갈 수 있던 지역은 계속 열어 두고(old_zone), 지금 레벨에 맞는 사냥터로 옮겨 준다
do $do$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'adventure' and table_name = 'characters' and column_name = 'old_zone') then
    alter table adventure.characters add column old_zone int not null default 0;
    update adventure.characters set old_zone = (select max(z) from generate_series(0, 4) z where level >= (array[1,10,20,30,40])[z + 1] and floors >= z * 10);
    update adventure.hunting_state h set zone = q.f / 4, spot = q.f % 4, idx = 0, carry_ms = 0
      from (select c.user_id, max(o - 1)::int f from adventure.characters c, unnest(array[1,3,5,8,11,15,19,23,26,30,34,38,41,45,49,53,56,60,64,68]) with ordinality l(lo, o)
        where lo <= c.level and c.floors >= (o - 1) / 4 * 10 group by 1) q where q.user_id = h.user_id;
    insert into adventure.explore (user_id, field) select user_id, zone * 4 + spot from adventure.hunting_state on conflict do nothing;
  end if;
end $do$;

create table if not exists adventure.dungeon_records (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  dungeon int not null, best_floor int not null default 0, best_ticks int, clears int not null default 0,
  day date, used int not null default 0,
  primary key (user_id, dungeon)
);

alter table adventure.dungeon_records add column if not exists boss int;

create table if not exists adventure.battle_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  dungeon int not null, floor int not null, seed int not null,
  stats jsonb not null, skills int[] not null,
  started_at timestamptz not null, finished_at timestamptz,
  status text not null default 'open' check (status in ('open','win','lose','rejected','abandoned')),
  ticks int, inputs jsonb
);
create index if not exists battle_logs_user on adventure.battle_logs (user_id, started_at desc);

create table if not exists adventure.daily_missions (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  day date not null, code text not null, progress int not null default 0, done_at timestamptz, claimed_at timestamptz,
  primary key (user_id, day, code)
);

create table if not exists adventure.seasons (id date primary key, starts_at timestamptz not null, ends_at timestamptz not null, settled_at timestamptz);
create index if not exists seasons_open on adventure.seasons (ends_at) where settled_at is null;
create table if not exists adventure.season_scores (
  season_id date not null references adventure.seasons(id), user_id uuid not null references adventure.characters(user_id) on delete cascade,
  xp bigint not null default 0, at timestamptz not null default now(), primary key (season_id, user_id)
);
create index if not exists season_scores_rank on adventure.season_scores (season_id, xp desc, at, user_id);

create table if not exists adventure.leaderboard_snapshots (
  season_id date not null references adventure.seasons(id), kind text not null, rank int not null,
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  name text not null, level int not null, power int not null, score bigint not null,
  primary key (season_id, kind, user_id)
);
create index if not exists snapshots_rank on adventure.leaderboard_snapshots (season_id, kind, rank);

create table if not exists adventure.cosmetics (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  kind text not null check (kind in ('title','frame','decor')), code text not null, at timestamptz not null default now(),
  primary key (user_id, kind, code)
);

-- 한 번만 받는 보상의 자물쇠 (업적 · 시즌)
create table if not exists adventure.reward_claims (
  user_id uuid not null references adventure.characters(user_id) on delete cascade, claim text not null, at timestamptz not null default now(),
  primary key (user_id, claim)
);
-- 같은 요청이 다시 오면 처음 답을 그대로 돌려준다
create table if not exists adventure.request_log (
  user_id uuid not null references adventure.profiles(user_id) on delete cascade, request_id uuid not null, response jsonb not null, at timestamptz not null default now(),
  primary key (user_id, request_id)
);
create table if not exists adventure.rate_limits (user_id uuid primary key references adventure.profiles(user_id) on delete cascade, minute timestamptz not null, n int not null);

-- 마을에서 만나기: 지금 마을에 있는 사람의 자리 (잠깐 쓰는 값이라 잃어도 된다)
create unlogged table if not exists adventure.town_presence (
  user_id uuid primary key references adventure.characters(user_id) on delete cascade,
  x real not null, y real not null, say int, say_at timestamptz, seen_at timestamptz not null
);
alter table adventure.town_presence add column if not exists field int not null default -1; -- 어느 사냥터에 있는지 (-1 마을)
create index if not exists town_presence_seen on adventure.town_presence (seen_at desc);
-- 친구: 내가 등록한 사람 (나만 안다). 지도에는 친구만 보인다
create table if not exists adventure.friends (
  user_id uuid not null references adventure.characters(user_id) on delete cascade,
  friend_id uuid not null references adventure.characters(user_id) on delete cascade,
  at timestamptz not null default now(), primary key (user_id, friend_id)
);
create index if not exists friends_friend on adventure.friends (friend_id);
-- 함께 보스 잡기: 하루에 보스 하나, 모두가 같은 체력을 깎는다. lv = 지금 몇 번째 힘, hp = 그 힘의 남은 체력
create table if not exists adventure.raids (day date primary key, lv int not null default 1, hp int not null);
create table if not exists adventure.raid_hits (
  day date not null references adventure.raids(day) on delete cascade, user_id uuid not null references adventure.characters(user_id) on delete cascade,
  pts int not null default 0, tries int not null default 0, claimed int not null default 0, at timestamptz not null default now(),
  primary key (day, user_id)
);
create index if not exists raid_hits_top on adventure.raid_hits (day, pts desc, at);
create index if not exists raid_hits_user on adventure.raid_hits (user_id, day);

alter table adventure.raid_hits add column if not exists dmg bigint not null default 0; -- 실제로 준 피해 (주간 보스 랭킹)

-- ── 복구 코드: 코드 자체는 어디에도 남기지 않고 해시만 둔다. links = 다른 기기의 로그인 → 원래 캐릭터
alter table adventure.profiles add column if not exists code_hash text;
alter table adventure.profiles add column if not exists code_at timestamptz;
create unique index if not exists profiles_code on adventure.profiles (code_hash) where code_hash is not null;
create table if not exists adventure.links (auth_id uuid primary key references auth.users(id) on delete cascade, user_id uuid not null references adventure.profiles(user_id) on delete cascade, at timestamptz not null default now());
create index if not exists links_user on adventure.links (user_id);
create table if not exists adventure.recover_tries (user_id uuid primary key references auth.users(id) on delete cascade, hour timestamptz not null, n int not null);

-- ── 도감 · 처음 발견 · 펫 · 탑
create table if not exists adventure.codex (user_id uuid not null references adventure.characters(user_id) on delete cascade, key int not null, first_at timestamptz not null default now(), n int not null default 1, primary key (user_id, key));
create table if not exists adventure.firsts (key int primary key, user_id uuid references adventure.characters(user_id) on delete set null, name text not null, job int not null default 0, src text not null, at timestamptz not null default now());
create table if not exists adventure.pets (user_id uuid not null references adventure.characters(user_id) on delete cascade, pet int not null, level int not null default 1, xp int not null default 0, evo int not null default 0, dup int not null default 0, at timestamptz not null default now(), primary key (user_id, pet));
create table if not exists adventure.tower_records (
  user_id uuid primary key references adventure.characters(user_id) on delete cascade, best int not null default 0, best_at timestamptz not null default now(),
  week date, week_best int not null default 0, week_at timestamptz not null default now(), day date, used int not null default 0
);
create index if not exists tower_week on adventure.tower_records (week, week_best desc, week_at);

-- ── 운영자 통계 (사람마다 · 날마다 한 줄, 이름 없이 합계로만 본다) · 주마다 남기는 사본
create table if not exists adventure.visits (user_id uuid not null references adventure.characters(user_id) on delete cascade, day date not null, secs int not null default 0, level int not null default 1, first text, last text, n jsonb not null default '{}', primary key (user_id, day));
create index if not exists visits_day on adventure.visits (day);
create table if not exists adventure.backups (user_id uuid not null references adventure.characters(user_id) on delete cascade, week date not null, at timestamptz not null default now(), data jsonb not null, primary key (user_id, week));
create table if not exists adventure.ops (id int primary key check (id = 1), key_hash text not null);

-- RLS: 모든 표에 켠다. 자기 것만 읽을 수 있고, 쓰기는 정책이 없어서 누구도 직접 못 한다 (아래 함수만 쓴다).
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'adventure' loop
    execute format('alter table adventure.%I enable row level security', t);
    execute format('drop policy if exists own_read on adventure.%I', t);
    if t not in ('config', 'seasons', 'raids', 'ops', 'backups') then
      execute format('create policy own_read on adventure.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    end if;
  end loop;
end $$;

-- ───────────────────────── 도우미 ─────────────────────────
create or replace function adventure.cfg() returns jsonb language sql stable as $$ select data from adventure.config where id = 1 $$;
create or replace function adventure.clock() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;
create or replace function adventure.game_day(ts timestamptz) returns date language sql immutable as $$ select ((ts at time zone 'Asia/Seoul') - interval '9 hours')::date $$;
create or replace function adventure.fail(code text) returns void language plpgsql as $$ begin raise exception '%', code using errcode = 'P0999'; end $$;
create or replace function adventure.fail_if(bad boolean, code text) returns void language plpgsql as $$ begin if bad is not false then raise exception '%', code using errcode = 'P0999'; end if; end $$;

-- 능력치 계산은 여기 하나뿐이다: 사냥 · 던전 · 랭킹이 모두 이 결과를 쓴다
drop function if exists adventure.calc(jsonb, int, int[], bigint, bigint, bigint, bigint, bigint);
drop function if exists adventure.calc(jsonb, int, int, int[], bigint, bigint, bigint, bigint, bigint);
-- 레벨이 되면 스킬이 저절로 열린다 (빈칸은 0 으로 채워 늘 7칸)
create or replace function adventure.learn(c jsonb, sk int[], lv int) returns int[] language sql immutable as $$
  select array_agg(case when coalesce(sk[g], 0) = 0 and lv >= (c->'jobs'->0->'skills'->(g-1)->>'minLevel')::int then 1 else coalesce(sk[g], 0) end order by g) from generate_series(1, jsonb_array_length(c->'jobs'->0->'skills')) g $$;
create or replace function adventure.ex(x jsonb, k text) returns bigint language sql immutable as $$ select coalesce((x->>k)::int, 0)::bigint $$;
create or replace function adventure.calc(c jsonb, jb int, lv int, sk int[], a bigint, d bigint, h bigint, cr bigint, sp bigint, x jsonb,
  out atk int, out def int, out hp int, out crit int, out aspd int, out power int) language plpgsql immutable as $$
declare b jsonb := c->'hero'->'base'; p jsonb := c->'hero'->'perLevel'; j jsonb := c->'jobs'->coalesce(jb, 0); q jsonb := j->'stat'; up bigint;
begin
  -- x: 레벨 11부터 붙는 능력. 비어 있으면 예전과 똑같은 값이 나온다
  atk := ((b->>'atk')::int + (lv-1) * (p->>'atk')::int + a) * (q->>'atk')::int / 100 * (1000 + adventure.ex(x, 'atkp')) / 1000;
  def := ((b->>'def')::int + (lv-1) * (p->>'def')::int + d) * (q->>'def')::int / 100 * (1000 + adventure.ex(x, 'defp')) / 1000;
  hp := ((b->>'hp')::int + (lv-1) * (p->>'hp')::int + h) * (q->>'hp')::int / 100 * (1000 + adventure.ex(x, 'hpp')) / 1000;
  crit := least((c->'hero'->>'critMax')::int, (b->>'crit')::int + (j->>'crit')::int + cr + adventure.ex(x, 'crit'));
  aspd := least((c->'hero'->>'aspdMax')::int, ((b->>'aspd')::int + sp + adventure.ex(x, 'aspd')) * (q->>'aspd')::int / 100);
  up := adventure.ex(x, 'skd') / 2 + adventure.ex(x, 'aoe') / 4 + adventure.ex(x, 'boss') / 3 + adventure.ex(x, 'dot') / 3 + adventure.ex(x, 'rage') / 4 + adventure.ex(x, 'exec') / 4 + adventure.ex(x, 'thorn') / 12
    + adventure.ex(x, 'hunt') * 6 + adventure.ex(x, 'chain') / 12 + adventure.ex(x, 'flow') / 3 + case when x ? 'dbl' then 90 else 0 end + adventure.ex(x, 'crmp') * 2 + case when x ? 'spread' then 60 else 0 end;
  power := (atk::bigint * 4 * aspd / 100 * (1000 + crit * (700 + adventure.ex(x, 'cdmg')) / 1000) / 1000 * (1000 + up) / 1000
    + (def * 3 + hp / 2) * (1000 + adventure.ex(x, 'eva') + adventure.ex(x, 'dr') + adventure.ex(x, 'regen') * 15 + adventure.ex(x, 'holy') / 2)::bigint / 1000 + ((select sum(n) from unnest(sk) n)::int - 1) * (10 + lv))::int;
end $$;

create or replace function adventure.recalc(u uuid) returns void language plpgsql as $$
declare c adventure.characters; s record; n record; x jsonb;
begin
  select * into c from adventure.characters where user_id = u;
  select coalesce(sum(i.atk),0) a, coalesce(sum(i.def),0) d, coalesce(sum(i.hp),0) h, coalesce(sum(i.crit),0) cr, coalesce(sum(i.aspd),0) sp into s
    from adventure.equipment e join adventure.inventory i on i.id = e.item_id where e.user_id = u;
  x := adventure.boost(adventure.cfg(), c);
  select * into n from adventure.calc(adventure.cfg(), c.job, c.level, c.skills, s.a, s.d, s.h, s.cr, s.sp, x);
  update adventure.characters set ext = x, atk = n.atk, def = n.def, hp = n.hp, crit = n.crit, aspd = n.aspd,
    power_at = case when power <> n.power then adventure.clock() else power_at end, power = n.power where user_id = u;
end $$;

-- 아이템 능력치: 만들 때와 강화할 때 한 번 계산해 저장한다
create or replace function adventure.item_calc(p_id bigint) returns void language plpgsql as $$
declare c jsonb := adventure.cfg(); it record; m jsonb; k text; v bigint; r jsonb := '{}'; mul int;
begin
  select * into it from adventure.inventory where id = p_id;
  m := c->'slots'->it.slot->'main';
  mul := (c->'rarities'->it.rarity->>'mul')::int;
  foreach k in array array['atk','def','hp','crit','aspd'] loop
    v := 0;
    if m ? k then
      v := ((m->k->>0)::int + (m->k->>1)::int * it.ilvl)::bigint * mul * it.roll * (100 + (c->'item'->>'plusPct')::int * it.plus) * (100 + (c->'grow'->'trans'->>'pct')::int * it.trans) / 1000000000;
      v := greatest(v, 1);
    end if;
    r := r || jsonb_build_object(k, v + coalesce((it.subs->>k)::int, 0));
  end loop;
  update adventure.inventory set atk = (r->>'atk')::int, def = (r->>'def')::int, hp = (r->>'hp')::int, crit = (r->>'crit')::int, aspd = (r->>'aspd')::int where id = p_id;
end $$;

create or replace function adventure.enhance_cost(c jsonb, i adventure.inventory) returns bigint language sql stable as $$
  select ((c->'item'->'enhanceGold'->>0)::int + (c->'item'->'enhanceGold'->>1)::int * i.ilvl + (c->'item'->'enhanceGold'->>2)::int * i.ilvl * i.ilvl / 10)::bigint * (c->'rarities'->i.rarity->>'mul')::int * (i.plus + 1) / 100 $$;
create or replace function adventure.enhance_rate(c jsonb, i adventure.inventory) returns int language sql stable as $$
  select least(100, (c->'item'->'enhanceRate'->>i.plus)::int + i.fails * (c->'item'->>'failBonus')::int) $$;
create or replace function adventure.item_json(i adventure.inventory) returns jsonb language sql stable as $$
  select jsonb_build_object('cost', adventure.enhance_cost(adventure.cfg(), i), 'rate', adventure.enhance_rate(adventure.cfg(), i), 'id', i.id, 'slot', i.slot, 'tier', i.tier, 'lv', i.ilvl, 'r', i.rarity, 'plus', i.plus, 'fails', i.fails,
    'atk', i.atk, 'def', i.def, 'hp', i.hp, 'crit', i.crit, 'aspd', i.aspd)
    || case when i.opts <> '[]' or i.trans > 0 or i.locked or i.set_id is not null or i.uniq is not null then jsonb_strip_nulls(jsonb_build_object('opts', i.opts, 'set', i.set_id, 'uniq', i.uniq, 'trans', i.trans, 'lock', i.locked)) else '{}' end $$;

create or replace function adventure.sell_price(c jsonb, i adventure.inventory) returns bigint language sql stable as $$
  select (((c->'item'->'sellGold'->>0)::int + (c->'item'->'sellGold'->>1)::int * i.ilvl)::bigint * (c->'rarities'->i.rarity->>'mul')::int * (10 + i.plus * 3) / 1000) $$;

create or replace function adventure.pick_rarity(w jsonb) returns int language plpgsql as $$
declare x int := floor(random() * 1000); r int;
begin
  for r in 0..jsonb_array_length(w) - 1 loop x := x - (w->>r)::int; if x < 0 then return r; end if; end loop;
  return 0;
end $$;

create or replace function adventure.mission(u uuid, kind text, n int) returns void language plpgsql as $$
declare m jsonb; d date; lv int; dd date := adventure.game_day(adventure.clock()); wk date := (adventure.season_of(adventure.clock())).id;
begin
  if n <= 0 then return; end if;
  select level into lv from adventure.characters where user_id = u;
  for m in select * from jsonb_array_elements(adventure.cfg()->'missions') loop
    if m->>'type' = kind and lv >= coalesce((m->>'min')::int, 1) then
      d := case when m ? 'week' then wk else dd end;
      insert into adventure.daily_missions as t (user_id, day, code, progress, done_at) values (u, d, m->>'id', least(n, (m->>'n')::int), case when n >= (m->>'n')::int then adventure.clock() end)
      on conflict (user_id, day, code) do update set progress = least((m->>'n')::int, t.progress + n),
        done_at = coalesce(t.done_at, case when t.progress + n >= (m->>'n')::int then adventure.clock() end);
    end if;
  end loop;
end $$;

-- 장비 하나를 만들어 준다. 가방이 꽉 찼으면 바로 팔아 골드로 준다.
-- p_slot · p_set · p_uniq: 정해 둔 부위 · 세트 · 보스 전용. 레벨 11부터는 희귀 이상에 옵션이 붙고 지역 세트도 나온다
drop function if exists adventure.give_item(uuid, int, int, int);
create or replace function adventure.give_item(u uuid, p_tier int, p_lv int, p_rarity int, p_src text default 'hunt', p_slot int default null, p_set int default null, p_uniq int default null) returns jsonb language plpgsql as $$
declare c jsonb := adventure.cfg(); it adventure.inventory; k text; s jsonb := '{}'; g bigint; n int; sl int := floor(random() * 6); op jsonb := '[]'; st int := p_set; ch record;
begin
  select level, job, name into ch from adventure.characters where user_id = u;
  if p_rarity = 5 and p_tier < (c->'grow'->>'mythicTier')::int then p_rarity := 4; end if;
  -- 비어 있는 부위가 있으면 절반은 그 부위로 (시작이 덜 답답하게)
  if random() < 0.5 then
    select x into n from generate_series(0,5) x where not exists (select 1 from adventure.inventory where user_id = u and slot = x) order by random() limit 1;
    sl := coalesce(n, sl);
  end if;
  sl := coalesce(p_slot, sl);
  if ch.level >= (c->'grow'->'open'->>'forge')::int and p_rarity >= 2 then
    op := adventure.roll_opts(c, sl, p_rarity, p_lv, '[]');
    if st is null and p_uniq is null and random() * 100 < (c->'grow'->>'setPct')::int then st := p_tier; end if;
  end if;
  for k in select key from jsonb_object_keys(c->'subs') key order by random() limit (c->'rarities'->p_rarity->>'subs')::int loop
    s := s || jsonb_build_object(k, greatest(1, floor(((c->'subs'->k->>0)::int + (c->'subs'->k->>1)::int * p_lv) / 10.0 * (0.8 + random() * 0.4)))::int);
  end loop;
  insert into adventure.inventory (user_id, slot, tier, ilvl, rarity, opts, set_id, uniq, roll, subs)
    values (u, sl, p_tier, p_lv, p_rarity, op, st, p_uniq, (c->'item'->>'rollMin')::int + floor(random() * ((c->'item'->>'rollMax')::int - (c->'item'->>'rollMin')::int + 1)), s) returning * into it;
  perform adventure.item_calc(it.id);
  select * into it from adventure.inventory where id = it.id;
  update adventure.characters set best_rarity = greatest(best_rarity, p_rarity) where user_id = u;
  perform adventure.mission(u, 'item', 1);
  op := adventure.found(u, it, ch.name, coalesce(ch.job, 0), p_src);
  select count(*) into n from adventure.inventory i where i.user_id = u and not exists (select 1 from adventure.equipment e where e.item_id = i.id);
  if n > (c->'item'->>'bagMax')::int then
    g := adventure.sell_price(c, it);
    delete from adventure.inventory where id = it.id;
    update adventure.characters set gold = gold + g where user_id = u;
    return adventure.item_json(it) || op || jsonb_build_object('sold', g);
  end if;
  return adventure.item_json(it) || op;
end $$;

-- ───────────────────────── 주간 시즌 ─────────────────────────
-- 월요일 09:00 ~ 일요일 23:59 (KST). 그 사이(정산 시간)에는 null
create or replace function adventure.season_of(ts timestamptz, out id date, out s timestamptz, out e timestamptz) language plpgsql stable as $$
declare k timestamp := ts at time zone 'Asia/Seoul';
begin
  id := date_trunc('week', k - interval '9 hours')::date;
  s := (id::timestamp + interval '9 hours') at time zone 'Asia/Seoul';
  e := (id::timestamp + interval '6 days 23 hours 59 minutes') at time zone 'Asia/Seoul';
end $$;

create or replace function adventure.season_tick() returns void language plpgsql as $$
declare q record; t timestamptz := adventure.clock();
begin
  for q in select * from adventure.seasons where settled_at is null and ends_at <= t order by id for update skip locked loop
    insert into adventure.leaderboard_snapshots
      select q.id, 'weekly', row_number() over (order by s.xp desc, s.at, s.user_id), s.user_id, c.name, c.level, c.power, s.xp
      from adventure.season_scores s join adventure.characters c using (user_id) where s.season_id = q.id and s.xp > 0 on conflict do nothing;
    insert into adventure.leaderboard_snapshots
      select q.id, 'power', row_number() over (order by power desc, power_at, user_id), user_id, name, level, power, power from adventure.characters order by power desc, power_at, user_id limit 100 on conflict do nothing;
    insert into adventure.leaderboard_snapshots
      select q.id, 'level', row_number() over (order by level desc, xp desc, level_at, user_id), user_id, name, level, power, level from adventure.characters order by level desc, xp desc, level_at, user_id limit 100 on conflict do nothing;
    insert into adventure.leaderboard_snapshots
      select q.id, 'dungeon', row_number() over (order by floors desc, floors_at, user_id), user_id, name, level, power, floors from adventure.characters where floors > 0 order by floors desc, floors_at, user_id limit 100 on conflict do nothing;
    perform adventure.season_more(q.id);
    update adventure.seasons set settled_at = t where id = q.id;
  end loop;
end $$;

-- 경험치 · 골드 지급은 이 함수로만 한다
create or replace function adventure.gain(u uuid, p_xp bigint, p_gold bigint) returns int language plpgsql as $$
declare c jsonb := adventure.cfg(); ch record; lv int; x bigint; need bigint; q record; t timestamptz := adventure.clock(); mx int := (c->>'maxLevel')::int;
begin
  select * into ch from adventure.characters where user_id = u;
  lv := ch.level; x := ch.xp + p_xp;
  while lv < mx loop
    need := (c->'xpNeed'->>lv)::bigint;
    exit when x < need;
    x := x - need; lv := lv + 1;
  end loop;
  if lv >= mx then x := 0; end if;
  update adventure.characters set gold = gold + p_gold, xp = x, level = lv, level_at = case when lv > ch.level then t else level_at end where user_id = u;
  if lv > ch.level then
    -- 레벨이 되면 스킬이 저절로 열린다
    update adventure.characters set skills = adventure.learn(c, skills, lv) where user_id = u;
    perform adventure.recalc(u);
  end if;
  select * into q from adventure.season_of(t);
  if p_xp > 0 and t < q.e then
    insert into adventure.seasons (id, starts_at, ends_at) values (q.id, q.s, q.e) on conflict do nothing;
    insert into adventure.season_scores as s (season_id, user_id, xp, at) values (q.id, u, p_xp, t) on conflict (season_id, user_id) do update set xp = s.xp + excluded.xp, at = t;
  end if;
  return lv - ch.level;
end $$;

-- ───────────────────────── 자동 사냥 ─────────────────────────
-- 이 레벨에 어울리는 보통 몬스터 (보상 계산의 기준)
create or replace function adventure.level_mob(c jsonb, lv int) returns jsonb language sql stable as $$
  select q from jsonb_array_elements(c->'mobs') with ordinality w(q, o) where (q->>'lv')::int <= lv and not q ? 'kind' order by (q->>'lv')::int desc, o limit 1 $$;
-- 지역 · 사냥터에 들어갈 수 있나. 예전 규칙으로 이미 열렸던 지역은 레벨을 다시 묻지 않는다
create or replace function adventure.zone_open(c jsonb, ch adventure.characters, need jsonb, z int) returns boolean language sql immutable as $$
  select ch.floors >= (need->>'needBoss')::int * 10 and (ch.level >= (need->>'minLevel')::int or z <= ch.old_zone) $$;
create or replace function adventure.field_open(c jsonb, ch adventure.characters, f int) returns boolean language sql stable as $$
  select exists (select 1 from adventure.explore where user_id = ch.user_id and field = f) or adventure.zone_open(c, ch, c->'zones'->(f / 4), f / 4) and (f % 4 = 0 or ch.level >= (c->'fields'->f->>'skip')::int
    or ch.level >= (c->'fields'->f->>'minLevel')::int and coalesce((select kills from adventure.explore where user_id = ch.user_id and field = f - 1), 0) >= (c->'explore'->>'openKills')::int) $$;
-- 탐험도 0~100
create or replace function adventure.explore_pct(c jsonb, e adventure.explore) returns int language sql immutable as $$
  select (select count(*)::int from unnest(e.found) x where not c->'mobs'->x ? 'kind') * (c->'explore'->>'kinds')::int + case when e.elites > 0 then (c->'explore'->>'elite')::int else 0 end + case when e.rares > 0 then (c->'explore'->>'rare')::int else 0 end
    + (least(e.kills, (c->'explore'->'quests'->0->>'n')::int) * (c->'explore'->>'kills')::int / (c->'explore'->'quests'->0->>'n')::int)::int $$;
create or replace function adventure.rare_wait(c jsonb) returns interval language sql volatile as $$
  select make_interval(secs => (c->'explore'->'rareSec'->>0)::int + random() * ((c->'explore'->'rareSec'->>1)::int - (c->'explore'->'rareSec'->>0)::int)) $$;

-- 이 몬스터 한 마리를 잡는 시간(ms)과 그동안 잃는 체력(%)
create or replace function adventure.duel(c jsonb, ch adventure.characters, m jsonb, out ms int, out hurt bigint) language plpgsql immutable as $$
declare hit bigint; n int; foe bigint;
begin
  hit := greatest(1, ch.atk::bigint * ch.atk / (ch.atk + (m->>'def')::int) * (1000 + ch.crit * ((c->'hero'->>'critDmg')::int - 1000 + adventure.ex(ch.ext, 'cdmg')) / 1000) / 1000
    * (1000 + adventure.ex(ch.ext, 'skd') / 4 + adventure.ex(ch.ext, 'aoe') / 4 + adventure.ex(ch.ext, 'dot') / 3 + adventure.ex(ch.ext, 'chain') / 9 + adventure.ex(ch.ext, 'exec') / 5 + case when ch.ext ? 'dbl' then 200 else 0 end) / 1000);
  n := ceil((m->>'hp')::numeric / hit);
  ms := (c->'hunt'->>'spawnMs')::int + n * 100000 / ch.aspd;
  foe := greatest(1, (m->>'atk')::bigint * (m->>'atk')::int / ((m->>'atk')::int + ch.def));
  hurt := foe * n * (m->>'spd')::int / ch.aspd * 100 / ch.hp;
  if ch.ext <> '{}' then hurt := greatest(0, hurt * (1000 - adventure.ex(ch.ext, 'dr')) / 1000 * (1000 - adventure.ex(ch.ext, 'eva')) / 1000 - adventure.ex(ch.ext, 'regen') * ms / 10000); end if;
end $$;
-- 자동 사냥이 이 사냥터에서 고르는 몬스터(잡을 만한 것 가운데 레벨 높은 순)와 한 마리당 걸리는 시간(ms) · 버티는 효율(%)
create or replace function adventure.hunt_plan(u uuid, out mobs int[], out ms int[], out eff int) language plpgsql stable as $$
declare c jsonb := adventure.cfg(); ch adventure.characters; q record; z int; w record; s int := (c->'hunt'->>'sustain')::int;
begin
  select * into ch from adventure.characters where user_id = u;
  select zone * 4 + spot into z from adventure.hunting_state where user_id = u; -- 사냥터 번호
  mobs := '{}'; ms := '{}'; eff := 100;
  for q in select m, (o - 1)::int id from jsonb_array_elements(c->'mobs') with ordinality x(m, o)
    where (m->>'field')::int = z and not m ? 'kind' order by ((m->>'lv')::int <= ch.level + 1) desc, case when (m->>'lv')::int <= ch.level + 1 then -(m->>'lv')::int else (m->>'lv')::int end limit (c->'hunt'->>'kinds')::int
  loop
    exit when (q.m->>'lv')::int > ch.level + 1 and cardinality(mobs) > 0;
    w := adventure.duel(c, ch, q.m);
    mobs := mobs || q.id; ms := ms || w.ms;
    eff := least(eff, case when w.hurt <= s then 100 else greatest((c->'hunt'->>'minEff')::int, s * 100 / w.hurt) end);
  end loop;
end $$;

-- 마지막 정산 뒤로 흐른 시간만큼 보상을 준다. 시각 갱신과 지급이 한 트랜잭션이라 두 번 받을 수 없다.
-- claim 이 있으면 직접 사냥: 잡았다고 알려 온 만큼 주되, 그 시간에 잡을 수 있는 수를 넘지 못한다. 없으면 자동 사냥.
drop function if exists adventure.hunt_settle(uuid);
create or replace function adventure.hunt_settle(u uuid, claim jsonb default null) returns jsonb language plpgsql as $$
declare c jsonb := adventure.cfg(); hc jsonb := c->'hunt'; h record; ch adventure.characters; p record; t timestamptz := adventure.clock();
  ids int[]; el bigint; raw bigint; off boolean; ms bigint; cyc bigint; full_n bigint; n int; i int; k bigint := 0; per bigint[]; xp bigint := 0; gold bigint := 0; m jsonb;
  drops int := 0; ex numeric; items jsonb := '[]'; el_n int := 0; ra_n int := 0; seen int[] := '{}'; ups int; j int; rr int; w jsonb; cost bigint; got bigint; got_mats jsonb;
begin
  select * into h from adventure.hunting_state where user_id = u for update;
  select * into ch from adventure.characters where user_id = u;
  select * into p from adventure.hunt_plan(u);
  raw := greatest(0, floor(extract(epoch from (t - h.settled_at)) * 1000));
  off := raw > (hc->>'onlineGapSec')::int * 1000;
  el := least(raw, (hc->>'offlineCapSec')::bigint * 1000);
  ids := p.mobs;
  -- 직접 사냥은 버거운 만큼 스스로 다치므로 효율을 깎지 않는다
  ms := h.carry_ms + el * (case when claim is not null and not off then 100 else p.eff end) / 100 * (case when off then (hc->>'offlinePct')::int else 100 end) / 100;
  n := cardinality(p.mobs); i := h.idx % n;
  cyc := (select sum(x) from unnest(p.ms) x);
  if claim is not null and not off then
    -- 직접 사냥은 이 사냥터의 어떤 몬스터든 잡을 수 있다
    select array_agg((o - 1)::int) into ids from jsonb_array_elements(c->'mobs') with ordinality x(q, o) where (q->>'field')::int = h.zone * 4 + h.spot and coalesce((claim->>((o - 1)::text))::int, 0) > 0;
    n := coalesce(cardinality(ids), 0); per := array_fill(0::bigint, array[n]);
    for j in 1..n loop
      cost := greatest(300, ((adventure.duel(c, ch, c->'mobs'->ids[j])).ms - (hc->>'spawnMs')::int) * (hc->>'skillPct')::int / 100); -- 걷는 시간은 빼고, 스킬로 빨라지는 몫까지
      got := least(greatest(0, coalesce((claim->>(ids[j]::text))::int, 0)), ms / cost);
      -- 희귀 몬스터는 서버가 정한 때가 지나야 한 마리
      if c->'mobs'->ids[j]->>'kind' = '2' then
        got := case when got > 0 and coalesce(h.rare_at, 'infinity') <= t then 1 else 0 end;
        if got > 0 then update adventure.hunting_state set rare_at = t + adventure.rare_wait(c) where user_id = u; end if;
      end if;
      per[j] := got; ms := greatest(0, ms - got * cost); k := k + got;
    end loop;
    ms := least(ms, greatest(20000, cyc)); -- 싸우던 몫만 남기고 시간을 쌓아 두지 못하게
  else
    full_n := ms / cyc; ms := ms - full_n * cyc;
    per := array_fill(full_n, array[n]); k := full_n * n;
    while ms >= p.ms[i+1] loop ms := ms - p.ms[i+1]; per[i+1] := per[i+1] + 1; k := k + 1; i := (i + 1) % n; end loop;
  end if;
  update adventure.hunting_state set idx = i, carry_ms = ms, settled_at = t where user_id = u;
  if k = 0 then return jsonb_build_object('kills', 0, 'xp', 0, 'gold', 0, 'items', items, 'up', 0, 'sec', el / 1000, 'off', off); end if;

  for j in 1..n loop
    m := c->'mobs'->ids[j];
    xp := xp + per[j] * (m->>'xp')::int; gold := gold + per[j] * (m->>'gold')::int;
    if per[j] > 0 then seen := seen || ids[j]; end if;
    if m->>'kind' = '1' then el_n := el_n + per[j]; elsif m->>'kind' = '2' then ra_n := ra_n + per[j]; end if;
  end loop;
  w := (select jsonb_object_agg(ids[q], per[q]) from generate_series(1, n) q where per[q] > 0);
  insert into adventure.explore as e (user_id, field, kills, elites, rares, found, by_mob) values (u, h.zone * 4 + h.spot, k, el_n, ra_n, seen, w) on conflict (user_id, field) do update
    set by_mob = coalesce(e.by_mob, '{}') || (select jsonb_object_agg(key, value::bigint + coalesce((e.by_mob->>key)::bigint, 0)) from jsonb_each_text(w)), kills = e.kills + k, elites = e.elites + el_n, rares = e.rares + ra_n, found = case when seen <@ e.found then e.found else (select array_agg(distinct x order by x) from unnest(e.found || seen) x) end;
  if ch.level >= (c->'grow'->'open'->>'forge')::int then
    ex := case when h.zone = adventure.bless(c, ch, adventure.game_day(t)) then 1 else 0 end;
    xp := xp * (1000 + adventure.ex(ch.ext, 'xp') + ex * (c->'grow'->'bless'->>'pct')::int * 10) / 1000; gold := gold * (1000 + adventure.ex(ch.ext, 'gold') + ex * (c->'grow'->'bless'->>'pct')::int * 10) / 1000;
    got_mats := adventure.hunt_mats(u, c, h.zone, k, ex::int);
  end if;
  ex := k * (hc->>'dropPermyriad')::numeric / 10000;
  drops := floor(ex) + (random() < ex - floor(ex))::int;
  if off then drops := least(drops, (hc->>'offlineDropMax')::int); end if;
  drops := greatest(drops, (select count(*)::int from jsonb_array_elements_text(hc->'pityAt') x where x::bigint > ch.kills and x::bigint <= ch.kills + k));
  ups := adventure.gain(u, xp, gold);
  update adventure.characters set kills = kills + k where user_id = u;
  w := c->'drop'->(case when off then 'offline' else 'hunt' end);
  for j in 1..drops loop
    m := c->'mobs'->ids[1 + floor(random() * n)];
    rr := adventure.pick_rarity(w);
    if rr = 0 and random() * 1000 < (m->>'rare')::int then rr := 1; end if;
    items := items || adventure.give_item(u, (m->>'zone')::int, (m->>'lv')::int, rr);
  end loop;
  if ra_n > 0 then items := items || adventure.give_item(u, h.zone, (c->'fields'->(h.zone * 4 + h.spot)->'lv'->>1)::int, case when ch.level < (c->'grow'->'open'->>'forge')::int then greatest(1, adventure.pick_rarity(c->'drop'->'floor')) else adventure.pick_rarity(c->'explore'->'rareDrop') end,
    'rare', null, case when ch.level >= (c->'grow'->'open'->>'forge')::int then h.zone end); end if;
  if ra_n > 0 and ch.level >= (c->'grow'->'open'->>'forge')::int and random() * 100 < (c->'explore'->>'uniqPct')::int then
    items := items || adventure.give_item(u, h.zone, (c->'fields'->(h.zone * 4 + h.spot)->'lv'->>1)::int, 3, 'rare', (c->'grow'->'uniques'->(c->'grow'->'rareUniq'->>h.zone)::int->>'slot')::int, null, (c->'grow'->'rareUniq'->>h.zone)::int); end if;
  perform adventure.mission(u, 'kill', least(k, 100000)::int);
  return jsonb_build_object('kills', k, 'xp', xp, 'gold', gold, 'items', items, 'up', ups, 'sec', el / 1000, 'off', off) || case when got_mats is null then '{}' else jsonb_build_object('mats', got_mats) end;
end $$;

-- ───────────────────────── 던전: 같은 규칙으로 처음부터 다시 계산 (battle.js 와 한 줄씩 같다) ─────────────────────────
drop function if exists adventure.replay(jsonb, jsonb, jsonb, int[], int, jsonb);
drop function if exists adventure.replay(jsonb, jsonb, jsonb, int[], int, jsonb);
create or replace function adventure.replay(c jsonb, fl jsonb, st jsonb, sk int[], p_seed int, inp jsonb, out result int, out ticks int, out used int[], out dealt int) language plpgsql immutable as $$
declare
  f jsonb := c->'fight'; x bigint := p_seed; atk bigint := (st->>'atk')::int; df int := (st->>'def')::int; crit int := (st->>'crit')::int; aspd int := (st->>'aspd')::int;
  hp bigint := (st->>'hp')::int; mp int := (f->>'mpStart')::int; mpmax int := (f->>'mpMax')::int; regen int := (f->>'mpRegen')::int; gap int := (f->>'waveGap')::int;
  crit_dmg int := (c->'hero'->>'critDmg')::int; heavy int := (f->>'heavyMul')::int; every int := (f->>'heavyEvery')::int; ct int := (f->>'chargeTicks')::int; stun_t int := (f->>'stunTicks')::int; parry int := (f->>'parryMp')::int;
  maxt int := (c->'dungeon'->>'maxTicks')::int;
  s_mp int[]; s_cd int[]; s_mul int[]; s_dur int[]; s_hits int[]; s_all int[]; s_heal int[]; s_stun int[]; way text; shield bigint := 0; ab bigint; rep int; haste int := (f->>'dodgeHaste')::int;
  cd int[] := '{0,0,0,0,0,0,0}'; guard int := 0; focus int := 0; gauge int := 0; t int := 0; w int := 0; pause int; ip int := 0; ic int := jsonb_array_length(inp); it int; iq int;
  mhp bigint[]; matk bigint[]; mdef int[]; mspd int[]; mboss boolean[]; mg int[]; mn int[]; mch int[]; mst int[]; cnt int; i int; k int; g int; v bigint; mul int; ws jsonb := fl->'waves'; targets int[];
  x_ jsonb := coalesce(st->'x', '{}'); x_flow int := adventure.ex(x_, 'flow'); x_cdmg int := adventure.ex(x_, 'cdmg'); x_skd int := adventure.ex(x_, 'skd'); x_aoe int := adventure.ex(x_, 'aoe'); x_boss int := adventure.ex(x_, 'boss'); x_hunt int := adventure.ex(x_, 'hunt');
  x_rage int := adventure.ex(x_, 'rage'); x_exec int := adventure.ex(x_, 'exec'); x_dot int := adventure.ex(x_, 'dot'); x_spread int := adventure.ex(x_, 'spread'); x_crmp int := adventure.ex(x_, 'crmp'); x_chain int := adventure.ex(x_, 'chain'); x_dr int := adventure.ex(x_, 'dr'); x_eva int := adventure.ex(x_, 'eva');
  x_holy int := adventure.ex(x_, 'holy'); x_thorn int := adventure.ex(x_, 'thorn'); x_dbl int := adventure.ex(x_, 'dbl'); x_regen int := adventure.ex(x_, 'regen'); counter int := (f->>'counter')::int;
  mmax bigint[]; mb int[]; mh int[]; nth int := 0; up int; crit_ boolean; miss boolean; back int; many int;
  hpmax bigint := (st->>'hp')::int; pot int[] := array[coalesce((st->'pot'->>0)::int, 0), coalesce((st->'pot'->>1)::int, 0)]; pcd int[] := '{0,0}'; ks jsonb := c->'jobs'->coalesce((st->>'job')::int, 0)->'skills';
  -- 새 지역 몬스터의 재주 (battle.js 의 trick). 없으면 모두 0 이라 예전 층의 결과는 그대로다
  p_any boolean; p_ph int[]; p_rush int[]; p_far int[]; p_guard int[]; p_heal int[]; p_multi int[]; p_ice int[]; p_wait int[]; mwall int[]; mopen int[]; mph int[]; mk int[]; slow int := 0; ph int; reps int;
begin
  used := '{0,0}';
  way := coalesce(ks->2->>'way', '');
  for i in 1..7 loop
    s_hits[i] := (ks->(i-1)->>'hits')::int; s_all[i] := (ks->(i-1)->>'all')::int; s_heal[i] := (ks->(i-1)->>'heal')::int; s_stun[i] := (ks->(i-1)->>'stun')::int;
    s_mp[i] := (ks->(i-1)->>'mp')::int * 10 * (1000 - x_flow) / 1000; s_cd[i] := (ks->(i-1)->>'cd')::int * (1000 - x_flow) / 1000; s_dur[i] := (ks->(i-1)->>'dur')::int;
    s_mul[i] := (ks->(i-1)->>'mul')::int + (ks->(i-1)->>'mulUp')::int * (coalesce(sk[i], 0) - 1);
  end loop;
  loop
    -- 새 무리
    if mhp is null then
      cnt := jsonb_array_length(ws->w);
      select array_agg((m->>'hp')::bigint order by o), array_agg((m->>'atk')::bigint order by o), array_agg((m->>'def')::int order by o), array_agg((m->>'spd')::int order by o), array_agg(m ? 'boss' order by o)
        into mhp, matk, mdef, mspd, mboss from jsonb_array_elements(ws->w) with ordinality q(m, o);
      mg := array_fill(0, array[cnt]); mn := mg; mch := mg; mst := mg; mb := mg; mh := mg; mmax := mhp; pause := gap; mwall := mg; mopen := mg; mph := mg; mk := mg;
      select bool_or(m ? 'p' or m ? 'wait'), array_agg(coalesce((m->'p'->>'ph')::int, 0) order by o), array_agg(coalesce((m->'p'->>'rush')::int, 0) order by o), array_agg(coalesce((m->'p'->>'far')::int, 0) order by o), array_agg(coalesce((m->'p'->>'guard')::int, 0) order by o),
        array_agg(coalesce((m->'p'->>'heal')::int, 0) order by o), array_agg(coalesce((m->'p'->>'multi')::int, 0) order by o), array_agg(coalesce((m->'p'->>'ice')::int, 0) order by o), array_agg(coalesce((m->>'wait')::int, 0) order by o)
        into p_any, p_ph, p_rush, p_far, p_guard, p_heal, p_multi, p_ice, p_wait from jsonb_array_elements(ws->w) with ordinality q(m, o);
      for i in 1..cnt loop if p_wait[i] > 0 then mhp[i] := 0; end if; end loop;
    end if;
    t := t + 1;
    mp := least(mpmax, mp + regen);
    for i in 1..7 loop if cd[i] > 0 then cd[i] := cd[i] - 1; end if; end loop;
    for i in 1..2 loop if pcd[i] > 0 then pcd[i] := pcd[i] - 1; end if; end loop;
    if guard > 0 then guard := guard - 1; end if;
    if focus > 0 then focus := focus - 1; end if;
    if slow > 0 then slow := slow - 1; end if;
    iq := 0;
    if ip < ic then
      it := (inp->ip->>0)::int;
      if it <= t then ip := ip + 1; if it = t then iq := (inp->ip-1->>1)::int + 1; end if; end if;
    end if;
    if pause > 0 then pause := pause - 1;
    else
      targets := '{}'; mul := 1000; rep := 0;
      k := case when iq between 1 and 4 then iq when iq between 7 and 9 then iq - 2 else 0 end; -- 5 · 6 은 물약, 7~9 는 나중에 배운 스킬
      if k > 0 and coalesce(sk[k], 0) > 0 and cd[k] = 0 and mp >= s_mp[k] then
        mp := mp - s_mp[k]; cd[k] := s_cd[k]; mul := s_mul[k];
        if k = 3 then guard := s_dur[3]; shield := hpmax * mul / 1000; hp := least(hpmax, hp + hpmax * s_heal[3] / 1000);
        elsif k = 4 then focus := s_dur[4];
        else rep := s_hits[k]; end if;
      elsif iq in (5, 6) and pot[iq-4] > 0 and pcd[iq-4] = 0 then
        pot[iq-4] := pot[iq-4] - 1; used[iq-4] := used[iq-4] + 1; pcd[iq-4] := (c->'shop'->>'cd')::int;
        if iq = 5 then hp := least(hpmax, hp + hpmax * (c->'shop'->>'heal')::int / 100); else mp := least(mpmax, mp + (c->'shop'->>'mana')::int); end if;
      end if;
      -- g = 1..rep: 스킬 (여러 번 치는 것은 그만큼) · g = rep + 1: 기본 공격
      for g in 1..rep + 1 loop
        targets := '{}'; many := 1;
        if g <= rep then
          for i in 1..cnt loop if mhp[i] > 0 then targets := targets || i; exit when s_all[k] = 0; end if; end loop;
        else
          if rep > 0 then
            for i in 1..cnt loop if mhp[i] > 0 then mst[i] := greatest(mst[i], s_stun[k]); end if; end loop;
            hp := least(hpmax, hp + hpmax * s_heal[k] / 1000);
          end if;
          mul := 1000; gauge := gauge + case when guard > 0 and way = 'dodge' then aspd * haste / 100 else aspd end / case when slow > 0 then 2 else 1 end;
          if gauge >= 1000 then
            gauge := gauge - 1000;
            for i in 1..cnt loop if mhp[i] > 0 then targets := array[i]; exit; end if; end loop;
            if x_dbl > 0 then nth := nth + 1; if nth % 4 = 0 then many := 2; end if; end if;
          end if;
        end if;
        for shot in 1..many loop
        if shot = 2 then -- 이어 쏘기: 그 순간 맨 앞에 서 있는 적에게
          targets := '{}';
          for i in 1..cnt loop if mhp[i] > 0 then targets := array[i]; exit; end if; end loop;
        end if;
        foreach i in array targets loop
          continue when mhp[i] <= 0; -- 연쇄 폭발에 먼저 쓰러졌다
          v := atk * atk / (atk + mdef[i]) * mul / 1000;
          x := x * 48271 % 2147483647; v := v * (900 + x % 201) / 1000;
          x := x * 48271 % 2147483647;
          crit_ := x % 1000 < crit + (case when focus > 0 then s_mul[4] else 0 end);
          if crit_ then v := v * (crit_dmg + x_cdmg) / 1000; end if;
          up := 0;
          if g <= rep then up := x_skd + case when s_all[k] > 0 then x_aoe else 0 end; end if;
          if mboss[i] then up := up + x_boss + least(20 * x_hunt, mh[i] * x_hunt); end if;
          if hp * 2 < hpmax then up := up + x_rage; end if;
          if mhp[i] * 10 < mmax[i] * 3 then up := up + x_exec; end if;
          mh[i] := mh[i] + 1;
          v := v * (1000 + up) / 1000;
          if mwall[i] > 0 then v := v / 2; elsif mopen[i] > 0 then v := v * 1300 / 1000; end if;
          mhp[i] := greatest(0, mhp[i] - greatest(1, v));
          if x_dot > 0 then if x_spread > 0 then mb := array_fill(30, array[cnt]); else mb[i] := 30; end if; end if;
          if crit_ then mp := least(mpmax, mp + x_crmp); end if;
          if mhp[i] = 0 and x_chain > 0 then
            for q in 1..cnt loop if mhp[q] > 0 then mhp[q] := greatest(0, mhp[q] - greatest(1, atk * atk / (atk + mdef[q]) * x_chain / 1000)); end if; end loop;
          end if;
        end loop;
        end loop;
      end loop;
      if t % 10 = 0 then
        if x_dot > 0 then for i in 1..cnt loop if mb[i] > 0 and mhp[i] > 0 then mhp[i] := greatest(0, mhp[i] - greatest(1, atk * atk / (atk + mdef[i]) * x_dot / 1000)); end if; end loop; end if;
        if x_regen > 0 then hp := least(hpmax, hp + hpmax * x_regen / 1000); end if;
      end if;
      if x_dot > 0 then for i in 1..cnt loop if mb[i] > 0 then mb[i] := mb[i] - 1; end if; end loop; end if;
      for i in 1..cnt loop
        continue when mhp[i] <= 0 or hp <= 0;
        if mwall[i] > 0 then mwall[i] := mwall[i] - 1; end if;
        if mopen[i] > 0 then mopen[i] := mopen[i] - 1; end if;
        if mst[i] > 0 then mst[i] := mst[i] - 1; continue; end if;
        if p_any then
          if p_ph[i] > 0 then
            ph := case when mhp[i] * 10 > mmax[i] * 7 then 0 when mhp[i] * 10 > mmax[i] * 3 then 1 else 2 end;
            if ph > mph[i] then
              mph[i] := ph; mwall[i] := 20;
              for q in 1..cnt loop if p_wait[q] > 0 and p_wait[q] <= ph then p_wait[q] := 0; mhp[q] := mmax[q]; end if; end loop;
            end if;
          end if;
          mk[i] := mk[i] + 1;
          if p_heal[i] > 0 and mk[i] % 50 = 0 then for q in 1..cnt loop if mhp[q] > 0 then mhp[q] := least(mmax[q], mhp[q] + mmax[q] * p_heal[i] / 1000); end if; end loop; end if;
          if p_guard[i] > 0 and mk[i] % 60 = 0 then mwall[i] := 20; end if;
        end if;
        mul := 0; reps := 1;
        if mch[i] > 0 then
          mch[i] := mch[i] - 1;
          if mch[i] = 0 then mul := case when mboss[i] then heavy else (f->>'rushMul')::int end; end if;
        else
          mg[i] := mg[i] + mspd[i] * (10 + mph[i]) / 10;
          if mg[i] >= 1000 then
            mg[i] := mg[i] - 1000; mn[i] := mn[i] + 1;
            if mboss[i] and mn[i] % (case when mph[i] > 1 then 2 else every end) = 0 then mch[i] := ct;
            elsif not mboss[i] and p_rush[i] > 0 and mn[i] % greatest(1, p_rush[i]) = 0 then mch[i] := (f->>'rushTicks')::int;
            elsif p_multi[i] > 0 and (p_ph[i] = 0 or mph[i] > 0) then reps := p_multi[i]; mul := 1200 / reps;
            else mul := 1000; end if;
          end if;
        end if;
        for rep in 1..case when mul > 0 then reps else 0 end loop
          exit when hp <= 0 or mhp[i] <= 0;
          v := matk[i] * matk[i] / (matk[i] + case when p_far[i] > 0 then df / 2 else df end) * mul / 1000;
          x := x * 48271 % 2147483647; v := v * (900 + x % 201) / 1000;
          v := v * (1000 - x_dr) / 1000; miss := false;
          if x_eva > 0 and mul <= 1000 then x := x * 48271 % 2147483647; miss := x % 1000 < x_eva; end if;
          k := guard; -- 맞는 순간에 막고 있었나
          if miss then v := 0;
          elsif guard > 0 and way = 'dodge' then
            if mul > 1000 then miss := true; else x := x * 48271 % 2147483647; miss := x % 1000 < s_mul[3]; end if;
            if miss then v := 0; end if;
          elsif guard > 0 and way = 'barrier' then
            ab := least(shield, v); shield := shield - ab; v := v - ab;
            if shield = 0 then guard := 0; end if;
          else
            if guard > 0 then v := v * greatest(100, 1000 - s_mul[3]) / 1000; end if;
            v := greatest(1, v);
          end if;
          hp := greatest(0, hp - v);
          if mul > 1000 and k > 0 then mst[i] := stun_t; mp := least(mpmax, mp + parry); if hp > 0 then hp := least(hpmax, hp + hpmax * x_holy / 1000); end if; end if;
          if p_ice[i] > 0 and not miss then slow := p_ice[i]; end if;
          back := case when miss then 0 else x_thorn + case when k > 0 and way = 'counter' then counter else 0 end end;
          if back > 0 and hp > 0 then mhp[i] := greatest(0, mhp[i] - greatest(1, atk * atk / (atk + mdef[i]) * back / 1000)); end if;
        end loop;
        if p_ph[i] > 0 and mul > 1000 then mopen[i] := 15; end if;
      end loop;
      if hp <= 0 then result := 2; ticks := t; dealt := 1000 - ceil(mhp[1] * 1000.0 / (ws->w->0->>'hp')::bigint)::int; return; end if;
      if (select bool_and(q <= 0) from unnest(mhp) q) then
        if w + 1 >= jsonb_array_length(ws) then result := 1; ticks := t; dealt := 1000; return; end if;
        w := w + 1; mhp := null;
      end if;
    end if;
    if t >= maxt then result := 3; ticks := t; dealt := 1000 - ceil(mhp[1] * 1000.0 / (ws->w->0->>'hp')::bigint)::int; return; end if;
  end loop;
end $$;

-- ───────────────────────── 함께 보스 잡기 ─────────────────────────
create or replace function adventure.raid_boss(d date) returns int language sql immutable as $$ select case when d < date '2027-01-04' then (d - date '2026-01-05') % 5 else (d - date '2027-01-04') % 8 end $$; -- 새 보스 셋은 2027-01-04 부터 돌아온다
create or replace function adventure.raid_max(c jsonb, lv int) returns int language sql immutable as $$ select (c->'raid'->>'hp')::int * lv $$;
-- 보스는 도전하는 사람의 능력치에 맞춘다: 레벨이 낮아도 똑같이 도움이 된다
create or replace function adventure.raid_floor(c jsonb, d date, st jsonb) returns jsonb language plpgsql immutable as $$
declare a bigint := (st->>'atk')::int; df bigint := (st->>'def')::int; h numeric := (st->>'hp')::numeric * (c->'raid'->>'hurt')::int / 1000;
begin
  return jsonb_build_object('waves', jsonb_build_array(jsonb_build_array(jsonb_build_object('m', (c->>'bossId')::int + adventure.raid_boss(d), 'boss', 1, 'spd', 60, 'def', a / 3,
    'hp', greatest(1, a * a / (a + a / 3) * (st->>'aspd')::int / 100 * (c->'raid'->>'sec')::int), 'atk', ceil((h + sqrt(h * h + 4 * h * df)) / 2)::int))));
end $$;
-- 아직 안 받은 보상 (어제 것까지). 한 번이라도 깎은 사람은 그날 모두가 이긴 만큼 받는다
create or replace function adventure.raid_gift(c jsonb, u uuid, d date) returns int language sql stable as $$
  select coalesce(sum(greatest(0, least(r.lv - 1, (c->'raid'->>'giftMax')::int) - h.claimed)), 0)::int from adventure.raid_hits h join adventure.raids r using (day) where h.user_id = u and h.day >= d - 1 and h.pts > 0 $$;
create or replace function adventure.raid_json(u uuid) returns jsonb language plpgsql stable as $$
declare c jsonb := adventure.cfg(); d date := adventure.game_day(adventure.clock()); r record; h record;
begin
  select * into r from adventure.raids where day = d;
  select * into h from adventure.raid_hits where day = d and user_id = u;
  return jsonb_build_object('boss', adventure.raid_boss(d), 'lv', coalesce(r.lv, 1), 'hp', coalesce(r.hp, adventure.raid_max(c, 1)), 'max', adventure.raid_max(c, coalesce(r.lv, 1)),
    'pts', coalesce(h.pts, 0), 'record', (select max(lv) - 1 from adventure.raids), 'rank', adventure.raid_rank(c, u, d), 'left', (c->'raid'->>'tries')::int - coalesce(h.tries, 0), 'gift', adventure.raid_gift(c, u, d),
    'people', (select count(*) from adventure.raid_hits where day = d and pts > 0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('id', f.public_id, 'name', q.name, 'level', q.level, 'pts', q.pts) order by q.pts desc, q.at) from (select x.user_id, x.pts, x.at, k.name, k.level from adventure.raid_hits x join adventure.characters k using (user_id) where x.day = d and x.pts > 0 order by x.pts desc, x.at limit 5) q join adventure.profiles f using (user_id)), '[]'));
end $$;

-- ───────────────────────── 친구 ─────────────────────────
-- 친구가 지금 있는 곳. field 가 없으면 접속하지 않았거나 싸우는 중
create or replace function adventure.friends_json(u uuid) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.public_id, 'name', k.name, 'field', q.field, 'x', q.x, 'y', q.y) order by q.field is null, k.name), '[]')
  from adventure.friends r join adventure.characters k on k.user_id = r.friend_id join adventure.profiles f on f.user_id = r.friend_id
    left join adventure.town_presence q on q.user_id = r.friend_id and q.seen_at > adventure.clock() - make_interval(secs => (adventure.cfg()->'town'->>'gone')::int)
  where r.user_id = u $$;
create or replace function adventure.friend(u uuid, p jsonb) returns jsonb language plpgsql as $$
declare v uuid;
begin
  select k.user_id into v from adventure.profiles f join adventure.characters k using (user_id) where f.public_id = (p->>'id')::uuid;
  perform adventure.fail_if(v is null or v = u or not exists (select 1 from adventure.characters where user_id = u), 'bad_request');
  if (p->>'on')::boolean then
    perform adventure.fail_if((select count(*) from adventure.friends where user_id = u and friend_id <> v) >= 30, 'friend_full');
    insert into adventure.friends (user_id, friend_id) values (u, v) on conflict do nothing;
  else delete from adventure.friends where user_id = u and friend_id = v; end if;
  return adventure.friends_json(u);
end $$;

-- ───────────────────────── 마을 · 사냥터에서 만나기 ─────────────────────────
-- 내 자리를 알리고, 지금 같은 곳에 있는 다른 사람을 받는다. 사냥터 번호는 서버가 아는 값만 쓴다. 말은 정해진 번호만 (자유 글 없음)
create or replace function adventure.town(u uuid, p jsonb) returns jsonb language plpgsql as $$
declare c jsonb := adventure.cfg(); t timestamptz := adventure.clock(); s int := (p->>'say')::int; since timestamptz := t - make_interval(secs => (c->'town'->>'gone')::int);
  f int := case when (p->>'field')::boolean then (select zone * 4 + spot from adventure.hunting_state where user_id = u) else -1 end;
  w int := case when f >= 0 then 30 else 15 end; h int := case when f >= 0 then 49 else 20 end; -- 땅의 반 너비 · 반 높이
begin
  perform adventure.fail_if(not exists (select 1 from adventure.characters where user_id = u) or s not between 0 and (c->'town'->>'says')::int - 1 and s is not null, 'bad_request');
  insert into adventure.town_presence as o (user_id, x, y, say, say_at, seen_at, field)
    values (u, greatest(-w, least(w, coalesce((p->>'x')::real, 0))), greatest(-h, least(h, coalesce((p->>'y')::real, 0))), s, case when s is not null then t end, t, coalesce(f, -1))
    on conflict (user_id) do update set field = excluded.field, x = excluded.x, y = excluded.y, seen_at = t, say = coalesce(excluded.say, o.say), say_at = coalesce(excluded.say_at, o.say_at);
  if random() < 0.02 then delete from adventure.town_presence where seen_at < t - interval '1 hour'; end if;
  return jsonb_build_object('n', (select count(*) from adventure.town_presence where user_id <> u and field = coalesce(f, -1) and seen_at > since), 'friends', adventure.friends_json(u),
    'who', coalesce((select jsonb_agg(jsonb_build_object('id', f.public_id, 'name', k.name, 'job', coalesce(k.job, 0), 'decor', k.decor, 'x', q.x, 'y', q.y,
        'say', case when q.say_at > t - interval '7 seconds' then q.say end, 'at', extract(epoch from q.say_at)::bigint,
        'eq', (select coalesce(jsonb_agg(e.slot), '[]') from adventure.equipment e where e.user_id = q.user_id)))
      from (select * from adventure.town_presence where user_id <> u and field = coalesce(f, -1) and seen_at > since order by hashtext(user_id::text) limit (c->'town'->>'show')::int) q
      join adventure.characters k using (user_id) join adventure.profiles f using (user_id)), '[]'));
end $$;

-- ───────────────────────── 업적 ─────────────────────────
create or replace function adventure.achieve(u uuid) returns jsonb language plpgsql as $$
declare ch record; a jsonb; v bigint; got jsonb := '[]'; c jsonb := adventure.cfg();
begin
  select * into ch from adventure.characters where user_id = u;
  for a in select * from jsonb_array_elements(c->'achievements') loop
    v := case a->>'stat' when 'kills' then ch.kills when 'level' then ch.level when 'plus' then ch.best_plus when 'rarity' then ch.best_rarity when 'floors' then ch.floors else 0 end;
    if v = 0 and ch.level >= (c->'grow'->'open'->>'forge')::int then
      v := case a->>'stat' when 'codex' then (select count(*) from adventure.codex where user_id = u) when 'pets' then (select count(*) from adventure.pets where user_id = u) when 'tower' then (select best from adventure.tower_records where user_id = u)
        when 'met' then (select sum(cardinality(e.found)) from adventure.explore e where e.user_id = u) when 'relics' then (select count(*) from adventure.relics where user_id = u) else 0 end;
    end if;
    if v >= (a->>'n')::int then
      insert into adventure.reward_claims (user_id, claim) values (u, a->>'id') on conflict do nothing;
      if found then
        insert into adventure.cosmetics (user_id, kind, code) values (u, 'title', a->>'title') on conflict do nothing;
        update adventure.characters set gold = gold + (a->>'gold')::int, title = coalesce(title, a->>'title') where user_id = u;
        got := got || jsonb_build_object('title', a->>'title', 'name', a->>'name', 'gold', (a->>'gold')::int);
      end if;
    end if;
  end loop;
  return got;
end $$;

-- ───────────────────────── 화면에 보낼 모양 ─────────────────────────
-- 상점 값: 내 레벨 몬스터 한 마리 골드 × 마리 수
create or replace function adventure.shop_price(c jsonb, lv int) returns bigint[] language sql stable as $$
  select array_agg(k::int * g order by o) from jsonb_array_elements_text(c->'shop'->'kills') with ordinality s(k, o),
    (select (adventure.level_mob(c, lv)->>'gold')::bigint g) m $$;

create or replace function adventure.char_json(u uuid) returns jsonb language plpgsql stable as $$
declare ch adventure.characters; pr record; p record; h record; c jsonb := adventure.cfg(); q record; t timestamptz := adventure.clock(); d date;
begin
  select * into ch from adventure.characters where user_id = u;
  select * into pr from adventure.profiles where user_id = u;
  select * into h from adventure.hunting_state where user_id = u;
  select * into p from adventure.hunt_plan(u);
  select * into q from adventure.season_of(t);
  d := adventure.game_day(t);
  return jsonb_build_object('id', pr.public_id, 'anon', pr.is_anonymous, 'name', ch.name, 'level', ch.level, 'xp', ch.xp, 'need', coalesce((c->'xpNeed'->>ch.level)::bigint, 0), 'gold', ch.gold,
    'atk', ch.atk, 'def', ch.def, 'hp', ch.hp, 'crit', ch.crit, 'aspd', ch.aspd, 'power', ch.power, 'skills', to_jsonb(ch.skills), 'floors', ch.floors, 'kills', ch.kills,
    'title', ch.title, 'frame', ch.frame, 'decor', ch.decor, 'job', ch.job, 'pot', to_jsonb(ch.potions), 'shop', to_jsonb(adventure.shop_price(c, ch.level)),
    'hunt', jsonb_build_object('zone', h.zone, 'spot', h.spot, 'rareIn', case when h.rare_at is not null then greatest(0, ceil(extract(epoch from h.rare_at - t)))::int end, 'idx', h.idx, 'carry', h.carry_ms, 'mobs', to_jsonb(p.mobs), 'ms', to_jsonb(p.ms), 'eff', p.eff),
    'oldZone', ch.old_zone, 'explore', (select coalesce(jsonb_object_agg(e.field, jsonb_build_array(e.kills, e.elites, e.rares, to_jsonb(e.found), e.claimed, adventure.explore_pct(c, e))), '{}') from adventure.explore e where e.user_id = u),
    'equip', coalesce((select jsonb_object_agg(e.slot, adventure.item_json(i)) from adventure.equipment e join adventure.inventory i on i.id = e.item_id where e.user_id = u), '{}'),
    'week', jsonb_build_object('xp', coalesce((select xp from adventure.season_scores where season_id = q.id and user_id = u), 0), 'open', t < q.e, 'ends', extract(epoch from case when t < q.e then q.e else q.s + interval '7 days' end)::bigint),
    'raid', jsonb_build_object('boss', adventure.raid_boss(d), 'gift', adventure.raid_gift(c, u, d), 'left', (c->'raid'->>'tries')::int - coalesce((select tries from adventure.raid_hits where day = d and user_id = u), 0)),
    'missions', coalesce((select jsonb_object_agg(code, jsonb_build_array(progress, done_at is not null, claimed_at is not null)) from adventure.daily_missions where user_id = u and (day = d and code not like 'w\_%' or day = q.id and code like 'w\_%')), '{}'),
    'resetIn', extract(epoch from ((d + 1)::timestamp + interval '9 hours') at time zone 'Asia/Seoul' - t)::int,
    'dungeons', (select jsonb_agg(jsonb_build_object('best', coalesce(r.best_floor, 0), 'ticks', r.best_ticks, 'left', (c->'dungeon'->>'entriesPerDay')::int - case when r.day = d then r.used else 0 end) order by g)
      from generate_series(0, jsonb_array_length(c->'dungeons') - 1) g left join adventure.dungeon_records r on r.user_id = u and r.dungeon = g),
    'season', (select jsonb_build_object('id', s.season_id, 'rank', s.rank, 'xp', s.score) from adventure.leaderboard_snapshots s
      where s.user_id = u and s.kind = 'weekly' and not exists (select 1 from adventure.reward_claims r where r.user_id = u and r.claim = 'season:' || s.season_id) order by s.season_id limit 1), 'code', extract(epoch from pr.code_at)::bigint) || adventure.grow_json(c, ch, d, q.id);
end $$;

-- 가방 목록. diff = 지금 장비 대신 끼면 전투력이 얼마나 달라지나
create or replace function adventure.bag_json(u uuid) returns jsonb language sql stable as $$
  with c as (select adventure.cfg() j), ch as (select * from adventure.characters where user_id = u),
  fx as (select adventure.boost_base(c.j, k) x from c, adventure.characters k where k.user_id = u),
  eq as (select e.slot, i.atk, i.def, i.hp, i.crit, i.aspd from adventure.equipment e join adventure.inventory i on i.id = e.item_id where e.user_id = u),
  s as (select coalesce(sum(atk),0) a, coalesce(sum(def),0) d, coalesce(sum(hp),0) h, coalesce(sum(crit),0) cr, coalesce(sum(aspd),0) sp from eq)
  select coalesce(jsonb_agg(adventure.item_json(i) || jsonb_build_object('price', adventure.sell_price(c.j, i), 'diff', n.power - ch.power) order by i.id desc), '[]')
  from adventure.inventory i cross join c cross join ch cross join s cross join fx left join eq on eq.slot = i.slot
  cross join lateral adventure.calc(c.j, ch.job, ch.level, ch.skills, s.a - coalesce(eq.atk,0) + i.atk, s.d - coalesce(eq.def,0) + i.def, s.h - coalesce(eq.hp,0) + i.hp, s.cr - coalesce(eq.crit,0) + i.crit, s.sp - coalesce(eq.aspd,0) + i.aspd,
    case when ch.level < (c.j->'grow'->'open'->>'forge')::int then '{}' else adventure.boost_cap(c.j, adventure.gear_ext(c.j, u, i.id, fx.x)) end) n
  where i.user_id = u and not exists (select 1 from adventure.equipment e where e.item_id = i.id) $$;

-- 다른 사람에게 보여 줘도 되는 것만
create or replace function adventure.peek(p uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('id', p, 'name', c.name, 'level', c.level, 'power', c.power, 'atk', c.atk, 'def', c.def, 'hp', c.hp, 'crit', c.crit, 'aspd', c.aspd, 'floors', c.floors, 'job', c.job, 'title', c.title, 'frame', c.frame, 'decor', c.decor,
    'equip', coalesce((select jsonb_object_agg(e.slot, adventure.item_json(i)) from adventure.equipment e join adventure.inventory i on i.id = e.item_id where e.user_id = c.user_id), '{}'))
  from adventure.profiles f join adventure.characters c using (user_id) where f.public_id = p $$;

-- ───────────────────────── 랭킹 ─────────────────────────
create or replace function adventure.rank_json(u uuid, kind text, off int) returns jsonb language plpgsql stable as $$
declare me adventure.characters; rows jsonb; mine int; score bigint; sid date; q record; total bigint; ms adventure.season_scores; up bigint;
begin
  off := greatest(0, least(75, coalesce(off, 0)));
  select * into me from adventure.characters where user_id = u;
  if kind = 'weekly' then
    select * into q from adventure.season_of(adventure.clock()); sid := q.id;
    select * into ms from adventure.season_scores where season_id = sid and user_id = u;
    score := coalesce(ms.xp, 0);
    select jsonb_agg(jsonb_build_array(f.public_id, c.name, c.level, c.power, z.xp, c.title, c.frame) order by z.o) into rows
      from (select s.*, row_number() over (order by s.xp desc, s.at, s.user_id) o from adventure.season_scores s where s.season_id = sid order by s.xp desc, s.at, s.user_id offset off limit 25) z join adventure.characters c using (user_id) join adventure.profiles f using (user_id);
    if score > 0 then select count(*) + 1, min(s.xp) into mine, up from adventure.season_scores s where s.season_id = sid and (s.xp > ms.xp or (s.xp = ms.xp and (s.at, s.user_id) < (ms.at, u))); end if;
    select count(*) into total from adventure.season_scores where season_id = sid;
  elsif kind = 'level' then
    score := me.level;
    select jsonb_agg(jsonb_build_array(f.public_id, z.name, z.level, z.power, z.level, z.title, z.frame) order by z.o) into rows
      from (select c.*, row_number() over (order by level desc, xp desc, level_at, user_id) o from adventure.characters c order by level desc, xp desc, level_at, user_id offset off limit 25) z join adventure.profiles f using (user_id);
    select count(*) + 1, min(level) into mine, up from adventure.characters c where c.level > me.level or (c.level = me.level and (c.xp > me.xp or (c.xp = me.xp and (c.level_at, c.user_id) < (me.level_at, u))));
    select count(*) into total from adventure.characters;
  elsif kind = 'dungeon' then
    score := me.floors;
    select jsonb_agg(jsonb_build_array(f.public_id, z.name, z.level, z.power, z.floors, z.title, z.frame) order by z.o) into rows
      from (select c.*, row_number() over (order by floors desc, floors_at, user_id) o from adventure.characters c where floors > 0 order by floors desc, floors_at, user_id offset off limit 25) z join adventure.profiles f using (user_id);
    if score > 0 then select count(*) + 1, min(floors) into mine, up from adventure.characters c where c.floors > 0 and (c.floors > me.floors or (c.floors = me.floors and (c.floors_at, c.user_id) < (me.floors_at, u))); end if;
    select count(*) into total from adventure.characters where floors > 0;
  elsif kind = 'power' then
    score := me.power;
    select jsonb_agg(jsonb_build_array(f.public_id, z.name, z.level, z.power, z.power, z.title, z.frame) order by z.o) into rows
      from (select c.*, row_number() over (order by power desc, power_at, user_id) o from adventure.characters c order by power desc, power_at, user_id offset off limit 25) z join adventure.profiles f using (user_id);
    select count(*) + 1, min(power) into mine, up from adventure.characters c where c.power > me.power or (c.power = me.power and (c.power_at, c.user_id) < (me.power_at, u));
    select count(*) into total from adventure.characters;
  else return adventure.rank_more(u, kind, off);
  end if;
  return jsonb_build_object('kind', kind, 'off', off, 'rows', coalesce(rows, '[]'), 'me', jsonb_build_object('rank', mine, 'score', score, 'total', total, 'next', up));
end $$;

-- ───────────────────────── 이름 ─────────────────────────
create or replace function adventure.random_name() returns text language plpgsql as $$
declare a text[] := '{용감한,반짝이는,졸린,씩씩한,꼼꼼한,배고픈,느긋한,재빠른,수줍은,든든한,엉뚱한,포근한,명랑한,신나는,조용한,튼튼한}';
  b text[] := '{토끼,여우,너구리,고양이,수달,다람쥐,펭귄,곰,부엉이,햄스터,고슴도치,사슴,두더지,오리,판다,참새}'; n text; i int;
begin
  for i in 1..30 loop
    n := a[1 + floor(random() * 16)] || b[1 + floor(random() * 16)] || (10 + floor(random() * case when i < 10 then 90 else 9000 end))::int;
    exit when not exists (select 1 from adventure.characters where lower(name) = lower(n));
  end loop;
  return n;
end $$;

-- ───────────────────────── 행동 ─────────────────────────
create or replace function adventure.act(u uuid, action text, p jsonb) returns jsonb language plpgsql as $$
declare c jsonb := adventure.cfg(); ch adventure.characters; it adventure.inventory; t timestamptz := adventure.clock(); d date := adventure.game_day(adventure.clock());
  z int; f int; i int; n int; g bigint; x bigint; r record; b adventure.battle_logs; fl jsonb; res record; m jsonb; ids bigint[]; ok boolean; items jsonb := '[]'; first boolean; rr int; s text; tier jsonb; ref int;
begin
  select * into ch from adventure.characters where user_id = u;
  case action
  when 'sync' then return '{}';

  when 'zone' then
    z := (p->>'zone')::int; i := coalesce((p->>'spot')::int, 0);
    perform adventure.fail_if(z is null or z not between 0 and jsonb_array_length(c->'zones') - 1 or i not between 0 and 3, 'bad_request');
    perform adventure.fail_if(not adventure.field_open(c, ch, z * 4 + i), 'locked');
    insert into adventure.explore (user_id, field) values (u, z * 4 + i) on conflict do nothing;
    update adventure.hunting_state set zone = z, spot = i, idx = 0, carry_ms = 0, rare_at = greatest(coalesce(rare_at, t + adventure.rare_wait(c)), t + interval '40 seconds') where user_id = u;
    return '{}';

  -- 사냥터 의뢰 보상 (사냥터마다 한 번씩)
  when 'quest' then
    f := (p->>'field')::int; i := (p->>'i')::int;
    m := c->'explore'->'quests'->i;
    perform adventure.fail_if(m is null or i < 0, 'bad_request');
    select q.* into r from adventure.explore q where q.user_id = u and q.field = f for update;
    perform adventure.fail_if(r.field is null or (r.claimed >> i) & 1 = 1 or case m->>'type' when 'kills' then r.kills when 'elites' then r.elites when 'rares' then r.rares
      else (select adventure.explore_pct(c, q) from adventure.explore q where q.user_id = u and q.field = f) end < (m->>'n')::int, 'not_ready');
    update adventure.explore set claimed = claimed | (1 << i) where user_id = u and field = f;
    fl := adventure.level_mob(c, (c->'fields'->f->'lv'->>1)::int);
    x := (m->>'xpKills')::int * (fl->>'xp')::int; g := (m->>'goldKills')::int * (fl->>'gold')::int;
    n := adventure.gain(u, x, g);
    if m ? 'item' then items := items || adventure.give_item(u, f / 4, (c->'fields'->f->'lv'->>1)::int, case when ch.level < (c->'grow'->'open'->>'forge')::int then 2 else 3 end, 'quest', null, case when ch.level >= (c->'grow'->'open'->>'forge')::int then f / 4 end); end if;
    return jsonb_build_object('xp', x, 'gold', g, 'up', n, 'items', items) || adventure.gift_mats(u, c, ch, m->'mats', 1);

  -- 직업 고르기 · 전직: 언제든 무료. 레벨 · 장비 · 스킬 레벨은 그대로
  when 'job' then
    i := (p->>'job')::int;
    perform adventure.fail_if(i not between 0 and jsonb_array_length(c->'jobs') - 1, 'bad_request');
    update adventure.characters set job = i where user_id = u;
    perform adventure.recalc(u);
    return jsonb_build_object('bag', adventure.bag_json(u));

  when 'equip' then
    select * into it from adventure.inventory where id = (p->>'id')::bigint and user_id = u;
    perform adventure.fail_if(it.id is null, 'no_item');
    insert into adventure.equipment (user_id, slot, item_id) values (u, it.slot, it.id) on conflict (user_id, slot) do update set item_id = excluded.item_id;
    perform adventure.recalc(u);
    return jsonb_build_object('bag', adventure.bag_json(u));

  when 'equip_best' then
    -- 부위마다 전투력이 가장 많이 오르는 것으로
    for i in 0..5 loop
      select (e->>'id')::bigint into g from jsonb_array_elements(adventure.bag_json(u)) e where (e->>'slot')::int = i and (e->>'diff')::int > 0 order by (e->>'diff')::int desc limit 1;
      if found then
        insert into adventure.equipment (user_id, slot, item_id) values (u, i, g) on conflict (user_id, slot) do update set item_id = excluded.item_id;
        perform adventure.recalc(u);
      end if;
    end loop;
    return jsonb_build_object('bag', adventure.bag_json(u));

  when 'unequip' then
    select count(*) into n from adventure.inventory i2 where i2.user_id = u and not exists (select 1 from adventure.equipment e where e.item_id = i2.id);
    perform adventure.fail_if(n >= (c->'item'->>'bagMax')::int, 'bag_full');
    delete from adventure.equipment where user_id = u and slot = (p->>'slot')::int;
    perform adventure.recalc(u);
    return jsonb_build_object('bag', adventure.bag_json(u));

  when 'bag' then return jsonb_build_object('bag', adventure.bag_json(u));

  when 'sell' then
    select array_agg(distinct q::bigint) into ids from jsonb_array_elements_text(p->'ids') q;
    perform adventure.fail_if(ids is null or cardinality(ids) > 100, 'bad_request');
    with gone as (delete from adventure.inventory i2 where i2.user_id = u and i2.id = any(ids) and not i2.locked and not exists (select 1 from adventure.equipment e where e.item_id = i2.id) returning i2.*)
      select coalesce(sum(adventure.sell_price(c, q)), 0), count(*) into g, n from gone q;
    perform adventure.fail_if(n = 0, 'no_item');
    update adventure.characters set gold = gold + g where user_id = u;
    return jsonb_build_object('gold', g, 'n', n, 'bag', adventure.bag_json(u));

  -- 사냥터에서 물약 마시기 (체력은 기기에서만 센다: 보상에는 영향이 없다)
  when 'drink' then
    i := (p->>'i')::int;
    perform adventure.fail_if(i is null or i not between 0 and 1, 'bad_request');
    perform adventure.fail_if(ch.potions[i+1] < 1, 'no_potion');
    update adventure.characters set potions[i+1] = potions[i+1] - 1 where user_id = u;
    return '{}';

  when 'buy' then
    i := (p->>'i')::int; n := (p->>'n')::int;
    perform adventure.fail_if(i not between 0 and 2 or n not between 1 and 10, 'bad_request');
    g := (adventure.shop_price(c, ch.level))[i+1] * n;
    perform adventure.fail_if(ch.gold < g, 'no_gold');
    if i < 2 then
      perform adventure.fail_if(ch.potions[i+1] + n > (c->'shop'->>'cap')::int, 'pot_full');
      update adventure.characters set gold = gold - g, potions[i+1] = potions[i+1] + n where user_id = u;
      return '{}';
    end if;
    select count(*) into f from adventure.inventory i2 where i2.user_id = u and not exists (select 1 from adventure.equipment e where e.item_id = i2.id);
    perform adventure.fail_if(f + n > (c->'item'->>'bagMax')::int, 'bag_full');
    update adventure.characters set gold = gold - g where user_id = u;
    z := (adventure.level_mob(c, ch.level)->>'zone')::int;
    for f in 1..n loop items := items || adventure.give_item(u, z, ch.level, adventure.pick_rarity(c->'drop'->'floor')); end loop;
    return jsonb_build_object('items', items);

  when 'enhance' then
    select * into it from adventure.inventory where id = (p->>'id')::bigint and user_id = u for update;
    perform adventure.fail_if(it.id is null, 'no_item');
    perform adventure.fail_if(it.plus >= (c->'item'->>'plusMax')::int, 'max');
    g := adventure.enhance_cost(c, it);
    perform adventure.fail_if(ch.gold < g, 'no_gold');
    n := 0;
    if coalesce((p->>'dust')::boolean, false) then -- 가루를 쓰면 성공 확률이 오른다
      perform adventure.need(c, ch, 'forge');
      perform adventure.pay(u, array[(it.plus + 1) * (c->'grow'->'dust'->>'base')::int, 0, 0, 0, 0], 0);
      n := (c->'grow'->'dust'->>'pct')::int;
    end if;
    ok := random() * 100 < adventure.enhance_rate(c, it) + n;
    update adventure.characters set gold = gold - g, best_plus = greatest(best_plus, it.plus + ok::int) where user_id = u;
    update adventure.inventory set plus = plus + ok::int, fails = case when ok then 0 else fails + 1 end where id = it.id;
    perform adventure.item_calc(it.id);
    perform adventure.recalc(u);
    perform adventure.mission(u, 'enhance', 1);
    perform adventure.tally(u, 'enh', 1); perform adventure.tally(u, 'enh_ok', ok::int); perform adventure.tally(u, 'gold_out', g);
    select * into it from adventure.inventory where id = it.id;
    return jsonb_build_object('ok', ok, 'cost', g, 'item', adventure.item_json(it), 'bag', adventure.bag_json(u));

  when 'skill' then
    i := (p->>'i')::int;
    perform adventure.fail_if(i not between 0 and 6, 'bad_request');
    n := coalesce(ch.skills[i+1], 0);
    perform adventure.fail_if(n = 0, 'locked');
    perform adventure.fail_if(n >= (c->'skill'->>'maxLevel')::int, 'max');
    perform adventure.fail_if(ch.level < n * (c->'skill'->>'levelStep')::int, 'locked');
    g := (c->'skillCost'->>n)::bigint;
    perform adventure.fail_if(ch.gold < g, 'no_gold');
    update adventure.characters set gold = gold - g, skills[i+1] = n + 1 where user_id = u;
    perform adventure.recalc(u);
    return '{}';

  when 'enter' then
    z := (p->>'dungeon')::int; f := (p->>'floor')::int;
    perform adventure.fail_if(z not between 0 and jsonb_array_length(c->'dungeons') - 1 or f not between 1 and 10, 'bad_request');
    perform adventure.fail_if(not adventure.zone_open(c, ch, c->'dungeons'->z, z), 'locked');
    insert into adventure.dungeon_records (user_id, dungeon, day) values (u, z, d) on conflict do nothing;
    update adventure.dungeon_records set day = d, used = 0 where user_id = u and dungeon = z and day is distinct from d;
    select * into r from adventure.dungeon_records where user_id = u and dungeon = z;
    perform adventure.fail_if(f > r.best_floor + 1, 'locked');
    perform adventure.fail_if(r.used >= (c->'dungeon'->>'entriesPerDay')::int, 'no_entry');
    update adventure.dungeon_records set used = used + 1 where user_id = u and dungeon = z;
    update adventure.battle_logs set status = 'abandoned', finished_at = t where user_id = u and status = 'open';
    insert into adventure.battle_logs (user_id, dungeon, floor, seed, stats, skills, started_at)
      values (u, z, f, 1 + floor(random() * 2147483645), adventure.run_stats(c, ch), ch.skills, t) returning * into b;
    perform adventure.mission(u, 'dungeon', 1); perform adventure.tally(u, 'dun', 1);
    return jsonb_build_object('run', jsonb_build_object('id', b.id, 'seed', b.seed, 'stats', b.stats, 'skills', to_jsonb(b.skills), 'dungeon', z, 'floor', f));

  when 'raid_enter' then
    insert into adventure.raids (day, hp) values (d, adventure.raid_max(c, 1)) on conflict do nothing;
    insert into adventure.raid_hits (day, user_id) values (d, u) on conflict do nothing;
    update adventure.raid_hits set tries = tries + 1 where day = d and user_id = u and tries < (c->'raid'->>'tries')::int;
    get diagnostics n = row_count;
    perform adventure.fail_if(n = 0, 'no_entry');
    update adventure.battle_logs set status = 'abandoned', finished_at = t where user_id = u and status = 'open';
    insert into adventure.battle_logs (user_id, dungeon, floor, seed, stats, skills, started_at)
      values (u, adventure.raid_boss(d), 0, 1 + floor(random() * 2147483645), adventure.run_stats(c, ch), ch.skills, t) returning * into b;
    perform adventure.mission(u, 'raid', 1);
    return jsonb_build_object('run', jsonb_build_object('id', b.id, 'seed', b.seed, 'stats', b.stats, 'skills', to_jsonb(b.skills), 'dungeon', b.dungeon, 'floor', 0), 'field', adventure.raid_floor(c, d, b.stats));

  when 'raid_claim' then
    fl := adventure.level_mob(c, ch.level);
    n := adventure.raid_gift(c, u, d);
    perform adventure.fail_if(n = 0, 'not_ready');
    -- 그날 처음 받는 보상에는 장비 상자가 하나 들어 있다
    i := (select count(*) from adventure.raid_hits h join adventure.raids q using (day) where h.user_id = u and h.day >= d - 1 and h.pts > 0 and h.claimed = 0 and q.lv > 1);
    update adventure.raid_hits h set claimed = least(q.lv - 1, (c->'raid'->>'giftMax')::int) from adventure.raids q where q.day = h.day and h.user_id = u and h.day >= d - 1 and h.pts > 0;
    x := n::bigint * (c->'raid'->>'xpKills')::int * (fl->>'xp')::int; g := n::bigint * (c->'raid'->>'goldKills')::int * (fl->>'gold')::int;
    z := adventure.gain(u, x, g);
    for f in 1..i loop items := items || adventure.give_item(u, (fl->>'zone')::int, ch.level, greatest(1, adventure.pick_rarity(c->'drop'->'floor')), 'raid'); end loop;
    return jsonb_build_object('n', n, 'xp', x, 'gold', g, 'up', z, 'items', items, 'raid', adventure.raid_json(u)) || adventure.gift_mats(u, c, ch, c->'grow'->'raid'->'mats', n);

  when 'finish' then
    select * into b from adventure.battle_logs where id = (p->>'run')::uuid and user_id = u for update;
    perform adventure.fail_if(b.id is null or b.status <> 'open', 'no_run');
    fl := case when b.floor = 0 then adventure.raid_floor(c, adventure.game_day(b.started_at), b.stats) when b.dungeon = 10 then adventure.tower_floor(c, b.floor) when b.dungeon > 10 then adventure.special_floor(c, b.dungeon, b.floor, (b.stats->>'lv')::int) else c->'floors'->(b.dungeon * 10 + b.floor - 1) end;
    perform adventure.fail_if(jsonb_typeof(p->'log') is distinct from 'array' or jsonb_array_length(p->'log') > 400, 'bad_request');
    select * into res from adventure.replay(c, fl, b.stats, b.skills, b.seed, p->'log');
    -- 마신 물약은 이기든 지든 나가든 줄어든다 (창을 닫아 버려진 판만 그대로)
    update adventure.characters set potions = array[greatest(0, potions[1] - res.used[1]), greatest(0, potions[2] - res.used[2])] where user_id = u;
    if coalesce((p->>'quit')::boolean, false) then
      update adventure.battle_logs set status = 'lose', finished_at = t where id = b.id;
      return jsonb_build_object('win', false, 'result', 2);
    end if;
    -- 실제로 그만큼 시간이 흐르지 않았으면 (가짜 결과) 인정하지 않는다
    if extract(epoch from t - b.started_at) * 10 + 15 < res.ticks * 0.92 then
      update adventure.battle_logs set status = 'rejected', finished_at = t, ticks = res.ticks where id = b.id;
      update adventure.profiles set flags = flags + 1 where user_id = u;
      return jsonb_build_object('win', false, 'result', 4);
    end if;
    update adventure.battle_logs set status = case when res.result = 1 then 'win' else 'lose' end, finished_at = t, ticks = res.ticks, inputs = p->'log' where id = b.id;
    if b.floor = 0 then
      -- 깎은 만큼 모두의 보스 체력에서 뺀다. 줄을 잠가 동시에 끝나도 하나도 잃지 않는다
      select * into r from adventure.raids where day = adventure.game_day(b.started_at) for update;
      n := res.dealt; i := r.lv; rr := r.hp;
      while n >= rr loop n := n - rr; i := i + 1; rr := adventure.raid_max(c, i); end loop;
      update adventure.raids set lv = i, hp = rr - n where day = r.day;
      update adventure.raid_hits set pts = pts + res.dealt, dmg = dmg + (fl->'waves'->0->0->>'hp')::bigint * res.dealt / 1000, at = t where day = r.day and user_id = u;
      return jsonb_build_object('win', res.result = 1, 'result', res.result, 'ticks', res.ticks, 'dealt', res.dealt, 'broke', i - r.lv, 'raid', adventure.raid_json(u));
    end if;
    if res.result <> 1 then return jsonb_build_object('win', false, 'result', res.result, 'ticks', res.ticks); end if;
    if b.dungeon = 10 then return adventure.tower_win(u, c, ch, b, fl, res.ticks); end if;
    if b.dungeon > 10 then return adventure.special_win(u, c, ch, b, res.ticks); end if;
    select * into r from adventure.dungeon_records where user_id = u and dungeon = b.dungeon;
    first := b.floor > r.best_floor;
    update adventure.dungeon_records set clears = clears + 1, boss = coalesce(boss, 0) + (b.floor = 10)::int, best_floor = greatest(best_floor, b.floor),
      best_ticks = case when first then res.ticks when b.floor = best_floor then least(best_ticks, res.ticks) else best_ticks end,
      used = case when first then greatest(0, used - 1) else used end where user_id = u and dungeon = b.dungeon;
    x := (fl->>'xp')::bigint; g := (fl->>'gold')::bigint;
    if not first then x := x * (c->'dungeon'->>'repeatPct')::int / 100; g := g * (c->'dungeon'->>'repeatPct')::int / 100; end if;
    if first then
      update adventure.characters set floors = (select sum(best_floor) from adventure.dungeon_records where user_id = u), floors_at = t where user_id = u;
    end if;
    n := adventure.gain(u, x, g);
    perform adventure.mission(u, 'win', 1); perform adventure.tally(u, 'win', 1);
    if ch.level >= (c->'grow'->'open'->>'forge')::int then
      if b.floor = 10 then perform adventure.mission(u, 'boss', 1); end if;
      return jsonb_build_object('win', true, 'result', 1, 'ticks', res.ticks, 'first', first, 'xp', x, 'gold', g, 'up', n) || adventure.floor_loot(u, c, ch, b, fl, first);
    end if;
    if first or random() * 100 < (c->'dungeon'->>'repeatDropPct')::int then
      rr := adventure.pick_rarity(c->'drop'->(case when b.floor = 10 then 'boss' else 'floor' end));
      if first and b.floor = 10 then rr := greatest(rr, (c->'drop'->'firstBossMin'->>b.dungeon)::int); end if;
      items := items || adventure.give_item(u, b.dungeon, (fl->>'lv')::int, rr, case when b.floor = 10 then 'boss' else 'floor' end);
    end if;
    if b.floor = 10 then perform adventure.mission(u, 'boss', 1); end if;
    return jsonb_build_object('win', true, 'result', 1, 'ticks', res.ticks, 'first', first, 'xp', x, 'gold', g, 'up', n, 'items', items);

  when 'mission' then
    select q into m from jsonb_array_elements(c->'missions') q where q->>'id' = p->>'id';
    perform adventure.fail_if(m is null, 'bad_request');
    if m ? 'week' then d := (adventure.season_of(t)).id; end if;
    -- 완료(done_at)와 수령(claimed_at)은 따로. 받을 때 조건부로 한 번만 바뀐다
    update adventure.daily_missions set claimed_at = t where user_id = u and day = d and code = p->>'id' and done_at is not null and claimed_at is null;
    get diagnostics n = row_count;
    perform adventure.fail_if(n = 0, 'not_ready');
    fl := adventure.level_mob(c, ch.level);
    x := (m->>'xpKills')::int * (fl->>'xp')::int; g := (m->>'goldKills')::int * (fl->>'gold')::int;
    n := adventure.gain(u, x, g);
    if m ? 'box' then items := items || adventure.give_item(u, (fl->>'zone')::int, ch.level, greatest(1, adventure.pick_rarity(c->'drop'->'floor')), 'box');
    end if;
    if m->>'type' in ('all', 'wall') then null;
    elsif m ? 'week' then perform adventure.mission(u, 'wall', 1);
    elsif not m ? 'min' then perform adventure.mission(u, 'all', 1); end if;
    if (m->>'box')::int = 2 then items := items || adventure.give_item(u, (fl->>'zone')::int, ch.level, greatest(2, adventure.pick_rarity(c->'drop'->'boss')), 'box'); end if;
    return jsonb_build_object('xp', x, 'gold', g, 'up', n, 'items', items) || case when m ? 'mats' then adventure.gift_mats(u, c, ch, m->'mats', 1) else '{}' end;

  when 'season' then
    select * into r from adventure.leaderboard_snapshots where user_id = u and kind = 'weekly' and season_id = (p->>'id')::date;
    perform adventure.fail_if(r.rank is null, 'not_ready');
    insert into adventure.reward_claims (user_id, claim) values (u, 'season:' || r.season_id) on conflict do nothing;
    get diagnostics n = row_count;
    perform adventure.fail_if(n = 0, 'already');
    select q into tier from jsonb_array_elements(c->'season'->'tiers') with ordinality w(q, o) where (q->>'max')::int = 0 or r.rank <= (q->>'max')::int order by o limit 1;
    foreach s in array array['title','frame','decor'] loop
      if tier->>s <> '' then insert into adventure.cosmetics (user_id, kind, code) values (u, s, tier->>s) on conflict do nothing; end if;
    end loop;
    return jsonb_build_object('rank', r.rank, 'tier', tier);

  when 'cosmetics' then return jsonb_build_object('cosmetics', (select coalesce(jsonb_agg(jsonb_build_array(kind, code) order by at), '[]') from adventure.cosmetics where user_id = u));

  when 'wear' then
    s := p->>'kind';
    perform adventure.fail_if(s is null or s not in ('title','frame','decor'), 'bad_request');
    perform adventure.fail_if(p->>'code' is not null and not exists (select 1 from adventure.cosmetics where user_id = u and kind = s and code = p->>'code'), 'locked');
    execute format('update adventure.characters set %I = $1 where user_id = $2', s) using p->>'code', u;
    return '{}';

  when 'rename' then
    s := regexp_replace(coalesce(p->>'name', ''), '\s', '', 'g');
    perform adventure.fail_if(char_length(s) not between (c->'limits'->>'nameMin')::int and (c->'limits'->>'nameMax')::int or s !~ '^[가-힣a-zA-Z0-9]+$', 'bad_name');
    perform adventure.fail_if(lower(s) ~ '(시발|씨발|씨바|씨팔|시팔|병신|븅신|개새끼|개색기|좆|존나|졸라|지랄|미친놈|미친년|닥쳐|꺼져|엿먹어|썅|느금|니애미|니미|애미|애비|섹스|야동|자지|보지|fuck|shit|bitch|운영자|관리자|admin)', 'bad_name');
    perform adventure.fail_if(ch.renamed_at is not null and ch.renamed_at > t - make_interval(hours => (c->'limits'->>'renameHours')::int), 'too_soon');
    begin
      update adventure.characters set name = s, renamed_at = t where user_id = u;
    exception when unique_violation then perform adventure.fail('name_taken'); end;
    return '{}';
  else return adventure.act2(u, action, p, c, ch, d, t);
  end case;
  return '{}';
end $$;

-- ───────────────────────── 하나뿐인 문 ─────────────────────────
create or replace function public.adv_call(action text, req uuid default null, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare au uuid := auth.uid(); u uuid := auth.uid(); fresh text; seen timestamptz; anon boolean := coalesce((auth.jwt()->>'is_anonymous')::boolean, false); t timestamptz := adventure.clock(); r jsonb; hunt jsonb; n int; c jsonb := adventure.cfg(); born boolean := false; code text; mn timestamptz;
begin
  if u is null then return '{"ok":false,"error":"auth"}'; end if;
  if pg_column_size(payload) > 20000 then return '{"ok":false,"error":"bad_request"}'; end if;
  -- 배포 전에 열어 둔 화면(버전이 다름)은 아무것도 바꾸지 않고 다시 접속하게 한다. 'auth' 는 버전을 모르던 화면이 아는 말("다시 접속해 주세요")
  if payload->>'v' is distinct from c->>'version' then return jsonb_build_object('ok', false, 'error', case when payload ? 'v' then 'old' else 'auth' end); end if;
  -- 복구 코드로 이어진 기기는 원래 캐릭터를 쓴다
  select l.user_id into u from adventure.links l where l.auth_id = au;
  u := coalesce(u, au);
  insert into adventure.profiles (user_id, is_anonymous) values (u, anon) on conflict do nothing;
  -- 한 사람의 요청은 한 줄로 세운다: 동시에 두 번 눌러도 차례대로 처리된다
  perform 1 from adventure.profiles where user_id = u for update;
  t := adventure.clock(); mn := date_trunc('minute', t);
  insert into adventure.rate_limits as l (user_id, minute, n) values (u, mn, 1) on conflict (user_id) do update set n = case when l.minute = mn then l.n + 1 else 1 end, minute = mn returning l.n into n;
  if n > (c->'limits'->>'perMinute')::int then
    if n = (c->'limits'->>'perMinute')::int + 1 then update adventure.profiles set flags = flags + 1 where user_id = u; end if;
    return '{"ok":false,"error":"rate"}';
  end if;
  begin
    if action = 'rank' then return jsonb_build_object('ok', true, 'data', adventure.rank_json(u, payload->>'kind', (payload->>'off')::int)); end if;
    if action = 'peek' then return jsonb_build_object('ok', true, 'data', adventure.peek((payload->>'id')::uuid)); end if;
    if action = 'raid' then return jsonb_build_object('ok', true, 'data', adventure.raid_json(u)); end if;
    if action = 'hall' then return jsonb_build_object('ok', true, 'data', adventure.hall_json()); end if;
    if action = 'codex' then return jsonb_build_object('ok', true, 'data', adventure.codex_json(u)); end if;
    if action = 'recover' then return adventure.recover(au, u, payload, t); end if;
    if action = 'friend' then return jsonb_build_object('ok', true, 'data', adventure.friend(u, payload)); end if;
    if action = 'town' then return jsonb_build_object('ok', true, 'data', adventure.town(u, payload)); end if;
    if req is null then return '{"ok":false,"error":"bad_request"}'; end if;
    select response into r from adventure.request_log where user_id = u and request_id = req;
    if found then return r; end if;

    perform adventure.season_tick();
    if not exists (select 1 from adventure.characters where user_id = u) then
      for n in 1..20 loop
        begin
          insert into adventure.characters (user_id, name, gold) values (u, adventure.random_name(), (c->>'startGold')::int);
          exit;
        exception when unique_violation then null; end;
      end loop;
      insert into adventure.hunting_state (user_id, settled_at, rare_at) values (u, t, t + adventure.rare_wait(c));
      insert into adventure.explore (user_id, field) values (u, 0);
      insert into adventure.inventory (user_id, slot, tier, ilvl, rarity, roll) values (u, 0, 0, 1, 0, 100) returning id into n;
      perform adventure.item_calc(n);
      insert into adventure.equipment values (u, 0, n);
      perform adventure.recalc(u);
      born := true;
      fresh := adventure.new_code(u);
    end if;
    select last_seen into seen from adventure.profiles where user_id = u;
    update adventure.profiles set last_seen = t, is_anonymous = anon where user_id = u;
    perform adventure.visit(u, action, seen, t);
    hunt := adventure.hunt_settle(u, case when jsonb_typeof(payload->'hunted') = 'object' then payload->'hunted' end);
    if action = 'code_new' then fresh := adventure.new_code(u, au); end if;
    r := case when action = 'code_new' then '{}' when action = 'boot' then jsonb_build_object('bag', adventure.bag_json(u), 'born', born) else adventure.act(u, action, payload) end;
    if jsonb_array_length(hunt->'items') > 0 and not r ? 'bag' then r := r || jsonb_build_object('bag', adventure.bag_json(u)); end if;
    if r ? 'items' and not r ? 'bag' then r := r || jsonb_build_object('bag', adventure.bag_json(u)); end if;
    r := jsonb_build_object('ok', true, 'data', r, 'hunt', hunt, 'got', adventure.achieve(u));
    r := r || jsonb_build_object('me', adventure.char_json(u), 'now', extract(epoch from t)::bigint);
    insert into adventure.request_log (user_id, request_id, response, at) values (u, req, r, t); -- 복구 코드는 기록에 남기지 않는다
    if random() < 0.05 then
      delete from adventure.request_log where user_id = u and at < t - interval '1 hour';
      delete from adventure.battle_logs where user_id = u and started_at < t - interval '14 days';
      delete from adventure.daily_missions where user_id = u and day < adventure.game_day(t) - 8;
    end if;
    return case when fresh is null then r else jsonb_set(r, '{data,code}', to_jsonb(fresh)) end;
  exception
    when sqlstate 'P0999' then return jsonb_build_object('ok', false, 'error', sqlerrm);
    when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format or invalid_parameter_value or cannot_coerce then return '{"ok":false,"error":"bad_request"}';
  end;
end $$;

-- 권한: 안쪽 함수는 아무도 못 부르고, 문은 로그인(익명 포함)한 사람만
revoke all on all functions in schema adventure from public;
revoke all on function public.adv_call(text, uuid, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema adventure from anon';
    execute 'revoke all on all functions in schema adventure from anon, authenticated';
    execute 'revoke all on function public.adv_call(text, uuid, jsonb) from anon';
    execute 'grant execute on function public.adv_call(text, uuid, jsonb) to authenticated';
    -- 자기 것 읽기만 허용 (스키마가 API 에 열려 있지 않아 실제로는 이중 잠금이다)
    execute 'grant usage on schema adventure to authenticated';
    execute 'revoke all on all tables in schema adventure from anon, authenticated';
    execute 'grant select on all tables in schema adventure to authenticated';
    execute 'revoke select on adventure.config from authenticated';
  end if;
end $$;
