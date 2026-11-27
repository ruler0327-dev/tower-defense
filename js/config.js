// 全域設定：所有數值集中於此，避免散落在各模組中。

export const CONFIG = Object.freeze({
  // 戰場「邏輯座標」尺寸（固定 16:9）。所有繪製都以此座標為準，
  // 實際 Canvas 像素大小由 Renderer 依 CSS 顯示尺寸換算。
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,

  // 單次更新最大時間差（秒），避免切換分頁回來後數值暴衝
  MAX_DELTA: 0.05,

  FONT_FAMILY: '"Microsoft JhengHei","PingFang TC","Noto Sans TC","Heiti TC",sans-serif',

  CASTLE: { X: 40, Y: 300, WIDTH: 210, HEIGHT: 220, INITIAL_HP: 3000, MAX_HP: 3000 },
  ENERGY: { INITIAL: 5, MAX: 10, REGEN_PER_SEC: 1 },
  ARMY: { MAX_CAPACITY: 8 },
  WAVE: { INITIAL: 0, MAX: 5 },

  LAYOUT: {
    GROUND_TOP: 430,       // 草地上緣（天空與地面分界）
    GROUND_BOTTOM: 556,    // 草地下緣
    CARD_PANEL_Y: 566,     // 卡牌區上緣
    LANE_TOP: 462,         // 戰鬥通道上緣
    LANE_HEIGHT: 60,
    PLAYER_ZONE_END: 290,  // 我方陣地右界
    ENEMY_ZONE_START: 1040 // 敵方區域左界
  },

  SPAWN: { X: 1050, Y: 446, WIDTH: 200, HEIGHT: 94, POINT_X: 1110, POINT_Y: 492 },

  // 手牌（類似皇室戰爭的四張循環手牌）：卡牌為直式 2:3，另有「下一張」預覽
  CARDS: { COUNT: 4, WIDTH: 92, HEIGHT: 138, GAP: 14, Y: 576, NEXT: { WIDTH: 64, HEIGHT: 96, GAP: 26 } },

  // ★ 戰鬥節奏設定（全部倍率集中在這裡；數值基準仍在 unitData.js / waveData.js）
  //   MOVE_SPEED      「敵人」移動速度倍率（友方各角色的速度在 unitData.js 個別設定，不受倍率影響）
  //   ATTACK_INTERVAL 「敵人」攻擊間隔倍率（<1 = 更快）（友方攻擊間隔同樣在 unitData.js 個別設定）
  //   SPAWN_GAP       敵群「群內」每隻生成間隔倍率
  //   GROUP_DELAY     敵群與敵群之間等待時間倍率
  //   IDLE_SKIP_WAIT  場上沒有敵人時，下一隻敵人最多再等幾秒（壓縮空窗期）
  //   REST_SECONDS    每波之間的休息秒數
  PACE: { MOVE_SPEED: 1.3, ATTACK_INTERVAL: 0.8, SPAWN_GAP: 0.8, GROUP_DELAY: 0.8, IDLE_SKIP_WAIT: 0.8, REST_SECONDS: 5 },

  // 戰鬥通道與戰線規則
  //  LANE_Y / LANE_DEPTH：通道中線與上下可站的範圍    SPAWN_YS：生成時嘗試的 y 偏移
  //  PLAYER_MAX_X：我方安全界線（不得越過；敵方生成區界線在 LAYOUT.ENEMY_ZONE_START）
  //  FOE_GAP：不可貼近到敵人的最小距離    SEP_RX / SEP_RY：軟碰撞橢圓（同隊角色可穿越，只會被輕推開）
  //  SEP_SPEED：軟碰撞推開速度上限（像素/秒），避免重疊時瞬間彈開
  BATTLE: {
    LANE_Y: 500, LANE_DEPTH: 20, SPAWN_YS: [0, -12, 12, -6, 6, -18, 18],
    PLAYER_SPAWN_X: 276, ENEMY_SPAWN_X: 1160,
    PLAYER_MAX_X: 920, FOE_GAP: 26, SEP_RX: 26, SEP_RY: 11, SEP_SPEED: 100,
    ENEMY_STAND_MAX: 1080,   // 遠程敵人最多站到這裡就不再停下（再右邊我方弓箭手也打不到）
    X_MIN: 20, X_MAX: 1230
  }
});

function cardsOriginX() {
  const C = CONFIG.CARDS;
  const total = C.NEXT.WIDTH + C.NEXT.GAP + C.COUNT * C.WIDTH + (C.COUNT - 1) * C.GAP;
  return (CONFIG.LOGICAL_WIDTH - total) / 2;
}

/** 第 index 張手牌在邏輯座標中的矩形（繪製與點擊判定共用） */
export function getCardRect(index) {
  const C = CONFIG.CARDS;
  const x = cardsOriginX() + C.NEXT.WIDTH + C.NEXT.GAP + index * (C.WIDTH + C.GAP);
  return { x, y: C.Y, w: C.WIDTH, h: C.HEIGHT };
}

/** 「下一張」預覽的矩形 */
export function getNextRect() {
  const C = CONFIG.CARDS;
  return { x: cardsOriginX(), y: C.Y + (C.HEIGHT - C.NEXT.HEIGHT) / 2 + 6, w: C.NEXT.WIDTH, h: C.NEXT.HEIGHT };
}
