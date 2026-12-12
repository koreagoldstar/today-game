/* 화난 공룡 달래주기 — 그림 (이미지 파일 없이 SVG 코드로)
 *  DinoArt.dino({ color, spike, uid }) : 용용이 (표정 4단계는 svg 의 data-mood="0~3" 으로 바뀜)
 *  DinoArt.scene(name)                 : 상황별 배경 소품
 */
(() => {
  "use strict";

  /* ---------- 용용이 ---------- */
  function dino(o = {}) {
    const body = o.color || "#6cc96a";
    const dark = o.dark || "#3b8f45";
    const spike = o.spike || "#ff5a5f";
    const belly = o.belly || "#fff4c9";
    const u = o.uid || "d";
    return `<svg class="dino" viewBox="0 0 320 330" data-mood="0" aria-hidden="true">
  <defs>
    <radialGradient id="${u}-body" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${shade(body, 1.18)}"/><stop offset="1" stop-color="${body}"/></radialGradient>
    <radialGradient id="${u}-head" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(body, 1.22)}"/><stop offset="1" stop-color="${body}"/></radialGradient>
  </defs>
  <ellipse class="shadow" cx="160" cy="318" rx="92" ry="11" fill="rgba(0,0,0,.13)"/>
  <g class="hop">
    <!-- 꼬리 -->
    <g class="tail">
      <path d="M220 250 C 268 252 292 228 300 196 C 304 182 290 178 286 192 C 278 214 258 226 224 222 Z" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M262 236 l8 -16 l8 12 Z M282 214 l10 -12 l4 14 Z" fill="${spike}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <!-- 발 -->
    <g class="feet">
      <ellipse cx="118" cy="296" rx="34" ry="20" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4"/>
      <ellipse cx="202" cy="296" rx="34" ry="20" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4"/>
      <circle cx="104" cy="306" r="5" fill="#fff"/><circle cx="118" cy="309" r="5" fill="#fff"/><circle cx="132" cy="306" r="5" fill="#fff"/>
      <circle cx="188" cy="306" r="5" fill="#fff"/><circle cx="202" cy="309" r="5" fill="#fff"/><circle cx="216" cy="306" r="5" fill="#fff"/>
    </g>
    <!-- 몸 -->
    <g class="torso">
      <path d="M96 190 l-8 -10 l14 0 Z" fill="${spike}"/>
      <ellipse cx="160" cy="232" rx="84" ry="74" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4"/>
      <ellipse cx="160" cy="244" rx="52" ry="52" fill="${belly}"/>
      <path d="M126 226 q34 10 68 0 M122 248 q38 12 76 0 M128 270 q32 10 64 0" stroke="#f0d98e" stroke-width="4" fill="none" stroke-linecap="round"/>
      <!-- 팔 -->
      <g class="arm-l"><path d="M84 214 C 62 220 54 238 62 248 C 70 256 84 244 94 236 Z" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/></g>
      <g class="arm-r"><path d="M236 214 C 258 220 266 238 258 248 C 250 256 236 244 226 236 Z" fill="url(#${u}-body)" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/></g>
    </g>
    <!-- 머리 -->
    <g class="head">
      <!-- 등 가시 (머리 위) -->
      <g class="spikes" fill="${spike}" stroke="${dark}" stroke-width="4" stroke-linejoin="round">
        <path d="M118 62 Q 120 28 140 44 Q 132 54 132 64 Z"/>
        <path d="M146 50 Q 158 10 176 36 Q 166 46 166 56 Z"/>
        <path d="M178 54 Q 196 24 206 52 Q 196 58 192 66 Z"/>
      </g>
      <ellipse cx="160" cy="124" rx="94" ry="80" fill="url(#${u}-head)" stroke="${dark}" stroke-width="4"/>
      <ellipse cx="128" cy="86" rx="22" ry="12" fill="#fff" opacity=".28"/>
      <!-- 코 -->
      <!-- 코 (작고 낮게) -->
      <ellipse cx="152" cy="150" rx="3" ry="2.4" fill="${dark}" opacity=".7"/><ellipse cx="168" cy="150" rx="3" ry="2.4" fill="${dark}" opacity=".7"/>
      <!-- 볼터치 -->
      <g class="cheeks"><ellipse class="ck" cx="94" cy="152" rx="18" ry="11" fill="#ffadc0" opacity=".9"/><ellipse class="ck" cx="226" cy="152" rx="18" ry="11" fill="#ffadc0" opacity=".9"/></g>

      <!-- 0 화남(뾰로통): 짧은 눈썹 · 큰 눈 · 삐죽 내민 입 · 볼 빵빵 · 콧김 -->
      <g class="f f0">
        <path d="M104 100 Q 116 100 132 108" stroke="#4a3448" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <path d="M216 100 Q 204 100 188 108" stroke="#4a3448" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        ${eyes(118, 202, 130, -3)}
        <path d="M150 170 Q 155 162 160 168 Q 165 162 170 170" stroke="#4a3448" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="92" cy="156" rx="24" ry="16" fill="#ff8fa6" opacity=".85"/><ellipse cx="228" cy="156" rx="24" ry="16" fill="#ff8fa6" opacity=".85"/>
        <g class="steam">
          <circle class="puff p1" cx="148" cy="156" r="6" fill="#fff"/><circle class="puff p2" cx="172" cy="156" r="6" fill="#fff"/>
          <circle class="puff p3" cx="142" cy="164" r="4.5" fill="#fff"/><circle class="puff p4" cx="178" cy="164" r="4.5" fill="#fff"/>
        </g>
        <g class="mad" fill="none" stroke="#ff6f8a" stroke-width="4" stroke-linecap="round"><path d="M228 72 q6 6 0 12 M236 68 q-6 6 0 12 M226 76 h12"/></g>
      </g>
      <!-- 1 시무룩: 걱정 눈썹 · 촉촉한 큰 눈 · 작은 시옷 입 · 눈물 -->
      <g class="f f1">
        <path d="M104 108 Q 116 100 130 102" stroke="#4a3448" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M216 108 Q 204 100 190 102" stroke="#4a3448" stroke-width="5" fill="none" stroke-linecap="round"/>
        ${eyes(118, 202, 132, 3, true)}
        <path d="M150 172 Q 160 164 170 172" stroke="#4a3448" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path class="tear" d="M104 146 q-5 10 0 14 q5 -4 0 -14 Z" fill="#7cc6ff"/>
      </g>
      <!-- 2 살짝 웃음 -->
      <g class="f f2">
        <path d="M106 102 Q 118 96 130 100" stroke="#4a3448" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path d="M214 102 Q 202 96 190 100" stroke="#4a3448" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        ${eyes(118, 202, 128, 0)}
        <path d="M146 164 Q 153 172 160 166 Q 167 172 174 164" stroke="#4a3448" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <!-- 3 활짝 웃음: 눈웃음 · 동그랗게 벌린 입 · 반짝 -->
      <g class="f f3">
        <path d="M104 132 Q 118 112 132 132" stroke="#4a3448" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M188 132 Q 202 112 216 132" stroke="#4a3448" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M142 160 Q 160 158 178 160 Q 176 186 160 186 Q 144 186 142 160 Z" fill="#a8324a" stroke="#4a3448" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M148 176 Q 160 168 172 176 Q 168 185 160 185 Q 152 185 148 176 Z" fill="#ff9db1"/>
        <g class="sparkle" fill="#ffd34d"><path d="M64 84 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z"/><path d="M252 70 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z"/></g>
      </g>
    </g>
  </g>
</svg>`;
  }

  /** 아기처럼 크고 까만 눈 (반짝임 두 개) */
  function eyes(lx, rx, y, look = 0, wet = false) {
    const one = (x) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="17" fill="#2a2230"/>
      <ellipse cx="${x - 5 + look}" cy="${y - 7}" rx="5.5" ry="6" fill="#fff"/>
      <circle cx="${x + 5 + look}" cy="${y + 7}" r="2.6" fill="#fff" opacity=".9"/>${wet ? `<path d="M${x - 11} ${y + 9} q11 8 22 0" stroke="#9fd8ff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>` : ""}`;
    return one(lx) + one(rx);
  }

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join("")}`;
  }

  /* ---------- 상황별 소품 (뒤 배경 · viewBox 400×300) ---------- */
  const mini = (x, y, s, color, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <ellipse cx="0" cy="18" rx="22" ry="20" fill="${color}" stroke="#00000022" stroke-width="2"/>
    <circle cx="0" cy="-12" r="20" fill="${color}" stroke="#00000022" stroke-width="2"/>
    <path d="M-10 -30 l4 -10 l5 8 M2 -32 l5 -10 l4 9" fill="#ff8c8c"/>
    <circle cx="-7" cy="-14" r="3" fill="#333"/><circle cx="7" cy="-14" r="3" fill="#333"/>
    <path d="M-5 -3 q5 4 10 0" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M18 24 q16 2 20 -10" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round"/>
  </g>`;

  const SCENES = {
    talk: `${mini(60, 190, 1.1, "#8ec5ff")}${mini(340, 196, 1.05, "#ffb3d1", true)}
      <g font-family="Jua, sans-serif" font-size="30" fill="#5b6b8c" text-anchor="middle">
        <path d="M30 118 h56 a12 12 0 0 1 12 12 v22 a12 12 0 0 1 -12 12 h-28 l-10 12 l-2 -12 h-16 a12 12 0 0 1 -12 -12 v-22 a12 12 0 0 1 12 -12 Z" fill="#fff" stroke="#c9d6ee" stroke-width="3"/><text x="58" y="152">?</text>
        <path d="M310 124 h56 a12 12 0 0 1 12 12 v22 a12 12 0 0 1 -12 12 h-16 l-2 12 l-10 -12 h-28 a12 12 0 0 1 -12 -12 v-22 a12 12 0 0 1 12 -12 Z" fill="#fff" stroke="#c9d6ee" stroke-width="3"/><text x="338" y="158">?</text>
      </g>
      <g opacity=".55" fill="none" stroke-width="7" stroke-linecap="round"><path d="M110 70 a90 60 0 0 1 180 0" stroke="#ff7b7b"/><path d="M120 70 a80 52 0 0 1 160 0" stroke="#ffd06b"/><path d="M130 70 a70 44 0 0 1 140 0" stroke="#8be08b"/><path d="M140 70 a60 36 0 0 1 120 0" stroke="#7cc6ff"/></g>`,
    meat: `<rect x="250" y="200" width="140" height="14" rx="7" fill="#c98a54"/><rect x="262" y="214" width="10" height="70" fill="#a86d3d"/><rect x="368" y="214" width="10" height="70" fill="#a86d3d"/>
      <ellipse cx="320" cy="196" rx="54" ry="12" fill="#fff" stroke="#d9d3c4" stroke-width="3"/><ellipse cx="320" cy="194" rx="36" ry="6" fill="#f3efe6"/>
      <g transform="translate(300 186) rotate(-12)"><rect x="0" y="-4" width="40" height="8" rx="4" fill="#fff6e3" stroke="#d8c7a3" stroke-width="2"/><circle cx="0" cy="-5" r="6" fill="#fff6e3" stroke="#d8c7a3" stroke-width="2"/><circle cx="0" cy="5" r="6" fill="#fff6e3" stroke="#d8c7a3" stroke-width="2"/><circle cx="40" cy="-5" r="6" fill="#fff6e3" stroke="#d8c7a3" stroke-width="2"/><circle cx="40" cy="5" r="6" fill="#fff6e3" stroke="#d8c7a3" stroke-width="2"/></g>
      ${mini(56, 206, 0.8, "#a6e3a1")}<text x="72" y="150" font-family="Jua" font-size="22" fill="#5b6b8c">냠냠</text>`,
    rain: `<rect x="40" y="30" width="150" height="150" rx="14" fill="#9fb6d6" stroke="#fff" stroke-width="10"/><path d="M115 30 v150 M40 105 h150" stroke="#fff" stroke-width="8"/>
      <g fill="#dfe8f5"><ellipse cx="90" cy="60" rx="34" ry="16"/><ellipse cx="120" cy="54" rx="26" ry="18"/><ellipse cx="150" cy="62" rx="28" ry="14"/></g>
      <g class="rain-drops" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M60 80 l-4 12 M95 92 l-4 12 M130 84 l-4 12 M165 96 l-4 12 M78 124 l-4 12 M118 138 l-4 12 M155 128 l-4 12 M64 156 l-4 12 M142 160 l-4 12"/></g>
      <g transform="translate(320 120)"><path d="M-40 0 a40 40 0 0 1 80 0 Z" fill="#ff7b7b"/><path d="M-40 0 a40 40 0 0 1 80 0" fill="none" stroke="#e05555" stroke-width="3"/><path d="M0 0 v50 q0 10 -10 10" stroke="#555" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
    blocks: `<g stroke="#00000022" stroke-width="3">
      <rect x="40" y="236" width="46" height="46" rx="8" fill="#ff7b7b" transform="rotate(-14 63 259)"/><rect x="92" y="246" width="46" height="46" rx="8" fill="#ffd06b" transform="rotate(18 115 269)"/>
      <rect x="300" y="238" width="46" height="46" rx="8" fill="#7cc6ff" transform="rotate(10 323 261)"/><rect x="346" y="250" width="40" height="40" rx="8" fill="#8be08b" transform="rotate(-24 366 270)"/>
      <rect x="250" y="252" width="40" height="40" rx="8" fill="#c79bff" transform="rotate(30 270 272)"/><rect x="60" y="196" width="40" height="40" rx="8" fill="#8be08b" transform="rotate(40 80 216)"/></g>
      <g font-family="Jua" font-size="26" fill="#8a94a8"><text x="150" y="80">와르르!</text></g>`,
    race: `<path d="M0 270 Q 200 250 400 270 L 400 300 L 0 300 Z" fill="#e6a26b"/><path d="M0 282 Q 200 262 400 282" stroke="#fff" stroke-width="4" stroke-dasharray="14 10" fill="none"/>
      <rect x="330" y="120" width="8" height="150" fill="#777"/><g transform="translate(338 124)"><rect width="50" height="34" fill="#fff"/><rect width="12.5" height="17" fill="#333"/><rect x="25" width="12.5" height="17" fill="#333"/><rect x="12.5" y="17" width="12.5" height="17" fill="#333"/><rect x="37.5" y="17" width="12.5" height="17" fill="#333"/></g>
      ${mini(380, 248, 0.7, "#8ec5ff", true)}<g font-family="Jua" font-size="22" fill="#5b6b8c"><text x="20" y="90">🏁 결승선</text></g>`,
    toy: `${mini(320, 196, 1.05, "#ffcf7a", true)}
      <g transform="translate(268 222)"><rect x="-26" y="-14" width="52" height="22" rx="8" fill="#ff5a5f"/><rect x="-14" y="-28" width="28" height="18" rx="6" fill="#ff5a5f"/><rect x="-10" y="-25" width="20" height="10" rx="3" fill="#bfe6ff"/><circle cx="-14" cy="10" r="8" fill="#333"/><circle cx="14" cy="10" r="8" fill="#333"/></g>
      <circle cx="70" cy="262" r="24" fill="#7cc6ff" stroke="#00000022" stroke-width="3"/><path d="M48 256 q22 10 44 0" stroke="#fff" stroke-width="5" fill="none"/>`,
    doll: `<rect x="250" y="190" width="140" height="70" rx="16" fill="#f6c4d8"/><rect x="240" y="170" width="20" height="100" rx="8" fill="#c98a54"/><rect x="382" y="190" width="14" height="80" rx="6" fill="#c98a54"/>
      <path d="M260 196 q60 -26 126 0 v40 h-126 Z" fill="#fff" opacity=".9"/><ellipse cx="300" cy="186" rx="26" ry="12" fill="#fff"/>
      <g class="find-doll"><g transform="translate(330 196)"><circle cx="0" cy="-14" r="14" fill="#9fdc8c"/><ellipse cx="0" cy="6" rx="14" ry="12" fill="#9fdc8c"/><circle cx="-5" cy="-16" r="2.5" fill="#333"/><circle cx="5" cy="-16" r="2.5" fill="#333"/><path d="M-6 -26 l3 -6 l3 5 M1 -27 l3 -6 l3 6" fill="#ff8c8c"/></g></g>
      <g font-family="Jua" font-size="34" fill="#8a94a8"><text x="60" y="100">?</text><text x="110" y="70">?</text><text x="40" y="160">?</text></g>`,
    bed: `<rect x="20" y="20" width="150" height="130" rx="14" fill="#2d3a6b" stroke="#fff" stroke-width="8"/>
      <circle cx="120" cy="70" r="26" fill="#ffe28a"/><circle cx="132" cy="62" r="24" fill="#2d3a6b"/>
      <g fill="#fff8c4"><path d="M50 50 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z"/><path d="M70 110 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z"/><path d="M150 120 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z"/></g>
      <rect x="250" y="200" width="140" height="62" rx="14" fill="#9fb6ff"/><rect x="240" y="176" width="18" height="96" rx="8" fill="#8a6fd1"/><ellipse cx="290" cy="198" rx="26" ry="12" fill="#fff"/>
      <g font-family="Jua" font-size="26" fill="#9aa6c8"><text x="200" y="80">Z</text><text x="222" y="60" font-size="20">z</text></g>`,
    dentist: `<g transform="translate(320 150)"><path d="M-46 -50 Q 0 -74 46 -50 Q 60 -10 40 30 Q 30 70 18 70 Q 8 70 4 30 Q 0 16 -4 30 Q -8 70 -18 70 Q -30 70 -40 30 Q -60 -10 -46 -50 Z" fill="#fff" stroke="#c9d6ee" stroke-width="5"/>
      <circle cx="-16" cy="-20" r="5" fill="#333"/><circle cx="16" cy="-20" r="5" fill="#333"/><path d="M-12 0 q12 10 24 0" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/></g>
      <g transform="translate(70 230) rotate(-30)"><rect x="0" y="-6" width="110" height="12" rx="6" fill="#7cc6ff"/><rect x="84" y="-20" width="26" height="16" rx="4" fill="#fff" stroke="#c9d6ee" stroke-width="3"/></g>
      <g fill="#ffd34d"><path d="M240 70 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z"/></g>`,
    friend: `<rect x="300" y="120" width="26" height="150" rx="8" fill="#a8743f"/><circle cx="312" cy="110" r="60" fill="#7fcf86"/><circle cx="272" cy="130" r="36" fill="#8edb94"/><circle cx="352" cy="130" r="36" fill="#8edb94"/>
      ${mini(360, 220, 0.95, "#ffb3d1", true)}<g font-family="Jua" font-size="24" fill="#8a94a8"><text x="250" y="200">…</text></g>`,
  };

  function scene(name) {
    return `<svg class="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${SCENES[name] || ""}</svg>`;
  }

  window.DinoArt = { dino, scene, mini };
})();
