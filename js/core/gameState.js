// 基本遊戲狀態管理（只負責「現在是什麼狀態」，不含畫面與戰鬥邏輯）

export const GameState = Object.freeze({
  READY: 'READY',         // 準備開始
  PLAYING: 'PLAYING',     // 遊戲進行中
  PAUSED: 'PAUSED',       // 遊戲暫停
  GAME_OVER: 'GAME_OVER', // 失敗（預留）
  VICTORY: 'VICTORY'      // 勝利（預留）
});

export const STATE_LABELS = Object.freeze({
  READY: '準備開始',
  PLAYING: '戰鬥中',
  PAUSED: '已暫停',
  GAME_OVER: '遊戲失敗',
  VICTORY: '遊戲勝利'
});

const ALLOWED = {
  READY: [GameState.PLAYING],
  PLAYING: [GameState.PAUSED, GameState.GAME_OVER, GameState.VICTORY, GameState.READY],
  PAUSED: [GameState.PLAYING, GameState.READY],
  GAME_OVER: [GameState.READY],
  VICTORY: [GameState.READY]
};

export class StateMachine {
  constructor(initial = GameState.READY) {
    this._state = initial;
    this._listeners = [];
  }

  get state() { return this._state; }

  is(state) { return this._state === state; }

  /** 註冊狀態變更監聽，回傳取消函式 */
  onChange(listener) {
    this._listeners.push(listener);
    return () => { this._listeners = this._listeners.filter(l => l !== listener); };
  }

  /** 嘗試切換狀態；不合法的切換會被忽略並回傳 false */
  transition(next) {
    if (next === this._state) return true;
    if (!ALLOWED[this._state].includes(next)) return false;
    const prev = this._state;
    this._state = next;
    this._listeners.forEach(fn => fn(next, prev));
    return true;
  }
}
