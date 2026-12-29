/**
 * 던전 권장 전투력 재기: node scripts/today-adventure/tune.js [--write]  (전사 기준)
 * 직업 견주기: node scripts/today-adventure/tune.js --jobs
 * 층마다 "그 레벨에 맞는 보통 장비를 낀 사람"의 레벨을 올려 가며, 자동 스킬 봇이 65% 넘게 이기는 첫 전투력을 찾는다.
 */
const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "../../games/today-adventure/balance.js");
const B = require(file);
const Battle = require("../../games/today-adventure/battle.js");

function hero(L, plus, rarMul, job = 0, x = null) { // x: 레벨 70 무렵이면 갖추는 특성 · 연구 · 펫 · 도감의 몫
  const s = { atk: 10 + (L - 1) * 3, def: 5 + (L - 1) * 2, hp: 100 + (L - 1) * 22, crit: 50, aspd: 100 };
  for (const sl of B.slots) for (const k in sl.main) s[k] += Math.floor(((sl.main[k][0] + sl.main[k][1] * L) * rarMul * (100 + 8 * plus)) / 100000);
  s.atk += Math.floor(L * 0.5); s.def += Math.floor(L * 0.5); s.hp += L * 3;
  const J = B.jobs[job]; // schema.sql 의 calc 와 같은 식
  for (const k in J.stat) s[k] = Math.floor((s[k] * J.stat[k]) / 100);
  if (x) { s.x = x; s.atk = Math.floor((s.atk * (1000 + x.atkp)) / 1000); s.def = Math.floor((s.def * (1000 + x.defp)) / 1000); s.hp = Math.floor((s.hp * (1000 + x.hpp)) / 1000); }
  s.job = job; s.crit = Math.min(600, s.crit + J.crit); s.aspd = Math.min(200, s.aspd);
  const sk = J.skills.map((k) => (L >= k.minLevel ? Math.min(10, 1 + Math.floor(L / 6)) : 0));
  const power = Math.floor(Math.floor(Math.floor((s.atk * 4 * s.aspd) / 100) * (1000 + Math.floor((s.crit * 7) / 10)) / 1000 * (x ? 1 + x.skd / 2000 + x.boss / 3000 : 1)) + s.def * 3 + Math.floor(s.hp / 2) + (sk.reduce((a, b) => a + b) - 1) * (10 + L));
  return { stats: s, skills: sk, power };
}
function rate(h, floor, auto = true, n = 40) {
  let w = 0, t = 0;
  for (let i = 0; i < n; i++) {
    const b = new Battle(B, { ...h, seed: 1000 + i * 7919 }, floor);
    while (!b.over) { if (auto) b.auto(); b.step(); }
    if (b.over === 1) { w++; t += b.t; }
  }
  return [w / n, w ? t / w / 10 : 0];
}
if (process.argv.includes("--traits")) {
  // 레벨 L 에 찍을 수 있는 점수를 한 갈래에 몰아 쓴 사람이, 같은 장비로 (자기 레벨 ± 조금) 보스를 상대로 이기는 비율과 피해 속도
  const g = B.grow, add = (x, k, v) => (x[k] = Math.min(g.cap[k] || 1e9, (x[k] || 0) + v));
  const spec = (L, j, b) => { let p = Math.floor((L - 10) / 2); const x = {}; for (const br of b < 0 ? [] : [b, (b + 1) % 3, (b + 2) % 3]) { const t = g.trait.jobs[j][br]; let used = 0; for (let i = 0; i < 3; i++) { const n = Math.min(5, p); if (n) add(x, t.nodes[i][0], n * t.nodes[i][1]); p -= n; used += n; if (i === 1 && used >= 10 && p > 0) { add(x, t.key[0], t.key[1]); p--; } } } return x; };
  for (const L of [20, 32, 44, 56]) for (let j = 0; j < B.jobs.length; j++) {
    const row = [-1, 0, 1, 2].map((b) => {
      const h = hero(Math.min(50, L), 8, 160, j), x = spec(L, j, b), s = h.stats;
      s.atk = Math.floor((s.atk * (1000 + (x.atkp || 0))) / 1000); s.def = Math.floor((s.def * (1000 + (x.defp || 0))) / 1000); s.hp = Math.floor((s.hp * (1000 + (x.hpp || 0))) / 1000); s.crit = Math.min(600, s.crit + (x.crit || 0)); s.aspd = Math.min(200, s.aspd + Math.floor(((x.aspd || 0) * B.jobs[j].stat.aspd) / 100)); s.x = x;
      let w = 0, n = 0; // 얼마나 센 적까지 이기나: 보스 힘을 조금씩 올려 반쯤 지는 자리
      const at = (k) => { const m = B.floors[Math.min(49, L - 1)], f = { waves: m.waves.map((q) => q.map((o) => ({ ...o, hp: Math.floor(o.hp * k), atk: Math.floor(o.atk * k) }))) }; return rate(h, f, true, 24)[0]; };
      let lo = 0.3, hi = 8; for (let i = 0; i < 7; i++) { const k = (lo + hi) / 2; at(k) >= 0.5 ? (lo = k) : (hi = k); }
      return lo.toFixed(2);
    });
    console.log(`Lv${L} ${B.jobs[j].name}`.padEnd(12), "특성 없음", row[0], " · ", g.trait.jobs[j].map((t, b) => `${t.name} ${row[b + 1]}`).join(" · "));
  }
  process.exit();
}
if (process.argv.includes("--jobs")) {
  // 같은 레벨 · 같은 장비로 층마다 이기는 비율과 걸린 시간, 한 마리 잡는 시간
  // --traits: 레벨만큼 특성을 찍은 다섯 직업 × 세 갈래를 무한의 탑에서도 견준다
  const J5 = B.jobs.map((_, j) => j), sum = J5.map(() => 0), hunt = J5.map(() => 0);
  for (const f of B.floors.filter((_, i) => i % 3 === 0 || i % 10 === 9)) {
    // 전사가 반쯤 이기는 자리를 찾아 견준다
    let L = Math.max(1, f.lv - 9), g = 0;
    const mk = (j) => hero(L, g, 125, j);
    while (L < B.maxLevel && rate(mk(0), f, true, 30)[0] < 0.5) (g < 10 && g < L / 5 ? g++ : L++);
    const w = J5.map((j) => rate(mk(j), f, true, 80)), m = B.mobs[f.d * 4 + 1];
    const kill = J5.map((j) => { const s = mk(j).stats, hit = ((s.atk * s.atk) / (s.atk + m.def)) * (1 + (s.crit * 0.7) / 1000); return (Math.ceil(m.hp / hit) * 100) / s.aspd; });
    w.forEach((q, j) => { sum[j] += q[0]; hunt[j] += kill[j] / kill[0]; });
    console.log(`${f.d + 1}-${f.f}`.padEnd(5), `Lv${L}+${g}`, w.map((q, j) => `${B.jobs[j].name} ${(q[0] * 100).toFixed(0)}% ${q[1].toFixed(0)}초 (전투력 ${mk(j).power})`).join(" · "));
  }
  console.log("평균 승률", sum.map((q) => q.toFixed(1)), "사냥 시간 합", hunt.map((q) => q.toFixed(1)));
  process.exit();
}
const out = [];
for (const f of B.floors) {
  let hit = null;
  for (let q = 0; q <= 60 && !hit; q++) {
    const L = Math.max(1, Math.min(B.maxLevel, f.lv - 9 + Math.floor(q / 4)));
    const deep = f.d > 4, h = hero(L, deep ? Math.min(10, 6 + Math.floor(q / 6)) : Math.min(10, (q % 4) * 1 + Math.floor(L / 12) + Math.max(0, Math.floor((q - 20) / 6))), deep ? 160 : f.lv < 8 ? 105 : 125, 0, deep ? { atkp: 150, defp: 120, hpp: 150, skd: 100, boss: 100 } : null);
    const [w, sec] = rate(h, f);
    if (w >= 0.65) hit = { L, p: h.power, w, sec, no: rate(h, f, false, 20)[0] };
  }
  out.push(hit ? hit.p : 0);
  console.log(`${f.d + 1}-${f.f}`.padEnd(5), hit ? `Lv${hit.L} 전투력 ${hit.p} 승률 ${hit.w} ${hit.sec.toFixed(0)}초 · 스킬 안 쓰면 ${hit.no}` : "못 깸");
}
for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + 5);
if (process.argv.includes("--write")) {
  const s = fs.readFileSync(file, "utf8").replace(/const floorPower = \[[\s\S]*?\];/, `const floorPower = [\n${B.dungeons.map((_, d) => "    " + out.slice(d * 10, d * 10 + 10).join(", ") + ",").join("\n")}\n  ];`);
  fs.writeFileSync(file, s);
  console.log("balance.js 에 적음");
}
