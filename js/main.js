import { CONFIG } from './config.js';
import { GameState, StateMachine } from './core/gameState.js';
import { Battle } from './battle/battle.js';
import { GameLoop } from './engine/gameLoop.js';
import { Renderer } from './engine/renderer.js';
import { Hud } from './ui/hud.js';
import { AssetManager } from './engine/assetManager.js';
import { ASSET_MAP, ASSET_OPTIONS } from './engine/assetMap.js';
import { CardInput } from './ui/cardInput.js';

let initialized = false;

function init() {
  if (initialized) return; // 防止重複初始化（重複綁定事件 / 重複建立遊戲循環）
  initialized = true;

  const canvas = document.getElementById('game-canvas');
  const assets = new AssetManager(ASSET_MAP, ASSET_OPTIONS);
  assets.load();   // 不阻塞遊戲；圖片載入失敗就用幾何繪圖
  const renderer = new Renderer(canvas, assets);
  const battle = new Battle();
  // 測試用：網址加 ?wave=3 可直接從第 3 波（隕石召喚者 Boss）開始；Restart 也會回到該波
  try {
    const w = Number(new URLSearchParams(globalThis.location?.search ?? '').get('wave'));
    if (Number.isInteger(w) && w >= 1 && w <= battle.maxWave) battle.waves.startIndex = w - 1;
  } catch (_) { /* 沒有網址參數就從第 1 波開始 */ }
  const state = new StateMachine(GameState.READY);
  const hud = new Hud(document);

  // 卡牌輸入：只有 PLAYING 時才會觸發召喚（暫停 / 封面 / 結束時無效）
  const cardInput = new CardInput(canvas, {
    isActive: () => state.is(GameState.PLAYING),
    onSummon: index => battle.summon(index)
  });

  // ----- 操作 -----
  const startGame = () => state.transition(GameState.PLAYING);

  const togglePause = () => {
    if (state.is(GameState.PLAYING)) state.transition(GameState.PAUSED);
    else if (state.is(GameState.PAUSED)) state.transition(GameState.PLAYING);
  };

  const restartGame = () => {
    battle.reset();                    // 清除角色、敵人、飛行物、特效、冷卻、能量、波次與生成佇列
    cardInput.reset();
    state.transition(GameState.READY);
    hud.setState(state.state, battle); // 即使本來就是 READY 也同步畫面
    hud.update(battle);
  };

  hud.bindControls({ onStart: startGame, onTogglePause: togglePause, onRestart: restartGame });
  state.onChange(next => { hud.setState(next, battle); if (next !== GameState.PLAYING) cardInput.reset(); });
  hud.setState(state.state, battle);
  hud.update(battle);

  // ----- 遊戲循環（全程只有這一條）-----
  const view = { hoverCard: -1 };
  const loop = new GameLoop({
    maxDelta: CONFIG.MAX_DELTA,
    update: dt => {
      if (!state.is(GameState.PLAYING)) return;   // 暫停時戰鬥、冷卻、能量恢復、動畫全部停止
      battle.update(dt);
      if (battle.castle.destroyed) state.transition(GameState.GAME_OVER);        // 失敗優先
      else if (battle.victory) state.transition(GameState.VICTORY);                // 第 5 波全部消滅
    },
    render: () => {
      view.hoverCard = cardInput.hoverIndex;
      renderer.render(battle, view);
      hud.update(battle);
    }
  });
  loop.start();
}

try {
  init();
} catch (err) {
  console.error('遊戲初始化失敗：', err);
}
