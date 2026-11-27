// 視覺特效資料（純資料，繪製在 engine/effectsRenderer.js）。
const DURATION = {
  slash: 0.25, shockwave: 0.4, explosion: 0.45, summon: 0.5,
  death: 0.5, damageText: 0.8, hit: 0.2, heal: 0.7,
  massHeal: 0.9, taunt: 0.8, power: 0.4, knockDust: 0.45, meteorBlast: 0.9
};

export function createEffect(type, x, y, opts = {}) {
  return { type, x, y, t: 0, duration: DURATION[type] ?? 0.4, ...opts };
}

/** 推進特效時間並就地移除已結束的特效 */
export function updateEffects(list, dt) {
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    e.t += dt;
    if (e.t < e.duration) list[w++] = e;
  }
  list.length = w;
}
