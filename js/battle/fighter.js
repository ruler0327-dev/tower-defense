import { CONFIG } from '../config.js';

let nextId = 1;
const P = CONFIG.PACE;

// 場上的戰鬥單位（我方角色 / 敵人 / Boss 共用）。只存資料，行為在 combat.js，繪製在 sprites.js。
// 圖片大小與碰撞大小完全分開：這裡的位置與間距只由 config.js 的 BATTLE 設定決定，
// 更換 PNG 或調整圖片縮放都不會影響戰鬥判定。
export class Fighter {
  constructor(def, team, x, y) {
    this.id = nextId++;
    this.def = def;
    this.team = team;                       // 'player' | 'enemy'
    this.dir = team === 'player' ? 1 : -1;  // 面向 / 移動方向
    this.x = x;
    this.y = y;
    this.hp = def.hp;
    this.maxHp = def.hp;

    // 友方：unitData 的 speed / attackInterval 就是最終值（各角色獨立，移速與攻速互不影響）
    // 敵人：基準值 × 節奏倍率（config.js 的 PACE）；def.fixedPace = true 的敵人（破陣射手、Boss）數值就是最終值
    const scaled = team === 'enemy' && !def.fixedPace;
    this.speed = def.speed * (scaled ? P.MOVE_SPEED : 1);
    this.attackInterval = def.attackInterval * (scaled ? P.ATTACK_INTERVAL : 1);
    this.priority = def.pushPriority ?? 2;  // 軟碰撞讓位優先權

    this.attackTimer = team === 'player' ? 0.2 : 0.5; // 距離下次可攻擊 / 治療的時間
    this.attackAnim = 0;                    // >0 表示動作進行中（已經過秒數）
    this.pending = null;                    // 動作進行中、尚未「出手」的攻擊 { aim, skill, ready }
    this.flash = 0;                         // 受傷閃白
    this.age = 0;
    this.walkPhase = Math.random() * 6;
    this.moving = false;
    this.engaged = false;                   // 這一幀是否正在攻擊 / 治療
    this.atGoal = false;                    // 這一幀是否已到達站位 / 被界線限制

    // ----- 技能狀態（死亡 / 重新開始時會隨著單位一起消失，不會殘留）-----
    this.skillCount = 0;                    // 普通攻擊累計次數（達到 skill.every 後，下一次攻擊觸發技能）
    this.healCount = 0;                     // 治療師：已完成的普通治療次數
    this.tauntCd = 0;                       // 盾兵：嘲諷冷卻（秒）
    this.tauntUntil = 0;                    // 盾兵：嘲諷持續到的 battle.time（0 = 沒有嘲諷）
    this.kb = null;                         // 擊退狀態 { t, dur, fromX, toX }
    this.casting = false;                   // Boss：是否正在蓄力（停止移動與普通攻擊）
    this.meteor = def.meteor ? { cd: def.meteor.firstDelay, charging: false, t: 0, hazard: null } : null;
  }

  get alive() { return this.hp > 0; }

  get attackProgress() {
    return this.attackAnim > 0 ? Math.min(1, this.attackAnim / this.def.animTime) : 0;
  }

  /** Boss 蓄力進度 0~1（沒有蓄力 = 0） */
  get castProgress() {
    return this.meteor && this.meteor.charging ? Math.min(1, this.meteor.t / this.def.meteor.charge) : 0;
  }

  takeDamage(n) {
    this.hp = Math.max(0, this.hp - n);
    this.flash = 0.18;
    if (this.hp <= 0) this.clearActions();    // 死亡：立刻取消擊退、嘲諷、蓄力、出手中的攻擊
  }

  /** 取消所有進行中的狀態（死亡時呼叫） */
  clearActions() {
    this.kb = null;
    this.pending = null;
    this.attackAnim = 0;
    this.tauntUntil = 0;
    this.casting = false;
    if (this.meteor) { this.meteor.charging = false; this.meteor.hazard = null; }
  }

  /** 回復 HP，不會超過最大 HP；回傳實際回復量 */
  heal(n) {
    if (this.hp <= 0) return 0;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    return this.hp - before;
  }

  /** 開始擊退：從目前位置被推到 toX（限制在合法範圍內由 Battle.knockback 計算）。打斷出手中的攻擊 / 治療 */
  startKnockback(toX, dur) {
    this.kb = { t: 0, dur, fromX: this.x, toX };
    this.pending = null;
    this.attackAnim = 0;
    this.engaged = false;
  }

  get knockProgress() { return this.kb ? Math.min(1, this.kb.t / this.kb.dur) : 0; }

  tick(dt) {
    this.age += dt;
    this.attackTimer -= dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);

    if (this.kb) {                                      // 擊退：位置真正改變（先快後慢）
      this.kb.t += dt;
      const k = Math.min(1, this.kb.t / this.kb.dur);
      this.x = this.kb.fromX + (this.kb.toX - this.kb.fromX) * (1 - (1 - k) * (1 - k));
      if (k >= 1) { this.x = this.kb.toX; this.kb = null; }
      return;
    }

    if (this.attackAnim > 0) {
      this.attackAnim += dt;
      const hitAt = this.def.animTime * (this.def.hitPoint ?? 0.5);
      if (this.pending && this.attackAnim >= hitAt) this.pending.ready = true;   // 動畫到「出手」那一格
      if (this.attackAnim >= this.def.animTime) {
        this.attackAnim = 0;
        if (this.pending) this.pending.ready = true;                             // 保險：動畫結束一定出手
      }
    }
  }
}
