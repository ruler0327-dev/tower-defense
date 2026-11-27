import { CONFIG } from '../config.js';

const B = CONFIG.BATTLE;

/* ============================================================
 * 移動 / 碰撞設計（簡述）
 *  1. 同隊角色「不會互相擋路」：近戰可以穿過站在前面的遠程 / 治療師，不會卡住。
 *  2. 只有 敵對單位（FOE_GAP）、安全界線、主堡 會限制前進。
 *  3. 避免重疊靠「軟碰撞」（separateSoft）：重疊時依讓位優先權輕輕推開，
 *     盾兵 / 重甲獸最不容易被推，治療師 / 遠程最先讓位；正在攻擊的角色幾乎不被推動。
 *  4. 沒有敵人時依 holdBack 排隊形：盾兵最前排、近戰次之、遠程在後、治療師最後。
 * ============================================================ */

/* ---------------- 目標搜尋 ---------------- */

/** 前方最近的敵對單位（不限距離）。回傳 { foe, dx } 或 null */
function nearestFoeAhead(f, foes) {
  let best = null;
  let bestDx = Infinity;
  for (const foe of foes) {
    if (!foe.alive) continue;
    const dx = (foe.x - f.x) * f.dir;   // 正值 = 在前方
    if (dx < -10) continue;
    if (dx < bestDx) { bestDx = dx; best = foe; }
  }
  return best ? { foe: best, dx: bestDx } : null;
}

function foesOf(f, battle) { return f.team === 'player' ? battle.enemies : battle.units; }

/** g 是否在 f 的攻擊距離內（只算前方，含少量重疊） */
function inRangeAhead(f, g) {
  const dx = (g.x - f.x) * f.dir;
  return dx >= -10 && dx <= f.def.range;
}

/** 嘲諷：敵人身邊（半徑內）有「嘲諷中且存活」的盾兵時，回傳最近的那一個 */
function findTaunter(f, battle) {
  let best = null, bd = Infinity;
  for (const u of battle.units) {
    if (!u.alive || u.def.skill?.type !== 'taunt' || !(battle.time < u.tauntUntil)) continue;
    const d = Math.abs(u.x - f.x);
    if (d <= u.def.skill.radius && d < bd) { bd = d; best = u; }
  }
  return best;
}

/** 破陣射手專用：射程內依 治療師 > 法師 > 弓箭手 > 其他 選目標，同優先度取最近 */
const REAR_PRIORITY = { healer: 0, mage: 1, archer: 2 };
function pickRearTarget(f, foes) {
  let best = null, bp = 99, bd = Infinity;
  for (const g of foes) {
    if (!g.alive || !inRangeAhead(f, g)) continue;
    const p = REAR_PRIORITY[g.def.id] ?? 3;
    const d = Math.abs(g.x - f.x);
    if (p < bp || (p === bp && d < bd)) { bp = p; bd = d; best = g; }
  }
  return best;
}

/** 統一的目標選擇：回傳 { near, target }。target = 射程內要攻擊的目標（可能是 null） */
function chooseTarget(f, battle) {
  const foes = foesOf(f, battle);
  const near = nearestFoeAhead(f, foes);
  if (f.team === 'enemy') {
    const taunter = f.def.ignoreTaunt ? null : findTaunter(f, battle);   // 嘲諷優先（且盾兵在射程內才會被鎖定；破陣射手不受嘲諷影響）
    if (taunter && inRangeAhead(f, taunter)) return { near, target: taunter };
    if (f.def.targetRule === 'rear') return { near, target: pickRearTarget(f, foes) };
  }
  const target = near && near.dx <= f.def.range ? near.foe : null;
  return { near, target };
}

/* ---------------- 移動 ---------------- */

/** 向前移動：只受 安全界線 / 敵對單位 / 主堡 限制，不會被同隊擋住 */
function stepForward(f, dt, battle, near, maxX) {
  const d = f.dir;
  let nx = f.x + d * f.speed * dt;
  let limited = false;

  if (f.team === 'player') {
    if (nx >= maxX) { nx = maxX; limited = true; }
  } else {
    const lo = battle.castleFrontX + 8;
    if (nx <= lo) { nx = lo; limited = true; }
  }
  if (near) {                                  // 不得穿越敵對單位
    const lim = near.foe.x - d * B.FOE_GAP;
    const clipped = d > 0 ? Math.min(nx, lim) : Math.max(nx, lim);
    if (clipped !== nx) { nx = clipped; limited = true; }
  }
  if ((nx - f.x) * d < 0) nx = f.x;            // 不會因為限制而被往後拉

  const moved = Math.abs(nx - f.x);
  f.x = nx;
  if (moved > 0.01) { f.moving = true; f.walkPhase += moved * 0.12; }
  if (limited && moved <= 0.01) f.atGoal = true;
}

