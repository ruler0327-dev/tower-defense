import { CONFIG, getCardRect, getNextRect } from '../config.js';
import { UNIT_TYPES } from '../battle/unitData.js';
import { TAU, roundRectPath, circlePath, paint, text } from './drawUtils.js';
import { drawFighter, drawUnitPortrait } from './sprites.js';
import { drawProjectile, drawEffects } from './effectsRenderer.js';
import { ASSET_MAP } from './assetMap.js';

const W = CONFIG.LOGICAL_WIDTH;
const H = CONFIG.LOGICAL_HEIGHT;
const L = CONFIG.LAYOUT;
const OUTLINE = '#6b4a3a';

/* ---------------- 背景 ---------------- */

const CLOUDS = [
  { x: 120, y: 78, s: 1.0, speed: 6 },
  { x: 520, y: 140, s: 0.75, speed: 4 },
  { x: 820, y: 64, s: 1.2, speed: 8 }
];

function drawCloud(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  circlePath(ctx, 0, 0, 26);
  circlePath(ctx, 34, -14, 34);
  circlePath(ctx, 74, 0, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill();
  roundRectPath(ctx, -24, -2, 124, 28, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill();
  ctx.restore();
}

function drawSun(ctx) {
  const x = 1090, y = 96;
  const glow = ctx.createRadialGradient(x, y, 20, x, y, 100);
  glow.addColorStop(0, 'rgba(255,240,150,0.7)');
  glow.addColorStop(1, 'rgba(255,240,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 100, y - 100, 200, 200);

  ctx.beginPath();
  circlePath(ctx, x, y, 44);
  paint(ctx, '#ffe066', '#ffb703', 5);

  // 笑臉
  ctx.fillStyle = '#7a4a1e';
  ctx.beginPath(); circlePath(ctx, x - 15, y - 6, 4.5); circlePath(ctx, x + 15, y - 6, 4.5); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + 6, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#7a4a1e'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,130,120,0.5)';
  ctx.beginPath(); circlePath(ctx, x - 28, y + 8, 7); circlePath(ctx, x + 28, y + 8, 7); ctx.fill();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, L.GROUND_TOP);
  g.addColorStop(0, '#6fcbff');
  g.addColorStop(1, '#d9f4ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, L.GROUND_TOP + 2);

  drawSun(ctx);
  for (const c of CLOUDS) {
    const x = ((c.x + time * c.speed) % (W + 300)) - 150;
    drawCloud(ctx, x, c.y, c.s);
  }

  // 遠景丘陵
  ctx.fillStyle = '#a9e8b0';
  ctx.beginPath();
  ctx.ellipse(260, L.GROUND_TOP + 4, 330, 100, 0, Math.PI, 0);
  ctx.ellipse(760, L.GROUND_TOP + 4, 280, 70, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8fdc92';
  ctx.beginPath();
  ctx.ellipse(520, L.GROUND_TOP + 4, 260, 56, 0, Math.PI, 0);
  ctx.ellipse(1100, L.GROUND_TOP + 4, 300, 84, 0, Math.PI, 0);
  ctx.fill();
}

function drawTree(ctx, x, baseY, s) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.beginPath();
  roundRectPath(ctx, -9, -50, 18, 52, 6);
  paint(ctx, '#a8703f', OUTLINE, 4);

  const blobs = [[0, -88, 40], [-34, -62, 30], [34, -62, 30]];
  // 先畫整體外框，再填色，讓三團葉子合成一個輪廓
  ctx.beginPath();
  blobs.forEach(([cx, cy, r]) => circlePath(ctx, cx, cy, r));
  ctx.lineWidth = 9; ctx.strokeStyle = '#2d7a3a'; ctx.stroke();
  ctx.fillStyle = '#58c24f'; ctx.fill();
  ctx.beginPath();
  circlePath(ctx, -10, -98, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  ctx.restore();
}

function drawBush(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  circlePath(ctx, -18, -10, 18); circlePath(ctx, 6, -18, 22); circlePath(ctx, 26, -8, 16);
  ctx.lineWidth = 7; ctx.strokeStyle = '#2d7a3a'; ctx.stroke();
  ctx.fillStyle = '#6fd25f'; ctx.fill();
  ctx.restore();
}

function drawFlower(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    circlePath(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4);
  }
  ctx.fill();
  ctx.beginPath(); circlePath(ctx, x, y, 3); ctx.fillStyle = '#fff3b0'; ctx.fill();
}

function drawGround(ctx) {
  // 草地
  const g = ctx.createLinearGradient(0, L.GROUND_TOP, 0, L.GROUND_BOTTOM);
  g.addColorStop(0, '#92e56c');
  g.addColorStop(1, '#5fc149');
  ctx.fillStyle = g;
  ctx.fillRect(0, L.GROUND_TOP, W, L.GROUND_BOTTOM - L.GROUND_TOP);

  // 草叢小記號（固定位置，避開通道）
  ctx.strokeStyle = 'rgba(40,120,50,0.45)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = (i * 97 + 31) % W;
    const y = i % 2 === 0 ? 440 + ((i * 53) % 18) : 532 + ((i * 37) % 14);
    ctx.beginPath();
    ctx.moveTo(x - 5, y); ctx.lineTo(x, y - 8); ctx.lineTo(x + 5, y);
    ctx.stroke();
  }

  // 後排裝飾
  drawTree(ctx, 330, 462, 0.75);
  drawTree(ctx, 985, 462, 0.8);
  drawBush(ctx, 470, 458, 0.9);
  drawBush(ctx, 830, 458, 0.8);
  [[400, 450, '#ff9ec4'], [640, 446, '#fff'], [720, 452, '#ffd86b'], [900, 448, '#ff9ec4']]
    .forEach(([x, y, c]) => drawFlower(ctx, x, y, c));

  // 戰鬥通道
  roundRectPath(ctx, -20, L.LANE_TOP, W + 40, L.LANE_HEIGHT, 22);
  paint(ctx, '#efd29a', '#c9a263', 5);
  ctx.setLineDash([16, 14]);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, L.LANE_TOP + L.LANE_HEIGHT / 2); ctx.lineTo(W, L.LANE_TOP + L.LANE_HEIGHT / 2); ctx.stroke();
  ctx.setLineDash([]);

  // 前排花
  [[120, 545, '#ffd86b'], [420, 546, '#ff9ec4'], [610, 543, '#fff'], [880, 547, '#ffd86b'], [1000, 544, '#ff9ec4']]
    .forEach(([x, y, c]) => drawFlower(ctx, x, y, c));

  // 土壤邊緣
  ctx.fillStyle = '#8a5a3c';
  ctx.fillRect(0, L.GROUND_BOTTOM, W, L.CARD_PANEL_Y - L.GROUND_BOTTOM);
  ctx.fillStyle = '#a8703f';
  ctx.fillRect(0, L.GROUND_BOTTOM, W, 4);
}

/* ---------------- 區域標示 ---------------- */

function zoneTag(ctx, label, cx, y) {
  ctx.font = `700 14px ${CONFIG.FONT_FAMILY}`;
  const w = ctx.measureText(label).width + 22;
  roundRectPath(ctx, cx - w / 2, y - 12, w, 24, 12);
  ctx.fillStyle = 'rgba(42,37,80,0.55)';
  ctx.fill();
  text(ctx, label, cx, y + 1, { size: 14, color: '#fff' });
}

function drawZones(ctx) {
  // 分區虛線
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  [L.PLAYER_ZONE_END, L.ENEMY_ZONE_START].forEach(x => {
    ctx.beginPath(); ctx.moveTo(x, L.GROUND_TOP + 12); ctx.lineTo(x, L.GROUND_BOTTOM - 4); ctx.stroke();
  });
  ctx.setLineDash([]);

  zoneTag(ctx, '我方陣地', 165, 543);
  zoneTag(ctx, '戰鬥區域', (L.PLAYER_ZONE_END + L.ENEMY_ZONE_START) / 2, 543);
  zoneTag(ctx, '敵人出沒區', 1145, 543);
}

/* ---------------- 主堡 ---------------- */

function drawHpBar(ctx, x, y, w, h, ratio, label) {
  roundRectPath(ctx, x, y, w, h, h / 2);
  paint(ctx, '#2a2550', '#ffffff', 3);

  if (ratio > 0) {
    const color = ratio > 0.5 ? '#6fe06f' : ratio > 0.25 ? '#ffd86b' : '#ff6f6f';
    ctx.save();
    roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, (h - 6) / 2);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(x + 3, y + 3, (w - 6) * ratio, h - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x + 3, y + 3, (w - 6) * ratio, (h - 6) / 2.5);
    ctx.restore();
  }
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size: 14, color: '#fff', stroke: '#2a2550', strokeW: 4 });
}

