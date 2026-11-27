// 圖片素材管理：集中「載入、快取、查詢、繪製」。
// 載入失敗不會讓遊戲崩潰：has() 回傳 false，呼叫端改用原本的 Canvas 幾何繪圖（fallback）。
export class AssetManager {
  constructor(map, { enabled = true } = {}) {
    this.map = map;
    this.enabled = enabled;
    this.entries = new Map();   // key -> { img, status: 'loading' | 'ready' | 'failed' | 'skipped' }
  }

  /** 開始載入所有素材（不阻塞遊戲）；回傳在全部載入完成（成功或失敗）後 resolve 的 Promise。重複呼叫只會載入一次（快取） */
  load() {
    if (this._promise) return this._promise;
    const jobs = [];
    for (const [key, cfg] of Object.entries(this.map)) {
      if (!this.enabled || cfg.reserved || cfg.enabled === false || typeof Image === 'undefined') {
        this.entries.set(key, { img: null, status: 'skipped' });
        continue;
      }
      const entry = { img: new Image(), status: 'loading' };
      this.entries.set(key, entry);
      jobs.push(new Promise(resolve => {
        entry.img.onload = () => { entry.status = entry.img.naturalWidth > 0 ? 'ready' : 'failed'; resolve(); };
        entry.img.onerror = () => { entry.status = 'failed'; resolve(); };
        entry.img.src = cfg.src;
      }));
    }
    this._promise = Promise.all(jobs).then(() => this.summary());
    return this._promise;
  }

  summary() {
    const s = { ready: [], failed: [], skipped: [], loading: [] };
    for (const [key, e] of this.entries) s[e.status].push(key);
    return s;
  }

  /** 圖片是否已載入成功（可以使用） */
  has(key) { return this.entries.get(key)?.status === 'ready'; }
  get(key) { return this.has(key) ? this.entries.get(key).img : null; }
  config(key) { return this.map[key] ?? null; }

  /** 這張圖是否需要水平翻轉：drawRight = 想讓角色朝右（我方）還是朝左（敵人） */
  needsFlip(key, drawRight) {
    const facing = this.map[key]?.facing ?? 'right';
    return drawRight !== (facing === 'right');
  }

  /** 依設定算出等比例縮放後的實際大小；opts.maxHeight / maxWidth 可再限制上限。沒有圖片回傳 null */
  measure(key, opts = {}) {
    const img = this.get(key);
    if (!img) return null;
    const cfg = this.map[key];
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const boxW = opts.width ?? cfg.width, boxH = opts.height ?? cfg.height;
    let s = 1;
    if (boxW && boxH) s = Math.min(boxW / nw, boxH / nh);       // contain：在方框內等比例縮放
    else if (boxH) s = boxH / nh;
    else if (boxW) s = boxW / nw;
    s *= opts.scale ?? cfg.scale ?? 1;
    if (opts.maxHeight && nh * s > opts.maxHeight) s = opts.maxHeight / nh;
    if (opts.maxWidth && nw * s > opts.maxWidth) s = opts.maxWidth / nw;
    return { img, dw: nw * s, dh: nh * s, anchor: cfg.anchor ?? [0.5, 1], ox: cfg.offsetX ?? 0, oy: cfg.offsetY ?? 0 };
  }

  /**
   * 以錨點為原點 (0,0) 畫圖片（等比例縮放、不變形）。預設錨點 = 腳底中央。
   * o: { flip, bob, tilt, flash(0~1), alpha, maxHeight, maxWidth, width, height, scale }
   * 成功回傳 true；沒有圖片回傳 false（請改用 fallback）。
   */
  drawCharacter(ctx, key, o = {}) {
    const m = this.measure(key, o);
    if (!m) return false;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.bob) ctx.translate(0, -o.bob);
    if (o.tilt) ctx.rotate(o.tilt);
    if (o.flip) ctx.scale(-1, 1);
    ctx.translate(m.ox, m.oy);
    const x = -m.dw * m.anchor[0], y = -m.dh * m.anchor[1];
    ctx.drawImage(m.img, x, y, m.dw, m.dh);
    if (o.flash > 0) {                       // 受擊閃白：疊加一次高亮
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, o.flash);
      ctx.drawImage(m.img, x, y, m.dw, m.dh);
    }
    ctx.restore();
    return true;
  }

  /** 把圖片放在 (cx, cy)（以錨點對齊），並可旋轉 / 指定方框大小。用於特效、圖示、卡牌框 */
  drawAt(ctx, key, cx, cy, o = {}) {
    if (!this.has(key)) return false;
    ctx.save();
    ctx.translate(cx, cy);
    if (o.rotation) ctx.rotate(o.rotation);
    const ok = this.drawCharacter(ctx, key, o);
    ctx.restore();
    return ok;
  }

  /** 把背景圖鋪滿 W×H；成功回傳 true */
  drawBackground(ctx, key, W, H) {
    const img = this.get(key);
    if (!img) return false;
    const cfg = this.map[key];
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (cfg.fit === 'stretch') { ctx.drawImage(img, 0, 0, W, H); return true; }
    const s = Math.max(W / nw, H / nh);      // cover：等比例填滿、置中裁切、不變形
    const dw = nw * s, dh = nh * s;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return true;
  }
}
