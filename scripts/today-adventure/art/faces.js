/** 표정 텍스처 (얼굴 앞면에 입힌다): node faces.js  → face-표정.png(주인공) · face-사람-표정.png */
const { chromium } = require("playwright");
const path = require("path");
const L = 178, R = 334, Y = 296; // 크고 낮은 눈 (아기 얼굴 비율)
const INK = "#43262c";
/** 사람마다 눈동자 색 셋 · 눈썹 색 */
const WHO = {
  "": { iris: ["#17408f", "#2f86dc", "#8fe6ff"], brow: "#7a4326" },
  "smith-": { iris: ["#7a3310", "#d9812a", "#ffdf8a"], brow: "#8a2e22", freckle: 1 },
  "guild-": { iris: ["#4a2a94", "#8a62dc", "#e0c4ff"], brow: "#2f3f73", lash: 1 },
  "cook-": { iris: ["#14604a", "#2fa876", "#b4f5c0"], brow: "#b07a2a", lash: 1 },
  "kid-": { iris: ["#4a2718", "#94552e", "#f0b878"], brow: "#4a332a", plaster: 1 },
  "elder-": { iris: ["#3a4a78", "#6f8ac0", "#cfe4ff"], brow: "#ffffff", old: 1 },
};
const eye = (x, f, w, id) => `<g transform="translate(${x},${Y}) scale(${f},1)">
  <path d="M-45,8 C-46,-46 -26,-72 2,-72 C32,-72 46,-42 45,8 C44,48 26,68 0,68 C-26,68 -44,48 -45,8Z" fill="#fffdfb"/>
  <ellipse cx="4" cy="2" rx="38" ry="63" fill="url(#i${id})"/><ellipse cx="4" cy="-4" rx="20" ry="35" fill="${w.iris[0]}"/><ellipse cx="4" cy="-4" rx="14" ry="27" fill="#1a1530"/>
  <path d="M-24,34 Q4,62 32,34 Q26,60 4,62 Q-18,60 -24,34Z" fill="${w.iris[2]}" opacity=".95"/>
  <path d="M-42,-14 C-38,-60 -18,-72 2,-72 C32,-72 42,-46 44,-14 C28,-44 -22,-46 -42,-14Z" fill="#2a1c40" opacity=".30"/>
  <ellipse cx="${-13 * f + 4}" cy="-28" rx="16" ry="20" fill="#fff"/><circle cx="${17 * f + 4}" cy="24" r="9" fill="#fff"/>
  <path d="M-51,4 C-54,-52 -30,-83 2,-83 C34,-83 52,-52 49,-8 C42,-46 28,-66 2,-66 C-26,-66 -42,-44 -42,2 Q-47,10 -51,4Z" fill="${INK}"/>
  ${w.lash ? `<path d="M-47,-26 Q-60,-30 -66,-42 M-50,-8 Q-62,-8 -70,-16" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"/>` : ""}</g>`;
const line = (d, w = 13) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const both = (d, w) => [[L, 1], [R, -1]].map(([x, f]) => `<g transform="translate(${x},${Y}) scale(${f},1)">${line(d, w)}</g>`).join("");
const face = (w, id) => {
  const brow = (a, y = 0) => (w.old ? "" : [[L, 1], [R, -1]].map(([x, f]) => `<path transform="translate(${x},${Y - 112 + y}) scale(${f},1)" d="M-24,${6 - a} Q0,-9 24,${a}" fill="none" stroke="${w.brow}" stroke-width="12" stroke-linecap="round"/>`).join(""));
  const eyes = eye(L, 1, w, id) + eye(R, -1, w, id);
  const mouth = '<path d="M238,376 Q247,388 256,377 Q265,388 274,376" fill="none" stroke="#8c3f38" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
  const laugh = '<path d="M229,372 Q256,381 283,372 Q282,418 256,420 Q230,418 229,372Z" fill="#a8353c" stroke="#6a2228" stroke-width="6" stroke-linejoin="round"/><path d="M240,406 Q256,392 272,406 Q266,418 256,418 Q246,418 240,406Z" fill="#ff9a94"/>';
  const base = [122, 390].map((x) => `<ellipse cx="${x}" cy="366" rx="37" ry="21" fill="#ff7f84" opacity=".50"/><path d="M${x - 14},360 l-5,12 M${x + 2},360 l-5,12 M${x + 18},360 l-5,12" stroke="#f0606c" stroke-width="5" stroke-linecap="round" opacity=".55"/>`).join("")
    + (w.freckle ? [[138, 352], [156, 362], [356, 362], [374, 352]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#c9774e"/>`).join("") : "")
    + (w.plaster ? '<g transform="rotate(-10 256 338)"><rect x="224" y="326" width="64" height="24" rx="12" fill="#ffe0a0" stroke="#c99a58" stroke-width="4"/><rect x="246" y="328" width="20" height="20" fill="#fff4d8"/></g>' : "");
  const smileEyes = both("M-44,16 Q0,-50 44,16", 15);
  return {
    open: base + eyes + brow(0) + mouth,
    smile: base + (w.old ? smileEyes : eyes) + brow(-2, -4) + (w.old ? "" : laugh),
    blink: base + both("M-42,6 Q0,42 42,6") + brow(0) + (w.old ? "" : id ? laugh : mouth),
    shout: base + eyes + brow(16, 16) + '<path d="M232,370 Q256,362 280,370 Q280,416 256,418 Q232,416 232,370Z" fill="#a8353c" stroke="#6a2228" stroke-width="6"/><path d="M241,404 Q256,392 271,404 Q265,416 256,416 Q247,416 241,404Z" fill="#ff9a94"/>',
    hurt: base + both("M-36,-26 L34,4 L-32,34", 15) + brow(-12, 12) + '<path d="M234,392 Q245,376 256,390 Q267,404 278,386" fill="none" stroke="#8c3f38" stroke-width="8" stroke-linecap="round"/>',
    happy: base + smileEyes + brow(-4) + laugh,
  };
};
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  let id = 0;
  for (const n in WHO) {
    const w = WHO[n], F = face(w, id);
    for (const k in F) {
      if (n && k !== "smile" && k !== "blink" && k !== "open") continue;
      await p.setContent(`<body style="margin:0"><svg width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="i${id}" x2="0" y2="1"><stop offset="0" stop-color="${w.iris[0]}"/><stop offset=".5" stop-color="${w.iris[1]}"/><stop offset="1" stop-color="${w.iris[2]}"/></linearGradient></defs>${F[k]}</svg>`);
      await p.screenshot({ path: path.join(__dirname, `out/face-${n}${k}.png`), omitBackground: true });
    }
    id++;
  }
  await b.close();
})();
