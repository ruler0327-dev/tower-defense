import { CONFIG } from '../config.js';
import { WAVES, WAVE_SETTINGS } from './waveData.js';

const PACE = CONFIG.PACE;

// 波次管理：依 waveData 生成敵群、判斷波次完成、休息倒數、勝利。
// phase：init（尚未開始）→ combat（出怪＋戰鬥）→ rest（休息倒數）→ … → done（勝利）
export class WaveManager {
  constructor(waves = WAVES, settings = WAVE_SETTINGS, rnd = Math.random) {
    this.waves = waves;
    this.settings = settings;
    this.rnd = rnd;
    this.startIndex = 0;      // 從第幾波開始（0 起算；測試用，網址加 ?wave=3 可直接從第 3 波 Boss 開始）
    this.reset();
  }

  reset() {
    this.phase = 'init';
    this.index = -1;        // 目前波次（0 起算）
    this.queue = [];        // 尚未生成的敵人 [{ id, wait }]
    this.total = 0;         // 本波敵人總數
    this.alive = 0;         // 場上存活敵人數
    this.restTimer = 0;
    this.victory = false;
    this.banner = null;     // { text, sub, t, dur }
    this.log = [];          // 事件記錄（測試與除錯用）
  }

  get waveNumber() { return this.index + 1; }
  get totalWaves() { return this.waves.length; }
  get current() { return this.waves[this.index] ?? null; }
  get remaining() { return this.queue.length + this.alive; }          // 本波剩餘敵人（含尚未生成）
  get defeated() { return Math.max(0, this.total - this.remaining); }
  get progress() { return this.total > 0 ? this.defeated / this.total : 0; }
  get restLeft() { return this.phase === 'rest' ? Math.max(0, this.restTimer) : 0; }

  update(dt, battle) {
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t >= this.banner.dur) this.banner = null;
    }
    switch (this.phase) {
      case 'init':
        this._startWave(this.startIndex);
        break;
      case 'combat':
        this._spawn(dt, battle);
        this.alive = battle.aliveEnemyCount;
        // 完成條件：生成佇列清空 且 場上敵人為 0
        if (this.queue.length === 0 && this.alive === 0) this._complete();
        break;
      case 'rest':
        this.alive = battle.aliveEnemyCount;
        this.restTimer -= dt;
        if (this.restTimer <= 0) this._startWave(this.index + 1);
        break;
      default: // done：不再生成
        break;
    }
  }

  _startWave(i) {
    const wave = this.waves[i];
    const [gmin, gmax] = this.settings.gapRange.map(v => v * PACE.SPAWN_GAP);   // 節奏倍率：群內間隔
    this.index = i;
    this.queue = [];
    for (const g of wave.groups) {
      g.members.forEach((id, k) => {
        let wait = g.delay * PACE.GROUP_DELAY;                                       // 節奏倍率：群與群之間
        if (k > 0) {
          const raw = (g.gap[0] + this.rnd() * (g.gap[1] - g.gap[0])) * PACE.SPAWN_GAP;
          wait = Math.min(gmax, Math.max(gmin, raw));
        }
        this.queue.push({ id, wait });
      });
    }
    this.total = this.queue.length;
    this.alive = 0;
    this.phase = 'combat';
    this.banner = { text: `WAVE ${i + 1}`, sub: wave.name, t: 0, dur: this.settings.bannerSeconds };
    this.log.push(`start:${i + 1}`);
  }

  _spawn(dt, battle) {
    const head = this.queue[0];
    if (!head) return;
    // 空窗期壓縮：場上沒有敵人時，不要乾等太久
    if (battle.aliveEnemyCount === 0 && head.wait > PACE.IDLE_SKIP_WAIT) head.wait = PACE.IDLE_SKIP_WAIT;
    head.wait -= dt;
    if (head.wait > 0) return;
    if (battle.aliveEnemyCount >= this.settings.maxAliveEnemies || !battle.spawnEnemy(head.id)) {
      head.wait = this.settings.spawnRetry;   // 生成點被擠住或場上已滿：稍後重試
      return;
    }
    this.queue.shift();
  }

  _complete() {
    this.log.push(`complete:${this.waveNumber}`);
    if (this.index >= this.waves.length - 1) {
      this.phase = 'done';
      this.victory = true;
      this.banner = null;
      return;
    }
    this.phase = 'rest';
    this.restTimer = this.settings.restSeconds;
    this.banner = { text: `第 ${this.waveNumber} 波完成！`, sub: `休息 ${this.settings.restSeconds} 秒，可以繼續召喚`, t: 0, dur: this.settings.bannerSeconds };
  }
}
