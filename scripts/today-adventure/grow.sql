-- 오늘의 모험가 — 레벨 11부터의 긴 성장: 복구 코드 · 대장간 · 특성 · 펫 · 연구 · 무한의 탑 · 새 순위 · 운영자 통계 · 사본
-- schema.sql 다음에 올린다. 여러 번 실행해도 안전하다. 값은 모두 balance.js 의 grow 에 있다.

set check_function_bodies = off;

-- ───────────────────────── 능력 합치기 ─────────────────────────
-- 장비를 뺀 몫: 특성 + 도감 + 연구 + 펫 + 유물
create or replace function adventure.boost_base(c jsonb, ch adventure.characters) returns jsonb language sql stable as $$
  with g as (select c->'grow' j), tr as (select (o - 1)::int i, v::int v from jsonb_array_elements_text(ch.traits->coalesce(ch.job, 0)::text) with ordinality x(v, o) where v::int > 0),
  kv as (
    select nd->>0 k, (nd->>1)::int * case when tr.i % 4 = 3 then 1 else tr.v end v from g, tr, lateral (select case when tr.i % 4 = 3 then b->'key' else b->'nodes'->(tr.i % 4) end nd from (select g.j->'trait'->'jobs'->coalesce(ch.job, 0)->(tr.i / 4) b) q) z
    union all select key, value::int * (select count(*)::int from jsonb_array_elements_text(g.j->'codex'->'at') a where a::int <= (select count(*) from adventure.codex where user_id = ch.user_id)) from g, jsonb_each_text(g.j->'codex'->'x')
    union all select g.j->'research'->'list'->(o - 1)::int->>'k', (g.j->'research'->'list'->(o - 1)::int->>'v')::int * n from g, unnest(ch.research) with ordinality r(n, o)
    union all select p->>'k', (p->>'a')::int + (p->>'b')::int * t.level / 10 from g, adventure.pets t, lateral (select g.j->'pet'->'list'->t.pet p) q where t.user_id = ch.user_id and t.pet = ch.pet
    union all select r->>'k', (r->>'a')::int + (r->>'b')::int * t.lv from g, adventure.relics t, lateral (select g.j->'relic'->'list'->t.relic r) q where t.user_id = ch.user_id and t.worn
    union all select 'hpp', (g.j->'pet'->>'dex')::int * (select count(*)::int from adventure.pets where user_id = ch.user_id) from g)
  select coalesce(jsonb_object_agg(k, v), '{}') from (select k, sum(v) v from kv where v <> 0 group by k) s $$;
-- 여기에 장비 옵션 · 세트 · 보스 전용 능력을 더한다. swap: 이 장비를 대신 꼈다면
create or replace function adventure.gear_ext(c jsonb, u uuid, swap bigint, base jsonb) returns jsonb language sql stable as $$
  with i as (select x.* from adventure.inventory x where x.user_id = u and (x.id = swap or x.id in (select e.item_id from adventure.equipment e where e.user_id = u and (swap is null or e.slot <> (select s.slot from adventure.inventory s where s.id = swap))))),
  kv as (
    select key k, value::int v from jsonb_each_text(base)
    union all select o->>0, (o->>1)::int from i, jsonb_array_elements(i.opts) o
    union all select key, value::int from i, jsonb_each_text(c->'grow'->'uniques'->i.uniq->'x') where i.uniq is not null
    union all select f.key, f.value::int from (select set_id, count(*) n from i where set_id is not null group by set_id) s, lateral jsonb_each(c->'grow'->'sets'->s.set_id->'fx') t(need, fx), lateral jsonb_each_text(t.fx) f where t.need::int <= s.n)
  select coalesce(jsonb_object_agg(k, v), '{}') from (select k, sum(v) v from kv group by k) s $$;
create or replace function adventure.boost_cap(c jsonb, x jsonb) returns jsonb language sql stable as $$
  select coalesce(jsonb_object_agg(key, least(value::int, coalesce((c->'grow'->'cap'->>key)::int, value::int))), '{}') from jsonb_each_text(x) $$;
create or replace function adventure.boost(c jsonb, ch adventure.characters) returns jsonb language sql stable as $$
  select case when ch.level < (c->'grow'->'open'->>'forge')::int then '{}' else adventure.boost_cap(c, adventure.gear_ext(c, ch.user_id, null, adventure.boost_base(c, ch))) end $$;
create or replace function adventure.run_stats(c jsonb, ch adventure.characters) returns jsonb language sql stable as $$
  select jsonb_build_object('atk', ch.atk, 'def', ch.def, 'hp', ch.hp, 'crit', ch.crit, 'aspd', ch.aspd, 'job', coalesce(ch.job, 0),
    'pot', jsonb_build_array(least(ch.potions[1], (c->'shop'->>'perRun')::int), least(ch.potions[2], (c->'shop'->>'perRun')::int))) || case when ch.ext = '{}' then '{}' else jsonb_build_object('x', ch.ext) end $$;

-- ───────────────────────── 도우미 ─────────────────────────
create or replace function adventure.need(c jsonb, ch adventure.characters, what text) returns void language plpgsql as $$
begin perform adventure.fail_if(ch.level < (c->'grow'->'open'->>what)::int, 'locked'); end $$;
-- 재료 · 골드 내기: 모자라면 아무것도 안 바뀐다
create or replace function adventure.pay(u uuid, m int[], g bigint) returns void language plpgsql as $$
declare h record;
begin
  select mats, gold into h from adventure.characters where user_id = u;
  perform adventure.fail_if(h.gold < g, 'no_gold');
  perform adventure.fail_if((select bool_or(h.mats[i] < m[i]) from generate_series(1, 5) i), 'no_mats');
  update adventure.characters set gold = gold - g, mats = (select array_agg(mats[i] - m[i] order by i) from generate_series(1, 5) i) where user_id = u;
  perform adventure.tally(u, 'gold_out', g);
end $$;
create or replace function adventure.add_mats(u uuid, m int[]) returns jsonb language plpgsql as $$
begin
  update adventure.characters set mats = (select array_agg(mats[i] + m[i] order by i) from generate_series(1, 5) i) where user_id = u;
  return to_jsonb(m);
end $$;
create or replace function adventure.gift_mats(u uuid, c jsonb, ch adventure.characters, m jsonb, n int) returns jsonb language plpgsql as $$
begin
  if ch.level < (c->'grow'->'open'->>'forge')::int then return '{}'; end if;
  return jsonb_build_object('mats', adventure.add_mats(u, (select array_agg(v::int * n order by o) from jsonb_array_elements_text(m) with ordinality x(v, o))));
end $$;
create or replace function adventure.kill_gold(c jsonb, lv int, n int) returns bigint language sql stable as $$ select (adventure.level_mob(c, lv)->>'gold')::bigint * n $$;
create or replace function adventure.bag_n(u uuid) returns int language sql stable as $$
  select count(*)::int from adventure.inventory i where i.user_id = u and not exists (select 1 from adventure.equipment e where e.item_id = i.id) $$;
-- 오늘의 축복 지역: 내가 갈 수 있는 지역이 날마다 돌아간다
create or replace function adventure.bless(c jsonb, ch adventure.characters, d date) returns int language sql stable as $$
  select (d - date '2026-01-01') % (select count(*)::int from jsonb_array_elements(c->'zones') with ordinality w(z, o) where adventure.zone_open(c, ch, z, (o - 1)::int)) $$;

