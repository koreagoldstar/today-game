(() => {
  "use strict";

  /** @typedef {{ id: string, title: string, tag: string, href: string, thumb?: string, emoji?: string, category: string, added?: string }} GameEntry */

  /** @type {{ id: string, title: string, desc: string }[]} */
  const CATEGORIES = [
    { id: "adult", title: "어른이용 게임", desc: "출근길 · 점심시간 · 퇴근 후 한 판", pin: true },
    { id: "sports", title: "스포츠 · 리듬", desc: "공 치고 달리고 비트 타고" },
    { id: "action", title: "액션 · 슈팅", desc: "손맛 있게 쏘고 피하는 게임" },
    { id: "puzzle", title: "퍼즐 · 두뇌", desc: "생각하고 맞추는 게임" },
    { id: "arcade", title: "아케이드 · 캐치", desc: "짧게 중독되는 캐주얼" },
  ];

  /** 고전 게임은 오른쪽 레일로 분리 */

    const EDU_ORDER = [
    "edu-jamo-zoo",
    "edu-vowel-zoo",
    "edu-listen-find",
    "edu-letter-trace",
    "edu-match-pair",
    "edu-build-letter",
    "edu-word-puzzle",
    "edu-dictation",
    "edu-opposites",
    "edu-sentence-builder",
  ];

  /** @type {GameEntry[]} — 새 게임은 배열 맨 앞에 추가하고 added(출시일)를 적음 → 30일 동안 칸 맨 위 */
  const GAMES = [
    {
      id: "today-adventure",
      title: "오늘의 모험가",
      tag: "자는 동안에도 자라는 RPG · 던전 50층",
      href: "/games/today-adventure/",
      thumb: "/assets/thumbs/sm/today-adventure.webp?v=1",
      category: "action",
      added: "2026-12-26",
    },
    {
      id: "sneak-home",
      title: "부장님 몰래 퇴근하기",
      tag: "꾹 누르면 살금살금 · 떼면 위장 · 12단계",
      href: "/games/sneak-home/",
      thumb: "/assets/thumbs/sm/sneak-home.webp?v=2",
      category: "adult",
      added: "2026-12-13",
    },
    {
      id: "angry-dino",
      title: "화난 공룡 달래주기",
      tag: "어린이 마음 놀이 · 스티커 10개",
      href: "/games/angry-dino/",
      thumb: "/assets/thumbs/sm/angry-dino.webp?v=1",
      category: "arcade",
      added: "2026-12-12",
    },
    {
      id: "traffic-hell",
      title: "교통지옥",
      tag: "교통 전략 시뮬레이션 · 난이도 ★★★★",
      href: "/games/traffic-hell/",
      thumb: "/assets/thumbs/sm/traffic-hell.webp?v=1",
      category: "adult",
      added: "2026-11-21",
    },
    {
      id: "number-war",
      title: "숫자전쟁",
      tag: "숫자 전략 퍼즐 · 콤보 · AI 대결",
      href: "/games/number-war/",
      thumb: "/assets/thumbs/sm/number-war.webp?v=1",
      category: "adult",
      added: "2026-11-21",
    },
    {
      id: "the-case-file",
      title: "오늘의 사건파일",
      tag: "매일 새 사건 · 현장 조사 · 심문 추리",
      href: "/games/the-case-file/",
      thumb: "/assets/thumbs/sm/the-case-file.webp?v=1",
      category: "adult",
      added: "2026-11-21",
    },
    {
      id: "chosung-quiz",
      title: "오늘의 초성퀴즈",
      tag: "매일 10문제 · 이모지 결과 공유",
      href: "/games/chosung-quiz/",
      thumb: "/assets/thumbs/sm/chosung-quiz.webp?v=1",
      category: "adult",
      added: "2026-11-16",
    },
    {
      id: "typing-rain",
      title: "타자 소나기",
      tag: "단어 막기 타자 연습 · 타수 기록",
      href: "/games/typing-rain/",
      thumb: "/assets/thumbs/sm/typing-rain.webp?v=1",
      category: "adult",
      added: "2026-11-16",
    },
    {
      id: "guess-me",
      title: "나를 맞혀봐",
      tag: "우정 테스트 · 친구가 내 답 맞히기",
      href: "/games/guess-me/",
      thumb: "/assets/thumbs/sm/guess-me.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "number-baseball",
      title: "숫자야구",
      tag: "추리 · 오늘의 문제 · 친구 대결",
      href: "/games/number-baseball/",
      thumb: "/assets/thumbs/sm/number-baseball.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "ideal-worldcup",
      title: "이상형 월드컵",
      tag: "야식 · 점심 · 여행지 16강",
      href: "/games/ideal-worldcup/",
      thumb: "/assets/thumbs/sm/ideal-worldcup.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "balance-game",
      title: "오늘의 밸런스 게임",
      tag: "매일 10문제 · 친구 궁합",
      href: "/games/balance-game/",
      thumb: "/assets/thumbs/sm/balance-game.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "sudoku",
      title: "스도쿠",
      tag: "오늘의 퍼즐 · 3단계 난이도",
      href: "/games/sudoku/",
      thumb: "/assets/thumbs/sm/sudoku.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "freecell",
      title: "프리셀",
      tag: "카드게임 · 게임 번호 32000",
      href: "/games/freecell/",
      thumb: "/assets/thumbs/sm/freecell.webp?v=1",
      category: "adult",
      added: "2026-11-15",
    },
    {
      id: "claw-master",
      title: "인형뽑기 마스터",
      tag: "진짜 물리 인형뽑기 · 인형 12종 수집",
      href: "/games/claw-master/",
      thumb: "/assets/thumbs/sm/claw-master.webp?v=1",
      category: "arcade",
      added: "2026-11-08",
    },
    {
      id: "bubble-sumo-kings",
      title: "통통 동물 씨름왕",
      tag: "물리 씨름 대전 · 8캐릭터 25경기",
      href: "/games/bubble-sumo-kings/",
      thumb: "/assets/thumbs/sm/bubble-sumo-kings.webp?v=1",
      category: "sports",
      added: "2026-11-05",
    },
    {
      id: "monster-truck-mayhem",
      title: "몬스터 트럭 대소동",
      tag: "3D 파괴 액션 레이싱 · 5월드 35스테이지",
      href: "/games/monster-truck-mayhem/",
      thumb: "/assets/thumbs/sm/monster-truck-mayhem.webp?v=1",
      category: "sports",
      added: "2026-11-05",
    },
    {
      id: "penguin-delivery",
      title: "펭귄 택배 대작전",
      tag: "3D 물리 액션 · 5월드 45스테이지",
      href: "/games/penguin-delivery/",
      thumb: "/assets/thumbs/sm/penguin-delivery.webp?v=2",
      category: "action",
      added: "2026-11-04",
    },
    {
      id: "oneshot-elite",
      title: "ONE SHOT 원샷 엘리트",
      tag: "3D 저격 · 5월드 50미션",
      href: "/games/oneshot-elite/",
      thumb: "/assets/thumbs/sm/oneshot-elite.webp",
      category: "action",
      added: "2026-11-01",
    },
    {
      id: "chick-defense-new",
      title: "NEW 둥지디펜스",
      tag: "3D 타워디펜스 · 150웨이브",
      href: "/games/chick-defense-new/",
      thumb: "/assets/thumbs/sm/chick-defense-new.webp?v=2",
      category: "arcade",
      added: "2026-10-26",
    },
    {
      id: "magnet-mayhem",
      title: "자석 대소동",
      tag: "자석 물리 퍼즐 · 12스테이지",
      href: "/games/magnet-mayhem/",
      thumb: "/assets/thumbs/sm/magnet-mayhem.webp",
      category: "puzzle",
      added: "2026-10-25",
    },
    {
      id: "jelly-factory",
      title: "말랑콩떡! 젤리 공장",
      tag: "미끄러지기 퍼즐 · 30스테이지",
      href: "/games/jelly-factory/",
      thumb: "/assets/thumbs/sm/jelly-factory.webp",
      category: "puzzle",
      added: "2026-10-25",
    },
    {
      id: "slime-lab",
      title: "말랑팡! 슬라임 연구소",
      tag: "젤리 합체 퍼즐 · 미션 · 도감",
      href: "/games/slime-lab/",
      thumb: "/assets/thumbs/sm/slime-lab.webp",
      category: "puzzle",
      added: "2026-10-24",
    },
    {
      id: "lava-surfers",
      title: "용암 서핑",
      tag: "3D 서핑 · 15스테이지 · 보스 3",
      href: "/games/lava-surfers/",
      thumb: "/assets/thumbs/sm/lava-surfers.webp",
      category: "arcade",
      added: "2026-10-19",
    },
    {
      id: "sky-island",
      title: "하늘섬 대탈출",
      tag: "3D 탈출 · 6스테이지 · 보스전",
      href: "/games/sky-island/",
      thumb: "/assets/thumbs/sm/sky-island.webp",
      category: "arcade",
      added: "2026-10-19",
    },
    {
      id: "dragon-statue",
      title: "드래곤 석상 대작전",
      tag: "3D 모험 · 6지역 · 보스전",
      href: "/games/dragon-statue/",
      thumb: "/assets/thumbs/sm/dragon-statue.webp",
      category: "arcade",
      added: "2026-10-18",
    },
    {
      id: "sea-monster",
      face: true,
      title: "바다괴물 탐험대",
      tag: "수중 탐험 · 12바다 · 도감 34",
      href: "/games/sea-monster/",
      thumb: "/assets/thumbs/sm/sea-monster.webp",
      category: "action",
      added: "2026-10-09",
    },
    {
      id: "jetski-race",
      face: true,
      title: "제트스키 썬더 레이스",
      tag: "레이싱 · 12코스 · 기록 경쟁",
      href: "/games/jetski-race/",
      thumb: "/assets/thumbs/sm/jetski-race.webp",
      category: "sports",
      added: "2026-10-07",
    },
    {
      id: "ocean-blaster",
      face: true,
      title: "바다 물총 대작전",
      tag: "물총 슈팅 · 12해역 · 보스 5",
      href: "/games/ocean-blaster/",
      thumb: "/assets/thumbs/sm/ocean-blaster.webp",
      category: "action",
      added: "2026-10-06",
    },
    {
      id: "10-second",
      title: "10초 정확히 맞추기",
      tag: "정확도 · 기록 챌린지",
      href: "/games/10-second/",
      thumb: "/assets/thumbs/10-second.svg",
      category: "arcade",
    },
    {
      id: "color-reaction",
      title: "색깔 반응 테스트",
      tag: "반응속도 · 10문제",
      href: "/games/color-reaction/",
      thumb: "/assets/thumbs/color-reaction.svg",
      category: "sports",
    },
    {
      id: "bomb-dodge",
      face: true,
      title: "폭탄 피하기",
      tag: "생존 · 기록 챌린지",
      href: "/games/bomb-dodge/",
      thumb: "/assets/thumbs/bomb-dodge.svg",
      category: "action",
    },
    {
      id: "homerun-derby",
      face: true,
      title: "홈런왕",
      tag: "야구 · 10구 더비",
      href: "/games/homerun-derby/",
      thumb: "/assets/thumbs/sm/homerun-derby.webp",
      category: "sports",
    },
    {
      id: "basketball-shootout",
      face: true,
      title: "농구 슛아웃",
      tag: "농구 · 60초",
      href: "/games/basketball-shootout/",
      thumb: "/assets/thumbs/sm/basketball-shootout.webp",
      category: "sports",
    },
    {
      id: "rhythm-battle",
      face: true,
      title: "리듬 배틀",
      tag: "대결 · 체력전",
      href: "/games/rhythm-battle/",
      thumb: "/assets/thumbs/sm/rhythm-battle.webp",
      category: "sports",
    },
    {
      id: "neon-runner",
      face: true,
      title: "네온 러너",
      tag: "점프 · 슬라이드",
      href: "/games/neon-runner/",
      thumb: "/assets/thumbs/sm/neon-runner.webp",
      category: "sports",
    },
    {
      id: "mirror-rhythm",
      title: "미러 리듬",
      tag: "양손 · 대칭",
      href: "/games/mirror-rhythm/",
      thumb: "/assets/thumbs/sm/mirror-rhythm.webp",
      category: "sports",
    },
    {
      id: "wisdom-quiz",
      title: "오늘의 상식퀴즈",
      tag: "퀴즈 · 매일 5문제",
      href: "/games/wisdom-quiz/",
      thumb: "/assets/thumbs/sm/wisdom-quiz.webp",
      category: "adult",
    },
    {
      id: "fortune-draw",
      title: "오늘의 운세 뽑기",
      tag: "만세력 사주 운세 · 점심 · 행운템",
      href: "/games/fortune-draw/",
      thumb: "/assets/thumbs/sm/fortune-draw.webp",
      category: "adult",
    },
    {
      id: "edu-vowel-zoo",
      title: "모음 놀이터",
      tag: "레벨 1 · 모음",
      href: "/games/edu-vowel-zoo/",
      thumb: "/assets/edu/edu_duck.svg",
      category: "edu",
      eduLevel: 1,
    },
    {
      id: "edu-letter-trace",
      title: "글자 따라쓰기",
      tag: "레벨 1 · 쓰기",
      href: "/games/edu-letter-trace/",
      thumb: "/assets/edu/edu_crayon.svg",
      category: "edu",
      eduLevel: 1,
    },
    {
      id: "edu-sentence-builder",
      title: "짧은 문장 만들기",
      tag: "레벨 4 · 문장",
      href: "/games/edu-sentence-builder/",
      thumb: "/assets/edu/edu_chick.svg",
      category: "edu",
      eduLevel: 4,
    },
    {
      id: "edu-opposites",
      title: "반대말 짝꿍",
      tag: "레벨 4 · 짝짓기",
      href: "/games/edu-opposites/",
      thumb: "/assets/edu/edu_opp_big.svg",
      category: "edu",
      eduLevel: 4,
    },
    {
      id: "edu-dictation",
      title: "받아쓰기",
      tag: "레벨 3 · 듣기",
      href: "/games/edu-dictation/",
      thumb: "/assets/edu/edu_pencil.svg",
      category: "edu",
      eduLevel: 3,
    },
    {
      id: "edu-word-puzzle",
      title: "낱말 완성 퍼즐",
      tag: "레벨 3 · 읽기",
      href: "/games/edu-word-puzzle/",
      thumb: "/assets/edu/edu_banana.svg",
      category: "edu",
      eduLevel: 3,
    },
    {
      id: "edu-build-letter",
      title: "글자 조립 놀이",
      tag: "레벨 2 · 조합",
      href: "/games/edu-build-letter/",
      thumb: "/assets/edu/edu_backpack.svg",
      category: "edu",
      eduLevel: 2,
    },
    {
      id: "edu-match-pair",
      title: "같은 소리 짝짓기",
      tag: "레벨 2 · 짝짓기",
      href: "/games/edu-match-pair/",
      thumb: "/assets/edu/edu_apple.svg",
      category: "edu",
      eduLevel: 2,
    },
    {
      id: "edu-listen-find",
      title: "소리 듣고 글자 찾기",
      tag: "레벨 1 · 듣기",
      href: "/games/edu-listen-find/",
      thumb: "/assets/edu/edu_umbrella.svg",
      category: "edu",
      eduLevel: 1,
    },
    {
      id: "edu-jamo-zoo",
      title: "자음 동물원",
      tag: "레벨 1 · 자음",
      href: "/games/edu-jamo-zoo/",
      thumb: "/assets/edu/edu_giraffe.svg",
      category: "edu",
      eduLevel: 1,
    },
    {
      id: "lava-monster",
      face: true,
      title: "용암괴물을 물리쳐라 (지혁요청)",
      tag: "아케이드 · 물총 · 50스테이지",
      href: "/games/lava-monster/",
      thumb: "/assets/thumbs/sm/lava-monster.webp",
      category: "arcade",
    },
    {
      id: "zombie-run",
      face: true,
      title: "좀비런 (지혁 제작)",
      tag: "액션 · 탑승 · 50스테이지",
      href: "/games/zombie-run/",
      thumb: "/assets/thumbs/sm/zombie-run.webp",
      category: "action",
    },
    {
      id: "cosmic-dodge",
      title: "우주 회피",
      tag: "슈팅 · 50스테이지",
      href: "/games/cosmic-dodge/",
      thumb: "/assets/thumbs/sm/cosmic-dodge.webp",
      category: "action",
    },
    {
      id: "dino-hunt",
      face: true,
      title: "공룡 헌터",
      tag: "슈팅 · 나무 오르기",
      href: "/games/dino-hunt/",
      thumb: "/assets/thumbs/sm/dino-hunt.webp",
      category: "action",
    },
    {
      id: "penalty-kick",
      face: true,
      title: "승부차기 히어로",
      tag: "3D 축구 · 토너먼트",
      href: "/games/penalty-kick/",
      thumb: "/assets/thumbs/sm/penalty-kick.webp",
      category: "sports",
    },
    {
      id: "number-hole",
      face: true,
      title: "넘버 홀",
      tag: "작은 숫자 삼키기 · 30스테이지",
      href: "/games/number-hole/",
      thumb: "/assets/thumbs/sm/number-hole.webp",
      category: "action",
    },
    {
      id: "jet-strike",
      title: "제트 스트라이크",
      tag: "슈팅 · 50스테이지",
      href: "/games/jet-strike/",
      thumb: "/assets/thumbs/sm/jet-strike.webp",
      category: "action",
    },
    {
      id: "chick-defense",
      title: "둥지 디펜스",
      tag: "타워디펜스 · 50단계",
      href: "/games/chick-defense/",
      thumb: "/assets/thumbs/sm/chick-defense.webp",
      category: "arcade",
    },
    {
      id: "fish-rush",
      title: "황금 낚시",
      tag: "골드러시 · 50단계",
      href: "/games/fish-rush/",
      thumb: "/assets/thumbs/sm/fish-rush.webp",
      category: "arcade",
    },
    {
      id: "order-memo",
      title: "순서톡톡",
      tag: "기억 · 50단계",
      href: "/games/order-memo/",
      thumb: "/assets/thumbs/sm/order-memo.webp",
      category: "puzzle",
    },
    {
      id: "reaction",
      title: "번쩍 반응",
      tag: "반사 · ms 기록",
      href: "/games/reaction/",
      thumb: "/assets/thumbs/sm/reaction.webp",
      category: "sports",
    },
    {
      id: "wordle",
      title: "오늘의 워들",
      tag: "퍼즐 · 하루 100문제",
      href: "/games/wordle/",
      thumb: "/assets/thumbs/sm/wordle.webp",
      category: "adult",
    },
    {
      id: "doodle",
      face: true,
      title: "폴짝 하늘",
      tag: "점프 · 랭킹",
      href: "/games/doodle/",
      thumb: "/assets/thumbs/sm/doodle.webp",
      category: "arcade",
    },
    {
      id: "flappy",
      face: true,
      title: "펄럭 병아리",
      tag: "아케이드 · 랭킹",
      href: "/games/flappy/",
      thumb: "/assets/thumbs/sm/flappy.webp",
      category: "arcade",
    },
    {
      id: "pinball",
      title: "핀볼팡팡",
      tag: "아케이드 · 50단계",
      href: "/games/pinball/",
      thumb: "/assets/thumbs/sm/pinball.webp?v=4",
      category: "arcade",
    },
    {
      id: "jump-run",
      face: true,
      title: "콩콩 점프",
      tag: "점프런 · 무한 · 랭킹",
      href: "/games/jump-run/",
      thumb: "/assets/thumbs/sm/jump-run.webp",
      category: "action",
    },
    {
      id: "donkey-kong",
      title: "동키콩",
      tag: "Internet Archive",
      href: "/games/donkey-kong/",
      thumb: "/assets/thumbs/sm/donkey-kong.webp",
      category: "archive",
    },
    {
      id: "prince",
      title: "프린스 오브 페르시아",
      tag: "Internet Archive",
      href: "/games/prince/",
      thumb: "/assets/thumbs/sm/prince.webp",
      category: "archive",
    },
    {
      id: "lemmings",
      title: "레밍즈",
      tag: "Internet Archive",
      href: "/games/lemmings/",
      thumb: "/assets/thumbs/sm/lemmings.webp",
      category: "archive",
    },
    {
      id: "bubble-bobble",
      title: "보글보글",
      tag: "Internet Arcade",
      href: "/games/bubble-bobble/",
      thumb: "/assets/thumbs/sm/bubble-bobble.webp",
      category: "archive",
    },
    {
      id: "pacman-classic",
      title: "팩맨",
      tag: "Internet Arcade",
      href: "/games/pacman-classic/",
      thumb: "/assets/thumbs/sm/pacman-classic.webp",
      category: "archive",
    },
    {
      id: "galaga",
      title: "갤러그",
      tag: "Internet Arcade",
      href: "/games/galaga/",
      thumb: "/assets/thumbs/sm/galaga.webp",
      category: "archive",
    },
    {
      id: "lode-runner",
      title: "로드러너",
      tag: "Internet Archive",
      href: "/games/lode-runner/",
      thumb: "/assets/thumbs/sm/lode-runner.webp",
      category: "archive",
    },
    {
      id: "goindol",
      title: "고인돌",
      tag: "Internet Archive",
      href: "/games/sinseokgi/",
      thumb: "/assets/thumbs/sm/goindol.webp",
      category: "archive",
    },
    {
      id: "snake",
      face: true,
      title: "애플 스네이크",
      tag: "아케이드 · 50단계",
      href: "/games/snake/",
      thumb: "/assets/thumbs/sm/snake.webp",
      category: "arcade",
    },
    {
      id: "minesweeper",
      title: "지뢰찾기",
      tag: "퍼즐 · 추억",
      href: "/games/minesweeper/",
      thumb: "/assets/thumbs/sm/minesweeper.webp",
      category: "puzzle",
    },
    {
      id: "alggagi",
      title: "알까기",
      tag: "대결 · 50단계",
      href: "/games/alggagi/",
      thumb: "/assets/thumbs/sm/alggagi.webp?v=2",
      category: "sports",
    },
    {
      id: "whack-mole",
      title: "두더지 팡팡",
      tag: "반응 · 5월드 50단계",
      href: "/games/whack-mole/",
      thumb: "/assets/thumbs/sm/whack-mole.webp",
      category: "arcade",
    },
    {
      id: "omok",
      title: "오목",
      tag: "대국 · AI",
      href: "/games/omok/",
      thumb: "/assets/thumbs/sm/omok.webp",
      category: "adult",
    },
    {
      id: "ninja-dodge",
      face: true,
      title: "닌자 표창 피하기",
      tag: "회피 · 무한 · 랭킹",
      href: "/games/ninja-dodge/",
      thumb: "/assets/thumbs/sm/ninja-dodge.webp",
      category: "action",
    },
    {
      id: "stork-stride",
      face: true,
      title: "서빙왕",
      tag: "균형 액션 · 무한 · 랭킹",
      href: "/games/stork-stride/",
      thumb: "/assets/thumbs/sm/stork-stride.webp",
      category: "arcade",
    },
    {
      id: "tetris",
      title: "블록 팡팡",
      tag: "퍼즐 · 랭킹",
      href: "/games/tetris/",
      thumb: "/assets/thumbs/sm/tetris.webp",
      category: "puzzle",
    },
    {
      id: "dual-pad",
      title: "듀얼 패드",
      tag: "양손 탭 · 20곡",
      href: "/games/dual-pad/",
      thumb: "/assets/thumbs/dual-pad.svg",
      category: "sports",
    },
    {
      id: "slide-beat",
      title: "슬라이드 비트",
      tag: "가로 레인 · 20곡",
      href: "/games/slide-beat/",
      thumb: "/assets/thumbs/slide-beat.svg",
      category: "sports",
    },
    {
      id: "beat-tap",
      title: "펄스 탭",
      tag: "원버튼 네온 리듬 · 20곡",
      href: "/games/beat-tap/",
      thumb: "/assets/thumbs/sm/beat-tap.webp?v=2",
      category: "sports",
    },
    {
      id: "rhythm-easy",
      title: "리듬 톡톡 지혁이용",
      tag: "쉬운 모드 · 61곡",
      href: "/games/rhythm-easy/",
      thumb: "/assets/thumbs/sm/rhythm.webp",
      category: "jihyeok",
    },
    {
      id: "rhythm",
      title: "리듬 톡톡",
      tag: "리듬 · 61곡 · 새 노래 11곡",
      href: "/games/rhythm/",
      thumb: "/assets/thumbs/sm/rhythm.webp",
      category: "sports",
    },
    {
      id: "minigolf",
      face: true,
      title: "홀인원 골프",
      tag: "3D 골프 · 18홀",
      href: "/games/minigolf/",
      thumb: "/assets/thumbs/sm/minigolf.webp?v=2",
      category: "sports",
    },
    {
      id: "racing",
      face: true,
      title: "스피드 삐약이",
      tag: "레이싱 · 50스테이지",
      href: "/games/racing/",
      thumb: "/assets/thumbs/sm/racing.webp?v=2",
      category: "sports",
    },
    {
      id: "drift-chick",
      face: true,
      title: "드리프트 삐약이",
      tag: "드리프트 · 꾹 누르기",
      href: "/games/drift-chick/",
      thumb: "/assets/thumbs/sm/drift-chick.webp?v=2",
      category: "sports",
    },
    {
      id: "crossy",
      face: true,
      title: "삐약이 건너기",
      tag: "액션 · 50스테이지",
      href: "/games/crossy/",
      thumb: "/assets/thumbs/sm/crossy.webp?v=2",
      category: "action",
    },
    {
      id: "one-shot",
      title: "한 발 저격",
      tag: "슈팅 · 정밀조준",
      href: "/games/one-shot/",
      thumb: "/assets/thumbs/sm/one-shot.webp",
      category: "action",
    },
    {
      id: "chick-shield",
      face: true,
      title: "막아요 쏴요",
      tag: "슈팅 · 방패",
      href: "/games/chick-shield/",
      thumb: "/assets/thumbs/sm/chick-shield.webp",
      category: "action",
    },
    {
      id: "cute-shoot",
      face: true,
      title: "귀염뽀짝 쏘세요",
      tag: "슈팅 · 자체제작",
      href: "/games/cute-shoot/",
      thumb: "/assets/thumbs/sm/cute-shoot.webp",
      category: "action",
    },
    {
      id: "brick",
      title: "별똥별 벽돌깨기",
      tag: "아케이드 · 50단계",
      href: "/games/brick/",
      thumb: "/assets/thumbs/sm/brick.webp",
      category: "action",
    },
    {
      id: "puzzle-bubble",
      face: true,
      title: "팝샷 버블",
      tag: "슈팅 · 50단계",
      href: "/games/puzzle-bubble/",
      thumb: "/assets/thumbs/sm/puzzlebubble.webp",
      category: "action",
    },
    {
      id: "ttamogi",
      title: "땅땅 차지",
      tag: "아케이드 · 38단계",
      href: "/games/ttamogi/",
      thumb: "/assets/thumbs/sm/ttamogi.webp",
      category: "action",
    },
    {
      id: "memory",
      title: "짝짝 사천성",
      tag: "사천성 · 60단계",
      href: "/games/memory/",
      thumb: "/assets/thumbs/sm/sacheon.webp?v=3",
      category: "puzzle",
    },
    {
      id: "diff",
      title: "다른 그림 찾기",
      tag: "찾기 · 50단계",
      href: "/games/diff/",
      thumb: "/assets/thumbs/sm/diff.webp?v=2",
      category: "puzzle",
    },
    {
      id: "suika",
      title: "수박 합치기",
      tag: "머지 · 물리",
      href: "/games/suika/",
      thumb: "/assets/thumbs/sm/suika.webp",
      category: "puzzle",
    },
    {
      id: "sokoban",
      face: true,
      title: "상자야 굴러가",
      tag: "퍼즐 · 월드 5개",
      href: "/games/sokoban/",
      thumb: "/assets/thumbs/sm/sokoban.webp?v=2",
      category: "puzzle",
    },
    {
      id: "slide-2048",
      title: "두배두배",
      tag: "퍼즐 · 2048",
      href: "/games/slide-2048/",
      thumb: "/assets/thumbs/sm/2048.webp",
      category: "puzzle",
    },
    {
      id: "tower",
      title: "흔들흔들 스카이",
      tag: "타이밍 · 쌓기",
      href: "/games/tower/",
      thumb: "/assets/thumbs/sm/tower.webp",
      category: "arcade",
    },
    {
      id: "fruit-catch",
      title: "과일 바스켓",
      tag: "캐치 · 50단계",
      href: "/games/fruit-catch/",
      thumb: "/assets/thumbs/sm/fruit.webp",
      category: "arcade",
    },
    {
      id: "bubble-pop",
      title: "팝팝 방울",
      tag: "탭 · 50단계",
      href: "/games/bubble-pop/",
      thumb: "/assets/thumbs/sm/bubble.webp",
      category: "arcade",
    },
  ];

  const catalog = document.getElementById("catalog");
  const eduSection = document.getElementById("edu-section");
  const eduGrid = document.getElementById("edu-grid");
  const jihyeokSection = document.getElementById("jihyeok-section");
  const jihyeokGrid = document.getElementById("jihyeok-grid");
  const archiveList = document.getElementById("archive-list");
  const todayLabel = document.getElementById("today-label");
  const sparkles = document.getElementById("sparkles");
  const visitCount = document.getElementById("visit-count");

  const GAME_NAMES = Object.fromEntries(
    (window.TodayRankMeta && TodayRankMeta.RANKABLE
      ? TodayRankMeta.RANKABLE
      : [
          { id: "flappy", title: "펄럭 병아리" },
          { id: "doodle", title: "폴짝 하늘" },
          { id: "tetris", title: "블록 팡팡" },
          { id: "jump-run", title: "콩콩 점프" },
          { id: "ninja-dodge", title: "닌자 표창" },
          { id: "stork-stride", title: "서빙왕" },
        ]
    ).map((g) => [g.id, g.title])
  );

  function formatToday() {
    const now = new Date();
    const week = ["일", "월", "화", "수", "목", "금", "토"];
    return `${now.getMonth() + 1}월 ${now.getDate()}일 ${week[now.getDay()]}요일`;
  }

  function todayKey() {
    return new Date().toLocaleString("en-CA", { timeZone: "Asia/Seoul" }).slice(0, 10);
  }

  /** 바닥글 '누적 방문' (서버가 숫자를 못 주면 숨김 — 이 기기 숫자로 대신하지 않음) */
  function paintVisitTotal(total) {
    const box = document.getElementById("visit-total");
    if (!box) return;
    const n = Number(total);
    if (total == null || !Number.isFinite(n) || n <= 0) {
      box.hidden = true;
      return;
    }
    document.getElementById("visit-total-n").textContent = n.toLocaleString("ko-KR");
    box.hidden = false;
  }

  async function loadVisitors() {
    // index.html 이 페이지 열리자마자 보낸 요청이 있으면 그걸 이어받음 (두 번 세지 않게)
    const early = window.__todayVisits;
    const day = early ? early.day : todayKey();
    let firstToday;
    let request;
    if (early && early.req) {
      firstToday = early.first;
      request = early.req;
    } else {
      const flag = `today-game-visit-${day}`;
      firstToday = !localStorage.getItem(flag);
      if (firstToday) localStorage.setItem(flag, "1");
      request = fetch(`/api/visits${firstToday ? "?count=1" : ""}`, { method: "GET", cache: "no-store" }).then((res) => res.json());
    }

    try {
      const data = await request;
      paintVisitTotal(data && data.total);
      if (data && data.today != null) {
        visitCount.textContent = Number(data.today).toLocaleString("ko-KR");
        try {
          localStorage.setItem("today-game-visit-seen", `${day}:${Number(data.today)}`);
        } catch (_) {
          /* 저장 못 해도 화면은 그대로 */
        }
        return;
      }
    } catch (_) {
      /* fall through */
    }

    const localKey = `today-game-local-${day}`;
    let n = Number(localStorage.getItem(localKey) || "0");
    if (firstToday) {
      n += 1;
      localStorage.setItem(localKey, String(n));
    }
    visitCount.textContent = n.toLocaleString("ko-KR");
  }

  function gameIndex(game) {
    return GAMES.indexOf(game);
  }

  /** API 랭킹 등록 가능 게임 */
  const RANKING_IDS = new Set(
    window.TodayRankMeta && Array.isArray(TodayRankMeta.RANKABLE)
      ? TodayRankMeta.RANKABLE.map((g) => g.id)
      : ["flappy", "tetris", "doodle", "jump-run", "ninja-dodge", "stork-stride"]
  );
  /** 카탈로그 맨 아래 고정 */
  const BOTTOM_IDS = new Set(["pinball"]);
  /**
   * 콜드스타트용 인기 시드 (실제 플레이 수가 쌓이면 자동으로 그 순서로 올라감)
   * 앞쪽일수록 기본 인기 높음
   */
  const POPULAR_SEED = [
    "rhythm-battle",
    "neon-runner",
    "mirror-rhythm",
    "flappy",
    "tetris",
    "doodle",
    "jump-run",
    "snake",
    "slide-2048",
    "suika",
    "minesweeper",
    "wordle",
    "stork-stride",
    "ninja-dodge",
    "whack-mole",
    "brick",
    "puzzle-bubble",
    "memory",
    "one-shot",
    "chick-shield",
    "cute-shoot",
    "racing",
    "drift-chick",
    "crossy",
    "bubble-pop",
    "fruit-catch",
    "tower",
    "omok",
    "alggagi",
    "ttamogi",
    "diff",
    "sokoban",
    "rhythm",
    "minigolf",
    "beat-tap",
    "slide-beat",
    "dual-pad",
  ];
  const SEED_RANK = Object.fromEntries(POPULAR_SEED.map((id, i) => [id, i]));

  let playCounts = {};
  let popularOrder = {};

  function hasRanking(game) {
    return RANKING_IDS.has(game.id);
  }

  function isBottom(game) {
    return BOTTOM_IDS.has(game.id);
  }

  function playScore(game) {
    return Number(playCounts[game.id]) || 0;
  }

  /** 출시 후 이 기간(일)은 플레이 수와 상관없이 칸 맨 위. 지나면 플레이 수 순서로 돌아감 */
  const NEW_GAME_DAYS = 30;

  /** 아직 새 게임이면 출시일 값(최근일수록 큼), 아니면 0 */
  function newGameRank(game) {
    if (!game.added) return 0;
    const added = Date.parse(game.added);
    const age = (Date.parse(todayKey()) - added) / 86400000;
    return age >= 0 && age <= NEW_GAME_DAYS ? added : 0;
  }

  function seedRank(game) {
    if (popularOrder[game.id] != null) return popularOrder[game.id];
    return SEED_RANK[game.id] != null ? SEED_RANK[game.id] : 900 + gameIndex(game);
  }

  /** 새 게임(최신순) → 하루 캐시된 인기순 → 시드 → 맨 아래 고정 */
  function sortShelfGames(catId, games) {
    return games.slice().sort((a, b) => {
      const bottomA = isBottom(a) ? 1 : 0;
      const bottomB = isBottom(b) ? 1 : 0;
      if (bottomA !== bottomB) return bottomA - bottomB;

      const newA = newGameRank(a);
      const newB = newGameRank(b);
      if (newA !== newB) return newB - newA;

      const playA = playScore(a);
      const playB = playScore(b);
      if (playA !== playB) return playB - playA;

      const seedA = seedRank(a);
      const seedB = seedRank(b);
      if (seedA !== seedB) return seedA - seedB;

      if (catId === "archive") {
        if (a.id === "goindol") return -1;
        if (b.id === "goindol") return 1;
      }
      return gameIndex(a) - gameIndex(b);
    });
  }

  function shelfPopularity(games) {
    return games.reduce((sum, g) => sum + playScore(g), 0);
  }

  function shelfSeedBest(games) {
    return games.reduce((best, g) => Math.min(best, seedRank(g)), Number.POSITIVE_INFINITY);
  }

  function applyPopularity(data) {
    if (!data) return;
    if (data.plays && typeof data.plays === "object") {
      playCounts = data.plays;
    }
    if (Array.isArray(data.order) && data.order.length) {
      popularOrder = Object.fromEntries(data.order.map((id, i) => [id, i]));
    }
  }

  function popularityCacheKey() {
    return `today-game-popularity-${todayKey()}`;
  }

  /** 브라우저·서버 모두 하루 1회만 갱신 */
  async function loadPlayCounts() {
    const key = popularityCacheKey();
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        applyPopularity(JSON.parse(raw));
        return;
      }
    } catch (_) {
      /* ignore */
    }

    try {
      const res = await fetch("/api/plays", { cache: "default" });
      const data = await res.json();
      applyPopularity(data);
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            day: data.day || todayKey(),
            plays: playCounts,
            order: data.order || [],
          })
        );
      } catch (_) {
        /* ignore */
      }
    } catch (_) {
      /* seed fallback */
    }
  }

  function createGameSlot(game, opts = {}) {
    const a = document.createElement("a");
    a.className = (game.thumb ? "slot has-photo" : "slot") + (opts.compact ? " slot-compact" : "");
    a.href = game.href;
    a.setAttribute("aria-label", `${game.title} 플레이`);
    if (opts.external) {
      a.classList.add("slot-external");
    }
    const art = game.thumb
      ? `<img src="${game.thumb}" alt="" loading="lazy" width="220" height="220" />`
      : `<span class="slot-emoji" aria-hidden="true">${game.emoji || "🎮"}</span>`;
    const play = opts.external
      ? `<p class="slot-tag">${game.tag}</p><span class="slot-ext">↗ 외부 연결</span>`
      : `<p class="slot-tag">${game.tag}</p><span class="slot-play">플레이</span>`;
    const face = game.face ? `<span class="slot-face" title="내 얼굴로 플레이할 수 있어요" aria-label="내 얼굴로 플레이 가능">🙂</span>` : "";
    a.innerHTML = `
      <div class="slot-art">${art}${face}</div>
      <div class="slot-meta">
        <p class="slot-name">${game.title}</p>
        ${play}
      </div>
    `;
    return a;
  }

  const faceOpen = document.getElementById("face-open");
  if (faceOpen) {
    if (window.TodayFace) faceOpen.addEventListener("click", () => TodayFace.open());
    else faceOpen.hidden = true;
  }

  function renderCatalog() {
    if (!catalog) return;
    // JS로 인기순 재배치. 크롤러(JS 미실행)는 index.html 정적 폴백을 그대로 읽는다.
    catalog.innerHTML = "";
    const frag = document.createDocumentFragment();

    const shelves = CATEGORIES.map((cat) => {
      const games = sortShelfGames(
        cat.id,
        GAMES.filter((g) => g.category === cat.id)
      );
      return {
        cat,
        games,
        pops: shelfPopularity(games),
        seed: shelfSeedBest(games),
      };
    })
      .filter((shelf) => shelf.games.length > 0)
      .sort((a, b) => {
        // pin 카테고리(어른이용 게임)는 항상 맨 위
        const pinA = a.cat.pin ? 1 : 0;
        const pinB = b.cat.pin ? 1 : 0;
        if (pinA !== pinB) return pinB - pinA;
        if (a.pops !== b.pops) return b.pops - a.pops;
        return a.seed - b.seed;
      });

    shelves.forEach(({ cat, games }) => {
      const section = document.createElement("section");
      section.className = "cat-shelf";
      section.id = `cat-${cat.id}`;
      section.setAttribute("aria-labelledby", `cat-title-${cat.id}`);

      const head = document.createElement("div");
      head.className = "cat-head";
      head.innerHTML = `
        <div>
          <h3 class="cat-title" id="cat-title-${cat.id}">${cat.title}</h3>
          <p class="cat-desc">${cat.desc}</p>
        </div>
        <span class="cat-count">${games.length}개</span>
      `;
      section.appendChild(head);

      const grid = document.createElement("div");
      grid.className = "game-grid";
      games.forEach((game) => grid.appendChild(createGameSlot(game)));
      section.appendChild(grid);

      frag.appendChild(section);
    });

    catalog.appendChild(frag);
  }

  function renderEduSection() {
    if (!eduSection || !eduGrid) return;
    const games = GAMES.filter((g) => g.category === "edu").sort((a, b) => {
      const ia = EDU_ORDER.indexOf(a.id);
      const ib = EDU_ORDER.indexOf(b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    if (!games.length) {
      eduSection.hidden = true;
      return;
    }
    eduSection.hidden = false;
    eduGrid.innerHTML = "";
    games.forEach((game) => {
      eduGrid.appendChild(createGameSlot(game));
    });
    if (window.TodayEdu) {
      const summary = TodayEdu.todaySummary();
      const box = document.getElementById("edu-parent-summary");
      if (box) {
        if (summary) {
          box.hidden = false;
          box.textContent = summary;
        } else {
          box.hidden = true;
        }
      }
    }
  }

  function renderJihyeokSection() {
    if (!jihyeokSection || !jihyeokGrid) return;
    const games = GAMES.filter((g) => g.category === "jihyeok");
    if (!games.length) {
      jihyeokSection.hidden = true;
      return;
    }
    jihyeokSection.hidden = false;
    jihyeokGrid.innerHTML = "";
    games.forEach((game) => jihyeokGrid.appendChild(createGameSlot(game)));
  }

  function renderArchiveRail() {
    if (!archiveList) return;
    const games = sortShelfGames(
      "archive",
      GAMES.filter((g) => g.category === "archive")
    );
    archiveList.innerHTML = "";
    games.forEach((game) => {
      archiveList.appendChild(createGameSlot(game, { compact: true, external: true }));
    });
  }

  // createGameSlot: for archive, show external hint but stay on site wrappers
  // (wrappers themselves open Internet Archive)

  function spawnSparkles() {
    for (let i = 0; i < 14; i += 1) {
      const s = document.createElement("span");
      s.className = "sparkle";
      s.style.left = `${Math.random() * 100}%`;
      s.style.top = `${Math.random() * 100}%`;
      s.style.animationDelay = `${Math.random() * 2.8}s`;
      s.style.width = `${5 + Math.random() * 5}px`;
      s.style.height = s.style.width;
      sparkles.appendChild(s);
    }
  }

  todayLabel.textContent = formatToday();
  spawnSparkles();
  loadVisitors();
  if (window.TodayVisit) {
    const visit = TodayVisit.updateStreak();
    TodayVisit.renderStreakBadge(document.getElementById("streak-badge"), visit.streakCount);
  }
  // 오늘 캐시가 있으면 바로 인기순, 없으면 시드로 즉시 표시
  try {
    const raw = localStorage.getItem(popularityCacheKey());
    if (raw) applyPopularity(JSON.parse(raw));
  } catch (_) {
    /* ignore */
  }
  renderCatalog();
  renderEduSection();
  renderJihyeokSection();
  renderArchiveRail();
  loadPlayCounts().then(() => {
    renderCatalog();
    renderEduSection();
    renderJihyeokSection();
    renderArchiveRail();
  });

  /** 챌린지 TOP10 — 랭킹 가능 게임은 scores API 우선 */
  const RANKING_SCORE_GAMES = RANKING_IDS;
  initChallenge();

  function formatRemain(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    return `⏰ ${h}시간 ${String(m).padStart(2, "0")}분 남음`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setChallengeBest(el, name, label) {
    if (!el) return;
    if (!label) {
      el.textContent = "기록 없음";
      return;
    }
    if (name) {
      el.innerHTML = `<span class="challenge-best-name">${escapeHtml(name)}</span>${escapeHtml(label)}`;
    } else {
      el.textContent = label;
    }
  }

  function renderMyChallengeRank(el, playersEl, gameId, participants) {
    if (!el) return;
    let saved = null;
    try {
      if (window.TodayGameRank && TodayGameRank.loadLocal) {
        saved = TodayGameRank.loadLocal(gameId);
      } else {
        const raw = localStorage.getItem(
          `today-game-challenge-result-${todayKey()}-${gameId}`
        );
        if (raw) saved = JSON.parse(raw);
      }
    } catch (_) {
      saved = null;
    }
    const total = Math.max(
      Number(participants) || 0,
      saved && saved.total != null ? Number(saved.total) : 0
    );
    if (saved && saved.rank != null) {
      el.textContent = `${saved.rank} / ${total || "—"}`;
    } else if (total > 0) {
      el.textContent = `— / ${total}`;
    } else {
      el.textContent = "—";
    }
  }

  /** 홈 챌린지 상자는 작게: TOP10 은 접어 두고 'TOP10 ▾' 를 눌러야 펼친다 */
  function syncTopMore(count) {
    const btn = document.getElementById("challenge-top-more");
    const box = btn && btn.closest(".challenge-top");
    if (!btn || !box) return;
    btn.hidden = count < 1;
    if (!btn.__bound) {
      btn.__bound = true;
      btn.addEventListener("click", () => {
        const open = !box.classList.contains("is-open");
        box.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.textContent = open ? "접기 ▴" : "TOP10 ▾";
      });
    }
  }

  function renderChallengeTop10(listEl, rows, metric) {
    if (!listEl) return;
    syncTopMore(rows ? Math.min(10, rows.length) : 0);
    if (!rows || !rows.length) {
      listEl.innerHTML = `<li class="score-empty">아직 기록이 없어요 · 첫 챌린저가 되어 보세요!</li>`;
      return;
    }
    listEl.innerHTML = rows
      .slice(0, 10)
      .map((row, i) => {
        const rank = row.rank || i + 1;
        const name = escapeHtml(row.name || "???");
        const label =
          row.label ||
          (metric === "time"
            ? `${Number(row.score).toLocaleString("ko-KR")}초`
            : `${Number(row.score).toLocaleString("ko-KR")}점`);
        return `<li><span class="rank">${rank}</span><span class="name">${name}</span><span class="pts">${escapeHtml(label)}</span></li>`;
      })
      .join("");
  }

  async function initChallenge() {
    const root = document.getElementById("today-challenge");
    const gameEl = document.getElementById("challenge-game");
    const playersEl = document.getElementById("challenge-players");
    const bestEl = document.getElementById("challenge-best");
    const leftEl = document.getElementById("challenge-left");
    const myRankEl = document.getElementById("challenge-my-rank");
    const topEl = document.getElementById("challenge-top10");
    const btn = document.getElementById("challenge-btn");
    if (!root || !gameEl || !btn) return;

    let endsAt = Date.now() + 86400000;
    let href = "#";
    let gameId = "";
    let metric = "score";
    let participants = 0;

    try {
      const res = await fetch("/api/challenge", { cache: "no-store" });
      const data = await res.json();
      if (!data || !data.ok || !data.game) throw new Error("challenge");
      gameId = data.game.id;
      metric = data.game.metric || "score";
      href = `${data.game.href}${data.game.href.includes("?") ? "&" : "?"}challenge=1`;
      gameEl.textContent = data.game.title;
      btn.href = href;
      participants = data.participants == null ? 0 : Number(data.participants) || 0;
      playersEl.textContent =
        data.participants == null
          ? "오늘 —명 도전중"
          : `오늘 ${participants.toLocaleString("ko-KR")}명 도전중`;
      endsAt = Number(data.endsAt) || endsAt;
      renderMyChallengeRank(myRankEl, playersEl, gameId, participants);

      const shareRow = document.getElementById("challenge-share-row");
      const shareBtn = document.getElementById("challenge-share-btn");
      const kakaoBtn = document.getElementById("challenge-share-kakao");
      let savedResult = null;
      try {
        if (window.TodayGameRank && TodayGameRank.loadLocal) {
          savedResult = TodayGameRank.loadLocal(gameId);
        }
      } catch (_) {
        savedResult = null;
      }
      if (shareRow) {
        if (savedResult && savedResult.score != null) {
          shareRow.hidden = false;
          const payload = {
            gameId,
            gameTitle: `오늘의 챌린지 · ${data.game.title}`,
            name: savedResult.name || "나",
            score: savedResult.score,
            scoreLabel: savedResult.label,
            rankDay: savedResult.rank,
            rankWeek: null,
            url: "https://www.todaygame.co.kr/",
          };
          if (kakaoBtn) {
            kakaoBtn.onclick = async () => {
              if (!window.TodayScores || !TodayScores.shareToKakao) return;
              const feed = { ...payload };
              if (TodayScores.makeResultCard) {
                feed.canvas = TodayScores.makeResultCard({
                  eyebrow: "오늘의 챌린지",
                  title: data.game.title,
                  hero: savedResult.label || `${Number(savedResult.score).toLocaleString("ko-KR")}점`,
                  lines: [feed.name, savedResult.rank ? `오늘 ${savedResult.rank}위` : ""].filter(Boolean),
                });
              }
              const result = await TodayScores.shareToKakao(feed);
              kakaoBtn.textContent = result.ok ? "공유 창 열림" : "공유 실패";
              setTimeout(() => {
                kakaoBtn.textContent = "카카오톡 공유";
              }, 1600);
            };
          }
          if (shareBtn) {
            shareBtn.onclick = async () => {
              if (!window.TodayScores || !TodayScores.shareRank) return;
              const result = await TodayScores.shareRank(payload);
              if (result.mode === "copy") shareBtn.textContent = "복사됨!";
              else if (result.ok) shareBtn.textContent = "공유 완료!";
              else shareBtn.textContent = "공유 실패";
              setTimeout(() => {
                shareBtn.textContent = "다른 앱으로 공유";
              }, 1600);
            };
          }
        } else {
          shareRow.hidden = true;
        }
      }

      let top10 = Array.isArray(data.top10) ? data.top10 : [];

      if (RANKING_SCORE_GAMES.has(gameId) && window.TodayScores) {
        const board = await window.TodayScores.fetchScores(gameId, 10, "day");
        if (board.ok && board.scores && board.scores.length) {
          top10 = board.scores.slice(0, 10).map((entry, i) => ({
            rank: i + 1,
            name: entry.name,
            score: entry.score,
            // 게임마다 단위가 다름 (10초 맞추기 0.037초 · 번쩍 반응 211ms · 폭탄 피하기 18.72초 · 나머지 점)
            label:
              window.TodayRankMeta && TodayRankMeta.formatScore
                ? TodayRankMeta.formatScore(gameId, entry.score)
                : `${Number(entry.score).toLocaleString("ko-KR")}점`,
          }));
        }
      }

      if (top10.length) {
        setChallengeBest(bestEl, top10[0].name, top10[0].label || null);
      } else if (data.bestLabel) {
        setChallengeBest(bestEl, data.bestName, data.bestLabel);
      } else {
        setChallengeBest(bestEl, null, null);
      }
      renderChallengeTop10(topEl, top10, metric);
    } catch (_) {
      gameEl.textContent = "준비 중";
      playersEl.textContent = "오늘 —명 도전중";
      bestEl.textContent = "—";
      if (myRankEl) myRankEl.textContent = "—";
      btn.href = "/";
      if (topEl) topEl.innerHTML = `<li class="score-empty">불러오지 못했어요</li>`;
    }

    const tick = () => {
      leftEl.textContent = formatRemain(endsAt - Date.now());
    };
    tick();
    setInterval(tick, 15000);

    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      const day = todayKey();
      const flag = `today-game-challenge-join-${day}-${gameId}`;
      if (gameId && !localStorage.getItem(flag)) {
        try {
          const res = await fetch("/api/challenge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "join" }),
          });
          const data = await res.json();
          if (data && data.participants != null) {
            participants = Number(data.participants) || participants;
            playersEl.textContent = `오늘 ${participants.toLocaleString("ko-KR")}명 도전중`;
            renderMyChallengeRank(myRankEl, playersEl, gameId, participants);
          }
          localStorage.setItem(flag, "1");
        } catch (_) {
          /* ignore */
        }
      }
      window.location.href = href || btn.href;
    });
  }
})();
