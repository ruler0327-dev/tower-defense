// ============================================================
// 圖片素材映射表：全專案「唯一」寫圖片路徑與圖片大小的地方。
// 要替換圖片：①直接換掉 PNG 檔（保留檔名），或 ②修改這張表。
// 詳細教學請看 assets/README.md。
//
// 每個項目可用的欄位：
//   src        PNG 路徑（相對於 index.html）
//   enabled    false = 不載入、直接使用 Canvas 幾何圖形（預設 true）
//   width / height  顯示「方框」大小（遊戲座標 px）。圖片在方框內「等比例縮放」，絕不拉伸變形
//                   只填一個 → 依該邊等比例縮放；都不填 → 使用圖片原始大小
//   scale      再乘上的縮放倍率（最常用來微調角色大小）
//   anchor     錨點 [x, y]，0~1 的圖片比例。預設 [0.5, 1] = 腳底中央
//   offsetX / offsetY  微調位置（朝右為 +X、向下為 +Y）
//   facing     圖片原本朝哪邊（'right' / 'left'）；遊戲會自動翻轉：我方朝右、敵人朝左
//   hpBarY     （選填）血條相對腳底的高度；沒填會依圖片高度自動計算
//   x / y      （僅主堡 / 場景物件）畫在遊戲座標的位置（錨點對齊此處）
//   reserved   true = 預留，目前不載入
//
// ★ 圖片大小只影響「畫面呈現」，不影響戰鬥：碰撞、攻擊距離、生成位置都由 config.js 決定。
// ============================================================

export const ASSET_OPTIONS = {
  enabled: true      // 設為 false 可完全不載入圖片（只用幾何圖形，也不會出現 404）
};

export const ASSET_MAP = {
  // ---------------- 場景 ----------------
  // 背景：鋪滿 1280×720。fit:'cover' = 等比例填滿並置中裁切；'stretch' = 直接拉伸
  background: { src: 'assets/backgrounds/battlefield.png', fit: 'cover', keepZoneMarkers: true, keepSpawnPortal: true },

  // 主堡：底部中央對齊 (x, y)。我方主堡的地面位置 = (145, 520)
  playerCastle: { src: 'assets/castles/player_castle.png', width: 260, height: 300, x: 145, y: 520 },
  // 敵方主堡：純裝飾（畫在右側敵人出沒區後方），有圖片時會取代傳送門
  enemyCastle:  { src: 'assets/castles/enemy_castle.png',  width: 220, height: 260, x: 1195, y: 540 },

  // ---------------- 我方角色（面向右） ----------------
  archer:    { src: 'assets/characters/allies/archer.png',    width: 80,  height: 84,  facing: 'right' },   // 較小
  swordsman: { src: 'assets/characters/allies/swordsman.png', width: 88,  height: 92,  facing: 'right' },   // 中等
  mage:      { src: 'assets/characters/allies/mage.png',      width: 90,  height: 98,  facing: 'right' },   // 中等
  axeman:    { src: 'assets/characters/allies/axe.png',       width: 104, height: 104, facing: 'right' },   // 較大（斧頭師傅）
  shield:    { src: 'assets/characters/allies/shield.png',    width: 108, height: 108, facing: 'right' },   // 較大
  healer:    { src: 'assets/characters/allies/healer.png',    width: 90,  height: 94,  facing: 'right' },   // 中等

  // ---------------- 敵方角色（面向左；若你畫成朝右，把 facing 改成 'right'） ----------------
  slime:       { src: 'assets/characters/enemies/slime.png',        width: 80,  height: 66,  facing: 'left' },
  goblin:      { src: 'assets/characters/enemies/goblin.png',       width: 80,  height: 84,  facing: 'left' },
  brute:       { src: 'assets/characters/enemies/armored.png',      width: 134, height: 128, facing: 'left' },   // 重甲獸
  enemyArcher: { src: 'assets/characters/enemies/enemy_archer.png', width: 90,  height: 94,  facing: 'left' },
  breaker:     { src: 'assets/characters/enemies/breaker_archer.png', width: 90, height: 96, facing: 'left' },   // 破陣射手

  // ---------------- Boss ----------------
  // 第三波 Boss：隕石召喚者（建議 512×512，面向左）
  meteorBoss: { src: 'assets/bosses/meteor_summoner.png', width: 200, height: 210, facing: 'left' },
  finalBoss: { src: 'assets/bosses/finalBoss.png', width: 230, height: 230, facing: 'left', reserved: true },

  // ---------------- 攻擊特效（置中錨點；沒有圖片就用 Canvas 特效） ----------------
  arrow:           { src: 'assets/effects/arrow.png',            width: 56,  height: 56,  anchor: [0.5, 0.5] },  // 圖片請畫成朝右
  magicProjectile: { src: 'assets/effects/magic_projectile.png', width: 48,  height: 48,  anchor: [0.5, 0.5] },
  axeEffect:       { src: 'assets/effects/axe_effect.png',       width: 128, height: 128, anchor: [0.5, 0.5] },  // 實際大小會依範圍調整
  hitEffect:       { src: 'assets/effects/hit_effect.png',       width: 64,  height: 64,  anchor: [0.5, 0.5] },
  healEffect:      { src: 'assets/effects/heal_effect.png',      width: 84,  height: 84,  anchor: [0.5, 0.5] },
  explosion:       { src: 'assets/effects/explosion.png',        width: 128, height: 128, anchor: [0.5, 0.5] },  // 實際大小會依範圍調整

  // ---------------- UI ----------------
  // 卡牌框：建議 256×384（2:3），會等比例縮放並蓋在卡牌上（中間請留透明）
  cardFrame:  { src: 'assets/UI/card_frame.png', anchor: [0.5, 0.5] },
  iconEnergy: { src: 'assets/UI/icons/energy.png', width: 30, height: 30, anchor: [0.5, 0.5] },
  iconArmy:   { src: 'assets/UI/icons/army.png',   width: 26, height: 26, anchor: [0.5, 0.5] },
  iconHeart:  { src: 'assets/UI/icons/heart.png',  width: 30, height: 30, anchor: [0.5, 0.5] }
};
