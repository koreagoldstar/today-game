"use strict";
/* 땅땅 차지(따먹기): 판 · 용을 읽기 전용으로 보고(instrument), 진짜 방향키로 내 땅 가장자리에서 네모나게 나갔다 돌아와 땅을 차지한다.
   용 머리에서 먼 네모만 고르고, 나가 있는 동안 용이 다가오면 지름길로 바로 돌아온다. */
const { sleep, rand } = require("../io");

const COLS = 100;
const ROWS = 64;
const FILL = 1;
const KEY = { "1,0": "ArrowRight", "-1,0": "ArrowLeft", "0,1": "ArrowDown", "0,-1": "ArrowUp" };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const inB = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

// 내 땅(FILL) 위로만 가장 가까운 "빈 칸 옆" 칸까지 길 찾기
function pathToEdge(g, sx, sy) {
  const prev = new Map([[sx + "," + sy, null]]);
  const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (DIRS.some(([dx, dy]) => inB(x + dx, y + dy) && g[y + dy][x + dx] === 0)) {
      const path = [];
      for (let k = x + "," + y; k; k = prev.get(k)) path.unshift(k.split(",").map(Number));
      return path;
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      const k = nx + "," + ny;
      if (inB(nx, ny) && g[ny][nx] === FILL && !prev.has(k)) {
        prev.set(k, x + "," + y);
        q.push([nx, ny]);
      }
    }
  }
  return null;
}

// 가장자리 칸에서 나갈 네모: 안쪽 D 로 depth, 옆 P 로 width, 그다음 -D 로 내 땅까지
function planBox(g, x, y, heads) {
  const best = [];
  for (const [dx, dy] of DIRS) {
    if (!inB(x + dx, y + dy) || g[y + dy][x + dx] !== 0) continue;
    for (const [px, py] of [[dy, dx], [-dy, -dx]]) {
      const depth = Math.round(rand(5, 12));
      const width = Math.round(rand(8, 20));
      const cells = [];
      let cx = x;
      let cy = y;
      let ok = true;
      const walk = (ax, ay, n, untilFill) => {
        for (let i = 0; i < n || untilFill; i++) {
          cx += ax;
          cy += ay;
          if (!inB(cx, cy)) return false;
          if (g[cy][cx] === FILL) return untilFill || i === n - 1 ? "fill" : "early";
          if (g[cy][cx] !== 0) return false;
          cells.push([cx, cy]);
          if (untilFill && cells.length > 120) return false;
        }
        return true;
      };
      if (walk(dx, dy, depth, false) !== true) ok = false;
      if (ok && walk(px, py, width, false) !== true) ok = false;
      if (ok && walk(-dx, -dy, 0, true) !== "fill") ok = false;
      if (!ok || !cells.length) continue;
      const near = Math.min(...heads.map((h) => Math.min(...cells.map(([a, b]) => Math.hypot(a - h.x, b - h.y)))));
      if (near < 9) continue;
      best.push({ turns: [[dx, dy, depth], [px, py, width], [-dx, -dy, 0]], score: depth * width + near * 2 });
    }
  }
  best.sort((a, b) => b.score - a.score);
  return best[0] || null;
}

