import { TAU, roundRectPath, paint, text } from './drawUtils.js';

// Q版角色：全部用 Canvas 幾何圖形繪製，原點 = 腳底中心，向右為前方（敵人由外層水平翻轉）。

const OUT = '#4a3342';
const SKIN = '#ffdcb8';
const easeOut = k => 1 - (1 - k) * (1 - k);

function ellipse(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
}

function fillEllipse(ctx, cx, cy, rx, ry, color) {
  ellipse(ctx, cx, cy, rx, ry);
  ctx.fillStyle = color;
  ctx.fill();
}

function feet(ctx, s, color) {
  const sw = s.moving ? Math.sin(s.walk) * 5 : 0;
  const l1 = s.moving ? Math.max(0, Math.sin(s.walk)) * 3 : 0;
  const l2 = s.moving ? Math.max(0, -Math.sin(s.walk)) * 3 : 0;
  ellipse(ctx, -7 + sw, -4 - l1, 6, 4); paint(ctx, color, OUT, 3);
  ellipse(ctx, 7 - sw, -4 - l2, 6, 4); paint(ctx, color, OUT, 3);
}

function head(ctx, { y = -42, mouth = true, skin = SKIN } = {}) {
  ctx.beginPath(); ctx.arc(0, y, 17, 0, TAU); paint(ctx, skin, OUT, 3.5);
  fillEllipse(ctx, -3, y + 1, 2.8, 3.8, '#2e2230');
  fillEllipse(ctx, 9, y + 1, 2.8, 3.8, '#2e2230');
  fillEllipse(ctx, -2, y - 1, 1.2, 1.2, '#fff');
  fillEllipse(ctx, 10, y - 1, 1.2, 1.2, '#fff');
  fillEllipse(ctx, -8, y + 8, 4, 2.5, 'rgba(255,120,140,0.5)');
  fillEllipse(ctx, 14, y + 8, 4, 2.5, 'rgba(255,120,140,0.5)');
  if (mouth) {
    ctx.beginPath(); ctx.arc(3.5, y + 7, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.stroke();
  }
}

/* ---------- 弓箭手 ---------- */
function archer(ctx, s) {
  feet(ctx, s, '#7a5230');
  ctx.save();
  ctx.translate(0, -s.bob);

  ctx.save(); ctx.translate(-12, -22); ctx.rotate(-0.4);   // 箭袋
  roundRectPath(ctx, -5, -14, 10, 26, 3); paint(ctx, '#a06a3b', OUT, 3);
  ctx.strokeStyle = '#ff6f6f'; ctx.lineWidth = 2.5;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-3 + k * 3, -14); ctx.lineTo(-3 + k * 3, -21); ctx.stroke(); }
  ctx.restore();

  roundRectPath(ctx, -11, -29, 22, 25, 9); paint(ctx, '#5fbf5a', OUT, 3.5);
  ctx.fillStyle = '#8a5a3c'; ctx.fillRect(-10, -15, 20, 4);
  head(ctx);

  ctx.beginPath();                                        // 帽子
  ctx.moveTo(-18, -47); ctx.quadraticCurveTo(-14, -70, 6, -72); ctx.quadraticCurveTo(20, -66, 18, -47); ctx.closePath();
  paint(ctx, '#4fae52', OUT, 3.5);
  ellipse(ctx, 0, -47, 20, 5); paint(ctx, '#3d8f45', OUT, 3);
  ctx.save(); ctx.translate(11, -66); ctx.rotate(0.6);
  ellipse(ctx, 0, 0, 3, 9); paint(ctx, '#ff6f6f', OUT, 2);
  ctx.restore();

  // 弓：拉弦 → 放開
  const pull = s.t > 0 && s.t < 0.6 ? Math.sin((s.t / 0.6) * Math.PI / 2) : 0;
  const bx = 12, by = -28, R = 20;
  ctx.beginPath(); ctx.arc(bx, by, R, -1.15, 1.15);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#8a5a3c'; ctx.stroke();
  const ex = bx + Math.cos(1.15) * R;
  const ey = Math.sin(1.15) * R;
  ctx.beginPath(); ctx.moveTo(ex, by - ey); ctx.lineTo(ex - pull * 14, by); ctx.lineTo(ex, by + ey);
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#f5f5f5'; ctx.stroke();
  if (pull > 0.05) {
    const ax = ex - pull * 14;
    ctx.beginPath(); ctx.moveTo(ax, by); ctx.lineTo(ax + 26, by);
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a3c'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 26, by - 4); ctx.lineTo(ax + 33, by); ctx.lineTo(ax + 26, by + 4); ctx.closePath();
    paint(ctx, '#e8eef5', OUT, 1.5);
  }
  ctx.restore();
}

