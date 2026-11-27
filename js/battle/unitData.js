// ============================================================
// 角色 / 敵人 的所有平衡數值都集中在這個檔案。
// 要調整遊戲平衡，只需要修改這裡（兵力上限與移動參數在 config.js）。
//
// ★ 速度與攻擊間隔
//   友方：speed（像素/秒）與 attackInterval（秒）是「最終值」，每個角色各自獨立，兩者互不影響。
//   敵人：speed 與 attackInterval 是基準值，實際值 = 基準 × config.js 的 PACE（敵人專用的節奏倍率）。
// ★ 敵人傷害（Step 5 調高）：史萊姆 30→45（+50%）、哥布林 22→31（+40%，30.8 取整）、
//   重甲獸 65→104（+60%）、敵方射手 42→63（+50%）。
// ★ Step 6：盾兵 HP +70%（650→1105）、攻擊 -50%（20→10）；治療師改為「每次治療目標最大 HP 的 8%」（healPercent）。
//   maxAlive：同一兵種同時存活上限（死亡不占名額）。skill：各角色技能設定（every = 每幾次普通攻擊後，下一次攻擊觸發技能）。
// attackType：
//   arrow  遠程單體   melee 近戰單體   magic 遠程範圍   cleave 近戰範圍   heal 治療
// ============================================================

// 友方兵種（順序 = 卡槽順序）。capacity = 佔用的兵力容量。
export const UNIT_TYPES = [
  { id: 'archer',    name: '弓箭手',   cost: 2, cooldown: 3, capacity: 1, hp: 100, atk: 25, speed: 90, range: 220, attackInterval: 0.9, attackType: 'arrow',  aoeRadius: 0,  animTime: 0.35, hpBarY: -82,  scale: 1.0,  retreatDist: 80, pushPriority: 2, holdBack: 70, hitPoint: 0.6,
    maxAlive: 2, skill: { type: 'pierce', every: 5, maxHits: 3, damageMul: 1.5, speed: 720, length: 280, band: 30 } },
  { id: 'swordsman', name: '劍士',     cost: 3, cooldown: 4, capacity: 1, hp: 280, atk: 45, speed: 65, range: 40,  attackInterval: 1.0, attackType: 'melee',  aoeRadius: 0,  animTime: 0.30, hpBarY: -80,  scale: 1.0, pushPriority: 3, holdBack: 30, hitPoint: 0.55,
    maxAlive: 2, skill: { type: 'swordwave', every: 4, maxHits: 8, damageMul: 1.5, speed: 520, length: 170, band: 44 } },
  { id: 'mage',      name: '法師',     cost: 4, cooldown: 6, capacity: 1, hp: 120, atk: 40, speed: 45, range: 200, attackInterval: 2.4, attackType: 'magic',  aoeRadius: 65, animTime: 0.50, hpBarY: -100, scale: 1.0,  retreatDist: 90, pushPriority: 2, holdBack: 95, hitPoint: 0.5,
    maxAlive: 2, skill: { type: 'empower', every: 4, damageMul: 1.5, radiusMul: 1.5 } },
  { id: 'axeman',    name: '斧頭師傅', cost: 4, cooldown: 8, capacity: 1, hp: 320, atk: 55, speed: 40, range: 50,  attackInterval: 2.0, attackType: 'cleave', aoeRadius: 55, animTime: 0.45, hpBarY: -90,  scale: 1.1, pushPriority: 3, holdBack: 30, hitPoint: 0.6,
    maxAlive: 2, skill: { type: 'power', every: 3, damageMul: 2 } },
  { id: 'shield',    name: '盾兵',     cost: 5, cooldown: 8, capacity: 2, hp: 1105 /* 650 × 1.7 */, atk: 10 /* 20 × 0.5 */, speed: 30, range: 35,  attackInterval: 1.8, attackType: 'melee',  aoeRadius: 0,  animTime: 0.35, hpBarY: -96,  scale: 1.15, pushPriority: 9, holdBack: 0,  hitPoint: 0.5,
    maxAlive: 2, skill: { type: 'taunt', interval: 8, radius: 180, duration: 3 } },
  // 治療師：atk 為 0，不攻擊；healRange 內有受傷友方時才治療；followDist = 與最前排友軍保持的距離
  { id: 'healer',    name: '治療師',   cost: 4, cooldown: 6, capacity: 1, hp: 150, atk: 0,  speed: 55, range: 0,   attackInterval: 2.5, attackType: 'heal',   aoeRadius: 0,  animTime: 0.50, hpBarY: -82,  scale: 1.0,
    healPercent: 0.08, healRange: 140, followDist: 80, retreatDist: 110, pushPriority: 1, hitPoint: 0.5,
    maxAlive: 1, skill: { type: 'massHeal', every: 3, radius: 160, amount: 50 } }
];