-- ───────────────────────── 장비 옵션 · 도감 ─────────────────────────
create or replace function adventure.roll_opts(c jsonb, sl int, r int, lv int, keep jsonb) returns jsonb language sql volatile as $$
  select keep || coalesce((select jsonb_agg(jsonb_build_array(k, v)) from (
    select key k, greatest(1, round(((value->'v'->>0)::int + random() * ((value->'v'->>1)::int - (value->'v'->>0)::int)) * (50 + lv) / 100))::int v
    from jsonb_each(c->'grow'->'opts') where value->'slots' @> to_jsonb(sl) and not exists (select 1 from jsonb_array_elements(keep) q where q->>0 = key)
    order by random() limit greatest(0, (c->'grow'->'optN'->>r)::int - jsonb_array_length(keep))) z), '[]') $$;
create or replace function adventure.codex_keys(i adventure.inventory) returns int[] language sql immutable as $$
  select array_remove(array[i.tier * 100 + i.slot * 10 + i.rarity, 800 + i.set_id * 10 + i.slot, 900 + i.uniq], null) $$;
-- 도감에 적는다. 전설 이상 · 보스 전용을 이 세상에서 처음 찾았으면 명예의 전당에도
create or replace function adventure.found(u uuid, i adventure.inventory, nm text, jb int, src text) returns jsonb language plpgsql as $$
declare k int; n int; fresh boolean := false; one boolean := false;
begin
  foreach k in array adventure.codex_keys(i) loop
    insert into adventure.codex as x (user_id, key, first_at) values (u, k, adventure.clock()) on conflict (user_id, key) do update set n = x.n + 1 returning x.n into n;
    if n = 1 then
      fresh := true;
      if adventure.cfg()->'grow'->'codex'->'at' @> to_jsonb((select count(*) from adventure.codex where user_id = u)) then perform adventure.recalc(u); end if;
    end if;
    if i.rarity >= 4 or k >= 900 then
      insert into adventure.firsts (key, user_id, name, job, src, at) values (k, u, nm, jb, src, adventure.clock()) on conflict do nothing;
      one := one or found;
    end if;
  end loop;
  return jsonb_strip_nulls(jsonb_build_object('new', case when fresh then true end, 'first', case when one then true end));
