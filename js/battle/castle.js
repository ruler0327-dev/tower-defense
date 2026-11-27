import { CONFIG } from '../config.js';

// 我方主堡：只保存資料，繪製由 Renderer 負責。
export class Castle {
  constructor(cfg = CONFIG.CASTLE) {
    this.x = cfg.X;
    this.y = cfg.Y;
    this.width = cfg.WIDTH;
    this.height = cfg.HEIGHT;
    this.maxHp = cfg.MAX_HP;
    this.initialHp = cfg.INITIAL_HP;
    this.hp = this.initialHp;
    this.hitFlash = 0;
  }

  get hpRatio() {
    return this.maxHp > 0 ? Math.max(0, Math.min(1, this.hp / this.maxHp)) : 0;
  }

  get destroyed() { return this.hp <= 0; }

  takeDamage(n) {
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 0.2;
  }

  update(dt) {
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
  }

  reset() {
    this.hp = this.initialHp;
    this.hitFlash = 0;
  }
}
