/**
 * 오늘의 모험가 — 레벨 11부터 열리는 화면: 대장간 · 도감 · 특성 · 펫 · 연구 · 무한의 탑 · 명예의 전당, 그리고 복구 코드.
 * game.js 가 도구 모음(K)을 넘겨 부른다. 값은 모두 balance.js 의 grow, 결과는 모두 서버가 정한다.
 */
window.ADV_GROW = (K) => {
  "use strict";
  const { B, STAGE, NET, SPR, esc, num, short, ic, act, modal, toast, sound, tile, view } = K, G = B.grow, A = window.ADV_ART;
  const me = () => K.me;
  const on = (k = "forge") => !!me() && me().level >= G.open[k];
  const FXN = { atkp: "공격력", defp: "방어력", hpp: "체력", crit: "치명타 확률", cdmg: "치명타 피해", aspd: "공격 속도", skd: "스킬 피해", aoe: "모두 치는 스킬 피해", boss: "보스 피해", eva: "회피", dr: "받는 피해 감소", regen: "1초마다 체력 회복", dot: "화상 피해", gold: "골드", xp: "경험치", move: "걷는 속도", mat: "사냥 재료", thorn: "맞으면 되돌려 주기", exec: "약해진 적에게 피해" };
  const val = (k, v) => (k === "aspd" ? (v / 100).toFixed(2) : +(v / 10).toFixed(1) + "%");
  const fx = (o) => Object.entries(o).map(([k, v]) => `${FXN[k]} +${val(k, v)}`).join(" · ");
  const MAT = ["dust", "crystal", "essence", "note", "petbit"];
  const mats = (m, have) => (m || []).some((n) => n > 0) ? `<span class="mats">${m.map((n, i) => (n > 0 ? `<span class="${have && me().mats[i] < n ? "down" : ""}"><i>${ic(MAT[i])}</i>${num(n)}</span>` : "")).join("")}</span>` : "";
  const enough = (m, gold = 0) => m.every((n, i) => me().mats[i] >= n) && me().gold >= gold;
  const mobGold = (lv) => B.mobs.filter((m) => m.lv <= lv && !m.kind).sort((a, b) => b.lv - a.lv)[0].gold;
  const kills = (n, lv = me().level) => mobGold(lv) * n; // 서버의 kill_gold 와 같다
  const cost = (m, gold) => `${mats(m, true)}${gold ? ` · <span class="${me().gold < gold ? "down" : ""}">${short(gold)}골드</span>` : ""}`;
  const bar = () => `<button type="button" class="card mats-bar" data-mats aria-label="재료 설명">${mats5()}</button>`;
  const mats5 = () => me().mats.map((n, i) => `<span><i>${ic(MAT[i])}</i>${short(n)}<small>${G.mats[i].name}</small></span>`).join("");
  const SUB = { bag: [["", "장비"], ["forge", "대장간"], ["codex", "도감"]], hero: [["", "정보"], ["trait", "특성"], ["pet", "펫"], ["relic", "유물"], ["research", "연구"]] };
  const subs = (t) => (on() ? `<div class="seg subs">${SUB[t].map(([k, n]) => `<button type="button" class="chip ${view[t] === k ? "on" : ""} ${dot[k] && dot[k]() ? "dot" : ""}" data-sub="${t}" data-to="${k}" aria-pressed="${view[t] === k}">${n}</button>`).join("")}</div>${t === "hero" ? bar() : ""}` : ""); // 캐릭터 창은 어느 쪽이든 모은 재료가 맨 위에
  const lockCard = (k, name, why) => `<div class="card" style="text-align:center"><i class="big-ic">${ic("lock")}</i><h3>${name}</h3><p>레벨 ${G.open[k]}에 열려요. 지금은 레벨 ${me().level}이에요.</p><p class="muted">${why}</p></div>`;

  // ── 장비 ──
  const setOf = (i) => (i.set != null ? G.sets[i.set] : null);
  const worn = (z) => Object.values(me().equip).filter((i) => i.set === z).length;
  const setCard = (z) => `<div class="set"><b>${G.sets[z].name} 세트 (${worn(z)}/6)</b>${Object.entries(G.sets[z].fx).map(([n, f]) => `<small class="${worn(z) >= n ? "up" : ""}">${n}개: ${fx(f)}</small>`).join("")}</div>`;
  /** 장비 창에 덧붙는 부분. keep: 그대로 둘 옵션 */
  let keep = null, dust = false;
  const gain = (i) => G.salvage[i.r].concat(0, 0).map((n, k) => n + (k === 2 && i.trans ? Math.floor((G.trans.essence.slice(0, i.trans).reduce((a, b) => a + b, 0) * G.refund) / 100) : 0));
  function itemMore(i, worn_) {
    if (!on()) return "";
    const many = G.optN[i.r] > 1, opts = i.opts || [];
    if (keep && !opts.some((o) => o[0] === keep)) keep = null;
    const rr = [0, G.reroll.crystal[i.r] * (keep ? G.reroll.lock : 1), 0, 0, 0], rg = kills(G.reroll.goldKills, i.lv);
    return `${i.trans ? `<p class="goldt">${"★".repeat(i.trans)} 초월 ${i.trans}단계 · 주 능력치 +${i.trans * G.trans.pct}%</p>` : ""}
      ${i.uniq != null ? `<div class="set"><b>전용 장비 효과</b><small class="up">${fx(G.uniques[i.uniq].x)}</small></div>` : ""}
      ${opts.length ? `<div class="opts">${opts.map(([k, v]) => `<button type="button" class="${keep === k ? "on" : ""}" ${many ? `data-do="keep" data-k="${k}" aria-pressed="${keep === k}"` : "disabled"}>${FXN[k]} <b>+${val(k, v)}</b>${many ? `<small>${keep === k ? "그대로 둘게요" : "고정"}</small>` : ""}</button>`).join("")}</div>` : ""}
      ${setOf(i) ? setCard(i.set) : ""}
      ${i.plus < B.item.plusMax && i.rate < 100 ? `<button type="button" class="chip ${dust ? "on" : ""}" data-do="dust" aria-pressed="${dust}">장비 가루 ${(i.plus + 1) * G.dust.base}개로 성공 확률 +${G.dust.pct}%</button>` : ""}
      ${preview(i)}
      <div class="btns three"><button class="btn dim sm" data-do="lock">${i.lock ? "잠금 풀기" : "잠그기"}</button>
        ${G.optN[i.r] ? `<button class="btn dim sm" data-do="reroll" ${enough(rr, rg) ? "" : "disabled"}><span>옵션 다시 뽑기<br>${cost(rr, rg)}</span></button>` : ""}
        ${worn_ || i.lock ? "" : `<button class="btn dim sm" data-do="salvage"><span>분해<br>${mats(gain(i))}</span></button>`}</div>`;
  }
  /** 강화하거나 초월하면 얼마나 세지는지 미리 보여 주고, 모자란 것을 알려 준다 */
  const STAT = { atk: "공격력", def: "방어력", hp: "체력" };
  function preview(i) {
    const up = i.plus < B.item.plusMax, t = i.trans || 0;
    if (!up && (!on("trans") || t >= G.trans.max)) return "";
    const k = up ? 1 + B.item.plusPct / (100 + B.item.plusPct * i.plus) : 1 + G.trans.pct / (100 + G.trans.pct * t);
    const l = Object.keys(B.slots[i.slot].main).filter((s) => STAT[s] && i[s]).map((s) => `${STAT[s]} ${num(i[s])} → <b class="up">약 ${num(i[s] * k)}</b>`);
    const need = up ? [0, 0, 0, 0, 0] : [0, G.trans.crystal[t], G.trans.essence[t], 0, 0], gold = up ? i.cost : kills(G.trans.goldKills, i.lv) * (t + 1);
    const lack = need.map((n, q) => (n > me().mats[q] ? `${G.mats[q].name} ${num(n - me().mats[q])}개 (${G.mats[q].from})` : "")).filter(Boolean);
    if (me().gold < gold) lack.unshift(`${num(gold - me().gold)}골드`);
    return `<div class="set"><b>${up ? `+${i.plus + 1} 강화하면` : `초월 ${t + 1}단계가 되면`}</b><small>${l.join(" · ") || "능력치가 조금 더 올라요"}</small>${lack.length ? `<small class="down">모자란 것: ${lack.join(" · ")}</small>` : ""}</div>`;
  }
  /** 강화 단추 자리: +10 이면 초월 */
  function transBtn(i) {
    if (!on("trans") || i.plus < B.item.plusMax) return "";
    const t = i.trans || 0;
    if (t >= G.trans.max) return '<button class="btn gold" disabled>초월 끝</button>';
    const m = [0, G.trans.crystal[t], G.trans.essence[t], 0, 0], g = kills(G.trans.goldKills, i.lv) * (t + 1);
    return `<button class="btn gold" data-do="trans" ${enough(m, g) ? "" : "disabled"}><span>초월 (실패 없음)<br>${cost(m, g)}</span></button>`;
  }
  const rate = (i) => Math.min(100, i.rate + (useDust(i) ? G.dust.pct : 0));
  /** 얻었을 때 능력치 밑에 붙는 한 줄 */
  const extra = (i) => (i.opts || []).map(([k, v]) => `<br><span class="up">${FXN[k]} +${val(k, v)}</span>`).join("") + (i.uniq != null ? `<br><span class="goldt">전용 장비 · ${fx(G.uniques[i.uniq].x)}</span>` : i.set != null ? `<br><span class="goldt">${G.sets[i.set].name} 세트</span>` : "");
  const useDust = (i) => dust && on() && i.rate < 100;
  const itemDo = (find, again, close) => ({
    keep: (b) => { keep = keep === b.dataset.k ? null : b.dataset.k; again(); },
    dust: () => { dust = !dust; again(); },
    lock: async () => { const i = find()[0]; if (await act("lock", { id: i.id, on: !i.lock })) { again(); toast(i.lock ? "잠금을 풀었어요." : "잠갔어요. 팔거나 분해되지 않아요."); } },
    reroll: async () => { if (await act("reroll", { id: find()[0].id, keep })) { sound("loot"); again('<p class="up">옵션이 새로 붙었어요!</p>'); } },
    trans: async () => { const d = await act("trans", { id: find()[0].id }); if (d) { sound("legend"); again(`<p class="up" style="font-size:18px">초월 ${d.item.trans}단계!</p>`); } },
    salvage: async () => {
      const i = find()[0], p = K.popups[0];
      if ((i.r >= 2 || i.plus > 3) && !p.cut) { p.cut = true; return toast("분해하면 되돌릴 수 없어요. 정말 분해하려면 한 번 더 눌러 주세요.", B.rarities[i.r].color); }
      const d = await act("salvage", { ids: [i.id] });
      if (d) { sound("coin"); close(); }
    },
  });

  // ── 대장간 ──
  let mk = { set: 0, slot: 0 }, cut = new Set([0, 1]);
  const scrap = () => K.bag.filter((i) => cut.has(i.r) && !i.lock && i.diff <= 0 && i.set == null && i.uniq == null && !i.plus);
  const zoneOk = (z) => (me().level >= B.zones[z].minLevel || z <= me().oldZone) && me().floors >= B.zones[z].needBoss * 10;
  function forge() {
    const c = G.craft, gold = kills(c.goldKills), list = scrap(), sum = list.reduce((a, i) => a.map((n, k) => n + gain(i)[k]), [0, 0, 0, 0, 0]);
    return `${bar()}<div class="card"><h3>한꺼번에 분해하기</h3><p class="muted">지금 장비보다 약하고 강화하지 않은 것만 골라요. 잠근 장비 · 세트 · 전용 장비는 빼 둬요.</p>
        <div class="wrap" style="margin:8px 0">${[0, 1, 2, 3].map((r) => `<button type="button" class="chip ${cut.has(r) ? "on" : ""}" data-cut="${r}" aria-pressed="${cut.has(r)}">${B.rarities[r].name}</button>`).join("")}</div>
        <button type="button" class="btn gold wide" data-scrap ${list.length ? "" : "disabled"}><span>${list.length ? `${list.length}개 분해 → ${mats(sum)}` : "분해할 장비가 없어요"}</span></button></div>
      <div class="card"><h3>세트 장비 만들기</h3><div class="scroll-x" style="margin-bottom:8px">${G.sets.map((s, z) => `<button type="button" class="chip ${mk.set === z ? "on" : ""} ${zoneOk(z) ? "" : "lock"}" data-mkset="${z}">${s.name}</button>`).join("")}</div>
        <div class="six">${B.slots.map((s, i) => `<button type="button" class="it ${mk.slot === i ? "sel" : ""}" data-mkslot="${i}" aria-label="${s.name}" aria-pressed="${mk.slot === i}">${K.itemArt(i, 0)}<b>${s.name}</b></button>`).join("")}</div>
        ${setCard(mk.set)}<p class="muted">레벨 ${me().level} 장비가 나와요 · ${c.drop.map((p, r) => (p ? `${B.rarities[r].name} ${p / 10}%` : "")).filter(Boolean).join(" · ")}</p>
        <button type="button" class="btn gold wide" data-craft ${zoneOk(mk.set) && enough(c.mats, gold) ? "" : "disabled"}><span>${zoneOk(mk.set) ? `만들기 ${cost(c.mats, gold)}` : `${B.zones[mk.set].name}이 열려야 해요`}</span></button></div>
      <button type="button" class="btn dim wide" data-odds>장비가 나올 확률 보기</button>`;
  }
  // ── 확률 (감추는 것 없이) ──
  const rates = (d) => d.map((p, r) => (p ? `<span style="color:${B.rarities[r].color}">${B.rarities[r].name}</span> ${p / 10}%` : "")).filter(Boolean).join(" · ");
  function odds(d) {
    const k = G.boss, row = (a, b) => `<div class="li"><div>${a}<small>${b}</small></div></div>`;
    modal(`<h2>나올 확률</h2><div class="odds">${d != null ? row(`${B.bosses[d].name}`, `다시 이길 때 장비 ${k.itemPct}% (첫 승리는 꼭 하나)<br>${rates(k.drop[d])}<br>보스 전용 「${G.uniques[G.bossUniq[d]].name}」 ${k.uniq}% · ${G.sets[d].name} 세트 ${k.set}% (희귀 이상)<br>재료 ${mats(k.mats[d])}`) : ""}
      ${row("사냥", `한 마리마다 장비 ${B.hunt.dropPermyriad / 100}%<br>${rates(B.drop.hunt)}<br>희귀 이상은 ${G.setPct}% 확률로 그 지역 세트`)}${row("던전 1~9층", `다시 깰 때 장비 ${B.dungeon.repeatDropPct}% (첫 승리는 꼭 하나)<br>${rates(B.drop.floor)}`)}${row("무한의 탑 (5층마다)", rates(G.tower.drop))}${row("세트 만들기", rates(G.craft.drop))}</div>
      <p class="muted" style="font-size:13px">신화 장비는 아주 드물게 어둠의 지하묘지부터 나와요. 확률은 서버가 계산하고, 돈으로 살 수 있는 것은 없어요.</p>`);
  }

  // ── 도감 ──
  let dex = null, page = 0;
  const TIERS = B.slots[1].names.length, zoneOfUniq = (i) => Math.max(G.bossUniq.indexOf(i), G.rareUniq.indexOf(i));
  const keyName = (k, j) => (k >= 900 ? G.uniques[k - 900].name : k >= 800 ? `${G.sets[Math.floor((k - 800) / 10)].name} ${B.slots[k % 10].name}` : `${B.rarities[k % 10].name} ${K.itemName({ slot: Math.floor(k / 10) % 10, tier: Math.floor(k / 100) }, j)}`);
  let bk = null;
  const pages = () => `<div class="scroll-x" style="margin-bottom:8px">${[...B.slots[1].names.map((_, i) => `${i + 1}단계`), "세트", "전용 장비", "몬스터"].map((t, i) => `<button type="button" class="chip ${page === i ? "on" : ""}" data-page="${i}">${t}</button>`).join("")}</div>`;
  function codex() {
    if (!dex) { dex = { have: {}, firsts: [], wait: 1 }; NET.ask("codex").then((r) => { dex = r && r.ok ? r.data : null; if (dex && view.bag === "codex") K.redraw(); }); }
    if (page === TIERS + 2) {
      bk = bk ?? me().hunt.zone * 4 + me().hunt.spot;
      const x = (f) => me().explore[f] || [0, 0, 0, [], 0, 0], sum = (l, v) => l.reduce((n, f) => n + v(x(f)), 0), all = B.fields.map((_, f) => f), z = bk >> 2, four = [0, 1, 2, 3].map((k) => z * 4 + k), of = (l) => l.reduce((n, f) => n + B.fields[f].mobs.length, 0), boss = (dex.boss || {})[z] || 0;
      return `<div class="card"><h3>몬스터 도감 ${sum(all, (q) => q[3].length)} / ${B.mobs.length}</h3><p class="muted">잡은 몬스터가 채워져요. 60종과 150종을 만나면 칭호를 받아요.</p></div>${pages()}
        <div class="scroll-x" style="margin-bottom:8px">${B.zones.map((q, i) => `<button type="button" class="chip ${z === i ? "on" : ""}" data-bk="${i * 4}">${q.name}</button>`).join("")}</div><div class="scroll-x" style="margin-bottom:8px">${four.map((f) => `<button type="button" class="chip ${bk === f ? "on" : ""}" data-bk="${f}">${B.fields[f].name}</button>`).join("")}</div>
        <div class="card"><p><b>${B.zones[z].name}</b> · 만난 몬스터 ${sum(four, (q) => q[3].length)}/${of(four)} · 탐험 ${Math.floor(sum(four, (q) => q[5]) / 4)}%</p><p class="muted">정예 ${num(sum(four, (q) => q[1]))}마리 · 희귀 ${num(sum(four, (q) => q[2]))}마리 · 「${B.bosses[z].name}」 ${num(boss)}번 이김</p></div><div class="card">${K.book(bk, dex.mobs || {})}<p class="muted">마릿수는 도감이 새로워진 뒤부터 세어요.</p></div>`;
    }
    const n = me().codex, at = G.codex.at, step = at.filter((v) => v <= n).length, next = at[step];
    const cell = (key, art, r, label) => { const c = dex.have[key]; return `<div class="it r${r} ${c ? "" : "empty"}" style="--c:${B.rarities[r].color}" role="img" aria-label="${keyName(key)} ${c ? `${c}번 얻음` : "아직 없음"}">${art}${dex.firsts.includes(key) ? "<em>★</em>" : ""}<b>${c ? (label || "×" + short(c)) : "?"}</b></div>`; };
    const grid = page < TIERS ? B.slots.map((s, i) => `<p class="muted">${s.names && i ? s.names[page] : B.jobs[me().job || 0].weapons[page]}</p><div class="six">${B.rarities.map((_, r) => (r === 5 && page < G.mythicTier ? "<span></span>" : cell(page * 100 + i * 10 + r, K.itemArt(i, page), r))).join("")}</div>`).join("")
      : page === TIERS ? G.sets.map((s, z) => `<p class="muted">${s.name}</p><div class="six">${B.slots.map((_, i) => cell(800 + z * 10 + i, K.itemArt(i, z), 3)).join("")}</div>`).join("")
      : `<div class="six">${G.uniques.map((u, i) => cell(900 + i, K.itemArt(u.slot, zoneOfUniq(i)), 4)).join("")}</div>${G.uniques.map((u, i) => `<p><b>${dex.have[900 + i] ? u.name : "???"}</b> <span class="muted">${G.bossUniq.includes(i) ? B.bosses[zoneOfUniq(i)].name : B.zones[zoneOfUniq(i)].name + "의 희귀 몬스터"}에게서만 나와요</span></p>`).join("")}`;
    return `<div class="card"><h3>장비 도감 ${n}칸</h3><p>${step ? `지금 받는 힘: ${fx(Object.fromEntries(Object.entries(G.codex.x).map(([k, v]) => [k, v * step])))}` : "새 장비를 얻을 때마다 저절로 한 칸씩 채워져요."}</p><p class="muted">${next ? `${next}칸을 채우면 ${fx(G.codex.x)}` : "모든 보너스를 받았어요!"} · 팔거나 분해해도 남아요 · ★ 는 이 세상에서 내가 처음 찾은 것</p></div>
      ${pages()}${dex.wait ? '<p class="none">도감을 펼치는 중…</p>' : `<div class="card dex">${grid}</div>`}`;
  }

  // ── 특성 ──
  const points = () => Math.floor((me().level - 10) / 2) - me().traits.reduce((a, b) => a + b, 0);
  function trait() {
    if (!on("trait")) return lockCard("trait", "특성", "직업마다 세 갈래 가운데 마음에 드는 길로 키울 수 있어요.");
    const T = G.trait, tr = me().traits, left = points(), J = T.jobs[me().job || 0], used = tr.reduce((a, b) => a + b, 0), gold = kills(T.resetKills);
    return `<div class="card"><h3>${B.jobs[me().job || 0].name} 특성 · 남은 점수 ${left}</h3><p class="muted">레벨이 2 오를 때마다 1점을 받아요. 특성은 직업마다 따로 기억돼요.</p>${used ? `<button type="button" class="btn dim sm" style="margin-top:6px" data-treset ${me().gold >= gold ? "" : "disabled"}>처음부터 다시 찍기 · ${short(gold)}골드</button>` : ""}</div>
      ${J.map((b, z) => { const v = tr.slice(z * 4, z * 4 + 4), sum = v[0] + v[1] + v[2];
        return `<div class="card"><h3>${b.name} <span class="muted">${sum}점</span></h3>${[...b.nodes, b.key].map((n, q) => { const big = q === 3, max = big ? 1 : T.max, open = sum >= T.need[q], full = v[q] >= max;
          return `<div class="li ${v[q] || (open && left > 0) ? "" : "no"} ${big ? "key" : ""}"><div>${n[2]} ${v[q]}/${max}<small>${big ? n[3] : `1점마다 ${FXN[n[0]]} +${val(n[0], n[1])}${v[q] ? ` · 지금 +${val(n[0], n[1] * v[q])}` : ""}`}</small></div><button type="button" class="btn sm ${open && !full && left > 0 ? "gold" : "dim"}" data-trait="${z * 4 + q}" ${open && !full && left > 0 ? "" : "disabled"} aria-label="${n[2]} 올리기">${full ? "끝" : open ? "올리기" : `${T.need[q]}점 필요`}</button></div>`; }).join("")}</div>`; }).join("")}`;
  }

  // ── 펫 ──
  const petX = (p, lv) => ({ [p.k]: p.a + Math.floor((p.b * lv) / 10) });
  const mine = (i) => me().pets.find((p) => p[0] === i);
  const evoName = ["", "씩씩한 ", "빛나는 "];
  function pets() {
    if (!on("pet")) return lockCard("pet", "펫", "몬스터 친구가 뒤를 따라다니며 힘을 보태 줘요.");
    const P = G.pet, free = !me().pets.length, w = P.weight, my = me().pet != null && mine(me().pet), p = my && P.list[my[0]], N = (r) => P.list.filter((q) => q.r === r).length;
    return `<div class="card" style="text-align:center">${my ? `<div class="pose live" style="height:130px">${SPR.mobTag(p.art)}</div><h3 style="margin:4px 0">${evoName[my[3]]}${p.name} Lv.${my[1]}</h3><p>${fx(petX(p, my[1]))}</p>` : `<i class="big-ic">${ic("egg")}</i><p>펫 한 마리와 함께 다닐 수 있어요.</p>`}
        <button type="button" class="btn gold wide" style="margin-top:8px" data-egg ${free || me().mats[4] >= P.egg ? "" : "disabled"}><span>${free ? "첫 번째 알 깨우기 (선물)" : `알 깨우기 ${mats([0, 0, 0, 0, P.egg], true)}`}</span></button><p class="muted" style="margin-top:6px">가진 조각 ${num(me().mats[4])}개 · ${w.map((v, r) => `<span style="color:${B.rarities[r].color}">${B.rarities[r].name}</span> ${v / 10}%`).join(" · ")}</p></div>
      <div class="pets">${P.list.map((q, i) => { const m = mine(i); return `<button type="button" class="pet live ${m ? "" : "none_"} ${me().pet === i ? "on" : ""}" style="--c:${B.rarities[q.r].color}" data-pet="${i}" aria-label="${m ? `${q.name} 레벨 ${m[1]}` : `아직 만나지 못한 ${B.rarities[q.r].name} 펫`}"><span>${m ? SPR.mobTag(q.art) : "?"}</span><b>${m ? q.name : B.rarities[q.r].name}</b>${m ? `<small>Lv.${m[1]}</small>` : ""}</button>`; }).join("")}</div>
      <p class="muted">데리고 다니면 사냥할 때 함께 자라요. 다른 펫을 만날 때마다 도감처럼 작은 힘이 쌓이고, 같은 펫을 또 만나면 진화에 쓸 수 있어요.</p>`;
  }
  function petBox(i) {
    const P = G.pet, q = P.list[i];
    const body = () => {
      const m = mine(i);
      if (!m) return `<h2>???</h2><p>${B.rarities[q.r].name} 펫이에요. 알에서 만날 수 있어요.<br>이 펫을 만날 확률 ${(P.weight[q.r] / 10 / P.list.filter((o) => o.r === q.r).length).toFixed(1)}%</p><div class="btns"><button class="btn gold" data-do="close">알겠어요</button></div>`;
      const [, lv, xp, evo, dup] = m, top = P.lv * (evo + 1), full = lv >= top, need = P.need[0] + P.need[1] * lv, ev = P.evolve[evo], gold = kills(P.feed.goldKills), fm = [P.feed.dust, 0, 0, 0, 0], em = ev && [0, 0, 0, 0, ev[1]];
      return `<div class="pose live" style="height:140px">${SPR.mobTag(q.art)}</div><h2 style="margin:4px 0;color:${B.rarities[q.r].color}">${evoName[evo]}${q.name}</h2><p>Lv.${lv}/${top} ${full ? "" : `· 다음 레벨까지 ${num(need - xp)}`}</p><p>${fx(petX(q, lv))}${full ? "" : `<br><span class="muted">다음 레벨 ${fx(petX(q, lv + 1))}</span>`}</p>
        <div class="btns"><button class="btn ${me().pet === i ? "dim" : "gold"}" data-do="take">${me().pet === i ? "쉬게 하기" : "데리고 다니기"}</button>
        ${full ? (ev ? `<button class="btn gold" data-do="evolve" ${dup >= ev[0] && enough(em) ? "" : "disabled"}><span>진화하기<br>같은 펫 ${dup}/${ev[0]} ${mats(em, true)}</span></button>` : '<button class="btn" disabled>다 자랐어요</button>') : `<button class="btn" data-do="feed" ${enough(fm, gold) ? "" : "disabled"}><span>먹이 주기<br>${cost(fm, gold)}</span></button>`}</div>`;
    };
    const go = (a, s) => async () => { if (await act(a, a === "pet" ? { pet: me().pet === i ? null : i } : { pet: i })) { sound(s); K.repaint(body()); } };
    modal(body(), { take: go("pet", "ok"), feed: go("feed", "potion"), evolve: go("evolve", "legend") });
  }
  async function hatch() {
    const d = await act("egg");
    if (!d) return;
    const q = G.pet.list[d.pet], c = B.rarities[q.r].color;
    modal(`<p style="color:${c};font-size:18px">${d.new ? "새 친구가 태어났어요!" : "또 만났어요!"}</p><div class="pose live" style="height:150px">${SPR.mobTag(q.art)}</div><h2 style="color:${c};margin:4px 0">${q.name}</h2><p>${d.new ? fx(petX(q, 1)) : "진화에 쓸 수 있고, 경험치도 조금 올랐어요."}</p><div class="btns"><button class="btn gold" data-do="close">좋아요!</button></div>`, {}, { sound: q.r > 2 ? "legend" : "loot" });
  }

  // ── 연구 ──
  function research() {
    if (!on("research")) return lockCard("research", "연구", "연구 노트와 골드로 모험가를 영원히 조금씩 강하게 해요.");
    const R = G.research;
    return `<div class="card"><h3>영구 연구</h3><p class="muted">한번 연구한 것은 직업을 바꿔도 그대로예요. 연구 노트는 던전 · 탑 · 지하묘지 사냥에서 나와요. 가진 노트 ${num(me().mats[3])}권</p>${R.list.map((r, i) => { const n = me().research[i], m = [0, 0, 0, R.note[0] + R.note[1] * n, 0], g = kills(R.goldKills[0] + R.goldKills[1] * n), max = n >= R.max;
      return `<div class="li"><div>${r.name} ${n}/${R.max}<small>${FXN[r.k]} +${val(r.k, r.v * n)}${max ? "" : ` → +${val(r.k, r.v * (n + 1))}`}</small></div><button type="button" class="btn sm ${!max && enough(m, g) ? "gold" : "dim"}" data-res="${i}" ${!max && enough(m, g) ? "" : "disabled"}><span>${max ? "끝" : cost(m, g)}</span></button></div>`; }).join("")}</div>`;
  }

  // ── 유물 ──
  const relicX = (r, lv) => ({ [r.k]: r.a + r.b * lv }), have = (i) => me().relics.find((q) => q[0] === i);
  function relics() {
    if (!on("relic")) return lockCard("relic", "유물", "장비와 따로 낄 수 있는 오래된 보물이에요.");
    const R = G.relic, put = me().relics.filter((q) => q[2]);
    return `<div class="card" style="text-align:center"><h3>끼운 유물 ${put.length}/${R.worn}</h3><div class="relic-slots">${Array.from({ length: R.worn }, (_, k) => put[k] ? `<button type="button" class="on" data-relic="${put[k][0]}" aria-label="${R.list[put[k][0]].name} 빼기">${A.relic(put[k][0])}</button>` : "<span></span>").join("")}</div>${put.length ? `<p class="up">${put.map((q) => fx(relicX(R.list[q[0]], q[1]))).join(" · ")}</p>` : '<p class="muted">가진 유물을 눌러 끼워 보세요.</p>'}</div>
      <div class="card"><p class="muted">던전 보스(잊혀진 광산부터)를 이기면 ${R.boss}%, 특별 탐험은 ${R.special}% 확률로, 주간 지역 보스는 꼭 하나를 줘요. 같은 유물을 또 찾으면 레벨이 올라요(최고 ${R.lv}).</p>
      ${R.list.map((r, i) => { const h = have(i), s = B.explore.secrets.find((q) => q.relic === i); return `<div class="li ${h ? "" : "no"}"><i class="relic">${A.relic(i)}</i><div>${h || !s ? r.name : "???"} ${h ? `Lv.${h[1]}` : ""}<small>${r.type} · ${h ? fx(relicX(r, h[1])) + (h[1] < R.lv ? ` → ${fx(relicX(r, h[1] + 1))}` : "") : s ? `${B.zones[s.zone].name} 어딘가에 숨겨져 있어요` : `찾으면 ${fx(relicX(r, 1))}`}</small></div>${h ? `<button type="button" class="btn sm ${h[2] ? "dim" : "gold"}" data-relic="${i}">${h[2] ? "빼기" : "끼우기"}</button>` : ""}</div>`; }).join("")}</div>`;
  }
  /** 유물을 얻었을 때 */
  function gotRelic(d) {
    if (!d || !d.relic) return;
    const r = G.relic.list[d.relic.id];
    modal(`<p class="goldt" style="font-size:18px">${d.relic.new ? "유물을 찾았어요!" : d.relic.spare ? "이미 다 자란 유물이에요" : "유물이 자랐어요!"}</p><div class="relic-big">${A.relic(d.relic.id)}</div><h2 style="margin:4px 0">${r.name} Lv.${d.relic.lv}</h2><p>${d.relic.spare ? `대신 별빛 정수 ${d.relic.spare}개를 받았어요.` : fx(relicX(r, d.relic.lv))}</p><p class="muted">캐릭터 → 유물에서 끼울 수 있어요.</p><div class="btns"><button class="btn gold" data-do="close">좋아요!</button></div>`, {}, { sound: "legend" });
  }

  // ── 오늘의 특별 탐험 · 주간 지역 보스 ──
  const P = G.special, W = P.week, dayFoe = () => P.list[me().special.kind], RUNE = ["해", "달", "별", "잎"];
  const specialCard = () => { if (!on()) return ""; const s = me().special, open = on("special"); return `<button type="button" class="dg special-card ${open ? "" : "lock"} ${open && !s.won && s.left ? "dot" : ""}" data-d="special"><span class="b">${A.rune(2)}</span><span class="t"><b>오늘의 특별 탐험</b><small>${open ? `${dayFoe().name} · ${s.won ? "오늘 보상 받음" : `오늘 ${s.left}번 남음`}` : `레벨 ${G.open.special}부터`}</small></span></button>`; };
  const specialName = (run) => (run.dungeon === 11 ? `특별 탐험 「${P.list[run.floor - 1].name}」` : `주간 지역 보스 「${B.bosses[run.floor - 1].name}」`);
  const prize = (w) => { const m = B.mobs.filter((q) => q.lv <= me().level && !q.kind).sort((a, b) => b.lv - a.lv)[0]; return `경험치 ${short(m.xp * w.xpKills)} · 골드 ${short(m.gold * w.goldKills)} · 희귀 이상 장비 하나<br>${mats(w.mats)}`; };
  function special() {
    const s = me().special, D = dayFoe(), wk = on("weekly"), b = B.bosses[s.boss];
    const enter = s.puzzle && !s.left ? "" : s.puzzle ? `<p>다음에 올 문양은 무엇일까요?</p><div class="runes">${s.puzzle.map((r) => `<span role="img" aria-label="${RUNE[r]}">${A.rune(r)}</span>`).join("")}<span class="q">?</span></div><div class="runes pick">${RUNE.map((n, r) => `<button type="button" data-special="day" data-ans="${r}" aria-label="${n} 문양 고르기">${A.rune(r)}</button>`).join("")}</div>` : `<button type="button" class="btn gold wide" data-special="day" ${s.left ? "" : "disabled"}>${s.left ? "탐험하기" : "오늘 탐험 끝"}</button>`;
    return `<h2>특별 탐험</h2><div class="card" style="text-align:center"><h3>오늘은 「${D.name}」</h3><p>${D.about}</p><dl class="kv"><dt>몬스터 레벨</dt><dd>내 레벨과 같아요 (${me().level})</dd><dt>하루 한 번 보상</dt><dd>${s.won ? '<span class="up">오늘 보상을 받았어요!</span>' : `${prize(P)}<br>유물 ${G.relic.special}%`}</dd><dt>오늘 남은 도전</dt><dd>${s.left}/${P.tries}번</dd></dl>${enter || '<button type="button" class="btn gold wide" disabled>오늘 탐험 끝</button>'}<p class="muted">날마다 ${P.list.map((q) => q.name).join(" → ")} 차례로 바뀌어요.</p></div>
      <div class="card" style="text-align:center"><h3>주간 지역 보스</h3><div class="pose live" style="height:140px">${SPR.mobTag(b.art)}</div><p><b>${b.name}</b><br><span class="muted">${b.line}</span></p><dl class="kv"><dt>한 주 한 번 보상</dt><dd>${s.wWon ? '<span class="up">이번 주 보상을 받았어요!</span>' : `${prize(W)}<br>유물 확정${on("relic") ? "" : ` (레벨 ${G.open.relic}부터)`}`}</dd><dt>이번 주 남은 도전</dt><dd>${s.wLeft}/${W.tries}번 · 월요일 오전 9시에 바뀌어요</dd></dl><button type="button" class="btn gold wide" data-special="week" ${wk && s.wLeft ? "" : "disabled"}>${!wk ? `레벨 ${G.open.weekly}부터` : s.wLeft ? "도전하기" : "이번 주 도전 끝"}</button></div><button type="button" class="btn dim wide" data-back>다른 던전 보기</button>`;
  }
  async function specialEnter(kind, answer) {
    const d = await act("special_enter", { kind, answer });
    if (!d) return K.release();
    K.begin(d.run, d.field, specialName(d.run));
  }

  // ── 무한의 탑 ──
  const towerCard = () => (on() ? `<button type="button" class="dg tower-card ${on("tower") ? "" : "lock"}" data-d="tower"><span class="b"><i>${ic("tower")}</i></span><span class="t"><b>무한의 탑</b><small>${on("tower") ? `최고 ${me().tower.best}층 · 오늘 ${me().tower.left}번 남음` : `레벨 ${G.open.tower}부터`}</small></span></button>` : "");
  let floor = 0;
  function tower() {
    const t = me().tower, W = G.tower, top = t.best + 1, boss = (n) => n % 5 === 0;
    floor = Math.min(Math.max(1, floor || top), top);
    const pc = floor > t.best ? 100 : W.repeatPct, lv = W.lv + floor;
    return `<h2>무한의 탑</h2><div class="card" style="text-align:center"><i class="big-ic">${ic("tower")}</i><p>끝이 없는 탑이에요. 한 층마다 조금씩 강해지고, 다섯 층마다 보스가 기다려요.</p>
      <div class="row" style="justify-content:center;margin:10px 0"><button type="button" class="btn dim sm" data-tw="-1" ${floor > 1 ? "" : "disabled"} aria-label="아래층">◀</button><b style="font-weight:400;font-size:24px;min-width:110px">${floor}층${boss(floor) ? " 보스" : ""}</b><button type="button" class="btn dim sm" data-tw="1" ${floor < top ? "" : "disabled"} aria-label="위층">▶</button></div>
      <dl class="kv"><dt>몬스터 레벨</dt><dd>${lv}${boss(floor) ? ` · ${B.bosses[(floor / 5 - 1) % (floor > 50 ? B.bosses.length : 5)].name}` : ""}</dd><dt>${pc === 100 ? "첫 승리 보상" : "다시 이기기 보상"}</dt><dd>경험치 ${short(((5 + 1.8 * lv + 0.05 * lv * lv) * W.xpKills * pc) / 100)} · 골드 ${short(((3 + 0.7 * lv) * W.goldKills * pc) / 100)}</dd><dt>재료</dt><dd>${mats([0, boss(floor) ? 2 : 0, 0, W.note[0] + Math.floor(floor / W.note[1]), 0])} 별빛 정수 ${W.essence * (boss(floor) ? 2 : 1)}%</dd>${boss(floor) ? `<dt>장비</dt><dd>${pc === 100 ? "1개 확정" : `${B.dungeon.repeatDropPct}%`}</dd>` : ""}<dt>내 기록</dt><dd>최고 ${t.best}층 · 이번 주 ${t.week}층</dd><dt>오늘 남은 도전</dt><dd>${t.left}/${W.tries}번 · 새 층을 깨면 돌려받아요</dd></dl>
      <button type="button" class="btn gold wide" data-tower ${t.left ? "" : "disabled"}>${t.left ? "도전하기" : "오늘 도전 끝"}</button></div><button type="button" class="btn dim wide" data-back>다른 던전 보기</button>`;
  }
  async function climb(n) {
    const d = await act("tower_enter", { floor: n });
    if (!d) return K.release();
    K.begin(d.run, d.field, `무한의 탑 ${n}층`);
  }

  // ── 랭킹 · 명예의 전당 ──
  const KINDS = { tower: "탑", boss: "함께 보스", codex: "도감", job: "직업별", hall: "명예의 전당" };
  let hall = null;
  const day = (s) => new Date(s * 1000).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });
  const SRC = { boss: "보스", floor: "던전", tower: "무한의 탑", craft: "대장간", hunt: "사냥", special: "특별 탐험" };
  function hallPage() {
    if (!hall) { hall = { wait: 1 }; NET.ask("hall").then((r) => { hall = r && r.ok ? r.data : { firsts: [], champs: [] }; if (view.kind === "hall") K.redraw(); }); }
    if (hall.wait) return '<p class="none">기록을 불러오는 중…</p>';
    const kn = { weekly: ["주간 경험치", (v) => short(v)], tower: ["무한의 탑", (v) => v + "층"], boss: ["함께 보스", (v) => short(v)] };
    return `<div class="card"><h3>지난 시즌 1위</h3>${hall.champs.length ? hall.champs.map((c) => `<div class="li"><i>${ic("rank")}</i><div>${esc(c.name)} <span class="muted">Lv.${c.level}</span><small>${kn[c.kind][0]} ${kn[c.kind][1](c.score)} · ${c.season} 주</small></div></div>`).join("") : '<p class="none">아직 끝난 시즌이 없어요.</p>'}</div>
      <div class="card"><h3>처음 찾은 사람</h3><p class="muted">전설 · 신화 · 전용 장비를 가장 먼저 찾은 모험가예요.</p>${hall.firsts.length ? hall.firsts.map((q) => `<div class="li"><i>${ic("codex")}</i><div>${esc(q.name)}<small style="color:var(--gold)">${keyName(q.key, q.job || 0)}</small><small>${day(q.at)}${SRC[q.src] ? " · " + SRC[q.src] : ""}</small></div></div>`).join("") : '<p class="none">첫 번째 주인공이 되어 보세요!</p>'}</div>`;
  }

  // ── 복구 코드 ──
  const saved = () => { try { return JSON.parse(K.store("code")) || null; } catch (_) { return null; } };
  /** 서버가 알려 준 코드는 이 기기에만 적어 둔다 */
  function learn(code) {
    const s = saved();
    if (code) K.store("code", JSON.stringify({ c: code, at: me().code }));
    else if (s && s.at == null && me().code) K.store("code", JSON.stringify({ c: s.c, at: me().code }));
  }
  const code = () => { const s = saved(); return s && me().code && s.at === me().code ? s.c : null; };
  function codeBox() {
    const c = code();
    modal(`<h2>내 복구 코드</h2>${c ? `<p class="code" id="code-now">${c}</p>` : `<p>${me().code ? "복구 코드는 만들었지만 이 기기에는 적혀 있지 않아요. 잊어버렸다면 새로 만들 수 있어요." : "아직 복구 코드가 없어요. 지금 만들어 두세요!"}</p>`}
      <p>기기를 바꾸거나 브라우저 기록을 지워도 이 코드로 캐릭터를 다시 찾아요. <b class="goldt" style="font-weight:400">종이에 적거나 사진을 찍어 두고, 다른 사람에게는 보여 주지 마세요.</b></p>
      <div class="btns">${c ? '<button class="btn gold" data-do="copy">복사하기</button>' : ""}<button class="btn ${c ? "dim" : "gold"}" data-do="fresh">${me().code ? "새 코드로 바꾸기" : "코드 만들기"}</button></div>${me().code ? '<p class="muted" style="font-size:13px;margin-top:8px">새로 만들면 예전 코드는 쓸 수 없고, 예전 코드로 이어진 다른 기기는 연결이 끊겨요.</p>' : ""}`, {
      copy: async () => { try { await navigator.clipboard.writeText(c); toast("복사했어요. 안전한 곳에 붙여 두세요."); } catch (_) { toast("복사하지 못했어요. 종이에 적어 주세요."); } },
      fresh: async () => { const p = K.popups[0]; if (me().code && !p.sure) { p.sure = true; return toast("예전 코드는 못 쓰게 돼요. 바꾸려면 한 번 더 눌러 주세요."); } if (await act("code_new")) { sound("ok"); K.closeModal(); codeBox(); } },
    });
  }
  /** 다른 기기의 캐릭터 이어하기 (시작 화면에서도 부른다) */
  function recoverBox(err = "", typed = "", force = null) {
    modal(`<h2>복구 코드로 이어하기</h2><p>${force ? `<b class="goldt" style="font-weight:400">「${esc(force.name)}」 (Lv.${force.level})</b> 를 찾았어요!<br>지금 이 기기에 있는 캐릭터는 그 캐릭터의 복구 코드가 있어야 다시 찾을 수 있어요. 바꿀까요?` : "다른 기기에서 적어 둔 코드 16글자를 넣어 주세요."}</p>
      <div style="margin-top:10px"><input type="text" id="rc" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JKLM-NPQR" aria-label="복구 코드" ${force ? "readonly" : ""}></div>${err ? `<p class="down" role="alert" style="margin-top:8px">${err}</p>` : ""}
      <div class="btns"><button class="btn dim" data-do="close">그만두기</button><button class="btn gold" data-do="yes">${force ? "이 캐릭터로 바꾸기" : "이어하기"}</button></div>`, {
      yes: async () => {
        const c = document.querySelector("#rc").value.trim().toUpperCase();
        const again = (e, f) => { K.closeModal(); recoverBox(e, c, f); };
        if (c.replace(/[^A-Z0-9]/g, "").length !== 16) return again("코드는 16글자예요. 빠진 글자가 없는지 봐 주세요.");
        let r = null;
        try { await NET.login(); r = await NET.ask("recover", { code: c, force: !!force }); } catch (_) { /* 아래에서 알린다 */ }
        if (r && r.ok) { K.store("code", JSON.stringify({ c, at: null })); location.reload(); return; }
        if (r && r.error === "has_char") return again("", r.data);
        again({ bad_code: "맞는 캐릭터를 찾지 못했어요. 코드를 다시 확인해 주세요.", many_tries: "여러 번 틀렸어요. 한 시간 뒤에 다시 해 주세요." }[r && r.error] || "연결하지 못했어요. 인터넷을 확인해 주세요.");
      },
    });
    document.querySelector("#rc").value = typed;
  }
  const account = () => `<div class="card"><h3>계정</h3><p>로그인 없이 쓰는 <b class='goldt' style='font-weight:400'>게스트 계정</b>이에요. ${me().code ? "복구 코드가 있으면 다른 기기에서도 이어할 수 있어요." : "복구 코드를 만들어 두지 않으면, 기기를 바꾸거나 브라우저 기록을 지웠을 때 캐릭터를 다시 찾을 수 없어요!"}</p><div class="btns"><button type="button" class="btn sm ${code() ? "dim" : "gold"}" data-mycode>${code() ? "복구 코드 보기" : "복구 코드 만들기"}</button><button type="button" class="btn sm dim" data-recover>다른 캐릭터 이어하기</button></div></div>`;

  // ── 안내 ──
  const NEW = { forge: ["대장간 · 도감 · 세트 장비", "가방"], trait: ["직업 특성", "캐릭터"], pet: ["펫", "캐릭터"], research: ["영구 연구", "캐릭터"], tower: ["무한의 탑", "던전"], trans: ["장비 초월", "+10 장비"], special: ["오늘의 특별 탐험", "던전"], weekly: ["주간 지역 보스", "던전 → 특별 탐험"], relic: ["유물", "캐릭터"] };
  const soon = () => { const l = Object.entries(NEW).filter(([k]) => !on(k)); return on() && l.length ? `<div class="card"><h3>다음에 열리는 것</h3>${l.map(([k, [n, w]]) => `<div class="li no"><div>${n}<small>레벨 ${G.open[k]} · ${w}에서</small></div></div>`).join("")}</div>` : ""; };
  function levelled(was) {
    for (const [k, [n, w]] of Object.entries(NEW)) if (k !== "forge" && was < G.open[k] && on(k)) toast(`<i>${ic("power")}</i>새로 열렸어요: ${n} (${w})`);
  }
  function hello() {
    if (!on() || K.store("grow")) return;
    K.store("grow", 1);
    modal(`<h2>진짜 모험은 지금부터!</h2><p>레벨 ${G.open.forge}부터 오래오래 키울 수 있는 것들이 하나씩 열려요.</p><div style="text-align:left">${[["dust", "대장간 (가방)", "안 쓰는 장비를 분해해 세트 장비를 만들고, 옵션을 다시 뽑아요."], ["codex", "도감 (가방)", "얻은 장비가 저절로 기록되고 힘도 조금씩 올라요."], ["quest", "주간 퀘스트", "일주일 동안 천천히 하는 큰 퀘스트예요."], ["egg", "곧 열려요", Object.entries(NEW).filter(([k]) => !on(k)).map(([k, v]) => `${v[0]} (Lv.${G.open[k]})`).join(" · ") || "모두 열렸어요!"]].map(([i, a, b]) => `<div class="li"><i>${ic(i)}</i><div>${a}<small>${b}</small></div></div>`).join("")}</div><div class="btns"><button class="btn gold" data-do="close">좋아요!</button></div>`, {}, { sound: "legend" });
  }
  const dot = {
    trait: () => on("trait") && points() > 0, pet: () => on("pet") && (!me().pets.length || me().mats[4] >= G.pet.egg),
    research: () => on("research") && G.research.list.some((_, i) => { const n = me().research[i]; return n < G.research.max && enough([0, 0, 0, G.research.note[0] + G.research.note[1] * n, 0], kills(G.research.goldKills[0] + G.research.goldKills[1] * n)); }),
  };

  /** 판(가방 · 캐릭터 · 던전) 안의 단추. 처리했으면 true */
  async function click(d) {
    if ("sub" in d) { view[d.sub] = d.to; dex = null; K.redraw(true); }
    else if ("mats" in d) modal(`<h2>재료</h2><div style="text-align:left">${G.mats.map((m, i) => `<div class="li"><i>${ic(MAT[i])}</i><div>${m.name} ${num(me().mats[i])}<small>${m.from}</small></div></div>`).join("")}</div><p class="muted" style="margin-top:8px">오늘의 축복 지역은 <b class="goldt" style="font-weight:400">${B.zones[me().bless].name}</b>! 거기서 사냥하면 재료가 ${G.bless.mats}배, 경험치와 골드도 ${G.bless.pct}% 더 나와요.</p>`);
    else if ("cut" in d) { const r = +d.cut; if (cut.has(r)) cut.delete(r); else cut.add(r); K.redraw(); }
    else if ("scrap" in d) {
      const l = scrap().slice(0, 100);
      modal(`<h2>한꺼번에 분해하기</h2><p>${l.length}개를 분해해요. 분해한 장비는 되돌릴 수 없어요.</p><div class="loot">${l.slice(0, 12).map((i) => tile(i, "disabled")).join("")}${l.length > 12 ? `<p class="muted" style="align-self:center">외 ${l.length - 12}개</p>` : ""}</div><div class="btns"><button class="btn dim" data-do="close">그만두기</button><button class="btn gold" data-do="yes">분해하기</button></div>`,
        { yes: async () => { if (await act("salvage", { ids: l.map((i) => i.id) })) { sound("coin"); K.closeModal(); } } });
    }
    else if ("mkset" in d) { mk.set = +d.mkset; K.redraw(); }
    else if ("mkslot" in d) { mk.slot = +d.mkslot; K.redraw(); }
    else if ("craft" in d) { const r = await act("craft", { set: mk.set, slot: mk.slot }); if (r) r.items.forEach(K.gotItem); }
    else if ("odds" in d) odds(d.odds === "" ? null : +d.odds);
    else if ("page" in d) { page = +d.page; K.redraw(); }
    else if ("bk" in d) { bk = +d.bk; K.redraw(); }
    else if ("trait" in d) { if (await act("trait", { i: +d.trait })) sound("ok"); }
    else if ("treset" in d) modal('<h2>특성 다시 찍기</h2><p>지금 직업의 특성 점수를 모두 돌려받아요.</p><div class="btns"><button class="btn dim" data-do="close">그만두기</button><button class="btn gold" data-do="yes">다시 찍기</button></div>', { yes: async () => { if (await act("trait_reset")) { sound("ok"); K.closeModal(); } } });
    else if ("egg" in d) await hatch();
    else if ("pet" in d) petBox(+d.pet);
    else if ("res" in d) { if (await act("research", { i: +d.res })) sound("ok"); }
    else if ("tw" in d) { floor += +d.tw; K.redraw(); }
    else if ("tower" in d) await climb(floor);
    else if ("special" in d) await specialEnter(d.special, "ans" in d ? +d.ans : undefined);
    else if ("relic" in d) { const i = +d.relic; if (await act("relic", { relic: i, on: !have(i)[2] })) sound("ok"); }
    else if ("mycode" in d) codeBox();
    else if ("recover" in d) recoverBox();
  }
  const PAGE = { forge, codex, trait, pet: pets, relic: relics, research };
  return {
    on, subs, page: (t) => on() && PAGE[view[t]] && subs(t) + PAGE[view[t]](), itemMore, itemDo, transBtn, useDust, rate, extra, mats, click, towerCard, tower, special, specialCard, specialName, gotRelic, towerOpen: () => on("tower"), climb, nextFloor: () => (floor = me().tower.best + 1),
    KINDS, hallPage, forgetHall: () => (hall = null), learn, code, recoverBox, account, soon, levelled, hello, dots: () => on() && ["trait", "pet", "research"].some((k) => dot[k]()),
    pet: () => { const p = on("pet") && me().pet != null && mine(me().pet); return p ? [G.pet.list[p[0]].art, p[3]] : [null, 0]; },
  };
};
