/**
 * 오늘의 모험가 — 밸런스 설정 (여기 한 곳에서만 고친다)
 *  - 화면(브라우저)과 서버(PostgreSQL)가 같은 값을 쓴다.
 *  - 고친 뒤 `node scripts/today-adventure/build-sql.js` 를 돌려 나온 config.sql 을 서버에 넣어야 서버에도 반영된다.
 *  - 전투 계산이 두 곳에서 똑같이 나오도록 모든 값은 정수(천분율 등)로 둔다.
 */
((root, make) => {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.ADV_BALANCE = make();
})(typeof self !== "undefined" ? self : this, () => {
  "use strict";
  const R = Math.round;

  // ── 성장 ──────────────────────────────────────────
  const maxLevel = 80; // 71~80 은 오래 키우는 사람의 목표 (정예 · 희귀 몬스터 · 무한의 탑)
  const hero = {
    base: { atk: 10, def: 5, hp: 100, crit: 50, aspd: 100 }, // crit 천분율 · aspd 100 = 초당 1번
    perLevel: { atk: 3, def: 2, hp: 22 },
    critDmg: 1700,
    critMax: 600,
    aspdMax: 200,
  };
  /** 몬스터 레벨별 기본 능력치 */
  const mobStat = (lv) => ({
    hp: R(20 + 8 * lv + 0.42 * lv * lv),
    atk: R(4 + 3.6 * lv),
    def: R(1 + 2 * lv),
    xp: R(5 + 1.8 * lv + 0.05 * lv * lv),
    gold: R(3 + 0.7 * lv),
  });
  /** 레벨 L → L+1 에 필요한 경험치: 그 레벨 사냥터에서 걸리는 시간(시간 단위)으로 정한다 */
  const xpNeed = [0];
  // 50 까지는 예전 그대로, 그 뒤로는 한 단계에 하루 남짓에서 아주 천천히 늘어난다
  for (let L = 1; L < maxLevel; L++) xpNeed.push(R((900 * mobStat(Math.min(70, L)).xp * (L <= 50 ? 0.012 + 0.0095 * L * L : 23.8 + (L - 50) * 0.35)) / 5) * 5);

  // ── 지역 5곳 · 사냥터 20곳 (한 지역에 넷씩, 레벨 1~70) ─────────────────────────
  // minLevel 은 지역에 처음 들어갈 수 있는 레벨. 예전 규칙으로 이미 들어갈 수 있던 사람은 서버의 old_zone 으로 계속 열려 있다
  const zones = [
    { name: "초보자의 숲", minLevel: 1, needBoss: 0 },
    { name: "잊혀진 광산", minLevel: 10, needBoss: 1 },
    { name: "어둠의 지하묘지", minLevel: 24, needBoss: 2 },
    { name: "불타는 용암동굴", minLevel: 39, needBoss: 3 },
    { name: "고대 용의 성전", minLevel: 54, needBoss: 4 },
  ];
  // [이름, 그곳 이야기, 토박이 둘 · 떠돌이 둘의 레벨]
  const PLACE = [
    ["햇살 초원", "개울이 흐르는 탁 트인 풀밭. 모험은 여기서 시작해요.", [1, 2, 2, 3]],
    ["버섯 숲", "집채만 한 버섯 사이로 오솔길이 구불구불 이어져요.", [3, 4, 4, 5]],
    ["깊은 수풀", "햇빛이 잘 들지 않는 숲. 늪과 쓰러진 나무를 조심해요.", [5, 7, 6, 8]],
    ["고대 나무의 심장", "천 년 된 황금 나무를 둘러싼 숲의 한가운데예요.", [8, 10, 9, 9]],
    ["폐광 입구", "낡은 수레와 갱목, 그리고 끝이 보이지 않는 구덩이.", [11, 13, 12, 14]],
    ["수정 동굴", "푸른 수정이 스스로 빛나는 지하 호수예요.", [15, 17, 16, 18]],
    ["지하 용암맥", "바위가 갈라진 틈마다 뜨거운 용암이 흘러요.", [19, 21, 20, 22]],
    ["광산 군주의 방", "금더미가 쌓인 옛 광산 임금의 대전이에요.", [23, 25, 24, 24]],
    ["망자의 묘지", "달빛 아래 비석이 줄지어 서 있어요.", [26, 28, 27, 29]],
    ["봉인된 회랑", "바닥의 마법진이 무언가를 가두고 있어요.", [30, 32, 31, 33]],
    ["망령의 지하성", "끊어진 돌다리 아래로 푸른 어둠이 깔려요.", [34, 36, 35, 37]],
    ["죽음의 군주 제단", "초록 불꽃이 타오르는 해골 제단이에요.", [38, 40, 39, 39]],
    ["잿빛 화산지대", "재가 눈처럼 내려앉은 넓은 벌판이에요.", [41, 43, 42, 44]],
    ["용암 폭포", "사방에서 불의 강이 쏟아져 내려요.", [45, 47, 46, 48]],
    ["불꽃 심연", "불바다 위로 좁은 바윗길만 이어져요.", [49, 51, 50, 52]],
    ["화염 군주의 성소", "검은 돌로 지은 불의 임금의 집이에요.", [53, 55, 54, 54]],
    ["잊혀진 신전", "덩굴과 꽃이 뒤덮은 하얀 폐허예요.", [56, 58, 57, 59]],
    ["용의 계곡", "붉은 협곡에 커다란 용의 뼈가 잠들어 있어요.", [60, 62, 61, 63]],
    ["고대 용의 회랑", "황금 기둥과 용 석상이 끝없이 늘어서 있어요.", [64, 66, 65, 67]],
    ["용왕의 옥좌", "구름 위에 떠 있는 하늘 성전이에요.", [68, 70, 69, 69]],
  ];
  const fields = PLACE.map(([name, about, lv], i) => {
    const spot = i % 4, lo = Math.min(...lv), hi = Math.max(...lv);
    // 지역의 첫 곳은 지역이 열리면 함께, 나머지는 레벨이 되고 앞의 곳을 어느 정도 둘러보면 열린다 (레벨이 skip 이면 바로)
    return { name, about, zone: Math.floor(i / 4), spot, lv: [lo, hi], minLevel: spot ? lo - 1 : zones[i / 4].minLevel, skip: lo + 2, mobs: [] };
  });
  // 앞의 20종은 지역마다 4종씩 (던전에도 나온다), 뒤의 20종은 들판에만 산다. 순서 = 번호라서 새 몬스터는 맨 뒤에 붙인다
  // [이름, 그림, 체력%, 공격%, 방어%, 공격속도, 희귀 드롭 가산(천분율)]
  const KIND = [
    ["초록 슬라임", "slime", 100, 90, 80, 60, 0],
    ["버섯 요정", "mushroom", 95, 100, 90, 65, 10],
    ["숲 토끼", "rabbit", 80, 105, 70, 95, 10],
    ["작은 늑대", "wolf", 110, 115, 95, 85, 20],
    ["박쥐", "bat", 75, 105, 70, 110, 0],
    ["광산 벌레", "bug", 100, 95, 110, 70, 10],
    ["철 갑옷 병사", "ironguard", 110, 105, 140, 60, 20],
    ["돌 골렘", "golem", 150, 110, 150, 40, 30],
    ["좀비", "zombie", 125, 95, 80, 50, 0],
    ["해골 전사", "skeleton", 95, 115, 100, 75, 10],
    ["유령", "ghost", 85, 110, 60, 90, 20],
    ["저주받은 마법사", "cursed", 85, 145, 70, 60, 30],
    ["불꽃 슬라임", "fireslime", 105, 105, 85, 70, 0],
    ["화염 박쥐", "firebat", 80, 115, 75, 110, 10],
    ["화염 기사", "fireknight", 115, 120, 130, 65, 20],
    ["용암 골렘", "lavagolem", 155, 115, 145, 40, 30],
    ["새끼 드래곤", "babydragon", 105, 115, 100, 85, 10],
    ["드래곤 수호병", "dragonguard", 120, 110, 135, 65, 20],
    ["고대 마법사", "ancient", 90, 150, 75, 60, 20],
    ["어둠의 기사", "darkknight", 125, 125, 130, 70, 40],
    ["딸기 슬라임", "berryslime", 105, 90, 80, 60, 0],
    ["독버섯 요정", "poisonshroom", 100, 110, 90, 65, 10],
    ["뿔토끼", "hornrabbit", 90, 115, 80, 95, 20],
    ["숲 여우", "fox", 110, 115, 95, 100, 40],
    ["해골 광부", "miner", 100, 105, 100, 70, 0],
    ["수정 박쥐", "crystalbat", 85, 110, 80, 110, 10],
    ["황금 뿔벌레", "goldbug", 115, 105, 130, 65, 30],
    ["이끼 골렘", "mossgolem", 150, 115, 145, 45, 40],
    ["늪지 좀비", "swampzombie", 130, 95, 85, 50, 0],
    ["붉은 흡혈박쥐", "vampbat", 85, 120, 75, 110, 10],
    ["원한의 유령", "wraith", 95, 125, 70, 85, 20],
    ["해골 대장", "boneking", 130, 125, 120, 70, 50],
    ["용암 벌레", "lavabug", 105, 100, 115, 70, 0],
    ["불꽃 사냥개", "hellhound", 100, 120, 85, 100, 10],
    ["재의 마법사", "ashmage", 90, 145, 75, 60, 20],
    ["불꽃 드레이크", "firedrake", 130, 125, 110, 80, 50],
    ["황금 슬라임", "goldslime", 115, 105, 95, 65, 10],
    ["달빛 늑대", "moonwolf", 105, 120, 95, 100, 20],
    ["서리 드레이크", "frostdrake", 120, 120, 110, 80, 30],
    ["성역의 골렘", "holygolem", 160, 120, 150, 45, 60],
  ];
  // 떠돌이 40종: 다른 사냥터에서 흘러들어 와 그곳 빛깔로 물든 몬스터 [이름, 그림, 체력, 공격, 방어, 속도, 희귀, 물든 색, 크기%, 버릇]
  // 버릇(way): 0 그냥 · 1 돌진 · 2 멀리서 쏘기 · 3 여럿이 몰려다님
  const ROAM = [
    ["들판 토끼", "rabbit", 80, 105, 70, 95, 0, "#ffe2a8", 88, 3], ["꽃모자 버섯", "mushroom", 105, 95, 85, 60, 10, "#ffc4e0", 92, 2],
    ["이끼 슬라임", "slime", 115, 95, 95, 60, 0, "#8fe0c8", 112, 0], ["포자 토끼", "hornrabbit", 90, 115, 75, 95, 10, "#d8b8ff", 94, 1],
    ["늪 버섯", "poisonshroom", 115, 105, 100, 55, 10, "#a8d890", 112, 2], ["그림자 늑대", "wolf", 95, 125, 80, 100, 20, "#8890b8", 104, 1],
    ["황금 토끼", "rabbit", 95, 110, 85, 100, 40, "#ffd860", 112, 3], ["꿀 슬라임", "berryslime", 125, 100, 95, 55, 20, "#ffc870", 116, 0],
    ["녹슨 병사", "ironguard", 105, 100, 125, 60, 10, "#d8a080", 96, 0], ["석탄 벌레", "bug", 90, 105, 105, 80, 0, "#8a8498", 88, 3],
    ["수정 골렘", "golem", 145, 105, 140, 45, 30, "#8fd8ff", 104, 0], ["푸른 광부", "miner", 95, 110, 95, 75, 10, "#a8c0ff", 100, 2],
    ["용암 박쥐", "bat", 80, 115, 70, 110, 10, "#ffa070", 100, 3], ["달궈진 골렘", "mossgolem", 150, 115, 140, 45, 30, "#ff9a78", 112, 0],
    ["황금 근위병", "ironguard", 120, 110, 145, 60, 30, "#ffe08a", 108, 1], ["황금 박쥐", "crystalbat", 85, 120, 80, 110, 20, "#ffe27a", 102, 3],
    ["무덤 해골", "skeleton", 95, 110, 95, 75, 0, "#b8e0b0", 96, 0], ["떠도는 넋", "ghost", 80, 115, 60, 90, 20, "#b0d8ff", 88, 2],
    ["봉인된 마법사", "cursed", 90, 140, 75, 60, 30, "#d0a8ff", 104, 2], ["썩은 파수꾼", "zombie", 135, 100, 95, 50, 0, "#c0a8d8", 110, 0],
    ["지하성 해골병", "skeleton", 105, 115, 115, 75, 10, "#98c0ff", 106, 1], ["푸른 흡혈박쥐", "vampbat", 85, 120, 75, 110, 10, "#90b0ff", 98, 3],
    ["제단의 망령", "wraith", 95, 130, 70, 85, 30, "#a0ffb8", 106, 2], ["역병 좀비", "swampzombie", 140, 105, 90, 50, 10, "#d8e078", 112, 0],
    ["잿빛 박쥐", "firebat", 80, 110, 75, 110, 0, "#b8b0b8", 94, 3], ["재 사냥개", "hellhound", 95, 120, 80, 100, 10, "#c8b8b0", 96, 1],
    ["용암 방울", "fireslime", 115, 110, 90, 65, 10, "#ffe080", 114, 0], ["화산 골렘", "lavagolem", 150, 110, 145, 40, 30, "#d89888", 96, 0],
    ["심연의 벌레", "lavabug", 105, 110, 120, 70, 10, "#ff8890", 110, 1], ["불씨 박쥐", "firebat", 85, 120, 75, 110, 20, "#ffe070", 104, 3],
    ["성소의 기사", "fireknight", 120, 120, 135, 65, 30, "#ffe8c0", 108, 1], ["불의 사제", "ashmage", 95, 145, 75, 60, 30, "#ff9a88", 104, 2],
    ["덩굴 수호병", "dragonguard", 115, 105, 130, 65, 10, "#b0e098", 98, 0], ["신전 늑대", "moonwolf", 100, 120, 90, 100, 10, "#ffe8b8", 98, 1],
    ["붉은 새끼용", "babydragon", 100, 120, 95, 85, 20, "#ff9890", 104, 2], ["협곡 골렘", "holygolem", 155, 115, 145, 45, 40, "#e8b088", 100, 0],
    ["회랑의 기사", "darkknight", 120, 125, 130, 70, 40, "#a8b8ff", 100, 1], ["황금 새끼용", "babydragon", 105, 120, 100, 85, 30, "#ffe080", 108, 2],
    ["용왕의 마법사", "ancient", 95, 150, 80, 60, 40, "#ffe0a0", 106, 2], ["하늘 드레이크", "frostdrake", 125, 125, 110, 80, 50, "#d0e8ff", 108, 1],
  ];
  // 정예(사냥터마다 하나, 그림 e1~e20)와 희귀(가끔 나타남, 그림 r1~r20)
  const ELITE = ["초원의 대장 토끼", "버섯 할아범", "늪의 우두머리", "고목 골렘", "폐광 감독관", "수정등 골렘", "용암 광부장", "황금 골렘", "늙은 무덤지기", "봉인의 해골왕", "지하성 기사단장", "금단의 마법사", "잿더미 골렘", "폭포의 불사냥개", "심연의 화염 기사", "성소의 대사제", "꽃덩굴 골렘", "계곡의 우두머리", "회랑의 수호대장", "옥좌의 흑기사"];
  const RARE = ["네잎클로버 슬라임", "무지개 버섯", "달토끼", "황금 여우", "보석 박쥐", "무지개 벌레", "흑요석 병사", "다이아 벌레", "별빛 유령", "은빛 박쥐", "보랏빛 원혼", "순백의 해골", "푸른 불꽃 슬라임", "푸른 불 박쥐", "검은 드레이크", "태양 벌레", "별사탕 슬라임", "무지개 새끼용", "은빛 드레이크", "천상의 마법사"];
  const scale = (lv, k, hpMul = 100, atkMul = 100) => {
    const s = mobStat(lv);
    return {
      hp: R((s.hp * k[2] * hpMul) / 10000),
      atk: R((s.atk * k[3] * atkMul) / 10000),
      def: R((s.def * k[4]) / 100),
      spd: k[5],
    };
  };
  // kind 1 정예 · 2 희귀. 정예는 체력도 보상도 여러 마리 몫, 희귀는 서버가 정한 때에만 한 마리
  const entry = (k, f, lv, more = {}, hpMul = 100, atkMul = 100, pay = 1) => {
    const s = mobStat(lv);
    const eff = ((k[2] + k[3] + k[4]) / 300) * pay; // 센 몬스터일수록 보상도 조금 더
    return { name: k[0], art: k[1], zone: fields[f].zone, field: f, lv, ...scale(lv, k, hpMul, atkMul), xp: R(s.xp * eff), gold: R(s.gold * eff), rare: k[6], ...more };
  };
  const mobs = [
    ...KIND.map((k, i) => { const f = Math.floor((i % 20) / 4) * 4 + (i % 4); return entry(k, f, PLACE[f][2][i < 20 ? 0 : 1], { way: { mushroom: 2, cursed: 2, ancient: 2, ashmage: 2, poisonshroom: 2, wolf: 1, hornrabbit: 1, hellhound: 1, moonwolf: 1, darkknight: 1, fireknight: 1, bat: 3, crystalbat: 3, vampbat: 3, firebat: 3 }[k[1]] || 0 }); }),
    ...ROAM.map((k, i) => { const f = i >> 1; return entry(k, f, PLACE[f][2][2 + (i % 2)], { tint: k[7], size: k[8], way: k[9] }); }),
    ...ELITE.map((n, f) => entry([n, "e" + (f + 1), 110, 110, 115, 75, 120], f, fields[f].lv[1], { kind: 1, size: 132 }, 330, 125, 3.4)),
    ...RARE.map((n, f) => entry([n, "r" + (f + 1), 100, 105, 90, 80, 1000], f, fields[f].lv[1], { kind: 2, size: 112 }, 260, 105, 6)),
  ];
  mobs.forEach((m, i) => fields[m.field].mobs.push(i));

  const bossId = mobs.length; // 보스 번호 = bossId + 던전
  const bosses = [
    { name: "숲의 왕 킹슬라임", art: "kingslime", line: "젤리 왕관을 쓴 숲의 주인" },
    { name: "광산 군주 크리스탈 골렘", art: "crystalgolem", line: "수정 심장이 뛰는 거대한 바위" },
    { name: "묘지의 왕 리치", art: "lich", line: "천 년 동안 잠들지 않은 마법왕" },
    { name: "용암 군주 이프리트", art: "ifrit", line: "화산 속에서 태어난 불의 정령" },
    { name: "고대룡 아우렐리온", art: "elderdragon", line: "성전을 지키는 마지막 황금룡" },
  ];

  // ── 자동 사냥 ──────────────────────────────────────
  const hunt = {
    kinds: 4, // 자동 사냥은 잡을 수 있는 몬스터 가운데 레벨이 높은 이만큼만 고른다
    spawnMs: 900, // 다음 몬스터가 걸어오는 시간
    sustain: 16, // 한 마리 잡을 때마다 최대 체력의 몇 % 만큼 버틸 수 있나 (넘으면 효율이 떨어짐)
    minEff: 25, // 아무리 벅차도 이 % 는 얻는다
    onlineGapSec: 120, // 이보다 오래 비웠으면 오프라인 보상으로 계산
    skillPct: 50, // 직접 사냥: 스킬을 잘 쓰면 한 마리에 드는 시간이 이 % 까지 줄 수 있다
    offlinePct: 70,
    offlineCapSec: 8 * 3600,
    dropPermyriad: 110, // 만분율: 한 마리당 장비가 나올 확률
    pityAt: [4, 14, 32], // 처음 시작한 사람은 이 마리째에 꼭 하나씩
    offlineDropMax: 20,
    syncSec: 30,
  };

  // ── 사냥터의 체력 (화면에서만 센다. 쓰러져도 잃는 것은 없다) ──
  const field = {
    hurt: 160, // 몬스터가 때리는 힘 %
    calmSec: 6, // 이만큼 맞지 않아야 쉬기 시작한다
    rest: 2, // 쉴 때 1초에 차는 체력 %
    foes: 3, // 한꺼번에 덤비는 몬스터 수
    autoRest: [25, 85], // 자동 사냥: 체력이 앞 % 아래면 물러나 뒤 % 까지 쉰다
    each: 20, // 지도 하나에 사는 수 (종마다)
    elites: 3, // 지도 하나에 사는 정예 수
  };

  // ── 탐험: 사냥터마다 영원히 남는 기록 ─────────────────
  const explore = {
    openKills: 80, // 앞 사냥터에서 이만큼 잡으면 다음 곳이 열린다
    rareSec: [240, 480], // 희귀 몬스터는 이 사이의 시간(초)이 지나야 다시 나타난다 (서버가 정한다)
    uniqPct: 10, // 그 지역 희귀 몬스터 전용 장비 (grow.uniques 5~9)
    rareDrop: [0, 0, 700, 270, 30, 0], // 희귀 몬스터가 꼭 떨어뜨리는 그 지역 세트 장비의 등급 확률
    kinds: 10, elite: 10, rare: 15, kills: 35, // 탐험도 %: 종마다 10(여섯 종 가운데 넷) · 정예 · 희귀 · 처치
    // 사냥터 의뢰 (한 번씩). 보상 = 그곳 몬스터 몇 마리 어치 + 재료(레벨 11부터)
    quests: [
      { name: "몬스터 300마리 물리치기", type: "kills", n: 300, goldKills: 120, xpKills: 60, mats: [20, 2, 0, 5, 4] },
      { name: "정예 몬스터 5마리 물리치기", type: "elites", n: 5, goldKills: 120, xpKills: 80, mats: [20, 4, 0, 5, 6] },
      { name: "희귀 몬스터 만나서 이기기", type: "rares", n: 1, goldKills: 150, xpKills: 100, mats: [30, 6, 1, 0, 10] },
      { name: "탐험도 100% 채우기", type: "pct", n: 100, goldKills: 300, xpKills: 150, mats: [40, 8, 2, 10, 10], item: 1 },
    ],
  };

  // ── 던전 5개 × 10층 ────────────────────────────────
  const dungeons = zones.map((z, d) => ({ name: z.name, minLevel: [1, 9, 23, 38, 53][d], needBoss: z.needBoss, boss: d }));
  const dungeon = {
    entriesPerDay: 5, // 던전마다 · 새 층을 깨면 횟수를 돌려준다
    maxTicks: 900, // 0.1초 단위 (90초)
    firstXpKills: 35, // 첫 클리어 보상 = 그 층 몬스터 몇 마리 어치
    firstGoldKills: 60,
    repeatPct: 40, // 다시 깨면 이 % 만
    bossMul: 3,
    repeatDropPct: 45,
  };
  const floors = [];
  for (let d = 0; d < 5; d++) {
    const ks = [0, 1, 2, 3].map((i) => KIND[d * 4 + i]);
    for (let f = 1; f <= 10; f++) {
      const lv = d ? R(fields[d * 4].lv[0] + ((f - 1) * (fields[d * 4 + 3].lv[1] - fields[d * 4].lv[0])) / 9) : f;
      const hpMul = 95 + f * 5 + d * 14;
      const atkMul = R(48 + f * 1.4 + d * 4);
      const pick = (n) => {
        const mi = (f + n) % Math.min(4, 1 + Math.ceil(f / 2));
        return { m: d * 4 + mi, ...scale(lv, ks[mi], hpMul, atkMul) };
      };
      const waves = [];
      if (f < 10) {
        waves.push([pick(0), pick(1)]);
        waves.push(f >= 4 ? [pick(1), pick(2), pick(3)] : [pick(1), pick(2)]);
        if (f >= 7) waves.push([pick(0), pick(2), pick(3)]);
      } else {
        waves.push([pick(0), pick(2)]);
        const s = mobStat(lv);
        waves.push([{ m: bossId + d, boss: 1, hp: R(s.hp * (11 + d)), atk: R(s.atk * (1 + d * 0.06)), def: R(s.def * 1.15), spd: 60 }]);
      }
      const s = mobStat(lv);
      const bm = f === 10 ? dungeon.bossMul : 1;
      floors.push({ d, f, lv, waves, xp: R(s.xp * dungeon.firstXpKills * bm), gold: R(s.gold * dungeon.firstGoldKills * bm), power: 0 });
    }
  }
  // 권장 전투력: scripts/today-adventure/tune.js 가 봇으로 재서 알려 준 값
  const floorPower = [
    165, 170, 175, 180, 222, 234, 351, 395, 424, 475,
    480, 485, 490, 762, 882, 959, 1320, 1395, 1860, 1865,
    1870, 1896, 1988, 2162, 2233, 2814, 3224, 3788, 3793, 3798,
    3803, 3980, 4066, 4985, 5118, 5349, 6979, 6984, 6989, 6994,
    6999, 7408, 7550, 7819, 7960, 8839, 10607, 10946, 11618, 11623,
  ];
  floors.forEach((f, i) => (f.power = floorPower[i] || 0));

  // ── 직업 5종 · 스킬 7개씩 ──────────────────────────
  // 0 하나를 세게 · 1 모두 · 2 막기(직업마다 막는 방식이 다름) · 3 치명타 · 4~6 은 직업마다 다르다. 배우는 레벨은 같다 (전직해도 스킬 레벨이 이어진다)
  // 덧붙는 값: way(막기) dodge 피하고 빨라짐 · barrier 대신 맞는 보호막 · counter 되돌려 주기 / all 모두 · hits 여러 번 · heal 최대 체력의 천분율 회복 · stun 멈추는 시간(0.1초)
  // mul: 피해 배율(천분율) · cd/dur: 0.1초 단위 · mp: 0~100
  const jobSkills = (rows) => rows.map(([id, name, desc, mul, mulUp, cd, mp, dur, more], i) => ({ id, name, desc, mul, mulUp, cd, mp, dur, all: i === 1 ? 1 : 0, hits: 1, heal: 0, stun: 0, ...more, minLevel: [1, 3, 5, 8, 14, 24, 36][i] }));
  // stat: 직업 능력치 보정 (%) · crit 은 더하는 값(천분율) · range: 화면에서 떨어져 싸우는 거리
  const jobs = [
    { id: "warrior", name: "전사", short: "튼튼한 몸으로 맨 앞에서 싸워요.", tags: ["체력 높음", "가까이서 베기"], stat: { atk: 100, def: 100, hp: 100, aspd: 100 }, crit: 0, range: 0,
      weapons: ["초보자의 검", "광부의 강철검", "달빛 은검", "화염 대검", "용의 성검"],
      skills: jobSkills([
        ["smash", "강력한 일격", "맨 앞의 적 하나를 온 힘으로 내려쳐요.", 2600, 180, 50, 22, 0],
        ["spin", "회전 베기", "빙글 돌며 모든 적을 한꺼번에 베어요.", 1400, 110, 80, 30, 0],
        ["guard", "방어 자세", "잠시 받는 피해를 크게 줄여요. 보스의 강타를 막으면 보스가 기절하고 마나를 돌려받아요.", 600, 15, 90, 16, 25],
        ["focus", "치명타 집중", "잠시 동안 치명타 확률이 크게 올라요.", 300, 25, 150, 26, 60],
        ["combo", "연속 베기", "빛나는 검으로 맨 앞의 적을 눈 깜짝할 새 다섯 번 베어요.", 1400, 100, 110, 28, 0, { hits: 5 }],
        ["quake", "대지 가르기", "높이 뛰어올라 땅을 내리쳐요. 모든 적이 다치고 잠시 기절해요.", 2400, 200, 200, 38, 0, { all: 1, stun: 15 }],
        ["skysword", "천공의 검", "하늘에서 거대한 빛의 검이 떨어져 모든 적을 물리치고, 내 체력도 채워 줘요.", 5200, 420, 400, 50, 0, { all: 1, heal: 200 }],
      ]) },
    { id: "archer", name: "궁수", short: "멀리서 빠르게 화살을 쏘아요.", tags: ["공격 빠름", "치명타 높음"], stat: { atk: 98, def: 94, hp: 94, aspd: 110 }, crit: 60, range: 2.5,
      weapons: ["초보자의 활", "광부의 강철활", "달빛 은활", "화염 장궁", "용의 성궁"],
      skills: jobSkills([
        ["shot", "꿰뚫는 화살", "숨을 고르고 맨 앞의 적에게 강한 화살을 쏘아요.", 2300, 160, 42, 20, 0],
        ["rain", "화살비", "하늘로 쏜 화살이 모든 적에게 쏟아져요.", 1300, 105, 72, 28, 0],
        ["dodge", "바람 걸음", "바람처럼 움직여 공격을 아예 피하고, 그동안 화살도 더 빨리 쏴요. 보스의 강타를 피하면 보스가 기절하고 마나를 돌려받아요.", 380, 20, 90, 16, 25, { way: "dodge" }],
        ["focus", "매의 눈", "잠시 동안 치명타 확률이 크게 올라요.", 320, 26, 150, 26, 60],
        ["volley", "별빛 연사", "별빛 화살 여덟 발을 쉬지 않고 쏘아요.", 600, 48, 95, 26, 0, { hits: 8 }],
        ["breeze", "바람의 축복", "따뜻한 바람이 내 체력을 채워 주고 모든 적을 밀어내요.", 1000, 80, 220, 32, 0, { all: 1, heal: 280 }],
        ["phoenix", "봉황 화살", "불타는 봉황이 되어 날아가는 화살! 맨 앞의 적 하나에게 엄청난 피해를 줘요.", 8000, 650, 400, 50, 0],
      ]) },
    { id: "mage", name: "마법사", short: "별빛 마법으로 한꺼번에 물리쳐요.", tags: ["마법 강함", "체력 낮음"], stat: { atk: 120, def: 90, hp: 90, aspd: 92 }, crit: 0, range: 2.3,
      weapons: ["초보자의 지팡이", "광부의 수정 지팡이", "달빛 지팡이", "화염 지팡이", "용의 성장"],
      skills: jobSkills([
        ["fire", "불덩이", "커다란 불덩이를 맨 앞의 적에게 던져요.", 2700, 190, 52, 22, 0],
        ["storm", "별똥별", "별똥별을 떨어뜨려 모든 적을 크게 다치게 해요.", 1600, 125, 82, 30, 0],
        ["barrier", "마법 보호막", "내 대신 맞아 주는 보호막을 둘러요. 정해진 만큼 맞으면 깨져요. 보스의 강타를 막으면 보스가 기절하고 마나를 돌려받아요.", 230, 23, 90, 16, 40, { way: "barrier" }],
        ["focus", "마력 집중", "잠시 동안 치명타 확률이 크게 올라요.", 300, 25, 150, 26, 60],
        ["frost", "얼음 감옥", "모든 적을 얼음 속에 가둬 잠시 움직이지 못하게 해요.", 1700, 140, 160, 32, 0, { all: 1, stun: 25 }],
        ["moon", "달빛 치유", "달님의 빛이 내 체력을 크게 채워 주고, 맨 앞의 적에게도 쏟아져요.", 1500, 120, 220, 34, 0, { heal: 340 }],
        ["meteor", "유성 폭풍", "하늘이 열리며 유성이 네 번 쏟아져 모든 적을 덮쳐요.", 1450, 115, 420, 52, 0, { all: 1, hits: 4 }],
      ]) },
    { id: "paladin", name: "성기사", short: "빛나는 망치와 방패로 끝까지 버텨요.", tags: ["가장 튼튼함", "스스로 회복"], stat: { atk: 96, def: 116, hp: 108, aspd: 94 }, crit: 0, range: 0,
      weapons: ["초보자의 망치", "광부의 강철망치", "달빛 은망치", "화염 철퇴", "용의 성망치"],
      skills: jobSkills([
        ["holy", "빛의 망치", "빛을 모은 망치로 맨 앞의 적을 힘껏 내려쳐요.", 2500, 175, 50, 22, 0],
        ["lightwave", "빛의 파동", "둥근 빛이 퍼져 나가 모든 적을 밀어내요.", 1350, 108, 80, 30, 0],
        ["aegis", "수호의 방패", "방패를 들어 받는 피해를 줄이고, 그 순간 체력도 조금 채워요. 보스의 강타를 막으면 보스가 기절하고 마나를 돌려받아요.", 520, 16, 90, 16, 25, { heal: 60 }],
        ["focus", "신의 가호", "잠시 동안 치명타 확률이 크게 올라요.", 300, 25, 150, 26, 60],
        ["judge", "심판의 망치", "하늘에서 커다란 빛의 망치가 떨어져 맨 앞의 적을 치고, 모든 적을 잠시 기절시켜요.", 5400, 390, 130, 30, 0, { stun: 12 }],
        ["angel", "천사의 손길", "하얀 날개가 나를 감싸 체력을 크게 채우고, 모든 적에게도 빛이 쏟아져요.", 1000, 80, 220, 34, 0, { all: 1, heal: 300 }],
        ["heaven", "천상의 빛", "구름 사이로 빛기둥이 세 번 쏟아져 모든 적을 물리치고, 내 체력도 채워 줘요.", 1750, 140, 410, 52, 0, { all: 1, hits: 3, heal: 150 }],
      ]) },
    { id: "monk", name: "무투가", short: "빠른 주먹과 발차기로 쉴 새 없이 몰아쳐요.", tags: ["공격 아주 빠름", "맞받아치기"], stat: { atk: 91, def: 100, hp: 105, aspd: 122 }, crit: 20, range: 0,
      weapons: ["초보자의 권갑", "광부의 강철권갑", "달빛 은권갑", "화염 권갑", "용의 성권갑"],
      skills: jobSkills([
        ["fist", "바위 깨기", "한 걸음 크게 내디디며 맨 앞의 적에게 묵직한 주먹을 꽂아요.", 2350, 165, 44, 20, 0],
        ["whirl", "회오리 차기", "뛰어올라 빙글 돌며 모든 적을 걷어차요.", 1350, 108, 74, 28, 0],
        ["counter", "맞받아치기", "공격을 흘려 피해를 줄이고, 때린 적에게 그대로 되돌려 줘요. 보스의 강타를 흘리면 보스가 기절하고 마나를 돌려받아요.", 480, 16, 90, 16, 25, { way: "counter" }],
        ["focus", "기 모으기", "잠시 동안 치명타 확률이 크게 올라요.", 300, 25, 150, 26, 60],
        ["flurry", "번개 연타", "맨 앞의 적에게 눈에 안 보일 만큼 빠른 주먹을 열 번 날려요.", 560, 43, 100, 27, 0, { hits: 10 }],
        ["uprise", "용오름 차기", "회오리를 타고 솟구쳐 올라 모든 적을 띄우고 잠시 기절시켜요.", 2300, 190, 195, 37, 0, { all: 1, stun: 14 }],
        ["kiwave", "푸른 기운포", "온 힘을 두 손에 모아 거대한 푸른 기운을 쏘아요. 모든 적이 다섯 번 맞아요.", 1100, 88, 410, 51, 0, { all: 1, hits: 5 }],
      ]) },
  ];
  const skill = { maxLevel: 10, goldBase: 200, goldPow: 23, levelStep: 4 }; // 스킬 레벨 n+1 은 캐릭터 레벨 n*4 부터
  const skillCost = [0];
  for (let n = 1; n < skill.maxLevel; n++) skillCost.push(R((skill.goldBase * Math.pow(skill.goldPow / 10, n - 1)) / 10) * 10);

  /** 던전 전투 공통 규칙 (서버 다시 계산과 화면이 함께 씀) */
  const fight = { mpStart: 500, mpMax: 1000, mpRegen: 6, waveGap: 10, heavyEvery: 3, chargeTicks: 16, heavyMul: 3000, stunTicks: 25, parryMp: 200, dodgeHaste: 130, counter: 1200 };

  // ── 마을 상점 (값 = 내 레벨 몬스터 몇 마리 어치 골드) ──
  const shop = { kills: [12, 12, 260], perRun: 3, cap: 30, heal: 40, mana: 400, cd: 120 }; // 체력 물약(%) · 마나 물약 · 장비 상자. 물약은 한 판에 종류마다 perRun 개

  // ── 장비 ───────────────────────────────────────────
  const rarities = [
    { id: "common", name: "일반", mul: 100, subs: 0, color: "#9aa3b5" },
    { id: "uncommon", name: "고급", mul: 122, subs: 1, color: "#4fb85c" },
    { id: "rare", name: "희귀", mul: 150, subs: 2, color: "#3f8cff" },
    { id: "epic", name: "영웅", mul: 185, subs: 3, color: "#a457f0" },
    { id: "legend", name: "전설", mul: 230, subs: 4, color: "#ff9d1f" },
    { id: "mythic", name: "신화", mul: 265, subs: 4, color: "#ff4f7b" },
  ];
  // 값 = (a + b × 아이템레벨) ÷ 10
  const slots = [
    { id: "weapon", name: "무기", main: { atk: [30, 15] }, names: jobs[0].weapons },
    { id: "helmet", name: "투구", main: { hp: [80, 45], def: [10, 3] }, names: ["나뭇잎 모자", "광부의 안전모", "달빛 두건", "불꽃 투구", "용뿔 투구"] },
    { id: "armor", name: "갑옷", main: { def: [20, 9], hp: [100, 40] }, names: ["여행자의 옷", "강철 흉갑", "그림자 외투", "화염 갑옷", "용비늘 갑옷"] },
    { id: "gloves", name: "장갑", main: { atk: [10, 6], crit: [120, 2] }, names: ["가죽 장갑", "강철 장갑", "저주받은 장갑", "용암 건틀릿", "용발톱 건틀릿"] },
    { id: "boots", name: "신발", main: { def: [10, 4], aspd: [30, 1] }, names: ["산책 신발", "작업 장화", "유령 장화", "불꽃 장화", "용날개 장화"] },
    { id: "ring", name: "반지", main: { atk: [10, 4], crit: [150, 2], hp: [30, 15] }, names: ["나무 반지", "수정 반지", "해골 반지", "루비 반지", "용의 눈 반지"] },
  ];
  const subs = { atk: [10, 3], def: [10, 3], hp: [50, 20], crit: [100, 1], aspd: [20, 0] };
  const item = {
    rollMin: 90,
    rollMax: 110,
    bagMax: 60,
    plusMax: 10,
    plusPct: 8, // 강화 1 당 주 능력치 +8%
    enhanceRate: [100, 100, 100, 95, 90, 80, 70, 60, 50, 40], // 실패해도 부서지지 않음
    failBonus: 10, // 실패할 때마다 다음 확률 +10%
    enhanceGold: [15, 6, 13], // (15 + 6 × 아이템레벨 + 1.3 × 아이템레벨²) × 등급배수 × (강화+1)
    sellGold: [8, 3],
  };
  // 등급 확률 (천분율 합 1000)
  const drop = {
    hunt: [650, 262, 75, 12, 1],
    offline: [720, 235, 45, 0, 0],
    floor: [350, 400, 200, 46, 4],
    boss: [0, 380, 430, 170, 20],
    firstBossMin: [2, 2, 3, 3, 4], // 보스 첫 클리어 때 최소 등급 (희귀 · 희귀 · 영웅 · 영웅 · 전설)
  };

  // ── 일일 퀘스트 (매일 오전 9시 KST) ────────────────
  const missions = [
    { id: "kill50", name: "몬스터 50마리 처치", type: "kill", n: 50, goldKills: 40, xpKills: 20 },
    { id: "kill100", name: "몬스터 100마리 처치", type: "kill", n: 100, goldKills: 60, xpKills: 30 },
    { id: "item1", name: "장비 1개 획득", type: "item", n: 1, goldKills: 40, xpKills: 20 },
    { id: "enh1", name: "장비 1회 강화", type: "enhance", n: 1, goldKills: 60, xpKills: 20 },
    { id: "dun1", name: "던전 1회 도전", type: "dungeon", n: 1, goldKills: 40, xpKills: 30 },
    { id: "boss1", name: "보스 1회 처치", type: "boss", n: 1, goldKills: 100, xpKills: 50 },
    { id: "all", name: "오늘의 퀘스트 모두 완료", type: "all", n: 6, goldKills: 150, xpKills: 80, box: 1 },
    // min: 이 레벨부터 보인다 · mats: [가루, 결정, 정수, 연구 노트, 펫 조각] · week: 월요일 오전 9시에 바뀐다 (주간 시즌과 같은 시각)
    { id: "x_item3", name: "장비 3개 획득", type: "item", n: 3, goldKills: 30, xpKills: 10, min: 11, mats: [15, 0, 0, 0, 0] },
    { id: "x_dun3", name: "던전 · 탑 3회 도전", type: "dungeon", n: 3, goldKills: 40, xpKills: 20, min: 11, mats: [0, 2, 0, 8, 0] },
    { id: "x_raid1", name: "함께 보스 1회 도전", type: "raid", n: 1, goldKills: 40, xpKills: 20, min: 11, mats: [0, 0, 0, 0, 10] },
    { id: "w_kill", name: "몬스터 5,000마리 처치", type: "kill", n: 5000, goldKills: 300, xpKills: 150, min: 11, week: 1, mats: [60, 0, 0, 20, 0] },
    { id: "w_item", name: "장비 30개 획득", type: "item", n: 30, goldKills: 200, xpKills: 80, min: 11, week: 1, mats: [0, 10, 0, 0, 0] },
    { id: "w_enh", name: "장비 10회 강화", type: "enhance", n: 10, goldKills: 300, xpKills: 80, min: 11, week: 1, mats: [80, 0, 0, 0, 0] },
    { id: "w_win", name: "던전 · 탑 20층 깨기", type: "win", n: 20, goldKills: 300, xpKills: 150, min: 11, week: 1, mats: [0, 6, 1, 20, 0] },
    { id: "w_boss", name: "보스 5회 처치", type: "boss", n: 5, goldKills: 300, xpKills: 150, min: 11, week: 1, mats: [0, 8, 2, 0, 0] },
    { id: "w_raid", name: "함께 보스 5회 도전", type: "raid", n: 5, goldKills: 200, xpKills: 100, min: 11, week: 1, mats: [0, 0, 0, 0, 40] },
    { id: "w_all", name: "주간 퀘스트 모두 완료", type: "wall", n: 6, goldKills: 600, xpKills: 300, min: 11, week: 1, box: 2, mats: [0, 10, 3, 0, 40] },
  ];

  // ── 업적 → 칭호 ────────────────────────────────────
  const achievements = [
    { id: "a_start", title: "새내기 모험가", name: "몬스터 10마리 처치", stat: "kills", n: 10, gold: 50 },
    { id: "a_hunter", title: "부지런한 사냥꾼", name: "몬스터 1,000마리 처치", stat: "kills", n: 1000, gold: 500 },
    { id: "a_master", title: "사냥의 달인", name: "몬스터 20,000마리 처치", stat: "kills", n: 20000, gold: 8000 },
    { id: "a_lv10", title: "떠오르는 별", name: "레벨 10 달성", stat: "level", n: 10, gold: 300 },
    { id: "a_lv30", title: "이름난 용사", name: "레벨 30 달성", stat: "level", n: 30, gold: 3000 },
    { id: "a_lv50", title: "전설의 모험가", name: "레벨 50 달성", stat: "level", n: 50, gold: 20000 },
    { id: "a_plus10", title: "불꽃 대장장이", name: "장비를 +10 까지 강화", stat: "plus", n: 10, gold: 2000 },
    { id: "a_legend", title: "행운아", name: "전설 장비 획득", stat: "rarity", n: 4, gold: 2000 },
    { id: "a_boss1", title: "숲의 수호자", name: "킹슬라임 처치", stat: "floors", n: 10, gold: 300 },
    { id: "a_boss2", title: "광산 탐험가", name: "크리스탈 골렘 처치", stat: "floors", n: 20, gold: 1000 },
    { id: "a_boss3", title: "묘지의 등불", name: "리치 처치", stat: "floors", n: 30, gold: 3000 },
    { id: "a_boss4", title: "불꽃 정복자", name: "이프리트 처치", stat: "floors", n: 40, gold: 6000 },
    { id: "a_boss5", title: "용을 이긴 자", name: "아우렐리온 처치", stat: "floors", n: 50, gold: 15000 },
    { id: "a_lv60", title: "별을 품은 자", name: "레벨 60 달성", stat: "level", n: 60, gold: 50000 },
    { id: "a_lv70", title: "하늘에 닿은 자", name: "레벨 70 달성", stat: "level", n: 70, gold: 80000 },
    { id: "a_lv80", title: "오늘의 전설", name: "레벨 80 달성", stat: "level", n: 80, gold: 150000 },
    { id: "a_codex50", title: "꼼꼼한 수집가", name: "장비 도감 50칸 채우기", stat: "codex", n: 50, gold: 5000 },
    { id: "a_codex150", title: "도감 박사", name: "장비 도감 150칸 채우기", stat: "codex", n: 150, gold: 30000 },
    { id: "a_pet8", title: "몬스터의 친구", name: "펫 8마리와 친구 되기", stat: "pets", n: 8, gold: 5000 },
    { id: "a_tower25", title: "탑을 오르는 자", name: "무한의 탑 25층", stat: "tower", n: 25, gold: 8000 },
    { id: "a_tower50", title: "구름 위의 모험가", name: "무한의 탑 50층", stat: "tower", n: 50, gold: 30000 },
  ];

  // ── 주간 시즌 보상 (주간 획득 경험치 순위) ─────────
  const season = {
    tiers: [
      { max: 1, title: "이번 주의 전설", frame: "gold", decor: "crown", name: "1위" },
      { max: 3, title: "빛나는 도전자", frame: "silver", decor: "wings", name: "2~3위" },
      { max: 10, title: "열정의 모험가", frame: "bronze", decor: "halo", name: "4~10위" },
      { max: 100, title: "꾸준한 모험가", frame: "leaf", decor: "", name: "11~100위" },
      { max: 0, title: "", frame: "ribbon", decor: "", name: "참가" },
    ],
  };

  // ── 레벨 11부터 열리는 오래 키우기 (레벨 10 까지는 아래 값이 아무 데도 쓰이지 않는다) ─────────
  // 능력 이름: ‰(천분율) atkp defp hpp 공격 · 방어 · 체력 / crit cdmg 치명타 확률 · 피해 / aspd 공격 속도(100 = 초당 1번에 더함) / skd 스킬 피해 · aoe 모두 치는 스킬 · boss 보스 피해
  //  eva 회피 · dr 피해 감소 · regen 1초마다 체력 · dot 1초마다 공격력의 ‰ 화상 / gold xp move 골드 · 경험치 · 걷는 속도
  //  핵심 특성: rage 체력 절반 아래에서 피해 · thorn 맞으면 되돌림 · exec 약해진 적에게 · dbl 네 번째마다 한 번 더 · crmp 치명타마다 마나 · hunt 같은 보스를 칠수록 · chain 쓰러지며 폭발 · flow 스킬을 싸고 빠르게 · spread 화상이 모두에게 · holy 강타를 막으면 회복
  const grow = {
    open: { forge: 11, trait: 12, pet: 13, research: 15, tower: 16, trans: 20 },
    cap: { atkp: 500, defp: 500, hpp: 600, crit: 300, aspd: 40, cdmg: 900, skd: 500, aoe: 300, boss: 500, eva: 200, dr: 250, regen: 8, dot: 600, gold: 400, xp: 300, move: 300 },
    /** 재료 다섯 가지 */
    mats: [
      { name: "장비 가루", from: "일반 · 고급 장비 분해, 사냥" }, { name: "빛나는 결정", from: "희귀 이상 장비 분해, 보스, 용암동굴" }, { name: "별빛 정수", from: "전설 · 신화 장비 분해, 보스, 탑" },
      { name: "연구 노트", from: "던전, 탑, 지하묘지" }, { name: "펫 조각", from: "함께 보스, 퀘스트, 숲" },
    ],
    // 추가 옵션: 희귀 1 · 영웅 2 · 전설 3 · 신화 4개. slots 부위에만 붙고, 값은 v[0]~v[1] (아이템 레벨 50 기준, (50+레벨)% 로 커진다)
    optN: [0, 0, 1, 2, 3, 4],
    opts: {
      atkp: { slots: [0, 3], v: [15, 40] }, cdmg: { slots: [0, 5], v: [40, 100] }, crit: { slots: [0, 3, 5], v: [8, 24] }, aspd: { slots: [0, 3, 4], v: [1, 4] },
      hpp: { slots: [1, 2, 4], v: [20, 50] }, defp: { slots: [1, 2], v: [20, 50] }, eva: { slots: [1, 4], v: [8, 22] }, dr: { slots: [1, 2], v: [8, 22] }, regen: { slots: [2, 4], v: [1, 2] },
      skd: { slots: [0, 3, 5], v: [25, 60] }, boss: { slots: [0, 2, 5], v: [25, 60] }, gold: { slots: [4, 5], v: [20, 50] }, xp: { slots: [1, 5], v: [15, 40] }, move: { slots: [4], v: [30, 70] },
    },
    // 지역 세트 (번호 = 지역). 희귀 이상에서만 나온다
    sets: [
      { name: "숲의 수호자", fx: { 2: { hpp: 50, regen: 1 }, 4: { xp: 60, gold: 80 }, 6: { hpp: 80, regen: 2, eva: 30 } } },
      { name: "고대 광부", fx: { 2: { defp: 60, gold: 50 }, 4: { dr: 50, hpp: 50 }, 6: { thorn: 400, defp: 80 } } },
      { name: "망령의 기사", fx: { 2: { crit: 20 }, 4: { cdmg: 130 }, 6: { exec: 200, crit: 30 } } },
      { name: "화염 군주", fx: { 2: { atkp: 35 }, 4: { skd: 100 }, 6: { dot: 180, atkp: 40 } } },
      { name: "고대 용기사", fx: { 2: { boss: 60 }, 4: { atkp: 40, hpp: 50 }, 6: { boss: 120, cdmg: 120 } } },
    ],
    // 전용 장비 0~4 (번호 = 던전): 그 보스에게서만, 영웅 등급 이상
    uniques: [
      { slot: 1, name: "킹슬라임의 젤리 왕관", x: { hpp: 60, regen: 2 } }, { slot: 5, name: "수정 심장 반지", x: { skd: 70, dr: 30 } }, { slot: 3, name: "리치의 저주 장갑", x: { dot: 150, crit: 20 } },
      { slot: 4, name: "이프리트의 불꽃 장화", x: { aspd: 5, atkp: 30, move: 60 } }, { slot: 2, name: "황금룡의 비늘 갑옷", x: { boss: 90, dr: 30, hpp: 40 } },
      // 5~9: 그 지역의 희귀 몬스터에게서만
      { slot: 5, name: "네잎클로버 반지", x: { gold: 80, xp: 40 } }, { slot: 1, name: "무지개 광부 투구", x: { dr: 30, gold: 60 } }, { slot: 4, name: "별빛 유령 장화", x: { eva: 30, move: 60 } },
      { slot: 3, name: "푸른 불꽃 장갑", x: { skd: 70, atkp: 20 } }, { slot: 2, name: "천상의 별빛 갑옷", x: { hpp: 60, xp: 50 } },
    ],
    setPct: 25, // 레벨 11 이상 희귀 장비가 그 지역 세트일 확률 %
    mythicTier: 2, // 신화는 지하묘지 단계부터
    // 레벨 11 이상이 보스를 이길 때: 등급 확률(천분율) · 세트 % · 전용 장비 % · 장비가 나올 확률 % · 재료
    boss: { drop: [[0, 300, 480, 200, 20, 0], [0, 260, 480, 230, 30, 0], [0, 200, 480, 270, 47, 3], [0, 150, 470, 310, 65, 5], [0, 100, 450, 350, 92, 8]], set: 45, uniq: 5, itemPct: 80, mats: [[10, 1, 0, 6, 6], [12, 2, 0, 6, 4], [14, 2, 1, 10, 4], [16, 5, 1, 8, 4], [20, 4, 2, 10, 6]] },
    floorMats: [4, 0, 0, 3, 0], // 보통 층을 깰 때마다
    // 사냥 재료 (한 마리당 만분율): 지역마다 잘 나오는 것이 다르다. 오늘의 축복 지역은 재료 두 배 · 경험치와 골드 +%
    hunt: [[30, 0, 0, 5, 20], [70, 5, 0, 6, 6], [35, 3, 0, 20, 6], [35, 12, 0, 8, 7], [40, 6, 1, 10, 9]],
    bless: { mats: 2, pct: 15 },
    // 분해 (등급마다) · 초월에 쓴 정수는 refund % 만큼 돌려준다
    salvage: [[1, 0, 0], [3, 0, 0], [6, 1, 0], [10, 4, 0], [15, 8, 2], [20, 14, 5]], refund: 70,
    dust: { pct: 15, base: 8 }, // 강화할 때 가루를 (강화+1)×base 개 쓰면 성공 확률 +pct
    reroll: { crystal: [0, 0, 3, 5, 8, 12], goldKills: 300, lock: 2 }, // 옵션 다시 뽑기 · 하나를 잠그면 결정이 lock 배
    craft: { mats: [60, 15, 0, 0, 0], goldKills: 1500, drop: [0, 0, 720, 245, 35, 0] }, // 고른 지역 세트의 고른 부위
    trans: { max: 5, pct: 8, crystal: [10, 15, 20, 30, 40], essence: [2, 4, 6, 9, 13], goldKills: 3000 }, // +10 뒤의 초월: 실패 없음
    // 도감: 이 칸 수를 채울 때마다 x 가 한 번씩 더해진다
    codex: { at: [10, 25, 45, 70, 100, 130, 160, 185, 200], x: { atkp: 4, defp: 4, hpp: 6 } },
    // 특성 = 직업마다 세 갈래. 점수는 레벨 12부터 2레벨마다 1점. [능력, 1점마다, 이름] ×3 (5점씩, 앞에 0 · 3 · 6점을 쓰면 열림) + 핵심(10점)
    trait: {
      max: 5, need: [0, 3, 6, 10], resetKills: 150,
      jobs: [
        [
          { name: "공격형", nodes: [["atkp", 12, "힘 기르기"], ["skd", 14, "기술 연마"], ["boss", 14, "거인 사냥"]], key: ["rage", 250, "투지", "체력이 절반 아래면 주는 피해 +25%"] },
          { name: "방어형", nodes: [["hpp", 16, "단단한 몸"], ["defp", 16, "두꺼운 갑옷"], ["dr", 8, "버티기"]], key: ["thorn", 700, "가시 방패", "맞을 때마다 공격력의 70%를 되돌려 줘요"] },
          { name: "치명타형", nodes: [["crit", 8, "날카로운 눈"], ["cdmg", 24, "급소 찌르기"], ["atkp", 8, "칼날 갈기"]], key: ["exec", 350, "마무리 일격", "체력이 30% 아래인 적에게 피해 +35%"] },
        ],
        [
          { name: "공격 속도형", nodes: [["aspd", 2, "빠른 손"], ["atkp", 8, "가벼운 화살"], ["eva", 8, "바람 타기"]], key: ["dbl", 1, "이어 쏘기", "기본 공격 네 번째마다 화살을 한 번 더 쏴요"] },
          { name: "치명타형", nodes: [["crit", 8, "매의 눈썰미"], ["cdmg", 24, "약점 노리기"], ["skd", 12, "정신 집중"]], key: ["crmp", 25, "약점 포착", "치명타가 터질 때마다 마나 2.5를 돌려받아요"] },
          { name: "보스 특화형", nodes: [["boss", 18, "큰 표적"], ["atkp", 8, "강한 활시위"], ["dr", 7, "거리 두기"]], key: ["hunt", 12, "사냥꾼의 집념", "같은 보스를 맞힐수록 피해가 올라요 (최대 +24%)"] },
        ],
        [
          { name: "광역 공격형", nodes: [["aoe", 22, "넓은 마법"], ["atkp", 9, "마력 모으기"], ["hpp", 14, "마법 옷감"]], key: ["chain", 900, "연쇄 폭발", "적이 쓰러질 때 폭발해 나머지에게 공격력의 90% 피해를 줘요"] },
          { name: "스킬 피해형", nodes: [["skd", 16, "주문 연구"], ["crit", 7, "맑은 정신"], ["cdmg", 20, "마력 폭주"]], key: ["flow", 140, "마나 순환", "스킬의 마나와 다시 쓰기 시간이 14% 줄어요"] },
          { name: "지속 피해형", nodes: [["dot", 34, "꺼지지 않는 불"], ["hpp", 14, "따뜻한 불씨"], ["regen", 1, "생명의 불꽃"]], key: ["spread", 1, "번지는 불씨", "하나만 맞혀도 모든 적이 불타요"] },
        ],
        [
          { name: "수호형", nodes: [["hpp", 16, "굳센 믿음"], ["defp", 16, "빛나는 갑옷"], ["dr", 8, "흔들림 없는 마음"]], key: ["holy", 120, "빛의 보답", "보스의 강타를 막으면 체력 12%를 회복해요"] },
          { name: "심판형", nodes: [["atkp", 12, "무거운 망치"], ["boss", 16, "악을 벌하는 힘"], ["skd", 14, "빛 모으기"]], key: ["exec", 350, "마지막 심판", "체력이 30% 아래인 적에게 피해 +35%"] },
          { name: "축복형", nodes: [["regen", 1, "따뜻한 빛"], ["aoe", 22, "넓게 퍼지는 빛"], ["hpp", 12, "축복받은 몸"]], key: ["flow", 140, "기도의 흐름", "스킬의 마나와 다시 쓰기 시간이 14% 줄어요"] },
        ],
        [
          { name: "연타형", nodes: [["aspd", 2, "빠른 주먹"], ["atkp", 8, "단단한 주먹"], ["skd", 12, "호흡 가다듬기"]], key: ["dbl", 1, "이어 치기", "기본 공격 네 번째마다 한 번 더 때려요"] },
          { name: "급소형", nodes: [["crit", 8, "급소 보기"], ["cdmg", 24, "정확한 한 방"], ["boss", 14, "큰 상대 넘기기"]], key: ["crmp", 25, "기 돌리기", "치명타가 터질 때마다 마나 2.5를 돌려받아요"] },
          { name: "반격형", nodes: [["hpp", 14, "강한 몸"], ["eva", 8, "물 흐르듯"], ["dr", 7, "힘 흘리기"]], key: ["thorn", 700, "되받아치기", "맞을 때마다 공격력의 70%를 되돌려 줘요"] },
        ],
      ],
    },
    // 펫 16마리: 능력 값 = a + b × 레벨 ÷ 10. 대표 펫의 능력만 쓰인다. 레벨은 진화할 때마다 10씩 더 오른다
    pet: {
      egg: 40, weight: [400, 320, 190, 70, 20], lv: 10, evolve: [[2, 40], [5, 100]], need: [20, 10], feed: { dust: 10, goldKills: 8, xp: 25 }, killXp: 40, dupXp: 60, dex: 2,
      list: [
        ["berryslime", "말랑이", 0, "hpp", 10, 10], ["mushroom", "버섯돌이", 0, "eva", 6, 4], ["rabbit", "깡총이", 0, "move", 30, 20], ["skeleton", "달그락", 0, "atkp", 6, 6],
        ["fox", "여우비", 1, "gold", 20, 15], ["crystalbat", "반짝날개", 1, "crit", 6, 5], ["mossgolem", "이끼돌", 1, "defp", 20, 12], ["fireslime", "불꽃방울", 1, "dot", 20, 15],
        ["goldbug", "금풍뎅이", 2, "gold", 40, 25], ["moonwolf", "달빛이", 2, "cdmg", 40, 25], ["ghost", "포근유령", 2, "eva", 14, 9], ["hellhound", "활활이", 2, "aspd", 2, 1],
        ["firedrake", "꼬마 불용", 3, "skd", 30, 18], ["boneking", "뼈대장", 3, "boss", 30, 22],
        ["babydragon", "아기 용", 4, "atkp", 24, 14], ["goldslime", "황금이", 4, "xp", 40, 18],
      ].map(([art, name, r, k, a, b]) => ({ art, name, r, k, a, b })),
    },
    // 영구 연구 20단계씩
    research: {
      max: 20, note: [4, 3], goldKills: [200, 250],
      list: [["atkp", 4, "공격 연구"], ["defp", 5, "방어 연구"], ["hpp", 5, "체력 연구"], ["cdmg", 10, "치명타 연구"], ["gold", 8, "골드 연구"], ["xp", 6, "경험치 연구"]].map(([k, v, name]) => ({ k, v, name })),
    },
    // 무한의 탑: 1층 = 레벨 11 몬스터, 한 층에 1레벨씩. 5층마다 보스
    tower: { tries: 5, lv: 10, hp: [170, 4], atk: [70, 10], bossHp: 11, xpKills: 10, goldKills: 25, repeatPct: 40, note: [2, 10], boss: [0, 3, 1, 4, 6], essence: 25, drop: [0, 0, 640, 300, 55, 5] },
    // 함께 보스: 이긴 보상마다 재료 · 지난 날 피해 순위 보상 [순위까지, 재료]
    raid: { mats: [4, 0, 0, 2, 2], ranks: [[1, [0, 12, 3, 0, 25]], [3, [0, 8, 2, 0, 18]], [10, [0, 5, 1, 0, 12]], [0, [10, 0, 0, 4, 5]]] },
    titles: { tower: "탑의 정복자", boss: "보스의 라이벌" }, // 주간 1위
  };

  const limits = { perMinute: 80, nameMin: 2, nameMax: 10, renameHours: 24 };

  // 함께 보스: 한 번 잘 싸우면 1000 을 깎는다. n번째 힘의 체력 = hp × n
  const raid = { hp: 1500, tries: 3, hurt: 28, sec: 90, giftMax: 10, xpKills: 30, goldKills: 60 };
  // 마을에서 만나기: 정해진 말 수 · 화면에 보이는 사람 수 · 이 초 동안 소식이 없으면 떠난 것
  const town = { says: 8, show: 12, gone: 15 };

  return {
    // 예전 화면과 함께 쓸 수 없는 배포 때마다 올린다: 서버가 다른 번호의 화면은 새로고침하게 한다
    version: 2, maxLevel, startGold: 100, hero, xpNeed, zones, fields, explore, mobs, bossId, bosses, hunt, field, dungeons, dungeon, floors,
    jobs, skill, skillCost, fight, rarities, slots, subs, item, drop, missions, achievements, season, limits, shop, raid, town, grow,
  };
});
