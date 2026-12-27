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
  const maxLevel = 50; // 100·200 으로 늘리려면 이 값과 지역/던전 목록만 늘린다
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
  for (let L = 1; L < maxLevel; L++) xpNeed.push(R((900 * mobStat(L).xp * (0.012 + 0.0095 * L * L)) / 5) * 5);

  // ── 지역 · 몬스터 40종 (한 지역 8종, 레벨 1~50) ─────────────────────────────
  const zones = [
    { name: "초보자의 숲", minLevel: 1, needBoss: 0, lv: [1, 3, 5, 8, 2, 4, 7, 10] },
    { name: "잊혀진 광산", minLevel: 10, needBoss: 1, lv: [11, 13, 15, 18, 12, 14, 16, 20] },
    { name: "어둠의 지하묘지", minLevel: 20, needBoss: 2, lv: [21, 23, 25, 28, 22, 24, 26, 30] },
    { name: "불타는 용암동굴", minLevel: 30, needBoss: 3, lv: [31, 33, 35, 38, 32, 34, 36, 40] },
    { name: "고대 용의 성전", minLevel: 40, needBoss: 4, lv: [41, 43, 46, 49, 42, 44, 47, 50] },
  ];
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
  const scale = (lv, k, hpMul = 100, atkMul = 100) => {
    const s = mobStat(lv);
    return {
      hp: R((s.hp * k[2] * hpMul) / 10000),
      atk: R((s.atk * k[3] * atkMul) / 10000),
      def: R((s.def * k[4]) / 100),
      spd: k[5],
    };
  };
  const mobs = KIND.map((k, i) => {
    const zone = Math.floor((i % 20) / 4);
    const lv = zones[zone].lv[(i % 4) + (i < 20 ? 0 : 4)];
    const s = mobStat(lv);
    const eff = (k[2] + k[3] + k[4]) / 300; // 센 몬스터일수록 보상도 조금 더
    return { name: k[0], art: k[1], zone, lv, ...scale(lv, k), xp: R(s.xp * eff), gold: R(s.gold * eff), rare: k[6] };
  });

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
    each: 12, // 지도 하나에 사는 수 (종마다)
  };

  // ── 던전 5개 × 10층 ────────────────────────────────
  const dungeons = zones.map((z, d) => ({ name: z.name, minLevel: [1, 9, 19, 29, 39][d], needBoss: z.needBoss, boss: d }));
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
      const lv = d * 10 + f;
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
    480, 485, 490, 605, 788, 809, 1035, 1138, 1438, 1443,
    1448, 1453, 1458, 1463, 1517, 1597, 2143, 2328, 2333, 2338,
    2343, 2348, 2724, 2814, 2923, 3022, 4123, 4128, 4152, 4157,
    4162, 4167, 4172, 4177, 4875, 5094, 6695, 6962, 7784, 7789,
  ];
  floors.forEach((f, i) => (f.power = floorPower[i] || 0));

  // ── 직업 3종 · 스킬 7개씩 ──────────────────────────
  // 0 하나를 세게 · 1 모두 · 2 막기(직업마다 막는 방식이 다름) · 3 치명타 · 4~6 은 직업마다 다르다. 배우는 레벨은 같다 (전직해도 스킬 레벨이 이어진다)
  // 덧붙는 값: way(막기) dodge 피하고 빨라짐 · barrier 대신 맞는 보호막 / all 모두 · hits 여러 번 · heal 최대 체력의 천분율 회복 · stun 멈추는 시간(0.1초)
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
  ];
  const skill = { maxLevel: 10, goldBase: 200, goldPow: 23, levelStep: 4 }; // 스킬 레벨 n+1 은 캐릭터 레벨 n*4 부터
  const skillCost = [0];
  for (let n = 1; n < skill.maxLevel; n++) skillCost.push(R((skill.goldBase * Math.pow(skill.goldPow / 10, n - 1)) / 10) * 10);

  /** 던전 전투 공통 규칙 (서버 다시 계산과 화면이 함께 씀) */
  const fight = { mpStart: 500, mpMax: 1000, mpRegen: 6, waveGap: 10, heavyEvery: 3, chargeTicks: 16, heavyMul: 3000, stunTicks: 25, parryMp: 200, dodgeHaste: 130 };

  // ── 마을 상점 (값 = 내 레벨 몬스터 몇 마리 어치 골드) ──
  const shop = { kills: [12, 12, 260], perRun: 3, cap: 30, heal: 40, mana: 400, cd: 120 }; // 체력 물약(%) · 마나 물약 · 장비 상자. 물약은 한 판에 종류마다 perRun 개

  // ── 장비 ───────────────────────────────────────────
  const rarities = [
    { id: "common", name: "일반", mul: 100, subs: 0, color: "#9aa3b5" },
    { id: "uncommon", name: "고급", mul: 122, subs: 1, color: "#4fb85c" },
    { id: "rare", name: "희귀", mul: 150, subs: 2, color: "#3f8cff" },
    { id: "epic", name: "영웅", mul: 185, subs: 3, color: "#a457f0" },
    { id: "legend", name: "전설", mul: 230, subs: 4, color: "#ff9d1f" },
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

  const limits = { perMinute: 80, nameMin: 2, nameMax: 10, renameHours: 24 };

  // 함께 보스: 한 번 잘 싸우면 1000 을 깎는다. n번째 힘의 체력 = hp × n
  const raid = { hp: 1500, tries: 3, hurt: 28, sec: 90, giftMax: 10, xpKills: 30, goldKills: 60 };
  // 마을에서 만나기: 정해진 말 수 · 화면에 보이는 사람 수 · 이 초 동안 소식이 없으면 떠난 것
  const town = { says: 8, show: 12, gone: 15 };

  return {
    version: 1, maxLevel, startGold: 100, hero, xpNeed, zones, mobs, bossId, bosses, hunt, field, dungeons, dungeon, floors,
    jobs, skill, skillCost, fight, rarities, slots, subs, item, drop, missions, achievements, season, limits, shop, raid, town,
  };
});