// 敵人
export const ENEMY_TYPES = {
  slime:       { id: 'slime',       name: '史萊姆',   hp: 180, atk: 45, speed: 35, range: 38,  attackInterval: 2.0, attackType: 'melee', aoeRadius: 0, animTime: 0.30, hpBarY: -58,  scale: 1.0, pushPriority: 3, hitPoint: 0.5 },
  goblin:      { id: 'goblin',      name: '哥布林',   hp: 100, atk: 31, speed: 75, range: 34,  attackInterval: 1.2, attackType: 'melee', aoeRadius: 0, animTime: 0.25, hpBarY: -68,  scale: 0.9, pushPriority: 3, hitPoint: 0.5 },
  brute:       { id: 'brute',       name: '重甲獸',   hp: 600, atk: 104, speed: 22, range: 50,  attackInterval: 2.5, attackType: 'melee', aoeRadius: 0, animTime: 0.50, hpBarY: -120, scale: 1.35, pushPriority: 4, hitPoint: 0.55 },
  // 破陣射手：專打後排（治療師 > 法師 > 弓箭手 > 其他）。fixedPace = 不套用敵人節奏倍率，數值就是最終值。
  //   射程 300（比我方弓箭手 220 / 法師 200 更遠，所以前排擋不住，必須用弓箭手反擊或移動壓制）
  breaker:     { id: 'breaker',     name: '破陣射手', hp: 120, atk: 40, speed: 24, range: 300, attackInterval: 3.5, attackType: 'arrow', aoeRadius: 0, animTime: 0.45, hpBarY: -92,  scale: 1.0, pushPriority: 2, hitPoint: 0.6, fixedPace: true, targetRule: 'rear', ignoreTaunt: true },   // ignoreTaunt：破陣射手無視嘲諷（它的任務就是繞過前排打後排）
  // 第三波 Boss「隕石召喚者」：HP 5000、速度 15（fixedPace，數值就是最終值）。
  //   隕石：每 14 秒（兩次「開始蓄力」之間）一次，蓄力 3.5 秒、鎖定位置、半徑 200、傷害 50、擊退約 100px。
  //   近戰（atk 80 / 3 秒一次）是額外補上的基本攻擊：沒有它 Boss 走到主堡前也無法造成任何威脅。
  meteorBoss:  { id: 'meteorBoss',  name: '隕石召喚者', boss: true, hp: 5000, atk: 80, speed: 15, range: 70, attackInterval: 3.0, attackType: 'melee', aoeRadius: 0, animTime: 0.6, hpBarY: -215, scale: 1.9, pushPriority: 12, hitPoint: 0.6, fixedPace: true,
    meteor: { firstDelay: 8, interval: 14, charge: 3.5, radius: 200, damage: 50, knockback: 100, knockbackTime: 0.65 } },
  enemyArcher: { id: 'enemyArcher', name: '敵方射手', hp: 140, atk: 63, speed: 30, range: 150, attackInterval: 1.8, attackType: 'arrow', aoeRadius: 0, animTime: 0.35, hpBarY: -92,  scale: 1.0, pushPriority: 2, hitPoint: 0.6 }
};

// 敵群與波次配置請見 waveData.js

// ============================================================
// 手牌（四張循環）設定：六種角色都會進入循環。
//  initialOrder：初始牌序（前 handSize 張 = 起手，其餘 = 預備牌池）
//  shuffleOnStart：是否每局開始時洗牌（預設 false，牌序固定，方便平衡與測試）
// 角色名稱、費用等一律從 UNIT_TYPES 取得，不在別處重複寫死。
// ============================================================
export const DECK_SETTINGS = {
  handSize: 4,
  initialOrder: ['archer', 'swordsman', 'mage', 'axeman', 'shield', 'healer'],
  shuffleOnStart: false
};

// 移動參數說明
//  pushPriority：軟碰撞時的「讓位優先權」，數字越大越不會被推開（盾兵/重甲獸最大，治療師最小）
//  holdBack：沒有敵人時，離安全界線後退多遠站位（盾兵 0 = 站最前排）
//  hitPoint：攻擊動畫進行到幾成時「真正出手」（0~1），讓動作與傷害同步
