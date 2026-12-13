/* 부장님 몰래 퇴근하기 — 밸런스 시뮬레이션 (게임과 같은 engine.js 판정을 그대로 씀 · 결과를 꾸미지 않음)
 *
 *   node scripts/sim-sneak-home.js            단계마다 1000판 × 봇 2종 + 처음부터 끝까지 도전 횟수
 *   node scripts/sim-sneak-home.js 3000       단계마다 판 수
 *
 * 봇 = 사람 흉내: 반응 0.3초(±0.06) · 예고를 보면 손을 뗌 · 부장님이 일로 돌아가면 다시 누름
 *   lapse  : 예고 하나를 놓칠 확률 (처음 하는 사람 / 익숙해진 사람)
 *   rush   : 너무 일찍 다시 누를 확률
 */
"use strict";
const path = require("path");
global.window = undefined;
require(path.join(__dirname, "../games/sneak-home/data.js"));
require(path.join(__dirname, "../games/sneak-home/engine.js"));
const SH = globalThis.SH;
const E = globalThis.SHEngine;

const N = Number(process.argv[2]) || 1000;
const DT = 1 / 60;
const BOTS = {
  first: { lapse: 0.07, rush: 0.06, react: 0.3, learn: 0 }, // 처음 해 보는 사람
  adapted: { lapse: 0.035, rush: 0.03, react: 0.3, learn: 1 }, // 몇 번 해 본 사람 (단계 특수 규칙을 앎)
};

function gauss(r) {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

/* 봇 한 명이 한 단계 */
function playStage(R, n, bot, rr) {
  const S = E.startStage(R, n);
  let hold = true;
  let pending = null; // { at, to } 반응 시간 뒤에 hold 를 바꿈
  let resumeOk = 0;
  let ignoring = 0;
  const react = () => Math.max(0.18, bot.react + gauss(rr) * 0.06);
  let guard = 0;
  while (!S.result && guard++ < 60 * 120) {
    // 볼 수 있는 것: 화면 알림(fx) + 화면에 보이는 상태 (부장님 고개 · 특수 물건)
    for (const f of S.fx.splice(0)) {
      if (f.k === "cue") {
        const seen = rr() < (f.vis || 0.9) && rr() > bot.lapse;
        if (seen) pending = { at: S.t + react(), to: false };
        else ignoring = 1;
      }
    }
    const danger = S.watchers.some((w) => w.state === "warn" && ignoring === 0 || w.state === "turn" || w.state === "watch");
    // 고개가 돌아가는 게 보이면 (예고를 놓쳤어도) 반사적으로 멈춤
    if (S.watchers.some((w) => w.state === "turn") && hold && (!pending || pending.to)) pending = { at: S.t + react(), to: false };
    // 특수 규칙 (익숙한 사람만 미리 앎 · 처음인 사람도 눈에 보이면 반응)
    const sp = S.sp;
    let special = false;
    if (S.st.special === "park" && sp.eyes) special = true;
    if (S.st.special === "snitch" && sp.state === "look") special = true;
    if (S.st.special === "printer" && sp.state !== "idle") special = true;
    if (S.st.special === "microwave" && sp.warned) special = true;
    if (S.st.special === "courier" && (sp.state === "in" || sp.state === "shout")) special = true;
    if (S.st.special === "robot" && bot.learn) {
      const d = sp.p - E.prog(S);
      if (Math.abs(d) < 0.06 && Math.sign(d) !== Math.sign(sp.v)) special = true;
    }
    if (S.phase === "wait") special = true; // 엘리베이터 앞에선 가만히
    if (S.phase === "crank" && (sp.state === "steps" || sp.state === "window")) special = true;
    const busy = danger || special;
    if (!busy) {
      ignoring = 0;
      if (!hold && (!pending || pending.to === false && pending.at < S.t)) {
        if (!resumeOk) resumeOk = S.t + (rr() < bot.rush ? 0.05 : react());
        if (S.t >= resumeOk) {
          hold = true;
          resumeOk = 0;
          pending = null;
        }
      }
    } else {
      resumeOk = 0;
      if (special && hold && (!pending || pending.to)) pending = { at: S.t + react(), to: false };
    }
    if (pending && S.t >= pending.at) {
      hold = pending.to;
      if (!hold) pending = null;
    }
    if (S.phase === "wait") hold = hold && !special;
    E.step(S, DT, hold);
  }
  return S;
}

function stageStats(n, botKey) {
  const bot = BOTS[botKey];
  let ok = 0, t = 0, okN = 0, poses = 0, dist = 0;
  const reasons = {}, byBoss = {}, byEvent = {};
  for (let i = 0; i < N; i++) {
    const R = E.newRun({ seed: 1000 + i * 7 + n * 100003, allowHidden: true });
    const rr = E.rng(99 + i * 13 + n);
    const S = playStage(R, n, bot, rr);
    const b = (byBoss[R.boss.id] = byBoss[R.boss.id] || [0, 0]);
    b[1]++;
    for (const ev of S.events) {
      const k = (byEvent[ev.e.id] = byEvent[ev.e.id] || [0, 0]);
      k[1]++;
      if (S.result && S.result.ok) k[0]++;
    }
    if (S.result && S.result.ok) {
      ok++;
      b[0]++;
      t += S.t;
      okN++;
      poses += S.poses;
    } else {
      const k = S.result ? S.result.reason : "timeout";
      reasons[k] = (reasons[k] || 0) + 1;
      dist += E.prog(S);
    }
  }
  return { rate: ok / N, t: okN ? t / okN : 0, poses: okN ? poses / okN : 0, failDist: N - ok ? dist / (N - ok) : 0, reasons, byBoss, byEvent };
}

const pct = (x) => (x * 100).toFixed(1) + "%";
console.log(`부장님 몰래 퇴근하기 — 단계마다 ${N}판`);
const table = [];
const agg = { boss: {}, event: {} };
for (const st of SH.stages) {
  const a = stageStats(st.n, "first");
  const b = stageStats(st.n, "adapted");
  for (const [k, v] of Object.entries(b.byBoss)) {
    const g = (agg.boss[k] = agg.boss[k] || [0, 0]);
    g[0] += v[0];
    g[1] += v[1];
  }
  for (const [k, v] of Object.entries(b.byEvent)) {
    const g = (agg.event[k] = agg.event[k] || [0, 0]);
    g[0] += v[0];
    g[1] += v[1];
  }
  const top = Object.entries(b.reasons).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => `${k} ${v}`).join(", ");
  table.push({ n: st.n, name: st.name, first: pct(a.rate), adapted: pct(b.rate), sec: b.t.toFixed(1), poses: b.poses.toFixed(1), failAt: pct(b.failDist), fails: top });
  console.log(`${String(st.n).padStart(2)} ${st.name.padEnd(10)} 처음 ${pct(a.rate).padStart(6)} · 익숙 ${pct(b.rate).padStart(6)} · ${b.t.toFixed(1)}초 · 위장 ${b.poses.toFixed(1)}번 · 실패 지점 ${pct(b.failDist)} · ${top}`);
}
console.log("\n부장님별 (익숙한 봇 · 전 단계 합)");
for (const [k, v] of Object.entries(agg.boss)) console.log(`  ${k.padEnd(9)} ${pct(v[0] / v[1])} (${v[1]}판)`);
console.log("\n이벤트가 나온 판의 성공률 (익숙한 봇)");
for (const [k, v] of Object.entries(agg.event).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1])) console.log(`  ${k.padEnd(12)} ${pct(v[0] / v[1])} (${v[1]}판)`);

