import { CONFIG } from '../config.js';
import { Castle } from './castle.js';
import { UNIT_TYPES, ENEMY_TYPES, DECK_SETTINGS } from './unitData.js';
import { CardDeck } from '../ui/cardDeck.js';
import { Fighter } from './fighter.js';
import { Projectile, SweepProjectile } from './projectile.js';
import { createEffect, updateEffects } from './effects.js';
import { updateFighter, separateSoft } from './combat.js';
import { WaveManager } from './waveManager.js';

const B = CONFIG.BATTLE;
const UNIT_BY_ID = Object.fromEntries(UNIT_TYPES.map(u => [u.id, u]));

// 戰場資料與規則。沒有任何 DOM / Canvas 相關程式碼。
export class Battle {
  constructor() {
    this.castle = new Castle(CONFIG.CASTLE);
    this.maxEnergy = CONFIG.ENERGY.MAX;
    this.armyCap = CONFIG.ARMY.MAX_CAPACITY;
    this.bounds = { min: B.X_MIN, max: B.X_MAX, playerMax: B.PLAYER_MAX_X };
    this.waves = new WaveManager();
    this.deck = new CardDeck(UNIT_TYPES, DECK_SETTINGS);   // 四張循環手牌
    this.maxWave = this.waves.totalWaves;

    // 敵方遠程攻擊主堡時使用的「目標」
    const castle = this.castle;
    this.castleTarget = {
      isCastle: true,
      x: castle.x + castle.width - 30,
      y: B.LANE_Y,
      get alive() { return !castle.destroyed; }
    };
    this.reset();
  }

  /** 清除所有角色、敵人、飛行物、特效、冷卻、容量與計時 */
  reset() {
    this.castle.reset();
    this.energy = CONFIG.ENERGY.INITIAL;
    this.time = 0;
    this.units = [];
    this.enemies = [];
    this.projectiles = [];
    this.effects = [];
    this.hazards = [];                       // 地面危害（Boss 隕石的警告圈 / 倒數）
    this.cooldowns = {};
    UNIT_TYPES.forEach(u => { this.cooldowns[u.id] = 0; });
    this.cardDeny = [];                      // 各手牌格：召喚失敗時閃紅的剩餘時間
    for (let i = 0; i < CONFIG.CARDS.COUNT; i++) this.cardDeny.push(0);
    this.deck.reset();                       // 手牌順序回到初始
    this.waves.reset();
  }

  /** 目前波次（0 = 尚未開始） */
  get wave() { return this.waves.waveNumber; }

  get victory() { return this.waves.victory; }

  get aliveEnemyCount() {
    let n = 0;
    for (const e of this.enemies) if (e.alive) n++;
    return n;
  }

  get energyInt() { return Math.floor(this.energy + 1e-6); }

  get castleFrontX() { return this.castle.x + this.castle.width; }

  /** 目前佔用的兵力容量（由場上存活角色即時計算，死亡自動釋放） */
  get armyUsed() {
    let n = 0;
    for (const u of this.units) if (u.alive) n += u.def.capacity;
    return n;
  }

  /** 某兵種目前「存活」的數量（死亡的不算，名額自動釋放） */
  aliveCountOf(id) {
    let n = 0;
    for (const u of this.units) if (u.alive && u.def.id === id) n++;
    return n;
  }

  /** 第 slot 張手牌的狀態（供畫面顯示）；沒有這張牌回傳 null */
  cardState(slot) {
    const def = UNIT_BY_ID[this.deck.hand[slot]];
    if (!def) return null;
    const cd = this.cooldowns[def.id] || 0;
    const aliveCount = this.aliveCountOf(def.id);
    const atLimit = def.maxAlive !== undefined && aliveCount >= def.maxAlive;
    const enoughArmy = this.armyUsed + def.capacity <= this.armyCap;
    const enoughEnergy = this.energyInt >= def.cost;
    return { def, cd, aliveCount, atLimit, enoughArmy, enoughEnergy, usable: !atLimit && cd <= 0 && enoughArmy && enoughEnergy };
  }

  /** 「下一張」預覽的角色資料 */
  get nextDef() { return this.deck.nextId ? UNIT_BY_ID[this.deck.nextId] : null; }