/** 我方遠程 / 治療往後退，與敵人保持距離（不會退到主堡裡） */
function retreat(f, dt, battle) {
  if (f.team !== 'player') return;
  const minX = battle.castleFrontX + 40;
  if (f.x <= minX) { f.atGoal = true; return; }
  const moved = Math.min(f.x - minX, f.speed * 0.7 * dt);
  f.x -= moved;
  f.moving = true;
  f.walkPhase += moved * 0.12;
}

/** 我方可前進的最遠 x：有敵人時追擊（隊形只收一半），沒有敵人時依 holdBack 完整站位；永遠不超過安全界線 */
function playerLimitX(f, aggro) {
  return B.PLAYER_MAX_X - (f.def.holdBack ?? 0) * (aggro ? 0.5 : 1);
}

/**
 * 軟碰撞：同隊角色可以穿越，只在「橢圓範圍」內重疊時被輕輕推開（主要沿 y；兩人都停著時才少量沿 x）。
 * 讓位量依優先權分配：優先權越高、正在攻擊者，被推得越少。
 */
export function separateSoft(list, foes, battle, dt = 1 / 60) {
  const RX = B.SEP_RX, RY = B.SEP_RY;
  const yLo = B.LANE_Y - B.LANE_DEPTH, yHi = B.LANE_Y + B.LANE_DEPTH;
  const xLo = battle.castleFrontX + 8;
  const mobility = f => (1 / f.priority) * (f.engaged ? 0.3 : 1);
  // 推開速度上限：每個角色這一幀最多被推 SEP_SPEED × dt 像素，避免重疊瞬間「彈」一下
  const maxPush = B.SEP_SPEED * dt;
  const x0 = list.map(f => f.x), y0 = list.map(f => f.y);

  // 軟碰撞只負責「同隊不重疊」，絕不能把角色推過敵人：
  // 記下每個角色前方敵人的距離上限（不超過 FOE_GAP、也不會比原本更近），推開後再夾回去。
  const limits = list.map(f => {
    const out = [];
    for (const g of foes) {
      const gap = (g.x - f.x) * f.dir;
      if (g.alive && gap >= 0) out.push({ g, gap: Math.min(B.FOE_GAP, gap) });
    }
    return out;
  });

  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive) continue;
        const ex = (b.x - a.x) / RX, ey = (b.y - a.y) / RY;
        const d = Math.hypot(ex, ey);
        if (d >= 1) continue;

        let nx, ny;
        if (d < 1e-3) { nx = 0; ny = (a.id + b.id) % 2 ? 1 : -1; }
        else { nx = ex / d; ny = ey / d; }
        const amount = 1 - d;
        // 只在「兩人都停著」時才沿 x 推開；任一方正在走路（例如近戰穿越遠程）就只往 y 側移，
        // 這樣被穿越的人不會被一路往前推，也就不會變成另一種形式的堵塞。
        const settled = !a.moving && !b.moving;
        const wx = settled ? nx * RX * amount * 0.6 : 0;
        const wy = ny * RY * amount;
        const ma = mobility(a), mb = mobility(b);
        const sa = ma / (ma + mb), sb = 1 - sa;
        a.x -= wx * sa; a.y -= wy * sa;
        b.x += wx * sb; b.y += wy * sb;
        moved = true;
      }
    }
    for (let i = 0; i < list.length; i++) {      // 邊界：通道上下、主堡、我方安全界線、敵人
      const f = list[i];
      f.x = Math.min(x0[i] + maxPush, Math.max(x0[i] - maxPush, f.x));      // 限制推開速度
      f.y = Math.min(y0[i] + maxPush, Math.max(y0[i] - maxPush, f.y));
      f.y = Math.min(yHi, Math.max(yLo, f.y));
      f.x = Math.min(f.team === 'player' ? battle.bounds.playerMax : battle.bounds.max, Math.max(xLo, f.x));
      for (const { g, gap } of limits[i]) {
        if ((g.x - f.x) * f.dir < gap) f.x = g.x - f.dir * gap;
      }
    }
    if (!moved) break;
  }
}

