"use strict";
/* 홀인원 골프(3D): 게임이 열어 둔 window.GolfGame 을 읽기만 함. 채 · 방향은 게임이 골라 주는 그대로 두고,
   진짜 마우스로 스윙 버튼을 3번 누른다(시작 → 힘 멈춤 → 임팩트). 힘은 남은 거리로 정하고,
   누르는 순간은 사람처럼 ±몇십 ms 흔들림. */
const { sleep, rand } = require("../io");

const peek = (io) =>
  io.page
    .evaluate(() => {
      const G = window.GolfGame;
      if (!G || !G.hole) return G ? { state: G.state } : null;
      const o = G.clubList[G.sel];
      const surf = G.surface();
      return {
        state: G.state,
        gauge: G.gauge,
        rate: G.returnRate || 1,
        strokes: G.strokes,
        hole: G.hole.def ? G.hole.def.n : 0,
        par: G.hole.def ? G.hole.def.par : 0,
        d: G.distToPin(),
        putter: !!o.club.putter,
        carry: o.club.carry,
        range: o.range,
        lie: G.lib.GROUND[surf].lie,
        surf,
        word: G.plan ? G.plan.word : "",
      };
    })
    .catch(() => null);

function targetPower(s) {
  if (s.putter) return Math.min(1, Math.max(0.08, (s.d * 1.12) / s.range));
  return Math.min(1, Math.max(0.2, (s.d * 0.92) / (s.carry * s.lie)));
}

module.exports = {
  id: "minigolf",
  level: "normal",
  strategy: "E",
  genre: "sports",
  hooks: ["홀인원 나올까?", "힘 조절이 생명!", "파 72, 몇 타에 끝낼까?"],
  captions: { score: ["나이스 샷!", "PERFECT!", "땡그랑~ 홀인!"], fail: ["앗, 벙커!", "아깝다!"], clear: ["홀 아웃!"] },
  thumbText: ["몇 타?", "홀인원 골프"],

  async start(io) {
    await io.page.waitForSelector("#btn-front", { state: "visible", timeout: 30000 });
    await sleep(1200);
    await io.click("#btn-front");
    await sleep(800);
    const s = await peek(io);
    const ok = !!(s && s.state !== "title");
    if (ok) io.mark("start", "1번 홀", 0);
    return ok;
  },

  async play(io) {
    const swing = async () => {
      const b = await io.box("#swing").catch(() => null);
      if (!b) return;
      await io.mouse.move(b.x + b.width / 2 + rand(-6, 6), b.y + b.height / 2 + rand(-4, 4));
      await io.mouse.down();
      await io.mouse.up();
    };
    let prev = null;
    while (io.running()) {
      const s = await peek(io);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && prev.state !== "holed" && s.state === "holed") {
        const diff = s.strokes - s.par;
        if (s.strokes === 1) io.mark("score", "홀인원!!", 5);
        else io.mark(diff <= 0 ? "clear" : "score", diff < 0 ? "버디!" : diff === 0 ? "파!" : "홀 아웃!", diff <= 0 ? 4 : 2);
      }
      if (prev && prev.state === "fly" && s.state === "after" && s.surf === "sand") io.mark("fail", "앗, 벙커!", 1.5);
      if (s.state === "intro") {
        await sleep(rand(1200, 1800));
        if (await io.visible("#skip")) await io.click("#skip").catch(() => {});
      } else if (s.state === "aim") {
        await sleep(rand(900, 1700)); // 바람 · 거리 보기
        const a = await peek(io);
        if (!a || a.state !== "aim") continue;
        const want = targetPower(a);
        await swing();
        // 힘 멈춤: 게이지는 1.05초에 0→1
        for (;;) {
          const g = await peek(io);
          if (!g || g.state !== "power") break;
          const left = (want - g.gauge) * 1050;
          if (left < 140) {
            await sleep(Math.max(0, left - 20 + rand(-25, 25)));
            await swing();
            break;
          }
          await sleep(40);
        }
        // 임팩트: 게이지가 0 으로 돌아올 때
        for (;;) {
          const g = await peek(io);
          if (!g || g.state !== "impact") break;
          const left = (g.gauge / g.rate) * 1000;
          if (left < 160) {
            await sleep(Math.max(0, left - 20 + rand(-30, 30)));
            await swing();
            await sleep(150);
            const w = await peek(io);
            if (w && w.word === "PERFECT") io.mark("score", "PERFECT!", 1.5);
            break;
          }
          await sleep(30);
        }
      } else if (s.state === "card") {
        await sleep(rand(2200, 2800));
        if (await io.visible("#btn-next")) await io.click("#btn-next").catch(() => {});
        await sleep(800);
      } else if (s.state === "result") {
        await sleep(2500);
        if (await io.visible("#btn-again")) await io.click("#btn-again").catch(() => {});
        await sleep(800);
      } else await sleep(100);
      prev = s;
    }
  },
};
