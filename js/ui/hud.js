import { GameState, STATE_LABELS } from '../core/gameState.js';

// HUD：只負責 DOM 顯示與按鈕綁定，不含戰鬥邏輯。
export class Hud {
  constructor(doc = document) {
    const $ = id => {
      const el = doc.getElementById(id);
      if (!el) throw new Error(`HUD：找不到元素 #${id}`);
      return el;
    };
    this.root = $('game-root');
    this.el = {
      hpText: $('hp-text'), hpBar: $('hp-bar'),
      energyText: $('energy-text'), energyBar: $('energy-bar'),
      waveText: $('wave-text'), statusText: $('status-text'), armyText: $('army-text'),
      enemyText: $('enemy-text'), enemyBar: $('enemy-bar'),
      resultOverlay: $('result-overlay'), resultTitle: $('result-title'), resultSub: $('result-sub'),
      resultRestartBtn: $('result-restart-btn'),
      pauseBtn: $('pause-btn'), restartBtn: $('restart-btn'),
      startBtn: $('start-btn'), resumeBtn: $('resume-btn'),
      cover: $('cover'), pauseOverlay: $('pause-overlay')
    };
    this._cache = {};
    this._bound = false;
    this.state = GameState.READY;
  }

  /** 按鈕事件只會綁定一次，重複呼叫不會重複綁定 */
  bindControls({ onStart, onTogglePause, onRestart }) {
    if (this._bound) return;
    this._bound = true;
    this.el.startBtn.addEventListener('click', onStart);
    this.el.pauseBtn.addEventListener('click', onTogglePause);
    this.el.resumeBtn.addEventListener('click', onTogglePause);
    this.el.restartBtn.addEventListener('click', onRestart);
    this.el.resultRestartBtn.addEventListener('click', onRestart);
  }

  /** 狀態改變時呼叫：切換封面、暫停提示與按鈕 */
  setState(state, battle = null) {
    const e = this.el;
    this.state = state;
    this.root.dataset.state = state;
    e.cover.hidden = state !== GameState.READY;
    e.pauseOverlay.hidden = state !== GameState.PAUSED;
    e.pauseBtn.disabled = !(state === GameState.PLAYING || state === GameState.PAUSED);
    e.pauseBtn.textContent = state === GameState.PAUSED ? '繼續' : '暫停';
    const ended = state === GameState.VICTORY || state === GameState.GAME_OVER;
    e.resultOverlay.hidden = !ended;
    if (ended && battle) {
      const c = battle.castle;
      if (state === GameState.VICTORY) {
        e.resultTitle.textContent = '勝利！成功守住五波進攻';
        e.resultSub.textContent = `主堡剩餘 HP ${c.hp} / ${c.maxHp}`;
      } else {
        e.resultTitle.textContent = '主堡被攻陷了';
        e.resultSub.textContent = `撐到第 ${battle.wave} 波（共 ${battle.maxWave} 波）`;
      }
    }
    this._set('status', e.statusText, STATE_LABELS[state] ?? state);

    if (state === GameState.READY) e.startBtn.focus({ preventScroll: true });
    if (state === GameState.PAUSED) e.resumeBtn.focus({ preventScroll: true });
    if (ended) e.resultRestartBtn.focus({ preventScroll: true });
  }

  /** 每幀呼叫；內容沒變就不寫 DOM */
  update(battle) {
    const c = battle.castle;
    this._set('hp', this.el.hpText, `${c.hp} / ${c.maxHp}`);
    this._bar('hpBar', this.el.hpBar, c.hpRatio);
    this._set('energy', this.el.energyText, `${battle.energyInt} / ${battle.maxEnergy}`);
    this._bar('energyBar', this.el.energyBar, battle.energy / battle.maxEnergy);
    this._set('wave', this.el.waveText, `${battle.wave} / ${battle.maxWave}`);
    this._set('army', this.el.armyText, `${battle.armyUsed} / ${battle.armyCap}`);

    // 敵人剩餘 / 本波進度
    const wm = battle.waves;
    this._set('enemy', this.el.enemyText, `剩餘 ${wm.remaining} / ${wm.total}`);
    this._bar('enemyBar', this.el.enemyBar, wm.progress);

    // 狀態文字：休息期間顯示倒數
    if (this.state === GameState.PLAYING && wm.phase === 'rest') {
      this._set('status', this.el.statusText, `休息 ${Math.ceil(wm.restLeft)} 秒`);
    } else {
      this._set('status', this.el.statusText, STATE_LABELS[this.state] ?? this.state);
    }
  }

  _set(key, el, value) {
    if (this._cache[key] === value) return;
    this._cache[key] = value;
    el.textContent = value;
  }

  _bar(key, el, ratio) {
    const pct = `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`;
    if (this._cache[key] === pct) return;
    this._cache[key] = pct;
    el.style.width = pct;
  }
}