/* ---------------- 攻擊 ---------------- */

const SKILL_COUNTED = new Set(['pierce', 'swordwave', 'empower', 'power']);   // 以「普通攻擊次數」計數的技能

/** 這次出手是否為技能攻擊：已累積 every 次普通攻擊，下一次攻擊就是技能 */
function skillReady(f) {
  const sk = f.def.skill;
  return !!(sk && SKILL_COUNTED.has(sk.type) && f.skillCount >= sk.every);
}

function callout(f, battle, label, color) {
  battle.addEffect('damageText', f.x, f.y + f.def.hpBarY - 24, { value: label, color });
}

function attack(f, aim, battle, skill) {
  const d = f.def;
  const sk = skill ? d.skill : null;
  switch (d.attackType) {
    case 'melee':
      if (sk && sk.type === 'swordwave') {                 // 劍氣：向前掃出一道氣刃，穿過前方多名敵人
        battle.addProjectile({ sweep: true, kind: 'swordwave', team: f.team, x: f.x + f.dir * 20, y: f.y - 26, dir: f.dir, laneY: f.y,
          damage: Math.round(d.atk * sk.damageMul), speed: sk.speed, length: sk.length, band: sk.band, maxHits: sk.maxHits });
        callout(f, battle, '劍氣！', '#bfe9ff');
      } else if (!aim.isCastle) {
        battle.damageFighter(aim, d.atk);
        battle.addEffect('slash', aim.x - f.dir * 10, aim.y - 26, { dir: f.dir });
      } else {
        battle.damageCastle(d.atk, f.y);
        battle.addEffect('slash', battle.castleFrontX, f.y - 26, { dir: f.dir });
      }
      break;
    case 'arrow':
      if (sk && sk.type === 'pierce') {                    // 穿透箭：沿攻擊方向直線飛行，最多貫穿 maxHits 名敵人
        battle.addProjectile({ sweep: true, kind: 'pierce', team: f.team, x: f.x + f.dir * 22, y: f.y - 30, dir: f.dir, laneY: aim.isCastle ? f.y : aim.y,
          damage: Math.round(d.atk * sk.damageMul), speed: sk.speed, length: sk.length, band: sk.band, maxHits: sk.maxHits });
        callout(f, battle, '穿透箭！', '#9be7ff');
      } else {
        battle.addProjectile({ kind: 'arrow', style: d.id === 'breaker' ? 'breaker' : 'normal', team: f.team, x: f.x + f.dir * 22, y: f.y - 30, target: aim, damage: d.atk, speed: d.id === 'breaker' ? 560 : 480 });
      }
      break;
    case 'magic': {
      const big = !!(sk && sk.type === 'empower');         // 強化魔法：範圍與傷害都提高
      battle.addProjectile({ kind: 'fireball', big, team: f.team, x: f.x + f.dir * 22, y: f.y - 50, target: aim,
        damage: big ? Math.round(d.atk * sk.damageMul) : d.atk, speed: 300, aoeRadius: big ? Math.round(d.aoeRadius * sk.radiusMul) : d.aoeRadius });
      if (big) callout(f, battle, '強化魔法！', '#d9a8ff');
      break;
    }
    case 'cleave': {
      const power = !!(sk && sk.type === 'power');         // 強力攻擊：額外 +100% 原始攻擊力（總共 2 倍）
      const dmg = power ? Math.round(d.atk * sk.damageMul) : d.atk;
      battle.aoeDamage(f.team, aim.x, d.aoeRadius, dmg);
      battle.addEffect('shockwave', aim.x, f.y, { radius: power ? d.aoeRadius + 15 : d.aoeRadius });
      if (power) { battle.addEffect('power', aim.x, f.y - 20); callout(f, battle, '強力攻擊！', '#ffb347'); }
      break;
    }
  }
}

/** 動畫進行到「出手」那一格時才真正造成傷害 / 治療，讓動作與數值同步 */
function firePending(f, battle) {
  const p = f.pending;
  f.pending = null;
  const d = f.def;
  let aim = p.aim;

  if (d.attackType === 'heal') { fireHeal(f, aim, battle); return; }

  if (aim.isCastle) {
    if (battle.castle.destroyed) return;
  } else if (!aim.alive) {                      // 目標在動作期間死亡：重新選擇（不會鎖定已死亡的目標）
    aim = chooseTarget(f, battle).target;
    if (!aim && f.team === 'enemy' && battle.castleInReach(f)) aim = battle.castleTarget;
    if (!aim) return;
  }
  attack(f, aim, battle, p.skill);
  if (d.skill && SKILL_COUNTED.has(d.skill.type)) f.skillCount = p.skill ? 0 : f.skillCount + 1;   // 技能後重新計數
}

