/* 부장님 몰래 퇴근하기 — 화면 · 입력 · 소리 · 기록 (규칙은 engine.js) */
(function () {
  "use strict";
  const SH = window.SH;
  const E = window.SHEngine;
  const A = window.SHArt;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const TEST = /[?&]test=1/.test(location.search);
  const FASTCUT = TEST && !/[?&]slow=1/.test(location.search);
  const GAME_ID = "sneak-home";
  const URL_ = "https://www.todaygame.co.kr/games/sneak-home/";

  /* ───────── 저장 (버전 · 옛 형식 옮기기) ───────── */
  const KEY = "sneak-home";
  const VER = 1;
  function fresh() {
    return { v: VER, best: 0, clears: 0, bestTime: 0, fewestPoses: -1, kalBest: 0, streak: 0, lastWin: "", plays: 0,
      dex: { poses: {}, lines: {}, pens: {}, hidden: {}, endings: {} }, voice: true, sfx: true, daily: { date: "", tried: false, score: 0 }, name: "" };
  }
  function migrate(o) {
    if (!o || typeof o !== "object") return fresh();
    const d = Object.assign(fresh(), o);
    d.dex = Object.assign(fresh().dex, o.dex || {});
    d.daily = Object.assign(fresh().daily, o.daily || {});
    d.v = VER; // shortcut: 1판뿐이라 칸만 채움, 형식이 바뀌면 여기서 옮김
    return d;
  }
  let D;
  try {
    D = migrate(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch (_) {
    D = fresh();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(D));
    } catch (_) {}
  }

  /* ───────── 소리 (Web Audio 합성 · 사이트 음소거 + 효과음 설정) ───────── */
  let AC = null;
  const siteMuted = () => window.TodayAudio && TodayAudio.isMuted && TodayAudio.isMuted();
  function ac() {
    if (!D.sfx || siteMuted()) return null;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
      return AC;
    } catch (_) {
      return null;
    }
  }
  function tone(f, at, dur, type, vol, slide) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + (at || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function noise(at, dur, freq, vol, q) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + (at || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq || 800;
    f.Q.value = q || 1;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    s.connect(f).connect(g).connect(c.destination);
    s.start(t);
  }
  const SFX = {
    cough: () => { noise(0, 0.12, 500, 0.5, 2); noise(0.18, 0.14, 420, 0.5, 2); },
    creak: () => tone(220, 0, 0.35, "sawtooth", 0.05, 160),
    blip: () => tone(880, 0, 0.08, "triangle", 0.05),
    click: () => noise(0, 0.03, 3000, 0.4, 4),
    yawn: () => tone(320, 0, 0.6, "triangle", 0.06, -150),
    tick: () => { tone(1400, 0, 0.04, "square", 0.04); tone(1000, 0.25, 0.04, "square", 0.04); },
    step: () => noise(0, 0.025, 2400, 0.12, 6),
    printer: () => { for (let i = 0; i < 6; i++) tone(180 + (i % 2) * 40, i * 0.12, 0.1, "square", 0.04); },
    whirr: () => tone(300, 0, 0.5, "sawtooth", 0.025, 200),
    ding: () => { tone(1760, 0, 0.6, "sine", 0.1); tone(2640, 0, 0.3, "sine", 0.04); },
    beep: () => { tone(1200, 0, 0.08, "square", 0.05); tone(1200, 0.14, 0.08, "square", 0.05); },
    caught: () => { tone(900, 0, 0.5, "sine", 0.12, -700); tone(300, 0.05, 0.6, "triangle", 0.08, 500); noise(0, 0.08, 1500, 0.4, 1); },
    elev: () => { tone(1320, 0, 0.5, "sine", 0.09); tone(990, 0.3, 0.7, "sine", 0.09); },
    boing: () => { tone(180, 0, 0.45, "sine", 0.16, 520); tone(240, 0.12, 0.5, "triangle", 0.08, -120); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.1, 0.25, "triangle", 0.08)),
    fail: () => [392, 370, 349, 262].forEach((f, i) => tone(f, i * 0.22, 0.3, "sawtooth", 0.05)),
    pose: () => tone(660, 0, 0.09, "triangle", 0.05, 220),
    rare: () => [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.15, "triangle", 0.07)),
    near: () => noise(0, 0.25, 1200, 0.25, 0.7),
    steps: () => { noise(0, 0.05, 300, 0.5, 3); noise(0.45, 0.05, 300, 0.5, 3); },
    engine: () => { tone(70, 0, 0.8, "sawtooth", 0.08, 60); noise(0, 0.5, 200, 0.3, 1); },
    button: () => tone(1000, 0, 0.06, "square", 0.04),
    page: () => noise(0, 0.08, 2000, 0.2, 1),
  };
  const sfx = (k) => {
    try {
      SFX[k] && SFX[k]();
    } catch (_) {}
  };

  // 부장님 목소리 (기기 음성 · 없으면 글자만)
  let koVoice = null;
  function pickVoice() {
    try {
      const vs = speechSynthesis.getVoices();
      koVoice = vs.find((v) => /ko/i.test(v.lang)) || null;
    } catch (_) {}
  }
  if (window.speechSynthesis) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }
  function speak(text) {
    if (!D.voice || siteMuted() || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      if (koVoice) u.voice = koVoice;
      u.pitch = 0.6;
      u.rate = 0.9;
      speechSynthesis.speak(u);
    } catch (_) {}
  }
  const hush = () => {
    try {
      window.speechSynthesis && speechSynthesis.cancel();
    } catch (_) {}
  };

  /* ───────── 화면 ───────── */
  const SCREENS = ["title", "play", "caught", "ending", "result", "book"];
  function show(id) {
    for (const s of SCREENS) $(s).hidden = s !== id;
    G.screen = id;
    if (id !== "title" && history.state !== "game") history.pushState("game", "");
  }
  window.addEventListener("popstate", () => {
    if (G.screen === "play" && !G.paused && G.S && !G.S.result) {
      history.pushState("game", "");
      pause(true);
      return;
    }
    goTitle();
  });

  function syncVoiceBtn() {
    const b = $("h-voice");
    if (!b) return;
    b.classList.toggle("off", !D.voice);
    b.setAttribute("aria-pressed", D.voice ? "true" : "false");
  }
  $("h-voice").addEventListener("click", (e) => {
    e.stopPropagation();
    D.voice = !D.voice;
    save();
    syncVoiceBtn();
    if ($("set-voice")) $("set-voice").checked = D.voice;
    toast(D.voice ? "🗣 부장님 목소리 켬" : "🔇 부장님 목소리 끔");
  });
  syncVoiceBtn();

  /* ───────── 상태 ───────── */
  const G = { screen: "title", R: null, S: null, list: [], idx: 0, hold: false, paused: true, intro: false, raf: 0, last: 0, acc: 0, recent: {}, caught: null, practice: false };
  window.__SH_G = G;

  function todayBoss() {
    const R = E.newRun({ mode: "daily", date: E.today() });
    return R.boss;
  }

  /* ───────── 시작 화면 ───────── */
  function goTitle() {
    stopLoop();
    hush();
    G.S = null;
    show("title");
    const b = todayBoss();
    $("t-boss").innerHTML = `<svg viewBox="-130 -140 260 310">${A.bossFace(b, "glare")}</svg><div class="t-say">김대리, 어디 가나?</div><svg class="t-kim" viewBox="-40 -100 80 104"><g class="kim walk st-walk st-nerv">${A.kimWalk().replace(/^<g class="kim walk">/, "").replace(/<\/g>$/, "")}</g></svg>`;
    $("t-boss-name").textContent = b.name;
    $("t-boss-desc").textContent = b.plate;
    $("t-best").textContent = D.best ? `최고 ${D.best}단계${D.clears ? ` · 퇴근 ${D.clears}번` : ""}` : "처음부터 12단계";
    const dd = D.daily.date === E.today() && D.daily.tried;
    $("t-daily").textContent = dd ? `오늘 기록 ${scoreText(D.daily.score)} · 연습은 계속 가능` : "모두 같은 부장님 · 5단계";
    $("btn-kal").innerHTML = `⏰ 칼퇴 모드${D.kalBest ? ` <small>${D.kalBest}단계</small>` : ""}`;
    $("t-book").textContent = dexPct() + "%";
  }
  function scoreText(score) {
    const d = E.decodeScore(score);
    return `${d.stages}단계 · ${d.secs.toFixed(1)}초`;
  }

  /* ───────── 판 시작 ───────── */
  function startRun(mode, from) {
    hush();
    G.practice = !!from;
    const date = E.today();
    G.R = E.newRun({ mode, date, allowHidden: D.clears > 0, from: 1 });
    G.list = mode === "daily" ? E.dailyStages(date) : SH.stages.map((s) => s.n);
    G.idx = from ? Math.max(0, G.list.indexOf(from)) : 0;
    if (mode === "daily" && !G.practice) {
      G.dailyRanked = !(D.daily.date === date && D.daily.tried);
      D.daily = { date, tried: true, score: D.daily.date === date ? D.daily.score : 0 };
    } else G.dailyRanked = false;
    D.plays++;
    save();
    startStage();
  }
  function startStage() {
    const n = G.list[G.idx];
    const R = G.R;
    R.attempt = (R.attempt || 0) + 1;
    const S = E.startStage(R, n);
    G.S = S;
    G.hold = false;
    G.acc = 0;
    G.lastPose = null;
    G.tutStep = n === 1 && G.idx === 0 ? 0 : -1;
    buildScene(S);
    show("play");
    fitView();
    render();
    // 단계 소개
    $("i-num").textContent = `${G.idx + 1}/${G.list.length} · ${n}단계`;
    $("i-name").textContent = S.st.name;
    $("i-place").textContent = `${S.st.place} · ${E.fmtClock(E.clockMin(R, S))}`;
    $("i-tip").textContent = TIPS[S.st.special || "desk"];
    $("i-boss").innerHTML = G.idx === 0 ? `<b>${esc(R.boss.name)}</b><span>${esc(R.boss.plate)}</span>` : "";
    $("intro").hidden = false;
    G.paused = true;
    $("timer").hidden = S.st.special !== "dinner";
  }
  const TIPS = {
    desk: "화면을 꾹 누르면 걷고, 떼면 위장! 부장님 머리 위에 '흠흠'이 뜨면 바로 손을 떼세요.",
    printer: "프린터 불빛이 깜빡이면 곧 '드르륵!' — 소리 나면 부장님이 돌아봐요.",
    park: "박대리 근처를 오래 걸으면 눈이 동그래져요. 눈이 커지면 멈췄다 가세요.",
    microwave: "전자레인지 숫자가 줄어들면 멈추기. '띵!' 할 때 빨리 걸으면 곁눈질에 걸려요.",
    snitch: "회의실 사람이 쳐다보면 멈추세요. 계속 걸으면 손 들고 고자질!",
    robot: "로봇청소기와 부딪히면 삐삐! 로봇이 발밑에 올 때 가만히 있으면…?",
    ceo: "사장님도 순찰 중. 사장님이 부장님 옆을 지날 땐 부장님이 앞만 봐요.",
    courier: "택배 기사님이 오면 곧 이름을 불러요. 초록 상자 뒤에 숨으세요.",
    call: "통화 중엔 안전! '네네~ 들어가세요~' 하면 바로 휙 돌아봐요.",
    dinner: "회식 공지가 뜨기 전에 나가야 해요. 시간 제한 있음!",
    elevator: "버튼을 누른 뒤엔 손 떼고 기다리기. 발 동동 구르면 들켜요.",
    parking: "차에 타면 꾹 눌러 시동. 발소리가 들리면 손을 떼세요!",
  };

  /* ───────── 장면 그리기 ───────── */
  let svgBg, svgActors, svgBoss, svgKim, svgCone, svgFx, svgW;
  function pathHelper(S) {
    return { pts: S.P.pts, L: S.P.L, pointAt: (s) => E.pointAt(S.P, s) };
  }
  function buildScene(S) {
    svgBg = $("bg");
    svgActors = $("actors");
    svgCone = $("cone");
    svgFx = $("fxg");
    svgW = $("cam");
    const sc = A.scene(S.st, pathHelper(S));
    svgBg.innerHTML = sc.back;
    const [bx, by] = S.st.boss;
    // 월드: 가구 · 부장님을 앞 가장자리(y) 순서로 쌓고 김대리를 그 사이에 끼움 (앞뒤 가림)
    const items = sc.objs.concat([{ y: by, svg: `<g id="boss-g"><g transform="translate(${bx} ${by}) scale(1.15)">${A.bossDesk(S.st.id)}<g id="boss-sx">${A.bossMini(G.R.boss)}</g></g><g id="boss-say"></g></g>` }]);
    items.sort((a, b) => a.y - b.y);
    const world = $("world");
    world.innerHTML = items.map((o) => `<g class="wo">${o.svg}</g>`).join("") + `<g id="kim-g"></g>`;
    G.wNodes = [...world.children].slice(0, items.length);
    G.wYs = items.map((o) => o.y);
    G.kimIdx = -1;
    svgBoss = $("boss-g");
    svgKim = $("kim-g");
    G.bossEl = svgBoss.querySelector(".boss");
    G.bossFaceEl = svgBoss.querySelector(".b-face");
    G.bossBackEl = svgBoss.querySelector(".b-back");
    G.bossSideEl = svgBoss.querySelector(".b-side");
    G.bossState = "";
    G.bossPhone = svgBoss.querySelector(".b-phone");
    // 특수 등장인물
    let act = "";
    const sp = S.st.special;
    if (sp === "robot") act += `<g id="a-robot">${A.robot()}</g>`;
    if (sp === "park") act += `<g id="a-park" transform="translate(250 506)">${A.park()}</g>`;
    if (sp === "ceo") act += `<g id="a-ceo">${A.ceo()}</g><path id="cone2" d=""/>`;
    if (sp === "courier") act += `<g id="a-courier" transform="translate(330 360)" opacity="0">${A.courier()}</g>`;
    if (sp === "snitch") act += [0, 1, 2, 3].map((i) => `<g class="sn" id="sn${i}" transform="translate(${90 + i * 50} 476) scale(.75)">${A.person(["#c86", "#69c", "#9a6", "#d77"][i], "#333")}<g class="sn-hand" opacity="0">${A.limb("M10 -40 L16 -70", "#c86", 5)}</g><text class="sn-ex" x="-4" y="-76" font-size="16" font-weight="900" fill="#e0483d" opacity="0">!</text></g>`).join("");
    if (sp === "parking") act += `<g id="a-pboss" opacity="0" transform="translate(245 420)">${A.bossStand(0, 0, 1)}</g>`;
    act += `<g id="a-cart" opacity="0">${A.cart()}</g><g id="a-block" opacity="0">${A.scene ? "" : ""}<rect x="-18" y="-34" width="36" height="34" fill="#c89b62" stroke="#2a2320" stroke-width="2.6"/></g><g id="a-buddy" opacity="0">${A.buddy()}</g>`;
    svgActors.innerHTML = act;
    svgKim.innerHTML = `<g id="kim-pos"><g id="kim-flip"><g id="kim-art">${A.kimWalk()}</g></g></g>`;
    G.kimSt = "";
    G.stopT = 0;
    G.wasMoving = false;
    camReset(S);
    G.kimArt = $("kim-art");
    G.kimMode = "walk";
    G.kimPos = $("kim-pos");
    G.kimFlip = $("kim-flip");
    svgFx.innerHTML = "";
    $("field").querySelectorAll(".say").forEach((b) => b.remove());
    $("toast").className = "toast";
    $("field").classList.remove("moving", "freeze", "watching", "warning");
    $("cue").className = "cue";
    $("pose-tag").className = "pose-tag";
    $("tut").hidden = G.tutStep < 0;
    if (G.tutStep === 0) $("tut").textContent = "화면을 꾹 눌러 보세요. 김대리가 살금살금 걸어요.";
    $("hold-hint").hidden = G.idx !== 0;
  }

  // 화면 비율에 맞춰 장면 아래쪽(길)을 꽉 채우고, 남는 높이는 위(벽)로
  function fitView() {
    const r = $("field").getBoundingClientRect();
    if (!r.width) return;
    const h = Math.max(470, Math.min(640, (360 * r.height) / r.width));
    G.vbH = h;
    $("svg").setAttribute("viewBox", `0 ${640 - h} 360 ${h}`);
    $("svg").setAttribute("preserveAspectRatio", "xMidYMax meet");
  }
  window.addEventListener("resize", fitView);

  /* 카메라: 김대리를 부드럽게 따라가되 부장님 쪽을 조금 더 보여 줌 · 걸리면 부장님 얼굴로 확 · 통과하면 문 쪽으로 */
  const CAMZ = 1.07;
  function camGoal() {
    const S = G.S;
    const [bx, by] = S.st.boss;
    const me = E.pointAt(S.P, S.s);
    if (G.camMode === "caught") return { x: bx, y: by - 66, z: 2.7, free: 1 };
    if (G.camMode === "exit") {
      const end = S.P.pts[S.P.pts.length - 1];
      return { x: end[0], y: end[1] - 50, z: 1.35 };
    }
    const end = S.P.pts[S.P.pts.length - 1];
    // 부장님 머리(by-120)부터 김대리 발(me.y+40)까지 늘 한 화면에 — 짧은 화면이면 덜 당김
    const top = by - 120, bot = me.y + 40;
    const z = Math.max(1, Math.min(CAMZ, (G.vbH || 560) / (bot - top)));
    return { x: me.x * 0.5 + bx * 0.25 + end[0] * 0.25, y: (top + bot) / 2, z };
  }
  function camStep(k) {
    if (!G.S || !G.cam) return;
    const g = camGoal();
    const c = G.cam;
    c.x += (g.x - c.x) * k;
    c.y += (g.y - c.y) * k;
    c.z += (g.z - c.z) * k;
    const h = G.vbH || 560;
    const top = 640 - h;
    let x = c.x, y = c.y;
    if (!g.free) {
      const hw = 180 / c.z, hh = h / 2 / c.z;
      x = Math.max(hw, Math.min(360 - hw, x));
      y = Math.max(top + hh - 30, Math.min(640 - hh, y));
    }
    $("cam").setAttribute("transform", `translate(${(180 - c.z * x).toFixed(2)} ${(top + h / 2 - c.z * y).toFixed(2)}) scale(${c.z.toFixed(4)})`);
  }
  function camReset() {
    G.camMode = "play";
    G.cam = { x: 180, y: 420, z: CAMZ };
    const g = camGoal();
    Object.assign(G.cam, { x: g.x, y: g.y });
    camStep(1);
  }

  /* 하늘 · 밤 (시계에 맞춰) */
  function skyFor(min) {
    const k = Math.max(0, Math.min(1, (min - 17 * 60 - 50) / 70));
    const mix = (a, b, t) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(a.substr(i + 1, 2), 16) * (1 - t) + parseInt(b.substr(i + 1, 2), 16) * t).toString(16).padStart(2, "0")).join("");
    const top = k < 0.5 ? mix("#8fc8ff", "#ff9a5a", k * 2) : mix("#ff9a5a", "#1c2350", (k - 0.5) * 2);
    const bot = k < 0.5 ? mix("#dff1ff", "#ffd38a", k * 2) : mix("#ffd38a", "#4a3a70", (k - 0.5) * 2);
    return { top, bot, night: Math.max(0, (k - 0.45) * 0.6) };
  }

  function render() {
    const S = G.S;
    if (!S) return;
    const R = G.R;
    // 김대리
    const me = E.pointAt(S.P, S.s);
    G.kimPos.setAttribute("transform", `translate(${me.x.toFixed(1)} ${me.y.toFixed(1)}) scale(1.05)`);
    G.kimFlip.setAttribute("transform", `scale(${me.dir < 0 ? -1 : 1} 1)`);
    // 앞뒤: 김대리 발보다 앞(y 큼)에 있는 첫 물건 바로 앞에 끼움
    let ki = G.wYs.findIndex((y) => y > me.y);
    if (ki < 0) ki = G.wYs.length;
    if (ki !== G.kimIdx) {
      G.kimIdx = ki;
      $("world").insertBefore(svgKim, G.wNodes[ki] || null);
    }
    const wantPose = S.pose ? "p:" + S.pose.id : "walk";
    if (wantPose !== G.kimMode) {
      G.kimMode = wantPose;
      G.kimArt.innerHTML = S.pose ? A.kimPose(S.pose.id) : A.kimWalk();
      G.kimSt = "";
    }
    // 김대리 상태 → 움직임 클래스
    if (G.wasMoving && !S.moving) G.stopT = performance.now();
    G.wasMoving = S.moving;
    const danger = S.watchers.some((x) => x.state === "turn" || x.state === "watch");
    const warn = S.watchers.some((x) => x.state === "warn");
    let st = S.result ? (S.result.ok ? "st-joy" : "st-fear") : S.moving ? (S.speedF > E.FAST ? "st-walk st-run" : "st-walk") : performance.now() - G.stopT < 260 ? "st-stop" : "st-idle";
    if (!S.result && (warn || danger)) st += danger ? " st-hold st-nerv" : " st-nerv";
    else if (!S.result && !S.moving && !S.pose && Math.floor(S.t / 2.6) % 3 === 2) st += " st-look";
    if (st !== G.kimSt) {
      G.kimSt = st;
      const k = G.kimArt.firstElementChild;
      if (k) k.setAttribute("class", (S.pose ? "kim pose p-" + S.pose.id : "kim walk") + " " + st);
    }
    $("field").classList.toggle("moving", S.moving);
    // 부장님
    const w = S.boss;
    const f = w.face;
    // 뒷모습 → 옆얼굴 → 앞모습
    const lay = S.result && !S.result.ok && G.camMode === "caught" ? 2 : f < 0.3 ? 0 : f < 0.72 ? 1 : 2;
    G.bossBackEl.setAttribute("opacity", lay === 0 ? 1 : 0);
    G.bossSideEl.setAttribute("opacity", lay === 1 ? 1 : 0);
    G.bossFaceEl.setAttribute("opacity", lay === 2 ? 1 : 0);
    const sx = 1 - 0.12 * Math.sin(Math.PI * Math.min(1, f));
    $("boss-sx").setAttribute("transform", `scale(${sx.toFixed(3)} 1)`);
    let bst = S.result && !S.result.ok ? (G.camMode === "caught" ? "bs-shock" : "bs-watch") : w.state === "warn" ? "bs-warn" : w.state === "turn" ? "bs-turn" : w.state === "watch" ? "bs-watch" : w.state === "back" ? "bs-back" : R.boss.id === "sleepy" ? "bs-work bs-sleep" : "bs-work";
    if (w.peek && w.state !== "work") bst += " bs-phone";
    if (bst !== G.bossState) {
      G.bossState = bst;
      G.bossEl.classList.remove("bs-work", "bs-warn", "bs-turn", "bs-watch", "bs-back", "bs-sleep", "bs-phone", "bs-shock");
      G.bossEl.classList.add(...bst.split(" "));
    }
    if (G.bossPhone) G.bossPhone.setAttribute("opacity", w.peek && w.state !== "work" ? 1 : 0);
    G.bossEl.classList.toggle("away", S.away > 0);
    svgBoss.style.opacity = S.away > 0 ? 0.15 : 1;
    // 시야
    drawCone(svgCone, w, S.st.boss[0], S.st.boss[1] - 56, w.type.cone);
    if (S.ceo) {
      const c = S.ceo;
      const ce = $("a-ceo");
      ce.setAttribute("transform", `translate(${c.x.toFixed(1)} 306)`);
      drawCone($("cone2"), c, c.x, 250, 50);
    }
    const fld = $("field");
    const watching = S.watchers.some((x) => x.state === "watch" || (x.state === "turn" && x.face > 0.4));
    fld.classList.toggle("watching", watching && S.blackout <= 0);
    fld.classList.toggle("warning", S.watchers.some((x) => x.state === "warn"));
    const eyeSt = watching && S.blackout <= 0 ? "danger" : fld.classList.contains("warning") ? "warn" : S.away > 0 || S.blackout > 0 ? "away" : "safe";
    if (eyeSt !== G.eyeSt) {
      G.eyeSt = eyeSt;
      $("h-eye").className = "eye " + eyeSt;
      $("h-eye").querySelector("b").textContent = { safe: "안전", warn: "주의!", danger: "보는 중", away: "자리 비움" }[eyeSt];
    }
    // 특수 물건
    const sp = S.sp;
    switch (S.st.special) {
      case "robot": {
        const p = E.pointAt(S.P, sp.p * S.P.L);
        $("a-robot").setAttribute("transform", `translate(${p.x.toFixed(1)} ${(p.y + 6).toFixed(1)})`);
        break;
      }
      case "park":
        $("a-park").querySelector(".park-eyes").setAttribute("opacity", sp.eyes ? 1 : 0);
        break;
      case "printer": {
        const pr = svgW.querySelector(".printer");
        if (pr) {
          pr.classList.toggle("blink", sp.state === "blink");
          pr.classList.toggle("print", sp.state === "print");
        }
        break;
      }
      case "microwave": {
        const t = svgW.querySelector(".mnum");
        if (t) t.textContent = sp.t < 3.5 ? Math.ceil(sp.t) : "";
        const mw = svgW.querySelector(".micro");
        if (mw) mw.classList.toggle("on", sp.t < 3.5);
        break;
      }
      case "snitch":
        for (let i = 0; i < 4; i++) {
          const g = $("sn" + i);
          const on = i === sp.who;
          g.querySelector(".sn-ex").setAttribute("opacity", on && sp.state === "look" ? 1 : 0);
          g.querySelector(".sn-hand").setAttribute("opacity", on && sp.state === "hand" ? 1 : 0);
        }
        break;
      case "courier":
        $("a-courier").setAttribute("opacity", sp.state === "in" || sp.state === "shout" ? 1 : 0);
        break;
      case "dinner":
        $("timer").textContent = `회식 공지까지 ${Math.max(0, Math.ceil(sp.t))}초`;
        $("timer").classList.toggle("hot", sp.t < 8);
        break;
      case "elevator": {
        const fl = svgW.querySelector(".efl");
        if (fl) fl.textContent = S.phase === "wait" ? Math.max(1, sp.need - sp.floor + 1) : sp.need;
        break;
      }
      case "parking": {
        const pb = $("a-pboss");
        pb.setAttribute("opacity", sp.state === "window" ? 1 : sp.state === "steps" ? 0.35 : 0);
        const ex = svgW.querySelector(".exhaust");
        if (ex) ex.setAttribute("opacity", S.phase === "crank" && S.holding ? 1 : 0);
        break;
      }
    }
    const cart = $("a-cart");
    if (S.cart) {
      const p = E.pointAt(S.P, S.cart.p * S.P.L);
      cart.setAttribute("opacity", 1);
      cart.setAttribute("transform", `translate(${(p.x - 10).toFixed(1)} ${(p.y + 8).toFixed(1)})`);
    } else cart.setAttribute("opacity", 0);
    const blk = $("a-block");
    if (S.blockAt >= 0) {
      const p = E.pointAt(S.P, S.blockAt * S.P.L + 14);
      blk.setAttribute("opacity", 1);
      blk.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    } else blk.setAttribute("opacity", 0);
    const bd = $("a-buddy");
    bd.setAttribute("opacity", S.decoy > 0 ? 1 : 0);
    if (S.decoy > 0) bd.setAttribute("transform", `translate(${(330 - S.decoy * 60).toFixed(0)} 300)`);
    $("dark").style.opacity = S.blackout > 0 ? 0.82 : 0;
    // 시계 · 하늘
    const min = E.clockMin(R, S);
    $("h-clock").textContent = E.fmtClock(min).replace("오후 ", "").replace("시 ", ":").replace("분", "");
    const sky = skyFor(min);
    const s0 = svgW.querySelector(".sky0");
    if (s0) {
      s0.setAttribute("stop-color", sky.top);
      svgW.querySelector(".sky1").setAttribute("stop-color", sky.bot);
    }
    $("night").style.opacity = sky.night;
    const hh = svgW.querySelector(".wc-h");
    if (hh) {
      hh.setAttribute("transform", `rotate(${(((min / 60) % 12) * 30).toFixed(1)})`);
      svgW.querySelector(".wc-m").setAttribute("transform", `rotate(${((min % 60) * 6).toFixed(1)})`);
    }
    // 진행
    const pr = (G.idx + E.prog(S)) / G.list.length;
    $("h-prog").style.width = (pr * 100).toFixed(1) + "%";
    $("h-stage").textContent = `${S.n}단계`;
    const sp2 = E.prog(S);
    $("h-dist").style.width = (sp2 * 100).toFixed(1) + "%";
    $("h-distt").textContent = Math.max(0, Math.round((1 - sp2) * S.P.L / 12)) + "m 남음";
    const mv = S.result ? "" : S.moving ? (S.speedF > E.FAST ? "🏃 종종걸음" : "🚶 살금살금") : S.pose ? "🌿 위장 중" : "✋ 멈춤";
    if (mv && mv !== G.mvTxt) $("h-move").textContent = G.mvTxt = mv;
    camStep(0.09);
    $("h-name").textContent = S.st.name;
  }
  function drawCone(el, w, x, y, cone) {
    if (!el) return;
    const show = w.state === "turn" || w.state === "watch" || w.state === "warn";
    if (!show) return el.setAttribute("d", "");
    const half = ((cone || 60) / 2) * (Math.PI / 180);
    const L = 560;
    const k = w.state === "warn" ? 0.25 : Math.max(0.2, w.face);
    const h = half * k;
    const x1 = x + Math.sin(-h) * L;
    const x2 = x + Math.sin(h) * L;
    const y2 = y + Math.cos(h) * L;
    el.setAttribute("d", `M${x} ${y} L${x1.toFixed(1)} ${y2.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`);
    el.setAttribute("class", w.state === "warn" ? "c-warn" : w.peek ? "c-peek" : "c-watch");
    el.style.opacity = w.state === "warn" ? 0.5 : w.state === "turn" ? w.face : 1;
  }

  /* 말풍선 (장면 좌표 → 화면) */
  function bubbleAt(x, y, text, cls) {
    const svg = $("svg");
    const m = $("cam").getScreenCTM();
    const fr = $("field").getBoundingClientRect();
    if (!m) return;
    const pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const p = pt.matrixTransform(m);
    const b = document.createElement("div");
    b.className = "say " + (cls || "");
    b.textContent = text;
    b.style.left = Math.max(70, Math.min(fr.width - 70, p.x - fr.left)) + "px";
    b.style.top = Math.max(40, p.y - fr.top) + "px";
    $("field").appendChild(b);
    setTimeout(() => b.remove(), 1700);
  }
  function toast(text, good) {
    const t = $("toast");
    t.textContent = text;
    t.className = "toast on " + (good === 1 ? "good" : good === 0 ? "bad" : "");
    clearTimeout(toast.tm);
    toast.tm = setTimeout(() => (t.className = "toast"), 2200);
  }

  /* ───────── 진행 ───────── */
  const STEP = 1 / 60;
  function loop(ts) {
    G.raf = requestAnimationFrame(loop);
    if (!G.last) G.last = ts;
    let dt = Math.min(0.1, (ts - G.last) / 1000);
    G.last = ts;
    if (G.paused || !G.S || G.S.result) {
      if (G.S && G.camMode !== "play") camStep(1 - Math.exp(-dt * 7));
      return;
    }
    G.acc += dt;
    let n = 0;
    while (G.acc >= STEP && n++ < 8) {
      E.step(G.S, STEP, G.hold);
      G.acc -= STEP;
      handleFx();
      if (G.S.result) break;
    }
    render();
    if (G.S.result) onResult();
  }
  function startLoop() {
    cancelAnimationFrame(G.raf);
    G.last = 0;
    G.raf = requestAnimationFrame(loop);
  }
  function stopLoop() {
    cancelAnimationFrame(G.raf);
    G.raf = 0;
    G.paused = true;
  }

  let stepTick = 0;
  function handleFx() {
    const S = G.S;
    if (S.moving && (stepTick += STEP) > 0.32) {
      stepTick = 0;
      sfx("step");
    }
    for (const f of S.fx.splice(0)) {
      switch (f.k) {
        case "cue": {
          const c = SH.cues[f.cue];
          sfx(c ? c.sfx || "blip" : "blip");
          const [bx, by] = S.st.boss;
          const who = f.w;
          let x = bx, y = by - 90;
          if (who === "ceo" && S.ceo) (x = S.ceo.x), (y = 230);
          if (who === "park") (x = 250), (y = 440);
          if (who === "printer") (x = 150), (y = 420);
          if (who === "micro") (x = 220), (y = 440);
          if (who === "snitch") (x = 150), (y = 420);
          if (who === "courier") (x = 300), (y = 300);
          if (who === "park2") (x = 245), (y = 340);
          bubbleAt(x, y, f.text, "cue-" + (f.cue || "") + (f.peek ? " peek" : ""));
          if (who === "boss") {
            G.bossEl.classList.remove(...[...G.bossEl.classList].filter((k) => k.startsWith("cue-")));
            void G.bossEl.getBBox;
            G.bossEl.classList.add("cue-" + f.cue);
            setTimeout(() => G.bossEl && G.bossEl.classList.remove("cue-" + f.cue), 900);
          }
          if (G.tutStep === 1) tut(2, "지금! 손을 떼세요 → 김대리가 알아서 위장해요");
          break;
        }
        case "turn":
          sfx("creak");
          break;
        case "fake":
          bubbleAt(S.st.boss[0], S.st.boss[1] - 90, "(…다시 일함)", "fake");
          break;
        case "pose": {
          const p = SH.poses.find((x) => x.id === f.id);
          if (!D.dex.poses[f.id]) {
            D.dex.poses[f.id] = 1;
            save();
            if (p) toast(`새 위장 발견! ${p.name}${p.rare ? " ✨희귀" : ""}`, 1);
          }
          sfx(f.rare ? "rare" : "pose");
          const tag = $("pose-tag");
          tag.textContent = p ? p.name : "";
          tag.className = "pose-tag on" + (f.rare ? " rare" : "");
          if (G.tutStep === 2) tut(3, "위장 성공! 부장님이 다시 일하면 꾹 눌러 출발");
          break;
        }
        case "unpose":
          $("pose-tag").className = "pose-tag";
          if (G.tutStep === 0) tut(1, "좋아요! 부장님 머리 위에 '흠흠'이 뜨는지 지켜보세요");
          if (G.tutStep === 3) tut(4, "초록 길은 가려지는 곳 — 거기선 안 보여요. 문까지 가면 통과!");
          break;
        case "phew":
          break;
        case "near":
          sfx("near");
          toast("휴… 걸릴 뻔!", 1);
          break;
        case "event":
          toast(f.text, f.good);
          if (f.id === "blackout") sfx("click");
          break;
        case "hidden":
          if (!D.dex.hidden[f.id]) {
            D.dex.hidden[f.id] = 1;
            save();
            const h = SH.hidden.find((x) => x.id === f.id);
            if (h) toast(`🔓 히든: ${h.name}`, 1);
          }
          break;
        case "ride":
          toast("로봇청소기 탑승! 🤖", 1);
          break;
        case "say": {
          const me = E.pointAt(S.P, S.s);
          let x = me.x, y = me.y - 80;
          if (f.who === "boss") (x = S.st.boss[0]), (y = S.st.boss[1] - 90);
          if (f.who === "park") (x = 250), (y = 440);
          if (f.who === "micro") (x = 220), (y = 440);
          if (f.who === "snitch") (x = 150), (y = 420);
          if (f.who === "courier") (x = 300), (y = 300);
          if (f.who === "chat") (x = 180), (y = 190);
          if (f.who === "robot" && S.st.special === "robot") {
            const p = E.pointAt(S.P, S.sp.p * S.P.L);
            (x = p.x), (y = p.y - 30);
          }
          bubbleAt(x, y, f.text, f.loud ? "loud" : "");
          break;
        }
        case "sfx":
          sfx(f.s);
          break;
        case "floor":
          sfx("button");
          break;
      }
    }
  }
  function tut(step, text) {
    G.tutStep = step;
    $("tut").textContent = text;
    $("tut").hidden = false;
    if (step === 4) setTimeout(() => ($("tut").hidden = true), 4000);
  }

  /* ───────── 단계 끝 ───────── */
  function onResult() {
    const S = G.S;
    const R = G.R;
    G.paused = true;
    G.hold = false;
    E.finishStage(R, S);
    if (S.result.ok) {
      G.camMode = "exit";
      render();
      if (!G.practice && R.mode === "normal") D.best = Math.max(D.best, S.n);
      if (!G.practice && R.mode === "kal") D.kalBest = Math.max(D.kalBest, S.n);
      save();
      if (S.result.ending || G.idx >= G.list.length - 1) return runClear(S);
      sfx("win");
      toast(`${S.n}단계 통과! ✅`, 1);
      setTimeout(() => {
        if (G.S !== S) return;
        G.idx++;
        startStage();
      }, 900);
      return;
    }
    caughtSeq(S);
  }

  /* 걸렸다! 만화 컷 */
  function caughtSeq(S) {
    const R = G.R;
    $("field").classList.add("freeze");
    sfx("caught");
    const sc = E.caughtScene(R, S, G.recent);
    G.recent[sc.line.id] = 1;
    G.recent[sc.penalty.id] = 1;
    const keys = Object.keys(G.recent);
    if (keys.length > 24) delete G.recent[keys[0]];
    D.dex.lines[sc.line.id] = 1;
    D.dex.pens[sc.penalty.id] = 1;
    save();
    G.caught = sc;
    if (G.R.mode === "daily" && G.dailyRanked) saveDaily();
    // 그 자리에서 멈춤 → 카메라가 부장님 얼굴로 확 (그 다음 만화 컷)
    G.camMode = "caught";
    $("toast").className = "toast";
    $("tut").hidden = true;
    $("pose-tag").className = "pose-tag";
    render();
    const v = caughtVariant(sc.reason, S);
    G.caughtV = v;
    const V = VARIANTS[v];
    const face = (mood) => `<svg viewBox="-130 -140 260 310">${A.bossFace(R.boss, mood)}</svg>`;
    const cut = (id) => ["c-zoom", "c-say", "c-kim", "c-pen"].forEach((k) => ($(k).hidden = k !== id));
    const steps = [
      () => {
        show("caught");
        cut("c-zoom");
        $("c-face").innerHTML = V.clones ? [0, 1, 2, 3, 4].map((i) => `<div class="clone k${i}">${face(V.mood)}</div>`).join("") : face(V.mood);
        $("c-fx").innerHTML = V.fx ? V.fx() : "";
        $("ttiyong").textContent = "띠용!!";
        if (V.word) $("c-fx").insertAdjacentHTML("beforeend", `<b class="c-word">${V.word}</b>`);
        $("caught").className = "screen comic shake v-" + v;
        sfx("boing");
      },
      () => {
        cut("c-say");
        $("c-face2").innerHTML = face(V.say || (Math.random() < 0.5 ? "grin" : "angry"));
        typeLine($("c-line"), sc.line.text);
        speak(sc.line.text);
        $("caught").className = "screen comic v-" + v;
      },
      () => {
        cut("c-kim");
        $("c-kimface").innerHTML = `<svg viewBox="-44 -96 88 100"><g class="kim walk st-fear big">${A.kimLegs()}<g class="k-up">${A.kimTorso()}${A.limb("M-11 -40 Q-22 -50 -16 -64", A.SUIT)}${A.limb("M11 -40 Q22 -50 16 -64", A.SUIT)}${A.kimHead("shock")}</g></g></svg>`;
        $("c-why").textContent = sc.reasonText;
      },
      () => {
        cut("c-pen");
        $("c-pen-art").innerHTML = A.penalty(sc.penalty.id);
        $("c-pen-name").textContent = sc.penalty.name;
        $("c-pen-sub").textContent = sc.penalty.sub;
        sfx("fail");
      },
      () => showResult(false),
    ];
    runSteps(steps, [1000, 2400, 1300, 2600, 2600], "c-skip", 720);
  }
  /* 발각 연출 11가지 — 걸린 이유에 맞춰 고름 */
  const VARIANTS = {
    cover: { mood: "shock" },
    reflect: { mood: "reflect", word: "번쩍!", say: "smirk" },
    laser: { mood: "laser", word: "삐빅!!", fx: () => `<i class="beam b1"></i><i class="beam b2"></i>` },
    slowfast: { mood: "glare", word: "휙!!", say: "smirk" },
    clones: { mood: "shock", clones: 1, word: "띠용띠용!!" },
    popout: { mood: "grin", word: "짠!" },
    behind: { mood: "smirk", word: "…김대리?", fx: () => `<div class="fx-kim">${`<svg viewBox="-44 -96 88 100"><g class="kim walk st-fear">${A.kimLegs()}<g class="k-up">${A.kimTorso()}${A.kimHead("shock")}</g></g></svg>`}</div>` },
    phonecam: { mood: "grin", word: "찰칵!", fx: () => `<div class="fx-phone"><i></i><b>REC ●</b></div>` },
    waiting: { mood: "smile", word: "퇴근하나?", say: "smirk", fx: () => `<div class="fx-exit">EXIT</div>` },
    sneeze: { mood: "shock", word: "에취!!", fx: () => `<div class="fx-sneeze">에~ 에~</div>` },
    bag: { mood: "squint", word: "달랑달랑…", say: "smirk", fx: () => `<div class="fx-bag">👜</div>` },
  };
  function caughtVariant(reason, S) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const m = { camera: "phonecam", ceo: "behind", phoneEnd: "slowfast", parking: "waiting", sneeze: "sneeze", dinner: "clones", microwave: "reflect", snitch: "popout", park: "popout", zipper: "bag", courier: "behind" };
    if (m[reason]) return m[reason];
    if (reason === "eye") return !S.moving ? "bag" : pick(["cover", "reflect", "laser", "slowfast", "clones", "popout", "behind"]);
    return pick(["cover", "laser", "popout", "sneeze"].filter((x) => x !== "sneeze" || reason === "alarm"));
  }
  // 컷 넘기기 (자동 + 누르면 바로)
  function runSteps(steps, waits, skipId, first) {
    let i = 0;
    let tm = 0;
    const next = () => {
      clearTimeout(tm);
      if (i >= steps.length) return;
      const f = steps[i];
      const w = waits[i];
      i++;
      f();
      sfx("page");
      if (i < steps.length) tm = setTimeout(next, FASTCUT ? 30 : w);
    };
    G.nextCut = next;
    $(skipId).onclick = next;
    setTimeout(next, FASTCUT ? 10 : first || 380);
  }
  function typeLine(el, text) {
    el.textContent = "";
    let k = 0;
    clearInterval(typeLine.iv);
    typeLine.iv = setInterval(() => {
      el.textContent = text.slice(0, ++k);
      if (k >= text.length) clearInterval(typeLine.iv);
    }, 38);
  }

  /* 다 깼다 → 엔딩 */
  function runClear(S) {
    const R = G.R;
    const end = E.endingFor(R, S);
    D.dex.endings[end] = 1;
    if (!G.practice) {
      if (R.mode === "normal") {
        D.clears++;
        D.best = 12;
        if (!D.bestTime || R.totalT < D.bestTime) D.bestTime = R.totalT;
        if (D.fewestPoses < 0 || R.poses < D.fewestPoses) D.fewestPoses = R.poses;
      }
      winStreak();
      if (R.mode === "daily" && G.dailyRanked) saveDaily();
    }
    save();
    sfx("win");
    show("ending");
    const strip = $("e-strip");
    const panels = end === "normal" ? ["subway", "phone", "freeze"] : [end];
    const caps = { subway: "퇴근 성공! 지하철에서 치킨 생각 중…", phone: "띠링♪", freeze: "…", bossFirst: "히든 엔딩: 부장님이 먼저 퇴근", ceoRide: "히든 엔딩: 사장님과 함께 퇴근", elevator: "히든 엔딩: 엘리베이터의 부장님" };
    const steps = panels.map((p, i) => () => {
      strip.innerHTML = `<div class="e-cap">${caps[p]}</div>${A.ending(p)}`;
      if (p === "phone") speak("내일 아침 아홉시 회의.");
      if (i === 0 && end !== "normal") toast("🔓 히든 엔딩!", 1);
    });
    steps.push(() => showResult(true, end));
    runSteps(steps, panels.map(() => 2200).concat([0]), "e-skip");
  }
  function winStreak() {
    const t = E.today();
    if (D.lastWin === t) return;
    const y = new Date(Date.now() + 9 * 3600e3 - 86400e3).toISOString().slice(0, 10);
    D.streak = D.lastWin === y ? D.streak + 1 : 1;
    D.lastWin = t;
  }
  function saveDaily() {
    const sc = E.rankScore(G.R);
    if (sc > D.daily.score) D.daily.score = sc;
    save();
  }

  /* ───────── 결과 카드 ───────── */
  function stats(ok, end) {
    const R = G.R;
    const S = G.S;
    const total = G.list.length;
    const prog = ok ? 1 : (G.idx + E.prog(S)) / total;
    const min = E.clockMin(R, null);
    const bar = G.list.map((n, i) => (i < G.idx || ok ? "🟩" : i === G.idx ? "🟥" : "⬜")).join("");
    return { R, S, ok, end, total, prog, min, bar, cleared: ok ? total : G.idx };
  }
  function showResult(ok, end) {
    hush();
    const st = stats(ok, end);
    G.lastStats = st;
    const R = st.R;
    const sc = G.caught;
    const head = ok ? `${E.fmtClock(st.min)} 퇴근!` : `“${sc.line.text}”`;
    $("rcard").className = "rcard " + (ok ? "win" : "lose");
    $("rcard").innerHTML = `
      <div class="rc-band">${R.mode === "daily" ? "오늘의 퇴근 · " + E.today().slice(5).replace("-", "/") : R.mode === "kal" ? "칼퇴 모드" : "부장님 몰래 퇴근하기"}</div>
      <div class="rc-res">${ok ? "퇴근 성공 🏃" : "퇴근 실패 😱"}</div>
      ${ok
        ? `<div class="rc-hero"><svg viewBox="-50 -104 100 108"><g class="kim walk st-joy">${A.kimLegs()}<g class="k-body"><g class="k-up">${A.kimTorso()}${A.limb("M-11 -40 L-20 -74", A.SUIT)}${A.limb("M11 -40 L20 -74", A.SUIT)}<g class="k-bag" transform="translate(6 -54)"><rect x="10" y="-30" width="18" height="14" rx="3" fill="#a86b3c" stroke="#3b2a22" stroke-width="1.8"/></g>${A.kimHead("joy")}</g></g></g></svg><div class="rc-face sm"><svg viewBox="-130 -140 260 310">${A.bossFace(R.boss, "smile")}</svg></div></div>`
        : `<div class="rc-cut">${A.penalty(sc.penalty.id)}<div class="rc-face sm"><svg viewBox="-130 -140 260 310">${A.bossFace(R.boss, "angry")}</svg></div></div>`}
      <div class="rc-head">${esc(head)}</div>
      ${ok ? `<div class="rc-sub">${esc((SH.endings.find((e) => e.id === end) || {}).name || "")}</div>` : `<div class="rc-sub">사유: ${esc(sc.reasonText)}<br>벌칙: <b>${esc(sc.penalty.name)}</b></div>`}
      <div class="rc-bar">${st.bar}</div>
      <ul class="rc-stats"><li><em>퇴근 진행률</em><b>${Math.round(st.prog * 100)}%</b></li><li><em>위장</em><b>${R.poses}번</b></li><li><em>걸릴 뻔</em><b>${R.near}번</b></li><li><em>시각</em><b>${E.fmtClock(st.min).replace("오후 ", "")}</b></li></ul>
      <div class="rc-boss">${esc(R.boss.name)}${G.practice ? " · 연습" : ""}</div>`;
    $("r-cont").hidden = ok || R.mode === "daily";
    $("result").classList.toggle("win", ok);
    $("result").classList.toggle("lose", !ok);
    $("r-again").textContent = ok ? "한 판 더! 🏃" : "다시 도전! 💪";
    show("result");
    $("result").querySelector(".r-scroll").scrollTop = 0;
    setupRank(st);
  }
  function shareText() {
    const st = G.lastStats;
    const R = st.R;
    const t = E.fmtClock(st.min);
    const head = R.mode === "daily" ? "오늘의 퇴근 🏃" : "부장님 몰래 퇴근하기 🏃";
    const lines = [
      `${head} ${st.ok ? "성공!" : "실패…"} ${st.ok ? t + " 퇴근" : `${st.S.n}단계에서 걸림`}`,
      `위장 ${R.poses}번 / 걸릴 뻔 ${R.near}번`,
      `퇴근 진행률 ${Math.round(st.prog * 100)}%`,
      st.bar,
      st.ok ? `너는 오늘 퇴근했냐? 나는 ${t.replace("오후 ", "")}!` : `벌칙: ${G.caught.penalty.name}`,
    ];
    return lines.join("\n");
  }

  // 세로 카드 이미지 (글자 줄바꿈 · 잘리지 않게)
  async function cardCanvas() {
    const st = G.lastStats;
    const R = st.R;
    const Wc = 1080, Hc = 1350;
    const cv = document.createElement("canvas");
    cv.width = Wc;
    cv.height = Hc;
    const c = cv.getContext("2d");
    const font = (w, s) => `${w} ${s}px Jua, "Noto Sans KR", sans-serif`;
    try {
      await document.fonts.load(font(400, 40));
    } catch (_) {}
    const g = c.createLinearGradient(0, 0, 0, Hc);
    g.addColorStop(0, st.ok ? "#2f8f5a" : "#c23b3b");
    g.addColorStop(1, "#2b2240");
    c.fillStyle = g;
    c.fillRect(0, 0, Wc, Hc);
    c.fillStyle = "#fffaf0";
    rr(c, 50, 50, Wc - 100, Hc - 100, 40);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = "#2a2320";
    c.stroke();
    c.textAlign = "center";
    c.fillStyle = "#6b5a4a";
    c.font = font(400, 40);
    c.fillText(R.mode === "daily" ? `오늘의 퇴근 · ${E.today()}` : "부장님 몰래 퇴근하기", Wc / 2, 130);
    c.fillStyle = st.ok ? "#2f8f5a" : "#c23b3b";
    c.font = font(400, 92);
    c.fillText(st.ok ? "퇴근 성공!" : "퇴근 실패!", Wc / 2, 240);
    // 부장님 얼굴
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 -140 260 310" width="520" height="620">${A.bossFace(R.boss, st.ok ? "smile" : "glare")}</svg>`;
      const img = new Image();
      await new Promise((ok, no) => {
        img.onload = ok;
        img.onerror = no;
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      });
      c.drawImage(img, Wc / 2 - 190, 270, 380, 453);
    } catch (_) {}
    c.fillStyle = "#2a2320";
    let y = 790;
    const head = st.ok ? `${E.fmtClock(st.min)} 퇴근!` : `“${G.caught.line.text}”`;
    c.font = font(400, 58);
    for (const ln of wrap(c, head, Wc - 200)) {
      c.fillText(ln, Wc / 2, y);
      y += 70;
    }
    c.font = font(400, 40);
    c.fillStyle = "#6b5a4a";
    const sub = st.ok ? (SH.endings.find((e) => e.id === st.end) || {}).name || "" : `사유: ${G.caught.reasonText} · 벌칙: ${G.caught.penalty.name}`;
    for (const ln of wrap(c, sub, Wc - 200)) {
      c.fillText(ln, Wc / 2, y);
      y += 52;
    }
    // 진행 칸 (이모지 대신 직접 그림)
    y += 20;
    const n = G.list.length;
    const bw = Math.min(110, (Wc - 240) / n - 12);
    const x0 = Wc / 2 - (n * (bw + 12) - 12) / 2;
    G.list.forEach((_, i) => {
      c.fillStyle = i < G.idx || st.ok ? "#4cc26e" : i === G.idx ? "#e0483d" : "#ddd";
      rr(c, x0 + i * (bw + 12), y, bw, 50, 10);
      c.fill();
    });
    y += 110;
    c.font = font(400, 44);
    c.fillStyle = "#2a2320";
    const line = `진행률 ${Math.round(st.prog * 100)}% · 위장 ${R.poses}번 · 걸릴 뻔 ${R.near}번`;
    for (const ln of wrap(c, line, Wc - 200)) {
      c.fillText(ln, Wc / 2, y);
      y += 56;
    }
    c.font = font(400, 34);
    c.fillStyle = "#8a7a6a";
    c.fillText(`${R.boss.name} · todaygame.co.kr`, Wc / 2, Hc - 90);
    cv.textBottom = y; // 테스트: 글이 아래 꼬리말(Hc-130)과 겹치지 않는지
    return cv;
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function wrap(c, text, maxW) {
    const out = [];
    let cur = "";
    for (const ch of String(text)) {
      if (c.measureText(cur + ch).width > maxW && cur) {
        const sp = cur.lastIndexOf(" ");
        if (sp > cur.length * 0.5) {
          out.push(cur.slice(0, sp));
          cur = cur.slice(sp + 1) + ch;
        } else {
          out.push(cur);
          cur = ch;
        }
      } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }

  async function doShare() {
    const text = shareText();
    const st = G.lastStats;
    try {
      if (window.TodayScores && TodayScores.isInAppBrowser && TodayScores.isInAppBrowser() && TodayScores.shareToKakao) {
        const cv = await cardCanvas();
        const r = await TodayScores.shareToKakao({ gameId: GAME_ID, gameTitle: "부장님 몰래 퇴근하기", title: st.ok ? "나 오늘 퇴근했다 🏃" : "부장님한테 걸렸다 😱", description: text.split("\n").slice(0, 3).join(" · "), url: URL_, canvas: cv, buttonTitle: "나도 퇴근하기" });
        if (r && r.ok) return;
      }
      if (navigator.share) {
        let files;
        try {
          const cv = await cardCanvas();
          const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
          const f = new File([blob], "sneak-home.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [f] })) files = [f];
        } catch (_) {}
        await navigator.share(Object.assign({ title: "부장님 몰래 퇴근하기", text: text + "\n" + URL_ }, files ? { files } : {}));
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    copyText();
  }
  async function copyText() {
    const text = shareText() + "\n" + URL_;
    try {
      await navigator.clipboard.writeText(text);
      toastResult("결과 글을 복사했어요");
    } catch (_) {
      toastResult("복사하지 못했어요");
    }
  }
  async function saveImage() {
    try {
      const cv = await cardCanvas();
      const a = document.createElement("a");
      a.download = `sneak-home-${E.today()}.png`;
      a.href = cv.toDataURL("image/png");
      document.body.appendChild(a);
      a.click();
      a.remove();
      toastResult("이미지를 저장했어요");
    } catch (_) {
      toastResult("이미지를 만들지 못했어요");
    }
  }
  function toastResult(t) {
    $("rank-msg").textContent = t;
  }

  /* ───────── 랭킹 ───────── */
  function setupRank(st) {
    const R = st.R;
    const daily = R.mode === "daily";
    const id = daily ? "sneak-home-daily" : "sneak-home";
    $("rank-h").textContent = daily ? "오늘의 퇴근 순위 (오늘 첫 도전)" : "오늘의 퇴근왕 (단계 → 빠른 시간)";
    const score = E.rankScore(R);
    // 비정상 기록 막기: 걸어서만 가도 걸리는 시간보다 빠르면 올리지 않음
    let minT = 0;
    for (let i = 0; i < st.cleared; i++) minT += E.minTime(G.list[i]);
    const sane = R.totalT + 0.5 >= minT * 0.98;
    const can = !G.practice && R.mode !== "kal" && st.cleared >= 1 && sane && (!daily || G.dailyRanked);
    const form = $("rank-form");
    form.hidden = !can;
    $("rank-msg").textContent = "";
    if (can) {
      $("rank-what").textContent = `${st.cleared}단계 · ${R.totalT.toFixed(1)}초 기록을 순위에 올릴까요?`;
      $("rank-name").value = D.name || "";
      form.onsubmit = async (e) => {
        e.preventDefault();
        const name = $("rank-name").value.trim();
        if (name.length < 2 || name.length > 8) return ($("rank-msg").textContent = "이름은 2~8자로 적어 주세요");
        D.name = name;
        save();
        if (!window.TodayScores) return ($("rank-msg").textContent = "랭킹 모듈을 불러오지 못했어요");
        $("rank-msg").textContent = "등록 중…";
        form.onsubmit = (ev) => ev.preventDefault(); // 같은 기록 두 번 올리기 막기
        const res = await TodayScores.submitScore(id, name, score);
        if (res && res.ok) {
          $("rank-msg").textContent = `등록 완료! 오늘 ${res.rankDay || "-"}위${res.rankWeek ? ` · 이번 주 ${res.rankWeek}위` : ""}`;
          form.hidden = true;
          loadRank(id);
        } else $("rank-msg").textContent = "등록하지 못했어요. 잠시 뒤 다시 해 주세요.";
      };
    } else if (daily && !G.dailyRanked && !G.practice) $("rank-msg").textContent = "오늘의 퇴근은 첫 도전만 순위에 올라가요.";
    loadRank(id);
  }
  async function loadRank(id) {
    const ol = $("rank-list");
    if (!window.TodayScores) return (ol.innerHTML = `<li class="muted">순위를 불러오지 못했어요.</li>`);
    try {
      const r = await TodayScores.fetchScores(id, 10, "day");
      if (!r.ok) throw new Error("rank");
      ol.innerHTML = r.scores.length
        ? r.scores.map((e, i) => `<li><b>${i + 1}</b><span>${esc(e.name)}</span><em>${scoreText(Number(e.score))}</em></li>`).join("")
        : `<li class="muted">아직 오늘 기록이 없어요. 첫 퇴근자가 되어 보세요!</li>`;
    } catch (_) {
      ol.innerHTML = `<li class="muted">순위를 불러오지 못했어요.</li>`;
    }
  }

  /* ───────── 도감 ───────── */
  function dexPct() {
    const tot = SH.poses.length + SH.lines.length + SH.penalties.length + SH.hidden.length + SH.endings.length;
    const got = Object.keys(D.dex.poses).length + Object.keys(D.dex.lines).length + Object.keys(D.dex.pens).length + Object.keys(D.dex.hidden).length + Object.keys(D.dex.endings).length;
    return Math.floor((got / tot) * 100);
  }
  function openBook(tab) {
    show("book");
    tab = tab || "poses";
    for (const b of $("book-tabs").children) b.classList.toggle("on", b.dataset.tab === tab);
    $("book-pct").textContent = dexPct() + "%";
    const grid = $("book-grid");
    const has = D.dex[tab];
    let items = [];
    if (tab === "poses")
      items = SH.poses.map((p) => ({ on: has[p.id], art: `<svg viewBox="-40 -100 80 104">${A.kimPose(p.id)}</svg>`, name: p.name, desc: p.desc, rare: p.rare }));
    if (tab === "lines") items = SH.lines.map((l, i) => ({ on: has[l.id], name: `#${i + 1}`, desc: l.text, wide: 1 }));
    if (tab === "pens") items = SH.penalties.map((p) => ({ on: has[p.id], art: A.penalty(p.id), name: p.name, desc: p.sub, cut: 1 }));
    if (tab === "hidden") items = SH.hidden.map((h) => ({ on: has[h.id], name: h.name, desc: h.hint, wide: 1 }));
    if (tab === "endings") items = SH.endings.map((e) => ({ on: has[e.id], art: has[e.id] ? A.ending(e.id === "normal" ? "subway" : e.id) : "", name: e.name, desc: e.desc, cut: 1 }));
    const got = items.filter((x) => x.on).length;
    $("book-sum").textContent = `${got} / ${items.length} 모음`;
    grid.className = "book-grid " + tab;
    grid.innerHTML = items
      .map((it) => `<div class="bk ${it.on ? "on" : "off"}${it.rare ? " rare" : ""}${it.wide ? " wide" : ""}${it.cut ? " cut" : ""}">${it.art && it.on ? `<div class="bk-art">${it.art}</div>` : it.art !== undefined && !it.wide ? `<div class="bk-art q">?</div>` : ""}<b>${it.on ? esc(it.name) : it.wide && tab === "lines" ? esc(it.name) : "???"}</b><small>${it.on ? esc(it.desc) : tab === "hidden" ? esc(it.desc) : "아직 못 봤어요"}</small>${it.rare ? `<i>희귀</i>` : ""}</div>`)
      .join("");
  }

  /* ───────── 입력: 꾹 = 걷기 · 떼기 = 멈춤 ───────── */
  const field = $("field");
  let pointers = 0;
  function press(on) {
    if (G.paused || !G.S || G.S.result) return (G.hold = false);
    G.hold = on;
    if (on) $("hold-hint").hidden = true;
  }
  field.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    pointers++;
    try {
      field.setPointerCapture(e.pointerId);
    } catch (_) {}
    ac();
    press(true);
  });
  const up = () => {
    pointers = Math.max(0, pointers - 1);
    if (!pointers) press(false);
  };
  field.addEventListener("pointerup", up);
  field.addEventListener("pointercancel", () => ((pointers = 0), press(false)));
  field.addEventListener("lostpointercapture", () => ((pointers = 0), press(false)));
  field.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("blur", () => ((pointers = 0), press(false)));
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" && e.code !== "ArrowRight") return;
    if (G.screen !== "play") return;
    e.preventDefault();
    if (!$("intro").hidden) return goStage();
    if (!e.repeat) press(true);
  });
  document.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowRight") press(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      press(false);
      if (G.screen === "play" && G.S && !G.S.result && $("intro").hidden) pause(true);
      hush();
    }
  });

  function goStage() {
    $("intro").hidden = true;
    G.paused = false;
    G.hold = false;
    pointers = 0;
    ac();
    startLoop();
  }
  function pause(on) {
    if (on) {
      G.paused = true;
      G.hold = false;
      $("pause").hidden = false;
    } else {
      $("pause").hidden = true;
      G.paused = false;
      G.last = 0;
    }
  }

  /* ───────── 단추 ───────── */
  $("btn-run").onclick = () => startRun("normal");
  $("btn-daily").onclick = () => startRun("daily");
  $("btn-kal").onclick = () => startRun("kal");
  $("btn-book").onclick = () => openBook("poses");
  $("btn-set").onclick = () => {
    $("set-voice").checked = D.voice;
    $("set-sfx").checked = D.sfx;
    $("settings").hidden = false;
  };
  $("set-voice").onchange = (e) => {
    D.voice = e.target.checked;
    syncVoiceBtn();
    save();
    if (D.voice) speak("김대리, 어디 가나?");
  };
  $("set-sfx").onchange = (e) => {
    D.sfx = e.target.checked;
    syncVoiceBtn();
    save();
    sfx("pose");
  };
  $("set-close").onclick = () => ($("settings").hidden = true);
  $("i-go").onclick = goStage;
  $("btn-pause").onclick = () => G.S && !G.S.result && $("intro").hidden && pause(true);
  $("p-resume").onclick = () => pause(false);
  $("p-quit").onclick = () => {
    $("pause").hidden = true;
    goTitle();
  };
  $("play-back").onclick = goTitle;
  $("book-back").onclick = goTitle;
  $("r-home").onclick = goTitle;
  $("r-again").onclick = () => startRun(G.R ? G.R.mode : "normal");
  $("r-cont").onclick = () => G.S && startRun(G.R.mode, G.S.n);
  $("r-share").onclick = doShare;
  $("r-save").onclick = saveImage;
  $("r-copy").onclick = copyText;
  $("book-tabs").onclick = (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) openBook(b.dataset.tab);
  };

  goTitle();
  history.replaceState(null, "");

  /* 테스트 손잡이 (?test=1) */
  if (TEST)
    window.__SH = {
      G, E, SH, D, save, startRun, goStage, openBook, shareText, cardCanvas, render,
      step: (sec, hold) => {
        for (let t = 0; t < sec && G.S && !G.S.result; t += STEP) {
          E.step(G.S, STEP, hold);
          handleFx();
        }
        render();
        if (G.S && G.S.result && !G.paused) onResult();
      },
      variants: () => Object.keys(VARIANTS),
      forceCatch: (reason) => {
        G.S.result = { ok: false, reason: reason || "eye", by: "boss", p: E.prog(G.S) };
        G.paused = false;
        onResult();
      },
      forceClear: () => {
        G.S.s = G.S.P.L;
        G.S.result = { ok: true };
        G.paused = false;
        onResult();
      },
      next: () => G.nextCut && G.nextCut(),
    };
})();
