/* 부장님 몰래 퇴근하기 — 규칙 (화면 없음 · 브라우저와 시뮬레이션이 같이 씀)
 *
 * 한 판(run) = 1단계부터 걸릴 때까지 (또는 이어하기 단계부터). 한 단계(stage) 상태 S 는 step(S, dt, holding) 으로만 움직인다.
 * 공정성 규칙: 모든 '돌아보기'에는 0.6초 이상의 예고가 있고, 손을 떼면 그 즉시 멈춘다 → 반응 0.3초면 피할 수 있다.
 * 화면 쪽 알림은 S.fx 로 쌓는다: { k: "cue"|"turn"|"noise"|"pose"|"sfx"|"say"|"event"|"hidden"|"ride"... }
 */
(function (W) {
  "use strict";
  const SH = W.SH;

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const between = (r, a, b) => a + r() * (b - a);
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const DETECT_AT = 0.6; // 고개가 60% 돌아간 순간부터 보인다
  const RAMP = 0.5; // 까치발 → 종종걸음까지 걸리는 시간
  const FAST = 0.62; // 곁눈질 · 폰 카메라는 이보다 빠를 때만 본다

  /* ── 한 판 */
  function newRun(o) {
    o = o || {};
    const mode = o.mode || "normal";
    const date = o.date || today();
    const seed = mode === "daily" ? hash("sneak-" + date) : o.seed >>> 0 || (Math.random() * 4294967295) >>> 0;
    const r = rng(seed);
    const pool = SH.bosses.filter((b) => !b.hidden || o.allowHidden);
    let boss = o.boss ? SH.bosses.find((b) => b.id === o.boss) : null;
    if (!boss) boss = o.allowHidden && r() < 0.1 ? SH.bosses.find((b) => b.id === "fickle") : pick(r, pool.filter((b) => !b.hidden));
    return {
      mode, date, seed, boss,
      stage: o.from || 1,
      from: o.from || 1,
      totalT: 0,
      poses: 0,
      near: 0,
      cleared: 0,
      flags: {},
      attempt: 0,
      start: mode === "kal" ? SH.kal.start : SH.normalStart,
    };
  }
  function clockMin(R, S) {
    return R.start + (R.totalT + (S ? S.t : 0)) / 5; // 실제 1초 = 회사 시간 12초 (12단계 ≈ 1시간)
  }

  /* ── 길 (꺾은선) */
  function buildPath(pts) {
    const seg = [];
    let L = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const d = Math.hypot(x1 - x0, y1 - y0);
      seg.push({ x0, y0, x1, y1, d, at: L });
      L += d;
    }
    return { pts, seg, L };
  }
  function pointAt(P, s) {
    s = clamp(s, 0, P.L);
    for (const g of P.seg) {
      if (s <= g.at + g.d || g === P.seg[P.seg.length - 1]) {
        const u = g.d ? (s - g.at) / g.d : 0;
        return { x: g.x0 + (g.x1 - g.x0) * u, y: g.y0 + (g.y1 - g.y0) * u, dir: Math.sign(g.x1 - g.x0) || 1 };
      }
    }
    return { x: P.pts[0][0], y: P.pts[0][1], dir: 1 };
  }

  /* ── 감시자 */
  function watcher(id, type, opt) {
    return Object.assign({ id, type, state: "work", t: 0, turnT: 0, reason: "eye", cue: null, gapScale: 1 }, opt || {});
  }
  function nextGap(S, w) {
    const b = w.type;
    const g = between(S.r, b.gap[0], b.gap[1]) * S.pace * w.gapScale;
    return Math.max(1.4, g);
  }
  function warnTime(S, w, extra) {
    const b = w.type;
    return Math.max(0.6, between(S.r, b.warn[0], b.warn[1]) + S.warnPlus + (extra || 0));
  }

  /* ── 한 단계 시작 */
  function startStage(R, n) {
    const st = SH.stages[n - 1];
    const seedBase = R.mode === "daily" ? R.seed + n * 7919 : (R.seed ^ Math.imul(n, 2654435761)) + R.attempt * 104729;
    const r = rng(seedBase >>> 0);
    const P = buildPath(st.path);
    const kal = R.mode === "kal";
    const S = {
      st, n, r, P, R,
      s: 0, ramp: 0, holding: false, moving: false, speedF: 0,
      still: 0, pose: null, poseT: 0,
      t: 0, fx: [], result: null,
      pace: st.pace * (kal ? SH.kal.pace : 1),
      warnPlus: st.warnPlus || 0,
      fakeMinus: kal ? SH.kal.fakeMinus : 0,
      covers: st.cover.slice(),
      watchers: [],
      blackout: 0, decoy: 0, busy: 0, away: 0,
      blockAt: -1, blockT: 0,
      cart: null,
      ride: false,
      events: [],
      poses: 0, near: 0, sawTurns: 0, lastMove: -9,
      phase: "walk", // walk · wait(엘리베이터) · crank(주차장)
      sp: {}, // 특수 규칙 상태
    };
    const boss = watcher("boss", R.boss, { x: st.boss[0], y: st.boss[1], face: 0 });
    boss.t = nextGap(S, boss) * 0.8 + 1.2;
    S.watchers.push(boss);
    S.boss = boss;
    setupSpecial(S);
    planEvents(S);
    return S;
  }

  /* ── 랜덤 이벤트 계획 (1~3단계는 좋은 이벤트만 · 적게) */
  function planEvents(S) {
    const n = S.n;
    const r = S.r;
    const count = n <= 3 ? (r() < 0.35 ? 1 : 0) : r() < 0.25 ? 2 : 1;
    let pool = SH.events.filter((e) => !e.stage || e.stage === n);
    if (n <= 3) pool = pool.filter((e) => e.good);
    if (n < 9) pool = pool.filter((e) => e.id !== "bossLeaves");
    if (n !== 11) pool = pool.filter((e) => e.kind !== "elev");
    if (n === 11 && r() < 0.5) S.events.push({ e: SH.events.find((x) => x.id === "elevCheck"), at: 0.5, done: false });
    for (let i = 0; i < count; i++) {
      const e = pick(r, pool);
      if (!e || S.events.some((x) => x.e.id === e.id)) continue;
      S.events.push({ e, at: between(r, 3, 13), done: false });
    }
  }

  /* ── 특수 규칙 준비 */
  function setupSpecial(S) {
    const sp = S.sp;
    const r = S.r;
    switch (S.st.special) {
      case "printer":
        sp.at = 0.45;
        sp.state = "idle";
        sp.t = 0;
        sp.cool = 0;
        break;
      case "park":
        sp.zone = [0.12, 0.42];
        sp.att = 0;
        sp.state = "idle";
        break;
      case "microwave":
        sp.t = between(r, 6, 9);
        sp.state = "count";
        break;
      case "snitch":
        sp.zone = [0.02, 0.32];
        sp.att = 0;
        sp.state = "idle";
        sp.who = 0;
        sp.cool = 0;
        break;
      case "robot":
        sp.p = 0.25;
        sp.v = 0.045;
        sp.lo = 0.12;
        sp.hi = 0.62;
        sp.cool = 0;
        break;
      case "ceo": {
        const ceo = watcher("ceo", { gap: [3.6, 5.4], warn: [0.85, 0.95], turn: 0.3, watch: 1.1, fake: 0.15, cone: 60, ear: 1, cues: ["ceo"] }, { x: 60, y: 300, face: 0 });
        ceo.t = 4.5;
        ceo.walk = 0;
        S.watchers.push(ceo);
        S.ceo = ceo;
        sp.sawCeo = 0;
        break;
      }
      case "courier":
        sp.t = between(r, 7, 12);
        sp.state = "wait";
        break;
      case "call":
        sp.state = "call";
        sp.t = between(r, 5, 7.5);
        S.boss.t = 999;
        break;
      case "dinner":
        sp.t = S.st.timer;
        break;
      case "elevator":
        sp.floor = 1;
        sp.need = Math.round(between(r, 8, 11));
        sp.bossIn = S.R.mode !== "sim0" && r() < 0.05;
        break;
      case "parking":
        sp.crank = 0;
        sp.need = 1.3;
        sp.appear = r() < 0.32;
        sp.state = "none";
        break;
    }
  }

  /* ── 보조 */
  const prog = (S) => S.s / S.P.L;
  function covered(S, w) {
    if (S.ride) return true;
    const p = prog(S);
    if (S.cart && Math.abs(S.cart.p - p) < 0.045) return true;
    for (const [a, b] of S.covers) if (p >= a && p <= b) return true;
    return false;
  }
  function fx(S, k, o) {
    S.fx.push(Object.assign({ k, t: S.t }, o || {}));
  }
  function caught(S, reason, w) {
    if (S.result) return;
    S.result = { ok: false, reason, by: w ? w.id : "boss", p: prog(S) };
    fx(S, "caught", { reason });
  }
  // 소리 → 부장님이 (예고 뒤) 돌아봄. 이어폰 부장님은 소리에 둔감
  function noise(S, reason, cueText, warnExtra) {
    const w = S.boss;
    if (!w.type.ear && reason !== "dinner") {
      fx(S, "deaf", { text: cueText });
      return;
    }
    if (S.away > 0 || S.st.special === "call" && S.sp.state === "call") return;
    if (w.state === "watch" || w.state === "turn") return;
    w.state = "warn";
    w.t = warnTime(S, w, warnExtra == null ? 0.05 : warnExtra);
    w.fake = false;
    w.peek = false;
    w.reason = reason;
    w.cue = "noise";
    fx(S, "cue", { w: w.id, cue: "noise", text: cueText, vis: 1, reason });
  }

  /* ── 감시자 한 명 진행 */
  function stepWatcher(S, w, dt) {
    const b = w.type;
    if (w.id === "boss" && (S.away > 0 || S.busy > 0)) {
      if (w.state !== "work") w.state = "work";
      w.face = Math.max(0, w.face - dt * 4);
      return;
    }
    if (w.id === "boss" && S.ceoNear) {
      // 사장님이 옆을 지나가는 동안 부장님은 긴장해서 앞만 본다
      if (w.state === "warn" && !w.peek) w.t += dt;
      if (w.state === "work") w.t = Math.max(w.t, 0.8);
    }
    w.t -= dt;
    switch (w.state) {
      case "work":
        w.face = Math.max(0, w.face - dt * 4);
        if (w.t <= 0) {
          // 폰 카메라 (스마트폰 부장님) — 빠르게 움직일 때만 들킴
          const peek = b.cam && S.r() < 0.4;
          w.state = "warn";
          w.peek = peek;
          w.fake = !peek && S.r() < Math.max(0, b.fake - S.fakeMinus);
          w.reason = peek ? "camera" : w.id === "ceo" ? "ceo" : "eye";
          w.cue = peek ? "phone" : pick(S.r, b.cues);
          w.t = warnTime(S, w);
          const c = SH.cues[w.cue];
          fx(S, "cue", { w: w.id, cue: w.cue, text: c.text, vis: c.vis, fake: w.fake, peek });
        }
        break;
      case "warn":
        if (w.t <= 0) {
          if (w.fake) {
            w.state = "work";
            w.t = nextGap(S, w) * 0.6;
            fx(S, "fake", { w: w.id });
          } else {
            w.state = "turn";
            w.turnT = w.peek ? 0.25 : b.turn * (w.snap ? 0.4 : 1) * (S.st.turnMul || 1);
            w.t = w.turnT;
            S.sawTurns++;
            fx(S, "turn", { w: w.id, peek: w.peek });
          }
        }
        break;
      case "turn":
        w.face = 1 - Math.max(0, w.t) / w.turnT;
        if (w.t <= 0) {
          w.state = "watch";
          w.t = w.peek ? 1.0 : b.watch;
          if (!S.result && S.t - S.lastMove < 0.45 && !covered(S, w)) {
            S.near++;
            fx(S, "near", {});
          }
          w.face = 1;
          w.posedThis = false;
        }
        break;
      case "watch":
        w.face = 1;
        if (w.t <= 0) {
          w.state = "back";
          w.t = 0.3;
          w.snap = false;
          if (w.posedThis) {
            S.poses++;
            fx(S, "phew", {});
          }
        }
        break;
      case "back":
        w.face = Math.max(0, w.t / 0.3);
        if (w.t <= 0) {
          w.state = "work";
          w.face = 0;
          // 변덕쟁이: 돌아섰다가 바로 또
          if (b.double && S.r() < b.double) w.t = 0.35;
          else w.t = nextGap(S, w);
        }
        break;
    }
    // 판정
    const seeing = (w.state === "turn" && w.face >= DETECT_AT) || w.state === "watch";
    if (seeing && !S.result) {
      if (S.blackout > 0 || (S.decoy > 0 && w.id === "boss")) return;
      if (!S.moving) {
        if (!covered(S, w)) w.posedThis = true;
        return;
      }
      if (covered(S, w)) return;
      if (w.peek && S.speedF < FAST) return;
      caught(S, w.reason === "eye" && S.st.special === "parking" ? "parking" : w.reason, w);
    }
  }

  /* ── 특수 규칙 진행 */
  function stepSpecial(S, dt) {
    const sp = S.sp;
    const p = prog(S);
    switch (S.st.special) {
      case "printer": {
        sp.cool -= dt;
        if (sp.state === "idle" && sp.cool <= 0 && S.moving && p > sp.at - 0.14 && p < sp.at + 0.06 && S.r() < dt * 0.9) {
          sp.state = "blink";
          sp.t = 0.8;
          fx(S, "cue", { w: "printer", cue: "printer", text: "(프린터 불빛 깜빡)", vis: 0.93 });
          fx(S, "sfx", { s: "whirr" });
        } else if (sp.state === "blink" && (sp.t -= dt) <= 0) {
          sp.state = "print";
          sp.t = 1.6;
          fx(S, "sfx", { s: "printer" });
          noise(S, "printer", "드르륵! 드르륵!", 0);
        } else if (sp.state === "print" && (sp.t -= dt) <= 0) {
          sp.state = "idle";
          sp.cool = 5;
        }
        break;
      }
      case "park": {
        const inZone = p > sp.zone[0] && p < sp.zone[1];
        if (sp.state === "idle") {
          if (inZone && S.moving) sp.att += dt;
          else sp.att = Math.max(0, sp.att - dt * 1.2);
          if (sp.att > 0.55 && !sp.eyes) {
            sp.eyes = true;
            fx(S, "cue", { w: "park", cue: "park", text: "박대리: (눈이 동그래짐)", vis: 0.92 });
          }
          if (sp.att < 0.2 && sp.eyes) {
            sp.eyes = false;
            fx(S, "say", { who: "park", text: "(모른 척 · 찡긋)" });
            sp.winks = (sp.winks || 0) + 1;
          }
          if (sp.att > 1.45) {
            sp.state = "said";
            fx(S, "say", { who: "park", text: "어? 벌써 가요?", loud: 1 });
            noise(S, "park", "박대리: 어? 벌써 가요?", 0);
          }
        }
        break;
      }
      case "microwave": {
        if (sp.state === "count") {
          sp.t -= dt;
          if (sp.t < 1.1 && !sp.warned) {
            sp.warned = true;
            fx(S, "cue", { w: "micro", cue: "micro", text: "(전자레인지 3·2·1)", vis: 0.95 });
          }
          if (sp.t <= 0) {
            fx(S, "sfx", { s: "ding" });
            fx(S, "say", { who: "micro", text: "띵!" });
            const w = S.boss;
            if (S.away <= 0 && w.state === "work") {
              // 곁눈질: 빨리 움직일 때만 보인다
              w.state = "turn";
              w.peek = true;
              w.turnT = 0.15;
              w.t = 0.15;
              w.reason = "microwave";
              S.sawTurns++;
              fx(S, "turn", { w: "boss", peek: true, side: true });
            }
            sp.t = between(S.r, 7, 10);
            sp.warned = false;
          }
        }
        break;
      }
      case "snitch": {
        sp.cool -= dt;
        const inZone = p > sp.zone[0] && p < sp.zone[1];
        if (sp.state === "idle" && sp.cool <= 0 && inZone && S.moving && S.r() < dt * 1.1) {
          sp.state = "look";
          sp.t = 0.9;
          sp.who = Math.floor(S.r() * 4);
          fx(S, "cue", { w: "snitch", cue: "snitch", text: "회의실: (누가 쳐다본다)", vis: 0.9 });
        } else if (sp.state === "look") {
          if (!S.moving) sp.t += dt * 0.6;
          sp.t -= dt;
          if (sp.t > 1.4) {
            sp.state = "idle";
            sp.cool = 3;
            fx(S, "say", { who: "snitch", text: "(다시 회의에 집중)" });
          } else if (sp.t <= 0) {
            sp.state = "hand";
            sp.t = 1.2;
            fx(S, "say", { who: "snitch", text: "(손 번쩍) 부장님!", loud: 1 });
            noise(S, "snitch", "회의실: 부장님! 저기요!", 0);
          }
        } else if (sp.state === "hand" && (sp.t -= dt) <= 0) {
          sp.state = "idle";
          sp.cool = 4;
        }
        break;
      }
      case "robot": {
        sp.cool -= dt;
        sp.p += sp.v * dt;
        if (sp.p > sp.hi) sp.v = -Math.abs(sp.v);
        if (sp.p < sp.lo) sp.v = Math.abs(sp.v);
        const d = sp.p - p;
        // 가만히 있는데 로봇이 발밑에 오면 올라탐 (앞으로 갈 때만)
        if (!S.holding && Math.abs(d) < 0.012 && sp.v > 0 && !S.ride) {
          S.ride = true;
          fx(S, "hidden", { id: "robotRide" });
          fx(S, "ride", {});
        }
        if (S.ride) {
          if (S.holding || sp.v < 0) S.ride = false;
          else S.s = sp.p * S.P.L;
        }
        if (S.moving && !S.ride && Math.abs(d) < 0.02 && sp.cool <= 0) {
          sp.cool = 3;
          fx(S, "sfx", { s: "beep" });
          fx(S, "say", { who: "robot", text: "삐삐!" });
          noise(S, "robot", "로봇청소기: 삐삐!", 0);
        }
        break;
      }
      case "ceo": {
        const c = S.ceo;
        c.walk += dt;
        c.x = 180 + Math.sin(c.walk * 0.55) * 140;
        S.ceoNear = Math.abs(c.x - S.boss.x) < 55;
        if (c.state === "watch" && !S.moving && !covered(S, c)) sp.sawCeo += dt;
        break;
      }
      case "courier": {
        if (sp.state === "wait" && (sp.t -= dt) <= 0) {
          sp.state = "in";
          sp.t = 1.0;
          fx(S, "cue", { w: "courier", cue: "courier", text: "(택배 기사님 등장)", vis: 0.95 });
        } else if (sp.state === "in" && (sp.t -= dt) <= 0) {
          sp.state = "shout";
          sp.t = 2.5;
          fx(S, "say", { who: "courier", text: "김대리님~ 택배요!", loud: 1 });
          noise(S, "courier", "택배 기사님: 김대리님~!", 0);
        } else if (sp.state === "shout" && (sp.t -= dt) <= 0) {
          sp.state = "gone";
        }
        break;
      }
      case "call": {
        const w = S.boss;
        if (sp.state === "call") {
          w.state = "work";
          w.face = 0;
          w.t = 99;
          sp.t -= dt;
          if (sp.t <= 0) {
            sp.state = "ending";
            w.state = "warn";
            w.snap = true;
            w.fake = false;
            w.peek = false;
            w.reason = "phoneEnd";
            w.cue = "bye";
            w.t = Math.max(0.7, 0.75 + S.warnPlus);
            fx(S, "cue", { w: "boss", cue: "bye", text: "네네~ 그럼 들어가세요~", vis: 0.93 });
          }
        } else if (sp.state === "ending" && w.state === "back") {
          sp.state = "free";
          sp.t = between(S.r, 3.2, 4.4);
        } else if (sp.state === "free") {
          if (w.state === "work") w.t = 99;
          sp.t -= dt;
          if (sp.t <= 0 && w.state === "work") {
            sp.state = "call";
            sp.t = between(S.r, 5, 7.5);
            fx(S, "say", { who: "boss", text: "(따르릉) 어~ 김 사장!" });
          }
        }
        break;
      }
      case "dinner": {
        sp.t -= dt;
        if (sp.t <= 8 && !sp.w8) {
          sp.w8 = 1;
          fx(S, "say", { who: "chat", text: "총무: 장소 거의 정했습니다 🍻" });
        }
        if (sp.t <= 0) caught(S, "dinner", null);
        break;
      }
    }
  }

  /* ── 랜덤 이벤트 진행 */
  function stepEvents(S, dt) {
    for (const ev of S.events) {
      if (ev.done) continue;
      const e = ev.e;
      if (e.kind === "elev") {
        ev.done = true;
        S.sp.need = (S.sp.need || 9) + 4;
        fx(S, "event", { id: e.id, text: e.text, good: 0 });
        continue;
      }
      if (S.t < ev.at) continue;
      ev.done = true;
      fx(S, "event", { id: e.id, text: e.text, good: e.good });
      switch (e.kind) {
        case "blackout":
          S.blackout = e.dur;
          break;
        case "away":
          S.away = e.dur;
          if (e.id === "bossLeaves") {
            S.R.flags.bossLeft = true;
            fx(S, "hidden", { id: "bossLeaves" });
          }
          break;
        case "busy":
          S.busy = e.dur;
          break;
        case "decoy":
          S.decoy = e.dur;
          break;
        case "cover":
          S.cart = { p: Math.max(0, prog(S) - 0.08), v: 0.05, t: e.dur };
          break;
        case "block":
          S.blockAt = Math.min(0.97, prog(S) + 0.07);
          S.blockT = e.dur;
          break;
        case "noise":
          noise(S, e.reason, e.text, 0.15);
          break;
        case "peek": {
          const w = S.boss;
          if (w.state === "work" && S.away <= 0) {
            w.state = "warn";
            w.peek = true;
            w.fake = false;
            w.reason = "camera";
            w.cue = "phone";
            w.t = warnTime(S, w, 0.1);
            fx(S, "cue", { w: "boss", cue: "phone", text: "(셀카 각도를 잡는다)", vis: 0.93, peek: true });
          }
          break;
        }
      }
    }
    if (S.blackout > 0) S.blackout -= dt;
    if (S.away > 0) {
      S.away -= dt;
      if (S.away <= 0) S.boss.t = Math.max(1.6, nextGap(S, S.boss) * 0.6);
    }
    if (S.busy > 0) {
      S.busy -= dt;
      if (S.busy <= 0) S.boss.t = Math.max(1.4, S.boss.t);
    }
    if (S.decoy > 0) S.decoy -= dt;
    if (S.cart) {
      S.cart.p += S.cart.v * dt;
      S.cart.t -= dt;
      if (S.cart.t <= 0 || S.cart.p > 1) S.cart = null;
    }
    if (S.blockT > 0) {
      S.blockT -= dt;
      if (S.blockT <= 0) S.blockAt = -1;
    }
  }

  /* ── 한 걸음 */
  function step(S, dt, holding) {
    if (S.result) return;
    dt = Math.min(dt, 0.05);
    S.t += dt;
    S.holding = !!holding;
    // 이동 (떼면 즉시 정지)
    let canMove = S.phase === "walk";
    if (S.blockAt >= 0 && prog(S) >= S.blockAt - 0.005) canMove = false;
    const wantMove = S.holding && canMove;
    if (S.phase === "wait") S.moving = S.holding; // 엘리베이터 앞 발 동동 = 움직임
    else if (S.phase === "crank") S.moving = S.holding;
    else S.moving = wantMove;
    if (wantMove) {
      S.ramp = Math.min(1, S.ramp + dt / RAMP);
      S.speedF = 0.4 + 0.6 * S.ramp;
      S.s = Math.min(S.P.L, S.s + S.st.speed * S.speedF * dt);
      S.still = 0;
      S.lastMove = S.t;
      if (S.pose) {
        S.pose = null;
        fx(S, "unpose", {});
      }
    } else {
      S.ramp = 0;
      S.speedF = S.holding ? 0.5 : 0;
      S.still += dt;
      if (!S.pose && S.still > 0.12 && !S.holding && S.phase !== "crank") {
        S.pose = choosePose(S);
        S.poseT = 0;
        fx(S, "pose", { id: S.pose.id, rare: !!S.pose.rare });
      }
    }
    if (S.pose) S.poseT += dt;
    stepEvents(S, dt);
    stepSpecial(S, dt);
    for (const w of S.watchers) stepWatcher(S, w, dt);
    if (S.result) return;
    // 끝 조건
    if (S.phase === "walk" && S.s >= S.P.L - 0.01) {
      if (S.st.special === "elevator") {
        S.phase = "wait";
        S.sp.wait = 0;
        fx(S, "sfx", { s: "button" });
        fx(S, "say", { who: "elev", text: "(버튼 꾹)" });
      } else if (S.st.special === "parking") {
        S.phase = "crank";
        fx(S, "say", { who: "car", text: "(차에 탔다! 꾹 눌러 시동)" });
      } else return clear(S);
    }
    if (S.phase === "wait") {
      const sp = S.sp;
      sp.wait += dt;
      const fl = 1 + Math.floor(sp.wait / 0.8);
      if (fl !== sp.floor) {
        sp.floor = fl;
        fx(S, "floor", { f: fl });
      }
      if (sp.floor >= sp.need) {
        fx(S, "sfx", { s: "elev" });
        if (sp.bossIn) {
          S.R.flags.elevBoss = true;
          fx(S, "hidden", { id: "elevBoss" });
          S.result = { ok: true, ending: "elevator" };
          return;
        }
        return clear(S);
      }
    }
    if (S.phase === "crank") {
      const sp = S.sp;
      if (sp.appear && sp.state === "none" && sp.crank > 0.45) {
        sp.state = "steps";
        sp.t = 1.0;
        fx(S, "cue", { w: "park2", cue: "steps", text: "뚜벅… 뚜벅…", vis: 0.95 });
        fx(S, "sfx", { s: "steps" });
      } else if (sp.state === "steps" && (sp.t -= dt) <= 0) {
        sp.state = "window";
        sp.t = 1.6;
        fx(S, "say", { who: "boss", text: "(창문을 똑똑) 김대리 차 맞나?" });
      } else if (sp.state === "window") {
        if (S.holding) return caught(S, "parking", S.boss);
        if ((sp.t -= dt) <= 0) {
          sp.state = "gone";
          fx(S, "hidden", { id: "parkingBoss" });
          fx(S, "say", { who: "boss", text: "…아닌가 보네. 차가 비슷하구먼." });
        }
      }
      if (S.holding && sp.state !== "steps" && sp.state !== "window") sp.crank += dt;
      if (sp.crank >= sp.need && sp.state !== "steps" && sp.state !== "window") {
        fx(S, "sfx", { s: "engine" });
        return clear(S);
      }
    }
  }

  function clear(S) {
    if (S.result) return;
    if (S.st.special === "ceo" && S.sp.sawCeo > 0.6) {
      S.R.flags.ceoRide = true;
      fx(S, "hidden", { id: "ceoRide" });
    }
    if (S.poses === 0 && S.sawTurns >= 2) fx(S, "hidden", { id: "perfect" });
    S.result = { ok: true };
  }

  /* 단계가 끝난 뒤 판에 반영 */
  function finishStage(R, S) {
    R.totalT += S.t;
    R.poses += S.poses;
    R.near += S.near;
    if (S.result.ok) {
      R.cleared = S.n;
      R.stage = S.n + 1;
    }
  }
  function endingFor(R, S) {
    if (S.result.ending === "elevator") return "elevator";
    if (R.flags.ceoRide) return "ceoRide";
    if (R.flags.bossLeft) return "bossFirst";
    return "normal";
  }

  /* ── 위장 포즈 고르기 (근처 소품이면 그 포즈가 잘 나옴 · 희귀 4%) */
  function choosePose(S) {
    const r = S.r;
    if (S.ride) return SH.poses.find((p) => p.id === "movingplant");
    const near = nearProps(S);
    if (r() < 0.04) return pick(r, SH.poses.filter((p) => p.rare));
    const fit = SH.poses.filter((p) => !p.rare && p.prop && near.includes(p.prop));
    if (fit.length && r() < 0.55) return pick(r, fit);
    return pick(r, SH.poses.filter((p) => !p.rare && !p.prop));
  }
  function nearProps(S) {
    const me = pointAt(S.P, S.s);
    const out = [];
    for (const pr of S.st.props) {
      const [name, args] = pr.split(":");
      if (!args) continue;
      const [x, y] = args.split(",").map(Number);
      if (Math.hypot(x - me.x, y - me.y) < 70) out.push(name === "boxes" ? "box" : name === "microwave" ? "water" : name);
    }
    return out;
  }

  /* ── 걸렸을 때: 대사 · 벌칙 (최근에 나온 건 덜 나오게) */
  function caughtScene(R, S, recent) {
    const r = rng((R.seed ^ (S.n * 31 + Math.floor(S.t * 10))) >>> 0);
    const reason = S.result.reason;
    const pose = S.pose ? S.pose.id : null;
    recent = recent || {};
    const tags = [`reason:${reason}`, `stage:${S.n}`, pose ? `pose:${pose}` : "", R.mode === "kal" ? "mode:kal" : ""];
    const weigh = (it) => {
      let w = 1;
      if (it.tag) w = it.tag.split(" ").some((t) => tags.includes(t)) ? 6 : 0.15;
      if (recent[it.id]) w *= 0.08;
      return w;
    };
    const wpick = (arr) => {
      let tot = arr.reduce((n, x) => n + weigh(x), 0);
      let x = r() * tot;
      for (const it of arr) if ((x -= weigh(it)) <= 0) return it;
      return arr[arr.length - 1];
    };
    const line = wpick(SH.lines);
    const penalty = reason === "dinner" ? SH.penalties.find((p) => p.id === "dinner") : wpick(SH.penalties);
    return { line, penalty, reason, reasonText: SH.reasons[reason] || SH.reasons.eye };
  }

  /* ── 랭킹 점수: 단계 × 10000 + 빠를수록 큼 (같은 단계면 일찍 퇴근한 쪽이 위) */
  function rankScore(R) {
    const secs = Math.min(999.9, R.totalT);
    return R.cleared * 10000 + Math.max(0, 9999 - Math.round(secs * 10));
  }
  function decodeScore(score) {
    const st = Math.floor(score / 10000);
    const secs = (9999 - (score % 10000)) / 10;
    return { stages: st, secs };
  }
  function fmtClock(min) {
    const h = Math.floor(min / 60);
    const m = Math.floor(min % 60);
    const ap = h >= 12 ? "오후" : "오전";
    return `${ap} ${((h + 11) % 12) + 1}시 ${String(m).padStart(2, "0")}분`;
  }

  /* 오늘의 퇴근: 날짜마다 같은 5단계 (쉬움 → 어려움) */
  function dailyStages(date) {
    const r = rng(hash("sneak-stages-" + date));
    const p = (a, b) => a + Math.floor(r() * (b - a + 1));
    return [p(1, 3), p(4, 6), p(7, 9), p(10, 11), 12];
  }
  // 걸어서만 가도 걸리는 최소 시간 (이보다 빠른 기록은 비정상)
  function minTime(n) {
    const st = SH.stages[n - 1];
    return buildPath(st.path).L / st.speed;
  }

  W.SHEngine = { dailyStages, minTime, rng, hash, today, newRun, startStage, step, finishStage, endingFor, caughtScene, pointAt, prog, covered, clockMin, rankScore, decodeScore, fmtClock, FAST, DETECT_AT };
})(typeof window !== "undefined" ? window : globalThis);