/* ---------- 劍士 ---------- */
function swordsman(ctx, s) {
  feet(ctx, s, '#5a4a63');
  ctx.save();
  ctx.translate(0, -s.bob);

  ellipse(ctx, -13, -20, 6, 9); paint(ctx, '#ffd86b', OUT, 3);   // 盾
  roundRectPath(ctx, -11, -29, 22, 25, 9); paint(ctx, '#4f86d9', OUT, 3.5);
  ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-10, -15, 20, 4);
  head(ctx);

  ctx.beginPath();                                        // 頭髮
  ctx.moveTo(-17, -44); ctx.quadraticCurveTo(-18, -62, 0, -61); ctx.quadraticCurveTo(18, -62, 17, -44);
  ctx.quadraticCurveTo(8, -52, -2, -50); ctx.quadraticCurveTo(-10, -49, -17, -44); ctx.closePath();
  paint(ctx, '#7a4a2a', OUT, 3);
  roundRectPath(ctx, -17.5, -52, 35, 5, 2); paint(ctx, '#e8575a', OUT, 2.5);   // 頭帶

  const ang = s.t > 0 ? -1.1 + 2.5 * easeOut(s.t) : 0.35;       // 揮劍
  ctx.save(); ctx.translate(14, -22); ctx.rotate(ang);
  roundRectPath(ctx, -3.5, -38, 7, 32, 2); paint(ctx, '#eef3fa', OUT, 2.5);
  roundRectPath(ctx, -9, -8, 18, 5, 2); paint(ctx, '#ffd86b', OUT, 2.5);
  roundRectPath(ctx, -2.5, -4, 5, 10, 2); paint(ctx, '#8a5a3c', OUT, 2);
  ctx.restore();
  ctx.restore();
}

/* ---------- 法師 ---------- */
function mage(ctx, s) {
  feet(ctx, s, '#5a3d8a');
  ctx.save();
  ctx.translate(0, -s.bob);

  ctx.beginPath(); ctx.moveTo(17, -2); ctx.lineTo(17, -58);          // 法杖
  ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#8a5a3c'; ctx.stroke();

  ctx.beginPath(); ctx.moveTo(-10, -29); ctx.lineTo(10, -29); ctx.lineTo(16, -4); ctx.lineTo(-16, -4); ctx.closePath();
  paint(ctx, '#9a63e8', OUT, 3.5);
  fillEllipse(ctx, 0, -16, 3.5, 3.5, '#ffd86b');
  head(ctx);

  ctx.beginPath();                                         // 尖帽
  ctx.moveTo(-14, -49); ctx.quadraticCurveTo(-6, -70, 10, -90); ctx.quadraticCurveTo(14, -70, 14, -49); ctx.closePath();
  paint(ctx, '#6f3fc4', OUT, 3.5);
  ellipse(ctx, 0, -49, 23, 6); paint(ctx, '#5a30a8', OUT, 3);
  fillEllipse(ctx, 0, -57, 3, 3, '#ffd86b');

  const glow = s.t > 0 ? Math.sin(Math.PI * Math.min(1, s.t)) : 0;  // 施法發光
  fillEllipse(ctx, 17, -62, 14 + glow * 12, 14 + glow * 12, `rgba(127,240,255,${0.25 + glow * 0.3})`);
  ctx.beginPath(); ctx.arc(17, -62, 6 + glow * 3, 0, TAU); paint(ctx, '#7ff0ff', OUT, 2.5);
  ctx.restore();
}

