// 手牌管理（類似皇室戰爭的循環手牌，但沒有使用其任何美術 / 名稱）。
//  - 六種角色全部進入循環；畫面上永遠只有 handSize（4）張手牌。
//  - 成功召喚後：該張卡移到「預備牌池」最後，預備牌池第一張補進同一個手牌格。
//  - 召喚失敗（能量不足 / 兵力上限 / 冷卻中）不會輪替。
// 這個模組只管「牌序」，不含畫面與 DOM；角色名稱、費用等資料一律由 unitData.js 提供。
export class CardDeck {
  constructor(unitTypes, settings, rnd = Math.random) {
    this.settings = settings;
    this.rnd = rnd;
    const ids = unitTypes.map(u => u.id);
    const order = settings.initialOrder.filter(id => ids.includes(id));
    for (const id of ids) if (!order.includes(id)) order.push(id);   // 資料表有但沒列在牌序的角色補在最後
    this.initialOrder = order;
    this.handSize = Math.min(settings.handSize, order.length);
    this.reset();
  }

  /** 重置為初始牌序（Restart 時呼叫） */
  reset() {
    let order = [...this.initialOrder];
    if (this.settings.shuffleOnStart) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    this.hand = order.slice(0, this.handSize);
    this.queue = order.slice(this.handSize);
  }

  /** 預備牌池第一張（= 下一張補進手牌的卡） */
  get nextId() { return this.queue.length ? this.queue[0] : null; }

  /** 召喚成功後呼叫：手牌第 slot 張進入牌池尾端，牌池第一張補進該格 */
  cycle(slot) {
    const used = this.hand[slot];
    if (used === undefined) return null;
    if (this.queue.length === 0) return { used, incoming: used };   // 牌池為空（角色數 ≤ 手牌數）：不輪替
    const incoming = this.queue.shift();
    this.hand[slot] = incoming;
    this.queue.push(used);
    return { used, incoming };
  }

  /** 全部牌（手牌 + 牌池），測試用 */
  get all() { return [...this.hand, ...this.queue]; }
}
