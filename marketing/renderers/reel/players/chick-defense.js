"use strict";
/* 둥지 디펜스(옛 2D): 길 · 자리 · 골드 · 타워를 읽기 전용으로 보고(instrument),
   진짜 마우스로 아래 상점에서 타워를 고르고 빈 자리를 누른다. 자리가 다 차면 가장 낮은 레벨 타워를 눌러 업그레이드 버튼.
   자리는 사거리 안에 길이 가장 많이 들어오는 곳부터. 사람처럼 0.6~1.4초마다 판단. */
const { sleep, rand } = require("../io");

const W = 390;
const H = 700;

function cover(pad, range, path) {
  let n = 0;
  for (const p of path) if (Math.hypot(p.x - pad.x, p.y - pad.y) <= range) n += 1;
  return n;
}

module.exports = {
  id: "chick-defense",
  level: "easy",
  strategy: "E",
  genre: "strategy",
  instrument: {
    script: /\/games\/chick-defense\/game\.js/,
    expose: "() => ({ state, stage: stageIndex, score, gold, hp: nestHp, killed, path: PATH.slice(), pads: PADS.filter((p) => !towers.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 12)), towers: towers.map((t) => ({ x: t.x, y: t.y, level: t.level, up: upgradeCost(t) })), shop: TOWER_ORDER.filter((id) => isTowerUnlocked(id)).map((id) => ({ id, cost: TOWERS[id].cost, range: TOWERS[id].range })), sel: selectedTower ? 1 : 0 })",
  },
  hooks: ["병아리 타워로 둥지를 지켜라!", "어디에 세워야 다 막을까?", "몇 단계까지 버틸까?"],
  captions: { score: ["콕콕!", "타워 업그레이드!", "한 번에 우르르!"], fail: ["둥지가 위험해!"], clear: ["단계 방어 성공!"] },
  thumbText: ["다 막을 수 있어?", "둥지 디펜스"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1200);
    await io.click("#start-btn");
    await sleep(700);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    const box = await io.box("#game");
    const at = (x, y) => [box.x + (x / W) * box.width, box.y + (y / H) * box.height];
    let prev = null;
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && prev.state === "play" && s.state === "play") {
        if (s.hp < prev.hp) io.mark("fail", "둥지가 위험해!", 1.2);
        if (s.killed >= prev.killed + 3) io.mark("score", "한 번에 우르르!", 1.5);
      }
      if (prev && prev.state === "play" && s.state !== "play" && s.state !== "paused") {
        if (s.state === "over") io.mark("fail", "둥지를 뺏겼다!", 2);
        else io.mark("clear", "단계 방어 성공!", 4);
      }
      if (s.state === "play") {
        await sleep(rand(600, 1400));
        const shop = s.shop.filter((t) => t.cost <= s.gold);
        if (s.pads.length && shop.length) {
          const pick = shop[Math.floor(Math.random() * shop.length)];
          const pad = s.pads.slice().sort((a, b) => cover(b, pick.range, s.path) - cover(a, pick.range, s.path))[0];
          await io.click(`.tower-btn[data-tower="${pick.id}"]`).catch(() => {});
          await sleep(rand(200, 400));
          await io.mouse.move(...at(pad.x, pad.y), { steps: 6 });
          await io.mouse.down();
          await io.mouse.up();
        } else if (!s.pads.length && s.towers.length) {
          const t = s.towers.slice().sort((a, b) => a.level - b.level)[0];
          if (t.up && t.up <= s.gold) {
            await io.mouse.move(...at(t.x, t.y), { steps: 6 });
            await io.mouse.down();
            await io.mouse.up();
            await sleep(rand(300, 500));
            if (await io.visible("#upgrade-btn")) {
              await io.click("#upgrade-btn").catch(() => {});
              io.mark("score", "타워 업그레이드!", 1.2);
            }
          }
        }
      } else if (s.state === "clear" || s.state === "over" || s.state === "all") {
        await sleep(rand(2000, 2600));
        for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
          if (await io.visible(b)) {
            await io.click(b);
            break;
          }
        }
        await sleep(600);
      } else await sleep(150);
      prev = s;
    }
  },
};