/* ---------- 斧頭師傅 ---------- */
function axeman(ctx, s) {
  feet(ctx, s, '#6b4a2f');
  ctx.save();
  ctx.translate(0, -s.bob);

  roundRectPath(ctx, -12, -29, 24, 25, 9); paint(ctx, '#e5883a', OUT, 3.5);
  ctx.fillStyle = '#8a4a2a'; ctx.fillRect(-3, -28, 6, 22);
  head(ctx, { mouth: false });

  ctx.beginPath();                                         // 亂髮
  ctx.moveTo(-18, -44); ctx.quadraticCurveTo(-20, -64, -4, -62); ctx.quadraticCurveTo(0, -68, 6, -62);
  ctx.quadraticCurveTo(20, -64, 18, -44); ctx.quadraticCurveTo(8, -53, -2, -51); ctx.quadraticCurveTo(-10, -50, -18, -44); ctx.closePath();
  paint(ctx, '#9a5a2e', OUT, 3);
  ctx.beginPath();                                         // 鬍子
  ctx.moveTo(-15, -38); ctx.quadraticCurveTo(0, -22, 15, -38); ctx.quadraticCurveTo(8, -42, 0, -41); ctx.quadraticCurveTo(-8, -42, -15, -38); ctx.closePath();
  paint(ctx, '#9a5a2e', OUT, 3);

  const ang = s.t > 0 ? -1.5 + 2.7 * easeOut(s.t) : 0.3;        // 揮斧
  ctx.save(); ctx.translate(14, -20); ctx.rotate(ang);
  roundRectPath(ctx, -2.5, -40, 5, 46, 2); paint(ctx, '#a8703f', OUT, 2.5);
  ctx.beginPath();
  ctx.moveTo(2, -40); ctx.quadraticCurveTo(10, -48, 24, -44); ctx.quadraticCurveTo(30, -32, 24, -20); ctx.quadraticCurveTo(10, -18, 2, -26); ctx.closePath();
  paint(ctx, '#cfd6e0', OUT, 3);
  ctx.restore();
  ctx.restore();
}

/* ---------- 史萊姆（敵人） ---------- */
function slime(ctx, s, time) {
  const sq = 1 + 0.07 * Math.sin(time * 5 + s.id);
  const hop = s.moving ? Math.abs(Math.sin(s.walk)) * 7 : 0;
  ctx.save();
  ctx.translate(0, -hop);

  ctx.beginPath();
  ctx.moveTo(-22, -2);
  ctx.bezierCurveTo(-24, -34 * sq, -10, -40 * sq, 0, -40 * sq);
  ctx.bezierCurveTo(10, -40 * sq, 24, -34 * sq, 22, -2);
  ctx.closePath();
  paint(ctx, '#b86bd8', '#5a2a78', 4);
  fillEllipse(ctx, -9, -30, 5, 3, 'rgba(255,255,255,0.5)');

  ellipse(ctx, -7, -20, 5, 6); paint(ctx, '#fff', OUT, 2);
  ellipse(ctx, 8, -20, 5, 6); paint(ctx, '#fff', OUT, 2);
  fillEllipse(ctx, -5, -19, 2.6, 3, '#2e2230');
  fillEllipse(ctx, 10, -19, 2.6, 3, '#2e2230');
  ctx.strokeStyle = '#3a1850'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-13, -30); ctx.lineTo(-3, -26); ctx.moveTo(14, -30); ctx.lineTo(4, -26); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-3, -6); ctx.lineTo(0, -10); ctx.lineTo(3, -6); ctx.lineTo(6, -10); ctx.stroke();
  ctx.restore();
}

/* ---------- 盾兵 ---------- */
function shield(ctx, s) {
  feet(ctx, s, '#4a5568');
  ctx.save();
  ctx.translate(0, -s.bob);

  roundRectPath(ctx, -13, -30, 26, 27, 9); paint(ctx, '#8fa3bf', OUT, 3.5);
  ctx.fillStyle = '#5f7391'; ctx.fillRect(-12, -15, 24, 4);
  head(ctx);

  ctx.beginPath();                                         // 頭盔
  ctx.moveTo(-18, -43); ctx.quadraticCurveTo(-19, -65, 0, -65); ctx.quadraticCurveTo(19, -65, 18, -43);
  ctx.quadraticCurveTo(8, -50, -2, -48); ctx.quadraticCurveTo(-10, -47, -18, -43); ctx.closePath();
  paint(ctx, '#aab8cc', OUT, 3.5);
  ellipse(ctx, -2, -67, 4, 7); paint(ctx, '#e8575a', OUT, 2.5);

  const bash = s.t > 0 ? Math.sin(Math.PI * s.t) * 7 : 0;      // 盾擊
  roundRectPath(ctx, 17 + bash, -54, 19, 48, 9); paint(ctx, '#5b7fd1', OUT, 3.5);
  ctx.beginPath(); ctx.arc(26.5 + bash, -30, 5, 0, TAU); paint(ctx, '#ffd86b', OUT, 2);
  ctx.restore();
}