function startAction(f, aim) {
  f.pending = { aim, skill: skillReady(f), ready: false };
  f.attackTimer = f.attackInterval;
  f.attackAnim = 0.0001;
}

/* ---------------- 治療師 ---------------- */

function rolePriority(u) {
  if (u.def.id === 'shield') return 0;                                  // 盾兵
  if (u.def.attackType === 'melee' || u.def.attackType === 'cleave') return 1;   // 近戰
  if (u.def.attackType === 'arrow' || u.def.attackType === 'magic') return 2;    // 遠程
  return 3;
}

/**
 * 治療目標：範圍內「HP 百分比最低」的存活、受傷友方（不含自己、不含死亡、不含滿血）。
 * 百分比相同時：盾兵 > 近戰 > 遠程；仍相同取最近。
 */
export function pickHealTarget(f, battle) {
  let target = null, tr = 0, tp = 0, td = 0;
  for (const a of battle.units) {
    if (a === f || !a.alive || a.hp >= a.maxHp) continue;
    const dist = Math.abs(a.x - f.x);
    if (dist > f.def.healRange) continue;
    const r = a.hp / a.maxHp, p = rolePriority(a);
    const better = !target || r < tr - 1e-9 || (Math.abs(r - tr) <= 1e-9 && (p < tp || (p === tp && dist < td)));
    if (better) { target = a; tr = r; tp = p; td = dist; }
  }
  return target;
}

function fireHeal(f, aim, battle) {
  const d = f.def;
  if (!aim || !aim.alive || aim.hp >= aim.maxHp) aim = pickHealTarget(f, battle);   // 目標失效就重選
  if (!aim) return;
  const healed = battle.healFighter(aim, Math.round(aim.maxHp * d.healPercent));    // 目標最大 HP 的 8%
  if (healed <= 0) return;
  f.healCount++;
  if (d.skill && f.healCount >= d.skill.every) {                                    // 每 3 次普通治療 → 群體治療
    f.healCount = 0;
    massHeal(f, battle);
  }
}

/** 群體治療：範圍內所有存活友方（不含治療師自己）固定恢復 amount，不超過最大 HP */
export function massHeal(f, battle) {
  const sk = f.def.skill;
  for (const u of battle.units) {
    if (u === f || !u.alive) continue;
    if (Math.abs(u.x - f.x) <= sk.radius) battle.healFighter(u, sk.amount);
  }
  battle.addEffect('massHeal', f.x, f.y, { radius: sk.radius });
  callout(f, battle, '群體治療！', '#8dff9a');
}

function updateHealer(f, dt, battle) {
  const d = f.def;

  const target = pickHealTarget(f, battle);
  if (target) {
    f.engaged = true;
    if (f.attackTimer <= 0 && !f.pending) startAction(f, target);   // 治療間隔，不可連續治療
  }

  // 站位：敵人太近就後退，否則跟在最前排友軍後方
  const near = nearestFoeAhead(f, battle.enemies);
  if (near && near.dx < d.retreatDist) { retreat(f, dt, battle); return; }

  let anchor = null;
  for (const a of battle.units) {
    if (a === f || !a.alive || a.def.attackType === 'heal') continue;
    if (anchor === null || a.x > anchor) anchor = a.x;
  }
  let goal = anchor === null ? battle.castleFrontX + 60 : anchor - d.followDist;
  goal = Math.max(battle.castleFrontX + 40, Math.min(goal, B.PLAYER_MAX_X - 40));
  const diff = goal - f.x;
  if (diff > 6) stepForward(f, dt, battle, near, goal);
  else if (diff < -6) retreat(f, dt, battle);
  else f.atGoal = true;
}

/* ---------------- 盾兵：嘲諷 ---------------- */