end $$;
create or replace function adventure.codex_json(u uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('mobs', coalesce((select jsonb_object_agg(m.key, m.value) from adventure.explore e, jsonb_each(e.by_mob) m where e.user_id = u), '{}'),
    'boss', (select jsonb_object_agg(dungeon, coalesce(boss, 0)) from adventure.dungeon_records where user_id = u), 'have', coalesce((select jsonb_object_agg(key, n) from adventure.codex where user_id = u), '{}'), 'firsts', coalesce((select jsonb_agg(key) from adventure.firsts where user_id = u), '[]')) $$;
create or replace function adventure.hall_json() returns jsonb language sql stable as $$
  select jsonb_build_object(
    'firsts', coalesce((select jsonb_agg(jsonb_build_object('key', q.key, 'name', q.name, 'job', q.job, 'src', q.src, 'at', extract(epoch from q.at)::bigint) order by q.at desc) from (select * from adventure.firsts order by at desc limit 40) q), '[]'),
    'champs', coalesce((select jsonb_agg(jsonb_build_object('season', s.season_id, 'kind', s.kind, 'name', s.name, 'level', s.level, 'score', s.score) order by s.season_id desc, s.kind) from adventure.leaderboard_snapshots s where s.rank = 1 and s.kind in ('weekly', 'tower', 'boss') and s.season_id >= (adventure.season_of(adventure.clock())).id - 56), '[]')) $$;

-- ───────────────────────── 사냥 · 던전 재료 ─────────────────────────
create or replace function adventure.pet_gain(u uuid, p int, x int) returns void language plpgsql as $$
declare t adventure.pets; g jsonb := adventure.cfg()->'grow'->'pet'; was int; need int;
begin
  select * into t from adventure.pets where user_id = u and pet = p;
  if t.pet is null or x <= 0 then return; end if;
  was := t.level; t.xp := t.xp + x;
  loop
    if t.level >= (g->>'lv')::int * (t.evo + 1) then t.xp := 0; exit; end if;
    need := (g->'need'->>0)::int + (g->'need'->>1)::int * t.level;
    exit when t.xp < need;
    t.xp := t.xp - need; t.level := t.level + 1;
  end loop;
  update adventure.pets set level = t.level, xp = t.xp where user_id = u and pet = p;
  if t.level > was then perform adventure.recalc(u); end if;
end $$;
create or replace function adventure.hunt_mats(u uuid, c jsonb, zone int, k bigint, blessed int) returns jsonb language plpgsql as $$
declare g jsonb := c->'grow'; m int[]; p record; per int := (g->'pet'->>'killXp')::int;
begin
  select pet, pet_kills, 1000 + adventure.ex(ext, 'mat') mat into p from adventure.characters where user_id = u;
  select array_agg((floor(e) + (random() < e - floor(e))::int)::int order by o) into m
    from (select o, k * v::numeric * p.mat / 1000 * case when blessed = 1 then (g->'bless'->>'mats')::int else 1 end / 10000 e from jsonb_array_elements_text(g->'hunt'->zone) with ordinality x(v, o)) q;
  if p.pet is not null then
    update adventure.characters set pet_kills = (p.pet_kills + k) % per where user_id = u;
    perform adventure.pet_gain(u, p.pet, least(100000, (p.pet_kills + k) / per)::int);
  end if;
  return adventure.add_mats(u, m);
end $$;
-- 유물: 처음이면 새로, 또 얻으면 단계가 오르고, 다 오른 것은 별빛 정수로. p_id 가 없으면 숨겨진 곳 것을 뺀 가운데 하나
create or replace function adventure.give_relic(u uuid, c jsonb, ch adventure.characters, p_id int) returns jsonb language plpgsql as $$
declare g jsonb := c->'grow'->'relic'; k int := coalesce(p_id, floor(random() * (g->>'pool')::int)::int); was int; more jsonb := '{}';
begin
  if ch.level < (c->'grow'->'open'->>'relic')::int then return '{}'; end if;
  select lv into was from adventure.relics where user_id = u and relic = k;
  if was >= (g->>'lv')::int then perform adventure.add_mats(u, array[0, 0, (g->>'spare')::int, 0, 0]); more := jsonb_build_object('spare', (g->>'spare')::int);
  else
    insert into adventure.relics as r (user_id, relic, at) values (u, k, adventure.clock()) on conflict (user_id, relic) do update set lv = r.lv + 1;
    perform adventure.recalc(u);
  end if;
  return jsonb_build_object('relic', jsonb_build_object('id', k, 'lv', least(coalesce(was, 0) + 1, (g->>'lv')::int), 'new', was is null) || more);
end $$;
-- 던전 층의 전리품 (레벨 11 이상). 보스 층은 보스마다 다른 표를 쓴다
create or replace function adventure.floor_loot(u uuid, c jsonb, ch adventure.characters, b adventure.battle_logs, fl jsonb, first boolean) returns jsonb language plpgsql as $$
declare g jsonb := c->'grow'; k jsonb := g->'boss'; items jsonb := '[]'; r int; q int; n int; lv int := (fl->>'lv')::int;
begin
  if b.floor = 10 then
    if first or random() * 100 < (k->>'itemPct')::int then
      r := adventure.pick_rarity(k->'drop'->b.dungeon);
      if first then r := greatest(r, (c->'drop'->'firstBossMin'->>b.dungeon)::int); end if;
      q := floor(random() * 100);
      if q < (k->>'uniq')::int then n := (g->'bossUniq'->>b.dungeon)::int; items := items || adventure.give_item(u, b.dungeon, greatest(lv, 12), greatest(r, 3), 'boss', (g->'uniques'->n->>'slot')::int, null, n);
      else items := items || adventure.give_item(u, b.dungeon, greatest(lv, 12), r, 'boss', null, case when r >= 2 and q < (k->>'uniq')::int + (k->>'set')::int then b.dungeon end); end if;
    end if;
    return jsonb_build_object('items', items) || adventure.gift_mats(u, c, ch, k->'mats'->b.dungeon, 1)
      || case when b.dungeon >= (g->'relic'->>'bossFrom')::int and (first or random() * 100 < (g->'relic'->>'boss')::int) then adventure.give_relic(u, c, ch, null) else '{}' end;
  end if;
  if first or random() * 100 < (c->'dungeon'->>'repeatDropPct')::int then items := items || adventure.give_item(u, b.dungeon, lv, adventure.pick_rarity(c->'drop'->'floor'), 'floor'); end if;
  return jsonb_build_object('items', items) || adventure.gift_mats(u, c, ch, g->'floorMats', 1);
end $$;

-- ───────────────────────── 무한의 탑 ─────────────────────────
-- n층의 적: 레벨 (lv + n). 층이 같으면 언제나 같은 적이 나온다
create or replace function adventure.tower_mob(c jsonb, n int, p int, boss int default null) returns jsonb language sql stable as $$
  with s as (select (c->'grow'->'tower'->>'lv')::int + n lv, c->'grow'->'tower' w),
  k as (select o - 1 id, q from jsonb_array_elements(c->'mobs') with ordinality x(q, o), s where (q->>'lv')::int <= s.lv + 1 and not q ? 'kind'),
  m as (select id, q from (select *, row_number() over (order by (q->>'lv')::int desc) r from k) z where r = 1 + (n * 7 + p * 3) % least(8, (select count(*) from k)))
  select jsonb_strip_nulls(jsonb_build_object('p', case when boss is null then m.q->'p' else c->'bosses'->boss->'p' end, 'm', case when boss is null then m.id else (c->>'bossId')::int + boss end, 'boss', case when boss is not null then 1 end,
    'hp', floor((20 + 8 * s.lv + 0.42 * s.lv * s.lv) * ((w->'hp'->>0)::int + (w->'hp'->>1)::int * n) / 100 * case when boss is null then 1 else (w->>'bossHp')::int / 2.0 end)::int,
    'atk', floor((4 + 3.6 * s.lv) * ((w->'atk'->>0)::int + (w->'atk'->>1)::int * n / 10.0) / 100 * case when boss is null then 1 else 1.3 end)::int,
    'def', floor((1 + 2 * s.lv) * case when boss is null then 1 else 1.15 end)::int, 'spd', case when boss is null then (m.q->>'spd')::int else 60 end)) from s, m $$;
create or replace function adventure.tower_floor(c jsonb, n int) returns jsonb language sql stable as $$
  select jsonb_build_object('d', 10, 'f', n, 'lv', (c->'grow'->'tower'->>'lv')::int + n, 'waves', case when n % 5 = 0
    then jsonb_build_array(jsonb_build_array(adventure.tower_mob(c, n, 0), adventure.tower_mob(c, n, 1)), jsonb_build_array(adventure.tower_mob(c, n, 0, (n / 5 - 1) % case when n > 50 then jsonb_array_length(c->'bosses') else 5 end)))
    else jsonb_build_array(jsonb_build_array(adventure.tower_mob(c, n, 0), adventure.tower_mob(c, n, 1)), jsonb_build_array(adventure.tower_mob(c, n, 1), adventure.tower_mob(c, n, 2), adventure.tower_mob(c, n, 3))) end) $$;
create or replace function adventure.tower_win(u uuid, c jsonb, ch adventure.characters, b adventure.battle_logs, fl jsonb, tk int) returns jsonb language plpgsql as $$
declare w jsonb := c->'grow'->'tower'; r adventure.tower_records; t timestamptz := adventure.clock(); wk date := (adventure.season_of(adventure.clock())).id; first boolean; x bigint; g bigint; n int; items jsonb := '[]'; lv int := (fl->>'lv')::int; pc int; m int[]; q int;
begin
  select * into r from adventure.tower_records where user_id = u for update;
  first := b.floor > r.best; pc := case when first then 100 else (w->>'repeatPct')::int end;
  x := floor((5 + 1.8 * lv + 0.05 * lv * lv) * (w->>'xpKills')::int * pc / 100); g := floor((3 + 0.7 * lv) * (w->>'goldKills')::int * pc / 100);
  update adventure.tower_records set best = greatest(best, b.floor), best_at = case when first then t else best_at end,
    week_at = case when week is distinct from wk or b.floor > week_best then t else week_at end, week_best = case when week is distinct from wk then b.floor else greatest(week_best, b.floor) end, week = wk,
    used = case when first then greatest(0, used - 1) else used end where user_id = u;
  n := adventure.gain(u, x, g);
  perform adventure.mission(u, 'win', 1); perform adventure.tally(u, 'win', 1);
  m := array[0, case when b.floor % 5 = 0 then 2 else 0 end, (random() * 100 < (w->>'essence')::int * case when b.floor % 5 = 0 then 2 else 1 end)::int, (w->'note'->>0)::int + b.floor / (w->'note'->>1)::int, 0];
  if b.floor % 5 = 0 then
    perform adventure.mission(u, 'boss', 1);
    if first or random() * 100 < (c->'dungeon'->>'repeatDropPct')::int then
      select (z->>'zone')::int into q from adventure.level_mob(c, lv) z;
      items := items || adventure.give_item(u, q, least(lv, ch.level + 3), adventure.pick_rarity(w->'drop'), 'tower');
    end if;
  end if;
  return jsonb_build_object('win', true, 'result', 1, 'ticks', tk, 'first', first, 'xp', x, 'gold', g, 'up', n, 'items', items, 'mats', adventure.add_mats(u, m));
end $$;

-- ───────────────────────── 오늘의 특별 탐험 · 주간 지역 보스 ─────────────────────────
-- 전투 번호: 11 특별 탐험 (층 = 주제 + 1) · 12 주간 보스 (층 = 보스 + 1). 적은 도전하는 사람의 레벨에 맞춘다
create or replace function adventure.special_foe(c jsonb, lv int, p int, hp int, atk int, more jsonb default '{}') returns jsonb language sql stable as $$
  with w as (select c->'grow'->'special' s), k as (select o - 1 id, q from jsonb_array_elements(c->'mobs') with ordinality x(q, o) where (q->>'lv')::int <= lv + 1 and not q ? 'kind'),
  m as (select id, q from (select *, row_number() over (order by (q->>'lv')::int desc, id) r from k) z where r = 1 + p % least(8, (select count(*) from k)))
  select jsonb_strip_nulls(jsonb_build_object('m', m.id, 'p', m.q->'p', 'spd', (m.q->>'spd')::int, 'def', (1 + 2 * lv),
    'hp', floor((20 + 8 * lv + 0.42 * lv * lv) * ((s->'hp'->>0)::int + (s->'hp'->>1)::int * lv / 10.0) / 100 * hp / 100)::int,
    'atk', floor((4 + 3.6 * lv) * ((s->'atk'->>0)::int + (s->'atk'->>1)::int * lv / 10.0) / 100 * atk / 100)::int)) || more from w, m $$;
create or replace function adventure.special_floor(c jsonb, kind int, f int, lv int) returns jsonb language plpgsql stable as $$
declare s jsonb := c->'grow'->'special'; e int := (s->>'eliteHp')::int; b jsonb; el int[];
begin
  if kind = 12 then
    b := jsonb_build_object('m', (c->>'bossId')::int + f - 1, 'boss', 1, 'spd', 60, 'p', '{"ph":1}'::jsonb || coalesce(c->'bosses'->(f - 1)->'p', '{}'));
    return jsonb_build_object('waves', jsonb_build_array(jsonb_build_array(adventure.special_foe(c, lv, 0, (s->>'bossHp')::int * 100, (s->>'bossAtk')::int, b), adventure.special_foe(c, lv, 1, 80, 90, '{"wait":1}'), adventure.special_foe(c, lv, 3, 80, 90, '{"wait":2}'))));
  end if;
  if f = 1 then
    return jsonb_build_object('waves', (select jsonb_agg((select jsonb_agg(adventure.special_foe(c, lv, w * 3 + i, 75, 85)) from generate_series(0, 2) i) order by w) from generate_series(0, 2) w));
  end if;
  -- 내 레벨까지의 정예 가운데 가장 가까운 둘
  select array_agg(id order by l desc) into el from (select (o - 1)::int id, (q->>'lv')::int l from jsonb_array_elements(c->'mobs') with ordinality x(q, o) where q->>'kind' = '1' and (q->>'lv')::int <= greatest(lv, 6) order by 2 desc limit 2) z;
  if f = 2 then
    return jsonb_build_object('waves', jsonb_build_array(jsonb_build_array(adventure.special_foe(c, lv, 0, 90, 95), adventure.special_foe(c, lv, 2, 90, 95)),
      jsonb_build_array(adventure.special_foe(c, lv, 0, e, 110, jsonb_build_object('m', el[2], 'p', '{"rush":3}'::jsonb))), jsonb_build_array(adventure.special_foe(c, lv, 0, e * 12 / 10, 120, jsonb_build_object('m', el[1], 'p', '{"rush":3,"guard":1}'::jsonb)))));
  end if;
  return jsonb_build_object('waves', jsonb_build_array(jsonb_build_array(adventure.special_foe(c, lv, 1, 100, 100), adventure.special_foe(c, lv, 4, 100, 100)),
    jsonb_build_array(adventure.special_foe(c, lv, 0, e, 110, jsonb_build_object('m', el[1], 'p', '{"guard":1}'::jsonb)), adventure.special_foe(c, lv, 5, 90, 90))));
end $$;
-- 고대 유적의 문양: 되풀이되는 규칙의 다음 문양을 고른다. 답은 화면에 보내지 않는다
create or replace function adventure.puzzle(u uuid, d date) returns int[] language sql immutable as $$
  select case h % 3 when 0 then array[a, b, a, b, a, b] when 1 then array[a, b, x, a, b, x] else array[a, a, b, a, a, b] end
  from (select h, (h / 7 % 4)::int a, ((h / 7 % 4) + 1 + h / 31 % 3)::int % 4 b, ((h / 7 % 4) + 1 + (h / 31 + 1) % 3)::int % 4 x from (select hashtext(u::text || d)::bigint & 1073741823 h) q) z $$;
create or replace function adventure.special_json(c jsonb, u uuid, d date, wk date) returns jsonb language sql stable as $$
  with k as (select (d - date '2026-01-01') % 3 n)
  select jsonb_build_object('kind', k.n, 'puzzle', case when k.n = 2 then to_jsonb((adventure.puzzle(u, d))[1:5]) end, 'boss', (wk - date '2026-01-05') / 7 % jsonb_array_length(c->'bosses'),
    'left', (c->'grow'->'special'->>'tries')::int - coalesce((select used from adventure.special_records where user_id = u and kind = 'day' and period = d), 0), 'won', exists (select 1 from adventure.special_records where user_id = u and kind = 'day' and period = d and won > 0),
    'wLeft', (c->'grow'->'special'->'week'->>'tries')::int - coalesce((select used from adventure.special_records where user_id = u and kind = 'week' and period = wk), 0), 'wWon', exists (select 1 from adventure.special_records where user_id = u and kind = 'week' and period = wk and won > 0)) from k $$;
create or replace function adventure.special_win(u uuid, c jsonb, ch adventure.characters, b adventure.battle_logs, tk int) returns jsonb language plpgsql as $$
declare s jsonb := c->'grow'->'special'; wk boolean := b.dungeon = 12; w jsonb := case when b.dungeon = 12 then s->'week' else s end; m jsonb := adventure.level_mob(c, ch.level); n int; x bigint; g bigint;
begin
  perform adventure.mission(u, 'win', 1); perform adventure.tally(u, 'win', 1);
  if wk then perform adventure.mission(u, 'boss', 1); end if;
  update adventure.special_records set won = won + 1, total = total + 1 where user_id = u and won = 0 and kind = case when wk then 'week' else 'day' end
    and period = case when wk then (adventure.season_of(b.started_at)).id else adventure.game_day(b.started_at) end;
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('win', true, 'result', 1, 'ticks', tk, 'first', false, 'xp', 0, 'gold', 0, 'up', 0, 'items', '[]'::jsonb); end if;
  x := (w->>'xpKills')::bigint * (m->>'xp')::int; g := (w->>'goldKills')::bigint * (m->>'gold')::int;
  return jsonb_build_object('win', true, 'result', 1, 'ticks', tk, 'first', true, 'xp', x, 'gold', g, 'up', adventure.gain(u, x, g),
    'items', jsonb_build_array(adventure.give_item(u, (m->>'zone')::int, ch.level, greatest(2, adventure.pick_rarity(c->'drop'->'boss')), 'special')))
    || adventure.gift_mats(u, c, ch, w->'mats', 1) || case when wk or random() * 100 < (c->'grow'->'relic'->>'special')::int then adventure.give_relic(u, c, ch, null) else '{}' end;
end $$;

-- ───────────────────────── 함께 보스 순위 보상 · 새 순위 ─────────────────────────
-- 어제 순위 (아직 안 받았을 때만)
create or replace function adventure.raid_rank(c jsonb, u uuid, d date) returns jsonb language sql stable as $$
  select jsonb_build_object('day', d - 1, 'rank', q.rk, 'mats', (select x->1 from jsonb_array_elements(c->'grow'->'raid'->'ranks') with ordinality w(x, o) where (x->>0)::int = 0 or q.rk <= (x->>0)::int order by o limit 1))
  from (select 1 + (select count(*) from adventure.raid_hits o where o.day = h.day and (o.pts > h.pts or (o.pts = h.pts and (o.at, o.user_id) < (h.at, h.user_id)))) rk from adventure.raid_hits h where h.day = d - 1 and h.user_id = u and h.pts > 0) q
  where not exists (select 1 from adventure.reward_claims where user_id = u and claim = 'raidrank:' || (d - 1))
    and (select level from adventure.characters where user_id = u) >= (c->'grow'->'open'->>'forge')::int $$;
create or replace function adventure.rank_src(kind text, wk date) returns table (uid uuid, score bigint, at timestamptz) language sql stable as $$
  select user_id, week_best::bigint, week_at from adventure.tower_records where kind = 'tower' and week = wk and week_best > 0
  union all select user_id, sum(dmg)::bigint, max(h.at) from adventure.raid_hits h where kind = 'boss' and day between wk and wk + 6 and dmg > 0 group by user_id
  union all select user_id, count(*), max(first_at) from adventure.codex where kind = 'codex' group by user_id
  union all select user_id, power::bigint, power_at from adventure.characters where kind ~ '^job[0-4]$' and coalesce(job, 0) = substr(kind, 4)::int $$;
create or replace function adventure.rank_more(u uuid, kind text, off int) returns jsonb language plpgsql stable as $$
declare wk date := (adventure.season_of(adventure.clock())).id; r jsonb;
begin
  perform adventure.fail_if(kind is null or kind !~ '^(tower|boss|codex|job[0-4])$', 'bad_request');
  with s as (select q.*, row_number() over (order by q.score desc, q.at, q.uid) o from adventure.rank_src(kind, wk) q), m as (select * from s where uid = u)
  select jsonb_build_object('kind', kind, 'off', off,
    'rows', coalesce((select jsonb_agg(jsonb_build_array(f.public_id, k.name, k.level, k.power, z.score, k.title, k.frame) order by z.o) from (select * from s where o > off order by o limit 25) z join adventure.characters k on k.user_id = z.uid join adventure.profiles f on f.user_id = z.uid), '[]'),
    'me', jsonb_build_object('rank', (select o from m), 'score', coalesce((select score from m), 0), 'total', (select count(*) from s), 'next', (select s.score from s, m where s.o = m.o - 1))) into r;
  return r;
end $$;
-- 주간 마감: 탑 · 보스 피해 순위도 남기고 1위에게 칭호
create or replace function adventure.season_more(wk date) returns void language plpgsql as $$
declare k text;
begin
  foreach k in array array['tower', 'boss'] loop
    insert into adventure.leaderboard_snapshots select wk, k, row_number() over (order by q.score desc, q.at, q.uid), q.uid, h.name, h.level, h.power, q.score from adventure.rank_src(k, wk) q join adventure.characters h on h.user_id = q.uid order by q.score desc, q.at, q.uid limit 100 on conflict do nothing;
    insert into adventure.cosmetics (user_id, kind, code) select user_id, 'title', adventure.cfg()->'grow'->'titles'->>k from adventure.leaderboard_snapshots s where s.season_id = wk and s.kind = k and s.rank = 1 on conflict do nothing;
  end loop;
end $$;

-- ───────────────────────── 화면에 보낼 모양 ─────────────────────────
create or replace function adventure.grow_json(c jsonb, ch adventure.characters, d date, wk date) returns jsonb language sql stable as $$
  select case when ch.level < (c->'grow'->'open'->>'forge')::int then '{}' else jsonb_build_object('ext', ch.ext, 'mats', to_jsonb(ch.mats), 'traits', coalesce(ch.traits->coalesce(ch.job, 0)::text, '[0,0,0,0,0,0,0,0,0,0,0,0]'), 'research', to_jsonb(ch.research), 'pet', ch.pet,
    'pets', coalesce((select jsonb_agg(jsonb_build_array(pet, level, xp, evo, dup) order by pet) from adventure.pets where user_id = ch.user_id), '[]'), 'bless', adventure.bless(c, ch, d),
    'codex', (select count(*) from adventure.codex where user_id = ch.user_id),
    'tower', coalesce((select jsonb_build_object('best', best, 'week', case when week = wk then week_best else 0 end, 'left', (c->'grow'->'tower'->>'tries')::int - case when day = d then used else 0 end) from adventure.tower_records where user_id = ch.user_id), jsonb_build_object('best', 0, 'week', 0, 'left', (c->'grow'->'tower'->>'tries')::int)),
    'raidRank', adventure.raid_rank(c, ch.user_id, d), 'relics', coalesce((select jsonb_agg(jsonb_build_array(relic, lv, worn) order by relic) from adventure.relics where user_id = ch.user_id), '[]'),
    'secrets', coalesce((select jsonb_agg(substr(claim, 8)::int) from adventure.reward_claims where user_id = ch.user_id and claim like 'secret:%'), '[]'), 'special', adventure.special_json(c, ch.user_id, d, wk)) end $$;

-- ───────────────────────── 행동 (레벨 11부터) ─────────────────────────
create or replace function adventure.act2(u uuid, action text, p jsonb, c jsonb, ch adventure.characters, d date, t timestamptz) returns jsonb language plpgsql as $$
declare g jsonb := c->'grow'; it adventure.inventory; pt adventure.pets; tw adventure.tower_records; b adventure.battle_logs; i int; j int; n int; k int; z int; ids bigint[]; tr int[]; m int[]; q jsonb; fl jsonb; s text; fresh boolean;
begin
  case action
  -- 분해: 잠근 것 · 낀 것은 건드리지 않는다
  when 'salvage' then
    perform adventure.need(c, ch, 'forge');
    select array_agg(distinct x::bigint) into ids from jsonb_array_elements_text(p->'ids') x;
    perform adventure.fail_if(ids is null or cardinality(ids) > 100, 'bad_request');
    with gone as (delete from adventure.inventory v where v.user_id = u and v.id = any(ids) and not v.locked and not exists (select 1 from adventure.equipment e where e.item_id = v.id) returning v.rarity, v.trans)
      select count(*), array[coalesce(sum((g->'salvage'->rarity->>0)::int), 0), coalesce(sum((g->'salvage'->rarity->>1)::int), 0),
        coalesce(sum((g->'salvage'->rarity->>2)::int + coalesce((select sum(e::int) from jsonb_array_elements_text(g->'trans'->'essence') with ordinality y(e, o) where o <= trans), 0) * (g->>'refund')::int / 100), 0), 0, 0]::int[] into n, m from gone;
    perform adventure.fail_if(n = 0, 'no_item');
    perform adventure.tally(u, 'salvage', n);
    return jsonb_build_object('n', n, 'mats', adventure.add_mats(u, m), 'bag', adventure.bag_json(u));

  when 'lock' then
    perform adventure.need(c, ch, 'forge');
    update adventure.inventory set locked = coalesce((p->>'on')::boolean, false) where id = (p->>'id')::bigint and user_id = u returning * into it;
    perform adventure.fail_if(it.id is null, 'no_item');
    return jsonb_build_object('item', adventure.item_json(it), 'bag', adventure.bag_json(u));

  -- 옵션 다시 뽑기. keep = 그대로 둘 옵션 이름 하나
  when 'reroll' then
    perform adventure.need(c, ch, 'forge');
    select * into it from adventure.inventory where id = (p->>'id')::bigint and user_id = u for update;
    perform adventure.fail_if(it.id is null, 'no_item');
    perform adventure.fail_if((g->'optN'->>it.rarity)::int = 0, 'bad_request');
    q := coalesce((select jsonb_agg(o) from jsonb_array_elements(it.opts) o where o->>0 = p->>'keep'), '[]');
    perform adventure.fail_if(jsonb_array_length(q) > 0 and (g->'optN'->>it.rarity)::int < 2, 'bad_request');
    perform adventure.pay(u, array[0, (g->'reroll'->'crystal'->>it.rarity)::int * case when jsonb_array_length(q) > 0 then (g->'reroll'->>'lock')::int else 1 end, 0, 0, 0], adventure.kill_gold(c, it.ilvl, (g->'reroll'->>'goldKills')::int));
    update adventure.inventory set opts = adventure.roll_opts(c, it.slot, it.rarity, it.ilvl, q) where id = it.id returning * into it;
    perform adventure.recalc(u); perform adventure.tally(u, 'reroll', 1);
    return jsonb_build_object('item', adventure.item_json(it), 'bag', adventure.bag_json(u));

  -- 초월: +10 뒤에. 실패가 없다
  when 'trans' then
    perform adventure.need(c, ch, 'trans');
    select * into it from adventure.inventory where id = (p->>'id')::bigint and user_id = u for update;
    perform adventure.fail_if(it.id is null, 'no_item');
    perform adventure.fail_if(it.plus < (c->'item'->>'plusMax')::int, 'locked');
    perform adventure.fail_if(it.trans >= (g->'trans'->>'max')::int, 'max');
    perform adventure.pay(u, array[0, (g->'trans'->'crystal'->>it.trans)::int, (g->'trans'->'essence'->>it.trans)::int, 0, 0], adventure.kill_gold(c, it.ilvl, (g->'trans'->>'goldKills')::int) * (it.trans + 1));
    update adventure.inventory set trans = trans + 1 where id = it.id;
    perform adventure.item_calc(it.id); perform adventure.recalc(u); perform adventure.tally(u, 'trans', 1);
    select * into it from adventure.inventory where id = it.id;
    return jsonb_build_object('item', adventure.item_json(it), 'bag', adventure.bag_json(u));

  -- 세트 만들기: 고른 지역 세트의 고른 부위
  when 'craft' then
    perform adventure.need(c, ch, 'forge');
    z := (p->>'set')::int; i := (p->>'slot')::int;
    perform adventure.fail_if(z not between 0 and jsonb_array_length(g->'sets') - 1 or i not between 0 and 5, 'bad_request');
    perform adventure.fail_if(not adventure.zone_open(c, ch, c->'zones'->z, z), 'locked');
    perform adventure.fail_if(adventure.bag_n(u) >= (c->'item'->>'bagMax')::int, 'bag_full');
    perform adventure.pay(u, (select array_agg(v::int order by o) from jsonb_array_elements_text(g->'craft'->'mats') with ordinality x(v, o)), adventure.kill_gold(c, ch.level, (g->'craft'->>'goldKills')::int));
    perform adventure.tally(u, 'craft', 1);
    return jsonb_build_object('items', jsonb_build_array(adventure.give_item(u, z, ch.level, adventure.pick_rarity(g->'craft'->'drop'), 'craft', i, z)));

  -- 특성: 갈래 3 × 칸 4 (넷째가 핵심)
  when 'trait' then
    perform adventure.need(c, ch, 'trait');
    i := (p->>'i')::int; s := coalesce(ch.job, 0)::text;
    perform adventure.fail_if(i not between 0 and 11, 'bad_request');
    tr := coalesce((select array_agg(v::int order by o) from jsonb_array_elements_text(ch.traits->s) with ordinality x(v, o)), array_fill(0, array[12]));
    perform adventure.fail_if((select sum(v) from unnest(tr) v) >= (ch.level - 10) / 2, 'no_point');
    perform adventure.fail_if(tr[i+1] >= case when i % 4 = 3 then 1 else (g->'trait'->>'max')::int end, 'max');
    j := i / 4 * 4;
    perform adventure.fail_if(tr[j+1] + tr[j+2] + tr[j+3] < (g->'trait'->'need'->>(i % 4))::int, 'locked');
    tr[i+1] := tr[i+1] + 1;
    update adventure.characters set traits = traits || jsonb_build_object(s, to_jsonb(tr)) where user_id = u;
    perform adventure.recalc(u);
    return '{}';
  when 'trait_reset' then
    perform adventure.need(c, ch, 'trait');
    perform adventure.fail_if(not ch.traits ? coalesce(ch.job, 0)::text, 'bad_request');
    perform adventure.pay(u, '{0,0,0,0,0}', adventure.kill_gold(c, ch.level, (g->'trait'->>'resetKills')::int));
    update adventure.characters set traits = traits - coalesce(ch.job, 0)::text where user_id = u;
    perform adventure.recalc(u);
    return '{}';

  when 'research' then
    perform adventure.need(c, ch, 'research');
    i := (p->>'i')::int;
    perform adventure.fail_if(i not between 0 and 5, 'bad_request');
    n := ch.research[i+1];
    perform adventure.fail_if(n >= (g->'research'->>'max')::int, 'max');
    perform adventure.pay(u, array[0, 0, 0, (g->'research'->'note'->>0)::int + (g->'research'->'note'->>1)::int * n, 0], adventure.kill_gold(c, ch.level, (g->'research'->'goldKills'->>0)::int + (g->'research'->'goldKills'->>1)::int * n));
    update adventure.characters set research[i+1] = n + 1 where user_id = u;
    perform adventure.recalc(u); perform adventure.tally(u, 'research', 1);
    return '{}';

  -- 펫 알: 첫 번째는 그냥 준다
  when 'egg' then
    perform adventure.need(c, ch, 'pet');
    if exists (select 1 from adventure.pets where user_id = u) then perform adventure.pay(u, array[0, 0, 0, 0, (g->'pet'->>'egg')::int], 0); end if;
    n := adventure.pick_rarity(g->'pet'->'weight');
    select (o - 1)::int into k from jsonb_array_elements(g->'pet'->'list') with ordinality x(v, o) where (v->>'r')::int = n order by random() limit 1;
    insert into adventure.pets as x (user_id, pet) values (u, k) on conflict (user_id, pet) do update set dup = x.dup + 1 returning x.dup = 0 into fresh;
    if not fresh then perform adventure.pet_gain(u, k, (g->'pet'->>'dupXp')::int); end if;
    if ch.pet is null then update adventure.characters set pet = k where user_id = u; end if;
    perform adventure.recalc(u); perform adventure.tally(u, 'egg', 1);
    return jsonb_build_object('pet', k, 'new', fresh);
  when 'pet', 'feed', 'evolve' then
    perform adventure.need(c, ch, 'pet');
    k := (p->>'pet')::int;
    if action = 'pet' and k is null then update adventure.characters set pet = null where user_id = u; perform adventure.recalc(u); return '{}'; end if;
    select * into pt from adventure.pets where user_id = u and pet = k;
    perform adventure.fail_if(pt.pet is null, 'bad_request');
    if action = 'pet' then update adventure.characters set pet = k where user_id = u;
    elsif action = 'feed' then
      perform adventure.fail_if(pt.level >= (g->'pet'->>'lv')::int * (pt.evo + 1), 'max');
      perform adventure.pay(u, array[(g->'pet'->'feed'->>'dust')::int, 0, 0, 0, 0], adventure.kill_gold(c, ch.level, (g->'pet'->'feed'->>'goldKills')::int));
      perform adventure.pet_gain(u, k, (g->'pet'->'feed'->>'xp')::int);
    else
      perform adventure.fail_if(pt.evo >= 2, 'max');
      perform adventure.fail_if(pt.level < (g->'pet'->>'lv')::int * (pt.evo + 1) or pt.dup < (g->'pet'->'evolve'->pt.evo->>0)::int, 'locked');
      perform adventure.pay(u, array[0, 0, 0, 0, (g->'pet'->'evolve'->pt.evo->>1)::int], 0);
      update adventure.pets set evo = evo + 1, dup = dup - (g->'pet'->'evolve'->pt.evo->>0)::int where user_id = u and pet = k;
    end if;
    perform adventure.recalc(u);
    return '{}';

  when 'tower_enter' then
    perform adventure.need(c, ch, 'tower');
    n := (p->>'floor')::int;
    insert into adventure.tower_records (user_id, day) values (u, d) on conflict do nothing;
    update adventure.tower_records set day = d, used = 0 where user_id = u and day is distinct from d;
    select * into tw from adventure.tower_records where user_id = u;
    perform adventure.fail_if(n not between 1 and 500, 'bad_request');
    perform adventure.fail_if(n > tw.best + 1, 'locked');
    perform adventure.fail_if(tw.used >= (g->'tower'->>'tries')::int, 'no_entry');
    update adventure.tower_records set used = used + 1 where user_id = u;
    update adventure.battle_logs set status = 'abandoned', finished_at = t where user_id = u and status = 'open';
    insert into adventure.battle_logs (user_id, dungeon, floor, seed, stats, skills, started_at) values (u, 10, n, 1 + floor(random() * 2147483645), adventure.run_stats(c, ch), ch.skills, t) returning * into b;
    perform adventure.mission(u, 'dungeon', 1); perform adventure.tally(u, 'tower', 1);
    return jsonb_build_object('run', jsonb_build_object('id', b.id, 'seed', b.seed, 'stats', b.stats, 'skills', to_jsonb(b.skills), 'dungeon', 10, 'floor', n), 'field', adventure.tower_floor(c, n));

  -- 특별 탐험 · 주간 지역 보스. 유적의 날에는 문양을 맞혀야 들어간다 (틀려도 횟수는 그대로)
  when 'special_enter' then
    s := p->>'kind';
    perform adventure.fail_if(s is null or s not in ('day', 'week'), 'bad_request');
    perform adventure.need(c, ch, case s when 'day' then 'special' else 'weekly' end);
    q := adventure.special_json(c, u, d, (adventure.season_of(t)).id);
    if s = 'day' and (q->>'kind')::int = 2 and (q->>'left')::int > 0 then perform adventure.fail_if((p->>'answer')::int is distinct from (adventure.puzzle(u, d))[6], 'wrong'); end if;
    perform adventure.fail_if((q->>(case s when 'day' then 'left' else 'wLeft' end))::int <= 0, 'no_entry');
    insert into adventure.special_records as r (user_id, kind, period, used) values (u, s, case s when 'day' then d else (adventure.season_of(t)).id end, 1) on conflict (user_id, kind) do update
      set used = case when r.period = excluded.period then r.used + 1 else 1 end, won = case when r.period = excluded.period then r.won else 0 end, period = excluded.period;
    update adventure.battle_logs set status = 'abandoned', finished_at = t where user_id = u and status = 'open';
    insert into adventure.battle_logs (user_id, dungeon, floor, seed, stats, skills, started_at) values (u, case s when 'day' then 11 else 12 end, 1 + (q->>(case s when 'day' then 'kind' else 'boss' end))::int, 1 + floor(random() * 2147483645),
      adventure.run_stats(c, ch) || jsonb_build_object('lv', ch.level), ch.skills, t) returning * into b;
    perform adventure.mission(u, 'dungeon', 1); perform adventure.tally(u, 'dun', 1);
    return jsonb_build_object('run', jsonb_build_object('id', b.id, 'seed', b.seed, 'stats', b.stats, 'skills', to_jsonb(b.skills), 'dungeon', b.dungeon, 'floor', b.floor), 'field', adventure.special_floor(c, b.dungeon, b.floor, ch.level));

  -- 유물 끼우기 · 빼기
  when 'relic' then
    perform adventure.need(c, ch, 'relic');
    i := (p->>'relic')::int; fresh := coalesce((p->>'on')::boolean, false);
    perform adventure.fail_if(not exists (select 1 from adventure.relics where user_id = u and relic = i), 'bad_request');
    perform adventure.fail_if(fresh and (select count(*) from adventure.relics where user_id = u and worn and relic <> i) >= (g->'relic'->>'worn')::int, 'full');
    update adventure.relics set worn = fresh where user_id = u and relic = i;
    perform adventure.recalc(u);
    return '{}';

  -- 숨겨진 곳: 그 지역 사냥터 넷을 모두 충분히 탐험한 사람만, 한 번
  when 'secret' then
    i := (p->>'i')::int; q := c->'explore'->'secrets'->i;
    perform adventure.fail_if(i is null or i < 0 or q is null, 'bad_request');
    z := (q->>'zone')::int;
    perform adventure.fail_if((select count(*) from adventure.explore e where e.user_id = u and e.field / 4 = z and adventure.explore_pct(c, e) >= (c->'explore'->>'secretPct')::int) < 4, 'not_ready');
    insert into adventure.reward_claims (user_id, claim) values (u, 'secret:' || i) on conflict do nothing;
    get diagnostics n = row_count;
    perform adventure.fail_if(n = 0, 'already');
    insert into adventure.cosmetics (user_id, kind, code) values (u, 'title', q->>'title') on conflict do nothing;
    return jsonb_build_object('title', q->>'title') || adventure.gift_mats(u, c, ch, q->'mats', 1) || adventure.give_relic(u, c, ch, (q->>'relic')::int);

  when 'raid_rank' then
    q := adventure.raid_rank(c, u, d);
    perform adventure.fail_if(q is null, 'not_ready');
    insert into adventure.reward_claims (user_id, claim) values (u, 'raidrank:' || (q->>'day'));
    return q || adventure.gift_mats(u, c, ch, q->'mats', 1);
  else perform adventure.fail('bad_request');
  end case;
  return '{}';
end $$;

-- ───────────────────────── 복구 코드 ─────────────────────────
create or replace function adventure.code_hash(s text) returns text language sql immutable as $$ select encode(sha256(convert_to('adv:' || upper(regexp_replace(s, '[^a-zA-Z0-9]', '', 'g')), 'utf8')), 'hex') $$;
-- 32글자(헷갈리는 0 · O · 1 · I 없음) 가운데 16자 = 80비트. 새로 만들면 예전 코드와 그 코드로 이어진 다른 기기는 끊긴다
create or replace function adventure.new_code(u uuid, keep uuid default null) returns text language plpgsql as $$
declare h bytea := sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'utf8')); s text := '';
begin
  for i in 0..15 loop s := s || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(h, i) % 32, 1); end loop;
  update adventure.profiles set code_hash = adventure.code_hash(s), code_at = adventure.clock() where user_id = u;
  delete from adventure.links where user_id = u and auth_id is distinct from keep;
  return substr(s, 1, 4) || '-' || substr(s, 5, 4) || '-' || substr(s, 9, 4) || '-' || substr(s, 13, 4);
