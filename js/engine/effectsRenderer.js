import { TAU, text } from './drawUtils.js';

const easeOut = k => 1 - (1 - k) * (1 - k);
const OUT = '#4a3342';

export function drawProjectile(ctx, p, assets = null) {
  const imgKey = p.kind === 'arrow' && p.style !== 'breaker' ? 'arrow' : p.kind === 'fireball' && !p.big ? 'magicProjectile' : null;
  if (imgKey && assets && assets.has(imgKey)) {     // 有圖片：沿飛行方向旋轉
    assets.drawAt(ctx, imgKey, p.x, p.y, { rotation: p.angle });
    return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.kind === 'pierce') {                        // 穿透箭：長長的發光箭
    const g = ctx.createLinearGradient(-60, 0, 20, 0);
    g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(1, 'rgba(160,235,255,0.9)');
    ctx.fillStyle = g; ctx.fillRect(-60, -3, 70, 6);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#6fd0ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -7); ctx.lineTo(26, 0); ctx.lineTo(10, 7); ctx.closePath();
    ctx.fillStyle = '#e8fbff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a8ab0'; ctx.stroke();
  } else if (p.kind === 'swordwave') {              // 劍氣：新月形氣刃
    const a = 0.55 + 0.25 * Math.sin(p.age * 30);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(190,235,255,${a})`; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(-12, 0, 30, -0.9, 0.9); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-12, 0, 30, -0.9, 0.9); ctx.stroke();
  } else if (p.kind === 'arrow' && p.style === 'breaker') {   // 破陣射手的箭：紫色長箭
    ctx.lineCap = 'round'; ctx.strokeStyle = '#8a3a9a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(22, 0); ctx.lineTo(10, 6); ctx.closePath();
    ctx.fillStyle = '#f0c8ff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#ff7ad9';
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-28, -5); ctx.lineTo(-19, 0); ctx.lineTo(-28, 5); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'arrow') {
    ctx.lineCap = 'round'; ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(16, 0); ctx.lineTo(8, 4); ctx.closePath();
    ctx.fillStyle = '#e8eef5'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.fillStyle = '#ff6f6f';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-19, -4); ctx.lineTo(-12, 0); ctx.lineTo(-19, 4); ctx.closePath(); ctx.fill();
  } else {
    const k = p.big ? 1.6 : 1;                      // 強化魔法：火球放大、偏紫
    for (let i = 3; i >= 1; i--) {
      ctx.beginPath(); ctx.arc(-i * 9 * k, 0, (10 - i * 2) * k, 0, TAU);
      ctx.fillStyle = p.big ? `rgba(200,120,255,${0.4 - i * 0.08})` : `rgba(255,${150 + i * 20},60,${0.35 - i * 0.08})`; ctx.fill();
    }
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 13 * k);
    if (p.big) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#d9a0ff'); g.addColorStop(1, '#8a3fd6'); }
    else { g.addColorStop(0, '#fff6c2'); g.addColorStop(0.5, '#ffa23a'); g.addColorStop(1, '#ff5a1e'); }
    ctx.beginPath(); ctx.arc(0, 0, 12 * k, 0, TAU); ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}

const UNDER = new Set(['shockwave', 'summon', 'explosion', 'death', 'taunt', 'massHeal', 'knockDust', 'meteorBlast']);

/** layer: 'under'（在角色下方）或 'over'（在角色上方） */
export function drawEffects(ctx, effects, layer, assets = null) {
  for (const e of effects) {
    if (UNDER.has(e.type) === (layer === 'under')) drawEffect(ctx, e, assets);
  }
}

/** 特效圖片版本（簡單縮放 + 淡出，不是粒子系統）。回傳 true = 已用圖片畫完 */
function drawEffectImage(ctx, e, assets) {
  const k = Math.min(1, e.t / e.duration);
  const a = 1 - k;
  switch (e.type) {
    case 'hit':
      return assets.has('hitEffect') && assets.drawAt(ctx, 'hitEffect', e.x, e.y, { alpha: a, scale: 0.6 + 0.6 * k });
    case 'heal':
      return assets.has('healEffect') && assets.drawAt(ctx, 'healEffect', e.x, e.y - 30 - k * 20, { alpha: a });
    case 'explosion': {
      const d = e.radius * 2 * (0.5 + 0.5 * easeOut(k));
      return assets.has('explosion') && assets.drawAt(ctx, 'explosion', e.x, e.y - 14, { alpha: a, width: d, height: d });
    }
    case 'shockwave': {
      const d = e.radius * 2 * (0.5 + 0.5 * easeOut(k));
      return assets.has('axeEffect') && assets.drawAt(ctx, 'axeEffect', e.x, e.y - 10, { alpha: a, width: d, height: d });
    }
    default:
      return false;
  }
}

function drawEffect(ctx, e, assets) {
  if (assets && drawEffectImage(ctx, e, assets)) return;
  const k = Math.min(1, e.t / e.duration);
  const a = 1 - k;
  ctx.save();
  switch (e.type) {
    case 'slash': {
      ctx.translate(e.x, e.y);
      ctx.scale(e.dir || 1, 1);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3 + 7 * a;
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath(); ctx.arc(0, 0, 22, -1.0 + k * 0.6, 0.8 + k * 0.6); ctx.stroke();
      break;
    }
    case 'hit': {
      ctx.translate(e.x, e.y);
      ctx.strokeStyle = `rgba(255,240,150,${a})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU, r1 = 4 + k * 8, r2 = 10 + k * 12;
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2); ctx.stroke();
      }
      break;
    }
    case 'shockwave': {
      const r = e.radius * easeOut(k);
      ctx.translate(e.x, e.y - 4);
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.35, 0, 0, TAU);
      ctx.fillStyle = `rgba(255,190,80,${0.28 * a})`; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,150,40,${a})`; ctx.stroke();
      break;
    }
    case 'explosion': {
      const r = e.radius * (0.35 + 0.65 * easeOut(k));
      ctx.translate(e.x, e.y - 14);
      ctx.scale(1, 0.65);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      g.addColorStop(0, `rgba(255,240,170,${a})`);
      g.addColorStop(0.5, `rgba(255,150,40,${a * 0.7})`);
      g.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,120,40,${a})`; ctx.stroke();
      break;
    }
    case 'summon': {
      ctx.translate(e.x, e.y);
      const col = e.color || '#fff';
      ctx.globalAlpha = a;
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -2, 10 + 28 * easeOut(k), 4 + 10 * easeOut(k), 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = col;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + k;
        ctx.beginPath(); ctx.arc(Math.cos(ang) * (14 + 18 * k), -10 - 28 * k + Math.sin(ang) * 6, 4 * a + 1, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'death': {
      ctx.translate(e.x, e.y - 18);
      ctx.globalAlpha = a;
      ctx.fillStyle = e.team === 'enemy' ? '#d9a8f0' : '#ffffff';
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU;
        ctx.beginPath(); ctx.arc(Math.cos(ang) * 22 * easeOut(k), Math.sin(ang) * 16 * easeOut(k) - k * 14, 9 * a + 2, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'heal': {
      ctx.translate(e.x, e.y);
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.strokeStyle = '#8dff9a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, -2, 12 + 22 * easeOut(k), 5 + 8 * easeOut(k), 0, 0, TAU); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const px = (i - 1) * 16, py = -20 - k * 34 - i * 6;
        ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py); ctx.moveTo(px, py - 5); ctx.lineTo(px, py + 5); ctx.stroke();
      }
      break;
    }
    case 'taunt': {                                   // 盾兵嘲諷：紅色擴散圈
      ctx.translate(e.x, e.y + 2);
      const r = e.radius * easeOut(k);
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.3, 0, 0, TAU);
      ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,110,70,${a})`; ctx.stroke();
      ctx.fillStyle = `rgba(255,110,70,${0.18 * a})`; ctx.fill();
      break;
    }
    case 'massHeal': {                                // 群體治療：大範圍綠色光環 + 上升的十字
      ctx.translate(e.x, e.y + 2);
      const r = e.radius * easeOut(k);
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.3, 0, 0, TAU);
      ctx.fillStyle = `rgba(120,255,150,${0.28 * a})`; ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(140,255,170,${a})`; ctx.stroke();
      ctx.fillStyle = `rgba(200,255,215,${a})`;
      for (let i = 0; i < 7; i++) {
        const px = (i - 3) * (e.radius / 3.5), py = -12 - k * 46 - (i % 2) * 14;
        ctx.fillRect(px - 2, py - 7, 4, 14); ctx.fillRect(px - 7, py - 2, 14, 4);
      }
      break;
    }
    case 'power': {                                   // 斧兵強力攻擊：放射狀爆裂
      ctx.translate(e.x, e.y);
      ctx.strokeStyle = `rgba(255,190,70,${a})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU, r1 = 10 + k * 14, r2 = 26 + k * 34;
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2); ctx.stroke();
      }
      break;
    }
    case 'knockDust': {                               // 擊退：腳邊的灰塵
      ctx.translate(e.x, e.y);
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = '#e8dcc8';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc((i - 2) * 11 * (0.6 + k), -4 - k * 16 - (i % 2) * 6, 6 * a + 2, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'meteorBlast': {                             // 隕石爆炸：閃光 + 衝擊波 + 火星 + 碎石
      ctx.translate(e.x, e.y - 10);
      const r = e.radius * (0.3 + 0.7 * easeOut(k));
      ctx.save();
      ctx.scale(1, 0.4);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      g.addColorStop(0, `rgba(255,250,200,${a})`); g.addColorStop(0.45, `rgba(255,150,40,${a * 0.85})`); g.addColorStop(1, 'rgba(255,70,20,0)');
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = `rgba(255,120,40,${a})`; ctx.stroke();
      ctx.restore();
      if (k < 0.35) {                                 // 起始閃光
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k / 0.35)})`;
        ctx.beginPath(); ctx.arc(0, -20, 70 * (1 + k * 2), 0, TAU); ctx.fill();
      }
      for (let i = 0; i < 14; i++) {                   // 火星與碎石（依序號決定固定方向，不用亂數）
        const ang = (i / 14) * TAU + (i % 3) * 0.2, sp = 70 + (i % 5) * 38;
        const px = Math.cos(ang) * sp * easeOut(k), py = -Math.abs(Math.sin(ang)) * sp * 0.9 * easeOut(k) + 90 * k * k;
        ctx.fillStyle = i % 2 ? `rgba(255,${150 + (i % 4) * 25},60,${a})` : `rgba(110,80,60,${a})`;
        ctx.beginPath(); ctx.arc(px, py - 14, (i % 2 ? 4 : 6) * a + 1, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'damageText': {
      ctx.globalAlpha = Math.min(1, a * 1.6);
      text(ctx, String(e.value), e.x, e.y - k * 34, { size: 18, color: e.color || '#fff', weight: '800', stroke: '#2a2550', strokeW: 5 });
      break;
    }
  }
  ctx.restore();
}
