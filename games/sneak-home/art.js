/* 부장님 몰래 퇴근하기 — 그림 v2 (웹툰풍 · 기울어진 탑뷰 · 모두 코드로 그린 SVG)
 *
 * 아트 기준
 *  - 외곽선: 진한 갈색 #3b2a22 (인물 2.2 · 가구 2) · 검정 대신 갈색이라 부드러운 웹툰 느낌
 *  - 명암: 바탕색 + 한 톤 어두운 그림자(오른쪽/앞면) + 흰 하이라이트 한 줄 · 바닥에 흐린 그림자
 *  - 공간: 월드 좌표 = 바닥 위 발 위치 (게임 판정 좌표와 같음). 가구는 윗면(밝게) + 앞면(어둡게)으로 두께를 보여 줌
 *  - 앞뒤 순서: 물건마다 y(앞 가장자리) → 장면에서 y 순으로 쌓고, 김대리도 발 y 로 그 사이에 끼움
 *  - 김대리 뼈대(머리 중심 0,-60 · 몸 -45~-21 · 다리 -21~0)는 v1 과 같음 → 위장 포즈 25종 · 벌칙 컷이 새 몸으로 바뀜
 */
(function (W) {
  "use strict";
  const O = "#3b2a22";
  const SK = "#ffd9bf";
  const SK2 = "#f1b896";
  const SHIRT = "#f6f8fd";
  const SHIRT2 = "#d6dcea";
  const PANTS = "#4b5069";
  const SUIT = SHIRT; // 팔(셔츠 소매) — 포즈 · 벌칙 컷이 이 이름으로 씀
  const BSUIT = "#cfe0f5"; // 부장님 셔츠
  const BSK = "#f6c7a2";
  const BSK2 = "#e3a37d";
  const sw = (w) => `stroke="${O}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"`;
  const limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${(w || 5.5) + 2.8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 5.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="3.9" fill="${SK}" ${sw(1.8)}/>`;
  const shade = (cx, cy, rx, ry, o) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2b1a10" opacity="${o || 0.2}"/>`;
  const darken = (hex, k) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * (1 - k))))).map((v) => v.toString(16).padStart(2, "0")).join("");

  /* ───────── 김대리 ───────── */
  const EYES = {
    nerv: `<ellipse cx="-5.5" cy="-60" rx="3.3" ry="4" fill="#fff" ${sw(1.5)}/><ellipse cx="6" cy="-60" rx="3.3" ry="4" fill="#fff" ${sw(1.5)}/><g class="pups"><circle cx="-5" cy="-59.4" r="1.9" fill="${O}"/><circle cx="6.5" cy="-59.4" r="1.9" fill="${O}"/></g><circle cx="-4.4" cy="-60.6" r=".7" fill="#fff"/><circle cx="7.1" cy="-60.6" r=".7" fill="#fff"/>`,
    calm: `<path d="M-9 -60 q3.5 -2.6 7 0 M2.5 -60 q3.5 -2.6 7 0" fill="none" ${sw(2)}/>`,
    shut: `<path d="M-9 -59.5 q3.5 1.8 7 0 M2.5 -59.5 q3.5 1.8 7 0" fill="none" ${sw(2)}/>`,
    shock: `<circle cx="-5.5" cy="-60.5" r="4.8" fill="#fff" ${sw(1.5)}/><circle cx="6" cy="-60.5" r="4.8" fill="#fff" ${sw(1.5)}/><circle cx="-5.5" cy="-60.5" r="1.2" fill="${O}"/><circle cx="6" cy="-60.5" r="1.2" fill="${O}"/>`,
    smug: `<path d="M-9 -59.5 q3.5 -3 7 0" fill="none" ${sw(2)}/><ellipse cx="6" cy="-60" rx="2.2" ry="2.6" fill="${O}"/>`,
    sad: `<path d="M-9 -58 q3.5 -1.5 7 -3 M2.5 -61 q3.5 1.5 7 3" fill="none" ${sw(2)}/>`,
    joy: `<path d="M-9 -59 q3.5 -4 7 0 M2.5 -59 q3.5 -4 7 0" fill="none" ${sw(2.4)}/>`,
  };
  const MOUTH = {
    nerv: `<path d="M-3 -50.5 q1.5 -1.6 3 0 q1.5 1.6 3 0" fill="none" ${sw(1.7)}/>`,
    calm: `<path d="M-3 -51.5 q3 2.4 6 0" fill="none" ${sw(1.7)}/>`,
    shut: `<path d="M-2.4 -51 h4.8" ${sw(1.7)}/>`,
    shock: `<ellipse cx=".5" cy="-49.5" rx="3.2" ry="4.4" fill="#7c2b2b" ${sw(1.5)}/><ellipse cx=".5" cy="-47.6" rx="2" ry="1.4" fill="#ff8b8b"/>`,
    smug: `<path d="M-3 -51.5 q4 3 7.5 -1.4" fill="none" ${sw(1.7)}/>`,
    sad: `<path d="M-3.2 -49.5 q3.4 -3 6.8 0" fill="none" ${sw(1.7)}/>`,
    joy: `<path d="M-5 -52 q5.5 8 11 0 z" fill="#7c2b2b" ${sw(1.5)}/><path d="M-3.4 -50.4 q3.6 3 7.4 0" fill="#ff8b8b"/>`,
    puff: `<circle cx=".5" cy="-50.5" r="1.6" fill="${O}"/>`,
  };
  const BROW = {
    nerv: `<path d="M-9 -66 q3 -2.4 6.5 -1 M3 -67 q3.5 -1.4 6.5 1" fill="none" ${sw(1.9)}/>`,
    up: `<path d="M-9 -68 q3 -2 6.5 0 M3 -68 q3.5 -2 6.5 0" fill="none" ${sw(1.9)}/>`,
    sad: `<path d="M-9 -65 q3 -3 6.5 -3.6 M3 -68.6 q3.5 .6 6.5 3.6" fill="none" ${sw(1.9)}/>`,
  };
  const SWEAT = `<g class="k-sweats"><path class="k-sweat" d="M16 -71 q3.5 5.5 0 8 q-3.5 -2.5 0 -8z" fill="#9adbff" ${sw(1.3)}/><path class="k-sweat s2" d="M-17 -68 q3 5 0 7 q-3 -2 0 -7z" fill="#9adbff" ${sw(1.3)}/></g>`;
  function headBase(inner) {
    return `<ellipse cx="-15" cy="-58" rx="3.2" ry="4.2" fill="${SK}" ${sw(1.8)}/><ellipse cx="15.5" cy="-58" rx="3.2" ry="4.2" fill="${SK}" ${sw(1.8)}/>
      <path d="M-15 -60 Q-15 -76 .5 -76 Q16 -76 16 -60 Q16.5 -46 .5 -44.5 Q-15.5 -46 -15 -60Z" fill="${SK}" ${sw()}/>
      <path d="M9 -48.5 Q15 -51 15.5 -58" fill="none" stroke="${SK2}" stroke-width="3" opacity=".7"/>
      <path d="M-16 -60 Q-17 -79 1 -79 Q18.5 -79 16.5 -60 Q13 -67.5 6 -68.5 Q2 -64 -4 -66.5 Q-10.5 -66 -16 -60Z" fill="#2e2622" ${sw(2)}/>
      <path d="M2 -79 q2 -6 7 -5 q-4 1 -4.5 5" fill="#2e2622" ${sw(1.6)}/><path d="M-9 -73 q4 -3 9 -2" fill="none" stroke="#6a5c54" stroke-width="1.6"/>
      <ellipse cx="-10" cy="-53" rx="3.4" ry="2" fill="#ff9d8e" opacity=".55"/><ellipse cx="11" cy="-53" rx="3.4" ry="2" fill="#ff9d8e" opacity=".55"/>${inner}`;
  }
  function kimHead(face) {
    face = face || "nerv";
    const brow = face === "shock" ? BROW.up : face === "sad" ? BROW.sad : face === "joy" || face === "calm" || face === "shut" ? "" : BROW.nerv;
    return `<g class="k-head">${headBase(brow + (EYES[face] || EYES.nerv) + (MOUTH[face] || MOUTH.nerv))}</g>`;
  }
  // 걷는 김대리 머리: 표정 다섯 개를 겹쳐 두고 상태 클래스(st-*)로 하나만 보임
  function kimHeadLive() {
    const v = (cls, s) => `<g class="${cls}">${s}</g>`;
    return `<g class="k-head">${headBase(
      v("f-n", BROW.nerv + EYES.nerv + MOUTH.nerv) +
        v("f-fear", BROW.up + EYES.shock + MOUTH.shock) +
        v("f-hold", BROW.nerv + EYES.shut + `<ellipse cx="-9" cy="-52" rx="4.2" ry="3.2" fill="#ffb3a6" ${sw(1.3)}/><ellipse cx="10" cy="-52" rx="4.2" ry="3.2" fill="#ffb3a6" ${sw(1.3)}/>` + MOUTH.puff) +
        v("f-joy", EYES.joy + MOUTH.joy) +
        v("f-sad", BROW.sad + EYES.sad + MOUTH.sad)
    )}${SWEAT}</g>`;
  }
  function kimTorso() {
    return `<path d="M-13.5 -44.5 Q-18.5 -38 -17.5 -28 Q-17 -21.5 -13 -20 L13 -20 Q17 -21.5 17.5 -28 Q18.5 -38 13.5 -44.5 Q0 -47.5 -13.5 -44.5Z" fill="${SHIRT}" ${sw()}/>
      <path d="M6 -44 Q15 -38 14.5 -26 Q14 -22 11 -20.5 L4 -21 Q10 -30 6 -44Z" fill="${SHIRT2}" opacity=".85"/>
      <path d="M-11 -33 q4 2 7 0 M-12 -27 q3 1.6 6 0 M5 -29 q3 1.4 5 -.4" fill="none" stroke="#b9c2d6" stroke-width="1.2"/>
      <path d="M-6 -46 L-1 -41 L-3.5 -38.5 Z M6 -46 L1 -41 L3.5 -38.5Z" fill="#fff" ${sw(1.4)}/>
      <g transform="rotate(8 0 -40)"><path d="M-1.6 -42 h3.4 l1 3 -.6 9 -2.4 3 -2.3 -3 .3 -9z" fill="#3d6fd1" ${sw(1.3)}/><path d="M-1 -41.5 h2.4" stroke="#7aa2ee" stroke-width="1.4"/></g>
      <path d="M-14 -21.5 H14" stroke="#5a3a26" stroke-width="3.2"/><rect x="-2.4" y="-23.3" width="4.8" height="3.6" rx=".8" fill="#e6c15a" ${sw(1)}/>`;
  }
  const shoe = (x) => `<path d="M${x - 6} -1 q0 -5 5 -5 h3 q5 0 5 5 z" fill="#2d2522" ${sw(1.6)}/>`;
  function kimLegs(kind) {
    const P = PANTS;
    if (kind === "crouch") return `${limb("M-7 -21 L-13 -11 L-7 -3", P, 6.5)}${limb("M7 -21 L13 -11 L8 -3", P, 6.5)}${shoe(-7)}${shoe(9)}`;
    if (kind === "sit") return `${limb("M-6 -21 L-15 -18 L-15 -3", P, 6.5)}${limb("M6 -21 L-3 -18 L-3 -3", P, 6.5)}${shoe(-15)}${shoe(-3)}`;
    return `<g class="leg-l">${limb("M-5.5 -21 L-6 -4", P, 6.5)}${shoe(-6)}</g><g class="leg-r">${limb("M5.5 -21 L6 -4", P, 6.5)}${shoe(7)}</g>`;
  }
  const BAG = `<g class="k-bag"><path d="M14 -30 q4.5 -7 9 0" fill="none" ${sw(1.8)}/><rect x="10" y="-30" width="18" height="14" rx="3" fill="#a86b3c" ${sw(1.8)}/><path d="M10 -24 h18" stroke="#7d4b27" stroke-width="1.4"/><rect x="17" y="-25.5" width="4" height="3" rx=".6" fill="#e6c15a" ${sw(1)}/></g>`;

  /* 걷는 김대리 — .kim 에 st-walk · st-run · st-stop · st-look · st-nerv · st-hold · st-fear · st-joy · st-sad 를 붙여 움직임이 바뀜 */
  function kimWalk() {
    return `<g class="kim walk">${shade(0, 0, 17, 4.5, 0.25)}<g class="k-body">${kimLegs()}<g class="k-up">
      <g class="arm-b">${limb("M-12 -40 Q-19 -32 -16 -25", SUIT)}${hand(-16, -25)}</g>${kimTorso()}
      <g class="arm-f">${limb("M12 -40 Q18 -33 17 -26", SUIT)}${hand(17, -26)}${BAG}</g>
      <g class="k-sh">${kimHeadLive()}</g></g></g>
      <g class="k-stars"><path d="M-24 -86 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2z" fill="#ffd34d" ${sw(1.2)}/><path d="M20 -92 l1.6 -4 1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6z" fill="#ffd34d" ${sw(1.2)}/></g>
      <g class="k-lines"><path d="M-24 -40 h-10 M-24 -30 h-14 M-24 -20 h-9" ${sw(2)}/></g></g>`;
  }

  /* 위장 포즈 25종 */
  const POSE = {
    plant: () => `<g class="k-up">${kimTorso()}${limb("M-11 -40 L-17 -62", SUIT)}${hand(-17, -62)}${limb("M11 -40 L17 -62", SUIT)}${hand(17, -62)}${kimHead("shut")}
      <g class="leaf"><path d="M0 -76 q-15 -15 -24 -6 q11 7 24 6z M0 -76 q15 -17 24 -6 q-11 7 -24 6z M0 -76 q-2 -19 4 -24 q5 11 -4 24z" fill="#5fc46e" ${sw(1.8)}/><path d="M0 -76 q-10 -8 -18 -6 M0 -76 q10 -9 18 -6" fill="none" stroke="#3f9a4f" stroke-width="1.2"/></g></g>
      <path d="M-15 0 L-12 -22 L12 -22 L15 0 Z" fill="#d07a4a" ${sw()}/><path d="M-13 -22 h26 v5 h-26z" fill="#e08f5c" ${sw(1.6)}/><path d="M5 -16 L7 -1" stroke="#a85a32" stroke-width="2.5" opacity=".6"/>`,
    water: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-16 -30 -8 -26", SUIT)}${hand(-8, -26)}${limb("M11 -40 Q12 -48 4 -52", SUIT)}<path d="M1 -57 l6.5 0 -1 9.5 -4.5 0z" fill="#fff" ${sw(1.5)}/>${kimHead("calm")}</g>`,
    copier: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-18 -36 -20 -30", SUIT)}${hand(-20, -30)}${limb("M11 -40 Q14 -48 6 -56", SUIT)}${hand(6, -56)}${kimHead("nerv")}<text x="-30" y="-82" font-size="10" font-weight="900" fill="${O}">흠…</text></g>`,
    coin: () => `${kimLegs("crouch")}<g class="k-up" transform="translate(0 12) rotate(18)">${kimTorso()}${limb("M-11 -40 Q-14 -24 -10 -14", SUIT)}${hand(-10, -14)}${limb("M11 -40 Q16 -30 14 -22", SUIT)}${kimHead("smug")}</g><circle class="coin" cx="-15" cy="-2" r="4" fill="#ffd34d" ${sw(1.5)}/>`,
    paper: () => `${kimLegs()}<g class="k-up">${kimTorso()}<g transform="rotate(180 0 -54)"><rect class="doc" x="-17" y="-67" width="34" height="25" rx="2" fill="#fff" ${sw(1.8)}/><path d="M-12 -61 h20 M-12 -56 h16 M-12 -51 h18" stroke="#9aa3b8" stroke-width="1.2"/></g>${hand(-17, -50)}${hand(17, -50)}<path d="M-12 -72 q12 -8 24 0" fill="#2e2622" ${sw(1.6)}/></g>`,
    chair: () => `${kimLegs("sit")}<g transform="translate(-4 4)"><g class="k-up shiver">${kimTorso()}${limb("M-11 -40 Q-18 -30 -12 -24", SUIT)}${limb("M11 -40 Q16 -30 10 -24", SUIT)}${kimHead("calm")}</g></g><path d="M-31 -2 l-2 -6 M-28 -12 l-3 -2 M15 -6 l3 -3" ${sw(1.3)}/>`,
    stretch: () => `${kimLegs()}<g class="k-up sway">${kimTorso()}${limb("M-11 -40 L-8 -80", SUIT)}${limb("M11 -40 L5 -80", SUIT)}${hand(-2, -84)}${kimHead("shut")}</g>`,
    call: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-16 -30 -10 -25", SUIT)}${limb("M11 -40 Q21 -48 13 -61", SUIT)}<rect x="10" y="-69" width="6.5" height="13" rx="2" fill="#333" ${sw(1.3)}/>${kimHead("calm")}<text class="talk" x="19" y="-77" font-size="9" font-weight="900" fill="${O}">네네~</text></g>`,
    mop: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-6 -30 0 -32", SUIT)}${limb("M11 -40 Q12 -34 6 -28", SUIT)}${kimHead("calm")}</g><g class="mop"><path d="M2 -46 L-14 0" stroke="#b08454" stroke-width="3.5"/><path d="M-25 0 q8 -9 19 0z" fill="#dcdcea" ${sw(1.8)}/></g>`,
    window: () => `${kimLegs()}<g class="k-up" transform="rotate(-4)">${kimTorso()}${limb("M-11 -40 Q-18 -32 -12 -24", SUIT)}${limb("M11 -40 Q18 -54 8 -66", SUIT)}${hand(8, -66)}${kimHead("calm")}<text x="10" y="-86" font-size="8" fill="#e07a3a" font-weight="900">노을…</text></g>`,
    lean: () => `<g transform="rotate(8)">${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-14 -26 -6 -26", SUIT)}${limb("M11 -40 Q16 -26 6 -24", SUIT)}${kimHead("smug")}</g></g><rect x="16" y="-84" width="7" height="84" fill="#cfc4b4" ${sw(1.8)}/>`,
    box: () => `${kimLegs("crouch")}<g transform="translate(0 15)"><g class="k-up peek">${kimHead("nerv")}</g></g><path d="M-22 -42 h44 v42 h-44z" fill="#c99a62" ${sw()}/><path d="M-22 -42 l6 -6 h44 l-6 6z M22 -42 l6 -6 v42 l-6 6z" fill="#b5844e" ${sw(1.6)}/><path d="M-22 -32 h44 M0 -42 v10" stroke="#8c6236" stroke-width="1.6"/><text x="-13" y="-14" font-size="8" fill="${O}" font-weight="900">FRAGILE</text>`,
    printer: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-20 -36 -16 -30", SUIT)}${limb("M11 -40 Q22 -40 18 -34", SUIT)}<rect class="toner" x="-19" y="-39" width="40" height="9" rx="4" fill="#2b2b33" ${sw(1.5)}/>${kimHead("shut")}</g>`,
    clock: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-16 -42 -4 -44", SUIT)}<rect x="-8" y="-48.5" width="8" height="6" rx="1.5" fill="#ffe27a" ${sw(1.3)}/>${limb("M11 -40 Q16 -30 10 -24", SUIT)}${kimHead("nerv")}</g>`,
    shoe: () => `${kimLegs("crouch")}<g class="k-up" transform="translate(4 14) rotate(30)">${kimTorso()}${limb("M-11 -40 Q-10 -24 -4 -16", SUIT)}${limb("M11 -40 Q12 -24 8 -18", SUIT)}${kimHead("nerv")}</g><path class="lace" d="M4 -4 q4 -6 8 0 q-4 4 -8 0" fill="none" stroke="#fff" stroke-width="1.6"/>`,
    dust: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-16 -30 -10 -25", SUIT)}${limb("M11 -40 Q22 -46 20 -56", SUIT)}<g class="duster"><path d="M20 -56 l6 -10" stroke="#b08454" stroke-width="3"/><circle cx="27" cy="-68" r="6.5" fill="#ffb1d0" ${sw(1.5)}/></g>${kimHead("calm")}</g><g class="puff"><circle cx="35" cy="-74" r="3" fill="#ddd"/><circle cx="40" cy="-68" r="2" fill="#ddd"/></g>`,
    file: () => `${kimLegs()}<g class="k-up">${kimTorso()}<rect x="-19" y="-47" width="12" height="18" fill="#ffd34d" ${sw(1.5)}/><rect x="-6" y="-47" width="12" height="18" fill="#6fb5ff" ${sw(1.5)}/><rect x="7" y="-47" width="12" height="18" fill="#ff8a7a" ${sw(1.5)}/>${kimHead("shut")}</g>`,
    phone: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-10 -32 -3 -34", SUIT)}${limb("M11 -40 Q10 -32 3 -34", SUIT)}<rect x="-5.5" y="-43" width="11" height="15" rx="2" fill="#222" ${sw(1.5)}/><rect class="glow" x="-3.8" y="-41.4" width="7.6" height="11" fill="#9ff"/><g transform="translate(0 4)">${kimHead("shut")}</g></g>`,
    coffee: () => `${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 Q-16 -30 -10 -25", SUIT)}${limb("M11 -40 Q14 -50 6 -52", SUIT)}<path d="M2 -59 h9.5 l-1 10.5 h-7.5z" fill="#fff" ${sw(1.5)}/><path class="steam" d="M5 -63 q-2 -4 1 -7 M9 -63 q-2 -4 1 -7" fill="none" stroke="#bbb" stroke-width="1.5"/>${kimHead("calm")}</g>`,
    doze: () => `${kimLegs()}<g class="k-up nod">${kimTorso()}${limb("M-11 -40 Q-16 -30 -10 -25", SUIT)}${limb("M11 -40 Q16 -30 10 -25", SUIT)}${kimHead("shut")}<text class="zz" x="15" y="-80" font-size="11" font-weight="900" fill="#6a7fd0">z</text><text class="zz z2" x="23" y="-88" font-size="9" font-weight="900" fill="#6a7fd0">z</text></g>`,
    cat: () => `<g transform="translate(0 30)"><g class="k-up"><ellipse cx="0" cy="-16" rx="23" ry="10.5" fill="${SHIRT}" ${sw()}/>${kimHead("smug")}<path d="M-12 -73 l3 -9 5 6z M12 -73 l-3 -9 -5 6z" fill="#2e2622" ${sw(1.5)}/><path d="M21 -18 q14 -6 8 -20" fill="none" stroke="${O}" stroke-width="5"/><text x="19" y="-78" font-size="9" font-weight="900">야옹</text></g></g>`,
    mannequin: () => `<g class="stiff">${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 L-24 -48", SUIT)}${limb("M11 -40 L22 -30", SUIT)}<ellipse cx="0" cy="-60" rx="15" ry="15.5" fill="#f2efe8" ${sw()}/><path d="M-7 -61 h4.5 M3 -61 h4.5" ${sw(1.3)}/></g></g><path d="M-11 0 h22 M0 0 v4" ${sw(2.5)}/>`,
    poster: () => `<rect x="-25" y="-86" width="50" height="86" fill="#fff6cc" ${sw()}/><text x="-18" y="-73" font-size="8" font-weight="900" fill="#d43">안전 제일</text><g transform="scale(.8) translate(0 -2)">${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 L-18 -26", SUIT)}${limb("M11 -40 L18 -26", SUIT)}${kimHead("shut")}</g></g>`,
    movingplant: () => `<g class="glide">${POSE.plant()}</g><path d="M-19 2 h38" ${sw(1.3)} stroke-dasharray="3 4"/>`,
    copysync: () => `<g class="sync">${kimLegs()}<g class="k-up">${kimTorso()}${limb("M-11 -40 L-21 -44", SUIT)}${limb("M11 -40 L21 -44", SUIT)}${kimHead("shut")}</g></g><text class="ka" x="-31" y="-88" font-size="9" font-weight="900" fill="${O}">철컥</text>`,
  };
  function kimPose(id) {
    const f = POSE[id] || POSE.paper;
    return `<g class="kim pose p-${id}">${shade(0, 0, 18, 4.5, 0.25)}<g class="k-body">${f()}</g>${SWEAT.replace(/M16 -71/, "M18 -76").replace(/M-17 -68/, "M-20 -72")}</g>`;
  }

  /* ───────── 부장님 (책상 앞 의자 · 벽 쪽을 보고 일함) ─────────
   * 뒷모습(b-back) · 옆얼굴(b-side) · 앞모습(b-face) 세 겹. game.js 가 돌아본 정도에 따라 하나를 보이고
   * .boss 에 상태 클래스(bs-work · bs-cough · bs-chair · bs-glasses · bs-tie · bs-turn · bs-watch · bs-sleep · bs-phone · bs-shock · bs-angry · bs-grin)를 붙임
   */
  function bossBrows(type, y) {
    const id = type && type.id;
    if (id === "hawk") return `<path d="M-14 ${y - 1} l10 4 M14 ${y - 1} l-10 4" ${sw(3.4)}/>`;
    if (id === "sleepy") return `<path d="M-13 ${y + 1} q4.5 -2 9 1 M4 ${y + 2} q4.5 -3 9 -1" fill="none" ${sw(2.6)}/>`;
    // 부장님 고유 눈썹: 끝이 위로 솟은 두꺼운 송충이 눈썹
    return `<path d="M-15 ${y + 2} q3 -6 11 -2 l-1 2.4 q-5 -2.4 -10 1z M15 ${y + 2} q-3 -6 -11 -2 l1 2.4 q5 -2.4 10 1z" fill="#3a3a3a" ${sw(1.6)}/>`;
  }
  const chairBack = `<path d="M-22 -48 Q-24 -12 -18 -6 H18 Q24 -12 22 -48 Q0 -54 -22 -48Z" fill="#3b3d49" ${sw()}/><path d="M-17 -44 Q0 -48 17 -44" fill="none" stroke="#5f6476" stroke-width="3"/>`;
  function bossMini(type, opt) {
    opt = opt || {};
    const tc = (type && type.color) || "#c0504d";
    const id = type && type.id;
    const ear = id === "earphone" ? `<path d="M-17 -54 q-4 10 2 18" fill="none" ${sw(1.6)}/><circle cx="-17" cy="-52" r="3" fill="#fff" ${sw(1.3)}/><circle cx="17" cy="-52" r="3" fill="#fff" ${sw(1.3)}/>` : "";
    const hair = `<path d="M-16.5 -52 Q-17 -43 -9 -41 M16.5 -52 Q17 -43 9 -41" fill="none" stroke="#8a8a8a" stroke-width="4.5" stroke-linecap="round"/>`;
    const chair = opt.stand ? "" : chairBack;
    const body = `<path d="M-17 -8 Q-22 -30 -12 -39 L12 -39 Q22 -30 17 -8Z" fill="${BSUIT}" ${sw()}/><path d="M-6 -12 Q0 -6 8 -12 Q14 -24 0 -26 Q-12 -24 -6 -12Z" fill="#bcd2ee"/><path d="M-10 -39 L-11 -9 M10 -39 L11 -9" stroke="#c0504d" stroke-width="3"/>`;
    const arm = opt.arm ? `${limb(opt.arm, BSUIT, 6)}` : "";
    return `<g class="boss bs-work">
      ${opt.stand ? "" : shade(0, 2, 26, 6, 0.25)}
      ${opt.stand ? "" : `<path d="M-14 0 l-7 3 M14 0 l7 3 M0 0 v4" ${sw(2)}/>`}
      <g class="b-back">${chair}<g class="b-arm-l">${limb("M-18 -28 Q-27 -33 -21 -41", BSUIT, 6)}</g><g class="b-arm-r">${limb("M18 -28 Q27 -33 21 -41", BSUIT, 6)}</g><path d="M-16 -8 Q-21 -28 -13 -38 L13 -38 Q21 -28 16 -8Z" fill="${BSUIT}" ${sw()}/><path d="M-10 -36 L-11 -9 M10 -36 L11 -9" stroke="#c0504d" stroke-width="3"/><g class="b-head-b"><ellipse cx="0" cy="-54" rx="16.5" ry="16" fill="${BSK}" ${sw()}/>${hair}${ear}<ellipse class="shine" cx="-4" cy="-63" rx="6" ry="3" fill="#fff" opacity=".85"/><path d="M-9 -41 q9 4 18 0" fill="none" stroke="${BSK2}" stroke-width="2.4"/></g>
        <g class="b-cough"><path d="M-22 -70 q-6 -4 -10 0 M-24 -63 q-7 -2 -10 2" fill="none" stroke="#fff" stroke-width="2.6"/></g></g>
      <g class="b-side" opacity="0">${chair}<path d="M-12 -8 Q-16 -30 -10 -39 L10 -39 Q18 -26 14 -8Z" fill="${BSUIT}" ${sw()}/>
        <g class="b-head-s"><path d="M-14 -54 Q-14 -71 1 -71 Q16 -71 17 -55 Q18 -49 21 -46 Q18 -42 15 -41 Q8 -37 -4 -39 Q-15 -42 -14 -54Z" fill="${BSK}" ${sw()}/><path d="M-14 -50 Q-15 -43 -8 -41" fill="none" stroke="#8a8a8a" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="6" y="-59" width="11" height="8" rx="2.4" fill="#fff" stroke="#5a3010" stroke-width="2.6"/><circle class="b-eye" cx="13.5" cy="-55" r="2" fill="${O}"/><path d="M-12 -56 L6 -56" stroke="#5a3010" stroke-width="2"/>
        <ellipse class="shine" cx="0" cy="-65" rx="6" ry="3" fill="#fff" opacity=".85"/><path d="M6 -64 q6 -4 11 -1" fill="none" ${sw(3)}/><path d="M12 -44 q4 -1 6 1" ${sw(1.8)}/></g></g>
      <g class="b-face" opacity="0">${chair}${body}
        <path d="M-5 -39 L0 -33 L5 -39Z" fill="#fff" ${sw(1.3)}/><path d="M-2 -36 h4 l1.5 13 -3.5 3 -3.5 -3z" fill="${tc}" ${sw(1.3)}/>
        <g class="b-head-f"><ellipse cx="-17" cy="-53" rx="3" ry="4.5" fill="${BSK}" ${sw(1.6)}/><ellipse cx="17" cy="-53" rx="3" ry="4.5" fill="${BSK}" ${sw(1.6)}/><ellipse cx="0" cy="-54" rx="17" ry="16.5" fill="${BSK}" ${sw()}/>${hair}${ear}
        <ellipse class="shine" cx="-5" cy="-65" rx="6" ry="2.8" fill="#fff" opacity=".9"/><circle cx="5" cy="-67" r="1.6" fill="#fff"/>
        <g class="b-brow">${bossBrows(type, -65)}</g>
        <g class="b-glass"><rect x="-13.5" y="-60" width="11" height="8" rx="2.4" fill="#fff" stroke="#5a3010" stroke-width="2.6"/><rect x="2.5" y="-60" width="11" height="8" rx="2.4" fill="#fff" stroke="#5a3010" stroke-width="2.6"/><path d="M-2.5 -57 h5" stroke="#5a3010" stroke-width="2"/></g>
        <g class="be-n"><circle class="b-eye" cx="-8" cy="-56" r="2" fill="${O}"/><circle class="b-eye" cx="8" cy="-56" r="2" fill="${O}"/></g>
        <g class="be-sq"><path d="M-12 -56 h8 M4 -56 h8" ${sw(2.4)}/></g>
        <g class="be-wide"><circle cx="-8" cy="-56" r="3.6" fill="#fff" ${sw(1.2)}/><circle cx="8" cy="-56" r="3.6" fill="#fff" ${sw(1.2)}/><circle cx="-8" cy="-56" r="1.3" fill="${O}"/><circle cx="8" cy="-56" r="1.3" fill="${O}"/></g>
        <path d="M-1 -51 q-3 5 1 6 q3 0 2 -2" fill="${BSK2}" ${sw(1.3)}/>
        <path d="M-7 -44.5 q3.5 -2.6 7 -.6 q3.5 -2 7 .6 q-3.5 2 -7 .4 q-3.5 1.6 -7 -.4z" fill="#4a3a2c"/>
        <g class="bm-n"><path d="M-3.5 -41 q3.5 1.6 7 0" fill="none" ${sw(1.6)}/></g>
        <g class="bm-o"><ellipse cx="0" cy="-40" rx="3.2" ry="3.6" fill="#7c2b2b" ${sw(1.3)}/></g>
        <g class="bm-grin"><path d="M-6 -42 q6 5 12 0z" fill="#fff" ${sw(1.4)}/></g>
        <g class="bm-angry"><path d="M-5 -39.5 q5 -3.6 10 0" fill="none" ${sw(1.8)}/></g>
        <g class="b-vein"><path d="M10 -68 l3 3 M15 -68 l-2 3 M12 -64 l1 -5" stroke="#e5484d" stroke-width="1.8" stroke-linecap="round"/></g></g>
        <g class="b-hands">${hand(-15, -14)}${hand(15, -14)}</g>${arm}</g>
      <g class="b-phone" opacity="0"><rect x="15" y="-66" width="9" height="16" rx="2" fill="#26262e" ${sw(1.5)}/><circle cx="19.5" cy="-61" r="1.8" fill="#6cf"/></g>
      <g class="b-zz"><text x="16" y="-76" font-size="11" font-weight="900" fill="#6a7fd0">z</text><text x="24" y="-85" font-size="9" font-weight="900" fill="#6a7fd0">z</text></g>
      <g class="b-ex"><text x="-4" y="-80" font-size="20" font-weight="900" fill="#e5484d" stroke="#fff" stroke-width="3" paint-order="stroke">!</text></g>
    </g>`;
  }

  /* 큰 부장님 얼굴 (발각 컷 · 결과 · 썸네일) — mood: shock|glare|squint|grin|smile|angry|smirk|laser|reflect */
  function bossFace(type, mood) {
    const tc = (type && type.color) || "#c0504d";
    mood = mood || "shock";
    const e = {
      shock: `<circle cx="-42" cy="-8" r="21" fill="#fff" ${sw(5)}/><circle cx="42" cy="-8" r="21" fill="#fff" ${sw(5)}/><circle cx="-40" cy="-6" r="7" fill="${O}"/><circle cx="40" cy="-6" r="7" fill="${O}"/><circle cx="-37" cy="-9" r="2.6" fill="#fff"/><circle cx="43" cy="-9" r="2.6" fill="#fff"/>`,
      glare: `<path d="M-62 -10 q20 -10 40 4 q-20 12 -40 -4z M22 -6 q20 -14 40 -4 q-20 16 -40 4z" fill="#fff" ${sw(5)}/><circle cx="-42" cy="-6" r="6" fill="${O}"/><circle cx="42" cy="-6" r="6" fill="${O}"/>`,
      squint: `<path d="M-62 -6 h38 M24 -6 h38" ${sw(7)}/>`,
      grin: `<path d="M-60 -6 q18 -18 36 0 M24 -6 q18 -18 36 0" fill="none" ${sw(6)}/>`,
      smile: `<path d="M-60 -2 q18 -14 36 0 M24 -2 q18 -14 36 0" fill="none" ${sw(5)}/>`,
      angry: `<path d="M-60 -14 l36 12 q-18 12 -36 -12z M60 -14 l-36 12 q18 12 36 -12z" fill="#fff" ${sw(5)}/><circle cx="-38" cy="-2" r="5" fill="${O}"/><circle cx="38" cy="-2" r="5" fill="${O}"/>`,
      smirk: `<path d="M-60 -4 q18 -10 36 0" fill="none" ${sw(6)}/><path d="M22 -10 q20 -10 40 2 q-20 10 -40 -2z" fill="#fff" ${sw(5)}/><circle cx="44" cy="-6" r="5" fill="${O}"/>`,
      laser: `<circle cx="-42" cy="-8" r="20" fill="#ff4b3a" ${sw(5)}/><circle cx="42" cy="-8" r="20" fill="#ff4b3a" ${sw(5)}/><circle cx="-42" cy="-8" r="9" fill="#fff3a0"/><circle cx="42" cy="-8" r="9" fill="#fff3a0"/>`,
      reflect: `<circle cx="-42" cy="-8" r="21" fill="#fff" ${sw(5)}/><circle cx="42" cy="-8" r="21" fill="#fff" ${sw(5)}/>`,
    }[mood] || "";
    const m = {
      shock: `<ellipse cx="0" cy="66" rx="22" ry="26" fill="#7a2020" ${sw(5)}/><ellipse cx="0" cy="78" rx="12" ry="8" fill="#ff7b7b"/>`,
      glare: `<path d="M-24 68 q24 -12 48 0" fill="none" ${sw(6)}/>`,
      squint: `<path d="M-20 66 q20 6 40 0" fill="none" ${sw(6)}/>`,
      grin: `<path d="M-42 54 q42 44 84 0 z" fill="#fff" ${sw(5)}/><path d="M-34 60 h68 M-20 56 v16 M0 56 v20 M20 56 v16" ${sw(2.5)}/>`,
      smile: `<path d="M-28 60 q28 22 56 0" fill="none" ${sw(6)}/>`,
      angry: `<path d="M-32 78 q32 -28 64 0 z" fill="#7a2020" ${sw(5)}/><path d="M-22 69 h44" stroke="#fff" stroke-width="5"/>`,
      smirk: `<path d="M-26 68 q30 10 52 -14" fill="none" ${sw(6)}/>`,
      laser: `<path d="M-24 68 q24 -10 48 0" fill="none" ${sw(6)}/>`,
      reflect: `<ellipse cx="0" cy="66" rx="14" ry="16" fill="#7a2020" ${sw(5)}/>`,
    }[mood] || "";
    const glass = mood === "reflect" ? [-42, 42].map((x) => `<g transform="translate(${x} 6) scale(.36)"><g class="kim walk st-fear">${kimLegs()}<g class="k-up">${kimTorso()}${kimHeadLive()}</g></g></g>`).join("") : "";
    const lens = mood === "reflect" ? `fill="#cfe9ff" fill-opacity=".5"` : `fill="none"`;
    const browUp = mood === "angry" || mood === "glare" || mood === "laser" ? ' transform="translate(0 8)"' : mood === "shock" ? ' transform="translate(0 -12)"' : "";
    return `<g class="bigboss m-${mood}">
      <path d="M-76 118 Q-86 150 -120 164 L120 164 Q86 150 76 118 Z" fill="${BSUIT}" ${sw(5)}/><path d="M-46 126 L-50 164 M46 126 L50 164" stroke="#c0504d" stroke-width="9"/>
      <path d="M-28 112 L0 148 L28 112Z" fill="#fff" ${sw(4)}/><path d="M-10 118 h20 l6 50 -16 12 -16 -12z" fill="${tc}" ${sw(4)}/><path d="M-6 128 l14 14 M-8 146 l16 14" stroke="#fff" stroke-width="3" opacity=".35"/>
      <ellipse cx="0" cy="10" rx="110" ry="118" fill="${BSK}" ${sw(6)}/>
      <path d="M62 -70 Q100 -30 96 30 Q90 80 50 104" fill="none" stroke="${BSK2}" stroke-width="16" opacity=".45"/>
      <ellipse cx="-108" cy="18" rx="16" ry="24" fill="${BSK}" ${sw(5)}/><ellipse cx="108" cy="18" rx="16" ry="24" fill="${BSK}" ${sw(5)}/>
      <path d="M-106 -10 Q-102 -52 -86 -62 M106 -10 Q102 -52 86 -62" fill="none" stroke="#8b8b8b" stroke-width="15" stroke-linecap="round"/>
      <ellipse class="shine" cx="-28" cy="-80" rx="32" ry="13" fill="#fff" opacity=".9" transform="rotate(-12 -28 -80)"/><ellipse cx="20" cy="-92" rx="9" ry="5" fill="#fff" opacity=".75"/><path class="spark" d="M44 -100 l4 -10 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4z" fill="#fff"/>
      <g${browUp}><path d="M-80 -36 q8 -22 34 -16 l14 10 q-28 -10 -48 6z M80 -36 q-8 -22 -34 -16 l-14 10 q28 -10 48 6z" fill="#3a3a3a" ${sw(3)}/></g>
      ${e}${glass}
      <rect x="-76" y="-34" width="64" height="46" rx="11" ${lens} stroke="#5a3010" stroke-width="9"/><rect x="12" y="-34" width="64" height="46" rx="11" ${lens} stroke="#5a3010" stroke-width="9"/><path d="M-12 -16 h24" stroke="#5a3010" stroke-width="8"/><path d="M-70 -27 l14 -2 M18 -27 l14 -2" stroke="#fff" stroke-width="4" opacity=".7"/>
      <path d="M-6 6 q-12 24 6 26 q12 0 9 -7" fill="${BSK2}" ${sw(4)}/>
      <path d="M-46 42 q23 -15 46 0 q23 -15 46 0 q-23 9 -46 2 q-23 7 -46 -2z" fill="#4a3a2c"/>
      ${m}
      <ellipse cx="-70" cy="38" rx="15" ry="8" fill="#ff8a7a" opacity=".45"/><ellipse cx="70" cy="38" rx="15" ry="8" fill="#ff8a7a" opacity=".45"/>
      ${mood === "shock" ? `<path class="sweatb" d="M92 -52 q8 14 0 18 q-8 -4 0 -18z" fill="#9adbff" ${sw(3)}/>` : ""}
      ${mood === "angry" ? `<path d="M58 -100 l10 10 M74 -104 v14 M86 -96 l-10 8" stroke="#e5484d" stroke-width="6" stroke-linecap="round"/>` : ""}
    </g>`;
  }

  /* ───────── 기울어진 탑뷰 가구 ─────────
   * 함수마다 { y: 앞 가장자리(정렬 기준), svg } · (x,y) = 바닥에 닿는 앞면 가운데
   */
  function box(x, y, w, d, h, c, noShadow) {
    const x0 = x - w / 2;
    return `${noShadow ? "" : `<ellipse cx="${x + 4}" cy="${y + 1}" rx="${w / 2 + 6}" ry="${Math.max(4, d * 0.4)}" fill="#2b1a10" opacity=".18" filter="url(#soft)"/>`}
      <rect x="${x0}" y="${y - h}" width="${w}" height="${h}" fill="${darken(c, 0.17)}" ${sw(2)}/>
      <rect x="${x0}" y="${y - h - d}" width="${w}" height="${d}" fill="${c}" ${sw(2)}/>
      <path d="M${x0 + 4} ${y - h - d + 3.5} h${w * 0.45}" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
  }
  const G = (y, svg, cls) => ({ y, svg: `<g${cls ? ` class="${cls}"` : ""}>${svg}</g>` });

  const F = {
    // 사무 책상 · 등 보이는 모니터(back) / 화면 보이는 모니터
    desk(x, y, o) {
      o = o || {};
      const c = o.c || "#c99a6b";
      const mon = o.back
        ? `<rect x="${x - 15}" y="${y - 70}" width="30" height="22" rx="3" fill="#4a4e5e" ${sw(1.8)}/><circle cx="${x}" cy="${y - 59}" r="3" fill="#62677a"/>`
        : `<rect x="${x - 15}" y="${y - 70}" width="30" height="22" rx="3" fill="#2b2f3d" ${sw(1.8)}/><rect class="mon" x="${x - 12.5}" y="${y - 67.5}" width="25" height="16" rx="1.5" fill="url(#mon)"/>`;
      return G(y, `${box(x, y, 74, 26, 22, c)}
        <rect x="${x - 33}" y="${y - 20}" width="20" height="18" rx="2" fill="${darken(c, 0.25)}" ${sw(1.6)}/><path d="M${x - 27} ${y - 14} h8 M${x - 27} ${y - 6} h8" ${sw(1.8)}/>
        ${mon}<path d="M${x} ${y - 48} v-1 M${x - 6} ${y - 46} h12" ${sw(2.4)}/>
        ${o.back ? "" : `<rect x="${x - 14}" y="${y - 44}" width="22" height="6" rx="1.5" fill="#e9ebf1" ${sw(1.4)}/><ellipse cx="${x + 14}" cy="${y - 41}" rx="3" ry="2.2" fill="#e9ebf1" ${sw(1.3)}/>`}
        ${o.papers === false ? "" : `<path d="M${x - 34} ${y - 43} h13 v-8 h-13z" fill="#fff" ${sw(1.3)}/><path d="M${x - 35} ${y - 47} h13 v-8 h-13z" fill="#fffbe8" ${sw(1.3)}/>`}
        ${o.mug ? `<rect x="${x + 22}" y="${y - 52}" width="7" height="8" rx="1.5" fill="${o.mug}" ${sw(1.3)}/>` : ""}
        ${o.name ? `<rect x="${x - 2}" y="${y - 19}" width="30" height="10" rx="2" fill="#f4ecd8" ${sw(1.2)}/><text x="${x + 13}" y="${y - 11.5}" text-anchor="middle" font-size="7" font-weight="900" fill="${O}">${o.name}</text>` : ""}`);
    },
    chair(x, y, c) {
      c = c || "#3b3d49";
      return G(y, `<ellipse cx="${x}" cy="${y}" rx="13" ry="4" fill="#2b1a10" opacity=".2"/><path d="M${x - 10} ${y} l-3 2 M${x + 10} ${y} l3 2 M${x} ${y - 6} v6" ${sw(2)}/><rect x="${x - 12}" y="${y - 14}" width="24" height="8" rx="3" fill="${c}" ${sw(1.8)}/><path d="M${x - 11} ${y - 14} Q${x - 12} ${y - 34} ${x} ${y - 34} Q${x + 12} ${y - 34} ${x + 11} ${y - 14}Z" fill="${darken(c, -0.3)}" ${sw(1.8)}/>`);
    },
    // 뒷모습 동료 (책상 앞에서 타자)
    worker(x, y, c, hair) {
      return G(y, `<ellipse cx="${x}" cy="${y}" rx="14" ry="4" fill="#2b1a10" opacity=".2"/><path d="M${x - 10} ${y} l-3 2 M${x + 10} ${y} l3 2" ${sw(2)}/>
        <g class="typing"><path d="M${x - 13} ${y - 8} Q${x - 15} ${y - 30} ${x - 8} ${y - 36} L${x + 8} ${y - 36} Q${x + 15} ${y - 30} ${x + 13} ${y - 8}Z" fill="${c}" ${sw(1.8)}/><path d="M${x + 4} ${y - 34} Q${x + 12} ${y - 26} ${x + 11} ${y - 10}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="4"/><circle cx="${x}" cy="${y - 45}" r="10.5" fill="${hair || "#2e2622"}" ${sw(1.8)}/><path d="M${x - 5} ${y - 51} q4 -3 8 -1" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none"/></g>
        <path d="M${x - 12} ${y - 6} Q${x - 13} ${y - 20} ${x} ${y - 20} Q${x + 13} ${y - 20} ${x + 12} ${y - 6}Z" fill="#40434f" ${sw(1.8)}/>`);
    },
    plant(x, y, s) {
      s = s || 1;
      return G(y, `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="2" cy="1" rx="15" ry="4.5" fill="#2b1a10" opacity=".2"/><path d="M-12 0 L-10 -20 L10 -20 L12 0Z" fill="#d07a4a" ${sw(2)}/><path d="M4 -19 L6 -1" stroke="#a85a32" stroke-width="3" opacity=".5"/><rect x="-12" y="-24" width="24" height="6" rx="2" fill="#e08f5c" ${sw(1.6)}/>
        <g class="leafs"><path d="M0 -24 q-20 -16 -24 -4 q10 6 24 4z M0 -24 q20 -20 24 -4 q-10 6 -24 4z M0 -24 q-6 -24 4 -32 q8 14 -4 32z M0 -24 q-14 -26 -6 -34 q4 16 6 34z" fill="#5fc46e" ${sw(1.7)}/><path d="M0 -24 q-12 -8 -20 -6 M0 -24 q12 -10 20 -6 M0 -26 q2 -14 3 -26" fill="none" stroke="#3f9a4f" stroke-width="1.3"/></g></g>`);
    },
    water(x, y) {
      return G(y, `<g transform="translate(${x} ${y})"><ellipse cx="2" cy="1" rx="14" ry="4" fill="#2b1a10" opacity=".2"/><rect x="-11" y="-36" width="22" height="36" rx="3" fill="#eef2f6" ${sw(2)}/><rect x="3" y="-36" width="8" height="36" fill="#d4dbe3"/><rect x="-11" y="-36" width="22" height="5" fill="#d6dde6" ${sw(1.4)}/><path d="M-9 -36 Q-12 -60 0 -62 Q12 -60 9 -36Z" fill="#8fd3ff" opacity=".9" ${sw(2)}/><path class="bub" d="M-2 -44 a2 2 0 1 0 .1 0" fill="#fff"/><path d="M-5 -54 q2 -4 5 -4" stroke="#fff" stroke-width="2.4" fill="none"/><rect x="-5" y="-26" width="4" height="5" fill="#4aa3ff"/><rect x="2" y="-26" width="4" height="5" fill="#ff6b6b"/><rect x="-7" y="-12" width="14" height="3" fill="#9aa3b0"/></g>`);
    },
    printer(x, y) {
      return G(y, `<g transform="translate(${x} ${y})" class="printer">${box(0, 0, 56, 20, 34, "#e4e8ee")}<rect x="-23" y="-64" width="46" height="12" rx="3" fill="#cfd5de" ${sw(1.8)}/><rect x="14" y="-62" width="8" height="6" rx="1" fill="#2b3040"/><rect x="-20" y="-24" width="40" height="7" rx="1.5" fill="#bcc3ce" ${sw(1.4)}/><path d="M-20 -12 h40" stroke="#9aa3b0" stroke-width="1.5"/><circle class="pled" cx="18" cy="-44" r="2.8" fill="#5bd36a" ${sw(1)}/><g class="pout"><rect x="-13" y="-52" width="26" height="14" fill="#fff" ${sw(1.3)}/><path d="M-9 -48 h18 M-9 -44 h12" stroke="#9aa3b8" stroke-width="1.2"/></g><g class="pstack"><rect x="-18" y="-6" width="20" height="5" fill="#fff" ${sw(1)}/></g></g>`);
    },
    door(x, y, label) {
      return G(y - 30, `<g transform="translate(${x} ${y})"><rect x="-25" y="-70" width="50" height="70" rx="3" fill="#7d5636" ${sw(2.2)}/><rect x="-21" y="-66" width="42" height="66" rx="2" fill="#9a6d47" ${sw(1.8)}/><rect x="-16" y="-60" width="32" height="24" rx="2" fill="#b0825a" ${sw(1.4)}/><rect x="-16" y="-30" width="32" height="24" rx="2" fill="#b0825a" ${sw(1.4)}/><rect x="10" y="-35" width="7" height="3.5" rx="1.5" fill="#ffd34d" ${sw(1)}/>
        <g class="exit"><rect x="-19" y="-90" width="38" height="16" rx="3" fill="#29b45a" ${sw(1.8)}/><text x="0" y="-78.5" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">${label || "EXIT"}</text></g><path class="door-glow" d="M-30 4 h60" stroke="#7dffa8" stroke-width="5" opacity=".6"/></g>`);
    },
    fridge(x, y) { return G(y, `<g transform="translate(${x} ${y})">${box(0, 0, 36, 14, 70, "#f3f6f9")}<path d="M-18 -46 h36 M12 -64 v12 M12 -40 v12" ${sw(2)}/><rect x="-14" y="-78" width="10" height="7" fill="#ffd34d" ${sw(1)}/><circle cx="6" cy="-56" r="3" fill="#ff8a7a" ${sw(1)}/></g>`); },
    counter(x, y, w) {
      return G(y, `${box(x, y, w, 22, 30, "#e6dccb")}<rect x="${x - w / 2 + 4}" y="${y - 25}" width="${w - 8}" height="21" fill="#c9b8a0" ${sw(1.4)}/>${[...Array(Math.floor(w / 30))].map((_, i) => `<path d="M${x - w / 2 + 18 + i * 30} ${y - 18} h6" ${sw(1.8)}/><path d="M${x - w / 2 + 30 + i * 30} ${y - 25} v21" ${sw(1.2)}/>`).join("")}`);
    },
    microwave(x, y) { return G(y + 30, `<g transform="translate(${x} ${y})" class="micro"><rect x="-24" y="-22" width="48" height="24" rx="3" fill="#e6e6e6" ${sw(2)}/><rect class="mwin" x="-20" y="-18" width="28" height="16" rx="2" fill="#ffe9a6" ${sw(1.3)}/><rect x="12" y="-19" width="9" height="6" fill="#222"/><text class="mnum" x="16.5" y="-14.3" text-anchor="middle" font-size="5.5" font-weight="900" fill="#f44"></text><circle cx="16.5" cy="-7" r="2.6" fill="#555"/></g>`); },
    coffee(x, y) { return G(y + 30, `<g transform="translate(${x} ${y})"><rect x="-13" y="-36" width="26" height="36" rx="3" fill="#3a3a44" ${sw(2)}/><rect x="-9" y="-32" width="18" height="8" fill="#6fd3ff"/><rect x="-6" y="-16" width="12" height="2" fill="#999"/><path d="M-3 -10 h6 l-1 8 h-4z" fill="#fff" ${sw(1.2)}/><path class="steam" d="M-1 -14 q-2 -4 1 -7" stroke="#bbb" stroke-width="1.4" fill="none"/></g>`); },
    table(x, y, w) { w = w || 60; return G(y, `${box(x, y - 6, w, 26, 6, "#d9b48a")}<path d="M${x - w / 2 + 6} ${y - 6} v8 M${x + w / 2 - 6} ${y - 6} v8" ${sw(3)}/><circle cx="${x - 8}" cy="${y - 22}" r="5" fill="#fff" ${sw(1.3)}/><circle cx="${x + 10}" cy="${y - 20}" r="4" fill="#fff" ${sw(1.3)}/>`); },
    bookshelf(x, y, w) {
      w = w || 70;
      const n = Math.floor((w - 12) / 8);
      const books = (yy) => [...Array(n)].map((_, i) => `<rect x="${x - w / 2 + 6 + i * 8}" y="${yy - 14 + (i % 3) * 2}" width="6.5" height="${14 - (i % 3) * 2}" fill="${["#e05a5a", "#4a86d6", "#f2c14e", "#5fb97a", "#9a6ad6"][(i + yy) % 5]}" ${sw(1)}/>`).join("");
      return G(y, `${box(x, y, w, 12, 62, "#b98c5f")}<path d="M${x - w / 2} ${y - 40} h${w} M${x - w / 2} ${y - 20} h${w}" ${sw(1.6)}/>${books(y - 41)}${books(y - 21)}`);
    },
    // 낮은 칸막이 (가려지는 곳)
    partition(x, y, w, c) { c = c || "#8fa4c9"; return G(y, `${box(x, y, w, 6, 32, c)}<path d="M${x - w / 2 + 4} ${y - 30} v28 M${x + w / 2 - 4} ${y - 30} v28" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><rect x="${x - 8}" y="${y - 26}" width="12" height="9" fill="#fff6a0" ${sw(1)}/>`, "cover"); },
    boxes(x, y) {
      return G(y, `<g transform="translate(${x} ${y})">${box(-10, 0, 30, 10, 26, "#c99a62")}${box(14, 0, 22, 9, 20, "#d6ab73", 1)}${box(-4, -26, 24, 8, 16, "#d6ab73", 1)}<path d="M-25 -20 h30 M3 -14 h22" stroke="#8c6236" stroke-width="1.5"/><rect x="-21" y="-10" width="8" height="5" fill="#fff" ${sw(0.8)}/></g>`, "cover");
    },
    sofa(x, y) { return G(y, `<g transform="translate(${x} ${y})">${box(0, 0, 76, 14, 18, "#8c5f9e")}<rect x="-38" y="-50" width="76" height="20" rx="6" fill="#a676b8" ${sw(2)}/><rect x="-43" y="-38" width="11" height="36" rx="4" fill="#7a4f8c" ${sw(1.8)}/><rect x="32" y="-38" width="11" height="36" rx="4" fill="#7a4f8c" ${sw(1.8)}/><rect x="-20" y="-44" width="14" height="10" rx="3" fill="#ffd34d" ${sw(1.3)}/></g>`); },
    trophy(x, y) { return G(y, `<g transform="translate(${x} ${y})">${box(0, 0, 40, 12, 50, "#6e4f33")}<rect x="-16" y="-58" width="32" height="44" fill="#bfe3f4" fill-opacity=".6" ${sw(1.4)}/><path d="M-7 -50 h12 l-2 10 h-8z" fill="#ffd34d" ${sw(1.3)}/><path d="M-3 -40 v6 h4 v-6" fill="#ffd34d" ${sw(1)}/><circle cx="9" cy="-26" r="4.5" fill="#ffd34d" ${sw(1.2)}/></g>`); },
    glassRoom(x, y, w, h) {
      const tbl = box(x + w / 2, y - h * 0.32, w * 0.6, 18, 8, "#9b7650", 1);
      const ppl = [0.3, 0.5, 0.7].map((k) => `<circle cx="${x + w * k}" cy="${y - h * 0.32 - 34}" r="8" fill="#2e2622" ${sw(1.4)}/>`).join("");
      return G(y - h, `<rect x="${x}" y="${y - h - 30}" width="${w}" height="${h + 30}" fill="#e9dcc6" ${sw(1.6)}/>${ppl}${tbl}<rect x="${x}" y="${y - h - 30}" width="${w}" height="30" fill="#bfe1f2" opacity=".6"/><text x="${x + 6}" y="${y - h - 18}" font-size="9" font-weight="900" fill="#2c5f7a">회의실 A · 회의 중</text>`);
    },
    glassFront(x, y, w) { return G(y, `<rect x="${x}" y="${y - 40}" width="${w}" height="40" fill="#cfe9f7" opacity=".42" ${sw(2)}/><path d="M${x + 14} ${y - 34} l30 0 M${x + w - 50} ${y - 30} l36 0" stroke="#fff" stroke-width="3" opacity=".85"/><path d="M${x} ${y - 20} h${w}" stroke="#7fb7d4" stroke-width="3" opacity=".6"/>`, "glassf"); },
    elevator(x, y) {
      return G(y - 60, `<g transform="translate(${x} ${y})"><rect x="-58" y="-104" width="116" height="104" rx="4" fill="#9aa3ad" ${sw(2)}/><g class="edoor"><rect class="el" x="-48" y="-92" width="48" height="92" fill="#d5dbe2" ${sw(1.8)}/><rect class="er" x="0" y="-92" width="48" height="92" fill="#d5dbe2" ${sw(1.8)}/><path d="M-36 -86 v76 M36 -86 v76" stroke="#fff" stroke-width="3" opacity=".5"/></g><rect x="-20" y="-124" width="40" height="17" rx="3" fill="#1d1d24" ${sw(1.6)}/><text class="efl" x="0" y="-111.5" text-anchor="middle" font-size="12" font-weight="900" fill="#ff8a3a">1</text><path class="earrow" d="M-14 -116 l3 -4 3 4z" fill="#ff8a3a"/><rect x="62" y="-60" width="12" height="24" rx="3" fill="#ddd" ${sw(1.6)}/><circle class="ebtn" cx="68" cy="-48" r="3.6" fill="#ffd34d" ${sw(1.2)}/></g>`);
    },
    bench(x, y) { return G(y, `${box(x, y, 64, 14, 12, "#a9825c")}<path d="M${x - 26} ${y} v4 M${x + 26} ${y} v4" ${sw(3)}/>`); },
    pillar(x, y) { return G(y, `${box(x, y, 34, 14, 104, "#c2c5cb")}<rect x="${x - 17}" y="${y - 38}" width="34" height="10" fill="#f2c230"/><path d="M${x - 17} ${y - 38} l10 10 M${x - 5} ${y - 38} l10 10 M${x + 7} ${y - 38} l10 10" stroke="#222" stroke-width="3"/><text x="${x}" y="${y - 70}" text-anchor="middle" font-size="12" font-weight="900" fill="#555">B2</text>`, "cover"); },
    car(x, y, c, mine) {
      return G(y, `<g transform="translate(${x} ${y})" ${mine ? 'class="mycar"' : ""}><ellipse cx="0" cy="2" rx="46" ry="8" fill="#000" opacity=".28" filter="url(#soft)"/>
        <path d="M-44 -12 Q-44 -28 -34 -30 L-24 -48 Q-20 -54 -12 -54 L14 -54 Q22 -54 26 -48 L36 -30 Q44 -28 44 -12 Q44 -2 38 -2 H-38 Q-44 -2 -44 -12Z" fill="${c}" ${sw(2.2)}/>
        <path d="M-20 -46 L-12 -50 L14 -50 L22 -46 L28 -32 L-26 -32Z" fill="#bfe3f4" ${sw(1.6)}/><path d="M0 -50 v18" ${sw(1.6)}/><path d="M-14 -46 l6 -2" stroke="#fff" stroke-width="2.4"/><path d="M-40 -16 h80" stroke="#000" stroke-opacity=".12" stroke-width="6"/>
        <rect x="-40" y="-24" width="12" height="6" rx="2" fill="#fff6c8" ${sw(1.2)}/><rect x="28" y="-24" width="12" height="6" rx="2" fill="#fff6c8" ${sw(1.2)}/><rect x="-12" y="-16" width="24" height="7" rx="1.5" fill="#fff" ${sw(1.2)}/>
        <rect x="-38" y="-4" width="14" height="8" rx="3" fill="#222"/><rect x="24" y="-4" width="14" height="8" rx="3" fill="#222"/>
        ${mine ? `<g class="exhaust" opacity="0"><circle cx="-50" cy="-6" r="6" fill="#ccc"/><circle cx="-60" cy="-12" r="4.5" fill="#ddd"/></g><text x="0" y="-62" text-anchor="middle" font-size="10" font-weight="900" fill="#fff" stroke="${O}" stroke-width="3" paint-order="stroke">내 차</text>` : ""}</g>`);
    },
    cone(x, y) { return G(y, `<ellipse cx="${x}" cy="${y}" rx="9" ry="3" fill="#000" opacity=".25"/><path d="M${x - 8} ${y} L${x} ${y - 22} L${x + 8} ${y}Z" fill="#ff8a3a" ${sw(1.6)}/><path d="M${x - 5} ${y - 8} h10" stroke="#fff" stroke-width="3"/>`); },
    cabinet(x, y) { return G(y, `${box(x, y, 34, 12, 50, "#9aa3b0")}<path d="M${x - 17} ${y - 34} h34 M${x - 17} ${y - 17} h34" ${sw(1.6)}/>${[42, 25, 8].map((d) => `<rect x="${x - 5}" y="${y - d}" width="10" height="3" rx="1.5" fill="#e9ebf1" ${sw(1)}/>`).join("")}`); },
    whiteboard(x, y) { return G(y, `<g transform="translate(${x} ${y})"><path d="M-28 0 l4 -12 M28 0 l-4 -12" ${sw(2)}/><rect x="-32" y="-58" width="64" height="46" rx="2" fill="#fff" ${sw(2)}/><path d="M-24 -46 l14 6 10 -10 14 12" stroke="#e5484d" stroke-width="2" fill="none"/><path d="M-24 -26 h30" stroke="#4a86d6" stroke-width="2"/><text x="10" y="-22" font-size="7" font-weight="900" fill="#4a86d6">실적!!</text></g>`); },
    ceoDoor(x, y) { return G(y, `<g transform="translate(${x} ${y})"><rect x="-28" y="-76" width="56" height="76" rx="3" fill="#5a331b" ${sw(2.2)}/><rect x="-22" y="-70" width="20" height="64" fill="#7d4c2a" ${sw(1.2)}/><rect x="2" y="-70" width="20" height="64" fill="#7d4c2a" ${sw(1.2)}/><circle cx="-5" cy="-36" r="2.5" fill="#ffd34d"/><circle cx="5" cy="-36" r="2.5" fill="#ffd34d"/><rect x="-22" y="-94" width="44" height="14" rx="2" fill="#d6b25a" ${sw(1.6)}/><text x="0" y="-84" text-anchor="middle" font-size="8.5" font-weight="900" fill="${O}">대표이사실</text></g>`); },
    cart2(x, y) { return G(y, `<g transform="translate(${x} ${y})">${box(0, -4, 44, 18, 8, "#7d8a99")}<circle cx="-15" cy="1" r="4" fill="#222"/><circle cx="15" cy="1" r="4" fill="#222"/>${box(-8, -12, 20, 8, 14, "#d6ab73", 1)}${box(10, -12, 16, 7, 10, "#c99a62", 1)}</g>`); },
    shelfRack(x, y) { return G(y, `${box(x, y, 60, 14, 70, "#8b95a3")}<path d="M${x - 30} ${y - 46} h60 M${x - 30} ${y - 22} h60" ${sw(1.6)}/>${box(x - 14, y - 48, 18, 6, 14, "#d6ab73", 1)}${box(x + 10, y - 48, 22, 6, 18, "#c99a62", 1)}${box(x - 6, y - 24, 30, 6, 14, "#d6ab73", 1)}`); },
    lockers(x, y) { return G(y, `${box(x, y, 66, 10, 60, "#7aa0c9")}${[0, 1, 2].map((i) => `<path d="M${x - 33 + i * 22} ${y - 60} v60" ${sw(1.4)}/><path d="M${x - 26 + i * 22} ${y - 52} h8 M${x - 26 + i * 22} ${y - 48} h8" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>`).join("")}`); },
    vending(x, y) { return G(y, `${box(x, y, 40, 14, 74, "#e5484d")}<rect x="${x - 15}" y="${y - 70}" width="22" height="44" fill="#cfe9f7" ${sw(1.4)}/>${[0, 1, 2].map((r) => [0, 1].map((c) => `<rect x="${x - 13 + c * 10}" y="${y - 66 + r * 14}" width="6" height="10" rx="2" fill="${["#ffd34d", "#5fb97a", "#4a86d6"][(r + c) % 3]}"/>`).join("")).join("")}<rect x="${x + 10}" y="${y - 60}" width="5" height="16" fill="#333"/>`); },
  };

  /* ───────── 뒤 배경 (벽 · 창 · 바닥 · 조명) ───────── */
  const THEME = {
    desk: { floor: "carpet", fc: "#9aa7b8", wall: "#e8e0d2", sign: "영업2팀" },
    printer: { floor: "tile", fc: "#dcdfe4", fc2: "#cfd3da", wall: "#e2e6ea", sign: "복사실", stripe: "#7fa7d6" },
    park: { floor: "carpet", fc: "#a2a1b8", wall: "#ece2d2", sign: "영업2팀" },
    pantry: { floor: "tile", fc: "#f3ede2", fc2: "#e0d6c4", wall: "#f5e9d1", sign: "탕비실", stripe: "#7fc9a6" },
    meeting: { floor: "wood", fc: "#c89f74", wall: "#dfe4e8", sign: "회의실" },
    robot: { floor: "carpet", fc: "#a3b39f", wall: "#e8e0d0", sign: "오픈 오피스" },
    ceo: { floor: "wood", fc: "#8f6545", wall: "#f0e3cc", sign: "임원실", wain: "#6e4428", gold: 1 },
    courier: { floor: "tile", fc: "#dad6ce", fc2: "#cbc6bc", wall: "#e3d9c9", sign: "사무실 입구", stripe: "#e8a54a" },
    call: { floor: "carpet", fc: "#8e9cb3", wall: "#e8e0d2", sign: "부장실 앞", bigWin: 1 },
    dinner: { floor: "carpet", fc: "#a69fbc", wall: "#ebe3d6", sign: "영업본부", banner: 1 },
    elevator: { floor: "marble", fc: "#ece8e0", fc2: "#d6cfc2", wall: "#cfd6dc", sign: "12F 엘리베이터 홀" },
    parking: { floor: "asphalt", fc: "#6f737b", wall: "#5d6168", sign: "B2 주차장" },
  };
  function floorPat(t) {
    if (t.floor === "carpet")
      return `<pattern id="fl" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="${t.fc}"/><rect width="24" height="24" fill="#000" opacity=".04"/><rect x="24" y="24" width="24" height="24" fill="#000" opacity=".04"/><path d="M0 .5 H48 M.5 0 V48" stroke="#000" stroke-opacity=".08" stroke-width="1.2"/><circle cx="10" cy="14" r=".8" fill="#fff" opacity=".2"/><circle cx="36" cy="30" r=".8" fill="#fff" opacity=".2"/></pattern>`;
    if (t.floor === "tile")
      return `<pattern id="fl" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${t.fc}"/><rect width="20" height="20" fill="${t.fc2}"/><rect x="20" y="20" width="20" height="20" fill="${t.fc2}"/><path d="M0 .5 H40 M.5 0 V40" stroke="#fff" stroke-opacity=".5"/></pattern>`;
    if (t.floor === "wood")
      return `<pattern id="fl" width="90" height="24" patternUnits="userSpaceOnUse"><rect width="90" height="24" fill="${t.fc}"/><path d="M0 .5 H90 M30 0 V12 M70 12 V24 M0 12 H90" stroke="#000" stroke-opacity=".15" stroke-width="1.3"/><path d="M8 6 q10 -2 18 0 M44 18 q12 -2 20 0" stroke="#fff" stroke-opacity=".14" stroke-width="1.5" fill="none"/></pattern>`;
    if (t.floor === "marble")
      return `<pattern id="fl" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="${t.fc}"/><path d="M0 1 H60 M1 0 V60" stroke="#fff" stroke-width="2"/><path d="M6 40 q14 -10 30 -4 q10 4 20 -6" stroke="${t.fc2}" stroke-width="1.5" fill="none"/></pattern>`;
    return `<pattern id="fl" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="${t.fc}"/><circle cx="12" cy="18" r="1" fill="#fff" opacity=".14"/><circle cx="44" cy="40" r="1.4" fill="#000" opacity=".14"/><path d="M30 50 q6 -3 12 0" stroke="#000" stroke-opacity=".1" fill="none"/></pattern>`;
  }
  function backdrop(st) {
    const t = THEME[st.id] || THEME.desk;
    const park = st.id === "parking";
    const now = new Date();
    const winY = 106;
    const winH = t.bigWin ? 86 : 70;
    let wall = "";
    if (park) {
      wall = `<rect x="-60" y="96" width="480" height="114" fill="#4c5058"/><path d="M-60 104 H420" stroke="#f2c230" stroke-width="6" stroke-dasharray="18 12"/><path d="M-60 140 H420 M-60 176 H420" stroke="#000" stroke-opacity=".15"/>
        <g class="ceil-lights">${[50, 180, 310].map((x) => `<rect x="${x - 30}" y="40" width="60" height="8" rx="3" fill="#fffbe0" ${sw(1.6)}/><path d="M${x - 40} 48 L${x - 70} 200 H${x + 70} L${x + 40} 48Z" fill="#fffbe0" opacity=".07"/>`).join("")}</g>
        <g transform="translate(250 150)"><rect x="-34" y="-16" width="68" height="24" rx="4" fill="#29b45a" ${sw(2)}/><text x="0" y="1" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">EXIT → 출구</text></g>`;
    } else {
      wall = [0, 1, 2, 3].map((i) => {
        const x = 14 + i * 88;
        return `<g><clipPath id="wc${i}"><rect x="${x}" y="${winY}" width="72" height="${winH}"/></clipPath><rect x="${x}" y="${winY}" width="72" height="${winH}" rx="3" fill="url(#sky)"/>
          <g clip-path="url(#wc${i})"><circle class="sun" cx="${x + 50}" cy="${winY + winH - 22}" r="12" fill="#ffd66b" opacity=".9"/><path d="M${x - 2} ${winY + winH} v-22 h10 v-12 h12 v16 h8 v-30 h14 v26 h10 v-14 h20 v36z" fill="url(#city)"/>
          ${[0, 1, 2, 3, 4].map((k) => `<rect class="lit" x="${x + 4 + k * 13}" y="${winY + winH - 16 + (k % 2) * 6}" width="3" height="3" fill="#ffe98a" opacity="0"/>`).join("")}
          <g class="cars-out c${i % 2}"><rect x="${x - 20}" y="${winY + winH - 5}" width="11" height="4" rx="1.5" fill="#ffde7a"/><rect x="${x + 44}" y="${winY + winH - 4}" width="9" height="3" rx="1.5" fill="#ff7b6b"/></g></g>
          <rect x="${x}" y="${winY}" width="72" height="${winH}" rx="3" fill="none" ${sw(2.2)}/><path d="M${x + 36} ${winY} v${winH}" ${sw(2)}/><rect x="${x - 3}" y="${winY + winH}" width="78" height="6" rx="2" fill="#f4efe6" ${sw(1.6)}/><path d="M${x + 5} ${winY + 8} l16 0 M${x + 5} ${winY + 13} l8 0" stroke="#fff" stroke-width="2.4" opacity=".55"/>
          <path d="M${x - 4} ${winY - 6} h80" ${sw(2)}/><rect x="${x - 6}" y="${winY - 8}" width="84" height="6" rx="2" fill="#cfc6b6" ${sw(1.4)}/></g>`;
      }).join("");
      if (t.banner) wall += `<g transform="translate(180 64)"><path d="M-80 -14 h160 l-8 14 8 14 h-160 l8 -14z" fill="#e5484d" ${sw(2)}/><text x="0" y="5" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">이번 달 실적 1위 달성!</text></g>`;
      if (t.gold) wall += `<g transform="translate(250 58)"><rect x="-26" y="-20" width="52" height="38" fill="#fff8e4" stroke="#d6b25a" stroke-width="5"/><circle cx="0" cy="-4" r="8" fill="#e9c6a3" ${sw(1.3)}/><path d="M-12 14 q12 -12 24 0" fill="#555"/></g>`;
    }
    const wain = t.wain ? `<rect x="-60" y="180" width="480" height="30" fill="${t.wain}"/><path d="M-60 180 H420" stroke="#d6b25a" stroke-width="3"/>` : `<rect x="-60" y="198" width="480" height="12" fill="${darken(t.wall, 0.14)}"/>`;
    const stripe = t.stripe ? `<rect x="-60" y="90" width="480" height="8" fill="${t.stripe}"/>` : "";
    const clock = park ? "" : `<g transform="translate(262 62)"><circle r="18" fill="#fff" ${sw(2.6)}/><circle r="15" fill="none" stroke="#ddd" stroke-width="1"/>${[0, 90, 180, 270].map((a) => `<path d="M0 -14 v3" ${sw(1.6)} transform="rotate(${a})"/>`).join("")}<path class="wc-h" d="M0 0 V-8.5" ${sw(3)}/><path class="wc-m" d="M0 0 V-13" ${sw(2)}/><path class="wc-s" d="M0 3 V-14" stroke="#e5484d" stroke-width="1.2"/><circle r="2" fill="${O}"/></g>`;
    const sign = park ? "" : `<g transform="translate(20 46)"><rect width="${Math.max(78, t.sign.length * 12 + 18)}" height="30" rx="5" fill="#3b2f25" ${sw(2)}/><text x="${Math.max(78, t.sign.length * 12 + 18) / 2}" y="20" text-anchor="middle" font-size="13" font-weight="900" fill="#ffe9b8">${t.sign}</text></g>`;
    const cal = park || t.banner || t.gold ? "" : `<g transform="translate(146 36)"><rect width="46" height="54" fill="#fff" ${sw(2)}/><rect width="46" height="13" fill="#e5484d" ${sw(2)}/><text x="23" y="10" text-anchor="middle" font-size="8" font-weight="900" fill="#fff">${now.getMonth() + 1}월</text><text x="23" y="42" text-anchor="middle" font-size="22" font-weight="900" fill="${O}">${now.getDate()}</text></g>`;
    const lights = park ? "" : `<g class="ceil-lights">${[60, 180, 300].map((x, i) => `<rect class="${i === 1 ? "flick" : ""}" x="${x - 36}" y="8" width="72" height="9" rx="3" fill="#fffbe8" ${sw(1.6)}/>`).join("")}</g>`;
    return `<defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop class="sky0" offset="0" stop-color="#ffb36b"/><stop class="sky1" offset="1" stop-color="#ffe3a6"/></linearGradient>
        <linearGradient id="city" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a7fa6"/><stop offset="1" stop-color="#4b4f72"/></linearGradient>
        <linearGradient id="mon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fe0ff"/><stop offset="1" stop-color="#4a86d6"/></linearGradient>
        <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${darken(t.wall, 0.1)}"/><stop offset="1" stop-color="${t.wall}"/></linearGradient>
        <linearGradient id="floorfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
        <radialGradient id="sunset" cx=".5" cy="0" r="1"><stop offset="0" class="glow0" stop-color="#ffb36b" stop-opacity=".22"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient>
        <filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="2.2"/></filter>
        ${floorPat(t)}</defs>
      <rect x="-60" y="-80" width="480" height="296" fill="url(#wallg)"/>${stripe}${wall}${wain}
      <rect x="-60" y="208" width="480" height="520" fill="url(#fl)"/><rect x="-60" y="208" width="480" height="520" fill="url(#floorfade)"/>
      <rect x="-60" y="206" width="480" height="5" fill="#000" opacity=".18"/>
      ${lights}${sign}${cal}${clock}
      <rect class="sunlight" x="-60" y="200" width="480" height="300" fill="url(#sunset)"/>`;
  }

  /* 단계별 공간: [가구, x, y, ...인자] — 길에서 너무 가까운 장식은 빠짐 (규칙에 쓰이는 물건 · 가림막은 늘 남김) */
  const DECOR = {
    desk: [["desk", 70, 640, { name: "김대리", mug: "#ffcf4d" }], ["worker", 300, 360, "#7a8fb8"], ["desk", 300, 338, { mug: "#e5484d" }], ["worker", 60, 360, "#b88f7a"], ["desk", 60, 338, {}], ["cabinet", 120, 262], ["whiteboard", 258, 262], ["plant", 20, 470, 0.9]],
    printer: [["bookshelf", 290, 256, 84], ["cabinet", 30, 262], ["shelfRack", 300, 640], ["boxes", 330, 540], ["cabinet", 120, 380]],
    park: [["worker", 250, 536, "#6aa36a", "#5a3a20"], ["desk", 90, 512, { mug: "#4a86d6" }], ["worker", 90, 534, "#c97a7a"], ["desk", 280, 300, {}], ["worker", 280, 322, "#7a8fb8"], ["cabinet", 30, 262], ["plant", 20, 640]],
    pantry: [["counter", 230, 452, 150], ["coffee", 270, 422], ["vending", 30, 300], ["chair", 214, 600, "#e08f5c"], ["chair", 286, 600, "#e08f5c"], ["plant", 120, 260, 0.8]],
    meeting: [["whiteboard", 300, 262], ["plant", 20, 640, 0.9], ["cabinet", 40, 262], ["lockers", 300, 640]],
    robot: [["desk", 160, 556, { mug: "#e5484d" }], ["worker", 160, 578, "#8fb88f"], ["desk", 190, 440, {}], ["worker", 190, 462, "#b8a07a"], ["desk", 290, 300, {}], ["desk", 80, 300, {}], ["worker", 80, 322, "#7a8fb8"]],
    ceo: [["ceoDoor", 300, 262], ["plant", 30, 262, 0.9], ["plant", 210, 640]],
    courier: [["cart2", 230, 640], ["desk", 140, 300, {}], ["worker", 140, 322, "#7a8fb8"], ["shelfRack", 40, 262], ["lockers", 300, 262]],
    call: [["bookshelf", 40, 256, 64], ["bookshelf", 310, 256, 64], ["sofa", 220, 540], ["plant", 290, 420]],
    dinner: [["desk", 90, 556, {}], ["worker", 90, 578, "#c98fb8"], ["desk", 250, 556, {}], ["worker", 250, 578, "#8fb8c9"], ["desk", 80, 300, {}], ["desk", 290, 300, {}], ["worker", 290, 322, "#b8b88f"]],
    elevator: [["plant", 30, 430, 0.9], ["vending", 330, 640]],
    parking: [["car", 60, 380, "#7aa7ff"], ["car", 140, 380, "#e8e8ee"], ["car", 60, 560, "#a6e07a"], ["cone", 200, 560], ["cone", 240, 640]],
  };
  function distToPath(pts, x, y) {
    let best = 1e9;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const dx = x1 - x0, dy = y1 - y0;
      const L = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L));
      best = Math.min(best, Math.hypot(x0 + dx * u - x, y0 + dy * u - y));
    }
    return best;
  }
  // 데이터 소품 (게임 규칙에 쓰는 것) → 새 그림
  function dataProp(name, a) {
    switch (name) {
      case "plant": return F.plant(a[0], a[1]);
      case "water": return F.water(a[0], a[1]);
      case "printer": return F.printer(a[0], a[1]);
      case "door": return F.door(a[0], a[1] + 30);
      case "fridge": return F.fridge(a[0], a[1]);
      case "microwave": return F.microwave(a[0], a[1] - 30);
      case "table": return F.table(a[0], a[1], 64);
      case "glassRoom": return [F.glassRoom(a[0], a[1], a[2], a[3]), F.glassFront(a[0], a[1], a[2])];
      case "sofa": return F.sofa(a[0], a[1]);
      case "trophy": return F.trophy(a[0], a[1]);
      case "boxes": return F.boxes(a[0], a[1]);
      case "elevator": return F.elevator(a[0], a[1]);
      case "bench": return F.bench(a[0], a[1]);
      case "pillar": return F.pillar(a[0], a[1]);
      case "myCar": return F.car(a[0], a[1] + 18, "#ff8a3a", true);
      case "parkDesk": return F.desk(a[0], a[1], { name: "박대리", mug: "#5fb97a" });
      default: return null;
    }
  }
  const COVER = { ceo: "plant", courier: "boxes", elevator: "plant", parking: "pillar" };
  const COVER_C = { desk: "#8fa4c9", printer: "#a8b4c4", park: "#9fb0d0", pantry: "#8cc7a8", meeting: "#a7c0d6", robot: "#a3b89f", call: "#9aa8c4", dinner: "#b3a5cc" };
  function scene(st, path) {
    const objs = [];
    const add = (r) => r && [].concat(r).forEach((o) => objs.push(o));
    for (const pr of st.props) {
      const [name, args] = pr.split(":");
      if (args) add(dataProp(name, args.split(",").map(Number)));
    }
    // 가려지는 구간에는 진짜로 가리는 물건 (판정과 그림이 같게)
    for (const [a, b] of st.cover) {
      const p0 = path.pointAt(a * path.L);
      const p1 = path.pointAt(b * path.L);
      const cx = (p0.x + p1.x) / 2;
      const y = Math.max(p0.y, p1.y) + 14;
      const w = Math.max(44, Math.abs(p1.x - p0.x) + 30);
      const kind = COVER[st.id] || "partition";
      if (kind === "partition") add(F.partition(cx, y, w, COVER_C[st.id]));
      else if (kind === "boxes") add(F.boxes(cx, y));
      else if (kind === "pillar") add(F.pillar(cx, y + 4));
      else for (let x = cx - w / 2 + 12; x <= cx + w / 2 - 10; x += 24) add(F.plant(x, y, 0.85));
    }
    for (const [fn, x, y, ...rest] of DECOR[st.id] || DECOR.desk) {
      if (y < 300 || distToPath(path.pts, x, y - 8) > 34) add(F[fn](x, y, ...rest));
    }
    return { back: backdrop(st), objs };
  }

  // 부장님 자리 (책상이 부장님 뒤 = 벽 쪽 · 모니터 등만 보임)
  function bossDesk(kind) {
    if (kind === "parking") return `<g transform="translate(0 -6)">${F.car(0, 0, "#3a3a44").svg}</g><text x="0" y="-68" text-anchor="middle" font-size="9" font-weight="900" fill="#fff" stroke="${O}" stroke-width="2.6" paint-order="stroke">부장님 차</text>`;
    if (kind === "elevator") return `<g transform="translate(0 -40)"><rect x="-30" y="-44" width="60" height="40" rx="2" fill="#f4f0e4" ${sw(2)}/><path d="M-24 -36 h48 M-24 -28 h34 M-24 -20 h44 M-24 -12 h26" stroke="#8a8a8a" stroke-width="1.4"/><text x="0" y="-48" text-anchor="middle" font-size="8" font-weight="900" fill="${O}">경제신문</text></g>`;
    return `<g transform="translate(0 -24)">${F.desk(0, 0, { back: 1, mug: "#c0504d" }).svg}</g><rect x="-22" y="-14" width="44" height="11" rx="2" fill="#2b2f3d" ${sw(1.4)}/><text x="0" y="-5.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#ffd34d">부장</text>`;
  }

  /* 움직이는 등장인물 */
  const person = (c, hair, face) => `<g>${shade(0, 0, 13, 3.5, 0.22)}${limb("M-5 -20 L-5 -3", "#4a4f63", 6)}${limb("M5 -20 L5 -3", "#4a4f63", 6)}<path d="M-12 -20 Q-15 -38 -9 -44 L9 -44 Q15 -38 12 -20Z" fill="${c}" ${sw()}/><circle cx="0" cy="-56" r="12.5" fill="${SK}" ${sw()}/><path d="M-13 -58 Q-13 -72 0 -71 Q13 -72 13 -58 Q4 -65 -13 -58z" fill="${hair}" ${sw(1.6)}/>${face || `<circle cx="-4.5" cy="-56" r="1.8" fill="${O}"/><circle cx="4.5" cy="-56" r="1.8" fill="${O}"/><path d="M-3 -50 q3 2 6 0" fill="none" ${sw(1.4)}/>`}</g>`;
  const robot = () => `<g class="robot">${shade(0, 0, 19, 5, 0.25)}<ellipse cx="0" cy="-5" rx="18" ry="8" fill="#5b6070" ${sw(2)}/><ellipse cx="0" cy="-9" rx="18" ry="8" fill="#eef0f5" ${sw(2)}/><ellipse cx="0" cy="-10" rx="9" ry="3.6" fill="#c7cdd8" ${sw(1.2)}/><circle class="rled" cx="10" cy="-10" r="2.2" fill="#5bd36a"/></g>`;
  const park = () => `<g class="parkguy">${person("#6aa36a", "#5a3a20")}<g class="park-eyes" opacity="0"><circle cx="-4.5" cy="-56" r="3.8" fill="#fff" ${sw(1.3)}/><circle cx="4.5" cy="-56" r="3.8" fill="#fff" ${sw(1.3)}/><circle cx="-4.5" cy="-56" r="1.4" fill="${O}"/><circle cx="4.5" cy="-56" r="1.4" fill="${O}"/></g><text x="0" y="-74" text-anchor="middle" font-size="8" font-weight="900" fill="${O}" stroke="#fff" stroke-width="2.4" paint-order="stroke">박대리</text></g>`;
  const ceo = () => `<g class="ceo">${person("#25252d", "#dcdcdc", `<circle cx="-4.5" cy="-56" r="1.8" fill="${O}"/><circle cx="4.5" cy="-56" r="1.8" fill="${O}"/><path d="M-8 -49 q8 4 16 0" fill="none" stroke="#bbb" stroke-width="2.4"/>`)}<path d="M-10 -44 L0 -30 L10 -44" fill="none" stroke="#d4a300" stroke-width="3"/><text x="0" y="-74" text-anchor="middle" font-size="8" font-weight="900" fill="${O}" stroke="#fff" stroke-width="2.4" paint-order="stroke">사장님</text></g>`;
  const courier = () => `<g class="courier">${person("#3a7bd5", "#222")}<rect x="-14" y="-74" width="28" height="7" rx="3" fill="#3a7bd5" ${sw(1.3)}/><g transform="translate(18 -24)">${box(0, 0, 22, 8, 14, "#c99a62", 1)}</g></g>`;
  const cart = () => `<g class="cart">${shade(0, 0, 30, 5, 0.22)}<g transform="translate(-6 0)">${box(0, 0, 40, 14, 30, "#6fb5ff", 1)}</g><circle cx="-18" cy="-1" r="4" fill="#222"/><circle cx="6" cy="-1" r="4" fill="#222"/><path d="M14 -40 h8 v-10" ${sw(2.5)} fill="none"/><g transform="translate(30 0) scale(.9)">${person("#9ad", "#444")}</g></g>`;
  const buddy = () => `<g class="buddy">${person("#c86", "#333")}<text x="0" y="-74" text-anchor="middle" font-size="8" font-weight="900" stroke="#fff" stroke-width="2.4" paint-order="stroke">최과장</text></g>`;

  W.SHArt = { kimWalk, kimPose, bossMini, bossDesk, bossFace, scene, robot, park, ceo, courier, cart, buddy, person, limb, sw, O, SK, SUIT, BSUIT, POSE, kimHead, kimTorso, kimLegs, F, box, THEME };
})(window);
