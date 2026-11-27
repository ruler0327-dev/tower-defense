// ============================================================
// 共用角色動畫引擎（Stage 7：《情緒守衛戰》六大情緒角色動畫系統）
//
// 支援模式：
//  1. 水平 Sprite Sheet（寬度為單格寬度 N 倍，自動偵測 frames 或依設定裁切）
//  2. 單張靜態 PNG（frames = 1，例如 256×256 單格圖，自動平滑播放）
//  3. 逐格陣列 PNG（sources: ['..._0.png', '..._1.png']，預留擴充支援）
//  4. 缺圖 Fallback：當某狀態 PNG 尚未放入時，優先退回該角色 idle PNG，
//     若連 idle PNG 都沒有，自動退回程式繪製的高精度情緒角色動畫（不崩潰、不破圖）。
//
// 狀態機與優先權：
//  death（最高，死亡後鎖定並停止其他動畫）
//  > hit（受擊短暫優先權，不阻斷實際戰鬥邏輯，並支援被攻擊或擊退時觸發）
//  > skill（發動技能時播放，與技能出手同步）
//  > attack（普通攻擊 / 治療時播放，與攻擊判定同步）
//  > walk（角色移動時播放）
//  > idle（靜止待命時播放）
// ============================================================

export const ANIM_STATES = Object.freeze(['idle', 'walk', 'attack', 'hit', 'death', 'skill']);

export const DEFAULT_CLIP_RULES = Object.freeze({
  idle:   { fps: 6,  loop: true,  priority: 1, frameWidth: 256, frameHeight: 256 },
  walk:   { fps: 10, loop: true,  priority: 2, frameWidth: 256, frameHeight: 256 },
  attack: { fps: 12, loop: false, priority: 3, frameWidth: 256, frameHeight: 256 },
  skill:  { fps: 12, loop: false, priority: 4, frameWidth: 256, frameHeight: 256 },
  hit:    { fps: 12, loop: false, priority: 5, frameWidth: 256, frameHeight: 256, duration: 0.24 },
  death:  { fps: 10, loop: false, priority: 9, frameWidth: 256, frameHeight: 256, duration: 0.55 }
});

/**
 * 單一戰鬥單位（Fighter）的動畫控制器。
 * 所有時間推進皆由 battle.update(dt) 驅動，因此遊戲暫停時動畫自動停止，
 * 重新開始時隨 Fighter 重建而重置，不會產生多重迴圈或記憶體洩漏。
 */
export class CharacterAnimator {
  constructor(unitId, animSet = null) {
    this.unitId = unitId;
    this.animSet = animSet;          // 來自 UNIT_ANIMATIONS[unitId]（可為 null）
    this.state = 'idle';
    this.time = 0;                   // 目前動畫已播放秒數
    this.frameIndex = 0;             // 目前第幾格（0-based）
    this.finished = false;           // 非循環動畫是否已播完
    this.hitTimer = 0;               // 受擊動畫剩餘時間
    this.deathTimer = 0;             // 死亡動畫已播放時間
    this.isDead = false;
    this.activeSkill = false;        // 目前這次動作是否為技能動作
    this._wasActionActive = false;
  }

  /** 取得指定狀態的片段設定 */
  getClipConfig(state = this.state) {
    const base = DEFAULT_CLIP_RULES[state] || DEFAULT_CLIP_RULES.idle;
    const custom = this.animSet?.clips?.[state] || {};
    return { ...base, ...custom };
  }

  /** 通知受擊（觸發 hit 動畫優先權；死亡後忽略） */
  triggerHit(duration = null) {
    if (this.isDead) return;
    const cfg = this.getClipConfig('hit');
    this.hitTimer = duration ?? cfg.duration ?? 0.24;
    if (this.state !== 'hit') {
      this._enter('hit');
    } else {
      this.time = 0;
      this.frameIndex = 0;
      this.finished = false;
    }
  }