function drawCastleHpBar(ctx, castle, assets) {
  const { x, y, width: w } = castle;
  drawHpBar(ctx, x + 5, y - 96, w - 10, 24, castle.hpRatio, `${castle.hp} / ${castle.maxHp}`);
  if (!(assets && assets.drawAt(ctx, 'iconHeart', x + 8, y - 84))) {
    text(ctx, '♥', x - 4, y - 84, { size: 26, color: '#ff6f8e', stroke: '#2a2550', strokeW: 5 });
  }
}

function drawCastle(ctx, castle, time, assets) {
  if (assets && assets.has('playerCastle')) {   // 有主堡圖片：底部中央對齊 assetMap 的 (x, y)，受擊晃動，血條照舊
    const cfg = assets.config('playerCastle');
    const { x, y, width: w, height: h } = castle;
    const shake = castle.hitFlash > 0 ? Math.sin(time * 80) * 3 : 0;
    ctx.save();
    ctx.translate((cfg.x ?? x + w / 2) + shake, cfg.y ?? y + h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 4, w * 0.62, 14, 0, 0, TAU); ctx.fill();
    assets.drawCharacter(ctx, 'playerCastle', { flash: castle.hitFlash > 0 ? (castle.hitFlash / 0.2) * 0.5 : 0 });
    ctx.restore();
    drawCastleHpBar(ctx, castle, assets);
    return;
  }
  const { x, y, width: w, height: h } = castle;
  const bottom = y + h;
  const cx = x + w / 2;

  const shake = castle.hitFlash > 0 ? Math.sin(time * 80) * 3 : 0;
  ctx.save();
  ctx.translate(shake, 0);

  // 影子
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(cx, bottom + 4, w * 0.62, 14, 0, 0, TAU); ctx.fill();

  // 側塔
  const tw = 64, ty = y + 96;
  [x, x + w - tw].forEach(tx => {
    roundRectPath(ctx, tx, ty, tw, bottom - ty, 10);
    paint(ctx, '#f0cf94', OUTLINE, 5);
    ctx.beginPath();
    ctx.moveTo(tx - 8, ty + 2); ctx.lineTo(tx + tw / 2, ty - 54); ctx.lineTo(tx + tw + 8, ty + 2); ctx.closePath();
    paint(ctx, '#ef6a6a', OUTLINE, 5);
    roundRectPath(ctx, tx + tw / 2 - 8, ty + 22, 16, 24, 8);
    paint(ctx, '#5b7fd1', OUTLINE, 3);
  });

  // 主堡牆體
  const kx = x + 38, kw = w - 76, ky = y + 62, kh = bottom - ky;
  for (let i = 0; i < 4; i++) {
    roundRectPath(ctx, kx + 6 + i * 34, ky - 14, 20, 24, 4);
    paint(ctx, '#f7dba4', OUTLINE, 4);
  }
  roundRectPath(ctx, kx, ky, kw, kh, 10);
  paint(ctx, '#f7dba4', OUTLINE, 5);

  // 中央高塔 + 屋頂
  roundRectPath(ctx, cx - 30, y + 28, 60, 44, 8);
  paint(ctx, '#f7dba4', OUTLINE, 5);
  ctx.beginPath();
  ctx.moveTo(cx - 40, y + 32); ctx.lineTo(cx, y - 24); ctx.lineTo(cx + 40, y + 32); ctx.closePath();
  paint(ctx, '#ef6a6a', OUTLINE, 5);

  // 旗子
  const flagTop = y - 62;
  ctx.beginPath(); ctx.moveTo(cx, y - 24); ctx.lineTo(cx, flagTop);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = OUTLINE; ctx.stroke();
  const wave = Math.sin(time * 4) * 4;
  ctx.beginPath();
  ctx.moveTo(cx, flagTop); ctx.lineTo(cx + 34, flagTop + 9 + wave); ctx.lineTo(cx, flagTop + 20);
  ctx.closePath();
  paint(ctx, '#ffd86b', OUTLINE, 3);

  // 可愛的臉
  const fy = ky + 36;
  ctx.fillStyle = '#3b2a2a';
  ctx.beginPath();
  ctx.ellipse(cx - 24, fy, 8, 11, 0, 0, TAU);
  ctx.moveTo(cx + 32, fy);
  ctx.ellipse(cx + 24, fy, 8, 11, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); circlePath(ctx, cx - 26, fy - 4, 3); circlePath(ctx, cx + 22, fy - 4, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,110,130,0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - 42, fy + 14, 9, 6, 0, 0, TAU);
  ctx.moveTo(cx + 51, fy + 14);
  ctx.ellipse(cx + 42, fy + 14, 9, 6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath(); ctx.arc(cx, fy + 6, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#3b2a2a'; ctx.stroke();

  // 城門
  const gw = 54, gh = 62, gx = cx - gw / 2, gy = bottom - gh;
  ctx.beginPath();
  ctx.moveTo(gx, bottom); ctx.lineTo(gx, gy + gw / 2);
  ctx.arc(cx, gy + gw / 2, gw / 2, Math.PI, 0);
  ctx.lineTo(gx + gw, bottom); ctx.closePath();
  paint(ctx, '#8a5a3c', OUTLINE, 5);
  ctx.beginPath(); ctx.moveTo(cx, gy + 2); ctx.lineTo(cx, bottom);
  ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.beginPath(); circlePath(ctx, cx + 9, bottom - 26, 3.5); ctx.fillStyle = '#ffd86b'; ctx.fill();

  if (castle.hitFlash > 0) {
    roundRectPath(ctx, x + 6, y + 40, w - 12, h - 40, 16);
    ctx.fillStyle = `rgba(255,70,70,${(castle.hitFlash / 0.2) * 0.35})`;
    ctx.fill();
  }
  ctx.restore();

  // 血條
  drawHpBar(ctx, x + 5, y - 96, w - 10, 24, castle.hpRatio, `${castle.hp} / ${castle.maxHp}`);
  text(ctx, '♥', x - 4, y - 84, { size: 26, color: '#ff6f8e', stroke: '#2a2550', strokeW: 5 });
}

/* ---------------- 敵人生成區 ---------------- */

function portalPath(ctx, x, base, r) {
  ctx.beginPath();
  ctx.moveTo(x - r, base); ctx.lineTo(x - r, base - 90);
  ctx.arc(x, base - 90, r, Math.PI, 0);
  ctx.lineTo(x + r, base); ctx.closePath();
}

function drawSpawnZone(ctx, time, showPortal = true) {
  const S = CONFIG.SPAWN;

  roundRectPath(ctx, S.X, S.Y, S.WIDTH, S.HEIGHT, 18);
  ctx.fillStyle = 'rgba(130,60,190,0.2)';
  ctx.fill();
  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8a4fd0';
  ctx.stroke();
  ctx.setLineDash([]);

  // 生成點標記
  const px = S.POINT_X, py = S.POINT_Y;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.arc(px, py, 20, 0, TAU);
  ctx.lineWidth = 3; ctx.strokeStyle = '#c07bff'; ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); circlePath(ctx, px, py, 6); ctx.fillStyle = '#c07bff'; ctx.fill();

  if (showPortal) {
    // 傳送門
    const x = 1198, base = 524, r = 44, ir = r - 13;
    portalPath(ctx, x, base, r);
    paint(ctx, '#8d8aa3', '#4b4560', 5);

    const grad = ctx.createRadialGradient(x, base - 70, 4, x, base - 70, 60);
    grad.addColorStop(0, '#e2b8ff');
    grad.addColorStop(0.5, '#8a3fd6');
    grad.addColorStop(1, '#2b1450');
    portalPath(ctx, x, base, ir);
    ctx.fillStyle = grad; ctx.fill();

    // 漩渦
    ctx.save();
    portalPath(ctx, x, base, ir);
    ctx.clip();
    ctx.translate(x, base - 62);
    ctx.rotate(time * 1.5);
    ctx.strokeStyle = 'rgba(240,215,255,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.rotate(TAU / 3);
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 26, 0.3, Math.PI * 0.8); ctx.stroke();
    }
    ctx.restore();

  }

  zoneTag(ctx, '生成點', px, py - 34);
}