/* ---------- 治療師 ---------- */
function healer(ctx, s) {
  feet(ctx, s, '#d89bb0');
  ctx.save();
  ctx.translate(0, -s.bob);

  ctx.beginPath(); ctx.moveTo(17, -2); ctx.lineTo(17, -58);
  ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#c9a063'; ctx.stroke();

  ctx.beginPath(); ctx.moveTo(-10, -29); ctx.lineTo(10, -29); ctx.lineTo(16, -4); ctx.lineTo(-16, -4); ctx.closePath();
  paint(ctx, '#ffffff', OUT, 3.5);
  ctx.beginPath(); ctx.moveTo(-5, -20); ctx.lineTo(0, -12); ctx.lineTo(5, -20);       // 胸前愛心
  ctx.lineWidth = 0; ctx.fillStyle = '#ff6f8e'; ctx.fill();
  fillEllipse(ctx, -2.5, -21, 3.2, 3.2, '#ff6f8e'); fillEllipse(ctx, 2.5, -21, 3.2, 3.2, '#ff6f8e');
  head(ctx);

  ellipse(ctx, -16, -39, 5, 9); paint(ctx, '#ff9ec4', OUT, 2.5);                      // 粉色頭髮
  ellipse(ctx, 16, -39, 5, 9); paint(ctx, '#ff9ec4', OUT, 2.5);
  ctx.beginPath();
  ctx.moveTo(-17, -44); ctx.quadraticCurveTo(-18, -62, 0, -61); ctx.quadraticCurveTo(18, -62, 17, -44);
  ctx.quadraticCurveTo(8, -51, -2, -49); ctx.quadraticCurveTo(-10, -49, -17, -44); ctx.closePath();
  paint(ctx, '#ff9ec4', OUT, 3);
  roundRectPath(ctx, -9, -69, 18, 11, 3); paint(ctx, '#ffffff', OUT, 2.5);              // 護士帽
  ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -63.5); ctx.lineTo(4, -63.5); ctx.moveTo(0, -67.5); ctx.lineTo(0, -59.5); ctx.stroke();

  const glow = s.t > 0 ? Math.sin(Math.PI * Math.min(1, s.t)) : 0;                    // 施法發光
  fillEllipse(ctx, 17, -62, 13 + glow * 12, 13 + glow * 12, `rgba(141,255,154,${0.25 + glow * 0.35})`);
  ctx.beginPath(); ctx.arc(17, -62, 6 + glow * 3, 0, TAU); paint(ctx, '#8dff9a', OUT, 2.5);
  ctx.restore();
}

/* ---------- 哥布林（敵人） ---------- */
function goblin(ctx, s) {
  feet(ctx, s, '#5a7a3a');
  ctx.save();
  ctx.translate(0, -s.bob);

  roundRectPath(ctx, -10, -27, 20, 23, 8); paint(ctx, '#a8703f', OUT, 3.5);
  head(ctx, { skin: '#8bd45a' });
  ctx.beginPath(); ctx.moveTo(-15, -47); ctx.lineTo(-31, -56); ctx.lineTo(-15, -37); ctx.closePath(); paint(ctx, '#8bd45a', OUT, 3);   // 尖耳
  ctx.beginPath(); ctx.moveTo(15, -47); ctx.lineTo(31, -56); ctx.lineTo(15, -37); ctx.closePath(); paint(ctx, '#8bd45a', OUT, 3);
  ctx.strokeStyle = '#2e2230'; ctx.lineWidth = 3; ctx.lineCap = 'round';                                                        // 壞表情眉毛
  ctx.beginPath(); ctx.moveTo(-8, -49); ctx.lineTo(-1, -45); ctx.moveTo(14, -49); ctx.lineTo(7, -45); ctx.stroke();

  const ang = s.t > 0 ? -0.8 + 2.0 * easeOut(s.t) : 0.6;       // 小刀
  ctx.save(); ctx.translate(13, -18); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(0, -24); ctx.lineTo(3, 0); ctx.closePath(); paint(ctx, '#e8eef5', OUT, 2.5);
  roundRectPath(ctx, -5, 0, 10, 4, 1.5); paint(ctx, '#8a5a3c', OUT, 2);
  ctx.restore();
  ctx.restore();
}

