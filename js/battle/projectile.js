// 飛行道具：箭（單體）與火球（範圍）。命中時透過 battle 的方法造成傷害。
export class Projectile {
  constructor({ kind, team, x, y, target, damage, speed, aoeRadius = 0, style = 'normal', big = false }) {
    this.kind = kind;
    this.style = style;             // 'breaker' = 破陣射手的箭（外觀不同）
    this.big = big;                 // 強化魔法（外觀放大）
    this.team = team;
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.speed = speed;
    this.aoeRadius = aoeRadius;
    this.tx = target.x;
    this.ty = target.y - 28;
    this.gy = target.y;
    this.angle = 0;
    this.age = 0;
    this.done = false;
  }

  update(dt, battle) {
    this.age += dt;
    if (this.target && this.target.alive) {   // 目標存活時持續追蹤
      this.tx = this.target.x;
      this.ty = this.target.y - 28;
      this.gy = this.target.y;
    }
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dt;
    this.angle = Math.atan2(dy, dx);

    if (dist <= step + 6 || this.age > 3) {
      this._arrive(battle);
      this.done = true;
      return;
    }
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }

  _arrive(battle) {
    if (this.kind === 'arrow') {
      if (this.target.isCastle) {                 // 敵方遠程射向主堡
        battle.damageCastle(this.damage, this.gy);
        battle.addEffect('hit', this.tx, this.ty);
      } else if (this.target.alive) {
        battle.damageFighter(this.target, this.damage);
        battle.addEffect('hit', this.tx, this.ty);
      }
    } else {
      battle.addEffect('explosion', this.tx, this.gy, { radius: this.aoeRadius });
      battle.aoeDamage(this.team, this.tx, this.aoeRadius, this.damage);
    }
  }
}

/**
 * 直線穿透型飛行道具：穿透箭（pierce）與劍氣（swordwave）。
 * 沿 dir 方向前進 length 像素；經過的敵對單位（|y 差| ≤ band）各受傷一次，最多 maxHits 名，達到上限就消失。
 * 傷害用「經過當下」的即時位置判定，不鎖定目標，也不會重複傷害同一個單位。
 */
export class SweepProjectile {
  constructor({ kind, team, x, y, dir, laneY, damage, speed, length, band, maxHits }) {
    this.kind = kind;
    this.team = team;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.laneY = laneY;
    this.damage = damage;
    this.speed = speed;
    this.length = length;
    this.band = band;
    this.maxHits = maxHits;
    this.traveled = 0;
    this.hits = new Set();
    this.angle = dir > 0 ? 0 : Math.PI;
    this.age = 0;
    this.done = false;
  }

  update(dt, battle) {
    this.age += dt;
    const step = Math.min(this.speed * dt, this.length - this.traveled);
    const x0 = this.x, x1 = this.x + this.dir * step;
    const lo = Math.min(x0, x1) - 4, hi = Math.max(x0, x1) + 4;
    const foes = this.team === 'player' ? battle.enemies : battle.units;
    const candidates = [];
    for (const foe of foes) {
      if (!foe.alive || this.hits.has(foe)) continue;
      if (Math.abs(foe.y - this.laneY) > this.band) continue;
      if (foe.x >= lo && foe.x <= hi) candidates.push(foe);
    }
    candidates.sort((a, b) => Math.abs(a.x - x0) - Math.abs(b.x - x0));     // 由近到遠依序命中
    for (const foe of candidates) {
      if (this.hits.size >= this.maxHits) break;
      this.hits.add(foe);
      battle.damageFighter(foe, this.damage);
      battle.addEffect('hit', foe.x, foe.y - 28);
    }
    this.x = x1;
    this.traveled += step;
    if (this.traveled >= this.length - 1e-6 || this.hits.size >= this.maxHits) this.done = true;
  }
}
