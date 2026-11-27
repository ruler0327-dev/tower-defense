import { CONFIG, getCardRect } from '../config.js';

// 手牌輸入：Canvas 點擊 / 觸控 + 鍵盤 1~4（對應四個手牌格）。所有監聽只在建構時綁定一次。
export class CardInput {
  constructor(canvas, { onSummon, isActive }) {
    this.canvas = canvas;
    this.onSummon = onSummon;
    this.isActive = isActive;
    this.hoverIndex = -1;

    canvas.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (!this.isActive()) return;
      const i = this.hitTest(e.clientX, e.clientY);
      if (i >= 0) this.onSummon(i);
    });
    canvas.addEventListener('pointermove', e => {
      this.hoverIndex = this.isActive() ? this.hitTest(e.clientX, e.clientY) : -1;
      canvas.style.cursor = this.hoverIndex >= 0 ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', () => this.reset());

    window.addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1;
      if (i >= 0 && i < CONFIG.CARDS.COUNT && this.isActive()) this.onSummon(i);
    });
  }

  /** client 座標 → 邏輯座標 → 命中的手牌格（-1 = 無） */
  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0) return -1;
    const x = ((clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT;
    for (let i = 0; i < CONFIG.CARDS.COUNT; i++) {
      const r = getCardRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  reset() {
    this.hoverIndex = -1;
    this.canvas.style.cursor = 'default';
  }
}