/* ---------- 重甲獸（敵人） ---------- */
function brute(ctx, s) {
  feet(ctx, s, '#4a4458');
  ctx.save();
  ctx.translate(0, -s.bob);

  roundRectPath(ctx, -16, -34, 32, 31, 10); paint(ctx, '#6b7280', OUT, 4);
  ctx.fillStyle = '#3b3f4a'; ctx.fillRect(-15, -16, 30, 5);
  ctx.beginPath(); circlePathLocal(ctx, -16, -30, 7); circlePathLocal(ctx, 16, -30, 7); paint(ctx, '#9aa0ad', OUT, 3);   // 肩甲
  head(ctx, { y: -48, skin: '#c98a6b', mouth: false });

  ctx.beginPath();                                           // 犄角頭盔
  ctx.moveTo(-18, -50); ctx.quadraticCurveTo(-18, -71, 0, -71); ctx.quadraticCurveTo(18, -71, 18, -50);
  ctx.quadraticCurveTo(8, -57, -2, -55); ctx.quadraticCurveTo(-10, -55, -18, -50); ctx.closePath();
  paint(ctx, '#9aa0ad', OUT, 3.5);
  ctx.beginPath(); ctx.moveTo(-15, -64); ctx.lineTo(-26, -82); ctx.lineTo(-8, -69); ctx.closePath(); paint(ctx, '#f2e6c8', OUT, 3);
  ctx.beginPath(); ctx.moveTo(15, -64); ctx.lineTo(26, -82); ctx.lineTo(8, -69); ctx.closePath(); paint(ctx, '#f2e6c8', OUT, 3);
  ctx.strokeStyle = '#2e2230'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, -52); ctx.lineTo(-1, -48); ctx.moveTo(15, -52); ctx.lineTo(7, -48); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, -39); ctx.lineTo(10, -39); ctx.stroke();                                             // 緊閉的嘴

  const ang = s.t > 0 ? -1.5 + 2.8 * easeOut(s.t) : 0.35;     // 揮棍
  ctx.save(); ctx.translate(18, -24); ctx.rotate(ang);
  roundRectPath(ctx, -4, -46, 8, 52, 3); paint(ctx, '#a8703f', OUT, 3);
  ellipse(ctx, 0, -50, 10, 14); paint(ctx, '#8a5a3c', OUT, 3);
  fillEllipse(ctx, -7, -52, 2.5, 2.5, '#cfd6e0'); fillEllipse(ctx, 7, -52, 2.5, 2.5, '#cfd6e0'); fillEllipse(ctx, 0, -62, 2.5, 2.5, '#cfd6e0');
  ctx.restore();
  ctx.restore();
}

function circlePathLocal(ctx, cx, cy, r) { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, TAU); }

