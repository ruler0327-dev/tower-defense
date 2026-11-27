import { CONFIG } from '../config.js';

// 關卡資料：所有波次、敵群配置與出怪節奏都集中在這裡。要調整難度只需改這個檔案。
//
// 敵群 group：
//   delay   上一群「生成完畢」後等待幾秒才開始這一群（第一群＝波次開始後等待）
//   members 敵人 id 列表（2～5 隻，可混合）。id 見 unitData.js 的 ENEMY_TYPES
//   gap     群內每隻敵人的生成間隔 [最小, 最大] 秒（執行時會被限制在 WAVE_SETTINGS.gapRange 內）
//
// boss 欄位：預留給下一階段（小 Boss / 大 Boss），目前不會生成任何 Boss。

export const WAVE_SETTINGS = {
  restSeconds: CONFIG.PACE.REST_SECONDS,   // 每波結束後的休息時間（集中在 config.js 的 PACE）
  gapRange: [0.3, 1.2],     // 敵群資料中 gap 的允許範圍（實際生成時再乘上 PACE.SPAWN_GAP）
  groupSize: [2, 5],        // 每個敵群的敵人數量範圍
  maxAliveEnemies: 30,      // 場上同時存在的敵人上限（超過會等待）
  spawnRetry: 0.25,         // 生成點被擠住時，每隔幾秒重試
  bannerSeconds: 2.5        // 「WAVE N」「第 N 波完成」橫幅顯示時間
};

const S = 'slime', G = 'goblin', B = 'brute', A = 'enemyArcher', W = 'breaker', M = 'meteorBoss';   // W=破陣射手、M=隕石召喚者（Boss）
const grp = (delay, members, gap = [0.5, 1.0]) => ({ delay, members, gap });   // delay 為資料值，實際 = delay × PACE.GROUP_DELAY

export const WAVES = [
  {
    id: 1, name: '初次進攻', hint: '史萊姆又慢又好打，先熟悉召喚與防守',
    groups: [
      grp(3, [S, S, S],         [0.8, 1.2]),
      grp(8, [S, S, G],         [0.8, 1.2]),
      grp(8, [S, S, S, G],      [0.7, 1.1])
    ],
    boss: null
  },
  {
    id: 2, name: '疾風來襲', hint: '哥布林速度快，前排要及時補上',
    groups: [
      grp(3, [G, G, G, S],        [0.4, 0.8]),
      grp(2.8, [G, G, G, G, S],     [0.3, 0.6]),
      grp(2.8, [G, G, G, G],        [0.3, 0.5]),
      grp(2.8, [S, G, G, G, G],     [0.3, 0.6]),
      grp(2.8, [G, G, G, G, S],     [0.3, 0.5])
    ],
    boss: null
  },
  {
    id: 3, name: '隕石降臨', hint: 'Boss「隕石召喚者」登場！躲開紅色警告圈，並優先保護後排',
    groups: [
      grp(3, [G, G, S],         [0.4, 0.8]),
      grp(3.2, [B, S, S],         [0.6, 1.0]),
      grp(3.2, [M, S, S],         [0.8, 1.2]),   // ★ Boss：隕石召喚者（必須擊敗才算完成本波）
      grp(3.2, [W, G, G],         [0.5, 0.9]),
      grp(3.2, [S, S, G, G, G],   [0.3, 0.7]),
      grp(3.2, [B, W, G],         [0.5, 0.9]),
      grp(3.2, [W, S, S],         [0.6, 1.0])
    ],
    boss: { id: 'meteorBoss', group: 3, note: 'Boss 隨第 3 個敵群出場；波次判定把 Boss 算在敵人數內，Boss 不死本波不會結束' }
  },
  {
    id: 4, name: '後排壓制', hint: '敵方射手與破陣射手會從遠處攻擊後排，前排擋住、後排輸出',
    groups: [
      grp(3, [B, A, S],         [0.6, 1.0]),
      grp(3.6, [A, A, S, S],      [0.4, 0.8]),
      grp(3.6, [W, B, G],         [0.5, 0.9]),
      grp(3.6, [A, A, B],         [0.5, 0.9]),
      grp(3.6, [W, G, G, A],      [0.3, 0.7]),
      grp(3.6, [B, A, S, S],      [0.4, 0.8]),
      grp(3.6, [W, B, A, G],      [0.4, 0.8]),
      grp(3.6, [A, S, S, G, G],   [0.3, 0.7])
    ],
    boss: null
  },
  {
    id: 5, name: '最後決戰', hint: '全種類高密度敵群，撐住就是勝利',
    groups: [
      grp(3, [S, S, S, G, G],   [0.4, 0.8]),
      grp(2.8, [B, B, A, A, S],   [0.4, 0.8]),
      grp(2.8, [G, G, G, G, G],   [0.3, 0.5]),
      grp(2.8, [B, W, A, S, S],   [0.4, 0.8]),
      grp(2.8, [S, S, G, G, A],   [0.3, 0.7]),
      grp(2.8, [B, B, W, G, A],   [0.3, 0.7]),
      grp(2.8, [A, A, W, S, S],   [0.3, 0.7]),
      grp(2.8, [B, B, B, G, G],   [0.4, 0.8]),
      grp(2.8, [B, W, A, G, G],   [0.4, 0.8])
    ],
    boss: { reserved: 'finalBoss', note: '大 Boss 預留欄位（尚未實作）' }
  }
];

/** 檢查關卡資料是否合法，回傳錯誤訊息陣列（空陣列＝沒問題） */
export function validateWaves(waves, settings, enemyTypes) {
  const errors = [];
  waves.forEach((w, wi) => {
    if (!w.groups.length) errors.push(`wave ${wi + 1} 沒有敵群`);
    w.groups.forEach((g, gi) => {
      const tag = `wave ${wi + 1} group ${gi + 1}`;
      if (g.members.length < settings.groupSize[0] || g.members.length > settings.groupSize[1]) errors.push(`${tag} 數量 ${g.members.length} 超出範圍`);
      g.members.forEach(id => { if (!enemyTypes[id]) errors.push(`${tag} 未知敵人 ${id}`); });
      if (g.gap[0] < settings.gapRange[0] || g.gap[1] > settings.gapRange[1] || g.gap[0] > g.gap[1]) errors.push(`${tag} gap 超出 ${settings.gapRange}`);
      if (!(g.delay >= 0)) errors.push(`${tag} delay 不合法`);
    });
  });
  return errors;
}
