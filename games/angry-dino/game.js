/* 화난 공룡 달래주기 — 화면 · 규칙 (대사 데이터는 situations.js)
 *  ?test=1 : window.__dino 로 점검
 */
(() => {
  "use strict";
  const D = window.DINO_DATA;
  const A = window.DinoArt;
  const $ = (id) => document.getElementById(id);
  const SITS = D.situations;
  const TEST = /[?&]test=1\b/.test(location.search);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };

  /* ---------- 저장 (실패해도 게임은 그대로) ---------- */
  const KEY = "tg-angry-dino";
  let save = { v: 1, got: [], party: false };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "null");
    if (o && Array.isArray(o.got)) save = { v: 1, got: o.got.filter((id) => SITS.some((s) => s.id === id)), party: !!o.party };
  } catch (_) {}
  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch (_) {}
  }

  /* ---------- 소리로 읽어주기 (지원 안 하면 조용히 넘어감) ---------- */
  const synth = window.speechSynthesis;
  let voice = null;
  // 기기에 있는 한국어 목소리 중 가장 자연스러운 것 (Edge 의 Natural · 아이폰 유나 · 크롬 Google 순, 딱딱한 Heami 는 마지막)
  function voiceScore(v) {
    const n = v.name || "";
    if (/Natural|Neural|Online/i.test(n)) return /SunHi|Seo|Ji|Yu|Hyun/i.test(n) ? 100 : 95;
    if (/Yuna|유나/i.test(n)) return 90;
    if (/Google/i.test(n)) return 85;
    if (/Sora|Minsu|Jian|Suhyun|Narae/i.test(n)) return 80;
    if (/Heami/i.test(n)) return 10;
    return 50;
  }
  function pickVoice() {
    try {
      const vs = synth.getVoices().filter((v) => /^ko/i.test(v.lang));
      vs.sort((x, y) => voiceScore(y) - voiceScore(x));
      voice = vs[0] || null;
    } catch (_) {}
  }
  if (synth) {
    pickVoice();
    try {
      synth.onvoiceschanged = pickVoice;
    } catch (_) {}
  }
  /* 녹음 파일 (voice/<해시>.mp3 · 무료 오픈소스 음성으로 미리 만듦) — 없으면 기기 목소리 */
  const VOICE = new Set(window.DINO_VOICE || []);
  let clip = null;
  function voiceKey(text) {
    let h = 2166136261 >>> 0;
    const s = String(text).trim();
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(16).padStart(8, "0");
  }
  function stopVoice() {
    if (clip) {
      try {
        clip.pause();
      } catch (_) {}
      clip = null;
    }
    try {
      synth && synth.cancel();
    } catch (_) {}
  }
  function speak(text, opts = {}) {
    if (!text) return;
    stopVoice();
    const key = voiceKey(text);
    if (VOICE.has(key)) {
      try {
        const a = new Audio(`voice/${key}.mp3?v=1`);
        clip = a;
        let fell = false;
        const fallback = () => {
          if (fell || clip !== a) return;
          fell = true;
          ttsSpeak(text, opts);
        };
        a.addEventListener("error", fallback, { once: true });
        const p = a.play();
        if (p && p.catch) p.catch(fallback);
        return;
      } catch (_) {}
    }
    ttsSpeak(text, opts);
  }
  function ttsSpeak(text, { kid = false } = {}) {
    if (!synth || !text) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[~!]+/g, (m) => (m.includes("!") ? "!" : "")));
      u.lang = "ko-KR";
      if (voice) u.voice = voice;
      // 높게 올리면 기계음처럼 들려서, 살짝만 높고 천천히 또박또박
      const natural = voice && voiceScore(voice) >= 80;
      u.rate = natural ? 0.92 : 0.88;
      u.pitch = kid ? 1.0 : natural ? 1.12 : 1.05;
      u.volume = 1;
      synth.speak(u);
    } catch (_) {}
  }

  /* ---------- 효과음 (Web Audio · 사이트 음소거 따름) ---------- */
  let AC = null;
  const muted = () => window.TodayAudio && TodayAudio.isMuted && TodayAudio.isMuted();
  function tone(f, at, dur, type = "sine", vol = 0.08, slide = 0) {
    if (muted()) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
      const t = AC.currentTime + at;
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (_) {}
  }
  const SFX = {
    pop: () => tone(520, 0, 0.12, "triangle", 0.07, 260),
    up: () => [660, 880].forEach((f, i) => tone(f, i * 0.08, 0.16, "sine", 0.06)),
    meh: () => tone(300, 0, 0.22, "square", 0.03, -120),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.1, 0.3, "triangle", 0.07)),
    sticker: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.3 + i * 0.09, 0.2, "sine", 0.06)),
  };

  /* ---------- 화면 ---------- */
  const SCREENS = ["title", "play", "book"];
  function show(id) {
    for (const s of SCREENS) $(s).hidden = s !== id;
    // 공용 소리 단추는 [data-mute-slot] 첫째 칸으로 가므로, 보이는 화면 머리줄에만 표시를 둔다
    document.querySelectorAll(".top[data-mute-slot]").forEach((t) => t.removeAttribute("data-mute-slot"));
    const top = $(id).querySelector(".top");
    if (top) top.setAttribute("data-mute-slot", "");
    const mb = document.getElementById("today-mute-btn");
    if (mb && top && mb.parentNode !== top) top.appendChild(mb);
  }
  $("title-dino").innerHTML = A.dino({ uid: "t" });
  $("title-dino").querySelector("svg").dataset.mood = "0";
  $("dino").innerHTML = A.dino({ uid: "p" });
  $("end-dino").innerHTML = A.dino({ uid: "e" });
  $("end-dino").querySelector("svg").dataset.mood = "3";
  $("party-dinos").innerHTML = [A.dino({ uid: "f1", color: "#8ec5ff", dark: "#4a7fb8", spike: "#ffd34d" }), A.dino({ uid: "f0" }), A.dino({ uid: "f2", color: "#ffb3d1", dark: "#c46b8e", spike: "#9b6bff" })].join("");
  document.querySelectorAll("#party-dinos svg").forEach((s) => (s.dataset.mood = "3"));
  const pdino = () => $("dino").querySelector("svg");

  function counts() {
    const t = `${save.got.length}/${SITS.length}`;
    $("book-count").textContent = t;
    $("play-stk").textContent = `📒 ${t}`;
    $("book-stk").textContent = t;
  }
  counts();

  /* ---------- 하트 게이지 (숫자 대신) ---------- */
  const HEARTS = 5;
  $("hearts").innerHTML = Array.from({ length: HEARTS }, () => `<span class="heart"><i>♥</i><b>♥</b></span>`).join("");
  function paintHearts(mood) {
    $("hearts").querySelectorAll(".heart b").forEach((b, i) => {
      const f = Math.max(0, Math.min(1, (mood - i * (100 / HEARTS)) / (100 / HEARTS)));
      b.style.clipPath = `inset(${(1 - f) * 100}% 0 0 0)`;
    });
    $("hearts").setAttribute("aria-label", `용용이 기분 하트 ${Math.round((mood / 100) * HEARTS * 2) / 2}개`);
  }
  const moodLevel = (m) => (m >= 90 ? 3 : m >= 60 ? 2 : m >= 25 ? 1 : 0);

  /* ---------- 한 판 ---------- */
  let G = null;
  function startSituation(sit) {
    G = { sit, mood: 0, last: null, turn: 0, usedSpec: new Set(), lastSil: null, lastCom: null, done: false };
    $("scene").innerHTML = A.scene(sit.scene);
    $("scene").dataset.scene = sit.scene;
    pdino().dataset.mood = "0";
    paintHearts(0);
    show("play");
    setLine(sit.start);
    nextChoices();
  }
  function setLine(text, kid) {
    $("line").textContent = text;
    $("bubble").classList.remove("pop");
    void $("bubble").offsetWidth;
    $("bubble").classList.add("pop");
    speak(text, { kid });
  }
  // 상황 선택지 2 + 공통 1 + 엉뚱 1 (방금 고른 건 되도록 빼고 섞음)
  function nextChoices() {
    const sp = G.sit.choices;
    const fresh = shuffle(sp.filter((c) => !G.usedSpec.has(c.id)));
    const spec = fresh.length >= 2 ? fresh.slice(0, 2) : shuffle(sp.filter((c) => c.id !== (G.last && G.last.id))).slice(0, 2).concat(fresh).slice(0, 2);
    const com = pick(D.common.filter((c) => c.id !== G.lastCom) || D.common);
    const sil = pick(D.silly.filter((c) => c.id !== G.lastSil));
    G.offer = shuffle([...spec.map((c) => ({ ...c, kind: "spec" })), { ...com, kind: "common" }, { ...sil, kind: "silly" }]);
    // 연달아 같은 걸 고를 수 있게 지난 선택지 하나는 남겨 둠 (공통 · 엉뚱 중 같은 것)
    if (G.last && G.last.kind !== "spec" && Math.random() < 0.35) {
      const k = G.offer.findIndex((c) => c.kind === G.last.kind);
      if (k >= 0) G.offer[k] = { ...G.last };
    }
    const box = $("choices");
    box.innerHTML = "";
    G.offer.forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `choice k-${c.kind}`;
      b.style.animationDelay = `${i * 70}ms`;
      b.innerHTML = `<span class="ic">${c.icon}</span><span class="tx">${c.text}</span>`;
      b.addEventListener("click", () => choose(i));
      box.appendChild(b);
    });
  }
  function choose(i) {
    if (!G || G.done || G.busy) return;
    const c = G.offer[i];
    if (!c) return;
    G.busy = true;
    G.turn++;
    SFX.pop();
    const again = G.last && G.last.id === c.id;
    let gain = again ? Math.round(c.score / 3) : c.score;
    if (G.turn >= 8) gain = Math.max(gain, 18); // 오래 걸리지 않게 (실패 없음)
    G.mood = Math.min(100, G.mood + gain);
    if (c.kind === "spec") G.usedSpec.add(c.id);
    if (c.kind === "silly") G.lastSil = c.id;
    if (c.kind === "common") G.lastCom = c.id;
    G.last = c;
    const react = again ? pick(D.again) : pick(c.reacts);
    // 아이가 고른 말을 먼저 짧게 들려주고 용용이가 대답
    const btn = $("choices").children[i];
    if (btn) btn.classList.add("chosen");
    $("choices").classList.add("busy");
    const dz = pdino();
    dz.classList.remove("bump", "laugh");
    void dz.getBoundingClientRect();
    dz.classList.add(c.kind === "silly" ? "laugh" : "bump");
    if (c.fx === "find" && !again) findFx();
    setTimeout(() => {
      dz.dataset.mood = String(moodLevel(G.mood));
      paintHearts(G.mood);
      gain >= 15 ? SFX.up() : SFX.meh();
      floatText(again ? "음…" : c.kind === "silly" ? "킥킥" : `+♥`);
      setLine(react);
      $("choices").classList.remove("busy");
      if (G.mood >= 100) {
        G.done = true;
        $("choices").innerHTML = "";
        setTimeout(finish, 2200);
      } else {
        nextChoices();
        G.busy = false;
      }
    }, 420);
  }
  function floatText(t) {
    const f = document.createElement("span");
    f.className = "float";
    f.textContent = t;
    $("fx").appendChild(f);
    setTimeout(() => f.remove(), 1200);
  }
  function findFx() {
    const d = $("scene").querySelector(".find-doll");
    if (d) d.classList.add("found");
  }

  /* ---------- 엔딩 · 스티커 ---------- */
  function finish() {
    const s = G.sit;
    const isNew = !save.got.includes(s.id);
    if (isNew) save.got.push(s.id);
    store();
    counts();
    $("lesson").textContent = s.lesson;
    $("got-stk").textContent = s.sticker;
    $("got-text").textContent = isNew ? `'${s.title}' 스티커를 받았어요!` : "이 스티커는 벌써 있어요. 또 웃게 해 줬네요!";
    $("end").hidden = false;
    confetti();
    SFX.win();
    if (isNew) SFX.sticker();
    $("got-stk").classList.remove("fly");
    void $("got-stk").offsetWidth;
    $("got-stk").classList.add("fly");
    setTimeout(() => speak(s.lesson), 500);
    G.justAll = isNew && save.got.length === SITS.length && !save.party;
  }
  function confetti() {
    const box = $("confetti");
    box.innerHTML = "";
    const colors = ["#ff7b7b", "#ffd06b", "#8be08b", "#7cc6ff", "#c79bff", "#ffb3d1"];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement("i");
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${Math.random() * 0.6}s`;
      p.style.animationDuration = `${1.6 + Math.random() * 1.2}s`;
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(p);
    }
  }
  function nextSit() {
    const left = SITS.filter((s) => !save.got.includes(s.id));
    const pool = left.length ? left : SITS.filter((s) => !G || s.id !== G.sit.id);
    return pick(pool);
  }
  $("next-btn").addEventListener("click", () => {
    $("end").hidden = true;
    if (G && G.justAll) return party();
    startSituation(nextSit());
  });
  $("home-btn").addEventListener("click", () => {
    $("end").hidden = true;
    if (G && G.justAll) return party();
    goHome();
  });
  function party() {
    save.party = true;
    store();
    $("party").hidden = false;
    SFX.win();
    setTimeout(() => speak($("party-line").textContent), 300);
  }
  $("party-btn").addEventListener("click", () => {
    $("party").hidden = true;
    startSituation(nextSit());
  });

  /* ---------- 스티커북 ---------- */
  function renderBook() {
    const box = $("stickers");
    box.innerHTML = "";
    SITS.forEach((s, i) => {
      const got = save.got.includes(s.id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = `sticker ${got ? "got" : "no"}`;
      b.style.setProperty("--tilt", `${((i * 37) % 11) - 5}deg`);
      b.innerHTML = `<span class="st-ic">${s.sticker}</span><span class="st-tx">${got ? s.title : "아직 몰라요"}</span>`;
      b.setAttribute("aria-label", got ? `${s.title} 스티커, 다시 하기` : "아직 못 모은 스티커");
      b.addEventListener("click", () => {
        if (got) startSituation(s);
        else {
          SFX.meh();
          speak("아직 못 모은 스티커야. 용용이를 달래 주면 생겨!");
        }
      });
      box.appendChild(b);
    });
  }
  function goHome() {
    stopVoice();
    G = null;
    counts();
    show("title");
  }

  /* ---------- 단추 ---------- */
  $("start-btn").addEventListener("click", () => startSituation(nextSit()));
  $("book-btn").addEventListener("click", () => {
    renderBook();
    show("book");
    speak("용용이 스티커북이야!");
  });
  $("book-back").addEventListener("click", goHome);
  $("play-back").addEventListener("click", goHome);
  $("say-btn").addEventListener("click", () => speak($("line").textContent));
  $("lesson-speak").addEventListener("click", () => speak($("lesson").textContent));

  show("title");

  if (TEST)
    window.__dino = {
      get G() {
        return G;
      },
      save: () => save,
      start: (id) => startSituation(SITS.find((s) => s.id === id) || SITS[0]),
      choose,
      moodLevel,
      voiceKey,
    };
})();