/* ---------- 敵方射手 ---------- */
function enemyArcher(ctx, s) {
  feet(ctx, s, '#4a3a5a');
  ctx.save();
  ctx.translate(0, -s.bob);

  roundRectPath(ctx, -11, -29, 22, 25, 9); paint(ctx, '#7a3fa0', OUT, 3.5);
  ctx.fillStyle = '#3a1850'; ctx.fillRect(-10, -15, 20, 4);
  head(ctx, { skin: '#d9b3e8' });
  ctx.beginPath();                                           // 兜帽
  ctx.moveTo(-19, -42); ctx.quadraticCurveTo(-20, -66, 6, -76); ctx.quadraticCurveTo(22, -62, 19, -42);
  ctx.quadraticCurveTo(8, -52, -2, -50); ctx.quadraticCurveTo(-10, -50, -19, -42); ctx.closePath();
  paint(ctx, '#5a2a78', OUT, 3.5);
  ctx.strokeStyle = '#2e2230'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -48) ; ctx.lineTo(-1, -44); ctx.moveTo(14, -48); ctx.lineTo(7, -44); ctx.stroke();

  const pull = s.t > 0 && s.t < 0.6 ? Math.sin((s.t / 0.6) * Math.PI / 2) : 0;
  const bx = 12, by = -28, R = 20;
  ctx.beginPath(); ctx.arc(bx, by, R, -1.15, 1.15);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#3a1850'; ctx.stroke();
  const ex = bx + Math.cos(1.15) * R;
  const ey = Math.sin(1.15) * R;
  ctx.beginPath(); ctx.moveTo(ex, by - ey); ctx.lineTo(ex - pull * 14, by); ctx.lineTo(ex, by + ey);
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#f5f5f5'; ctx.stroke();
  if (pull > 0.05) {
    const ax = ex - pull * 14;
    ctx.beginPath(); ctx.moveTo(ax, by); ctx.lineTo(ax + 26, by);
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a3c'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 26, by - 4); ctx.lineTo(ax + 33, by); ctx.lineTo(ax + 26, by + 4); ctx.closePath();
    paint(ctx, '#e8eef5', OUT, 1.5);
  }
  ctx.restore();
}

/* ---------- 破陣射手（敵人，專打後排） ---------- */
function breaker(ctx, s) {
  feet(ctx, s, '#3a2a4a');
  ctx.save();
  ctx.translate(0, -s.bob);

  ctx.beginPath(); ctx.moveTo(-12, -29); ctx.lineTo(12, -29); ctx.lineTo(17, -4); ctx.lineTo(-17, -4); ctx.closePath();
  paint(ctx, '#6a3a8a', OUT, 3.5);
  roundRectPath(ctx, -14, -18, 28, 5, 2); paint(ctx, '#ffb347', OUT, 2);          // 腰帶
  head(ctx, { skin: '#e3c4ee' });
  ctx.beginPath();                                                                  // 兜帽
  ctx.moveTo(-19, -42); ctx.quadraticCurveTo(-21, -70, 0, -70); ctx.quadraticCurveTo(21, -70, 19, -42);
  ctx.quadraticCurveTo(10, -51, 0, -50); ctx.quadraticCurveTo(-10, -51, -19, -42); ctx.closePath();
  paint(ctx, '#4a2a6a', OUT, 3.5);
  fillEllipse(ctx, 3, -42, 2.2, 3, '#ff5a5a');                                      // 發紅光的眼睛

  const pull = s.t > 0 && s.t < 0.6 ? Math.sin((s.t / 0.6) * Math.PI / 2) : 0;     // 長弓（比一般弓箭手更長）
  const bx = 13, by = -30, R = 30;
  ctx.beginPath(); ctx.arc(bx, by, R, -1.15, 1.15);
  ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#3a2a2a'; ctx.stroke();
  const ex = bx + Math.cos(1.15) * R, ey = Math.sin(1.15) * R;
  ctx.beginPath(); ctx.moveTo(ex, by - ey); ctx.lineTo(ex - pull * 16, by); ctx.lineTo(ex, by + ey);
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#f5f5f5'; ctx.stroke();
  if (pull > 0.05) {
    const ax = ex - pull * 16;
    ctx.beginPath(); ctx.moveTo(ax, by); ctx.lineTo(ax + 34, by);
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a3a9a'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 34, by - 4); ctx.lineTo(ax + 42, by); ctx.lineTo(ax + 34, by + 4); ctx.closePath();
    paint(ctx, '#e6b8ff', OUT, 1.5);
  }
  ctx.restore();
}