/* 처음부터 12단계까지: 몇 번 만에 다 깨나 (이어하기 없음 · 처음 3판은 '처음' 봇, 그다음은 '익숙' 봇) */
const RUNS = Math.max(200, Math.floor(N / 3));
const tries = [];
for (let i = 0; i < RUNS; i++) {
  let k = 0;
  let done = false;
  while (!done && k < 200) {
    k++;
    const bot = k <= 3 ? BOTS.first : BOTS.adapted;
    const R = E.newRun({ seed: 7 + i * 1009 + k * 31, allowHidden: true });
    const rr = E.rng(5 + i * 97 + k);
    let n = 1;
    for (; n <= 12; n++) {
      const S = playStage(R, n, bot, rr);
      E.finishStage(R, S);
      if (!S.result.ok) break;
    }
    if (n > 12) done = true;
  }
  tries.push(k);
}
tries.sort((a, b) => a - b);
const med = tries[Math.floor(tries.length / 2)];
const mean = tries.reduce((a, b) => a + b, 0) / tries.length;
console.log(`\n처음부터 끝까지 깨는 데 걸린 도전 횟수 (${RUNS}명): 중앙값 ${med}번 · 평균 ${mean.toFixed(1)}번 · 하위 25% ${tries[Math.floor(tries.length * 0.25)]} · 상위 75% ${tries[Math.floor(tries.length * 0.75)]}`);
if (process.argv.includes("--json")) console.log(JSON.stringify({ table, med, mean }));