  /** 只在 PLAYING 時由 main 呼叫。 */
  update(dt) {
    this.time += dt;

    this.energy = Math.min(this.maxEnergy, this.energy + CONFIG.ENERGY.REGEN_PER_SEC * dt);

    for (const id in this.cooldowns) {
      if (this.cooldowns[id] > 0) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    }
    for (let i = 0; i < this.cardDeny.length; i++) {
      if (this.cardDeny[i] > 0) this.cardDeny[i] = Math.max(0, this.cardDeny[i] - dt);
    }

    this.castle.update(dt);
    this.waves.update(dt, this);

    for (const u of this.units) updateFighter(u, dt, this);
    for (const e of this.enemies) updateFighter(e, dt, this);
    separateSoft(this.units, this.enemies, this, dt);   // 軟碰撞：同隊可穿越，重疊時依優先權輕推開（不會推過敵人）
    separateSoft(this.enemies, this.units, this, dt);

    for (const p of this.projectiles) p.update(dt, this);
    this.projectiles = this.projectiles.filter(p => !p.done);

    this.units = this._cull(this.units);
    this.enemies = this._cull(this.enemies);

    this._updateHazards(dt);
    updateEffects(this.effects, dt);
  }

  /**
   * 召喚第 slot 張手牌。回傳 'ok' | 'limit' | 'cooldown' | 'army' | 'energy' | 'invalid'。
   * 只有成功時才會扣能量、進入冷卻、並讓手牌輪替；失敗不輪替。
   */
  summon(slot) {
    const def = UNIT_BY_ID[this.deck.hand[slot]];
    if (!def) return 'invalid';

    let result = 'ok';
    if (def.maxAlive !== undefined && this.aliveCountOf(def.id) >= def.maxAlive) result = 'limit';   // 該兵種已達召喚上限
    else if (this.cooldowns[def.id] > 0) result = 'cooldown';
    else if (this.armyUsed + def.capacity > this.armyCap) result = 'army';
    else if (this.energyInt < def.cost) result = 'energy';

    if (result !== 'ok') {
      this.cardDeny[slot] = 0.35;
      return result;
    }

    this.energy = Math.max(0, this.energy - def.cost);
    this.cooldowns[def.id] = def.cooldown;

    const x = B.PLAYER_SPAWN_X + Math.random() * 10 - 4;
    const { y } = this.pickSpawnY(this.units, x);
    const u = new Fighter(def, 'player', x, y);
    this.units.push(u);
    this.addEffect('summon', x, u.y, { color: '#fff7c2' });

    this.deck.cycle(slot);               // 手牌輪替：用掉的卡去牌池尾端，新卡補進同一格
    return 'ok';
  }

  /** 生成敵人；生成點被同隊單位擠滿時回傳 false（稍後重試） */
  spawnEnemy(typeId) {
    const def = ENEMY_TYPES[typeId];
    if (!def) return false;
    const x = B.ENEMY_SPAWN_X + Math.random() * 20 - 10;
    const { y, free } = this.pickSpawnY(this.enemies, x);
    if (!free) return false;
    const e = new Fighter(def, 'enemy', x, y);
    this.enemies.push(e);
    this.addEffect('summon', x, e.y, { color: '#e2b8ff' });
    return true;
  }

  /** 在 x 附近挑最空的 y（用軟碰撞的橢圓距離判斷）。free = 找得到完全不重疊的位置 */
  pickSpawnY(list, x) {
    let bestY = B.LANE_Y;
    let bestD = -1;
    for (const off of B.SPAWN_YS) {
      const y = B.LANE_Y + off;
      let d = Infinity;
      for (const f of list) {
        if (!f.alive) continue;
        d = Math.min(d, Math.hypot((f.x - x) / B.SEP_RX, (f.y - y) / B.SEP_RY));
      }
      if (d > bestD) { bestD = d; bestY = y; }
      if (d >= 1) break;
    }
    return { y: bestY, free: bestD >= 1 };
  }

  // ----- 供 combat / projectile 呼叫 -----

  addProjectile(opts) { this.projectiles.push(opts.sweep ? new SweepProjectile(opts) : new Projectile(opts)); }

