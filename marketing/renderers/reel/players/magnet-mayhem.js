"use strict";
/* 자석 대소동: 봇이 검증한 풀이(scripts/magnet-solutions.mjs · magnet-bot.mjs — test-magnet-mayhem M5 와 같음)를
   진짜 키 이벤트(keydown/keyup)로 보내 스테이지를 푼다. 속도는 보통(1배)으로. */
const { sleep, rand } = require("../io");

async function installBot(io, id) {
  return io.page.evaluate(async (which) => {
    const { makeDriver } = await import("/scripts/magnet-bot.mjs");
    const { SOLUTIONS } = await import("/scripts/magnet-solutions.mjs");
    const g = window.MagnetMayhem;
    const sol = SOLUTIONS[which];
    if (!sol) return false;
    const drv = makeDriver(sol);
    const inp = g.input;
    if (!inp.__take) inp.__take = inp.take.bind(inp);
    const CODE = { left: "ArrowLeft", right: "ArrowRight", jump: "Space", mag: "KeyK", pole: "KeyL", use: "KeyE" };
    const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
    inp.take = () => {
      if (!g.G) return inp.__take();
      const w = drv.next(g.G);
      for (const act of ["left", "right"]) {
        if (w[act] && !inp.held[act]) send("keydown", CODE[act]);
        if (!w[act] && inp.held[act]) send("keyup", CODE[act]);
      }
      if (w.jumpPressed) {
        if (inp.held.jump) send("keyup", CODE.jump);
        send("keydown", CODE.jump);
      } else if (!w.jump && inp.held.jump) send("keyup", CODE.jump);
      for (const [flag, act] of [["magPressed", "mag"], ["polPressed", "pole"], ["usePressed", "use"]]) {
        if (w[flag]) {
          send("keydown", CODE[act]);
          send("keyup", CODE[act]);
        }
      }
      return inp.__take();
    };
    g.speed = 1;
    return true;
  }, id);
}

async function openStage(io, id) {
  await io.page.evaluate(() => window.MagnetMayhem.ui.toMenu("stages"));
  await sleep(500);
  await io.click(`#stage-grid .stage-card[data-id="${id}"]`);
  await io.page.waitForSelector("#intro:not([hidden])", { timeout: 6000 });
  await sleep(rand(700, 1100));
  await io.click("#intro-go");
  await sleep(600);
  return installBot(io, id);
}

module.exports = {
  id: "magnet-mayhem",
  level: "medium",
  strategy: "E",
  genre: "puzzle",
  hooks: ["자석 하나로 공장 사고 해결!", "N극 S극, 기억나요?", "이 퍼즐 풀 수 있어?"],
  captions: { score: ["철컥!", "끌려온다!", "문이 열렸다"], clear: ["해결!"] },
  thumbText: ["풀 수 있어?", "자석 대소동"],

  async start(io) {
    await io.page.waitForFunction(() => window.MagnetMayhem && window.MagnetMayhem.ui, null, { timeout: 15000 });
    await sleep(800);
    const ok = await openStage(io, 1).catch(() => false);
    if (ok) io.mark("start", "게임 시작", 0);
    return ok;
  },

  async play(io) {
    let id = 1;
    let evN = 0;
    while (io.running()) {
      const s = await io.page.evaluate(() => {
        const g = window.MagnetMayhem;
        const p = g.probe();
        return { won: p.won, failed: p.failed, ev: g.G && g.G.events ? g.G.events.length : 0 };
      }).catch(() => null);
      if (!s) {
        await sleep(150);
        continue;
      }
      if (s.ev > 0 && s.ev !== evN) io.mark("score", "철컥!", 1.5);
      evN = s.ev;
      if (s.won || s.failed) {
        io.mark(s.won ? "clear" : "fail", s.won ? "해결!" : "실패", s.won ? 4 : 2);
        await sleep(rand(1800, 2400));
        id = s.won ? (id % 12) + 1 : id;
        await openStage(io, id).catch(() => {});
        evN = 0;
      }
      await sleep(120);
    }
  },
};
