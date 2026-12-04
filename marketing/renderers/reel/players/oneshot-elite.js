"use strict";
/* ONE SHOT 원샷 엘리트(3D 저격): 게임이 열어 둔 window.OneShotElite 를 읽기만 함(카메라 방향 · 표적 머리 위치).
   조준은 진짜 마우스로 화면을 끌어서(터치처럼), 스코프는 화면 버튼, 숨 참기는 Shift, 발사는 스페이스 — 모두 진짜 입력.
   실제 카메라 방향(흔들림 포함)과 머리 방향의 차이가 머리 크기 안일 때만 쏨. 사람처럼 0.3~0.7초 숨 고르기. */
const { sleep, rand } = require("../io");

const peek = (io) =>
  io.page
    .evaluate(() => {
      const O = window.OneShotElite;
      if (!O) return null;
      const G = O.game;
      const res = document.getElementById("result");
      const out = { left: (G.actors || []).filter((a) => a.role === "target" && a.alive).length, state: G.state, ended: !!G.ended, result: !!(res && !res.hidden), scoped: !!G.scoped, cool: G.cool, ammo: G.ammo };
      if (G.state !== "play" || !G.engine || !G.engine.camera) return out;
      const e = G.engine.camera.matrixWorld.elements;
      const fx = -e[8];
      const fy = -e[9];
      const fz = -e[10];
      out.cy = Math.atan2(-fx, -fz);
      out.cp = Math.atan2(fy, Math.hypot(fx, fz));
      out.per = (((G.fov * Math.PI) / 180) / (G.engine.canvas.clientHeight || 720)) * 1.25 * G.settings.sens;
      const n = G.engine.nest;
      out.targets = G.actors
        .filter((a) => a.role === "target" && a.alive && !a.gone && a.root.visible && a.exposed !== false)
        .map((a) => {
          const h = a.isBoard ? a.root.position.clone() : a.headPos();
          if (a.isBoard) h.y += 1.4;
          const x = h.x - n.x;
          const y = h.y - n.y;
          const z = h.z - n.z;
          return { id: a.id, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), dist: Math.hypot(x, y, z), board: !!a.isBoard };
        });
      return out;
    })
    .catch(() => null);

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

module.exports = {
  id: "oneshot-elite",
  level: "hard",
  strategy: "E",
  genre: "action",
  hooks: ["단 한 발, 머리를 노려라", "숨 참고… 탕!", "몇 미터까지 맞힐 수 있을까?"],
  captions: { score: ["헤드샷!", "명중!", "원샷 원킬!"], fail: ["빗나갔다!"], clear: ["임무 완료!"] },
  thumbText: ["한 발에 맞힐까?", "원샷 엘리트"],

  async start(io) {
    await io.page.waitForFunction(() => window.OneShotElite && document.getElementById("boot").hidden, null, { timeout: 120000 });
    await sleep(1200);
    await io.click("#btn-play");
    await sleep(700);
    await io.click(".w-card");
    await sleep(700);
    await io.click(".m-tile");
    await io.page.waitForSelector("#brief:not([hidden])", { timeout: 10000 });
    await sleep(1500);
    await io.click("#b-go");
    await io.page.waitForFunction(() => window.OneShotElite.game.state === "play", null, { timeout: 120000 });
    await sleep(800);
    io.mark("start", "임무 시작", 0);
    return true;
  },

  async play(io) {
    const box = await io.box("#game");
    const cx = box.x + box.width * 0.42;
    const cyy = box.y + box.height * 0.45;
    let breath = false;
    const setBreath = async (on) => {
      if (on === breath) return;
      if (on) await io.keyboard.down("Shift");
      else await io.keyboard.up("Shift");
      breath = on;
    };
    const drag = async (dx, dy) => {
      await io.mouse.move(cx, cyy);
      await io.mouse.down();
      const n = Math.max(2, Math.min(10, Math.round(Math.hypot(dx, dy) / 18)));
      if (Math.hypot(dx, dy) < 8) await io.mouse.move(cx + 8, cyy); // 끌지 않고 떼면 발사되니 조금 돌아감
      for (let i = 1; i <= n; i += 1) {
        await io.mouse.move(cx + (dx * i) / n, cyy + (dy * i) / n);
        await sleep(rand(10, 22));
      }
      await io.mouse.up();
    };
    let prev = null;
    let aimId = null;
    let steady = 0;
    while (io.running()) {
      const s = await peek(io);
      if (!s) {
        await sleep(100);
        continue;
      }
      if (prev && !prev.result && s.result) {
        await setBreath(false);
        const ok = await io.visible("#r-next");
        io.mark(ok ? "clear" : "fail", ok ? "임무 완료!" : "임무 실패", ok ? 4 : 2);
      }
      if (prev && s.left < prev.left && !s.result) io.mark("score", "명중!", 3); // 쓰러진 표적 수로 판단(총알이 날아가는 시간 · 킬캠 포함)
      if (s.result) {
        await sleep(rand(2500, 3200));
        for (const b of ["#r-next", "#r-retry"]) {
          if (await io.visible(b)) {
            await io.click(b).catch(() => {});
            break;
          }
        }
        await sleep(2000);
        aimId = null;
      } else if (s.state !== "play" && (await io.visible("#brief"))) {
        await sleep(rand(1500, 2200)); // 다음 임무 소개 읽기
        await io.click("#b-go").catch(() => {});
        await io.page.waitForFunction(() => window.OneShotElite.game.state === "play", null, { timeout: 120000 }).catch(() => {});
        io.mark("start", "다음 임무", 0);
      } else if (s.state === "play" && s.targets && s.targets.length) {
        let t = s.targets.find((x) => x.id === aimId);
        if (!t) {
          t = s.targets.slice().sort((a, b) => Math.hypot(wrap(a.yaw - s.cy), a.pitch - s.cp) - Math.hypot(wrap(b.yaw - s.cy), b.pitch - s.cp))[0];
          aimId = t.id;
          steady = 0;
        }
        const ey = wrap(t.yaw - s.cy);
        const ep = t.pitch - s.cp;
        const err = Math.hypot(ey, ep);
        const tol = Math.max(0.0005, (t.board ? 0.2 : 0.085) / t.dist);
        if (!s.scoped && err < 0.06) {
          await io.click("#t-scope").catch(() => {});
          await sleep(rand(250, 400));
          continue;
        }
        if (s.scoped && err < 0.01) await setBreath(true);
        if (err > tol * 0.8) {
          steady = 0;
          // 화면 끌기: 오른쪽으로 끌면 왼쪽을 봄(yaw 감소)
          await drag(Math.max(-170, Math.min(170, -ey / s.per)) * rand(0.85, 1), Math.max(-170, Math.min(170, -ep / s.per)) * rand(0.85, 1));
          await sleep(rand(60, 140));
        } else if (s.cool <= 0 && s.ammo > 0) {
          steady += 1;
          if (steady < 2) {
            await sleep(rand(300, 700)); // 숨 고르기
            continue;
          }
          await io.keyboard.press("Space");
          await sleep(500);
          await setBreath(false);
          aimId = null;
          steady = 0;
          await sleep(rand(400, 800));
        } else await sleep(60);
      } else {
        await setBreath(false);
        await sleep(150);
      }
      prev = s;
    }
    await setBreath(false);
  },
};