/* ---------- Boss：隕石召喚者 ---------- */
function meteorBoss(ctx, s, time) {
  const c = s.charge || 0;                       // 蓄力進度 0~1
  feet(ctx, s, '#4a2a3a');
  ctx.save();
  ctx.translate(0, -s.bob);

  ctx.beginPath(); ctx.moveTo(-14, -30); ctx.lineTo(14, -30); ctx.lineTo(25, -4); ctx.lineTo(-25, -4); ctx.closePath();
  paint(ctx, '#7a2a4a', OUT, 4);
  ctx.fillStyle = '#ff8a3a'; ctx.fillRect(-23, -10, 46, 5);
  roundRectPath(ctx, -8, -29, 16, 10, 4); paint(ctx, '#ffb347', OUT, 2.5);          // 領口寶石帶

  // 雙臂：蓄力時高舉
  const armUp = c > 0 ? 1 : 0.15 * Math.sin(time * 2);
  ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#7a2a4a';
  ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-22, -26 - 20 * armUp); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(22, -26 - 20 * armUp); ctx.stroke();

  head(ctx, { mouth: false, skin: '#ffd0a8' });
  fillEllipse(ctx, -3, -41, 3.4, 4.4, c > 0 ? '#ffe066' : '#ff6a3a');               // 發光的眼睛
  fillEllipse(ctx, 9, -41, 3.4, 4.4, c > 0 ? '#ffe066' : '#ff6a3a');
  ctx.beginPath(); ctx.moveTo(-8, -33); ctx.lineTo(0, -31); ctx.lineTo(8, -33);        // 凶惡的嘴
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  for (const sx of [-1, 1]) {                                                          // 角
    ctx.beginPath();
    ctx.moveTo(sx * 13, -56); ctx.quadraticCurveTo(sx * 27, -62, sx * 22, -80); ctx.quadraticCurveTo(sx * 15, -68, sx * 7, -58); ctx.closePath();
    paint(ctx, '#f2e6c9', OUT, 3);
  }
  ctx.beginPath();                                                                      // 火焰頭髮
  ctx.moveTo(-10, -57); ctx.quadraticCurveTo(-8, -72, 0, -68); ctx.quadraticCurveTo(4, -80, 8, -66); ctx.quadraticCurveTo(12, -62, 10, -57); ctx.closePath();
  paint(ctx, '#ff8a3a', OUT, 3);

  // 頭頂的隕石：蓄力時變大、變亮，周圍有碎石旋轉
  const r = 11 + 15 * c, oy = -92 - 16 * c;
  const g = ctx.createRadialGradient(0, oy, 2, 0, oy, r * 1.8);
  g.addColorStop(0, `rgba(255,240,170,${0.5 + 0.5 * c})`);
  g.addColorStop(0.5, `rgba(255,120,40,${0.35 + 0.4 * c})`);
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, oy, r * 1.8, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0, oy, r, 0, TAU); paint(ctx, '#7a4a3a', OUT, 3.5);
  fillEllipse(ctx, -r * 0.3, oy - r * 0.2, r * 0.25, r * 0.2, '#ff9a4a');
  fillEllipse(ctx, r * 0.35, oy + r * 0.25, r * 0.2, r * 0.16, '#5a3a2a');
  for (let i = 0; i < 3; i++) {
    const a = time * (1.5 + c * 3) + (i / 3) * TAU;
    fillEllipse(ctx, Math.cos(a) * (r + 12), oy + Math.sin(a) * (r * 0.5 + 6), 4, 3.4, '#8a5a4a');
  }
  ctx.restore();
}

const SPRITES = { archer, swordsman, mage, axeman, shield, healer, slime, goblin, brute, enemyArcher, breaker, meteorBoss };

/* ---------- 對外 API ---------- */