/* ---------------- 戰鬥單位 ---------------- */

function drawBattleEntities(ctx, battle, assets) {
  drawHazards(ctx, battle);                               // 隕石警告圈（在地面最底層）
  drawEffects(ctx, battle.effects, 'under', assets);
  const all = battle.units.concat(battle.enemies).sort((p, q) => p.y - q.y);
  for (const f of all) drawFighter(ctx, f, battle.time, assets);
  for (const p of battle.projectiles) drawProjectile(ctx, p, assets);
  drawEffects(ctx, battle.effects, 'over', assets);
}

/* ---------------- Boss 隕石：警告圈 / 落下的隕石 / Boss 血條 ---------------- */

function drawHazards(ctx, battle) {
  for (const h of battle.hazards) {
    if (h.type !== 'meteor') continue;
    const p = Math.min(1, h.t / h.dur);                  // 蓄力進度
    const pulse = 0.5 + 0.5 * Math.sin(h.t * (6 + 14 * p));
    ctx.save();
    ctx.translate(h.x, h.y + 6);
    ctx.beginPath(); ctx.ellipse(0, 0, h.radius, h.radius * 0.36, 0, 0, TAU);          // 範圍（半徑 200）
    ctx.fillStyle = `rgba(255,70,30,${0.10 + 0.30 * p + 0.06 * pulse * p})`; ctx.fill();
    ctx.lineWidth = 4 + 3 * p; ctx.strokeStyle = `rgba(255,${130 - 70 * p},40,${0.55 + 0.45 * p})`; ctx.stroke();
    ctx.setLineDash([16, 12]);                                                        // 逐漸收縮的內圈
    ctx.beginPath(); ctx.ellipse(0, 0, h.radius * (1 - 0.65 * p), h.radius * 0.36 * (1 - 0.65 * p), 0, 0, TAU);
    ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,220,120,${0.4 + 0.5 * p})`; ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '!', 0, -4, { size: 40 + 14 * pulse, color: `rgba(255,${200 - 120 * p},60,${0.6 + 0.4 * p})`, weight: '900', stroke: '#5a1a10', strokeW: 6 });
    ctx.restore();

    const remain = h.dur - h.t;                                                        // 隕石落下動畫（最後 0.45 秒）
    if (remain < 0.45) {
      const k = remain / 0.45;
      const y = h.y - 30 - k * 520, x = h.x + k * 140;
      ctx.save();
      for (let i = 4; i >= 1; i--) {                                                    // 尾焰
        ctx.beginPath(); ctx.arc(x + i * 16 * k * 0.9, y - i * 22, 30 - i * 4, 0, TAU);
        ctx.fillStyle = `rgba(255,${120 + i * 25},40,${0.32 - i * 0.05})`; ctx.fill();
      }
      const g = ctx.createRadialGradient(x, y, 6, x, y, 46);
      g.addColorStop(0, '#fff3c0'); g.addColorStop(0.45, '#ff9a3a'); g.addColorStop(1, '#a8321a');
      ctx.beginPath(); ctx.arc(x, y, 38, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#5a2a1a'; ctx.stroke();
      ctx.restore();
    }
  }
}

function drawBossBar(ctx, battle) {
  const boss = battle.enemies.find(e => e.def.boss && e.alive);
  if (!boss) return;                                                                  // Boss 死亡：血條消失
  const w = 560, h = 22, x = (W - w) / 2, y = 52;
  const ratio = boss.hp / boss.maxHp;
  roundRectPath(ctx, x - 14, y - 34, w + 28, h + 52, 14);
  ctx.fillStyle = 'rgba(30,14,40,0.78)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ff9a6f'; ctx.stroke();
  text(ctx, boss.def.name, x, y - 16, { size: 20, color: '#ffd9a8', weight: '900', align: 'left', stroke: '#2a1030', strokeW: 5 });
  const pct = Math.max(0, Math.ceil(ratio * 100));
  text(ctx, `HP ${Math.ceil(boss.hp)} / ${boss.maxHp}（${pct}%）`, x + w, y - 16, { size: 17, color: '#fff', weight: '800', align: 'right', stroke: '#2a1030', strokeW: 4 });
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#2a1030'; ctx.fill();
  if (ratio > 0) {
    ctx.save();
    roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 8);
    ctx.clip();
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ff5a3a'); g.addColorStop(1, '#ffb347');
    ctx.fillStyle = g; ctx.fillRect(x + 2, y + 2, (w - 4) * ratio, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 2, y + 2, (w - 4) * ratio, (h - 4) / 2.5);
    ctx.restore();
  }
  if (boss.meteor && boss.meteor.charging) {
    text(ctx, '隕石蓄力中！', W / 2, y + h + 14, { size: 14, color: '#ffb59a', weight: '800', stroke: '#2a1030', strokeW: 4 });
  }
}

/* ---------------- 手牌區（四張循環手牌） ---------------- */

function drawEnergyWidget(ctx, battle, assets) {
  const x = 40, y = 618, w = 316, h = 30, cells = battle.maxEnergy, gap = 4;
  const cw = (w - gap * (cells - 1)) / cells;
  if (!(assets && assets.drawAt(ctx, 'iconEnergy', x + 12, y - 22))) {
    ctx.beginPath(); circlePath(ctx, x + 12, y - 22, 11); paint(ctx, '#5fb8ff', '#fff', 2);
  }
  text(ctx, '能量', x + 34, y - 22, { size: 17, color: '#ffd86b', weight: '800', align: 'left' });
  text(ctx, `${battle.energyInt} / ${cells}`, x + w, y - 22, { size: 17, color: '#fff', weight: '800', align: 'right' });
  for (let i = 0; i < cells; i++) {
    const cx = x + i * (cw + gap);
    roundRectPath(ctx, cx, y, cw, h, 6);
    ctx.fillStyle = '#17133a'; ctx.fill();
    const fill = Math.max(0, Math.min(1, battle.energy - i));
    if (fill > 0) {
      roundRectPath(ctx, cx, y, cw * fill, h, 6);
      ctx.fillStyle = '#ffd86b'; ctx.fill();
    }
  }
  text(ctx, '每秒 +1 能量', x, y + h + 18, { size: 13, color: '#b9b3ec', align: 'left' });
}

function drawArmyWidget(ctx, battle, assets) {
  const x = 924, y = 618, w = 316, h = 30, cells = battle.armyCap, gap = 4;
  const cw = (w - gap * (cells - 1)) / cells;
  const used = battle.armyUsed;
  if (!(assets && assets.drawAt(ctx, 'iconArmy', x + 12, y - 22))) {
    ctx.beginPath(); circlePath(ctx, x + 12, y - 22, 11); paint(ctx, '#6fe0a8', '#fff', 2);
  }
  text(ctx, '兵力', x + 34, y - 22, { size: 17, color: '#6fe0a8', weight: '800', align: 'left' });
  text(ctx, `${used} / ${cells}`, x + w, y - 22, { size: 17, color: used >= cells ? '#ffb3b3' : '#fff', weight: '800', align: 'right' });
  for (let i = 0; i < cells; i++) {
    const cx = x + i * (cw + gap);
    roundRectPath(ctx, cx, y, cw, h, 6);
    ctx.fillStyle = i < used ? (used >= cells ? '#ff8a8a' : '#6fe0a8') : '#17133a';
    ctx.fill();
  }
  text(ctx, used >= cells ? '已達兵力上限' : '盾兵佔 2 格', x, y + h + 18, { size: 13, color: used >= cells ? '#ffb3b3' : '#b9b3ec', align: 'left' });
}

/** 卡牌底板：有 cardFrame 圖片就蓋上圖片框，否則用圓角矩形 */
function drawCardBase(ctx, r, usable, hover, deny, assets) {
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = deny ? '#6a3040' : usable ? (hover ? '#5a52a8' : '#4a4390') : '#2e2a5c';
  ctx.fill();
  if (!(assets && assets.has('cardFrame'))) {
    ctx.lineWidth = usable ? 4 : 2.5;
    ctx.strokeStyle = deny ? '#ff6f6f' : usable ? '#ffd86b' : 'rgba(255,216,107,0.4)';
    ctx.stroke();
  }
}

function drawCostGem(ctx, x, y, r, cost, affordable, assets) {
  if (assets && assets.has('iconEnergy')) assets.drawAt(ctx, 'iconEnergy', x, y, { width: r * 2.2, height: r * 2.2, alpha: affordable ? 1 : 0.55 });
  else { ctx.beginPath(); circlePath(ctx, x, y, r); paint(ctx, affordable ? '#5fb8ff' : '#7a7a9a', '#ffffff', 2.5); }
  text(ctx, String(cost), x, y + 1, { size: Math.round(r * 1.25), color: '#fff', weight: '800', stroke: '#2a2550', strokeW: 4 });
}

function drawHandCard(ctx, battle, view, assets, slot) {
  const st = battle.cardState(slot);
  if (!st) return;
  const { def, cd, enoughArmy, enoughEnergy, usable, atLimit, aliveCount } = st;
  const r = getCardRect(slot);
  const { x, y, w, h } = r;
  const cx = x + w / 2;
  const hover = view.hoverCard === slot;
  const deny = battle.cardDeny[slot] > 0;

  drawCardBase(ctx, r, usable, hover, deny, assets);

  // 角色圖片（沒有圖片就用幾何圖形）
  ctx.save();
  ctx.globalAlpha = usable ? 1 : 0.6;
  drawUnitPortrait(ctx, def, cx, y + 100, 0.62, battle.time, assets, 74);
  ctx.restore();

  if (assets && assets.has('cardFrame')) assets.drawAt(ctx, 'cardFrame', cx, y + h / 2, { width: w, height: h });

  // 名稱、兵力、快捷鍵、費用
  text(ctx, def.name, cx, y + h - 17, { size: 15, color: usable ? '#fff' : '#c9c5ee', weight: '800', stroke: '#2a2550', strokeW: 4 });
  if (def.capacity > 1) text(ctx, `兵力 ${def.capacity}`, x + 6, y + h - 4, { size: 11, color: '#ffd86b', weight: '800', align: 'left' });
  ctx.beginPath(); circlePath(ctx, x + w - 14, y + 14, 9); paint(ctx, 'rgba(255,255,255,0.85)', null);
  text(ctx, String(slot + 1), x + w - 14, y + 15, { size: 12, color: '#2a2550', weight: '800' });
  drawCostGem(ctx, x + 18, y + 20, 14, def.cost, enoughEnergy, assets);

  // 存活數 / 上限（例如 1/2）
  if (def.maxAlive !== undefined) text(ctx, `${aliveCount}/${def.maxAlive}`, x + w - 6, y + h - 4, { size: 11, color: atLimit ? '#ffb3b3' : '#b9b3ec', weight: '800', align: 'right' });

  // 不可使用狀態
  if (atLimit) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(20,16,50,0.55)';
    ctx.fill();
    ctx.restore();
    text(ctx, '該兵種已達', cx, y + h / 2 - 12, { size: 13, color: '#ffb3b3', weight: '800', stroke: '#2a2550', strokeW: 4 });
    text(ctx, '召喚上限', cx, y + h / 2 + 4, { size: 13, color: '#ffb3b3', weight: '800', stroke: '#2a2550', strokeW: 4 });
  } else if (cd > 0) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.clip();
    ctx.fillStyle = 'rgba(20,16,50,0.68)';
    ctx.fillRect(x, y, w, h * (cd / def.cooldown));
    ctx.restore();
    text(ctx, '冷卻中', cx, y + h / 2 - 14, { size: 15, color: '#fff', weight: '800', stroke: '#2a2550', strokeW: 5 });
    text(ctx, cd.toFixed(1) + ' 秒', cx, y + h / 2 + 10, { size: 18, color: '#fff', weight: '800', stroke: '#2a2550', strokeW: 5 });
  } else if (!enoughArmy || !enoughEnergy) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(20,16,50,0.5)';
    ctx.fill();
    ctx.restore();
    text(ctx, !enoughArmy ? '已達兵力上限' : '能量不足', cx, y + h / 2 - 6, { size: 13, color: '#ffb3b3', weight: '800', stroke: '#2a2550', strokeW: 4 });
  }
}

function drawNextCard(ctx, battle, assets) {
  const def = battle.nextDef;
  const r = getNextRect();
  text(ctx, '下一張', r.x + r.w / 2, r.y - 12, { size: 13, color: '#b9b3ec', weight: '800' });
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = '#2e2a5c'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,216,107,0.45)'; ctx.stroke();
  if (!def) return;
  ctx.save();
  ctx.globalAlpha = 0.85;
  drawUnitPortrait(ctx, def, r.x + r.w / 2, r.y + r.h - 28, 0.42, battle.time, assets, 50);
  ctx.restore();
  text(ctx, def.name, r.x + r.w / 2, r.y + r.h - 11, { size: 12, color: '#c9c5ee', weight: '800' });
  drawCostGem(ctx, r.x + 13, r.y + 14, 10, def.cost, true, assets);
}

function drawCardArea(ctx, battle, view, assets) {
  const g = ctx.createLinearGradient(0, L.CARD_PANEL_Y, 0, H);
  g.addColorStop(0, '#3a3470');
  g.addColorStop(1, '#2a2550');
  ctx.fillStyle = g;
  ctx.fillRect(0, L.CARD_PANEL_Y, W, H - L.CARD_PANEL_Y);
  ctx.fillStyle = '#6a5fd0';
  ctx.fillRect(0, L.CARD_PANEL_Y, W, 6);

  drawEnergyWidget(ctx, battle, assets);
  drawArmyWidget(ctx, battle, assets);
  drawNextCard(ctx, battle, assets);
  for (let i = 0; i < CONFIG.CARDS.COUNT; i++) drawHandCard(ctx, battle, view, assets, i);
}

/* ---------------- 波次橫幅 / 休息倒數 ---------------- */

function drawWaveOverlay(ctx, battle) {
  const wm = battle.waves;

  // 休息倒數（頂部置中）
  if (wm.phase === 'rest') {
    const label = `休息中　下一波 ${Math.ceil(wm.restLeft)} 秒後開始`;
    ctx.font = `800 22px ${CONFIG.FONT_FAMILY}`;
    const w = ctx.measureText(label).width + 44;
    roundRectPath(ctx, W / 2 - w / 2, 14, w, 40, 20);
    paint(ctx, 'rgba(42,37,80,0.85)', '#ffd86b', 3);
    text(ctx, label, W / 2, 35, { size: 22, color: '#fff3b0', weight: '800' });
  }

  // 「WAVE N」「第 N 波完成」橫幅（淡入淡出）
  const b = wm.banner;
  if (b) {
    const fadeIn = Math.min(1, b.t / 0.3);
    const fadeOut = Math.min(1, (b.dur - b.t) / 0.5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
    const rise = (1 - Math.min(1, b.t / 0.3)) * 16;
    text(ctx, b.text, W / 2, 170 + rise, { size: 72, color: '#fff3b0', weight: '900', stroke: '#2a2550', strokeW: 12 });
    text(ctx, b.sub, W / 2, 232 + rise, { size: 28, color: '#fff', weight: '800', stroke: '#2a2550', strokeW: 7 });
    ctx.restore();
  }
}


/* ---------------- Renderer ---------------- */

export class Renderer {
  constructor(canvas, assets = null) {
    if (!canvas) throw new Error('Renderer：找不到 canvas 元素');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Renderer：此瀏覽器不支援 Canvas 2D');

    this.canvas = canvas;
    this.assets = assets;
    this.ctx = ctx;
    this.scale = 1;

    this._onResize = () => this.resize();
    this.resize();

    if ('ResizeObserver' in window) {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(canvas);
    } else {
      window.addEventListener('resize', this._onResize);
    }
  }

  /** 依 CSS 顯示尺寸 × devicePixelRatio 設定 Canvas 像素尺寸，並換算邏輯座標縮放 */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(rect.width * dpr);
    const ph = Math.round((pw * H) / W);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.scale = pw / W;
  }

  render(battle, view = {}) {
    const ctx = this.ctx;
    const assets = this.assets;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 背景：有圖片用圖片，否則用幾何繪圖
    const bgCfg = ASSET_MAP.background || {};
    const hasBg = !!assets && assets.drawBackground(ctx, 'background', W, H);
    if (!hasBg) {
      drawSky(ctx, battle.time);
      drawGround(ctx);
    }
    if (!hasBg || bgCfg.keepZoneMarkers) drawZones(ctx);
    const hasEnemyCastle = !!assets && assets.has('enemyCastle');
    if (!hasBg || bgCfg.keepSpawnPortal) drawSpawnZone(ctx, battle.time, !hasEnemyCastle);
    if (hasEnemyCastle) {                       // 敵方主堡：純裝飾，底部中央對齊 assetMap 的 (x, y)
      const ec = assets.config('enemyCastle');
      assets.drawAt(ctx, 'enemyCastle', ec.x, ec.y, {});
    }

    drawCastle(ctx, battle.castle, battle.time, assets);
    drawBattleEntities(ctx, battle, assets);
    drawCardArea(ctx, battle, view, assets);
    drawBossBar(ctx, battle);
    drawWaveOverlay(ctx, battle);
  }
}
