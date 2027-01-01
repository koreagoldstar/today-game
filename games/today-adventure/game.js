/** 오늘의 모험가 — 화면. 숫자는 모두 서버가 준 것만 확정으로 보여 준다. */
(() => {
  "use strict";
  const A = window.ADV_ART, B = window.ADV_BALANCE, NET = window.ADV_NET, STAGE = window.ADV_STAGE, SPR = window.ADV_SPRITE, STORY = window.ADV_STORY;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const num = (n) => Math.round(n || 0).toLocaleString("ko-KR");
  const short = (n) => (n >= 1e8 ? (n / 1e8).toFixed(1) + "억" : n >= 1e5 ? (n / 1e4).toFixed(1) + "만" : num(n));
  const clock = (s) => { s = Math.max(0, Math.floor(s)); const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : m ? `${m}분` : `${s}초`; };
  const memo = {};
  // 그림은 부를 때마다 새로 만든다: 같은 그라데이션 이름이 숨은 화면에 먼저 있으면 색이 빠진다
  const pic = (n) => `<img src="assets/ui/${n}.webp?v=1" alt="" draggable="false">`;
  const ic = pic;
  const job = () => (me && me.job) || 0;
  const kit = () => B.jobs[job()].skills;
  const itemArt = (s, t, j = job()) => (t === 0 ? pic("item-" + ["w" + j, "h" + j, "a" + j, "g0", "b0", "ring0"][s]) : A.item(s, t)); // shortcut: 첫 단계만 새 그림, 윗단계 장비를 구우면 바꾼다
  const mobArt = SPR.mobTag;
  const tiers = (eq) => Object.fromEntries(Object.entries(eq || {}).map(([s, i]) => [s, i.tier]));
  const heroArt = (c) => SPR.heroTag(c.equip, c.decor, c.job);
  const sceneBg = (z) => (memo["bg" + z] = memo["bg" + z] || A.scenes[z]().slice(0, 4).map((s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`).reverse().join(","));
  const itemName = (i, j = job()) => (i.uniq != null ? B.grow.uniques[i.uniq].name : (i.slot ? B.slots[i.slot].names : B.jobs[j].weapons)[i.tier]);
  const STAT = { atk: "공격력", def: "방어력", hp: "체력", crit: "치명타", aspd: "공격 속도" };
  const statText = (k, v) => (k === "crit" ? (v / 10).toFixed(1) + "%" : k === "aspd" ? (v / 100).toFixed(2) : num(v));
  const ERR = {
    net: "연결이 불안정해요. 잠시 뒤에 다시 해 주세요.", auth: "다시 접속해 주세요.", old: "게임이 새로워졌어요! 화면을 새로고침해 주세요.", bad_request: "처리하지 못했어요. 다시 해 주세요.", rate: "조금만 천천히 눌러 주세요.", locked: "아직 잠겨 있어요.", wrong: "문양이 맞지 않아요. 순서를 다시 살펴보세요!", full: `유물은 ${B.grow.relic.worn}개까지 낄 수 있어요. 하나를 먼저 빼 주세요.`,
    no_item: "장비를 찾을 수 없어요.", no_gold: "골드가 모자라요.", friend_full: "친구는 30명까지 등록할 수 있어요.", pot_full: `물약은 종류마다 ${B.shop.cap}개까지 들고 다닐 수 있어요.`, max: "이미 최고 단계예요.", bag_full: "가방이 가득 찼어요.", no_entry: "오늘 입장 횟수를 다 썼어요. 오전 9시에 다시 채워져요.", no_potion: "물약이 없어요. 마을 상점에서 살 수 있어요.", no_run: "끝난 전투예요.",
    not_ready: "아직 받을 수 없어요.", already: "이미 받았어요.", bad_name: "이름은 한글 · 영어 · 숫자 2~10자로 지어 주세요.", name_taken: "이미 있는 이름이에요.", no_mats: "재료가 모자라요.", no_point: "특성 점수가 모자라요.", too_soon: "이름은 하루에 한 번 바꿀 수 있어요.",
  };

  let me = null, bag = [], tab = "hunt", busy = false, battle = null, auto = store("auto") !== "0", nowAt = 0, nowSrv = 0;
  let place = "town", autoHunt = store("autohunt") === "1", killed = {}, today = { kills: 0, xp: 0, gold: 0, at: Date.now() };
  let view = { d: null, f: 1, sort: "power", r: -1, kind: "power", j: 0, bag: "", hero: "" };
  let hp = 1, hurtAt = 0; // 필드 체력 (0~1)
  let friends = []; // 내가 등록한 친구와 지금 있는 곳 (field: -1 마을, 0~ 사냥터, 없으면 쉬는 중)
  const popups = [];

  function store(k, v) { try { if (v === undefined) return localStorage.getItem("today-adventure-" + k); localStorage.setItem("today-adventure-" + k, v); } catch (_) { return null; } }

  // ───────────────────────── 소리 ─────────────────────────
  let ac = null;
  function tone(f, t, d, type = "triangle", v = 0.06, to = f) {
    const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t;
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    o.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(v, at);
    g.gain.exponentialRampToValueAtTime(0.0008, at + d);
    o.connect(g); g.connect(ac.destination);
    o.start(at); o.stop(at + d);
  }
  const SFX = {
    tap: () => tone(620, 0, 0.06, "sine", 0.05, 820),
    hit: () => tone(210, 0, 0.07, "square", 0.018, 90),
    crit: () => { tone(520, 0, 0.09, "sawtooth", 0.03, 180); tone(1200, 0, 0.08, "sine", 0.03, 700); },
    coin: () => { tone(1180, 0, 0.07, "sine", 0.03); tone(1570, 0.06, 0.12, "sine", 0.03); },
    loot: () => [660, 880, 1320].forEach((f, i) => tone(f, i * 0.08, 0.18)),
    legend: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.42, "triangle", 0.07)),
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, "triangle", 0.07)),
    potion: () => [420, 560, 760, 1010].forEach((f, i) => tone(f, i * 0.06, 0.12, "sine", 0.05)),
    skill: () => tone(300, 0, 0.25, "sawtooth", 0.04, 1200),
    guard: () => { tone(900, 0, 0.2, "sine", 0.06, 1500); tone(450, 0, 0.25, "triangle", 0.05); },
    heavy: () => tone(120, 0, 0.35, "square", 0.07, 40),
    boss: () => [110, 104, 98, 65].forEach((f, i) => tone(f, i * 0.28, 0.42, "sawtooth", 0.06)),
    win: () => [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, "triangle", 0.08)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.2, 0.4, "triangle", 0.06)),
    ok: () => [784, 1175].forEach((f, i) => tone(f, i * 0.07, 0.25, "triangle", 0.07)),
    fail: () => tone(260, 0, 0.3, "triangle", 0.06, 140),
  };
  function sound(n) {
    if (document.hidden || !(window.AudioContext || window.webkitAudioContext)) return;
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    SFX[n]();
  }

  // ───────────────────────── 작은 조각 ─────────────────────────
  const tile = (i, extra = "", j = job()) => `<button type="button" class="it r${i.r}" style="--c:${B.rarities[i.r].color}" ${extra} aria-label="${B.rarities[i.r].name} ${itemName(i, j)}${i.plus ? " +" + i.plus : ""}${i.lock ? " 잠금" : ""}">${itemArt(i.slot, i.tier, j)}${i.diff > 0 ? "<em>▲</em>" : ""}${i.lock ? `<s>${pic("lock")}</s>` : ""}${i.trans ? `<u>${"★".repeat(i.trans)}</u>` : ""}<b>${i.plus ? "+" + i.plus : "Lv" + i.lv}</b></button>`;
  function toast(html, color) {
    const d = document.createElement("div");
    d.className = "toast";
    if (color) d.style.setProperty("--c", color);
    d.innerHTML = html;
    const box = $("#toasts");
    box.append(d);
    while (box.children.length > 3) box.firstChild.remove();
    d.addEventListener("animationend", (e) => e.target === d && d.remove());
  }
  /** 팝업은 차례대로 하나씩 */
  function modal(html, on = {}, opt = {}) {
    popups.push({ html, on, opt });
    if ($("#modal").hidden) nextPopup();
  }
  function nextPopup() {
    const m = $("#modal"), p = popups[0];
    m.hidden = !p;
    m.classList.toggle("low", !!(p && p.opt.talk)); m.classList.toggle("map", !!(p && p.opt.map));
    m.innerHTML = p ? `<div class="modal-box" role="dialog" aria-modal="true">${p.opt.must || p.opt.talk ? "" : '<button type="button" class="x" data-do="close" aria-label="닫기">✕</button>'}<div class="modal-in">${p.html}</div></div>` : "";
    if (!p) return;
    if (p.opt.sound) sound(p.opt.sound);
    const b = m.querySelector(".btn:not(:disabled)");
    if (b && !m.querySelector("input")) b.focus({ preventScroll: true });
  }
  const repaint = (html) => { popups[0].html = html; nextPopup(); };
  function closeModal() { popups.shift(); nextPopup(); }
  $("#modal").addEventListener("click", async (e) => {
    const p = popups[0];
    if (!p) return;
    const b = e.target.closest("[data-do]");
    if (!b) { if (e.target.id === "modal" && !p.opt.must) closeModal(); return; }
    if (b.disabled) return;
    sound("tap");
    if (b.dataset.do === "close" && !p.on.close) return closeModal();
    b.disabled = true;
    try { await p.on[b.dataset.do](b); } finally { b.disabled = false; }
  });
  const gainRow = (g) => `<div class="gain"><span><i>${ic("quest")}</i>경험치 ${short(g.xp)}</span><span><i>${ic("gold")}</i>${short(g.gold)}</span></div>`;

  // ───────────────────────── 서버와 주고받기 ─────────────────────────
  async function act(action, payload, quiet) {
    if (busy && !quiet) return null;
    if (!quiet) busy = true;
    try {
      const claim = autoHunt && place === "field" ? null : { ...killed }; // 직접 잡은 만큼 서버에 알린다 (서버가 시간으로 한 번 더 확인)
      const r = await NET.call(action, claim ? { ...payload, hunted: claim } : payload);
      if (!r || !r.ok) { if (!quiet) { toast(ERR[(r && r.error) || "net"] || ERR.net, "#ff6b6b"); sound("fail"); } return null; }
      apply(r, claim);
      return r.data;
    } finally { if (!quiet) busy = false; }
  }
  let GROW = null; // 레벨 11부터 열리는 화면 (grow.js)
  const quest = (w) => B.missions.filter((m) => (!m.min || me.level >= m.min) && !!m.week === !!w);
  const canTake = (m) => { const q = me.missions[m.id]; return q && q[1] && !q[2]; };
  const stand = () => (place === "town" ? STAGE.town() : STAGE.hunt(me.hunt));
  function apply(r, claim) {
    const old = me;
    me = r.me;
    nowSrv = r.now; nowAt = performance.now();
    if (r.data.bag) bag = r.data.bag;
    GROW.learn(r.data.code);
    if (claim) for (const id in claim) killed[id] = Math.max(0, (killed[id] || 0) - claim[id]); else killed = {};
    const h = r.hunt;
    today.kills += h.kills; today.xp += h.xp; today.gold += h.gold;
    const loot = () => (h.off && h.kills > 0 ? offline(h) : (h.items || []).forEach(gotItem));
    if (battle || r.data.run) held.push(loot); // 획득 창이 전투를 가리지 않게 끝난 뒤에 보여 준다
    else loot();
    if (r.data.mats && !r.data.result) toast(`재료 ${GROW.mats(r.data.mats)}`); // 전투에서 얻은 것은 결과 창에 나온다
    if (old && me.level > old.level) { levelUp(old); GROW.levelled(old.level); }
    (r.got || []).forEach((g) => toast(`<i>${ic("rank")}</i>칭호 「${esc(g.title)}」 획득 · +${num(g.gold)}골드`));
    if (me.season && !popups.some((p) => p.opt.season)) seasonGift(me.season);
    store("look", JSON.stringify([Object.fromEntries([0, 1, 2, 3, 4].filter((i) => me.equip && me.equip[i]).map((i) => [i, 1])), me.decor, me.job || 0]));
    if (STAGE.scene) { STAGE.setHero(me.equip, me.decor, me.job); STAGE.setPet(...GROW.pet()); if (!battle) stand(); }
    render();
    if (!battle && !r.data.run) GROW.hello();
  }
  const held = [];
  const release = () => held.splice(0).forEach((f) => f());
  function gotItem(i) {
    if (i.sold) return toast(`가방이 가득 차서 ${esc(itemName(i))} 을(를) 팔았어요 · ${num(i.sold)}골드`);
    const r = B.rarities[i.r];
    if (i.first) toast(`<i>${ic("codex")}</i>이 세상에서 처음 찾은 장비예요! 명예의 전당에 이름이 남아요.`, r.color);
    if (i.r >= 2) return modal(`<p style="color:${r.color};font-size:18px">${r.name} 장비 획득!</p><div class="wow" style="--c:${r.color}">${tile(i, "disabled")}</div><h2 style="color:${r.color}">${itemName(i)}</h2><p>${lines(i)}${GROW.extra(i)}</p><div class="btns"><button class="btn dim" data-do="close">가방에 넣기</button><button class="btn gold" data-do="wear">바로 착용</button></div>`,
      { wear: async () => { if (await act("equip", { id: i.id })) { sound("ok"); closeModal(); } } }, { sound: i.r >= 3 ? "legend" : "loot" });
    toast(`${tile(i, "disabled")}<span>${itemName(i)} 획득!</span>`, r.color);
    sound("loot");
  }
  const lines = (i) => Object.keys(STAT).filter((k) => i[k]).map((k) => `${STAT[k]} +${statText(k, i[k])}`).join(" · ");
  function levelUp(old) {
    sound("level");
    if (STAGE.scene && !document.hidden) STAGE.levelUp();
    toast(`<i>${ic("power")}</i>레벨 ${me.level}! 공격력 +${me.atk - old.atk} · 체력 +${me.hp - old.hp}`);
    kit().forEach((s, i) => { if (!old.skills[i] && me.skills[i]) toast(`<i>${ic(s.id)}</i>새 스킬 「${s.name}」 배움!`); });
  }
  function offline(h) {
    const kept = h.items.filter((i) => !i.sold);
    modal(`<h2>다녀오셨어요?</h2><p>${clock(h.sec)} 동안 모험가가 몬스터 ${num(h.kills)}마리를 잡았어요.<br><span class="muted">자리를 비운 보상은 최대 8시간까지 쌓여요.</span></p>${gainRow(h)}${GROW.mats(h.mats)}${h.up ? `<p class="goldt">레벨이 ${h.up} 올랐어요!</p>` : ""}<div class="loot">${kept.map((i, n) => tile(i, `disabled style="--c:${B.rarities[i.r].color};animation-delay:${n * 0.07}s"`)).join("")}</div><div class="btns"><button class="btn gold" data-do="close">좋아요!</button></div>`, {}, { sound: "legend" });
  }
  function seasonGift(s) {
    const t = B.season.tiers.find((q) => q.max === 0 || s.rank <= q.max);
    modal(`<h2>지난주 시즌 결과</h2><div class="banner">${num(s.rank)}위</div><p>주간 경험치 ${num(s.xp)}</p><p class="goldt">${t.title ? `칭호 「${t.title}」 · ` : ""}프로필 테두리${t.decor ? " · 캐릭터 장식" : ""}</p><div class="btns"><button class="btn gold" data-do="take">보상 받기</button></div>`,
      { take: async () => { const ok = await act("season", { id: s.id }); if (ok) { sound("legend"); toast("시즌 보상을 받았어요. 캐릭터 탭에서 꾸밀 수 있어요."); } if (ok || !me.season) closeModal(); } }, { season: 1 });
  }

  // ───────────────────────── 위쪽 줄 · 사냥 ─────────────────────────
  let lastFace = "", lastGold = 0;
  function render() {
    $("#h-name").textContent = me.name;
    $("#h-lv").textContent = me.level;
    const pc = me.need ? Math.min(100, (me.xp / me.need) * 100) : 100;
    $("#h-xp").style.width = pc + "%";
    $("#h-xpt").textContent = me.need ? pc.toFixed(1) + "%" : "최고 레벨";
    $("#h-power b").textContent = short(me.power);
    $("#h-gold b").textContent = short(me.gold);
    if (me.gold > lastGold && lastGold) { const g = $("#h-gold"); g.classList.remove("bump"); void g.offsetWidth; g.classList.add("bump"); }
    lastGold = me.gold;
    const key = JSON.stringify([tiers(me.equip), me.decor, me.job]);
    if (key !== lastFace) { lastFace = key; $("#h-face i").innerHTML = heroArt(me); }
    $("#h-face i").className = me.frame ? "fr-" + me.frame : "";
    const claim = [...quest(), ...quest(1)].some(canTake);
    const dots = { hunt: claim || B.fields.some((_, i) => canQuest(i)), dungeon: me.raid.gift > 0 || !!me.raidRank, bag: bag.some((i) => i.diff > 0), rank: false, hero: kit().some((_, i) => canSkill(i)) || GROW.dots() };
    document.querySelectorAll("#tabs [data-tab]").forEach((b) => { b.classList.toggle("on", b.dataset.tab === tab); b.toggleAttribute("aria-current", b.dataset.tab === tab); b.classList.toggle("dot", dots[b.dataset.tab] && b.dataset.tab !== tab); });
    const inHunt = tab === "hunt", f = !!battle;
    $("#deck").hidden = !inHunt || f;
    $("#fight").hidden = $("#fight-top").hidden = !f;
    $("#panel").hidden = inHunt || f;
    $("#app").classList.toggle("fighting", f);
    $("#h-hpt").textContent = num(me.hp);
    $("#tabs").hidden = f;
    $("#ribbon").hidden = f;
    $("#ribbon span").textContent = place === "town" ? "새벽마을" : B.fields[hereF()].name;
    if (f) return;
    if (inHunt) drawDeck(claim); else drawPanel();
    fold(dots);
  }
  /** 사냥 화면의 정보 · 할 일 · 메뉴 묶음을 밀어 넣고 꺼내기. 마을과 사냥터를 따로 기억하고, 할 일은 처음에 넣어 둔다 (휴대폰 사냥터는 메뉴도) */
  const folded = () => (store("fold2-" + place) ?? (place === "field" && (innerWidth < 760 || innerHeight < 521) ? "side,bot" : "side")).split(",");
  let foldDots = {};
  function fold(dots = foldDots) {
    foldDots = dots;
    const shut = tab === "hunt" && !battle ? folded() : [], app = $("#app");
    for (const k of ["top", "side", "acts", "bot"]) {
      app.classList.toggle("fold-" + k, shut.includes(k));
      const b = $(`[data-fold="${k}"]`), dot = k === "side" ? dots.hunt || dots.hero || dots.dungeon || told() <= chapter() : k === "acts" ? hp < 0.35 && me.pot[0] > 0 : k === "bot" && (dots.bag || dots.hero || dots.dungeon);
      if (!b) continue;
      b.hidden = tab !== "hunt";
      b.setAttribute("aria-expanded", !shut.includes(k));
      b.setAttribute("aria-label", `${b.textContent} ${shut.includes(k) ? "꺼내기" : "넣기"}`);
      b.classList.toggle("dot", shut.includes(k) && !!dot);
    }
    app.style.setProperty("--tabs", $("#tabs").offsetHeight + "px");
    if (STAGE.scene && STAGE.scene.fit) { STAGE.scene.fit(); STAGE.scene.snap = false; } // 가려지는 만큼 화면 가운데를 다시 잡되 부드럽게
  }
  $("#game").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fold]");
    if (!b) return;
    const k = b.dataset.fold, now = folded().filter(Boolean);
    store("fold2-" + place, (now.includes(k) ? now.filter((q) => q !== k) : [...now, k]).join());
    sound("tap"); fold();
  });
  /** 할 일 줄: 받을 의뢰 보상 → 갈 만한 다음 사냥터 → 지금 사냥터의 탐험도 */
  function fieldGoal() {
    const all = B.fields.map((_, i) => i), gift = all.find(canQuest), now = hereF(), next = all.filter((i) => i > now && B.fields[i].lv[0] <= me.level && !fieldWhy(i)).pop();
    const [f, a, b] = gift != null ? [gift, `${B.fields[gift].name} 의뢰`, "보상을 받으세요!"] : next != null ? [next, `새 사냥터 ${B.fields[next].name}`, "내 레벨에 알맞아요. 가 볼까요?"] : [now, `${B.fields[now].name} 탐험 ${exp(now)[5]}%`, exp(now)[5] < 100 ? "정예 · 희귀 몬스터를 찾아보세요" : "모두 둘러봤어요!"];
    return `<button type="button" class="goal ${f === now && gift == null ? "" : "dot"}" data-go="field" data-f="${f}"><i>${ic("hunt")}</i><span>${a}<small>${b}</small></span></button>`;
  }
  function drawDeck(claim) {
    const h = me.hunt, cyc = h.ms.reduce((a, b) => a + b, 0) / 1000 / (h.eff / 100);
    const per = (k) => (h.mobs.reduce((a, id) => a + B.mobs[id][k], 0) / cyc) * 3600;
    const next = B.floors[me.floors] && nextFloor();
    const done = quest().filter((m) => (me.missions[m.id] || [])[1]).length;
    const said = autoHunt ? [["시간당 경험치", short(per("xp"))], ["시간당 골드", short(per("gold"))]] : [["잡은 몬스터", num(today.kills) + "마리"], ["얻은 경험치", short(today.xp)]];
    const town = place === "town", [ch, step] = goal();
    $("#deck").innerHTML = `<div class="track"><button type="button" class="goal main" data-go="story"><i>${ic("power")}</i><span>${ch}<small>${step}</small></span></button><button type="button" class="goal ${claim ? "dot" : ""}" data-go="quest"><i>${ic("quest")}</i><span>오늘의 퀘스트 ${done}/${quest().length}<small>${claim ? "보상을 받으세요!" : `${clock(me.resetIn - since())} 뒤 새로 바뀜`}</small></span></button>
      <button type="button" class="goal ${me.raid.gift || me.raidRank ? "dot" : ""}" data-go="raid"><i>${ic("rank")}</i><span>함께 보스 잡기<small>${me.raid.gift || me.raidRank ? "보상을 받으세요!" : `오늘 ${me.raid.left}번 남음`}</small></span></button>
      ${kit().some((_, i) => canSkill(i)) ? `<button type="button" class="goal dot" data-go="skill"><i>${ic(kit()[0].id)}</i><span>스킬 강화<small>지금 키울 수 있어요!</small></span></button>` : ""}
      ${me.code ? "" : `<button type="button" class="goal dot" data-go="code"><i>${ic("lock")}</i><span>복구 코드 만들기<small>기기를 바꿔도 이어할 수 있어요</small></span></button>`}
      ${fieldGoal()}${next && !town ? `<button type="button" class="goal" data-go="next"><i>${ic("dungeon")}</i><span>${B.dungeons[next.d].name} ${next.f}층<small>권장 ${num(next.power)} · 나 <b class="${me.power >= next.power ? "up" : "down"}">${num(me.power)}</b></small></span></button>` : ""}${town ? "" : `<div class="goal stat"><span>${said.map(([a, b]) => `${a} <b>${b}</b>`).join(" · ")}<small>확정 전 보상 <b id="pend">-</b></small>${h.eff < 100 ? `<small class="down">몬스터가 버거워 사냥 속도가 ${h.eff}%예요.<br>장비를 키우거나 쉬운 지역으로 가 보세요.</small>` : ""}</span></div>`}<button type="button" class="fold" data-fold="side">할 일</button></div>
      <div class="acts">${!town ? `<button type="button" class="fold" data-fold="acts">스킬</button><div class="pots field-sk"><span class="mana" role="img" aria-label="마나"><i id="fs-mp"></i></span>${[0, 1].map((i) => `<button type="button" class="sk pt" data-p="${i}" aria-label="${i ? "마나" : "체력"} 물약 마시기"><span class="d">${ic("potion" + i)}<u></u></span><b>${me.pot[i]}</b></button>`).join("")}${skillRow(me.skills, "k")}</div>` : ""}${town ? `<button type="button" class="act" data-out><i>${ic("hunt")}</i>사냥 나가기</button><button type="button" class="act auto" data-hi><i><b>인사</b></i>인사하기</button><button type="button" class="act" data-hit><i>${ic("quest")}</i>말 걸기 <span class="kbd">Space</span></button>` : `<button type="button" class="act auto" data-home><i><b>마을</b></i>돌아가기</button><button type="button" class="act auto ${autoHunt ? "on" : ""}" data-auto aria-pressed="${autoHunt}"><i><b>AUTO</b></i>자동 사냥 <span class="kbd">Q</span></button><button type="button" class="act" data-hit><i>${itemArt(0, 0)}</i>공격 <span class="kbd">Space</span></button>`}</div>`;
    paintPend(); paintField();
  }
  const since = () => (performance.now() - nowAt) / 1000;
  const nextFloor = () => { for (let d = 0; d < B.dungeons.length; d++) if (me.dungeons[d].best < 10) return B.floors[d * 10 + me.dungeons[d].best]; return null; };
  const paintPend = () => { const p = $("#pend"), n = Object.values(killed).reduce((a, b) => a + b, 0); if (p) p.textContent = n ? `${n}마리` : "-"; };
  // ───────────────────────── 마을 ↔ 사냥터 ─────────────────────────
  const wipe = () => { const w = $("#stage-wrap"); w.classList.remove("wipe"); void w.offsetWidth; w.classList.add("wipe"); };
  function travel(to) {
    if (place === to || battle) return;
    act("sync", {}, true); // 떠나기 전까지 잡은 것을 정산
    place = to; tab = "hunt"; killed = {}; moved();
    wipe(); stand(); render();
    toast(to === "town" ? "새벽마을에 돌아왔어요." : `${B.fields[hereF()].name}${autoHunt ? " · 자동 사냥 중" : " · 몬스터를 누르면 싸워요"}`);
  }
  const setHunt = () => {
    act("sync", {}, true); // 지금까지 잡은 것은 바꾸기 전 방식으로 정산
    autoHunt = !autoHunt; store("autohunt", autoHunt ? "1" : "0");
    sound("tap"); toast(autoHunt ? "자동 사냥을 켰어요. 모험가가 스스로 사냥해요!" : "직접 사냥! 몬스터를 누르거나 공격 단추를 누르세요.");
    render();
  };
  /** 사냥터 스킬 단추: 다시 쓰기 시간 · 마나 */
  function paintField() {
    const el = $(".field-sk"), k = el && STAGE.scene && STAGE.scene.sk;
    if (!k) return;
    $("#fs-mp").style.width = k.mp / B.fight.mpMax * 100 + "%";
    el.querySelectorAll("[data-k]").forEach((b, i) => {
      const s = kit()[i], u = b.querySelector("u");
      if (!me.skills[i]) return;
      u.style.setProperty("--p", (k.cd[i] / s.cd) * 100 + "%");
      u.textContent = k.cd[i] > 0 ? Math.ceil(k.cd[i] / 10) : "";
      b.classList.toggle("off", !k.cd[i] && k.mp < STAGE.scene.cost(i));
    });
    el.querySelectorAll("[data-p]").forEach((b, i) => {
      const left = Math.max(0, potAt[i] - Date.now()) / 100, u = b.querySelector("u");
      u.style.setProperty("--p", (left / B.shop.cd) * 100 + "%");
      u.textContent = left ? Math.ceil(left / 10) : "";
      b.classList.toggle("off", !me.pot[i]);
      b.classList.toggle("now", !i && hp < 0.35 && !left && me.pot[0] > 0);
    });
  }
  setInterval(() => !document.hidden && !battle && tab === "hunt" && place === "field" && me && paintField(), 100);
  function fieldSkill(i) {
    if (!me.skills[i]) return toast(`「${kit()[i].name}」 스킬은 레벨 ${kit()[i].minLevel}에 배워요.`);
    if (STAGE.cast(i)) paintField();
  }
  /** 사냥터에서 물약 마시기: 개수는 서버가 줄인다 */
  const potAt = [0, 0]; // 다시 마실 수 있는 때
  async function drink(i) {
    const k = STAGE.scene.sk;
    if (!me.pot[i]) return toast(ERR.no_potion);
    if (Date.now() < potAt[i]) return;
    if (i ? k.mp >= B.fight.mpMax : hp >= 1) return toast(i ? "마나가 가득해요." : "체력이 가득해요.");
    if (!(await act("drink", { i }))) return;
    potAt[i] = Date.now() + B.shop.cd * 100;
    if (i) k.mp = Math.min(B.fight.mpMax, k.mp + B.shop.mana); else hp = Math.min(1, hp + B.shop.heal / 100);
    sound("potion"); paintField();
  }
  /** 직접 사냥하다 체력이 다하면 마을로. 잃는 것은 없다 */
  function faint() {
    hp = 0.5; travel("town"); sound("lose");
    modal(`<h2>잠깐 쓰러졌어요</h2><p>마을 사람들이 데려다주었어요. 잃은 것은 없어요!<br>체력이 줄면 <b class="goldt" style="font-weight:400">체력 물약</b>을 마시거나, 잠시 물러나 쉬어 주세요.</p><div class="btns"><button class="btn dim" data-do="close">알겠어요</button><button class="btn gold" data-do="buy">물약 사기</button></div>`, { buy: () => { closeModal(); shop(); } });
  }
  // ───────────────────────── 세계 지도 ─────────────────────────
  const SPOT = [[24.4, 76.6], [74.8, 73.8], [25.6, 60], [75.2, 56.6], [50, 45.3], [22.6, 27.5], [77.4, 24.1], [47, 10.9]], HOME = [50.6, 89.1]; // worldmap.webp 안의 자리(%)
  // 예전에 이미 들어갈 수 있던 지역(oldZone)은 레벨을 다시 묻지 않는다. 서버의 zone_open · field_open 과 같은 규칙
  const young = (z, i) => me.level < z.minLevel && i > me.oldZone;
  const zoneWhy = (z) => (young(z, B.zones.indexOf(z)) ? `레벨 ${z.minLevel}부터 갈 수 있어요` : me.floors < z.needBoss * 10 ? `${B.dungeons[z.needBoss - 1].name} 던전 보스를 먼저 이겨야 해요` : "");
  const exp = (f) => me.explore[f] || [0, 0, 0, [], 0, 0]; // [처치, 정예, 희귀, 만난 몬스터, 받은 의뢰(비트), 탐험도]
  const hereF = () => me.hunt.zone * 4 + me.hunt.spot;
  const fieldWhy = (f) => {
    const F = B.fields[f], z = zoneWhy(B.zones[F.zone]), left = f % 4 ? B.explore.openKills - exp(f - 1)[0] : 0;
    return me.explore[f] ? "" : z || (!F.spot || me.level >= F.skip ? "" : me.level < F.minLevel ? `레벨 ${F.minLevel}부터 갈 수 있어요` : left > 0 ? `${B.fields[f - 1].name}에서 ${left}마리를 더 잡거나 레벨 ${F.skip}이 되면 열려요` : "");
  };
  const canQuest = (f) => { const x = exp(f), v = { kills: x[0], elites: x[1], rares: x[2], pct: x[5] }; return !!me.explore[f] && B.explore.quests.some((q, i) => v[q.type] >= q.n && !((x[4] >> i) & 1)); };
  /** 지역 지도 위의 자리: 나 · 몬스터 · 마을 사람 · 다른 지역으로 가는 길. zoom 이 있으면 나를 가운데 두고 크게 */
  function drawArea(cv, zoom) {
    const S = STAGE.scene;
    if (!S || !S.hero || !S.maps[S.place]) return;
    const pic = S.overview(), W = cv.width, H = cv.height, g = cv.getContext("2d"), m = S.map, k = (W / pic.width) * (zoom ? (zoom * m.w) / 30 : 1);
    const at = (o) => [((o.x + m.w / 2) / m.w) * pic.width * k, ((m.h / 2 - o.y) / m.h) * pic.height * k], [hx, hy] = at(S.hero), lim = (v, max) => Math.min(Math.max(0, v), Math.max(0, max));
    const ox = zoom ? lim(hx - W / 2, pic.width * k - W) : 0, oy = zoom ? lim(hy - H / 2, pic.height * k - H) : 0;
    g.drawImage(pic, ox / k, oy / k, W / k, H / k, 0, 0, W, H);
    const dot = (o, r, c) => { const [x, y] = at(o); g.beginPath(); g.arc(x - ox, y - oy, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = r * 0.4; g.strokeStyle = "#fff"; g.stroke(); return [x - ox, y - oy]; };
    const name = (t, [x, y], c) => { if (zoom) return; g.font = "22px Jua, sans-serif"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "#2b1d33"; const w = g.measureText(t).width / 2 + 6; x = Math.min(W - w, Math.max(w, x)); y = y < 60 ? y + 34 : y - 18; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
    const u = zoom ? 7 : 9;
    if (S.mode === "hunt") S.mobs.forEach((q) => q.dead || dot(q, u * (q.D.kind ? 1.25 : zoom ? 1 : 0.6), ["", "#c23bff", "#ffe45c"][q.D.kind || 0] || S.danger(q.D.lv - me.level)));
    friends.forEach((f) => { if (f.field === (place === "town" ? -1 : hereF())) { const g = S.guests.get(f.id); name(f.name, dot(g && g.im ? g : f, u, "#ff5fae"), "#ffd3e8"); } }); // 이웃은 그리지 않고 친구만
    if (place === "town") { S.folk.forEach((a) => name(STORY.folk[a.n].split(" ").pop(), dot(a, u, "#3fb765"), "#d5ffd9")); name("사냥터", dot({ x: 0, y: 11.6 }, u * 1.3, "#f5a623"), "#ffe28a"); }
    if (S.mode === "hunt" && !zoom) for (const id of S.kinds) { // 종마다 모여 사는 높이에 레벨을 적는다
      const y = ((m.h / 2 - S.band(id)) / m.h) * H, t = "Lv." + B.mobs[id].lv, i = S.kinds.indexOf(id);
      g.font = "20px Jua, sans-serif"; g.textAlign = i % 2 ? "right" : "left"; g.lineWidth = 5; g.strokeStyle = "#2b1d33"; g.strokeText(t, i % 2 ? W - 10 : 10, y); g.fillStyle = S.danger(B.mobs[id].lv - me.level); g.fillText(t, i % 2 ? W - 10 : 10, y);
    }
    S.exits.forEach((e) => name(STAGE.exitName(e.to).split("\n")[0], dot(e, u * 1.3, "#f5a623"), "#ffe28a"));
    const p = dot(S.hero, u * 1.35, "#2f7bff"); // 나: 파란 점 + 퍼지는 고리
    g.beginPath(); g.arc(p[0], p[1], u * (1.8 + (performance.now() / 500) % 1.6), 0, 7); g.strokeStyle = "#2f7bff"; g.lineWidth = 3; g.stroke();
    name("나", p, "#fff");
  }
  setInterval(() => {
    if (document.hidden || battle || !me) return;
    const big = $("#area");
    if (big) drawArea(big); else if (tab === "hunt" && !$("#app").classList.contains("fold-top")) drawArea($("#mini"), 2.6);
  }, 150);
  $("#modal").addEventListener("pointerdown", (e) => {
    if (e.target.id !== "area") return;
    const q = e.target.getBoundingClientRect(), { w, h } = STAGE.scene.map;
    sound("tap"); closeModal();
    STAGE.scene.walkTo({ x: ((e.clientX - q.left) / q.width) * w - w / 2, y: h / 2 - ((e.clientY - q.top) / q.height) * h });
  });
  STAGE.exitName = (to) => (to < 0 ? "새벽마을" : B.fields[to].name + (me && fieldWhy(to) ? `\n(${zoneWhy(B.zones[to >> 2]) && !young(B.zones[to >> 2], to >> 2) ? "던전 보스를 이기면 열려요" : me.level < B.fields[to].minLevel ? `Lv.${B.fields[to].minLevel}부터` : "이곳을 더 둘러보면 열려요"})` : ""));
  // 사냥터 끝의 길로 걸어 들어감
  STAGE.on("exit", async (to) => {
    if (to < 0) return travel("town");
    if (fieldWhy(to)) await act("sync", {}, true); // 방금 잡은 것까지 세어 다시 본다
    const why = fieldWhy(to);
    if (why) return toast(why + ".");
    STAGE.scene.via = hereF();
    if (!(await act("zone", { zone: to >> 2, spot: to & 3 }))) { STAGE.scene.via = null; return; }
    killed = {}; moved(); render(); wipe(); toast(`${B.fields[to].name}에 도착했어요!`);
  });
  /** 사냥터 하나의 몬스터 그림: 아직 못 만난 것은 그림자로 */
  const book = (f, n) => { const seen = exp(f)[3]; return `<div class="book">${B.fields[f].mobs.map((i) => { const m = B.mobs[i], got = seen.includes(i); return `<figure class="${got ? "" : "unseen"} k${m.kind || 0}"><div class="live">${mobArt(m.art, m.tint)}</div>${got || !m.kind ? m.name : "???"}<small>${["", "정예 · ", "희귀 · "][m.kind || 0]}Lv.${m.lv}</small>${n ? `<small>${num(n[i] || 0)}마리</small>` : ""}</figure>`; }).join("")}</div>`; };
  function worldMap(_, to) {
    if (battle || !me || popups.length) return;
    let area = to == null && tab === "hunt"; // 먼저 내가 있는 곳을 보여 준다
    sound("tap");
    const here = place === "town" ? -1 : hereF(), hz = here < 0 ? -1 : here >> 2;
    let on = to ?? here, f = to ?? (here < 0 ? hereF() : here); // on: 고른 곳(사냥터, 마을은 -1)
    const pin = (i, name, [x, y], why) => { const now = i === (on < 0 ? -1 : on >> 2), all = i < 0 ? 0 : Math.floor([0, 1, 2, 3].reduce((n, k) => n + exp(i * 4 + k)[5], 0) / 4); return `<button type="button" class="pin ${now ? "on" : ""} ${why ? "lock" : ""} ${i === hz ? "here" : ""}" style="left:${x}%;top:${y}%" data-do="see" data-z="${i}" aria-label="${name}${i === hz ? " · 지금 여기" : ""}${why ? " · " + why : ""}">${i === hz ? "<em>지금 여기</em>" : ""}${name}<small>${i < 0 ? "상점 · 길드 · 대장간" + pals([-1]) : why ? `Lv.${B.zones[i].minLevel} 잠김` : `탐험 ${all}%${[0, 1, 2, 3].some((k) => canQuest(i * 4 + k)) ? " · 보상!" : ""}${pals([0, 1, 2, 3].map((k) => i * 4 + k))}`}</small></button>`; };
    /** 숨겨진 곳: 그 지역 사냥터 넷을 충분히 둘러보면 찾을 수 있다 */
    const secret = (z) => {
      const i = B.explore.secrets.findIndex((q) => q.zone === z), q = B.explore.secrets[i], need = B.explore.secretPct;
      if (!q || !GROW.on("relic")) return "";
      if (me.secrets.includes(i)) return `<div class="secret"><b>${q.name}</b><p>${q.about}</p></div>`;
      const n = [0, 1, 2, 3].filter((k) => exp(z * 4 + k)[5] >= need).length;
      return `<div class="secret"><b>숨겨진 곳의 소문</b><p>${q.hint}</p><p class="muted">사냥터 네 곳을 모두 ${need}% 이상 둘러보면 찾을 수 있어요 · ${n}/4</p>${n === 4 ? `<button type="button" class="btn sm gold" data-do="secret" data-i="${i}">찾아보기</button>` : ""}</div>`;
    };
    const about = () => {
      if (on < 0) return `<h3>새벽마을</h3><p>물약과 장비를 사고, 이야기를 듣고, 전직할 수 있는 안전한 곳이에요.</p>`;
      const F = B.fields[on], z = F.zone, x = exp(on), why = fieldWhy(on), set = B.grow.sets[z], floor = B.floors.find((q) => q.lv >= F.lv[0]) || B.floors[B.floors.length - 1], v = { kills: x[0], elites: x[1], rares: x[2], pct: x[5] };
      return `<div class="spots">${[0, 1, 2, 3].map((k) => { const i = z * 4 + k, q = B.fields[i], w = fieldWhy(i); return `<button type="button" class="${i === on ? "on" : ""} ${w ? "lock" : ""} ${canQuest(i) ? "dot" : ""}" data-do="pick" data-f="${i}" aria-pressed="${i === on}">${q.name}<small>${w ? "잠김 · " : ""}Lv.${q.lv[0]}~${q.lv[1]}${w ? "" : ` · ${exp(i)[5]}%`}${pals([i])}</small></button>`; }).join("")}</div>
        <h3>${F.name}</h3><p>${F.about}</p><p class="muted">권장 전투력 ${num(floor.power)} · 나 <b class="${me.power >= floor.power ? "up" : "down"}">${num(me.power)}</b></p>
        <div class="bar ex"><i style="transform:scaleX(${x[5] / 100})"></i><span>탐험도 ${x[5]}%</span></div>${book(on)}
        <p class="muted">${me.level >= B.grow.open.forge ? `${set.name} 세트가 나와요 · 희귀 몬스터는 꼭 세트를 주고, ${B.explore.uniqPct}% 확률로 「${B.grow.uniques[B.grow.rareUniq[z]].name}」도 줘요.` : "희귀 몬스터는 꼭 장비를 하나 떨어뜨려요."} 정예와 희귀는 직접 사냥할 때 잡을 수 있어요.</p>
        ${why ? "" : `<div class="fq">${B.explore.quests.map((q, i) => { const got = (x[4] >> i) & 1, ok = v[q.type] >= q.n; return `<div class="li ${got ? "no" : ""}"><div>${q.name}<small>${got ? "보상을 받았어요" : `${num(Math.min(v[q.type], q.n))} / ${num(q.n)}`}</small></div>${got ? "" : `<button type="button" class="btn sm ${ok ? "gold" : "dim"}" data-do="claim" data-i="${i}" ${ok ? "" : "disabled"}>받기</button>`}</div>`; }).join("")}</div>`}
        ${secret(z)}<p>던전의 왕 <b class="goldt" style="font-weight:400">${B.bosses[z].name}</b></p>${GROW.on() && me.bless === z ? `<p class="up">오늘의 축복! 재료 ${B.grow.bless.mats}배 · 경험치와 골드 +${B.grow.bless.pct}%</p>` : ""}`;
    };
    const tabs = () => `<div class="wrap map-tabs">${[["area", "내 위치"], ["world", "세계 지도"]].map(([k, n], i) => `<button type="button" class="btn sm ${area === !i ? "gold" : "dim"}" data-do="${k}" aria-pressed="${area === !i}">${n}</button>`).join("")}</div>`;
    const html = () => {
      if (area) return `${tabs()}<h2>${here < 0 ? "새벽마을" : B.fields[here].name}</h2><canvas id="area" width="560" height="${STAGE.scene.overview().height}" role="img" aria-label="지역 지도: 누른 곳으로 걸어가요"></canvas><p class="key"><i style="--c:#2f7bff"></i>나 ${here < 0 ? '<i style="--c:#3fb765"></i>마을 사람 <i style="--c:#ff5fae"></i>친구' : '<i style="--c:#c4ccd6"></i>쉬운 <i style="--c:#fff"></i>알맞은 <i style="--c:#ff7d66"></i>위험한 몬스터 <i style="--c:#c23bff"></i>정예 <i style="--c:#ffe45c"></i>희귀 <i style="--c:#ff5fae"></i>친구'} <i style="--c:#f5a623"></i>다른 곳으로 가는 길</p><p class="muted">지도를 누르면 그곳으로 걸어가요.</p>${palList()}`;
      const why = on >= 0 && fieldWhy(on);
      return `${tabs()}<div class="wmap"><div class="wm">${pin(-1, "새벽마을", HOME, "")}${B.zones.map((z, i) => pin(i, z.name, SPOT[i], zoneWhy(z))).join("")}</div><div class="wm-info">${about()}${palList()}<div class="btns">${on >= 0 && !zoneWhy(B.zones[on >> 2]) ? '<button class="btn" data-do="dg">던전 보기</button>' : ""}<button class="btn gold" data-do="go" ${why || on === here ? "disabled" : ""}>${why || (on === here ? "지금 여기예요" : "이곳으로 가기")}</button></div></div></div>`;
    };
    const again = () => { const y = $("#modal .modal-in").scrollTop; repaint(html()); $("#modal .modal-in").scrollTop = y; };
    const flip = (v) => () => { area = v; repaint(html()); if (v) drawArea($("#area")); };
    modal(html(), {
      area: flip(true), world: flip(false), pal: (b) => { closeModal(); peek(b.dataset.id); },
      see: (b) => { const z = +b.dataset.z; on = z < 0 ? -1 : z === f >> 2 ? f : z * 4; again(); }, // 지역을 누르면 그 지역의 첫 사냥터 (내가 있는 지역이면 그 사냥터)
      pick: (b) => { on = f = +b.dataset.f; again(); },
      claim: async (b) => { const d = await act("quest", { field: on, i: +b.dataset.i }); if (d) { sound("win"); toast(`<i>${ic("quest")}</i>의뢰 보상! 경험치 ${short(d.xp)} · 골드 ${short(d.gold)}`); (d.items || []).forEach(gotItem); again(); } },
      secret: async (b) => { const q = B.explore.secrets[+b.dataset.i], d = await act("secret", { i: +b.dataset.i }); if (d) { closeModal(); modal(`<h2>${q.name}</h2><p>${q.about}</p>${GROW.mats(d.mats)}<p class="goldt">칭호 「${esc(d.title)}」 을(를) 얻었어요!</p><div class="btns"><button class="btn gold" data-do="close">좋아요!</button></div>`, {}, { sound: "legend" }); GROW.gotRelic(d); } },
      dg: () => { closeModal(); view.d = on >> 2; view.f = Math.min(10, me.dungeons[view.d].best + 1); go("dungeon"); },
      go: async () => {
        if (on >= 0 && on !== hereF() && !(await act("zone", { zone: on >> 2, spot: on & 3 }))) return;
        closeModal(); tab = "hunt";
        const to = on < 0 ? "town" : "field";
        moved();
        if (place === to) { render(); toast(`${B.fields[on].name}에 도착했어요!`); } else travel(to);
      },
    }, { map: 1 });
    if (area) drawArea($("#area"));
  }
  $("#ribbon").addEventListener("click", worldMap);
  $("#deck").addEventListener("pointerdown", (e) => { const s = e.target.closest("[data-k]"); if (s) return fieldSkill(+s.dataset.k); const q = e.target.closest("[data-p]"); if (q) return drink(+q.dataset.p); if (e.target.closest("[data-hit]")) STAGE.attack(); });
  $("#deck").addEventListener("click", async (e) => {
    if (e.target.closest("[data-out]")) { sound("tap"); return travel("field"); }
    if (e.target.closest("[data-home]")) { sound("tap"); return travel("town"); }
    if (e.target.closest("[data-hi]")) return sayHi();
    if (e.target.closest("[data-auto]")) return setHunt();
    if (e.target.closest("[data-hit]")) return e.detail === 0 && STAGE.attack();
    if (e.target.closest("[data-k]")) return e.detail === 0 && fieldSkill(+e.target.closest("[data-k]").dataset.k);
    if (e.target.closest("[data-p]")) return e.detail === 0 && drink(+e.target.closest("[data-p]").dataset.p);
    const g = e.target.closest("[data-go]");
    if (g) {
      sound("tap");
      if (g.dataset.go === "field") return worldMap(0, +g.dataset.f);
      if (g.dataset.go === "quest") return quests();
      if (g.dataset.go === "raid") return raidBox();
      if (g.dataset.go === "code") return GROW.click({ mycode: "" });
      if (g.dataset.go === "skill") { go("hero"); const c = $("#panel [data-skill]"); return c && c.closest(".card").scrollIntoView(); }
      if (g.dataset.go === "story") return told() <= chapter() ? (place === "town" ? STAGE.scene.meet(STAGE.scene.folk.find((a) => a.n === "elder")) : travel("town")) : say("elder", [goal(true)]);
      const n = nextFloor();
      view.d = n.d; view.f = n.f;
      go("dungeon");
    }
  });
  // ───────────────────────── 마을 · 사냥터에서 만나기 ─────────────────────────
  // 자유롭게 글을 쓰는 창은 없다: 정해진 말의 번호만 주고받는다
  let hi = null, meetT = 0;
  const pals = (l) => { const n = friends.filter((f) => l.includes(f.field)).length; return n ? `<br>친구 ${n}명` : ""; };
  const palList = () => (friends.length ? `<p>내 친구</p><div class="wrap">${friends.map((f) => `<button type="button" class="btn sm dim" data-do="pal" data-id="${f.id}">${esc(f.name)}<small style="display:block">${f.field == null ? "쉬는 중" : f.field < 0 ? "새벽마을" : B.fields[f.field].name}</small></button>`).join("")}</div>` : '<p class="muted">사람을 눌러 친구로 등록하면 지도에 보여요.</p>');
  /** 다른 곳으로 옮겼다: 곧 다시 물어본다 */
  function moved() { clearTimeout(meetT); meetT = setTimeout(meet, 1500); }
  async function meet() {
    clearTimeout(meetT);
    const S = STAGE.scene;
    let more = false;
    const at = () => (!me || battle || !S || !S.hero ? null : place === "town" ? (S.mode === "town" ? -1 : null) : S.mode === "hunt" && S.h.info.zone * 4 + S.h.info.spot === hereF() ? hereF() : null), on = at();
    if (on != null && !document.hidden) {
      const say = hi; hi = null;
      const r = await NET.ask("town", { x: +S.hero.x.toFixed(1), y: +S.hero.y.toFixed(1), field: on >= 0, ...(say == null ? {} : { say }) });
      if (r && r.ok && at() === on) {
        STAGE.others(r.data.who);
        more = r.data.n > 0;
        friends = r.data.friends || [];
      }
    }
    clearTimeout(meetT);
    meetT = setTimeout(meet, more ? 2500 : on >= 0 ? 8000 : 5000); // 사냥터에 혼자 있으면 뜸하게
  }
  function sayHi() {
    sound("tap");
    modal(`<h2>인사하기</h2><div class="says">${STORY.says.map((t, i) => `<button type="button" class="btn dim" data-do="say" data-i="${i}">${t}</button>`).join("")}</div><p class="muted" style="font-size:13px;margin-top:8px">마을에 있는 사람들에게 보여요.</p>`, { say: (b) => { closeModal(); hi = +b.dataset.i; STAGE.speak(STORY.says[hi]); meet(); } });
  }
  STAGE.says = STORY.says;
  STAGE.on("pal", (id) => { if (!popups.length) { sound("tap"); peek(id); } });
  meetT = setTimeout(meet, 1500);
  // ───────────────────────── 이야기 · 마을 사람 ─────────────────────────
  /** 지금 장 = 이긴 던전 보스 수 */
  const chapter = () => me.dungeons.findIndex((d) => d.best < 10) + 1 ? me.dungeons.findIndex((d) => d.best < 10) : me.dungeons.length;
  const told = () => +store("told") || 0; // 촌장에게 들은 장 수 (이 기기에만)
  function goal(hint) {
    const c = chapter(), C = STORY.chapters[c], t = C ? `${c + 1}장 · ${C.name}` : "길잡이 별";
    if (told() <= c) return hint ? "" : [t, c ? "촌장에게 별 조각 가져다주기" : "촌장 하람과 이야기하기"];
    if (!C) return hint ? STORY.end[0] : [t, "다시 빛나는 별 아래에서"];
    const lv = Math.max(3, B.dungeons[c].minLevel), train = me.level < lv && !me.dungeons[c].best;
    return hint ? STORY.hint[train ? "train" : "boss"] : [t, train ? `레벨 ${lv}까지 수련하기 · 지금 ${me.level}` : `${B.dungeons[c].name}의 왕 이기기 · ${me.dungeons[c].best}/10층`];
  }
  /** 대화창: 한 마디씩. end 는 마지막 마디의 단추들 [이름, 할 일] */
  function say(who, lines, end = []) {
    let i = 0;
    const last = () => i === lines.length - 1;
    const html = () => `<div class="talk"><span class="who live">${SPR.mobTag("npc-" + who)}</span><h2>${STORY.folk[who]}</h2><p>${lines[i]}</p></div><div class="btns">${last() ? `${end.map(([n], k) => `<button class="btn ${k ? "" : "gold"}" data-do="end" data-k="${k}">${n}</button>`).join("")}<button class="btn dim" data-do="close">${end.length ? "다음에" : "알겠어요"}</button>` : '<button class="btn gold" data-do="next">다음</button>'}</div>`;
    modal(html(), { next: () => { i++; popups[0].html = html(); nextPopup(); }, end: (b) => { closeModal(); end[+b.dataset.k][1](); } }, { talk: 1 });
  }
  function talk(who) {
    if (popups.length || battle) return;
    sound("tap");
    if (who === "elder") {
      const c = chapter(), C = STORY.chapters[c];
      if (told() > c) return say(who, [goal(true)], [["사냥 나가기", () => travel("field")]]);
      const lines = [...(c ? [STORY.chapters[c - 1].done] : []), ...(C ? C.ask : STORY.end)];
      store("told", c + 1); render();
      if (c) sound("legend");
      return say(who, lines, [["사냥 나가기", () => travel("field")]]);
    }
    if (who === "kid") return say(who, [STORY.talk.kid[Math.floor(Math.random() * STORY.talk.kid.length)]]);
    say(who, [STORY.talk[who]], { smith: [["장비 보기", () => go("bag")]], guild: [["던전 고르기", () => { view.d = null; go("dungeon"); }], ["전직하기", () => pickJob()], ["함께 보스", () => raidBox()]], cook: [["상점 보기", shop]] }[who]);
  }
  /** 직업 고르기. first: 처음 시작할 때 (꼭 골라야 한다) · 아니면 전직 (언제든 무료) */
  function pickJob(first) {
    let on = job();
    const gear = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 };
    const html = () => {
      const J = B.jobs[on], same = !first && on === job();
      return `<h2>${first ? "어떤 모험가가 될까요?" : "전직하기"}</h2><div class="jobs">${B.jobs.map((j, i) => `<button type="button" class="job ${i === on ? "on" : ""}" data-do="see" data-j="${i}" aria-pressed="${i === on}">${SPR.heroTag(gear, "", i)}<b>${j.name}</b></button>`).join("")}</div>
        <p>${J.short}</p><p class="goldt">${J.tags.join(" · ")}</p><div class="job-sk">${J.skills.map((s) => `<span><i>${ic(s.id)}</i>${s.name}</span>`).join("")}</div><button type="button" class="btn dim sm" style="margin-top:8px" data-do="book">스킬 설명 보기</button>
        <div class="btns">${first ? "" : '<button class="btn dim" data-do="close">그만두기</button>'}<button class="btn gold" data-do="ok" ${same ? "disabled" : ""}>${same ? "지금 직업이에요" : first ? `${J.name}로 시작하기` : `${J.name}로 전직하기`}</button></div><p class="muted" style="margin-top:9px;font-size:13px">${first ? "마을의 길드 안내원 세라에게 가면 언제든 바꿀 수 있어요." : "레벨 · 장비 · 골드 · 스킬 레벨은 그대로 이어져요. 언제든 무료예요."}</p>`;
    };
    const p = { must: first ? 1 : 0 };
    return new Promise((done) => modal(html(), {
      see: (b) => { on = +b.dataset.j; popups[0].html = html(); nextPopup(); },
      book: () => { const me_ = popups.shift(); skillBook(on, () => { popups.unshift(me_); nextPopup(); }); nextPopup(); },
      ok: async () => { if (!(await act("job", { job: on }))) return; sound("level"); closeModal(); if (!first) { STAGE.levelUp(); toast(`<i>${ic("power")}</i>${B.jobs[on].name}가 되었어요!`); } done(); },
    }, p));
  }
  function shop() {
    const P = B.shop, goods = [["potion0", "체력 물약", `체력 ${P.heal}% 회복 · 사냥터와 던전`], ["potion1", "마나 물약", `마나 ${P.mana / 10} 회복 · 사냥터와 던전`], ["box", "장비 상자", "내 레벨에 맞는 장비 하나"]];
    const body = () => `<h2>보리의 상점</h2><p class="coin-line"><i>${ic("gold")}</i>${num(me.gold)}</p><div style="text-align:left">${goods.map(([k, n, d], i) => `<div class="li"><i>${ic(k)}</i><div>${n}${i < 2 ? ` <small class="inl">가진 것 ${me.pot[i]}/${P.cap}</small>` : ""}<small>${d}</small></div><span class="buy">${(i < 2 ? [1, 5] : [1]).map((c) => `<button type="button" class="btn sm ${me.gold >= me.shop[i] * c ? "gold" : "dim"}" data-do="buy" data-i="${i}" data-n="${c}" ${me.gold >= me.shop[i] * c ? "" : "disabled"}>${c}개<small>${short(me.shop[i] * c)}</small></button>`).join("")}</span></div>`).join("")}</div><p class="muted" style="font-size:13px">던전에서는 한 판에 종류마다 ${P.perRun}개까지 마실 수 있어요.</p>`;
    modal(body(), { buy: async (b) => {
      const d = await act("buy", { i: +b.dataset.i, n: +b.dataset.n });
      if (!d) return;
      sound("coin");
      popups[0].html = body(); nextPopup();
      (d.items || []).forEach(gotItem);
      if (!d.items) toast(`${goods[+b.dataset.i][1]} ${b.dataset.n}개를 샀어요!`);
    } });
  }
  /** 여는 이야기: 그림 네 장 */
  function opening(done) {
    const el = $("#story");
    let i = -1;
    const next = () => {
      if (++i >= STORY.intro.length) { el.hidden = true; el.onclick = null; el.innerHTML = ""; return done(); }
      el.innerHTML = `<img src="assets/story-${i + 1}.webp?v=1" alt=""><div class="cap"><p>${STORY.intro[i].replace("\n", "<br>")}</p><div class="btns"><button type="button" class="btn dim" data-skip>건너뛰기</button><button type="button" class="btn gold" data-next>${i === 3 ? "마을로 들어가기" : "다음"}</button></div></div>`;
      el.querySelector("[data-next]").focus({ preventScroll: true });
    };
    el.onclick = (e) => { if (e.target.closest("[data-skip]")) { i = 9; sound("tap"); next(); } else if (e.target.closest("[data-next]")) { sound("tap"); next(); } };
    el.hidden = false;
    for (let k = 2; k <= 4; k++) new Image().src = `assets/story-${k}.webp?v=1`;
    next();
  }
  function quests() {
    let week = false;
    const body = () => `<h2>${week ? "주간" : "오늘의"} 퀘스트</h2>${GROW.on() ? `<div class="seg">${["오늘", "이번 주"].map((n, i) => `<button type="button" class="chip ${week === !!i ? "on" : ""} ${quest(i).some(canTake) ? "dot" : ""}" data-do="when" data-w="${i}" aria-pressed="${week === !!i}">${n}</button>`).join("")}</div>` : ""}<p class="muted">${week ? "매주 월요일 오전 9시에 바뀌어요" : `매일 오전 9시에 바뀌어요 · ${clock(me.resetIn - since())} 남음`}</p><div style="text-align:left">${quest(week).map((m) => {
      const [p, ok, got] = me.missions[m.id] || [0, false, false];
      return `<div class="li"><div>${m.name}<small>${m.box ? `장비 상자${m.box > 1 ? ` ${m.box}개` : ""} · ` : ""}경험치와 골드 · ${num(Math.min(p, m.n))}/${num(m.n)}</small>${GROW.mats(m.mats)}</div><button type="button" class="btn sm ${ok && !got ? "gold" : "dim"}" data-do="take" data-id="${m.id}" ${ok && !got ? "" : "disabled"}>${got ? "받음" : ok ? "받기" : "진행 중"}</button></div>`;
    }).join("")}</div>`;
    modal(body(), { when: (b) => { week = b.dataset.w === "1"; repaint(body()); }, take: async (b) => {
      const d = await act("mission", { id: b.dataset.id });
      if (!d) return;
      sound("coin");
      toast(`경험치 +${num(d.xp)} · 골드 +${num(d.gold)}`);
      (d.items || []).forEach(gotItem);
      repaint(body());
    } });
  }

  // ───────────────────────── 탭 ─────────────────────────
  function go(t) { tab = t; $("#panel").scrollTop = 0; if (t === "rank") ranks = null; render(); }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; sound("tap"); if (b.dataset.tab === "dungeon" && tab === "dungeon") view.d = null; go(b.dataset.tab); });
  const shutPanel = () => { sound("tap"); go("hunt"); };
  $("#panel-x").addEventListener("click", shutPanel);
  $("#h-face").addEventListener("click", () => { if (!battle) { sound("tap"); go("hero"); } });
  const PANEL = { dungeon: drawDungeon, bag: drawBag, rank: drawRank, hero: drawHero };
  function drawPanel() { const p = $("#panel"), y = p.scrollTop; PANEL[tab](p); p.scrollTop = y; }

  // 던전
  const lockWhy = (d) => (young(d, B.dungeons.indexOf(d)) ? `레벨 ${d.minLevel}부터` : me.floors < d.needBoss * 10 ? `${B.dungeons[d.needBoss - 1].name} 보스를 이기면 열려요` : "");
  // ───────────────────────── 함께 보스 잡기 ─────────────────────────
  const raidBoss = (i) => B.bosses[i];
  /** 하루에 한 마리, 모두가 같은 체력을 깎는다. r: 이미 받은 상태가 있으면 그대로 */
  async function raidBox(r) {
    if (battle) return;
    if (!r) { const q = await NET.ask("raid"); if (!q || !q.ok) return toast(ERR[(q && q.error) || "net"] || ERR.net, "#ff6b6b"); r = q.data; }
    const html = () => `<h2>오늘의 함께 보스</h2><div class="raid"><span class="b live">${mobArt(raidBoss(r.boss).art)}</span><p><b>${raidBoss(r.boss).name}</b> · ${r.lv}번째 힘</p>
      <div class="bar hp"><i style="transform:scaleX(${r.hp / r.max})"></i><span>${num(r.hp)} / ${num(r.max)}</span></div>
      <p>${r.people ? `오늘 <b>${num(r.people)}명</b>이 함께 싸우고 있어요${r.lv > 1 ? ` · <b class="goldt">${r.lv - 1}번</b> 이겼어요!` : ""}` : "아직 아무도 싸우지 않았어요. 첫 번째로 도전해 보세요!"}</p>
      ${r.top.length ? `<div class="raid-top">${r.top.map((q, i) => `<button type="button" class="${q.id === me.id ? "me" : ""}" data-do="peek" data-id="${esc(q.id)}"><span>${i + 1}</span>${esc(q.name)} <small>Lv.${q.level}</small><em>${num(q.pts)}</em></button>`).join("")}</div>` : ""}
      <p class="muted">내가 깎은 체력 ${num(r.pts)} · 레벨이 낮아도 똑같이 도움이 돼요.<br>보스를 이길 때마다 함께 싸운 모두가 보상을 받아요 (하루 ${B.raid.giftMax}번까지). 매일 오전 9시에 새 보스가 와요.</p></div>
      ${me.raidRank ? `<button type="button" class="btn gold wide" style="margin-top:8px" data-do="rank"><span>어제 ${num(me.raidRank.rank)}위 보상 받기 ${GROW.mats(me.raidRank.mats)}</span></button>` : ""}<div class="btns">${r.gift ? `<button class="btn gold" data-do="gift">보상 ${r.gift}개 받기</button>` : ""}<button class="btn ${r.gift ? "" : "gold"}" data-do="fight" ${r.left ? "" : "disabled"}>${r.left ? `도전하기 (${r.left}번 남음)` : "오늘 도전 끝"}</button></div>`;
    const mine = {};
    modal(html(), {
      peek: (b) => { const id = b.dataset.id; closeModal(); peek(id); },
      fight: async () => { const d = await act("raid_enter"); if (!d) return; closeModal(); begin(d.run, d.field, "오늘의 함께 보스"); },
      rank: async () => { if (await act("raid_rank")) { sound("win"); repaint(html()); } },
      gift: async () => {
        const d = await act("raid_claim");
        if (!d) return;
        r = d.raid; popups[0].html = html(); nextPopup(); sound("win");
        toast(`<i>${ic("gold")}</i>함께 이긴 보상 ${d.n}개 · 경험치 ${short(d.xp)} · 골드 ${short(d.gold)}`); (d.items || []).forEach(gotItem);
      },
    }, { raid: mine });
    // 열어 두는 동안 다른 사람이 깎은 것도 보인다
    const timer = setInterval(async () => {
      if (!popups.some((p) => p.opt.raid === mine)) return clearInterval(timer);
      if (document.hidden || popups[0].opt.raid !== mine) return;
      const q = await NET.ask("raid");
      if (q && q.ok && !battle && popups[0] && popups[0].opt.raid === mine && JSON.stringify(q.data) !== JSON.stringify(r)) { r = q.data; popups[0].html = html(); nextPopup(); }
    }, 8000);
  }
  function drawDungeon(p) {
    if (view.d === "tower") { p.style.removeProperty("--bg"); p.innerHTML = GROW.tower(); return; }
    if (view.d === "special") { p.style.removeProperty("--bg"); p.innerHTML = GROW.special(); return; }
    if (view.d == null) {
      p.style.removeProperty("--bg");
      p.innerHTML = `<h2>던전</h2><button type="button" class="dg raid-card ${me.raid.gift || me.raidRank ? "dot" : ""}" data-raid style='--bg:${sceneBg(me.raid.boss)}'><span class="b">${mobArt(raidBoss(me.raid.boss).art)}</span><span class="t"><b>오늘의 함께 보스</b><small>${me.raid.gift ? `받을 보상 ${me.raid.gift}개가 있어요!` : `모두가 힘을 모아요 · 오늘 ${me.raid.left}번 남음`}</small></span></button>${GROW.specialCard()}${GROW.towerCard()}${B.dungeons.map((d, i) => { const r = me.dungeons[i], why = lockWhy(d); return `<button type="button" class="dg ${why ? "lock" : ""}" data-d="${i}" style='--bg:${sceneBg(i)}'><span class="b">${mobArt(B.bosses[i].art)}</span><span class="t"><b>${d.name}</b><small>${why || `${r.best}/10층 · 오늘 ${r.left}번 남음`}</small></span><span class="pr"><i style="width:${r.best * 10}%"></i></span></button>`; }).join("")}`;
      return;
    }
    const d = B.dungeons[view.d], r = me.dungeons[view.d], f = B.floors[view.d * 10 + view.f - 1], why = lockWhy(d);
    const ids = [...new Set(f.waves.flat().map((m) => m.m))], first = view.f > r.best, open = view.f <= r.best + 1;
    const pct = first ? 100 : B.dungeon.repeatPct;
    p.style.setProperty("--bg", sceneBg(view.d));
    p.innerHTML = `<h2>${d.name}</h2><div class="floors">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button type="button" class="fl ${n <= r.best ? "done" : ""} ${n === 10 ? "boss" : ""} ${n > r.best + 1 ? "lock" : ""} ${n === view.f ? "sel" : ""}" data-f="${n}" aria-label="${n}층">${n}${n === 10 ? "<small>보스</small>" : ""}</button>`).join("")}</div>
      <div class="card"><h3>${view.f}층${view.f === 10 ? ` · ${B.bosses[view.d].name}` : ""}</h3>
      <div class="foes">${ids.map((id) => { const m = id >= B.bossId ? B.bosses[id - B.bossId] : B.mobs[id]; return `<figure><div>${mobArt(m.art, m.tint)}</div>${m.name}</figure>`; }).join("")}</div>
      <dl class="kv"><dt>권장 전투력</dt><dd>${num(f.power)} <span class="${me.power >= f.power ? "up" : "down"}">(내 전투력 ${num(me.power)})</span></dd><dt>${first ? "첫 클리어 보상" : "다시 깨기 보상"}</dt><dd>경험치 ${short((f.xp * pct) / 100)} · 골드 ${short((f.gold * pct) / 100)}</dd><dt>장비</dt><dd>${first ? (view.f === 10 ? `${B.rarities[B.drop.firstBossMin[view.d]].name} 등급 이상 확정` : "1개 확정") : `${B.dungeon.repeatDropPct}% 확률`}</dd><dt>최고 기록</dt><dd>${r.best ? `${r.best}층${r.ticks ? ` · ${(r.ticks / 10).toFixed(1)}초` : ""}` : "아직 없음"}</dd><dt>오늘 남은 입장</dt><dd>${r.left}/${B.dungeon.entriesPerDay}번 · 새 층을 깨면 1번 돌려받아요</dd></dl>
      <button type="button" class="btn gold wide" data-enter ${why || !open || !r.left ? "disabled" : ""}>${why || (!open ? "앞 층을 먼저 깨 주세요" : r.left ? "입장하기" : "오늘 입장 끝")}</button></div>
      ${GROW.on() ? `<button type="button" class="btn dim wide" style="margin-bottom:8px" data-odds="${view.d}">나올 확률 보기</button>` : ""}<button type="button" class="btn dim wide" data-back>다른 던전 보기</button>`;
  }

  // 가방
  const junkList = (top) => bag.filter((i) => i.r <= top && i.diff <= 0 && !i.lock && i.set == null);
  const shown = () => bag.filter((i) => view.r < 0 || i.r === view.r).sort((a, b) => (view.sort === "power" ? b.diff - a.diff : view.sort === "rarity" ? b.r - a.r || b.lv - a.lv : b.id - a.id));
  const slotTile = (s) => (me.equip[s] ? tile(me.equip[s], `data-it="${me.equip[s].id}"`) : `<div class="it empty" aria-label="${B.slots[s].name} 비어 있음">${itemArt(s, 0)}</div>`);
  function drawBag(p) {
    p.style.removeProperty("--bg");
    const page = GROW.page("bag");
    if (page) { p.innerHTML = page; return; }
    const better = bag.some((i) => i.diff > 0), junk = junkList(2);
    p.innerHTML = `${GROW.subs("bag")}<div class="card doll"><div class="col">${[0, 3, 5].map(slotTile).join("")}</div><div class="pose live">${heroArt(me)}</div><div class="col">${[1, 2, 4].map(slotTile).join("")}</div></div>
      <div class="row" style="margin-bottom:9px"><button type="button" class="btn sm grow ${better ? "gold" : "dim"}" data-best ${better ? "" : "disabled"}>가장 좋은 장비 착용</button><button type="button" class="btn sm grow" data-junk ${junk.length ? "" : "disabled"}>한꺼번에 팔기</button></div>
      <div class="scroll-x" style="margin-bottom:7px">${[["power", "전투력순"], ["rarity", "등급순"], ["new", "최근순"]].map(([k, n]) => `<button type="button" class="chip ${view.sort === k ? "on" : ""}" data-sort="${k}">${n}</button>`).join("")}</div>
      <div class="scroll-x" style="margin-bottom:9px"><button type="button" class="chip ${view.r < 0 ? "on" : ""}" data-r="-1">모두</button>${B.rarities.slice(0, GROW.on() ? 6 : 5).map((r, i) => `<button type="button" class="chip ${view.r === i ? "on" : ""}" data-r="${i}" style="${view.r === i ? "" : `border-color:${r.color}`}">${r.name}</button>`).join("")}</div>
      <p class="muted" style="margin-bottom:7px">가방 ${bag.length}/${B.item.bagMax} · <span class="up">▲</span> 는 지금보다 강한 장비</p>
      ${shown().length ? `<div class="grid">${shown().map((i) => tile(i, `data-it="${i.id}"`)).join("")}</div>` : '<p class="none">여기에 맞는 장비가 없어요. 사냥과 던전에서 모아 보세요!</p>'}`;
  }
  function itemBox(id) {
    const find = () => { const s = Object.values(me.equip).find((i) => i.id === id); return s ? [s, true] : [bag.find((i) => i.id === id), false]; };
    const body = (fx = "") => {
      const [i, on] = find(), r = B.rarities[i.r], cur = me.equip[i.slot], max = i.plus >= B.item.plusMax;
      return `<div class="wow" style="--c:${r.color};width:96px;margin:22px auto 16px">${tile({ ...i, diff: 0 }, "disabled")}</div><h2 style="color:${r.color};margin:0">${itemName(i)}${i.plus ? " +" + i.plus : ""}</h2><p class="muted">${r.name} · ${B.slots[i.slot].name} · Lv.${i.lv}${on ? " · 착용 중" : ""}</p>${fx}
        <div class="stats6" style="margin:12px 0;grid-template-columns:1fr">${Object.keys(STAT).filter((k) => i[k] || (!on && cur && cur[k])).map((k) => { const g = on ? 0 : i[k] - ((cur && cur[k]) || 0); return `<div><span>${STAT[k]}</span><b style="font-weight:400">${statText(k, i[k])}${g ? ` <span class="${g > 0 ? "up" : "down"}">${g > 0 ? "▲" : "▼"}${statText(k, Math.abs(g))}</span>` : ""}</b></div>`; }).join("")}</div>
        ${on ? "" : `<p class="${i.diff >= 0 ? "up" : "down"}">착용하면 전투력 ${i.diff >= 0 ? "+" : ""}${num(i.diff)}</p>`}${GROW.itemMore(i, on)}
        <div class="btns">${GROW.transBtn(i) || `<button class="btn gold" data-do="up" ${max || me.gold < i.cost ? "disabled" : ""}>${max ? "강화 끝" : `강화 ${GROW.rate(i)}%<br>${num(i.cost)}골드`}</button>`}<button class="btn" data-do="${on ? "off" : "on"}">${on ? "벗기" : "착용"}</button>${on || i.lock ? "" : `<button class="btn red" data-do="sell">팔기<br>${num(i.price)}골드</button>`}</div><p class="muted" style="margin-top:9px;font-size:12.5px">강화에 실패해도 부서지지 않고, 다음 성공 확률이 올라가요.</p>`;
    };
    const again = (fx) => repaint(body(fx));
    modal(body(), {
      ...GROW.itemDo(find, again, closeModal),
      up: async () => { const d = await act("enhance", GROW.useDust(find()[0]) ? { id, dust: true } : { id }); if (!d) return; sound(d.ok ? "ok" : "fail"); again(d.ok ? '<p class="up" style="font-size:18px">강화 성공!</p>' : '<p class="down" style="font-size:18px">실패… 다음엔 확률이 올라가요</p>'); },
      on: async () => { if (await act("equip", { id })) { sound("ok"); closeModal(); } },
      off: async () => { const s = find()[0].slot; if (await act("unequip", { slot: s })) closeModal(); },
      sell: async () => {
        const i = find()[0];
        if (i.r >= 2 && !popups[0].sure) { popups[0].sure = true; return toast(`${B.rarities[i.r].name} 장비예요. 정말 팔려면 한 번 더 눌러 주세요.`, B.rarities[i.r].color); }
        const d = await act("sell", { ids: [id] });
        if (d) { sound("coin"); toast(`골드 +${num(d.gold)}`); closeModal(); }
      },
    });
  }
  function junkBox() {
    let rare = false; // 희귀까지 파는 것은 창을 열 때마다 직접 켜야 한다
    const list = () => junkList(rare ? 2 : 1), n = junkList(2).length - junkList(1).length;
    const body = () => {
      const l = list();
      return `<h2>한꺼번에 팔기</h2><p>지금 장비보다 약한 일반 · 고급${rare ? ` · <b style="color:${B.rarities[2].color}">희귀</b>` : ""} 장비 ${l.length}개를 팔아요. 잠근 장비와 세트 장비는 팔지 않아요.</p>${n ? `<button type="button" class="chip ${rare ? "on" : ""}" data-do="rare" aria-pressed="${rare}">희귀 ${n}개도 함께 팔기 ${rare ? "켜짐" : "꺼짐"}</button>` : ""}<div class="loot">${l.slice().sort((a, b) => b.r - a.r).slice(0, 12).map((i) => tile(i, "disabled")).join("")}${l.length > 12 ? `<p class="muted" style="align-self:center">외 ${l.length - 12}개</p>` : ""}</div><div class="btns"><button class="btn dim" data-do="close">그만두기</button><button class="btn gold" data-do="yes" ${l.length ? "" : "disabled"}>${num(l.reduce((a, i) => a + i.price, 0))}골드 받기</button></div>`;
    };
    modal(body(), {
      rare: () => { rare = !rare; repaint(body()); },
      yes: async () => { const d = await act("sell", { ids: list().map((i) => i.id) }); if (d) { sound("coin"); toast(`${d.n}개를 팔아 골드 +${num(d.gold)}`); closeModal(); } },
    });
  }

  // 랭킹
  let ranks = null;
  const KINDS = { power: "전투력", level: "레벨", dungeon: "던전", weekly: "주간" };
  const score = (k, v) => (k === "level" ? `Lv.${v}` : k === "dungeon" || k === "tower" ? `${v}층` : k === "codex" ? `${v}칸` : short(v));
  const rankKind = () => (view.kind === "job" ? "job" + view.j : view.kind);
  const KIND_NOTE = { tower: "이번 주에 오른 가장 높은 층으로 겨뤄요. 월요일마다 새로 시작하고, 내 최고 층은 그대로 남아요.", boss: "이번 주 함께 보스에서 깎은 체력을 모두 더해요.", codex: "장비 도감을 많이 채운 순서예요.", job: "같은 직업끼리 전투력을 겨뤄요." };
  async function loadRank(off) {
    const kind = rankKind(), r = await NET.ask("rank", { kind, off });
    if (kind !== rankKind() || tab !== "rank") return;
    if (!r || !r.ok) { ranks = { err: ERR[(r && r.error) || "net"], rows: [] }; return drawPanel(); }
    ranks = { ...r.data, rows: off ? ranks.rows.concat(r.data.rows) : r.data.rows, end: r.data.rows.length < 25 || off >= 75 };
    drawPanel();
  }
  const rankRow = (n, id, name, lv, pw, sc, title, frame) => `<button type="button" class="rk ${n && n <= 3 ? "p" + n : ""} ${id === me.id ? "me" : ""} ${frame ? "fr-" + esc(frame) : ""}" data-peek="${esc(id)}"><span class="n">${n ? (n > 999 ? short(n) : n) : "-"}</span><span class="w">${title ? `<small>${esc(title)}</small>` : ""}${esc(name)} <span class="muted" style="font-size:13px">Lv.${lv}</span></span><span class="s">${sc}</span></button>`;
  function drawRank(p) {
    p.style.removeProperty("--bg");
    const kinds = GROW.on() ? { ...KINDS, ...GROW.KINDS } : KINDS;
    const seg = `<h2>랭킹</h2><div class="${GROW.on() ? "scroll-x kinds" : "seg"}">${Object.entries(kinds).map(([k, n]) => `<button type="button" class="chip ${view.kind === k ? "on" : ""}" data-kind="${k}">${n}</button>`).join("")}</div>`, sx = ($("#panel .kinds") || {}).scrollLeft || 0;
    const slide = () => { const k = $("#panel .kinds"); if (k) k.scrollLeft = sx; };
    if (view.kind === "hall") { p.innerHTML = seg + GROW.hallPage(); return slide(); }
    if (!ranks) { ranks = { rows: [], wait: true }; loadRank(0); }
    const w = me.week, q = ranks.me, left = w.ends - (nowSrv + since());
    p.innerHTML = `${seg}${KIND_NOTE[view.kind] ? `<p class="muted" style="margin-bottom:8px">${KIND_NOTE[view.kind]}</p>` : ""}${view.kind === "job" ? `<div class="seg">${B.jobs.map((j, i) => `<button type="button" class="chip ${view.j === i ? "on" : ""}" data-j="${i}">${j.name}</button>`).join("")}</div>` : ""}
      ${view.kind === "weekly" ? `<div class="card"><h3>주간 시즌 ${w.open ? `· ${clock(left)} 남음` : `· ${clock(left)} 뒤 시작`}</h3><p>월요일 오전 9시부터 일요일 밤까지 얻은 경험치로 겨뤄요. 끝나면 순위에 따라 칭호 · 테두리 · 장식을 받아요.</p></div>` : ""}
      ${ranks.wait ? '<p class="none">순위를 불러오는 중…</p>' : ranks.err ? `<p class="none">${ranks.err}</p>` : ranks.rows.length ? ranks.rows.map((r, i) => rankRow(i + 1, r[0], r[1], r[2], r[3], score(view.kind, r[4]), r[5], r[6])).join("") : '<p class="none">아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!</p>'}
      ${!ranks.wait && !ranks.err && !ranks.end ? '<button type="button" class="btn dim wide" data-more>더 보기</button>' : ""}
      ${q ? `<div class="mine">${q.next && q.rank > 1 ? `<p class="muted" style="font-size:13px;margin-bottom:5px">바로 위 순위까지 ${view.kind === "level" ? "조금만 더!" : score(view.kind, Math.max(1, q.next - q.score))}</p>` : ""}${rankRow(q.rank, me.id, me.name, me.level, me.power, score(view.kind, q.score), me.title, me.frame)}</div>` : ""}`;
    slide();
  }
  async function peek(id) {
    const r = await NET.ask("peek", { id });
    if (!r || !r.ok || !r.data) return toast(ERR[(r && r.error) || "net"]);
    const c = r.data, mine = () => friends.some((f) => f.id === id);
    const html = () => `${c.title ? `<p class="goldt">${esc(c.title)}</p>` : ""}<h2 style="margin:0">${esc(c.name)}</h2><p class="muted">Lv.${c.level} ${B.jobs[c.job || 0].name} · 던전 ${c.floors}층</p><div class="pose live" style="height:190px;margin:8px 0">${heroArt(c)}</div>${statGrid(c)}<div class="loot">${Object.values(c.equip).map((i) => tile(i, "disabled", c.job || 0)).join("")}</div>${id === me.id ? "" : `<div class="btns"><button type="button" class="btn ${mine() ? "dim" : "gold"}" data-do="friend">${mine() ? "친구 끊기" : "친구 등록"}</button></div>`}`;
    modal(html(), { friend: async (b) => {
      b.disabled = true;
      const on = !mine(), d = await NET.ask("friend", { id, on });
      if (!d || !d.ok) { b.disabled = false; return toast(ERR[(d && d.error) || "net"] || ERR.net, "#ff6b6b"); }
      friends = d.data; sound("tap"); toast(on ? `${c.name}님을 친구로 등록했어요! 지도에서 볼 수 있어요.` : "친구를 끊었어요.");
      if (b.isConnected) repaint(html());
    } });
  }
  const statGrid = (c) => `<div class="stats6"><div><span>전투력</span>${num(c.power)}</div>${Object.keys(STAT).map((k) => `<div><span>${STAT[k]}</span>${statText(k, c[k])}</div>`).join("")}</div>`;

  // 스킬
  /** 스킬 하나가 그 레벨에서 하는 일을 숫자로 */
  function power(s, i, n) {
    const v = s.mul + s.mulUp * (n - 1), p = Math.round(v / 10) + "%";
    if (i === 3) return `치명타 확률 +${p}`;
    if (i === 2) return s.way === "dodge" ? `공격을 ${p} 확률로 피함` : s.way === "barrier" ? `최대 체력의 ${p}만큼 대신 맞음` : `받는 피해 ${p} 줄임${s.way === "counter" ? ` · 때린 적에게 ${B.fight.counter / 10}% 되돌려 줌` : ""}`;
    return `${s.all ? "모든 적" : "적 하나"}에게 피해 ${p}${s.hits > 1 ? ` × ${s.hits}번` : ""}`;
  }
  /** 스킬 설명 창: 직업을 바꿔 가며 모두 볼 수 있다 */
  function skillBook(j = job(), back) {
    const html = () => `<h2>스킬 설명</h2><div class="wrap" style="justify-content:center;margin-bottom:8px">${B.jobs.map((q, i) => `<button type="button" class="chip ${i === j ? "on" : ""}" data-do="see" data-j="${i}" aria-pressed="${i === j}">${q.name}</button>`).join("")}</div>
      <p class="muted" style="font-size:13px">피해 100%는 기본 공격 한 번과 같아요. 스킬 레벨은 전직해도 그대로 이어져요.</p>
      <div class="book">${B.jobs[j].skills.map((s, i) => { const n = me.skills[i] || 0, more = [i === 2 && s.way === "dodge" && `공격 속도 +${B.fight.dodgeHaste - 100}%`, s.heal && `최대 체력의 ${s.heal / 10}% 회복`, s.stun && `적을 ${s.stun / 10}초 멈춤`, s.dur && `${s.dur / 10}초 동안`].filter(Boolean);
        return `<div class="li"><i class="${n ? "" : "no"}">${ic(s.id)}</i><div><b>${s.name}</b> <em>${n ? `Lv.${n}` : `레벨 ${s.minLevel}에 배움`}</em><small>${s.desc}</small><small class="now">${power(s, i, n || 1)}${more.length ? " · " + more.join(" · ") : ""}</small>${n && n < B.skill.maxLevel ? `<small>다음 레벨: ${power(s, i, n + 1)}</small>` : ""}<small>다시 쓰기 ${s.cd / 10}초 · 마나 ${s.mp}</small></div></div>`; }).join("")}</div>
      <div class="btns"><button class="btn gold" data-do="close">닫기</button></div>`;
    modal(html(), { see: (b) => { j = +b.dataset.j; popups[0].html = html(); nextPopup(); }, ...(back && { close: () => { closeModal(); back(); } }) });
  }

  // 캐릭터
  const canSkill = (i) => { const n = me.skills[i]; return n > 0 && n < B.skill.maxLevel && me.level >= n * B.skill.levelStep && me.gold >= B.skillCost[n]; };
  let cos = null;
  const DECO = { crown: "챔피언 왕관", wings: "빛의 날개", halo: "천사 고리" }, FRAME = { gold: "금빛 테두리", silver: "은빛 테두리", bronze: "동빛 테두리", leaf: "잎새 테두리", ribbon: "리본 테두리" };
  function drawHero(p) {
    p.style.removeProperty("--bg");
    const page = GROW.page("hero");
    if (page) { p.innerHTML = page; return; }
    if (!cos) { cos = []; act("cosmetics", {}, true).then((d) => { cos = d ? d.cosmetics : null; if (d && tab === "hero" && !battle) drawPanel(); }); }
    const stat = { kills: me.kills, level: me.level, floors: me.floors, codex: me.codex, met: Object.values(me.explore).reduce((n, x) => n + x[3].length, 0), relics: me.relics && me.relics.length, pets: me.pets && me.pets.length, tower: me.tower && me.tower.best };
    const has = (k) => (cos || []).filter((c) => c[0] === k).map((c) => c[1]);
    const pick = (kind, names, now) => { const l = has(kind); return l.length ? `<div class="wrap" style="margin-bottom:9px"><button type="button" class="chip ${now ? "" : "on"}" data-wear="${kind}">없음</button>${l.map((c) => `<button type="button" class="chip ${now === c ? "on" : ""}" data-wear="${kind}" data-code="${esc(c)}">${esc(names ? names[c] || c : c)}</button>`).join("")}</div>` : '<p class="muted" style="margin-bottom:9px">아직 없어요. 업적과 주간 시즌에서 얻어요.</p>'; };
    p.innerHTML = `${GROW.subs("hero")}<div class="card" style="text-align:center">${me.title ? `<p class="goldt">${esc(me.title)}</p>` : ""}<div class="row" style="justify-content:center;font-size:20px">${esc(me.name)} <button type="button" class="chip" data-rename>이름 바꾸기</button></div><div class="pose live" style="margin:6px 0">${heroArt(me)}</div>${statGrid(me)}</div>
      <div class="card"><h3>${B.jobs[job()].name} 스킬</h3><p class="muted" style="margin-bottom:6px">골드로 ${B.skill.maxLevel}레벨까지 키울 수 있어요. 내 레벨이 ${B.skill.levelStep} 오를 때마다 다음 단계가 열리고, 전직해도 이어져요.</p><button type="button" class="btn dim sm" style="margin:0 0 8px" data-book>스킬 설명 보기</button>${kit().map((s, i) => { const n = me.skills[i], need = n * B.skill.levelStep, max = n >= B.skill.maxLevel; 
        return `<div class="li ${n ? "" : "no"}"><i>${ic(s.id)}</i><div>${s.name} ${n ? `Lv.${n}` : ""}<small>${s.desc}</small><small>${power(s, i, n || 1)} · 다시 쓰기 ${s.cd / 10}초 · 마나 ${s.mp}</small></div>${n ? `<button type="button" class="btn sm ${canSkill(i) ? "gold" : "dim"}" data-skill="${i}" ${canSkill(i) ? "" : "disabled"}>${max ? "최고" : me.level < need ? `Lv.${need} 필요` : `${short(B.skillCost[n])}골드`}</button>` : `<span class="muted" style="font-size:13px">Lv.${s.minLevel}에 배움</span>`}</div>`; }).join("")}</div>
      <div class="card"><h3>칭호</h3>${pick("title", null, me.title)}<h3>프로필 테두리</h3>${pick("frame", FRAME, me.frame)}<h3>캐릭터 장식</h3>${pick("decor", DECO, me.decor)}</div>
      <div class="card"><h3>업적</h3>${B.achievements.filter((a) => GROW.on() || !["codex", "pets", "tower", "relics"].includes(a.stat)).map((a) => { const done = has("title").includes(a.title), v = stat[a.stat]; return `<div class="li ${done ? "" : "no"}"><i>${ic(done ? "rank" : "lock")}</i><div>${a.name}<small>칭호 「${a.title}」 · 골드 ${num(a.gold)}${!done && v != null ? ` · ${num(Math.min(v, a.n))}/${num(a.n)}` : ""}</small></div></div>`; }).join("")}</div>
      ${GROW.soon()}${GROW.account()}`;
  }
  function renameBox() {
    modal('<h2>이름 바꾸기</h2><p class="muted">한글 · 영어 · 숫자 2~10자 · 하루에 한 번</p><div style="margin-top:10px"><input type="text" id="nm" maxlength="10" autocomplete="off" aria-label="새 이름"></div><div class="btns"><button class="btn gold" data-do="yes">이 이름으로 할래요</button></div>',
      { yes: async () => { if (await act("rename", { name: $("#nm").value })) { sound("ok"); closeModal(); } } });
    $("#nm").value = me.name;
  }

  $("#panel").addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    sound("tap");
    if (d.d === "tower") { if (GROW.towerOpen()) { view.d = "tower"; GROW.nextFloor(); $("#panel").scrollTop = 0; drawPanel(); } else toast(`무한의 탑은 레벨 ${B.grow.open.tower}부터 도전할 수 있어요.`); }
    else if (d.d === "special") { if (GROW.on("special")) { view.d = "special"; $("#panel").scrollTop = 0; drawPanel(); } else toast(`특별 탐험은 레벨 ${B.grow.open.special}부터 갈 수 있어요.`); }
    else if ("d" in d) { view.d = +d.d; view.f = Math.min(10, me.dungeons[view.d].best + 1); $("#panel").scrollTop = 0; drawPanel(); }
    else if ("f" in d) { view.f = +d.f; drawPanel(); }
    else if ("back" in d) { view.d = null; drawPanel(); }
    else if ("enter" in d) enter();
    else if ("raid" in d) raidBox();
    else if ("it" in d) itemBox(+d.it);
    else if ("best" in d) { if (await act("equip_best")) sound("ok"); }
    else if ("junk" in d) junkBox();
    else if ("sort" in d) { view.sort = d.sort; drawPanel(); }
    else if ("r" in d) { view.r = +d.r; drawPanel(); }
    else if ("kind" in d) { view.kind = d.kind; ranks = null; GROW.forgetHall(); drawPanel(); }
    else if ("j" in d) { view.j = +d.j; ranks = null; drawPanel(); }
    else if ("more" in d) { b.disabled = true; loadRank(ranks.rows.length); }
    else if ("peek" in d) peek(d.peek);
    else if ("book" in d) skillBook();
    else if ("skill" in d) { if (await act("skill", { i: +d.skill })) sound("ok"); }
    else if ("wear" in d) await act("wear", { kind: d.wear, code: d.code || null });
    else if ("rename" in d) renameBox();
    else await GROW.click(d);
  });

  /** 처음 네 개는 늘 보이고, 나중 것은 배운 뒤에만 윗줄에 나온다. key s: 던전 (번호 4 · 5 는 물약이라 건너뛴다) · k: 사냥터 */
  const skillRow = (lv, key = "s") => { const b = kit().map((s, i) => skillBtn(s, i, lv, key)), late = b.slice(4).filter((_, i) => lv[i + 4]); return b.slice(0, 4).join("") + (late.length ? `<div class="late">${late.join("")}</div>` : ""); };
  const skillBtn = (s, i, lv, key) => `<button type="button" class="sk ${lv[i] ? "" : "off"}" data-${key}="${key === "s" && i > 3 ? i + 2 : i}" aria-label="${s.name}${lv[i] ? "" : ` (레벨 ${s.minLevel}에 배움)`}"><span class="d">${ic(s.id)}<u>${lv[i] ? "" : "Lv" + s.minLevel}</u></span>${s.name.split(" ").pop()} <span class="kbd">${i > 3 ? i + 3 : i + 1}</span></button>`;

  // ───────────────────────── 던전 전투 ─────────────────────────
  async function enter() {
    const d = await act("enter", { dungeon: view.d, floor: view.f });
    if (!d) return release();
    begin(d.run, B.floors[d.run.dungeon * 10 + d.run.floor - 1], `${B.dungeons[d.run.dungeon].name} ${d.run.floor}층`);
  }
  function begin(run, floor, name) {
    battle = new window.ADV_BATTLE(B, run, floor);
    battle.run = run;
    $("#f-name").textContent = name;
    $("#f-skills").innerHTML = skillRow(run.skills) + `<button type="button" class="sk auto ${auto ? "on" : ""}" id="f-auto" aria-pressed="${auto}"><span class="d">자동</span>스킬 <span class="kbd">A</span></button>`;
    $("#f-pots").innerHTML = [0, 1].map((i) => `<button type="button" class="sk" data-s="${i + 4}" aria-label="${i ? "마나" : "체력"} 물약"><span class="d">${ic("potion" + i)}<u></u></span><b></b> <span class="kbd">${i + 5}</span></button>`).join("");
    render();
    STAGE.refit();
    if (STAGE.scene.fit) STAGE.scene.fit();
    paintFight();
    STAGE.fight(battle, run.dungeon, (b) => finish(b, false));
  }
  function paintFight() {
    const b = battle;
    if (!b) return;
    $("#f-hp").style.transform = `scaleX(${Math.max(0, b.hp / b.s.hp)})`;
    $("#f-hpt").textContent = `${num(Math.max(0, b.hp))} / ${num(b.s.hp)}`;
    $("#f-mp").style.transform = `scaleX(${b.mp / B.fight.mpMax})`;
    $("#f-mpt").textContent = `마나 ${Math.floor(b.mp / 10)}`;
    const left = Math.ceil((B.dungeon.maxTicks - b.t) / 10);
    $("#f-time").textContent = left;
    $("#f-time").classList.toggle("hurry", left <= 15);
    paintPots(b);
    const heavy = b.mobs.some((m) => m.charge > 0);
    document.querySelectorAll("#f-skills [data-s]").forEach((el, i) => {
      const u = el.querySelector("u");
      u.style.setProperty("--p", (b.cd[i] / b.sk[i].cd) * 100 + "%");
      u.textContent = !b.lv[i] ? "Lv" + b.sk[i].minLevel : b.cd[i] > 0 ? Math.ceil(b.cd[i] / 10) : "";
      el.classList.toggle("off", !b.lv[i] || (b.cd[i] === 0 && b.mp < b.cost(i)));
      el.classList.toggle("now", i === 2 && heavy && b.canCast(2));
    });
  }
  function paintPots(b) {
    document.querySelectorAll("#f-pots [data-s]").forEach((el, i) => {
      const u = el.querySelector("u");
      u.style.setProperty("--p", (b.pcd[i] / B.shop.cd) * 100 + "%");
      u.textContent = b.pcd[i] > 0 ? Math.ceil(b.pcd[i] / 10) : "";
      el.querySelector("b").textContent = b.pot[i];
      el.classList.toggle("off", !b.pot[i]);
      el.classList.toggle("now", !i && b.hp * 100 < b.s.hp * 35 && b.canCast(4));
    });
  }
  const cast = (i) => { if (battle && !battle.over) battle.cast(i); };
  for (const s of ["#f-skills", "#f-pots"]) $(s).addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-s]"); if (b) cast(+b.dataset.s); });
  $("#f-pots").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b && e.detail === 0) cast(+b.dataset.s); });
  const setAuto = () => { auto = !auto; store("auto", auto ? "1" : "0"); const b = $("#f-auto"); b.classList.toggle("on", auto); b.setAttribute("aria-pressed", auto); };
  // 키보드로 단추를 눌렀을 때는 click 만 온다 (detail 0)
  $("#f-skills").addEventListener("click", (e) => { if (e.target.closest("#f-auto")) return setAuto(); const b = e.target.closest("[data-s]"); if (b && e.detail === 0) cast(+b.dataset.s); });
  $("#f-quit").addEventListener("click", () => {
    const b = battle;
    if (!b || b.over) return;
    modal('<h2>전투에서 나갈까요?</h2><p>도전 횟수 1번은 돌려받지 못하고, 지금까지 싸운 것도 사라져요.</p><div class="btns"><button class="btn gold" data-do="close">계속 싸우기</button><button class="btn red" data-do="out">나가기</button></div>', { out: () => { closeModal(); if (battle === b && !b.over) finish(b, true); } });
  });
  async function finish(b, quit) {
    const run = b.run, save = () => act("finish", quit ? { run: run.id, quit: true, log: b.log } : { run: run.id, log: b.log }, true);
    b.over = b.over || 2;
    let d = await save();
    const leave = () => { battle = null; STAGE.stopFight(); if (popups[0] && popups[0].opt.end) closeModal(); if (run.dungeon === 10) GROW.nextFloor(); else if (run.dungeon < 10) view.f = Math.min(10, me.dungeons[run.dungeon].best + 1); render(); STAGE.refit(); stand(); };
    const out = () => { leave(); release(); };
    if (quit) return out();
    if (!d) {
      // 결과를 저장하지 못했다: 서버가 확인하기 전에는 보상을 보여 주지 않는다
      return modal('<h2>결과를 저장하지 못했어요</h2><p>연결을 확인하고 다시 보내 주세요. 전투 결과는 그대로 남아 있어요.</p><div class="btns"><button class="btn dim" data-do="out">포기하기</button><button class="btn gold" data-do="retry">다시 보내기</button></div>',
        { out, retry: async () => { d = await save(); if (d) { popups.shift(); result(d); nextPopup(); } else toast(ERR.net, "#ff6b6b"); } }, { must: 1, end: 1 });
    }
    result(d);
    function raidResult(q) {
      const r = q.raid, ok = q.result !== 4;
      modal(`<div class="banner ${ok ? "" : "lose"}">${q.win ? "대단해요!" : ok ? "잘 싸웠어요!" : "다음에 다시!"}</div>${ok ? `<p>모두의 보스에게서 체력 <b class="goldt">${num(q.dealt)}</b> 을 깎았어요${q.win ? " (최고!)" : ""}</p>${q.broke ? `<p class="goldt">마침내 보스가 쓰러졌어요! 함께 이긴 보상을 받으세요.</p>` : `<p>${r.lv}번째 힘 · 남은 체력 ${num(r.hp)} / ${num(r.max)}</p>`}` : "<p>전투 기록을 확인하지 못했어요. 다시 도전해 주세요.</p>"}<div class="btns"><button class="btn dim" data-do="out">돌아가기</button><button class="btn gold" data-do="see">${ok && r.gift ? "보상 받기" : "함께 보스 보기"}</button></div>`,
        { out, see: () => { out(); raidBox(); } }, { must: 1, end: 1, sound: ok ? "win" : "lose" });
    }
    function result(q) {
      if (!run.floor) return raidResult(q);
      const T = run.dungeon === 10, S = run.dungeon > 10, last = run.floor === 10 && run.dungeon === B.dungeons.length - 1, canNext = q.win && !S && (T ? me.tower.left : run.floor < 10 && me.dungeons[run.dungeon].left) > 0;
      const items = (q.items || []).filter((i) => !i.sold);
      const why = q.result === 3 ? "시간이 다 됐어요. 공격력을 키우면 이길 수 있어요." : q.result === 4 ? "전투 기록을 확인하지 못했어요. 다시 도전해 주세요." : T || S || B.floors[run.dungeon * 10 + run.floor - 1].power > me.power ? "아직 조금 부족해요. 장비를 강화하고 다시 도전해 보세요." : `아까워요! 보스가 힘을 모을 때 「${kit()[2].name}」 스킬을 써 보세요.`;
      modal(q.win ? `<div class="banner">승리!</div><p>${S ? GROW.specialName(run) : `${T ? "무한의 탑" : B.dungeons[run.dungeon].name} ${run.floor}층`} · ${(q.ticks / 10).toFixed(1)}초${q.first ? ' · <span class="goldt">${S ? "첫 승리" : "첫 클리어"}</span>' : ""}</p>${S && !q.first ? '<p class="muted">이번 보상은 이미 받았어요. 연습은 언제든 좋아요!</p>' : gainRow(q)}${GROW.mats(q.mats)}<div class="loot">${items.map((i) => tile(i, "disabled")).join("")}</div>${last ? '<p class="goldt">별을 삼킨 고래를 이겼어요. 밤하늘의 별이 모두 돌아왔어요!</p>' : ""}<div class="btns"><button class="btn dim" data-do="out">돌아가기</button>${canNext ? '<button class="btn gold" data-do="next">다음 층</button>' : ""}</div>`
        : `<div class="banner lose">다음에 다시!</div><p>${why}</p><div class="btns"><button class="btn dim" data-do="out">돌아가기</button><button class="btn gold" data-do="grow">장비 키우기</button></div>`,
        { out, grow: () => { out(); go("bag"); }, next: async () => { leave(); if (T) return GROW.climb(run.floor + 1); view.d = run.dungeon; view.f = run.floor + 1; await enter(); } }, { must: 1, end: 1, sound: q.win ? "win" : "lose" });
      held.push(() => { items.filter((i) => i.r >= 2).forEach(gotItem); GROW.gotRelic(q); });
    }
  }
  STAGE.stats = () => me;
  const ext = (k) => (me.ext || {})[k] || 0;
  // 필드 체력 (이 기기에서만 셈). 직접 사냥은 0 이 되면 쓰러지고, 자동 사냥은 체력이 떨어지면 물러나 쉰다. 싸우는 동안에는 저절로 차지 않는다
  STAGE.hp = () => hp;
  STAGE.on("ouch", (id) => {
    if (battle || place !== "field") return;
    const k = STAGE.scene.sk, G = kit()[2];
    hurtAt = Date.now();
    let v = ((B.field.hurt / 100) * B.mobs[id].atk * B.mobs[id].atk) / (B.mobs[id].atk + me.def) / me.hp;
    if (k.guard > 0 && G.way === "barrier") { const a = Math.min(k.shield, v); v -= a; k.shield -= a; if (k.shield <= 0) k.guard = 0; }
    else if (k.guard > 0 && (!G.way || G.way === "counter")) v *= 1 - (G.mul + G.mulUp * (me.skills[2] - 1)) / 1000;
    v *= 1 - ext("dr") / 1000;
    hp = Math.max(autoHunt ? 0.12 : 0, hp - v);
    if (hp <= 0) faint();
  });
  setInterval(() => {
    if (!me || document.hidden) return;
    hp = Math.min(1, hp + (place === "town" ? 0.04 : STAGE.scene.resting ? 0.02 : Date.now() - hurtAt > B.field.calmSec * 1000 ? B.field.rest / 500 : 0) + ext("regen") / 5000); // 0.2초마다
    $("#h-hp").style.width = hp * 100 + "%"; $("#h-hpt").textContent = `${num(hp * me.hp)} / ${num(me.hp)}`;
  }, 200);
  STAGE.on("heal", (v) => { hp = Math.min(1, hp + v); });
  STAGE.on("boom", () => { if (tab === "hunt" && !popups.length) sound("heavy"); });
  STAGE.folk = STORY.folk;
  STAGE.mark = () => (me && told() <= chapter() ? "elder" : null);
  STAGE.on("talk", talk);
  STAGE.on("gate", () => travel("field"));
  STAGE.autoHunt = () => autoHunt;
  STAGE.canMove = () => tab === "hunt" && !battle && !popups.length;
  const shutNow = (k) => $("#app").classList.contains("fold-" + k);
  STAGE.inset = () => [battle ? 60 : shutNow("top") ? 0 : $(".hud").offsetHeight, battle ? $("#fight").offsetHeight : shutNow("bot") ? 0 : $("#tabs").offsetHeight] ;
  STAGE.on("tick", (b) => { if (auto) b.auto(); });
  STAGE.on("hit", (c) => tab === "hunt" && popups.length === 0 && sound(c ? "crit" : "hit"));
  STAGE.on("kill", (id) => { killed[id] = (killed[id] || 0) + 1; paintPend(); if (tab === "hunt" && !popups.length) sound("coin"); });
  STAGE.on("rare", (id) => { toast(`<i>${ic("codex")}</i>반짝! 희귀 몬스터 「${B.mobs[id].name}」이(가) 나타났어요!`, "#f5b800"); if (tab === "hunt" && !popups.length) sound("legend"); });
  STAGE.on("handy", () => { if (autoHunt) setHunt(); }); // 정예 · 희귀는 직접 잡는다
  STAGE.on("cast", (i) => { if (tab === "hunt" && !popups.length) sound(i === 2 ? "guard" : "skill"); });
  STAGE.on("boss", (id) => {
    const o = B.bosses[id - B.bossId], el = $("#boss-in");
    el.innerHTML = `<em>BOSS</em><b>${o.name}</b><span>${o.line}</span>`;
    el.hidden = false;
    sound("boss");
    setTimeout(() => (el.hidden = true), 2400);
  });
  STAGE.on("fight", (e) => {
    paintFight();
    if (e.k === "hit") sound(e.crit ? "crit" : "hit");
    else if (e.k === "potion") sound("potion");
    else if (e.k === "cast") sound(e.s === 2 ? "guard" : "skill");
    else if (e.k === "hurt" && e.heavy) { sound(e.parry ? "guard" : "heavy"); if (e.parry) toast("완벽한 방어! 보스가 기절했어요"); }
    else if (e.k === "phase") { sound("boss"); toast(e.ph > 1 ? "마지막 힘을 끌어올려요! 방패가 걷히면 온 힘을 다해요!" : "보스의 기운이 달라졌어요! 방패를 두른 동안은 피해가 절반이에요.", "#ffb03a"); }
    else if (e.k === "charge") toast("강타가 와요! 「" + kit()[2].name + "」!", "#ff6b6b");
  });
  setInterval(() => battle && !document.hidden && paintFight(), 100);

  addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey || e.altKey) { if (e.key === "Enter" && ["nm", "rc"].includes(e.target.id)) $('#modal [data-do="yes"]').click(); return; }
    if (popups[0] && !popups[0].opt.must && (e.key === "Escape" || (popups[0].opt.map && e.code === "KeyM"))) return closeModal();
    if (popups.length || !me || $("#game").hidden || !$("#story").hidden) return;
    if (e.key === "Escape" && tab !== "hunt" && !battle) return shutPanel();
    const n = +e.key;
    if (battle) { if (n >= 1 && n <= 9) cast(n - 1); if (e.code === "KeyA") setAuto(); }
    else if (tab === "hunt" && e.code === "Space" && !document.activeElement.matches(":focus-visible")) { e.preventDefault(); STAGE.attack(); }
    else if (tab === "hunt" && e.code === "KeyQ" && !e.repeat && place === "field") setHunt();
    else if (tab === "hunt" && place === "field" && ((n >= 1 && n <= 4) || (n > 6 && me.skills[n - 3])) && $(".field-sk")) { if (!e.repeat) fieldSkill(n > 6 ? n - 3 : n - 1); }
    else if (tab === "hunt" && place === "field" && (n === 5 || n === 6)) { if (!e.repeat) drink(n - 5); }
    else if (!battle && e.code === "KeyM") worldMap();
    else if (n >= 1 && n <= 5) go(["hunt", "dungeon", "bag", "rank", "hero"][n - 1]);
  });

  // ───────────────────────── 시작 ─────────────────────────
  GROW = window.ADV_GROW({ B, STAGE, NET, SPR, esc, num, short, ic, act, modal, toast, sound, tile, view, popups, store, itemArt, itemName, book, gotItem, closeModal, repaint, begin, release,
    get me() { return me; }, get bag() { return bag; }, redraw: (top) => { if (battle || tab === "hunt" || !me) return; if (top) $("#panel").scrollTop = 0; drawPanel(); } });
  $("#recover-btn").addEventListener("click", () => { sound("tap"); GROW.recoverBox(); });
  document.querySelectorAll("[data-ic]").forEach((i) => (i.innerHTML = ic(i.dataset.ic)));

  let syncing = false, last = 0;
  async function sync() {
    if (syncing || !me || battle || document.hidden) return; // 전투 중에는 획득 창이 끼어들지 않게 쉰다 (끝날 때 함께 정산)
    syncing = true; last = Date.now();
    await act("sync", {}, true);
    syncing = false;
  }
  setInterval(() => { if (me && !document.hidden && Date.now() - last > (NET.online ? B.hunt.syncSec : 8) * 1000) sync(); }, 1000);
  document.addEventListener("visibilitychange", () => { STAGE.sleep(document.hidden); if (!document.hidden) sync(); });
  NET.onStatus((v) => { $("#net").hidden = v; if (v) toast("다시 연결됐어요!"); });

  async function start() {
    const btn = $("#start-btn"), note = $("#t-note");
    btn.disabled = true;
    btn.textContent = "모험을 준비하는 중…";
    try {
      await NET.login();
      const r = await NET.call("boot", { hunted: {} });
      if (!r || !r.ok) throw new Error((r && r.error) || "net");
      $("#game").hidden = false;
      me = r.me; // 무대가 능력치를 먼저 알아야 한다
      if (!STAGE.scene) await STAGE.start($("#stage"));
      await STAGE.setHero(me.equip, me.decor, me.job);
      last = Date.now();
      me = null;
      apply(r);
      $("#title").hidden = true;
      $(".t-top").removeAttribute("data-mute-slot");
      $(".mute").setAttribute("data-mute-slot", "");
      if (window.TodayChrome) window.TodayChrome.mount();
      sound("ok");
      const hello = () => modal(`<h2>어서 와요, ${esc(me.name)}!</h2><div class="pose live" style="height:180px">${heroArt(me)}</div><p>땅을 누르면 걷고, 사람을 누르면 말을 걸어요.<br><b>느낌표가 뜬 촌장 할아버지</b>를 먼저 만나 보세요!</p><p class="muted" style="margin-top:8px;font-size:13px">로그인 없는 게스트 계정이에요. 기기를 바꾸거나 브라우저 기록을 지우면 아래 <b class="goldt" style="font-weight:400">복구 코드</b>로 이어할 수 있어요. 꼭 적어 두세요!</p>${GROW.code() ? `<p class="code small">${GROW.code()}</p>` : ""}<div class="btns"><button class="btn gold" data-do="close">마을 둘러보기</button></div>`);
      if (r.data.born) { store("told", 0); opening(() => pickJob(true).then(hello)); }
      else if (me.job == null) pickJob(true).then(hello);
    } catch (err) {
      console.warn("adventure start:", err && err.message);
      $("#game").hidden = true;
      note.textContent = err && err.message === "no_server" ? "아직 문을 여는 중이에요. 조금 뒤에 다시 와 주세요!" : "연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.";
    }
    btn.disabled = false;
    btn.textContent = "모험 시작";
  }
  $("#start-btn").addEventListener("click", start);
  // 첫 화면을 보는 동안 미리 준비한다. 실패해도 시작할 때 다시 받는다
  setTimeout(() => { let last = null; try { last = JSON.parse(store("look")); } catch (_) { /* 처음 온 사람 */ } SPR.warm(last).catch(() => {}); }, 300);
})();