end $$;
-- au 기기의 로그인을 코드의 주인 캐릭터에 잇는다. 이 기기에 다른 캐릭터가 있으면 먼저 물어본다 (지우지 않는다)
create or replace function adventure.recover(au uuid, u uuid, p jsonb, t timestamptz) returns jsonb language plpgsql as $$
declare target uuid; n int; h record; s text := coalesce(p->>'code', '');
begin
  insert into adventure.recover_tries as r (user_id, hour, n) values (au, date_trunc('hour', t), 1) on conflict (user_id) do update set n = case when r.hour = excluded.hour then r.n + 1 else 1 end, hour = excluded.hour returning r.n into n;
  if n > 10 then return '{"ok":false,"error":"many_tries"}'; end if;
  select f.user_id into target from adventure.profiles f join adventure.characters k using (user_id) where f.code_hash = adventure.code_hash(s);
  if target is null then return '{"ok":false,"error":"bad_code"}'; end if;
  select name, level into h from adventure.characters where user_id = target;
  if target <> u then
    if exists (select 1 from adventure.characters where user_id = u) and not coalesce((p->>'force')::boolean, false) then
      return jsonb_build_object('ok', false, 'error', 'has_char', 'data', jsonb_build_object('name', h.name, 'level', h.level));
    end if;
    delete from adventure.links where auth_id = au;
    if target <> au then insert into adventure.links (auth_id, user_id) values (au, target); end if;
  end if;
  return jsonb_build_object('ok', true, 'data', jsonb_build_object('name', h.name, 'level', h.level));