module.exports = {
  id: "ttamogi",
  level: "normal",
  strategy: "E",
  genre: "arcade",
  instrument: {
    script: /\/games\/ttamogi\/game\.js/,
    expose: "() => ({ state, stage, score, lives, pct: claimPct, x: player ? player.x : 0, y: player ? player.y : 0, trailing, dir: player ? player.dir : null, heads: snakes.map((s) => ({ x: s.body[0].x, y: s.body[0].y })), grid: grid ? grid.map((r) => r.join('')) : null })",
  },
  hooks: ["용을 피해 땅을 차지하라!", "선 긋다 잡히면 끝", "몇 %까지 먹을 수 있을까?"],
  captions: { score: ["땅 차지!", "크게 먹었다!", "영역 확장!"], fail: ["앗, 잡혔다!"], clear: ["스테이지 클리어!"] },
  thumbText: ["몇 % 먹어?", "땅땅 차지"],

  async start(io) {
    await io.page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
    await sleep(1000);
    await io.click("#start-btn");
    await sleep(500);
    const s = await io.peek();
    if (s && s.state === "play") io.mark("start", "게임 시작", 0);
    return !!(s && s.state === "play");
  },

  async play(io) {
    let cur = "";
    const steer = async (dx, dy) => {
      const k = KEY[dx + "," + dy];
      if (k && k !== cur) {
        await io.key(k, 30);
        cur = k;
      }
    };
    let pct = 0;
    let lives = null;
    let state = "play";
    while (io.running()) {
      const s = await io.peek();
      if (!s) {
        await sleep(60);
        continue;
      }
      if (s.state !== "play") {
        if (state === "play") io.mark(s.state === "over" ? "fail" : "clear", s.state === "over" ? "게임 끝" : "스테이지 클리어!", s.state === "over" ? 2 : 4);
        state = s.state;
        if (s.state !== "title") {
          await sleep(rand(1800, 2400));
          for (const b of ["#next-btn", "#retry-btn", "#again-btn"]) {
            if (await io.visible(b)) {
              await io.click(b);
              break;
            }
          }
          cur = "";
          pct = 0;
          lives = null;
        }
        await sleep(150);
        continue;
      }
      state = "play";
      if (lives !== null && s.lives < lives) io.mark("fail", "잡혔다!", 2);
      lives = s.lives;
      if (s.pct > pct + 0.5 && pct > 0) io.mark("score", `+${(s.pct - pct).toFixed(1)}%`, s.pct - pct >= 5 ? 2.5 : 1.2);
      pct = s.pct;
      const g = s.grid.map((r) => [...r].map(Number));

      // 1) 가장자리까지 가기
      const path = pathToEdge(g, s.x, s.y);
      if (!path) {
        await sleep(100);
        continue;
      }
      let ok = true;
      for (let i = 1; i < path.length && io.running(); ) {
        const p = await io.peek();
        if (!p || p.state !== "play" || p.lives < lives) {
          ok = false;
          break;
        }
        const idx = path.findIndex(([a, b]) => a === p.x && b === p.y);
        if (idx === path.length - 1) break;
        if (idx >= 0) i = idx + 1;
        await steer(path[i][0] - p.x === 0 ? 0 : Math.sign(path[i][0] - p.x), path[i][0] - p.x === 0 ? Math.sign(path[i][1] - p.y) : 0);
        await sleep(15);
      }
      if (!ok) continue;

      // 2) 네모 고르기 (용이 가까우면 잠깐 기다림)
      const e = await io.peek();
      if (!e || e.state !== "play") continue;
      const box = planBox(g, e.x, e.y, e.heads);
      if (!box) {
        await sleep(rand(150, 300));
        continue;
      }
      // 3) 네모 그리기: 칸 수를 세며 꺾기, 용이 다가오면 바로 꺾어 돌아옴
      const [d0, d1, d2] = box.turns;
      let sx = e.x;
      let sy = e.y;
      await steer(d0[0], d0[1]);
      let leg = 0;
      while (io.running()) {
        const p = await io.peek();
        if (!p || p.state !== "play" || p.lives < lives) break;
        const moved = Math.abs(p.x - sx) + Math.abs(p.y - sy);
        if (leg === 2 && !p.trailing && moved > 0) break; // 내 땅에 닿음 = 차지
        const danger = p.heads.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < 7);
        if (leg === 0 && (moved >= d0[2] || (danger && moved >= 2))) {
          leg = 1;
          sx = p.x;
          sy = p.y;
          await steer(d1[0], d1[1]);
        } else if (leg === 1 && (moved >= d1[2] || danger)) {
          leg = 2;
          sx = p.x;
          sy = p.y;
          await steer(d2[0], d2[1]);
        }
        await sleep(12);
      }
      await sleep(rand(80, 250));
    }
  },
};
