// 遊戲循環：只會有一條 requestAnimationFrame 迴圈，重複 start() 不會再開新的。

export class GameLoop {
  constructor({ update, render, maxDelta = 0.05 }) {
    this._update = update;
    this._render = render;
    this._maxDelta = maxDelta;
    this._running = false;
    this._rafId = null;
    this._last = 0;
    this._tick = this._tick.bind(this);
  }

  get isRunning() { return this._running; }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _tick(now) {
    if (!this._running) return;
    const dt = Math.max(0, Math.min((now - this._last) / 1000, this._maxDelta));
    this._last = now;
    this._update(dt);   // 更新與繪製分離
    this._render();
    this._rafId = requestAnimationFrame(this._tick);
  }
}
