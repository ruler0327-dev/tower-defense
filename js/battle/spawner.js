import { TEMP_SPAWN } from './unitData.js';

function pickWeighted(weights) {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = Math.random() * total;
  for (const [id, w] of entries) {
    r -= w;
    if (r < 0) return id;
  }
  return entries[entries.length - 1][0];
}

// 暫時的敵人生成器：固定間隔、依權重隨機挑選敵人。設定在 unitData.js 的 TEMP_SPAWN。
// Step 3 的波次系統會取代它。
export class EnemySpawner {
  constructor() { this.reset(); }

  reset() { this.timer = TEMP_SPAWN.firstDelay; }

  update(dt, battle) {
    this.timer -= dt;
    if (this.timer > 0) return;
    if (battle.enemies.length >= TEMP_SPAWN.maxAlive) { this.timer = 0.5; return; }
    const ok = battle.spawnEnemy(pickWeighted(TEMP_SPAWN.weights));
    this.timer = ok ? this.timer + TEMP_SPAWN.interval : 0.5;  // 生成點被擠住時稍後再試
  }
}
