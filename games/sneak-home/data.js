/* 부장님 몰래 퇴근하기 — 데이터 (스테이지 · 부장님 · 위장 포즈 · 대사 · 벌칙 · 이벤트 · 엔딩)
 * 새 대사/벌칙/포즈는 배열에 한 줄 추가하면 바로 풀에 들어간다. id 는 도감 저장 키라 바꾸지 말 것.
 */
(function (W) {
  const SH = (W.SH = W.SH || {});

  /* ── 부장님 성격 (감시 리듬 · 초 단위)
   *   gap     : 돌아보기 사이 간격 [최소, 최대]
   *   warn    : 예고 신호 뒤 실제로 돌아보기까지 [최소, 최대] — 0.6 미만 금지 (반응 0.3초로 피할 수 있어야 함)
   *   turn    : 고개 돌리는 시간 · watch: 쳐다보는 시간
   *   fake    : 가짜 예고 비율 · cone: 시야 폭(도) · ear: 소리에 반응하는지
   *   cues    : 이 부장님이 쓰는 예고 신호 (SH.cues)
   */
  SH.bosses = [
    { id: "sleepy", name: "졸린 부장님", plate: "꾸벅꾸벅 · 돌아보는 게 느려요", gap: [5.2, 7.6], warn: [0.95, 1.1], turn: 0.5, watch: 1.3, fake: 0.32, cone: 52, ear: 1, cues: ["yawn", "nod", "cough"], color: "#8fb3e8" },
    { id: "hawk", name: "매의 눈 부장님", plate: "짧게 · 자주 · 넓게 봐요", gap: [2.5, 3.6], warn: [0.62, 0.72], turn: 0.2, watch: 1.6, fake: 0.16, cone: 78, ear: 1, cues: ["glasses", "cough", "mouse"], color: "#e88f8f" },
    { id: "phone", name: "스마트폰 부장님", plate: "잘 안 돌아보지만 폰 카메라로 뒤를 비춰요", gap: [5.5, 7.5], warn: [0.8, 0.95], turn: 0.3, watch: 1.2, fake: 0.18, cone: 58, ear: 1, cam: true, cues: ["phone", "cough", "chair"], color: "#a7d89a" },
    { id: "earphone", name: "이어폰 부장님", plate: "소리는 못 듣지만 자주 쳐다봐요", gap: [3.2, 4.4], warn: [0.72, 0.85], turn: 0.25, watch: 1.3, fake: 0.2, cone: 60, ear: 0, cues: ["earbud", "tie", "chair"], color: "#d9b0ec" },
    { id: "routine", name: "루틴 부장님", plate: "정확히 4초마다. 박자를 외우세요", gap: [4, 4], warn: [0.8, 0.8], turn: 0.3, watch: 1.2, fake: 0, cone: 60, ear: 1, cues: ["tick"], color: "#f2c46d" },
    { id: "fickle", name: "변덕쟁이 부장님", plate: "히든 · 예측 불가 · 두 번 연속 돌아보기", gap: [1.8, 6.5], warn: [0.65, 1.0], turn: 0.25, watch: 1.4, fake: 0.25, cone: 64, ear: 1, double: 0.35, hidden: true, cues: ["cough", "chair", "glasses", "tie"], color: "#ef9fc8" },
  ];

  /* ── 예고 신호 (그림 · 소리 · 말풍선) — vis: 눈에 띄는 정도 (시뮬레이션 주의력) */
  SH.cues = {
    cough: { text: "흠흠", sfx: "cough", vis: 0.97 },
    chair: { text: "삐걱", sfx: "creak", vis: 0.95 },
    glasses: { text: "(안경 고쳐 씀)", sfx: "blip", vis: 0.9 },
    tie: { text: "(넥타이 정리)", sfx: "blip", vis: 0.9 },
    mouse: { text: "(마우스에서 손 뗌)", sfx: "click", vis: 0.88 },
    nod: { text: "(고개가 들썩)", sfx: "blip", vis: 0.9 },
    yawn: { text: "하아암~", sfx: "yawn", vis: 0.98 },
    phone: { text: "(폰을 든다)", sfx: "blip", vis: 0.92 },
    earbud: { text: "(이어폰 뺀다)", sfx: "blip", vis: 0.9 },
    tick: { text: "똑딱", sfx: "tick", vis: 0.96 },
    ceo: { text: "(사장님 헛기침)", sfx: "cough", vis: 0.95 },
    noise: { text: "!", sfx: "", vis: 1 },
  };

  /* ── 위장 포즈 — rare: 희귀 (낮은 확률) · prop: 근처에 있으면 더 잘 나옴 */
  SH.poses = [
    { id: "plant", name: "화분인 척", desc: "머리에 잎사귀를 꽂고 미동도 없이.", prop: "plant" },
    { id: "water", name: "정수기 물 마시는 척", desc: "종이컵 하나로 3분은 버틴다.", prop: "water" },
    { id: "copier", name: "복사기 보는 척", desc: "'아 이거 또 걸렸네…'", prop: "printer" },
    { id: "coin", name: "동전 줍는 척", desc: "바닥에 100원이 있었던 걸로.", },
    { id: "paper", name: "서류 읽는 척", desc: "거꾸로 들고 있다는 건 비밀.", },
    { id: "chair", name: "의자에 앉아 있는 척", desc: "허공 의자. 허벅지가 떨린다.", },
    { id: "stretch", name: "스트레칭", desc: "어깨가 너무 뭉쳐서요.", },
    { id: "call", name: "전화 통화하는 척", desc: "'네네, 그 건은 내일 오전에…'", },
    { id: "mop", name: "청소하는 척", desc: "어디선가 대걸레가 나왔다.", },
    { id: "window", name: "창밖 보는 척", desc: "노을이 참 예쁘네요.", },
    { id: "lean", name: "벽에 기대기", desc: "벽과 한 몸이 된다.", },
    { id: "box", name: "택배 상자 뒤에 숨기", desc: "상자 위로 눈만.", prop: "box" },
    { id: "printer", name: "프린터 점검하는 척", desc: "토너 흔들기 장인.", prop: "printer" },
    { id: "clock", name: "시계 보는 척", desc: "아직 6시 안 됐나…", },
    { id: "shoe", name: "신발끈 묶기", desc: "끈 없는 구두인데요.", },
    { id: "dust", name: "먼지 털기", desc: "탁탁. 성실한 사원.", },
    { id: "file", name: "파일 정리하기", desc: "가나다순으로 세 번째 정리 중.", },
    { id: "phone", name: "휴대폰 확인하기", desc: "중요한 업무 메일(이라고 하자).", },
    { id: "coffee", name: "커피 마시는 척", desc: "빈 컵. 후루룩 소리만.", },
    { id: "doze", name: "졸고 있는 척", desc: "zzz… 사실 눈은 뜨고 있다.", },
    { id: "cat", name: "사무실 고양이 흉내", desc: "야옹. 다들 그러려니 한다.", rare: 1 },
    { id: "mannequin", name: "마네킹", desc: "정장 매장에서 데려온 줄.", rare: 1 },
    { id: "poster", name: "벽 포스터에 붙기", desc: "'안전 제일' 포스터의 일부가 됐다.", rare: 1 },
    { id: "movingplant", name: "이동식 화분", desc: "화분인데 왜 아까랑 위치가…?", rare: 1 },
    { id: "copysync", name: "복사기와 완벽 동기화", desc: "철컥. 철컥. 철컥. 나는 복사기다.", rare: 1 },
  ];

  /* ── 걸렸을 때 부장님 대사 — tag 가 맞으면 더 잘 나옴 (pose:xxx · reason:xxx · stage:n) · w: 가중치 */
  SH.lines = [
    { id: "l01", text: "김대리, 어디 가나?" },
    { id: "l02", text: "자네 가방은 왜 들고 있나?" },
    { id: "l03", text: "벌써 6시? 내 시계는 아직 3시인데?" },
    { id: "l04", text: "마침 잘 됐네. 이거 내일 아침까지만~" },
    { id: "l05", text: "자네 화분 아니지?", tag: "pose:plant" },
    { id: "l06", text: "화분은 그렇게 땀을 안 흘려.", tag: "pose:plant" },
    { id: "l07", text: "김대리, 잠깐만 보자고." },
    { id: "l08", text: "퇴근은 마음속으로 하는 거야." },
    { id: "l09", text: "지금 나가면 엘리베이터가 고장 날 걸세.", tag: "stage:11" },
    { id: "l10", text: "오늘따라 발걸음이 가볍군?" },
    { id: "l11", text: "자네 혹시 순간이동 능력이 있나?" },
    { id: "l12", text: "내일 아침 회의 자료는 준비했나?" },
    { id: "l13", text: "가방이 참 예쁘네. 어디 여행 가나?" },
    { id: "l14", text: "지금 퇴근하면 내가 섭섭하지." },
    { id: "l15", text: "김대리, 우리 잠깐 산책이나 할까?" },
    { id: "l16", text: "그 복사기는 왜 그렇게 오래 보는 건가?", tag: "pose:copier pose:printer pose:copysync stage:2" },
    { id: "l17", text: "까치발은 발레 전공인가?" },
    { id: "l18", text: "어허, 거기 서 보게." },
    { id: "l19", text: "그 문은 내일 아침에 여는 문이야." },
    { id: "l20", text: "나도 아직 퇴근 안 했는데?" },
    { id: "l21", text: "자네 오늘 정시 퇴근 기념일인가?" },
    { id: "l22", text: "재채기는 건강하게 잘하네.", tag: "reason:sneeze" },
    { id: "l23", text: "지퍼 열렸네. 마음도 열렸나?", tag: "reason:zipper" },
    { id: "l24", text: "신발이 퇴근하고 싶다고 우는구먼.", tag: "reason:shoe" },
    { id: "l25", text: "알람? 퇴근 알람인가?", tag: "reason:alarm" },
    { id: "l26", text: "박대리가 인사하던데? 같이 가자고?", tag: "reason:park stage:3" },
    { id: "l27", text: "로봇청소기랑 경주하나?", tag: "reason:robot stage:6" },
    { id: "l28", text: "택배는 내가 대신 받아 주지. 자넨 앉아.", tag: "reason:courier stage:8" },
    { id: "l29", text: "전화 끝났는데, 자네도 끝났나?", tag: "reason:phoneEnd stage:9" },
    { id: "l30", text: "마침 회식 장소 정했는데 잘 됐네!", tag: "stage:10 reason:dinner" },
    { id: "l31", text: "엘리베이터 버튼은 내가 눌러 주지.", tag: "stage:11" },
    { id: "l32", text: "내 차 옆에 자네 차가 있었네? 반갑구먼.", tag: "stage:12" },
    { id: "l33", text: "사장님도 계신데 벌써?", tag: "reason:ceo stage:7" },
    { id: "l34", text: "전자레인지 돌려 놓고 어디 가나?", tag: "reason:microwave stage:4" },
    { id: "l35", text: "회의실에서 다 봤다더군.", tag: "reason:snitch stage:5" },
    { id: "l36", text: "종이 걸렸으면 고치고 가야지.", tag: "reason:printer stage:2" },
    { id: "l37", text: "정수기 물통이 자네를 부르네.", tag: "reason:water" },
    { id: "l38", text: "자네 그 포즈, 요가인가?" },
    { id: "l39", text: "눈이 마주쳤네. 이것도 인연이지.", tag: "reason:eye" },
    { id: "l40", text: "퇴근하면 내 얘기 들어 줄 사람이 없잖아." },
    { id: "l41", text: "6시는 시작일 뿐이야." },
    { id: "l42", text: "자네, 내일도 출근하지?" },
    { id: "l43", text: "고양이가 왜 정장을 입었지?", tag: "pose:cat" },
    { id: "l44", text: "마네킹은 숨을 안 쉬어, 김대리.", tag: "pose:mannequin" },
    { id: "l45", text: "폰 화면에 다 비쳤네. 기술이 좋아.", tag: "reason:camera" },
    { id: "l46", text: "칼퇴는 전설 속의 단어야.", tag: "mode:kal" },
  ];

  /* ── 벌칙 컷 (그림은 art.js 의 같은 id 장면) */
  SH.penalties = [
    { id: "overtime", name: "야근 확정", sub: "오늘 밤 11시까지. 컵라면은 지원" },
    { id: "dinner", name: "회식 끌려가기", sub: "2차 3차 노래방까지 풀코스" },
    { id: "golf", name: "부장님 골프 영상 3시간 시청", sub: "'여기 이 스윙 봐 봐'" },
    { id: "hiking", name: "주말 등산 초대", sub: "토요일 새벽 5시 관악산 입구" },
    { id: "tambourine", name: "노래방 탬버린 담당", sub: "손목이 나갈 때까지 짝짝짝" },
    { id: "driver", name: "부장님 운전기사", sub: "댁까지 모셔다드리기" },
    { id: "ppt", name: "회의 자료 100페이지 수정", sub: "폰트를 전부 궁서체로" },
    { id: "storage", name: "창고 정리", sub: "2009년 서류부터 차근차근" },
    { id: "workshop", name: "주말 워크숍 참석", sub: "1박 2일 · 장기자랑 필수" },
    { id: "coffee", name: "부장님 커피 심부름", sub: "아아 · 따아 · 바닐라라떼 시럽 반" },
    { id: "photo", name: "부장님 프로필 사진 촬영", sub: "포토샵 보정까지 부탁해" },
    { id: "sports", name: "사내 체육대회 사회자", sub: "마이크 체크 원 투" },
    { id: "dog", name: "부장님 강아지 산책", sub: "이름은 '실적이'" },
    { id: "present", name: "내일 아침 발표 담당", sub: "9시 정각 · 임원 앞에서" },
    { id: "urgent", name: "퇴근 직전 긴급 업무", sub: "'이거 5분이면 돼'" },
    { id: "karaoke", name: "부장님 18번 듀엣", sub: "'남행열차' 화음 담당" },
  ];

  /* ── 발각 이유 (결과 카드에 그대로) */
  SH.reasons = {
    eye: "부장님과 눈이 마주침",
    sneeze: "참고 참다 재채기가 터짐",
    zipper: "가방 지퍼가 열림",
    shoe: "신발에서 삐걱 소리",
    alarm: "휴대폰 알람이 울림",
    printer: "복사기 종이 출력 소리",
    water: "정수기 물통이 떨어짐",
    park: "박대리가 큰 소리로 인사함",
    robot: "로봇청소기와 부딪혀 삐삐",
    microwave: "전자레인지 '띵!'에 곁눈질",
    snitch: "회의실 사람이 손 들고 고자질",
    courier: "택배 기사님이 이름을 부름",
    phoneEnd: "통화를 끊자마자 돌아봄",
    ceo: "순찰 중인 사장님과 눈이 마주침",
    dinner: "회식 공지가 먼저 떠 버림",
    camera: "폰 셀카 화면에 비침",
    parking: "주차장에서 부장님과 마주침",
    cleaner: "청소 카트와 부딪힘",
  };

  /* ── 랜덤 이벤트 — good: 도움 · bad: 방해 (그 판 안에서 한두 개)
   *   kind: blackout 시야 0 · away 부장님 자리 비움 · busy 돌아보기 멈춤 · noise 예고 뒤 돌아보기 · block 길 막힘 · decoy 다른 사람이 먼저 걸림 */
  SH.events = [
    { id: "blackout", name: "갑자기 정전", good: 1, kind: "blackout", dur: 3.2, text: "앗, 정전!" },
    { id: "bossLeaves", name: "부장님 먼저 퇴근?!", good: 1, kind: "away", dur: 5, text: "부장님: '나 잠깐 은행 좀'", hidden: 1 },
    { id: "ceoCall", name: "사장님이 부장님 호출", good: 1, kind: "away", dur: 4.2, text: "사장님: '김 부장, 잠깐 내 방으로'" },
    { id: "buddy", name: "동료가 같이 도망가자고 손짓", good: 1, kind: "decoy", dur: 3.5, text: "최과장: (같이 가자 손짓)" },
    { id: "stretchBoss", name: "부장님 스트레칭", good: 1, kind: "busy", dur: 2.6, text: "부장님: '으아아~ 어깨야'" },
    { id: "coffeeBoss", name: "부장님 커피 타러 감", good: 1, kind: "away", dur: 3.6, text: "부장님이 탕비실로 갔다" },
    { id: "deskPhone", name: "사무실 전화가 울림", good: 1, kind: "busy", dur: 3.4, text: "따르릉~ '네, 영업2팀입니다'" },
    { id: "cleaner", name: "청소 직원 등장", good: 1, kind: "cover", dur: 4, text: "청소 카트가 지나간다 (뒤에 붙어 가자)" },
    { id: "chat", name: "사장님과 부장님 대화", good: 1, kind: "busy", dur: 4, text: "사장님과 부장님이 골프 얘기 중" },
    { id: "selfie", name: "부장님 셀카 촬영", good: 0, kind: "peek", text: "부장님이 셀카를 찍는다 (화면에 뒤가 비친다)" },
    { id: "boxBlock", name: "택배 상자가 길을 막음", good: 0, kind: "block", dur: 2.4, text: "상자가 쌓였다…" },
    { id: "plantFall", name: "화분이 넘어짐", good: 0, kind: "noise", reason: "water", text: "쿵! 화분이 넘어졌다" },
    { id: "printerSpam", name: "프린터가 계속 출력", good: 0, kind: "noise", reason: "printer", text: "드르륵 드르륵…" },
    { id: "lookingFor", name: "회의실에서 김대리를 찾음", good: 0, kind: "noise", reason: "eye", text: "'김대리님 어디 계세요~?'" },
    { id: "sneeze", name: "재채기가 나오려 함", good: 0, kind: "noise", reason: "sneeze", self: 1, text: "에… 에에…" },
    { id: "zipper", name: "가방 지퍼가 열림", good: 0, kind: "noise", reason: "zipper", self: 1, text: "지익— 볼펜이 쏟아진다" },
    { id: "shoe", name: "구두가 삐걱", good: 0, kind: "noise", reason: "shoe", self: 1, text: "삐걱 삐걱" },
    { id: "alarm", name: "휴대폰 알람", good: 0, kind: "noise", reason: "alarm", self: 1, text: "♪ 퇴근 알람 ♪" },
    { id: "waterJug", name: "정수기 물통이 떨어짐", good: 0, kind: "noise", reason: "water", text: "꿀렁… 쿵!" },
    { id: "elevCheck", name: "엘리베이터 점검 안내", good: 0, kind: "elev", text: "[안내] 엘리베이터 점검 중 — 잠시 늦어집니다", stage: 11 },
  ];

  /* ── 히든 이벤트 (도감) */
  SH.hidden = [
    { id: "robotRide", name: "로봇청소기 탑승", hint: "6단계에서 로봇 위에 가만히…" },
    { id: "elevBoss", name: "엘리베이터 안의 부장님", hint: "11단계 엘리베이터 문이 열렸는데…" },
    { id: "parkingBoss", name: "주차장의 부장님", hint: "12단계 시동을 거는 순간…" },
    { id: "bossLeaves", name: "부장님이 먼저 퇴근", hint: "가끔 부장님도 사람이다" },
    { id: "ceoRide", name: "사장님 차 얻어 타기", hint: "7단계에서 사장님이 웃으면…" },
    { id: "perfect", name: "위장 0번 퇴근", hint: "한 번도 멈추지 않고 한 단계 통과" },
  ];

  /* ── 엔딩 */
  SH.endings = [
    { id: "normal", name: "퇴근 성공", desc: "지하철에서 치킨을 상상하는 순간… '내일 아침 9시 회의'" },
    { id: "bossFirst", name: "부장님이 먼저 퇴근한 엔딩", desc: "다 피했더니 부장님이 이미 퇴근해 있었다.", hidden: 1 },
    { id: "ceoRide", name: "사장님과 함께 퇴근", desc: "사장님 차 뒷좌석. 이게 더 불편하다.", hidden: 1 },
    { id: "elevator", name: "엘리베이터의 부장님", desc: "'같이 내려가지. 1층에 좋은 국밥집이 있어.'", hidden: 1 },
  ];

  /* ── 스테이지 (장면은 art.js · 특수 규칙은 engine.js 의 special)
   *   path   : 김대리가 걷는 길 (장면 좌표 360×640) · speed: 초당 길이
   *   boss   : 부장님 자리 · cover: 가려지는 구간 [시작, 끝] (길 비율 0~1)
   *   pace   : 돌아보기 간격 배율 (작을수록 자주) · props: 장면 소품
 *   turnMul: 고개 돌리는 시간 배율 (1~3단계는 천천히 → 예고를 놓쳐도 고개 도는 걸 보고 멈출 수 있음)
   */
  SH.stages = [
    { n: 1, id: "desk", name: "내 자리에서 탈출", place: "영업2팀 사무실", pace: 1.35, warnPlus: 0.35, turnMul: 3, speed: 52,
      path: [[40, 585], [250, 585], [250, 500], [110, 500], [110, 420], [320, 420]], boss: [190, 250], cover: [[0.42, 0.5]],
      props: ["myDesk", "desks", "plant:180,500", "door:335,390"], tut: 1 },
    { n: 2, id: "printer", name: "프린터 구역", place: "복사실 앞", pace: 1.2, warnPlus: 0.2, turnMul: 2.4, speed: 56,
      path: [[30, 590], [200, 590], [200, 500], [60, 500], [60, 420], [250, 420], [250, 360], [330, 360]], boss: [110, 230], cover: [[0.62, 0.7]],
      props: ["printer:150,470", "shelf", "water:300,450", "door:335,330"], special: "printer" },
    { n: 3, id: "park", name: "옆자리 박대리", place: "영업2팀 통로", pace: 1.2, warnPlus: 0.15, turnMul: 2, speed: 64,
      path: [[30, 570], [320, 570], [320, 430], [200, 430], [200, 360], [330, 360]], boss: [90, 240], cover: [[0.78, 0.86]],
      props: ["desks", "parkDesk:250,520", "plant:160,400", "door:335,330"], special: "park" },
    { n: 4, id: "pantry", name: "탕비실", place: "탕비실", pace: 1.0, warnPlus: 0.1, speed: 66,
      path: [[30, 590], [170, 590], [170, 480], [60, 480], [60, 380], [320, 380]], boss: [270, 240], cover: [[0.42, 0.5]],
      props: ["fridge:300,520", "microwave:220,470", "water:100,440", "table:250,560", "door:330,350"], special: "microwave" },
    { n: 5, id: "meeting", name: "회의실 유리벽", place: "회의실 복도", pace: 1.0, warnPlus: 0.05, speed: 66,
      path: [[30, 590], [330, 590], [330, 470], [40, 470], [40, 370], [330, 370]], boss: [180, 230], cover: [[0.33, 0.37], [0.88, 0.94]],
      props: ["glassRoom:60,505,240,60", "plant:330,430", "door:335,340"], special: "snitch" },
    { n: 6, id: "robot", name: "로봇청소기", place: "오픈 오피스", pace: 0.92, warnPlus: 0, speed: 66,
      path: [[30, 590], [320, 590], [320, 480], [40, 480], [40, 380], [330, 380]], boss: [200, 235], cover: [[0.52, 0.58]],
      props: ["desks", "plant:180,520", "door:335,350"], special: "robot" },
    { n: 7, id: "ceo", name: "사장님 순찰", place: "임원실 앞", pace: 1.05, warnPlus: 0, speed: 66,
      path: [[30, 590], [320, 590], [320, 470], [40, 470], [40, 370], [330, 370]], boss: [120, 235], cover: [[0.47, 0.53]],
      props: ["sofa:250,530", "plant:60,420", "trophy:290,420", "door:335,340"], special: "ceo" },
    { n: 8, id: "courier", name: "택배 왔어요", place: "사무실 입구", pace: 0.88, warnPlus: 0, speed: 68,
      path: [[30, 590], [330, 590], [330, 480], [40, 480], [40, 380], [330, 380]], boss: [230, 235], cover: [[0.18, 0.28], [0.6, 0.7]],
      props: ["boxes:110,575", "boxes:200,465", "desks", "door:335,350"], special: "courier" },
    { n: 9, id: "call", name: "부장님 전화 통화", place: "부장님 자리 앞", pace: 0.88, warnPlus: 0, speed: 66,
      path: [[30, 590], [330, 590], [330, 470], [30, 470], [30, 370], [330, 370]], boss: [180, 240], cover: [[0.3, 0.34]],
      props: ["window", "plant:120,420", "door:335,340"], special: "call" },
    { n: 10, id: "dinner", name: "회식 공지", place: "단체 채팅방 알림", pace: 0.78, warnPlus: 0, speed: 70, timer: 38,
      path: [[30, 590], [330, 590], [330, 480], [30, 480], [30, 380], [330, 380]], boss: [180, 235], cover: [[0.34, 0.4], [0.7, 0.76]],
      props: ["desks", "plant:170,525", "door:335,350"], special: "dinner" },
    { n: 11, id: "elevator", name: "엘리베이터", place: "엘리베이터 홀", pace: 0.74, warnPlus: 0, speed: 68,
      path: [[30, 590], [330, 590], [330, 470], [180, 470]], boss: [90, 300], cover: [[0.28, 0.36]],
      props: ["elevator:180,390", "plant:300,430", "bench:80,560"], special: "elevator" },
    { n: 12, id: "parking", name: "주차장", place: "지하 2층 주차장", pace: 0.8, warnPlus: 0, speed: 70,
      path: [[30, 600], [320, 600], [320, 490], [60, 490], [60, 420], [250, 420]], boss: [200, 300], cover: [[0.2, 0.3], [0.58, 0.66]],
      props: ["cars", "pillar:150,560", "pillar:240,460", "myCar:285,410"], special: "parking" },
  ];

  /* 칼퇴 모드: 5시 50분 시작 · 경계심 높음 */
  SH.kal = { pace: 0.85, fakeMinus: 0.08, start: 17 * 60 + 50 };
  SH.normalStart = 18 * 60;
})(typeof window !== "undefined" ? window : globalThis);
