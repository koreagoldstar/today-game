/**
 * 오늘의 모험가 — 그림 (전부 직접 그린 SVG)
 *  윗단계 장비 아이콘 · 던전 카드 배경 · 이펙트. 캐릭터와 땅은 scripts/today-adventure/art (Blender) 에서 굽는다.
 */
window.ADV_ART = (() => {
  "use strict";
  const O = "#3a2546"; // 공통 외곽선
  let uid = 0;

  /** 그라데이션 모음과 자주 쓰는 모양 */
  function kit() {
    const k = "g" + ++uid + "_";
    const defs = [];
    const add = (s) => { const id = k + defs.length; defs.push(s.replace("ID", id)); return `url(#${id})`; };
    const lin = (a, b, x = 0, y = 1) => add(`<linearGradient id="ID" x1="0" y1="0" x2="${x}" y2="${y}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
    const rad = (a, b, c = b, cx = 0.36, cy = 0.26) => add(`<radialGradient id="ID" cx="${cx}" cy="${cy}" r="0.85"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`);
    const glow = (a, o = 0.8) => add(`<radialGradient id="ID"><stop offset="0" stop-color="${a}" stop-opacity="${o}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`);
    const P = (d, f, w = 4, s = O) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const E = (x, y, rx, ry, f, w = 4, s = O) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}"` : ""}/>`;
    const L = (d, c = O, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const sh = (d, c = "#fff", o = 0.4) => `<path d="${d}" fill="${c}" opacity="${o}"/>`; // 빛 · 그늘
    const at = (x, y, r, s, sc = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sc})">${s}</g>`;
    /** 반짝이는 눈 */
    const eye = (x, y, r, c = "#5b3a8c") => `<ellipse cx="${x}" cy="${y}" rx="${r * 0.78}" ry="${r}" fill="${lin("#24142e", c)}"/><circle cx="${x - r * 0.24}" cy="${y - r * 0.38}" r="${r * 0.32}" fill="#fff"/><circle cx="${x + r * 0.26}" cy="${y + r * 0.42}" r="${r * 0.16}" fill="#fff" opacity=".85"/>`;
    /** 빛나는 눈 (언데드 · 골렘) */
    const glowEye = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${glow(c, 0.75)}"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.85}" ry="${r}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.4}" ry="${r * 0.55}" fill="#fff"/>`;
    const blush = (x, y, r = 7, c = "#ff7f9c") => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="${c}" opacity=".5"/>`;
    return { defs, lin, rad, glow, P, E, L, sh, at, eye, glowEye, blush };
  }

  // ───────────────────────── 장비 5단계 색 ─────────────────────────
  // 숲 · 광산 · 묘지(달) · 용암 · 용
  const TIER = [
    { a: "#8fd46a", b: "#3f9448", c: "#ffe08a", m: "#d8b07a", d: "#8f5f3b", gem: "#6fe08a" },
    { a: "#cfd9e6", b: "#6f7f98", c: "#ffc94d", m: "#e8eef6", d: "#5d6b84", gem: "#5cd3ff" },
    { a: "#8f7be8", b: "#41307f", c: "#dfe6ff", m: "#c9c6f5", d: "#322559", gem: "#c9b6ff" },
    { a: "#ff8a4a", b: "#b32a2a", c: "#ffd34d", m: "#ff9d5c", d: "#7c1d24", gem: "#ff5a3c" },
    { a: "#4fd6c0", b: "#1d6f86", c: "#ffd866", m: "#fff0a8", d: "#c98a1e", gem: "#ffe14d" },
    { a: "#bfe6ff", b: "#5a8fd0", c: "#ffd98a", m: "#ffffff", d: "#8fa8d8", gem: "#7fe0ff" },
    { a: "#a8ecff", b: "#3a7fc4", c: "#f0fbff", m: "#e6f6ff", d: "#5a90c0", gem: "#8ff0ff" },
    { a: "#a86ff0", b: "#3a2080", c: "#ffe27a", m: "#d9b8ff", d: "#4a2a90", gem: "#ffd34d" },
  ];
  // 6~8단계(폭풍 · 서리 · 별)의 칼과 투구는 앞 단계 모양에 색을 돌려 입힌다: [모양, 색]
  const LIKE = { 5: [1, "hue-rotate(-12deg) saturate(1.5) brightness(1.08)"], 6: [2, "hue-rotate(-55deg) saturate(1.2) brightness(1.12)"], 7: [4, "hue-rotate(95deg) saturate(1.25)"] };

  /** 검: 손잡이가 (0,0), 위로 뻗음 */
  function sword(k, t) {
    const { P, E, L, lin, glow } = k;
    const hilt = (g, p) => P("M-3.5,-2 L-3.5,13 L3.5,13 L3.5,-2 Z", p, 3) + P("M-14,-6 Q0,-1 14,-6 L13,1 Q0,5 -13,1 Z", g, 3.2) + E(0, 16, 4.5, 4.5, g, 3);
    if (t === 0) return P("M-6.5,-5 L-6.5,-50 Q-5,-60 0,-65 Q5,-60 6.5,-50 L6.5,-5 Z", lin("#fff", "#a9bdd2", 1, 0), 3.4) + L("M0,-52 L0,-10", "#8ea4bd", 2) + hilt(lin("#e0a566", "#8f5f3b"), "#6b4128");
    if (t === 1) return P("M-9,-5 L-10,-54 L0,-70 L10,-54 L9,-5 Z", lin("#f4f8fd", "#7d8ea8", 1, 0), 3.4) + L("M0,-56 L0,-10", "#60708b", 3) + hilt(lin("#ffd76a", "#c98a1e"), "#4a5570") + E(0, -3, 3.6, 3.6, "#5cd3ff", 2.4);
    if (t === 2) return `<ellipse cx="4" cy="-40" rx="26" ry="42" fill="${glow("#b9a8ff", 0.5)}"/>` + P("M-5,-5 Q-16,-44 8,-76 Q4,-44 7,-5 Z", lin("#fdfcff", "#8d7be0", 1, 0), 3.4) + L("M0,-12 Q-6,-40 3,-62", "#fff", 2.4) + P("M-14,-9 A15,15 0 0 0 15,-9 A19,19 0 0 1 -14,-9 Z", "#e8e4ff", 3) + P("M-3.5,2 L-3.5,14 L3.5,14 L3.5,2 Z", "#41307f", 3) + E(0, 17, 4.5, 4.5, "#c9b6ff", 3);
    if (t === 3) return `<ellipse cx="0" cy="-42" rx="32" ry="46" fill="${glow("#ff8a2a", 0.6)}"/>` + P("M-11,-5 Q-17,-20 -10,-34 Q-16,-44 -9,-56 Q-9,-68 2,-80 Q3,-68 11,-58 Q8,-46 13,-36 Q9,-20 11,-5 Z", lin("#ffe27a", "#d8351f"), 3.6) + P("M-3,-9 Q-7,-34 1,-58 Q5,-34 4,-9 Z", "#fff3b8", 0, "none") + hilt(lin("#ff7a45", "#7c1d24"), "#3a1620") + E(0, -3, 4.2, 4.2, "#ffe14d", 2.4);
    return `<ellipse cx="0" cy="-44" rx="34" ry="52" fill="${glow("#ffe98a", 0.7)}"/>` + P("M-9,-5 L-11,-30 L-16,-36 L-10,-42 L-9,-64 L0,-84 L9,-64 L10,-42 L16,-36 L11,-30 L9,-5 Z", lin("#ffffff", "#5fd8cb", 1, 0), 3.6) + P("M0,-74 L4,-40 L0,-12 L-4,-40 Z", "#ffe27a", 1.6, "#c98a1e") + P("M-20,-14 Q-10,-2 0,-5 Q10,-2 20,-14 Q17,4 0,4 Q-17,4 -20,-14 Z", lin("#fff0a8", "#d8941e"), 3.2) + P("M-3.5,3 L-3.5,14 L3.5,14 L3.5,3 Z", "#1d6f86", 3) + E(0, 17, 5, 5, "#ff6b5a", 3) + E(0, -3, 4, 4, "#4fd6c0", 2.4);
  }

  /** 투구: 머리 중심 (0,0) · 머리 반지름 44 · 오른쪽을 봄 */
  function helmet(k, t) {
    const { P, E, L, lin, rad, sh, glow } = k;
    if (t === 0) return P("M-45,-8 Q-48,-50 0,-54 Q46,-52 48,-14 Q20,-26 -45,-8 Z", rad("#b8ec84", "#5cb452", "#37803f")) + P("M-50,-6 Q0,-30 56,-12 Q58,-4 50,-5 Q0,-20 -46,2 Q-54,2 -50,-6 Z", lin("#7fcf62", "#37803f")) + P("M-6,-50 Q-22,-78 4,-80 Q24,-74 6,-50 Z", rad("#d4f7a0", "#6cc355", "#3f9448"), 3.4) + L("M2,-54 Q4,-66 3,-74", "#37803f", 2.4) + sh("M-32,-24 Q-26,-42 -8,-45 Q-22,-36 -26,-22 Z");
    if (t === 1) return P("M-46,-10 Q-46,-54 2,-55 Q46,-54 48,-14 Z", rad("#ffe79a", "#ffc02e", "#d18413")) + P("M-52,-9 Q0,-24 58,-13 Q60,-4 52,-4 Q0,-14 -48,0 Q-56,-1 -52,-9 Z", lin("#ffd75e", "#c97b10")) + P("M-7,-54 L-7,-20 L7,-21 L7,-54 Z", "#e69a1c", 3) + E(24, -33, 21, 21, glow("#fff6c0", 0.9), 0) + E(24, -33, 11, 11, rad("#ffffff", "#fff2a8", "#ffd34d"), 3.4) + sh("M-34,-24 Q-28,-42 -12,-46 Q-24,-36 -27,-22 Z", "#fff", 0.6);
    if (t === 2) return P("M-52,26 Q-62,-54 0,-60 Q54,-56 50,-14 Q30,-28 6,-26 Q-30,-22 -32,34 Q-44,38 -52,26 Z", rad("#a795f5", "#5b46ae", "#33245f")) + P("M50,-14 Q30,-28 6,-26 Q-30,-22 -32,34", "none", 7, "#dfe6ff") + L("M50,-14 Q30,-28 6,-26 Q-30,-22 -32,34", O, 1.6) + P("M10,-52 A13,13 0 1 0 25,-36 A16,16 0 0 1 10,-52 Z", "#fff3b8", 3) + E(-22, -36, 2.6, 2.6, "#fff", 0) + E(-36, -14, 2, 2, "#fff", 0);
    if (t === 3) return P("M-20,-46 Q-58,-60 -56,-92 Q-40,-78 -30,-82 Q-30,-98 -10,-106 Q-12,-90 4,-84 Q20,-72 10,-48 Z", lin("#ffe27a", "#ff4b2b"), 3.6) + P("M-46,4 Q-52,-52 2,-55 Q48,-52 49,-14 L30,-18 L22,-8 L8,-20 L-30,-14 L-32,16 Q-42,16 -46,4 Z", rad("#ff9b6a", "#d23a2e", "#7c1d24")) + P("M8,-20 L16,-50 L24,-18 Z", "#ffd34d", 3) + sh("M-34,-22 Q-30,-42 -12,-47 Q-24,-36 -26,-20 Z");
    return P("M-26,-40 Q-60,-58 -50,-94 Q-34,-84 -30,-68 Q-24,-56 -8,-50 Z", lin("#fffbe0", "#e0a63a"), 3.6) + P("M22,-46 Q34,-74 60,-78 Q60,-56 42,-36 Z", lin("#fffbe0", "#e0a63a"), 3.6) + P("M-46,6 Q-52,-52 2,-55 Q48,-52 49,-14 L32,-20 L20,-12 L6,-22 L-30,-16 L-32,20 Q-42,18 -46,6 Z", rad("#a6f7e6", "#2fa9a4", "#17607a")) + P("M-2,-56 L12,-40 L6,-18 L-8,-18 L-12,-40 Z", lin("#fff0a8", "#e0a021"), 3.2) + E(0, -36, 6, 7, "#ff6b5a", 2.6) + sh("M-34,-22 Q-30,-42 -14,-47 Q-24,-36 -26,-20 Z", "#fff", 0.55);
  }

  // ───────────────────────── 장비 그림 (100×100) ─────────────────────────
  function item(slot, t) {
    const [f, tint] = (slot < 2 && LIKE[t]) || [t, ""], k = kit(), T = TIER[t], { P, E, L, lin, rad, sh, at, glow } = k;
    const badge = (x, y, s = 1) => at(x, y, 0, [
      P("M0,-9 Q11,-4 0,10 Q-11,-4 0,-9 Z", "#c9f79a", 2.4) + L("M0,-5 L0,7", "#3f9448", 1.6),
      P("M0,-10 L8,-3 L5,9 L-5,9 L-8,-3 Z", "#8fe6ff", 2.4) + L("M-8,-3 L0,0 L8,-3 M0,0 L0,9", "#fff", 1.4),
      P("M3,-10 A10,10 0 1 0 9,5 A12,12 0 0 1 3,-10 Z", "#fff3b8", 2.4),
      P("M0,-12 Q10,-2 7,6 Q3,12 -3,11 Q-10,7 -7,-1 Q-3,1 -3,-4 Q-2,-9 0,-12 Z", "#ffd34d", 2.4),
      E(0, 0, 10, 7.5, "#ffe14d", 2.4) + `<ellipse rx="2.4" ry="6.4" fill="${O}"/>`,
      P("M-9,8 Q-10,-6 9,-10 Q8,4 -3,6 Z", "#ffffff", 2.4) + L("M-9,9 L4,-5", "#5a8fd0", 1.6),
      L("M0,-10 L0,10 M-9,-5 L9,5 M-9,5 L9,-5", O, 5) + L("M0,-10 L0,10 M-9,-5 L9,5 M-9,5 L9,-5", "#e6fbff", 2.6),
      P("M0,-11 L3,-3.5 L11,-3 L5,2.5 L7,10.5 L0,6 L-7,10.5 L-5,2.5 L-11,-3 L-3,-3.5 Z", "#ffe14d", 2.4),
    ][t], s);
    let s;
    if (slot === 0) s = at(23, 78, 43, sword(k, f), [1.12, 1.06, 0.98, 0.94, 0.9][f]);
    else if (slot === 1) s = at(50, [68, 66, 60, 74, 70][f], 0, helmet(k, f), [0.82, 0.86, 0.74, 0.74, 0.78][f]);
    else if (slot === 2) s = P("M24,22 Q34,14 40,18 Q50,30 60,18 Q66,14 76,22 L90,38 L79,50 L75,46 L77,84 Q50,94 23,84 L25,46 L21,50 L10,38 Z", lin(T.a, T.b)) + P("M31,34 Q50,46 69,34 L68,60 Q50,70 32,60 Z", lin(T.m, T.a), 3.2) + P("M24,72 Q50,82 76,72 L77,82 Q50,91 23,82 Z", T.d, 3) + P("M43,74 L57,74 L57,86 L43,86 Z", T.c, 2.8) + badge(50, 50, 0.95) + sh("M28,28 L36,24 L33,66 L28,66 Z", "#fff", 0.35);
    else if (slot === 3) s = P("M30,52 Q16,44 20,34 Q28,28 36,40 L36,20 Q42,12 48,20 L49,17 Q56,10 61,19 L62,23 Q69,17 73,27 L74,56 Q72,66 66,70 L38,70 Q32,64 30,52 Z", rad(T.m, T.a, T.b)) + L("M48,21 L48,38 M61,22 L61,38", O, 3) + P("M31,68 L74,68 L79,88 Q52,95 26,88 Z", lin(T.c, T.d), 4) + badge(54, 54, 0.85) + sh("M38,24 Q42,18 45,22 L44,38 L39,40 Z");
    else if (slot === 4) s = P("M28,14 L58,14 L60,52 Q86,54 88,72 L88,80 L26,80 Z", lin(T.m, T.d)) + P("M22,80 L91,80 L89,89 L24,89 Z", O, 3) + P("M23,12 L63,12 L63,26 L23,26 Z", T.c, 3.6) + (t >= 3 ? P("M30,34 Q6,34 4,14 Q16,16 20,22 Q26,20 32,26 Z", lin(T.c, T.a), 3.2) : "") + badge(45, 50, 0.9) + L("M62,62 L70,58 M70,68 L78,63", O, 3) + sh("M31,30 L38,30 L38,72 L31,72 Z", "#fff", 0.35);
    else s = `<ellipse cx="50" cy="30" rx="34" ry="30" fill="${glow(T.gem, 0.6)}"/><circle cx="50" cy="62" r="24" fill="none" stroke="${O}" stroke-width="15"/><circle cx="50" cy="62" r="24" fill="none" stroke="${lin(T.c, T.d)}" stroke-width="8"/>` + L("M31,52 Q36,42 44,40", "#fff", 2.6) + P("M50,8 L68,22 L62,42 L38,42 L32,22 Z", rad("#ffffff", T.gem, T.b)) + L("M32,22 L68,22 M42,22 L50,40 L58,22", "rgba(255,255,255,.75)", 2) + badge(50, 27, 0.55);
    return wrap(s, k.defs, 100, 100, tint && `style="filter:${tint}"`);
  }

  const wrap = (s, defs, w, h, attr = "", top = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${w} ${h - top}" ${attr}><defs>${defs.join("")}</defs>${s}</svg>`;

  // ───────────────────────── 유물 · 유적 문양 (100×100) ─────────────────────────
  function relic(i) {
    const k = kit(), { P, E, L, lin, rad, glow } = k, star = "M50,14 L59,38 L85,40 L65,56 L72,82 L50,67 L28,82 L35,56 L15,40 L41,38 Z";
    const s = [
      () => P("M36,86 L40,40 L62,12 L66,44 L58,62 L62,86 Z", lin("#ffffff", "#8ea4bd", 1, 0)) + L("M52,30 L50,78", "#8ea4bd", 3),
      () => P("M30,18 Q78,20 72,58 Q66,86 44,88 Q62,62 44,48 Q30,38 30,18 Z", rad("#fffdf0", "#f0dcae", "#b08c4e")),
      () => P("M34,30 L66,30 L72,76 L28,76 Z", lin("#ffe9a8", "#ff9a3c")) + P("M28,20 L72,20 L66,32 L34,32 Z M24,76 L76,76 L76,86 L24,86 Z", "#8f5f3b") + P("M50,40 Q62,54 50,68 Q38,54 50,40 Z", "#fff6c0", 3),
      () => P("M14,66 Q18,24 50,22 Q82,24 86,66 Z", rad("#b8ec84", "#5cb452", "#37803f")) + L("M50,24 L50,64 M34,30 L30,64 M66,30 L70,64 M20,50 L80,50", "#37803f", 3) + P("M12,66 L88,66 L84,76 L16,76 Z", "#d8b07a"),
      () => P("M50,88 Q14,62 26,38 Q38,22 50,40 Q62,22 74,38 Q86,62 50,88 Z", rad("#d9a878", "#a86f45", "#6b4038")) + P("M50,36 Q48,14 70,12 Q70,30 50,36 Z", "#6cc355", 3.4),
      () => P("M16,34 L62,26 L86,40 L86,72 L40,82 L16,66 Z", lin("#e08a6a", "#a04a3a")) + L("M16,34 L40,48 L86,40 M40,48 L40,82", O, 3),
      () => P("M22,18 L72,18 Q80,18 80,26 L80,82 L28,82 Q20,82 22,74 Z", lin("#c98a5a", "#7a4a30")) + P("M34,30 L68,30 L68,46 L34,46 Z", "#fff0c8", 3) + L("M28,74 L80,74", "#fff0c8", 4),
      () => E(50, 50, 34, 34, rad("#ffd9a0", "#d8894a", "#8f4f2a")) + P("M42,42 L58,42 L58,58 L42,58 Z", "#6b3a20", 3) + E(50, 50, 26, 26, "none", 2.4, "#8f4f2a"),
      () => P("M18,24 L38,24 L38,54 Q38,66 50,66 Q62,66 62,54 L62,24 L82,24 L82,54 Q82,86 50,86 Q18,86 18,54 Z", lin("#ff7a6a", "#b32a3a")) + P("M18,24 L38,24 L38,38 L18,38 Z M62,24 L82,24 L82,38 L62,38 Z", "#e8eef6", 3.4),
      () => L("M50,8 L50,24", O, 4) + P("M22,54 Q22,22 50,22 Q78,22 78,54 Z", rad("#ffffff", "#8fd8ff", "#3f8fd0")) + L("M50,54 L50,70", O, 3) + P("M40,68 L60,68 L60,92 L40,92 Z", "#ffe9a8", 3),
      () => E(50, 50, 44, 44, glow("#8fe6ff", 0.8), 0) + L("M50,12 L50,88 M17,31 L83,69 M17,69 L83,31", O, 13) + L("M50,12 L50,88 M17,31 L83,69 M17,69 L83,31", "#d6f6ff", 6.5) + E(50, 50, 9, 9, "#fff", 3),
      () => E(50, 50, 48, 48, glow("#ffe98a", 0.9), 0) + P(star, rad("#fffbe0", "#ffe14d", "#e0a021")),
    ][i]();
    return wrap(s, k.defs, 100, 100);
  }
  const rune = (i) => { const k = kit(), { P, E, L } = k; return wrap([
    () => L("M50,8 L50,92 M8,50 L92,50 M20,20 L80,80 M20,80 L80,20", O, 11) + L("M50,8 L50,92 M8,50 L92,50 M20,20 L80,80 M20,80 L80,20", "#ffb03a", 5) + E(50, 50, 24, 24, "#ffd34d"),
    () => P("M64,14 A38,38 0 1 0 86,64 A32,32 0 0 1 64,14 Z", "#bcd2ff"),
    () => P("M50,8 L62,36 L92,39 L69,59 L76,89 L50,73 L24,89 L31,59 L8,39 L38,36 Z", "#ffe14d"),
    () => P("M50,8 Q94,40 50,92 Q6,40 50,8 Z", "#7fd67a") + L("M50,24 L50,88 M50,52 L66,40 M50,64 L34,50", "#37803f", 4),
  ][i](), k.defs, 100, 100); };

  return { kit, item, wrap, relic, rune, scenes: [] };
})();