  addEffect(type, x, y, opts) {
    if (this.effects.length > 300) this.effects.shift();
    this.effects.push(createEffect(type, x, y, opts));
  }

  damageFighter(target, amount) {
    if (!target.alive) return;
    target.takeDamage(amount);
    this.addEffect('damageText', target.x + (Math.random() * 16 - 8), target.y + target.def.hpBarY - 6, {
      value: amount, color: target.team === 'enemy' ? '#fff3b0' : '#ff9a9a'
    });
  }

  healFighter(target, amount) {
    if (!target.alive) return 0;
    const healed = target.heal(amount);
    if (healed > 0) {
      this.addEffect('heal', target.x, target.y);
      this.addEffect('damageText', target.x, target.y + target.def.hpBarY - 6, { value: `+${healed}`, color: '#8dff9a' });
    }
    return healed;
  }

  damageCastle(amount, y = B.LANE_Y) {
    if (this.castle.destroyed) return;
    this.castle.takeDamage(amount);
    this.addEffect('damageText', this.castleFrontX - 10, y - 70, { value: amount, color: '#ff6f6f' });
  }

  /** 以 cx 為中心、半徑 radius（水平）內所有敵對單位受到傷害 */
  aoeDamage(attackerTeam, cx, radius, amount) {
    const foes = attackerTeam === 'player' ? this.enemies : this.units;
    for (const foe of foes) {
      if (foe.alive && Math.abs(foe.x - cx) <= radius) this.damageFighter(foe, amount);
    }
  }

  // ----- Boss 隕石：地面危害與擊退 -----

  addHazard(opts) {
    const h = { t: 0, done: false, ...opts };
    this.hazards.push(h);
    return h;
  }

  _updateHazards(dt) {
    for (const h of this.hazards) {
      if (h.done) continue;
      if (h.owner && !h.owner.alive) { h.done = true; h.cancelled = true; continue; }   // Boss 死亡：取消蓄力與隕石
      h.t += dt;
      if (h.t >= h.dur) { this._resolveMeteor(h); h.done = true; }
    }
    this.hazards = this.hazards.filter(h => !h.done);
  }

  /** 隕石落下：只傷害我方角色，每名角色最多一次；存活者被擊退 */
  _resolveMeteor(h) {
    const victims = this.units.filter(u => u.alive && Math.abs(u.x - h.x) <= h.radius);
    for (const u of victims) {
      this.damageFighter(u, h.damage);
      if (u.alive) this.knockback(u, h.knockback, h.knockbackTime);
    }
    this.addEffect('meteorBlast', h.x, h.y, { radius: h.radius });
    this.addEffect('shockwave', h.x, h.y, { radius: h.radius });
  }

  /**
   * 擊退：向左（朝我方城堡）推 dist 像素，歷時 dur 秒。
   * 不會穿過主堡（左界）、也不會穿過位於左側的敵人；實際距離不足時只推到可推的位置。
   */
  knockback(f, dist, dur) {
    if (!f.alive) return false;
    let toX = Math.max(this.castleFrontX + 8, f.x - dist);
    for (const e of this.enemies) if (e.alive && e.x < f.x) toX = Math.max(toX, e.x + B.FOE_GAP);
    toX = Math.min(toX, f.x);
    if (f.x - toX < 1) return false;                     // 已經貼著城堡 / 敵人：無處可退，不做無意義的硬直
    f.startKnockback(toX, dur);
    this.addEffect('knockDust', f.x, f.y);
    return true;
  }

  castleInReach(f) {
    return !this.castle.destroyed && f.x - this.castleFrontX <= f.def.range;
  }

  /** Boss 死亡：清除所有隕石警告 / 蓄力 / 相關特效與飛行物 */
  _onBossDeath(boss) {
    this.hazards = this.hazards.filter(h => h.owner !== boss);
    this.effects = this.effects.filter(e => e.type !== 'meteorBlast');
    this.projectiles = this.projectiles.filter(p => p.owner !== boss);
    boss.clearActions();
  }

  _cull(list) {
    const alive = [];
    for (const f of list) {
      if (f.alive) alive.push(f);
      else {
        this.addEffect('death', f.x, f.y, { team: f.team });
        if (f.def.boss) this._onBossDeath(f);
      }
    }
    return alive;
  }
}