end $$;

-- ───────────────────────── 사본 · 통계 ─────────────────────────
create or replace function adventure.snapshot(u uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('characters', (select jsonb_agg(to_jsonb(x)) from adventure.characters x where user_id = u), 'inventory', (select jsonb_agg(to_jsonb(x)) from adventure.inventory x where user_id = u),
    'equipment', (select jsonb_agg(to_jsonb(x)) from adventure.equipment x where user_id = u), 'dungeon_records', (select jsonb_agg(to_jsonb(x)) from adventure.dungeon_records x where user_id = u),
    'pets', (select jsonb_agg(to_jsonb(x)) from adventure.pets x where user_id = u), 'codex', (select jsonb_agg(to_jsonb(x)) from adventure.codex x where user_id = u),
    'tower_records', (select jsonb_agg(to_jsonb(x)) from adventure.tower_records x where user_id = u), 'cosmetics', (select jsonb_agg(to_jsonb(x)) from adventure.cosmetics x where user_id = u), 'explore', (select jsonb_agg(to_jsonb(x)) from adventure.explore x where user_id = u),
    'relics', (select jsonb_agg(to_jsonb(x)) from adventure.relics x where user_id = u), 'special_records', (select jsonb_agg(to_jsonb(x)) from adventure.special_records x where user_id = u)) $$;
-- 운영자만: 그 주의 사본으로 되돌린다. select adventure.restore('사용자 id', '2026-12-21');
-- 받은 보상 표시(reward_claims)는 되돌리지 않는다: 같은 보상을 두 번 받지 못하게
create or replace function adventure.restore(u uuid, wk date) returns void language plpgsql as $$
declare s jsonb; tb text; cols text;
begin
  perform 1 from adventure.profiles where user_id = u for update;
  select data into s from adventure.backups where user_id = u and week = wk;
  perform adventure.fail_if(s is null, 'no_backup');
  delete from adventure.equipment where user_id = u;
  foreach tb in array array['inventory', 'equipment', 'dungeon_records', 'pets', 'codex', 'tower_records', 'cosmetics', 'explore', 'relics', 'special_records'] loop
    continue when not s ? tb; -- 그 표가 생기기 전의 사본이면 지금 것을 그대로 둔다
    execute format('delete from adventure.%I where user_id = $1', tb) using u;
    if jsonb_typeof(s->tb) = 'array' then execute format('insert into adventure.%I overriding system value select * from jsonb_populate_recordset(null::adventure.%I, $1)', tb, tb) using s->tb; end if;
  end loop;
  select string_agg(quote_ident(key), ', ') into cols from jsonb_object_keys(s->'characters'->0) key where key not in ('user_id', 'name', 'renamed_at');
  execute format('update adventure.characters set (%s) = (select %s from jsonb_populate_record(null::adventure.characters, $1)) where user_id = $2', cols, cols) using s->'characters'->0, u;
  perform adventure.recalc(u);
end $$;
create or replace function adventure.tally(u uuid, k text, v bigint) returns void language sql as $$
  update adventure.visits set n = n || jsonb_build_object(k, coalesce((n->>k)::bigint, 0) + v) where user_id = u and day = adventure.game_day(adventure.clock()) and v <> 0 $$;
create or replace function adventure.visit(u uuid, action text, seen timestamptz, t timestamptz) returns void language plpgsql as $$
declare d date := adventure.game_day(t); wk date := (adventure.season_of(t)).id; gap int := extract(epoch from t - seen); s int;
begin
  insert into adventure.visits as v (user_id, day, level, first, last) values (u, d, (select level from adventure.characters where user_id = u), action, action)
    on conflict (user_id, day) do update set secs = v.secs + case when gap between 0 and 180 then gap else 0 end, level = excluded.level, last = case when action = 'sync' then v.last else action end returning secs into s;
  -- 그 주에 처음 온 날, 정산하기 전에 사본을 남긴다 (네 주치)
  if not exists (select 1 from adventure.backups where user_id = u and week = wk) then
    insert into adventure.backups (user_id, week, at, data) values (u, wk, t, adventure.snapshot(u));
    delete from adventure.backups where user_id = u and week < wk - 21;
    delete from adventure.visits where user_id = u and day < d - 120;
  end if;
end $$;

-- 모니터실만 부른다: 합계만 돌려주고 이름 · 아이디는 없다. 열쇠는 처음 부를 때 해시로 등록된다
create or replace function public.adv_stats(key text, days int default 14) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare d date := adventure.game_day(adventure.clock()); h text := encode(sha256(convert_to(coalesce(key, ''), 'utf8')), 'hex');
begin
  if key is null or length(key) < 32 then return '{"ok":false}'; end if;
  insert into adventure.ops (id, key_hash) values (1, h) on conflict do nothing;
  if not exists (select 1 from adventure.ops where key_hash = h) then return '{"ok":false}'; end if;
  days := greatest(1, least(60, coalesce(days, 14)));
  return jsonb_build_object('ok', true, 'today', d,
    'days', (select jsonb_agg(jsonb_build_object('day', g::date, 'born', (select count(*) from adventure.profiles p join adventure.characters using (user_id) where adventure.game_day(p.created_at) = g::date), 'users', q.users, 'secs', q.secs, 'back', q.back, 'n', coalesce(q.n, '{}')) order by g)
      from generate_series(d - days + 1, d, interval '1 day') g left join lateral (
        select count(*) users, coalesce(avg(secs), 0)::int secs, count(*) filter (where exists (select 1 from adventure.visits w where w.user_id = v.user_id and w.day = v.day + 1)) back,
          (select jsonb_object_agg(k, s) from (select k, sum(x::bigint) s from adventure.visits y, jsonb_each_text(y.n) e(k, x) where y.day = g::date group by k) z) n
        from adventure.visits v where v.day = g::date) q on true),
    'levels', (select jsonb_agg(jsonb_build_array(b, n) order by b) from (select (level - 1) / 5 * 5 + 1 b, count(*) n from adventure.characters group by 1) z),
    'jobs', (select jsonb_object_agg(j, n) from (select coalesce(job, -1) j, count(*) n from adventure.characters group by 1) z),
    'left', (select jsonb_object_agg(coalesce(last, '?'), n) from (select last, count(*) n from adventure.visits where day between d - 7 and d - 1 group by 1 order by 2 desc limit 12) z),
    'gold', (select jsonb_build_object('avg', coalesce(avg(gold), 0)::bigint, 'max', coalesce(max(gold), 0)) from adventure.characters), 'flags', (select coalesce(sum(flags), 0) from adventure.profiles), 'total', (select count(*) from adventure.characters));
end $$;

revoke all on all functions in schema adventure from public;
revoke all on function public.adv_stats(text, int) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all functions in schema adventure from anon, authenticated';
    execute 'grant execute on function public.adv_stats(text, int) to anon';
    execute 'revoke all on function public.adv_stats(text, int) from authenticated';
  end if;
end $$;
reset check_function_bodies;