export function drawFighter(ctx, f, time, assets = null) {
  const def = f.def;
  const sc = def.scale ?? 1;
  const useImg = !!(assets && assets.has(def.id));
  const cfg = useImg ? assets.config(def.id) : null;
  const pop = Math.min(1, f.age / 0.25);                   // 出場放大
  const melee = def.attackType === 'melee' || def.attackType === 'cleave';
  const lunge = melee && f.attackProgress > 0 ? Math.sin(Math.PI * f.attackProgress) * 9 * f.dir : 0;
  const shake = f.flash > 0 ? Math.sin(f.age * 90) * 2 : 0;
  const kbk = f.knockProgress;                                    // 擊退進度（0 = 沒有擊退）
  const kbLift = f.kb ? Math.sin(Math.PI * kbk) * 14 : 0;         // 被擊飛：離地 + 後仰
  const kbTilt = f.kb ? -0.5 * f.dir * Math.sin(Math.PI * Math.min(1, kbk * 1.15)) : 0;
  const bob = f.moving && !f.kb ? Math.abs(Math.sin(f.walkPhase)) * 3 : Math.sin(time * 3 + f.id) * 0.8 + 0.8;

  // 盾兵嘲諷中：地面上顯示 180px 範圍的紅色虛線圈
  if (f.tauntUntil > time) {
    const r = def.skill.radius, a = 0.35 + 0.15 * Math.sin(time * 8);
    ctx.save();
    ctx.translate(f.x, f.y + 4);
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.3, 0, 0, TAU);
    ctx.fillStyle = `rgba(255,90,60,${a * 0.25})`; ctx.fill();
    ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,120,80,${a + 0.3})`; ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(f.x + lunge + shake, f.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 2, 18 * sc, 6 * sc, 0, 0, TAU); ctx.fill();
  if (f.kb) { ctx.translate(0, -kbLift); ctx.rotate(kbTilt); }

  const popK = 0.55 + 0.45 * pop;
  if (useImg) {
    // 圖片：等比例縮放，站在腳底；用傾斜表現攻擊動作
    ctx.scale(popK, popK);
    const tilt = f.attackProgress > 0 ? Math.sin(Math.PI * f.attackProgress) * 0.14 * f.dir : 0;
    assets.drawCharacter(ctx, def.id, {
      flip: assets.needsFlip(def.id, f.dir === 1),
      bob: f.moving ? bob : bob * 0.5,
      tilt,
      flash: f.flash > 0 ? (f.flash / 0.18) * 0.6 : 0
    });
  } else {
    const k = popK * sc;
    ctx.scale(f.dir * k, k);
    const st = { bob, t: f.attackProgress, moving: f.moving && !f.kb, walk: f.walkPhase, id: f.id, charge: f.castProgress };
    SPRITES[def.id](ctx, st, time);

    if (f.flash > 0) {
      const cy = (def.hpBarY / sc) * 0.45;
      fillEllipse(ctx, 0, cy, 20, -cy, `rgba(255,255,255,${(f.flash / 0.18) * 0.5})`);
    }
  }
  ctx.restore();

  // 血條高度：圖片模式依「縮放後的圖片高度」自動往上放（可用 assetMap 的 hpBarY 覆寫）
  if (f.tauntUntil > time) text(ctx, '!', f.x, f.y + def.hpBarY - 26, { size: 22, color: '#ff7a5a', weight: '900', stroke: '#2a2550', strokeW: 5 });
  let barY = def.hpBarY;
  if (useImg) barY = cfg.hpBarY ?? -(assets.measure(def.id).dh + 14) + (cfg.offsetY ?? 0);
  drawHpBar(ctx, f.x, f.y + barY, f.hp / f.maxHp, f.team === 'player' ? '#6fe06f' : '#ff6f6f');
  text(ctx, String(Math.ceil(f.hp)), f.x, f.y + barY - 8, { size: 11, color: '#fff', stroke: '#2a2550', strokeW: 3 });
}

function drawHpBar(ctx, cx, y, ratio, color) {
  const w = 46, h = 8;
  roundRectPath(ctx, cx - w / 2, y, w, h, 4);
  paint(ctx, '#2a2550', '#ffffff', 2);
  if (ratio > 0) {
    roundRectPath(ctx, cx - w / 2 + 1.5, y + 1.5, (w - 3) * ratio, h - 3, 2.5);
    ctx.fillStyle = color; ctx.fill();
  }
}

/** 卡牌上的角色頭像（靜止、面向右）。有圖片就用圖片，否則用幾何圖形 */
export function drawUnitPortrait(ctx, def, x, y, scale, time, assets = null, maxHeight = 78) {
  ctx.save();
  ctx.translate(x, y);
  if (assets && assets.has(def.id)) {
    assets.drawCharacter(ctx, def.id, { flip: assets.needsFlip(def.id, true), maxHeight });
    ctx.restore();
    return;
  }
  const k = scale * (def.scale ?? 1);
  ctx.scale(k, k);
  SPRITES[def.id](ctx, { bob: Math.sin(time * 3) * 0.8 + 0.8, t: 0, moving: false, walk: 0, id: 0 }, time);
  ctx.restore();
}
