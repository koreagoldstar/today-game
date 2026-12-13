/* 부장님 몰래 퇴근하기 — 만화 컷 (벌칙 16장 · 엔딩) · 300×220 칸 · 컷마다 다른 그림과 움직임(css 클래스 pc-<id>) */
(function (W) {
  "use strict";
  const A = W.SHArt;
  const { limb, sw, O, SK, BSUIT } = A;

  // 서 있는 부장님 (앞모습)
  function boss(x, y, s, opt) {
    opt = opt || {};
    const arm = opt.arm || "M15 -30 Q26 -22 22 -14";
    const mini = A.bossMini({ id: "x", color: "#e88f8f" }, { stand: 1, arm })
      .replace('class="b-back"', 'class="b-back" opacity="0"')
      .replace('class="b-face" opacity="0"', 'class="b-face"')
      .replace("boss bs-work", "boss cboss");
    return `<g transform="translate(${x} ${y}) scale(${s || 1})">${limb("M-7 -10 L-7 8", "#4a3a2c", 7)}${limb("M7 -10 L7 8", "#4a3a2c", 7)}<ellipse cx="-8" cy="9" rx="6" ry="3" fill="#222"/><ellipse cx="8" cy="9" rx="6" ry="3" fill="#222"/>${mini}${opt.extra || ""}</g>`;
  }
  // 김대리 (표정 · 팔 바꿔 끼우기)
  function kim(x, y, s, face, arms, extra) {
    return `<g transform="translate(${x} ${y}) scale(${s || 1})">${A.kimLegs(arms === "sit" ? "sit" : undefined)}${A.kimTorso()}${arms && arms !== "sit" ? arms : limb("M-11 -40 Q-16 -30 -10 -25", A.SUIT) + limb("M11 -40 Q16 -30 10 -25", A.SUIT)}${A.kimHead(face || "shock")}${extra || ""}</g>`;
  }
  let bgN = 0; // 같은 화면에 컷이 여러 장(도감 · 결과) → 그라디언트 id 가 겹치지 않게
  const bg = (c1, c2) => { const id = "cbg" + ++bgN; return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="300" height="220" fill="url(#${id})"/>`; };
  const txt = (x, y, t, size, c, cls) => `<text ${cls ? `class="${cls}"` : ""} x="${x}" y="${y}" font-size="${size || 14}" font-weight="900" fill="${c || O}" stroke="${c === "#fff" ? O : "#fff"}" stroke-width="3" paint-order="stroke">${t}</text>`;
  const floor = (c) => `<rect y="180" width="300" height="40" fill="${c || "#d8c8ae"}"/><path d="M0 180 h300" ${sw(3)}/>`;

  const PEN = {
    overtime: () => `${bg("#1b2142", "#39406b")}<circle cx="250" cy="40" r="18" fill="#fff6c8" ${sw(3)}/><circle cx="258" cy="34" r="16" fill="#2a3158"/>${floor("#8b7a62")}
      <rect x="60" y="120" width="170" height="20" rx="4" fill="#9b6d45" ${sw(3)}/><rect x="110" y="78" width="70" height="44" rx="4" fill="#2b3040" ${sw(3)}/><rect class="pc-glow" x="116" y="84" width="58" height="32" fill="#7fd4ff"/>
      ${kim(150, 182, 1.25, "shut", A.limb("M-11 -40 Q-16 -28 -4 -24", A.SUIT) + A.limb("M11 -40 Q16 -28 4 -24", A.SUIT))}
      <path d="M200 120 l6 -18 h14 l6 18z" fill="#fff" ${sw(2.4)}/><path class="pc-steam" d="M208 96 q-4 -8 2 -14 M216 96 q-4 -8 2 -14" fill="none" stroke="#ddd" stroke-width="3"/>
      <circle cx="54" cy="56" r="22" fill="#fff" ${sw(3)}/><path class="pc-hand" d="M54 56 L54 40" ${sw(3)}/><path d="M54 56 L66 56" ${sw(3)}/>${txt(30, 100, "PM 11:00", 13, "#ffde5a")}`,
    dinner: () => `${bg("#ffb36b", "#ff7b54")}${floor("#9b6d45")}<rect x="40" y="130" width="220" height="16" rx="5" fill="#7a5130" ${sw(3)}/><ellipse cx="150" cy="128" rx="40" ry="10" fill="#555" ${sw(3)}/><path class="pc-steam" d="M135 116 q-4 -10 2 -16 M150 114 q-4 -10 2 -16 M165 116 q-4 -10 2 -16" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
      ${[70, 230].map((x) => `<rect x="${x - 5}" y="100" width="10" height="28" rx="3" fill="#5bbf6a" ${sw(2)}/>`).join("")}
      ${boss(80, 186, 1.2, { arm: "M15 -30 Q30 -40 26 -58", extra: `<g class="pc-cheers"><path d="M20 -66 h12 l-2 12 h-8z" fill="#fff" ${sw(2)}/></g>` })}${kim(220, 186, 1.2, "nerv", A.limb("M-11 -40 Q-24 -46 -22 -58", A.SUIT) + A.limb("M11 -40 Q16 -30 10 -25", A.SUIT), `<path d="M-28 -66 h12 l-2 12 h-8z" fill="#fff" ${sw(2)}/>`)}
      ${txt(108, 40, "2차 가자!", 20, "#fff")}`,
    golf: () => `${bg("#f3e8d4", "#e2d2b4")}${floor()}<rect x="150" y="40" width="130" height="90" rx="6" fill="#222" ${sw(3)}/><rect x="158" y="48" width="114" height="74" fill="#7ccf7c"/><circle cx="246" cy="64" r="8" fill="#fff6a0"/>
      <g class="pc-ball"><circle cx="190" cy="110" r="4" fill="#fff" ${sw(1.5)}/></g><path d="M174 116 l14 -40" ${sw(2.5)}/>
      ${boss(90, 186, 1.2, { arm: "M15 -30 Q36 -36 52 -62" })}${kim(30, 186, 1.05, "shut")}${txt(14, 40, "이 스윙 봐 봐", 16)}${txt(196, 148, "2:59:12 남음", 11, "#fff")}`,
    hiking: () => `${bg("#ffd28a", "#ffe9c2")}<path d="M0 180 L90 60 L150 130 L210 40 L300 180Z" fill="#7aa36a" ${sw(3)}/><path d="M210 40 l0 -26" ${sw(3)}/><path class="pc-flag" d="M210 14 l24 6 -24 6z" fill="#e0483d" ${sw(2)}/>
      ${boss(170, 186, 1.1, { arm: "M15 -30 Q30 -34 34 -56", extra: `<path d="M-18 -78 q18 -14 36 0z" fill="#e0483d" ${sw(2)}/>` })}${kim(70, 192, 1.05, "shut", "", `<path class="pc-sweat2" d="M18 -74 q3 6 0 8 q-3 -2 0 -8z" fill="#8fd3ff"/>`)}${txt(16, 36, "토요일 새벽 5시!", 16)}`,
    tambourine: () => `${bg("#3a1f5a", "#7a3a9a")}${floor("#4a2a6a")}<rect x="20" y="24" width="160" height="90" rx="6" fill="#1a1030" ${sw(3)}/>${txt(36, 74, "♪ 남행열차 ♪", 16, "#ffde5a")}
      ${kim(220, 186, 1.25, "smug", A.limb("M-11 -40 Q-20 -60 -12 -76", A.SUIT) + A.limb("M11 -40 Q16 -30 10 -25", A.SUIT), `<g class="pc-tamb"><circle cx="-12" cy="-84" r="12" fill="#ffd34d" ${sw(2.4)}/><circle cx="-12" cy="-84" r="6" fill="#fff"/></g>`)}
      ${boss(90, 186, 1.05, { arm: "M15 -30 Q24 -44 18 -62", extra: `<rect x="14" y="-72" width="7" height="14" rx="3" fill="#333"/>` })}<text class="pc-note" x="140" y="90" font-size="22">♬</text>`,
    driver: () => `${bg("#202840", "#38406a")}<g class="pc-road"><path d="M150 220 L150 180" stroke="#ffde5a" stroke-width="6" stroke-dasharray="14 14"/></g>
      <path d="M30 200 Q30 90 80 70 L220 70 Q270 90 270 200Z" fill="#ff8a3a" ${sw(4)}/><rect x="60" y="86" width="180" height="70" rx="10" fill="#bfe3f4" ${sw(3)}/>
      ${kim(110, 170, 1, "shut", "sit")}${boss(196, 166, 0.95, { extra: `<text class="pc-z" x="10" y="-72" font-size="14" font-weight="900" fill="#6a7fd0">zZ</text>` })}<circle cx="110" cy="150" r="16" fill="none" stroke="#333" stroke-width="5"/>${txt(18, 40, "댁까지 모셔다드릴게요…", 15, "#fff")}`,
    ppt: () => `${bg("#f3f0ea", "#ddd6c8")}${floor()}<g class="pc-papers">${[0, 1, 2, 3, 4].map((i) => `<rect x="${150 + i * 3}" y="${150 - i * 14}" width="90" height="14" fill="#fff" ${sw(2)}/>`).join("")}</g>${txt(168, 74, "100p", 22, "#e0483d")}
      ${kim(70, 186, 1.2, "shock", A.limb("M-11 -40 Q-2 -30 6 -32", A.SUIT) + A.limb("M11 -40 Q20 -30 24 -32", A.SUIT))}<text x="20" y="42" font-size="22" font-family="serif" font-weight="900" fill="${O}">궁서체로 전부</text>
      <rect class="pc-fly" x="240" y="40" width="30" height="20" fill="#fff" ${sw(2)}/>`,
    storage: () => `${bg("#8a7a62", "#6e604c")}${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${20 + c * 50}" y="${40 + r * 46}" width="44" height="42" fill="#c89b62" ${sw(2.4)}/><text x="${30 + c * 50}" y="${66 + r * 46}" font-size="9" font-weight="900">${2009 + r * 4 + c}</text>`).join("")).join("")}
      ${kim(250, 190, 1.2, "shut")}<g class="pc-dust"><circle cx="220" cy="120" r="14" fill="#eee" opacity=".8"/><circle cx="240" cy="104" r="10" fill="#eee" opacity=".8"/><circle cx="270" cy="114" r="12" fill="#eee" opacity=".8"/></g>${txt(176, 30, "콜록콜록", 15, "#fff")}`,
    workshop: () => `${bg("#2a5a3a", "#4a8a5a")}${floor("#6a5a4a")}<rect x="30" y="20" width="240" height="34" rx="4" fill="#fff6cc" ${sw(3)}/>${txt(56, 44, "1박 2일 단합 워크숍", 16)}
      <path class="pc-spot" d="M150 60 L100 190 L200 190Z" fill="#fff6a0" opacity=".45"/>${kim(150, 186, 1.2, "smug", A.limb("M-11 -40 Q-26 -54 -20 -70", A.SUIT) + A.limb("M11 -40 Q26 -54 20 -70", A.SUIT))}${boss(50, 190, 0.9, { arm: "M15 -30 Q28 -40 26 -52" })}${txt(206, 120, "장기자랑!", 14, "#fff")}`,
    coffee: () => `${bg("#ffe3c2", "#ffd0a0")}${floor()}<g class="pc-run">${kim(150, 186, 1.25, "nerv", A.limb("M-11 -40 Q-22 -36 -26 -44", A.SUIT) + A.limb("M11 -40 Q22 -36 26 -44", A.SUIT), `<rect x="-36" y="-50" width="70" height="6" rx="3" fill="#8a5a2b" ${sw(2)}/>${[-28, -8, 12].map((x) => `<path d="M${x} -66 h12 l-2 16 h-8z" fill="#fff" ${sw(2)}/>`).join("")}`)}</g>
      <path class="pc-speed" d="M40 120 h40 M30 140 h50 M46 160 h34" ${sw(3)}/>${txt(16, 40, "아아 · 따아 · 바닐라라떼 시럽 반", 13)}`,
    photo: () => `${bg("#f4eef8", "#e2d4ee")}${floor()}<rect class="pc-flash" width="300" height="220" fill="#fff" opacity="0"/>
      ${boss(200, 186, 1.25, { arm: "M15 -30 Q28 -44 22 -64", extra: `<path d="M20 -70 l-4 -10 M24 -70 l4 -10" ${sw(3)}/>` })}${kim(70, 186, 1.1, "nerv", A.limb("M-11 -40 Q0 -50 10 -52", A.SUIT) + A.limb("M11 -40 Q16 -46 14 -52", A.SUIT), `<rect x="2" y="-62" width="22" height="16" rx="3" fill="#333" ${sw(2)}/><circle cx="13" cy="-54" r="5" fill="#6cf" ${sw(1.4)}/>`)}${txt(130, 40, "턱선 살려 줘", 16)}`,
    sports: () => `${bg("#8fd3ff", "#d6f0ff")}<rect y="150" width="300" height="70" fill="#7ccf7c"/><path d="M0 150 h300" ${sw(3)}/><rect x="40" y="14" width="220" height="30" rx="4" fill="#fff" ${sw(3)}/>${txt(74, 36, "제12회 사내 체육대회", 15, "#e0483d")}
      ${kim(150, 186, 1.25, "smug", A.limb("M-11 -40 Q-22 -50 -10 -62", A.SUIT) + A.limb("M11 -40 Q22 -54 24 -66", A.SUIT), `<rect x="-14" y="-74" width="7" height="16" rx="3" fill="#333"/>`)}<text class="pc-note" x="80" y="90" font-size="20">📣</text>${txt(190, 100, "마이크 체크!", 14)}`,
    dog: () => `${bg("#cfeaff", "#eaf6ff")}<rect y="170" width="300" height="50" fill="#a6d67a"/><path d="M0 170 h300" ${sw(3)}/>
      <g class="pc-pull">${kim(80, 190, 1.15, "shock", A.limb("M-11 -40 Q10 -36 26 -34", A.SUIT) + A.limb("M11 -40 Q20 -30 26 -34", A.SUIT))}</g><path d="M110 152 Q170 140 200 168" fill="none" stroke="#e0483d" stroke-width="3"/>
      <g transform="translate(220 186)"><g class="pc-dog"><ellipse cx="0" cy="-14" rx="22" ry="13" fill="#fff" ${sw(3)}/><circle cx="20" cy="-26" r="12" fill="#fff" ${sw(3)}/><path d="M14 -36 q-6 -10 -12 -2 M28 -34 q8 -8 6 4" fill="#d8b08a" ${sw(2)}/><circle cx="24" cy="-27" r="2" fill="${O}"/><path d="M-22 -18 q-10 -10 -4 -16" fill="none" ${sw(3)}/><rect x="6" y="-16" width="26" height="10" rx="3" fill="#ffd34d" ${sw(1.6)}/><text x="8" y="-8" font-size="7" font-weight="900">실적이</text></g></g>${txt(20, 40, "실적이가 산책을 좋아해", 15)}`,
    present: () => `${bg("#ece8e0", "#d8d2c6")}${floor()}<rect x="150" y="26" width="130" height="90" fill="#fff" ${sw(3)}/><path d="M162 104 L190 80 L214 90 L240 54 L266 40" fill="none" stroke="#e0483d" stroke-width="4"/>
      ${[30, 70, 110].map((x) => `<g transform="translate(${x} 200) scale(.8)">${A.person("#333", "#555")}</g>`).join("")}${kim(220, 190, 1.15, "shock", "", `<path class="pc-sweat2" d="M18 -74 q3 6 0 8 q-3 -2 0 -8z" fill="#8fd3ff"/><path class="pc-sweat2" d="M-20 -70 q3 6 0 8 q-3 -2 0 -8z" fill="#8fd3ff"/>`)}${txt(16, 40, "내일 오전 9시 · 임원 보고", 14)}`,
    urgent: () => `${bg("#ffd7d0", "#ffb2a6")}${floor()}<g class="pc-ring"><rect x="200" y="60" width="50" height="86" rx="8" fill="#222" ${sw(3)}/><rect x="206" y="70" width="38" height="62" fill="#e0483d"/>${txt(208, 104, "긴급", 14, "#fff")}</g>
      ${kim(110, 190, 1.25, "shock", A.limb("M-11 -40 Q-18 -30 -16 -22", A.SUIT) + A.limb("M11 -40 Q16 -30 10 -25", A.SUIT), `<rect x="-26" y="-24" width="16" height="12" rx="2" fill="#8a5a2b" ${sw(2)}/>`)}${txt(16, 40, "“이거 5분이면 돼”", 18)}`,
    karaoke: () => `${bg("#251840", "#4a2a7a")}${floor("#3a2a5a")}<circle cx="150" cy="40" r="20" fill="#fff" opacity=".2"/>
      ${boss(100, 186, 1.2, { arm: "M15 -30 Q24 -44 18 -60", extra: `<rect x="14" y="-70" width="7" height="14" rx="3" fill="#333"/>` })}${kim(200, 186, 1.2, "shut", A.limb("M-11 -40 Q-20 -46 -14 -60", A.SUIT) + A.limb("M11 -40 Q16 -30 10 -25", A.SUIT), `<rect x="-18" y="-70" width="7" height="14" rx="3" fill="#333"/>`)}
      <text class="pc-note" x="140" y="100" font-size="24" fill="#ffde5a">♥</text><text class="pc-note n2" x="160" y="80" font-size="20" fill="#fff">♪</text>${txt(80, 210, "화음 넣어 김대리~", 14, "#fff")}`,
  };
  function penalty(id) {
    return `<svg viewBox="0 0 300 220" class="pcut pc-${id}" aria-hidden="true">${(PEN[id] || PEN.overtime)()}<rect x="1.5" y="1.5" width="297" height="217" fill="none" ${sw(3)}/></svg>`;
  }

  /* 엔딩 컷 */
  const END = {
    subway: () => `${bg("#cfd8e4", "#aeb9c9")}<rect x="0" y="40" width="300" height="70" fill="#384a6a"/>${[0, 1, 2].map((i) => `<rect x="${20 + i * 96}" y="50" width="76" height="50" rx="6" fill="#7aa0d4" ${sw(2)}/>`).join("")}${floor("#9aa6b6")}
      ${kim(140, 196, 1.3, "calm", A.limb("M-11 -40 Q-14 -60 -8 -76", A.SUIT) + A.limb("M11 -40 Q16 -30 10 -25", A.SUIT))}<path d="M132 80 v-40" ${sw(3)}/>
      <g class="pc-dream"><ellipse cx="235" cy="150" rx="56" ry="40" fill="#fff" ${sw(3)}/><circle cx="196" cy="186" r="6" fill="#fff" ${sw(2)}/><circle cx="182" cy="198" r="4" fill="#fff" ${sw(2)}/>
      <path d="M210 160 q-6 -26 20 -26 q20 -4 22 16 q6 14 -12 20 q-26 6 -30 -10z" fill="#e0a040" ${sw(2.4)}/><path d="M246 150 l12 -10" stroke="#fff" stroke-width="5"/><text x="214" y="132" font-size="10" font-weight="900">치킨…🍗</text></g>`,
    phone: () => `${bg("#2a2a3a", "#1a1a26")}<rect x="90" y="18" width="120" height="196" rx="16" fill="#222" ${sw(4)}/><rect x="98" y="30" width="104" height="170" rx="8" fill="#eef"/>
      <g class="pc-noti"><rect x="104" y="64" width="92" height="56" rx="8" fill="#fff" ${sw(2)}/><text x="112" y="82" font-size="9" font-weight="900" fill="#e0483d">[부장님]</text><text x="112" y="98" font-size="10" font-weight="900">내일 아침 9시</text><text x="112" y="112" font-size="10" font-weight="900">회의 ^^</text></g>`,
    freeze: () => `${bg("#9fc6ff", "#dbe9ff")}<g class="pc-freeze">${kim(150, 214, 2.2, "shock")}</g><path d="M30 30 l20 20 M270 30 l-20 20 M30 190 l20 -20 M270 190 l-20 -20" ${sw(4)}/>${txt(110, 34, "얼음.", 22, "#3a6ad8")}`,
    bossFirst: () => `${bg("#ffcf8a", "#ff9e6b")}${floor()}<rect x="110" y="100" width="80" height="26" rx="4" fill="#9b6d45" ${sw(3)}/><rect x="130" y="76" width="40" height="26" rx="3" fill="#2b3040" ${sw(2)}/><rect x="118" y="40" width="64" height="30" fill="#fff6cc" ${sw(2)}/><text x="124" y="60" font-size="10" font-weight="900">먼저 감 ^^</text>
      ${kim(60, 190, 1.2, "shock")}${txt(150, 170, "…진작 갈걸.", 16)}`,
    ceoRide: () => `${bg("#1e2440", "#2e3660")}<path d="M20 200 Q20 80 80 60 L220 60 Q280 80 280 200Z" fill="#222" ${sw(4)}/><rect x="50" y="80" width="200" height="80" rx="10" fill="#bfe3f4" ${sw(3)}/>
      ${kim(110, 172, 1, "nerv", "sit")}<g transform="translate(190 172)">${A.person("#222", "#ddd")}</g>${txt(30, 34, "사장님: 집이 어디라고?", 15, "#fff")}`,
    elevator: () => `${bg("#c9d0d8", "#9aa3ad")}<rect x="60" y="20" width="180" height="190" fill="#e8ecf0" ${sw(4)}/>${boss(190, 196, 1.4, { arm: "M15 -30 Q30 -26 28 -16" })}${kim(110, 196, 1.3, "shock")}${txt(70, 44, "“1층에 국밥집 좋아”", 15)}`,
  };
  function ending(id) {
    return `<svg viewBox="0 0 300 220" class="pcut pe-${id}" aria-hidden="true">${(END[id] || END.subway)()}<rect x="1.5" y="1.5" width="297" height="217" fill="none" ${sw(3)}/></svg>`;
  }

  W.SHArt.penalty = penalty;
  W.SHArt.ending = ending;
  W.SHArt.bossStand = boss;
  W.SHArt.kimStand = kim;
})(window);
