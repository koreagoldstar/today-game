"use strict";
/*
 * 부장님 몰래 퇴근하기: 진짜 Space 누르기(살금살금) · 떼기(멈춰서 위장)만 쓴다. 게임 상태(window.__SH_G)는 읽기만.
 * 판단은 scripts/sim-sneak-home.js 의 사람 흉내 봇과 같다: 예고 · 고개 돌림이 보이면 반응 시간 뒤 손을 떼고, 부장님이 일로 돌아가면 다시 누름.
 * 사람처럼 가끔 예고를 놓친다(lapse) — 판이 진행될수록 조금 더 (걸리는 만화 컷도 실제 플레이에서 나옴).
 */
const { sleep, rand } = require("../io");

const PEEK = () => {
  const G = window.__SH_G;
  if (!G) return null;
  const S = G.S;
  const vis = (id) => {
    const e = document.getElementById(id);
    return !!e && !e.hidden && e.offsetParent !== null;
  };
  return {
    screen: G.screen,
    intro: vis("intro"),
    result: vis("result"),
    caught: vis("caught"),
    cut: ["c-zoom", "c-say", "c-kim", "c-pen"].find(vis) || null,
    paused: !!G.paused,
    hold: !!G.hold,
    n: S ? S.n : 0,
    done: S ? (S.result ? (S.result.ok ? "ok" : "caught") : null) : null,
    phase: S && S.phase,
    special: S && S.st && S.st.special,
    sp: S && S.sp ? { state: S.sp.state, eyes: !!S.sp.eyes, warned: !!S.sp.warned } : {},
    w: S ? S.watchers.map((w) => w.state) : [],
  };
};

function busy(s) {
  if (s.w.some((x) => x === "warn" || x === "turn" || x === "watch")) return true;
  const sp = s.sp;
  if (s.special === "park" && sp.eyes) return true;
  if (s.special === "snitch" && sp.state === "look") return true;
  if (s.special === "printer" && sp.state && sp.state !== "idle") return true;
  if (s.special === "microwave" && sp.warned) return true;
  if (s.special === "courier" && (sp.state === "in" || sp.state === "shout")) return true;
  if (s.phase === "wait") return true;
  if (s.phase === "crank" && (sp.state === "steps" || sp.state === "window")) return true;
  return false;
}

module.exports = {
  id: "sneak-home",

  async start(io) {
    await io.page.waitForFunction(() => window.__SH_G && window.__SH_G.screen === "title", null, { timeout: 20000 });
    await sleep(1200);
    await io.click("#btn-run");
    await sleep(900);
    const s = await io.page.evaluate(PEEK);
    if (!s || s.screen !== "play") return false;
    io.mark("start", "6시 정각, 작전 개시", 0);
    return true;
  },

  async play(io) {
    const kb = io.page.keyboard;
    let down = false;
    const set = async (on) => {
      if (on === down) return;
      down = on;
      if (on) await kb.down("Space");
      else await kb.up("Space");
    };
    let lastN = 0;
    let lapse = 0.15;
    let ignoringUntil = 0;
    let wasBusy = false;
    let marked = null;
    while (io.running()) {
      const s = await io.page.evaluate(PEEK).catch(() => null);
      if (!s) {
        await sleep(50);
        continue;
      }
      if (s.result) {
        await set(false);
        await sleep(rand(1400, 2000));
        if (await io.visible("#r-again")) await io.click("#r-again");
        await sleep(900);
        marked = null;
        lapse = 0.15;
        continue;
      }
      if (s.screen !== "play" || s.caught) {
        await set(false);
        // 걸렸을 때 만화 컷 — 하이라이트가 컷 끝(벌칙)까지 담도록 컷마다 표시
        const beat = { "c-zoom": ["fail", "띠용!! 걸렸다", 3], "c-say": ["event", "부장님 한마디", 2], "c-pen": ["score", "벌칙 당첨!", 3] }[s.cut];
        if (s.caught && beat && marked !== s.cut) {
          marked = s.cut;
          io.mark(...beat);
        }
        await sleep(120);
        continue;
      }
      if (s.intro) {
        await set(false);
        await sleep(rand(1100, 1600));
        await kb.press("Space"); // 단계 소개 넘기기
        await sleep(400);
        continue;
      }
      if (s.done === "ok" && marked !== `ok${s.n}`) {
        marked = `ok${s.n}`;
        io.mark("score", `${s.n}단계 퇴근 성공!`, s.n >= 3 ? 3 : 2);
        lapse += 0.22; // 뒤로 갈수록 방심
      }
      if (s.n !== lastN) {
        lastN = s.n;
        ignoringUntil = 0;
      }
      if (s.done) {
        await set(false);
        await sleep(80);
        continue;
      }
      const b = busy(s);
      if (b && !wasBusy) {
        // 예고가 떴다: 사람처럼 반응 시간 뒤에 손을 뗀다 (가끔 놓침)
        if (Math.random() < lapse) ignoringUntil = Date.now() + rand(1300, 2200); // 못 보고 계속 걸음
        else {
          await sleep(rand(240, 360));
          await set(false);
          io.mark("event", "얼음!", 1);
        }
      }
      wasBusy = b;
      if (b) {
        if (Date.now() > ignoringUntil) await set(false);
      } else if (!down) {
        await sleep(rand(220, 380)); // 부장님이 일로 돌아간 걸 보고 다시 출발
        await set(true);
      }
      await sleep(30);
    }
    await set(false);
  },
};