function tauntTick(f, dt, battle) {
  const sk = f.def.skill;
  f.tauntCd -= dt;
  if (f.tauntCd > 0) return;
  const anyInRange = battle.enemies.some(e => e.alive && Math.abs(e.x - f.x) <= sk.radius);
  if (!anyInRange) return;                                  // 範圍內沒有敵人就先不放（冷卻保持就緒）
  f.tauntUntil = battle.time + sk.duration;
  f.tauntCd = sk.interval;                                  // 每 8 秒一次
  battle.addEffect('taunt', f.x, f.y, { radius: sk.radius });
  callout(f, battle, '嘲諷！', '#ff9a6f');
}

/* ---------------- Boss：隕石召喚者 ---------------- */

/** 鎖定隕石位置：選「範圍內我方角色最多」的那個角色所在位置 */
function pickMeteorSpot(f, battle) {
  const R = f.def.meteor.radius;
  let best = null, bc = 0;
  for (const u of battle.units) {
    if (!u.alive) continue;
    let c = 0;
    for (const v of battle.units) if (v.alive && Math.abs(v.x - u.x) <= R) c++;
    if (c > bc || (c === bc && best && u.x > best.x)) { bc = c; best = u; }
  }
  return best ? { x: best.x } : null;
}

function bossTick(f, dt, battle) {
  const m = f.meteor, cfg = f.def.meteor;
  m.cd -= dt;                                               // 兩次「開始蓄力」之間固定間隔 interval 秒
  if (m.charging) {
    m.t += dt;
    if (!m.hazard || m.hazard.done) { m.charging = false; f.casting = false; m.hazard = null; }   // 隕石落下後恢復行動
    return;
  }
  if (m.cd > 0) return;
  const spot = pickMeteorSpot(f, battle);
  if (!spot) { m.cd = 0.5; return; }                        // 場上沒有我方角色：稍後再試
  m.cd = cfg.interval;
  m.charging = true;
  m.t = 0;
  f.casting = true;                                         // 蓄力：停止移動與普通攻擊
  f.pending = null;
  f.attackAnim = 0;
  m.hazard = battle.addHazard({ type: 'meteor', x: spot.x, y: B.LANE_Y, radius: cfg.radius, damage: cfg.damage, dur: cfg.charge,
    knockback: cfg.knockback, knockbackTime: cfg.knockbackTime, owner: f });   // 位置在此刻鎖定，之後不會追蹤
}

/* ---------------- 每幀行為 ---------------- */

export function updateFighter(f, dt, battle) {
  if (!f.alive) return;
  f.tick(dt);
  f.moving = false;
  f.engaged = false;
  f.atGoal = false;

  if (f.kb) { f.moving = true; return; }            // 擊退中：暫停一切行動（位置由 Fighter.tick 驅動）

  if (f.def.boss) {                                 // Boss：隕石技能計時與蓄力
    bossTick(f, dt, battle);
    if (f.casting) { f.atGoal = true; return; }
  }
  if (f.def.skill?.type === 'taunt') tauntTick(f, dt, battle);

  if (f.pending && f.pending.ready) firePending(f, battle);

  if (f.def.attackType === 'heal') { updateHealer(f, dt, battle); return; }

  const { near, target } = chooseTarget(f, battle);
  const hitCastle = !target && f.team === 'enemy' && battle.castleInReach(f);

  if (target || hitCastle) {
    // 攻擊距離內：停下來攻擊（近戰貼近停下、遠程在最大射程停下）
    f.engaged = true;
    if (f.attackTimer <= 0 && !f.pending) startAction(f, target || battle.castleTarget);
    if (target && f.def.retreatDist && near && near.dx < f.def.retreatDist) retreat(f, dt, battle);
    // 防僵局：遠程敵人不會一直站在我方打不到的地方射擊。
    //  1) 站得太靠右（超過 ENEMY_STAND_MAX，我方弓箭手也打不到）→ 邊射邊往前走
    //  2) 破陣射手射程內只有「非後排」目標時 → 邊射邊往前走，直到有後排目標可打或被我方打到
    if (f.team === 'enemy' && target) {
      const onlyFront = f.def.targetRule === 'rear' && REAR_PRIORITY[target.def.id] === undefined;
      if (f.x > B.ENEMY_STAND_MAX || onlyFront) stepForward(f, dt, battle, near, 0);
    }
  } else {
    // 還打不到：有敵人就追擊到安全界線；沒有敵人才依 holdBack 排隊形
    stepForward(f, dt, battle, near, f.team === 'player' ? playerLimitX(f, !!near) : 0);
  }
}
