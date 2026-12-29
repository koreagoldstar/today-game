/**
 * 오늘의 모험가 — 던전 전투 규칙 (정수만 쓰는 0.1초 단위 계산)
 * 서버(schema.sql 의 adventure.replay)가 같은 씨앗 · 같은 스킬 입력으로 처음부터 다시 계산해 승패를 정한다.
 * 이 파일을 고치면 replay 도 똑같이 고치고 `node scripts/today-adventure/test-server.js` 로 두 결과가 같은지 확인한다.
 */
((root, make) => {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.ADV_BATTLE = make();
})(typeof self !== "undefined" ? self : this, () => {
  "use strict";
  const div = (a, b) => Math.floor(a / b);

  class Battle {
    /** @param run { seed, stats:{atk,def,hp,crit,aspd,job,x}, skills:[7] } */
    constructor(B, run, floor) {
      this.B = B;
      this.F = B.fight;
      this.waves = floor.waves;
      this.s = run.stats;
      this.X = run.stats.x || {}; // 레벨 11부터 붙는 능력 (balance.js 의 grow). 없으면 모두 0
      this.lv = run.skills;
      this.sk = B.jobs[run.stats.job || 0].skills;
      this.x = run.seed;
      this.t = 0;
      this.hp = run.stats.hp;
      this.mp = this.F.mpStart;
      this.cd = this.sk.map(() => 0);
      this.pot = [...(run.stats.pot || [0, 0])]; // 체력 · 마나 물약 (이 판에 쓸 수 있는 수)
      this.pcd = [0, 0];
      this.guard = 0;
      this.shield = 0; // 보호막이 앞으로 대신 맞아 줄 양
      this.focus = 0;
      this.slow = 0; // 얼음에 맞으면 기본 공격이 느려진다
      this.gauge = 0;
      this.nth = 0; // 기본 공격을 몇 번 했나
      this.over = 0; // 1 승리 · 2 패배 · 3 시간 초과
      this.log = [];
      this.ev = [];
      this.w = -1;
      this.pause = 0;
      this.next();
    }
    rnd(n) {
      this.x = (this.x * 48271) % 2147483647;
      return this.x % n;
    }
    next() {
      this.w++;
      this.mobs = this.waves[this.w].map((m) => ({ ...m, hp: m.wait ? 0 : m.hp, max: m.hp, g: 0, n: 0, charge: 0, stun: 0, burn: 0, hits: 0, wall: 0, open: 0, ph: 0, k: 0 }));
      this.pause = this.F.waveGap;
      this.ev.push({ k: "wave", w: this.w });
    }
    /** 0~3 스킬 · 4 체력 물약 · 5 마나 물약 · 6~8 나중에 배우는 스킬. 기록에도 이 번호가 남는다 */
    /** 스킬에 드는 마나 · 다시 쓰기 시간 (마나 순환 특성이면 줄어든다) */
    cost(i) { return div(this.sk[i].mp * 10 * (1000 - (this.X.flow || 0)), 1000); }
    canCast(i) {
      if (i === 4 || i === 5) return !this.over && this.pause === 0 && this.pot[i - 4] > 0 && this.pcd[i - 4] === 0 && (i === 4 ? this.hp < this.s.hp : this.mp < this.F.mpMax);
      if (i > 5) i -= 2;
      return !this.over && this.lv[i] > 0 && this.cd[i] === 0 && this.mp >= this.cost(i) && this.pause === 0;
    }
    /** 다음 계산 때 스킬을 쓴다 */
    cast(i) {
      if (this.canCast(i) && this.queued == null) this.queued = i;
    }
    hero(m, mul, k, r = 0, all = 0) {
      const a = this.s.atk, X = this.X;
      let v = div(div(a * a, a + m.def) * mul, 1000);
      v = div(v * (900 + this.rnd(201)), 1000);
      const crit = this.rnd(1000) < this.s.crit + (this.focus > 0 ? this.sk[3].mul + this.sk[3].mulUp * (this.lv[3] - 1) : 0);
      if (crit) v = div(v * (this.B.hero.critDmg + (X.cdmg || 0)), 1000);
      let up = k === "basic" ? 0 : (X.skd || 0) + (all ? X.aoe || 0 : 0);
      if (m.boss) up += (X.boss || 0) + Math.min(20 * (X.hunt || 0), m.hits * (X.hunt || 0));
      if (this.hp * 2 < this.s.hp) up += X.rage || 0;
      if (m.hp * 10 < m.max * 3) up += X.exec || 0;
      v = div(v * (1000 + up), 1000);
      if (m.wall > 0) v = div(v, 2); else if (m.open > 0) v = div(v * 1300, 1000); // 방패를 두른 동안 · 큰 공격 뒤의 빈틈
      v = Math.max(1, v);
      m.hits++;
      m.hp = Math.max(0, m.hp - v);
      if (X.dot) for (const o of this.mobs) if (o === m || X.spread) o.burn = 30;
      if (crit && X.crmp) this.mp = Math.min(this.F.mpMax, this.mp + X.crmp);
      this.ev.push({ k: "hit", i: this.mobs.indexOf(m), v, crit, by: k, r, dead: m.hp === 0 });
      if (m.hp === 0 && X.chain) for (const o of this.mobs) if (o.hp > 0) this.sting(o, X.chain, "chain");
    }
    /** 운이 끼어들지 않는 덤 피해: 공격력의 pm 천분율 (가시 · 되돌리기 · 화상 · 연쇄 폭발) */
    sting(m, pm, by) {
      const a = this.s.atk, v = Math.max(1, div(div(a * a, a + m.def) * pm, 1000));
      m.hp = Math.max(0, m.hp - v);
      this.ev.push({ k: "sting", i: this.mobs.indexOf(m), v, by, dead: m.hp === 0 });
    }
    foe(m, mul) {
      const a = m.atk, F = this.F, P = m.p || {};
      let v = div(div(a * a, a + (P.far ? div(this.s.def, 2) : this.s.def)) * mul, 1000);
      v = div(v * (900 + this.rnd(201)), 1000);
      const heavy = mul > 1000;
      const guarded = this.guard > 0;
      const G = this.sk[2], p = G.mul + G.mulUp * (this.lv[2] - 1);
      let miss = false;
      v = div(v * (1000 - (this.X.dr || 0)), 1000);
      if (this.X.eva && !heavy && this.rnd(1000) < this.X.eva) { miss = true; v = 0; }
      else if (guarded && G.way === "dodge") { if ((miss = heavy || this.rnd(1000) < p)) v = 0; }
      else if (guarded && G.way === "barrier") {
        const a = Math.min(this.shield, v);
        this.shield -= a;
        v -= a;
        if (this.shield === 0) this.guard = 0;
      } else {
        if (guarded) v = div(v * Math.max(100, 1000 - p), 1000);
        v = Math.max(1, v);
      }
      this.hp = Math.max(0, this.hp - v);
      if (heavy && guarded) {
        m.stun = this.F.stunTicks;
        this.mp = Math.min(this.F.mpMax, this.mp + this.F.parryMp);
        if (this.X.holy && this.hp > 0) this.mend(this.X.holy);
      }
      if (P.ice && !miss) this.slow = P.ice;
      this.ev.push({ k: "hurt", i: this.mobs.indexOf(m), v, heavy, guarded, miss, parry: heavy && guarded });
      const back = miss ? 0 : (this.X.thorn || 0) + (guarded && G.way === "counter" ? F.counter : 0);
      if (back && this.hp > 0) this.sting(m, back, "thorn");
    }
    mend(pm) {
      const v = Math.min(this.s.hp - this.hp, div(this.s.hp * pm, 1000));
      this.hp += v;
      this.ev.push({ k: "heal", v });
    }
    /** 재주: 보스의 단계 바뀜 · 동료 부르기 · 회복 · 방패. 기절한 동안에는 쓰지 못한다 */
    trick(m) {
      const i = this.mobs.indexOf(m), P = m.p;
      if (P.ph) {
        const ph = m.hp * 10 > m.max * 7 ? 0 : m.hp * 10 > m.max * 3 ? 1 : 2;
        if (ph > m.ph) {
          m.ph = ph; m.wall = 20;
          this.ev.push({ k: "phase", i, ph });
          this.mobs.forEach((o, j) => { if (o.wait && o.wait <= ph) { o.wait = 0; o.hp = o.max; this.ev.push({ k: "call", i: j }); } });
        }
      }
      m.k++;
      if (P.heal && m.k % 50 === 0) for (const o of this.mobs) if (o.hp > 0) o.hp = Math.min(o.max, o.hp + div(o.max * P.heal, 1000));
      if (P.heal && m.k % 50 === 0) this.ev.push({ k: "mend", i });
      if (P.guard && m.k % 60 === 0) { m.wall = 20; this.ev.push({ k: "wall", i }); }
    }
    step() {
      if (this.over) return;
      const F = this.F;
      this.t++;
      this.mp = Math.min(F.mpMax, this.mp + F.mpRegen);
      for (let i = 0; i < this.cd.length; i++) if (this.cd[i] > 0) this.cd[i]--;
      for (let i = 0; i < 2; i++) if (this.pcd[i] > 0) this.pcd[i]--;
      if (this.guard > 0) this.guard--;
      if (this.focus > 0) this.focus--;
      if (this.slow > 0) this.slow--;
      if (this.pause > 0) {
        this.pause--;
        this.queued = null;
      } else {
        let q = this.queued;
        this.queued = null;
        if ((q === 4 || q === 5) && this.canCast(q)) {
          const P = this.B.shop;
          this.log.push([this.t, q]);
          this.pot[q - 4]--;
          this.pcd[q - 4] = P.cd;
          const v = q === 4 ? Math.min(this.s.hp - this.hp, div(this.s.hp * P.heal, 100)) : Math.min(this.F.mpMax - this.mp, P.mana);
          if (q === 4) this.hp += v; else this.mp += v;
          this.ev.push({ k: "potion", s: q, v });
        } else if (q != null && this.canCast(q)) {
          this.log.push([this.t, q]);
          if (q > 5) q -= 2;
          const sk = this.sk[q];
          const mul = sk.mul + sk.mulUp * (this.lv[q] - 1);
          this.mp -= this.cost(q);
          this.cd[q] = div(sk.cd * (1000 - (this.X.flow || 0)), 1000);
          this.ev.push({ k: "cast", s: q });
          if (q === 2) { this.guard = sk.dur; this.shield = div(this.s.hp * mul, 1000); if (sk.heal) this.mend(sk.heal); }
          else if (q === 3) this.focus = sk.dur;
          else {
            const by = ["smash", "spin"][q] || sk.id;
            for (let r = 0; r < sk.hits; r++) {
              if (sk.all) { for (const m of this.mobs) if (m.hp > 0) this.hero(m, mul, by, r, 1); }
              else { const m = this.mobs.find((o) => o.hp > 0); if (m) this.hero(m, mul, by, r); }
            }
            if (sk.stun) for (const m of this.mobs) if (m.hp > 0) m.stun = Math.max(m.stun, sk.stun);
            if (sk.heal) this.mend(sk.heal);
          }
        }
        const quick = this.guard > 0 && this.sk[2].way === "dodge" ? div(this.s.aspd * F.dodgeHaste, 100) : this.s.aspd;
        this.gauge += this.slow > 0 ? div(quick, 2) : quick;
        if (this.gauge >= 1000) {
          this.gauge -= 1000;
          const m = this.mobs.find((o) => o.hp > 0);
          if (m) this.hero(m, 1000, "basic");
          if (this.X.dbl && ++this.nth % 4 === 0) { const o = this.mobs.find((q) => q.hp > 0); if (o) this.hero(o, 1000, "basic", 1); }
        }
        if (this.t % 10 === 0) {
          for (const m of this.mobs) if (m.burn > 0 && m.hp > 0) this.sting(m, this.X.dot, "burn");
          if (this.X.regen) this.hp = Math.min(this.s.hp, this.hp + div(this.s.hp * this.X.regen, 1000));
        }
        for (const m of this.mobs) if (m.burn > 0) m.burn--;
        for (const m of this.mobs) {
          if (m.hp <= 0 || this.hp <= 0) continue;
          if (m.wall > 0) m.wall--;
          if (m.open > 0) m.open--;
          if (m.stun > 0) {
            m.stun--;
            continue;
          }
          const P = m.p || {};
          if (m.p) this.trick(m);
          if (m.charge > 0) {
            m.charge--;
            if (m.charge === 0) { this.foe(m, m.boss ? F.heavyMul : F.rushMul); if (P.ph) m.open = 15; }
            continue;
          }
          m.g += div(m.spd * (10 + m.ph), 10);
          if (m.g >= 1000) {
            m.g -= 1000;
            m.n++;
            if (m.boss ? m.n % (m.ph > 1 ? 2 : F.heavyEvery) === 0 : P.rush && m.n % P.rush === 0) {
              m.charge = m.boss ? F.chargeTicks : F.rushTicks;
              this.ev.push({ k: "charge", i: this.mobs.indexOf(m) });
            } else if (P.multi && (!P.ph || m.ph > 0)) { for (let r = 0; r < P.multi; r++) if (this.hp > 0 && m.hp > 0) this.foe(m, div(1200, P.multi)); }
            else this.foe(m, 1000);
          }
        }
        if (this.hp <= 0) this.end(2);
        else if (this.mobs.every((m) => m.hp <= 0)) {
          if (this.w + 1 >= this.waves.length) this.end(1);
          else this.next();
        }
      }
      if (!this.over && this.t >= this.B.dungeon.maxTicks) this.end(3);
    }
    end(r) {
      this.over = r;
      this.ev.push({ k: "end", r });
    }
    /** 자동 스킬: 강타는 방어로 막고, 나머지는 쓸 수 있을 때 쓴다 */
    auto() {
      if (this.hp * 100 < this.s.hp * 35 && this.canCast(4)) return this.cast(4);
      const boss = this.mobs.find((m) => m.boss && m.hp > 0);
      const charging = this.mobs.some((m) => m.charge > 0 && m.charge < 14);
      if (this.canCast(2) && (charging || (!boss && this.hp * 2 < this.s.hp))) return this.cast(2);
      const alive = this.mobs.filter((m) => m.hp > 0).length;
      const keep = boss && this.lv[2] ? 160 : 0; // 보스전에선 방어용 마나를 남긴다
      const ok = (i) => this.canCast(i) && this.mp - this.cost(i > 5 ? i - 2 : i) >= keep;
      if (ok(3) && (boss || alive >= 2)) return this.cast(3);
      // 나중에 배운 스킬: 큰 것부터. 회복이 큰 스킬은 다쳤을 때, 모두 치는 스킬은 둘 이상이거나 보스일 때
      for (const i of [8, 7, 6]) {
        const s = this.sk[i - 2];
        if (ok(i) && (s.heal > 250 ? this.hp * 100 < this.s.hp * 60 : !s.all || boss || alive >= 2)) return this.cast(i);
      }
      if (ok(1) && alive >= 2) return this.cast(1);
      if (ok(0)) return this.cast(0);
    }
  }
  return Battle;
});