  /** 通知死亡（最高優先權，鎖定為 death 並停止其他動畫） */
  triggerDeath() {
    if (this.isDead) return;
    this.isDead = true;
    this.hitTimer = 0;
    this.activeSkill = false;
    this._enter('death');
  }

  /** 切換動畫狀態（同狀態不重置，避免位置或節奏跳動） */
  _enter(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.time = 0;
    this.frameIndex = 0;
    this.finished = false;
  }

  /**
   * 每幀同步 Fighter 的戰鬥狀態並推進影格。
   * 注意：只在 battle.update(dt) 內呼叫，暫停時不會執行。
   */
  update(dt, fighter) {
    if (!fighter) return;

    // 1. 死亡最高優先權：一旦死亡立刻鎖定 death，不再切換回任何其他動畫
    if (!fighter.alive || fighter.hp <= 0 || this.isDead) {
      if (!this.isDead) this.triggerDeath();
      this.deathTimer += dt;
      this._advanceFrame(dt, fighter);
      return;
    }

    // 2. 偵測攻擊 / 技能動作是否剛剛開始（與戰鬥系統同步）
    const actionActive = fighter.attackAnim > 0 || !!fighter.pending;
    if (actionActive && !this._wasActionActive) {
      this.activeSkill = !!(fighter.pending && fighter.pending.skill);
    } else if (!actionActive) {
      this.activeSkill = false;
    }
    this._wasActionActive = actionActive;

    // 3. 決定目標動畫狀態（優先權：death > hit > skill > attack > walk > idle）
    let desired = 'idle';
    if (this.hitTimer > 0) {
      this.hitTimer = Math.max(0, this.hitTimer - dt);
      desired = 'hit';
    } else if (actionActive) {
      desired = this.activeSkill ? 'skill' : 'attack';
    } else if (fighter.moving && !fighter.kb) {
      desired = 'walk';
    } else {
      desired = 'idle';
    }

    this._enter(desired);
    this._advanceFrame(dt, fighter);
  }

  _advanceFrame(dt, fighter) {
    const cfg = this.getClipConfig(this.state);
    this.time += dt;

    // 計算目前總格數（若圖片已載入，依圖片寬度 / frameWidth 自動換算，至少 1 格）
    const totalFrames = Math.max(1, cfg._resolvedFrames || cfg.frames || 1);
    const startFrame = cfg.startFrame ?? 0;
    const endFrame = cfg.endFrame ?? (startFrame + totalFrames - 1);
    const span = Math.max(1, endFrame - startFrame + 1);

    // 若是 attack / skill，讓影格進度與 fighter.attackProgress 同步，確保出手瞬間精準對齊
    if ((this.state === 'attack' || this.state === 'skill') && fighter && fighter.def?.animTime > 0 && fighter.attackAnim > 0) {
      const p = Math.min(0.999, fighter.attackAnim / fighter.def.animTime);
      this.frameIndex = startFrame + Math.min(span - 1, Math.floor(p * span));
      return;
    }

    const fps = Math.max(1, cfg.fps || 8);
    const rawFrame = Math.floor(this.time * fps);

    if (cfg.loop) {
      this.frameIndex = startFrame + (rawFrame % span);
      this.finished = false;
    } else {
      if (rawFrame >= span - 1) {
        this.frameIndex = endFrame;
        this.finished = true;
        // 非循環動畫播完後自動回歸 idle（death 除外）
        if (this.state === 'hit') {
          this.hitTimer = 0;
          this._enter('idle');
        }
      } else {
        this.frameIndex = startFrame + rawFrame;
      }
    }
  }

  /** 正規化進度 0~1（供程式繪製動畫或特效插值使用） */
  get normalizedTime() {
    const cfg = this.getClipConfig(this.state);
    const dur = cfg.duration || ((cfg._resolvedFrames || cfg.frames || 4) / Math.max(1, cfg.fps || 8));
    return Math.min(1, this.time / Math.max(0.05, dur));
  }
}
