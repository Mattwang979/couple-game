// 角色繪圖（像素版）：漁夫用骨架擺姿勢、再用方塊像素畫出來；魚用圖庫的逐格圖。
// 這裡的座標全部是「遊戲像素」，不是 CSS 像素。

import { PALETTE, pix, headCanvas, iconCanvas } from './pixels.js';

const SKIN = PALETTE.s;
const PANTS = '#3f5b9c';
const PANTS_DARK = '#2c3f73';
const BOOT = PALETTE.N;
const INK = PALETTE.k;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const R = Math.round;

// ---------- 像素畫筆 ----------

// 逐格走直線，每一點蓋一個 size×size 的方塊
export function pxLine(g, x0, y0, x1, y1, size, color) {
  g.fillStyle = color;
  x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1);
  const o = Math.floor(size / 2);
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) g.fillRect(R(lerp(x0, x1, i / n)) - o, R(lerp(y0, y1, i / n)) - o, size, size);
}

// 二次曲線（釣竿、魚線）
export function pxCurve(g, a, c, b, size, color) {
  g.fillStyle = color;
  const o = Math.floor(size / 2);
  const n = Math.max(8, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.2));
  let lx;
  let ly;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = R(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0]) - o;
    const y = R(u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]) - o;
    if (x === lx && y === ly) continue;
    lx = x;
    ly = y;
    g.fillRect(x, y, size, size);
  }
}

// 用點排成的圓 / 橢圓；gap 越大點越疏
export function pxRing(g, x, y, rx, ry, color, { size = 1, gap = 1, from = 0, to = Math.PI * 2, spin = 0 } = {}) {
  g.fillStyle = color;
  const n = Math.max(8, R((to - from) * Math.max(rx, ry) / (size * gap)));
  for (let i = 0; i < n; i++) {
    const a = from + ((i + spin) / n) * (to - from);
    g.fillRect(R(x + Math.cos(a) * rx), R(y + Math.sin(a) * ry), size, size);
  }
}

// ---------- 漁夫 ----------

// 姿勢參數：lean 身體後仰（弧度，正 = 往後仰）、crouch 蹲低 0~1、bounce 上下彈跳、
// rodAngle 釣竿基本角度、arms 'grip' | 'up' | 'down'、shake 發抖、sit 跌坐 0~1、crank 捲線器相位
export function fisherPose(s) {
  const p = { lean: 0, crouch: 0.1, bounce: 0, rodAngle: -0.85, arms: 'grip', shake: 0, sit: 0, crank: null, mood: null };
  // 一秒 12 格，動作才有逐格動畫的感覺
  const t = Math.floor(s.now * 12) / 12;
  switch (s.state) {
    case 'cast': {
      // 先往後蓄力，再往前甩
      const k = clamp01(s.t / 0.5);
      const back = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6;
      p.lean = 0.3 * back - 0.2 * (1 - back) * (k > 0.4 ? 1 : 0);
      p.rodAngle = lerp(-0.85, -2.3, back) + (k > 0.4 ? 0.4 * (1 - back) : 0);
      p.crouch = 0.25;
      break;
    }
    case 'yank':
      p.lean = 0.4 * (1 - clamp01(s.t / 0.35));
      p.rodAngle = -1.55;
      p.crouch = 0.35;
      break;
    case 'hooked':
      p.lean = 0.45 + Math.sin(t * 30) * 0.05;
      p.rodAngle = -1.2;
      p.crouch = 0.6;
      p.shake = 1;
      p.mood = 'excited';
      break;
    case 'fight': {
      const r = s.ratio;
      p.lean = 0.14 + r * 0.38;
      p.crouch = 0.75;
      p.rodAngle = -0.9;
      p.shake = r > 0.75 ? 1 : 0;
      p.crank = s.reeling ? t * 18 : null;
      p.mood = r > 0.85 ? 'danger' : r > 0.65 ? 'sweat' : null;
      // 對魚衝刺的反應：擋下時往後猛拉，被拖走時往前踉蹌
      if (s.react && s.react.t < 0.5) {
        const k = 1 - s.react.t / 0.5;
        if (s.react.kind === 'brace') {
          p.lean += 0.3 * k;
          p.crouch = 0.9;
          p.mood = 'excited';
        } else if (s.react.kind === 'stumble') {
          p.lean -= 0.5 * k;
          p.shake = 2;
          p.mood = 'sweat';
        }
      }
      break;
    }
    case 'win':
      p.bounce = Math.abs(Math.sin(s.t * 7)) * 7 * Math.max(0, 1 - s.t / 2.5);
      p.arms = 'up';
      p.rodAngle = -1.5;
      p.lean = -0.05;
      p.mood = 'happy';
      break;
    case 'lose':
      p.sit = clamp01(s.t / 0.3);
      p.lean = 0.45 * p.sit;
      p.rodAngle = -0.3;
      p.arms = 'down';
      p.mood = 'cry';
      break;
    case 'slump':
      p.lean = -0.3;
      p.crouch = 0.3;
      p.rodAngle = -0.2;
      p.arms = 'down';
      p.mood = 'sad';
      break;
    default:
      // 等待：呼吸起伏
      p.bounce = Math.sin(t * 3) > 0.2 ? 1 : 0;
  }
  return p;
}

const FACE = { happy: 'happy', danger: 'strain', sweat: 'strain', cry: 'blink', sad: 'blink' };

const BOX_W = 96;
const BOX_H = 84;
const OX = 44; // 腳底中心在小畫布裡的位置
const OY = 74;
let bodyLayer = null;
let inkLayer = null;

function layer() {
  const c = document.createElement('canvas');
  c.width = BOX_W;
  c.height = BOX_H;
  return c;
}

// 畫漁夫，(x, footY) 是雙腳中心。回傳握竿和頭的位置。
export function drawFisherman(ctx, look, pose, x, footY, now) {
  if (!bodyLayer) {
    bodyLayer = layer();
    inkLayer = layer();
  }
  const g = bodyLayer.getContext('2d');
  g.clearRect(0, 0, BOX_W, BOX_H);

  const jx = pose.shake ? R((Math.random() - 0.5) * 2 * pose.shake) : 0;
  const legLen = 12;
  let hipY = OY - legLen * (1 - pose.crouch * 0.4) - pose.bounce;
  if (pose.sit) hipY = lerp(hipY, OY - 4, pose.sit);
  const hipX = OX + jx;
  const torso = 12;
  const nx = hipX - Math.sin(pose.lean) * torso;
  const ny = hipY - Math.cos(pose.lean) * torso;

  // 腳
  const spread = 4 + pose.crouch * 5;
  const lift = pose.bounce;
  const feet = [[OX - spread + 6 * pose.sit, OY - lift], [OX + spread + 9 * pose.sit, OY - lift - 2 * pose.sit]];
  feet.forEach(([fx, fy], i) => {
    const out = (i ? 1 : -1) * (1 + pose.crouch * 4);
    const kx = (hipX + fx) / 2 + out;
    const ky = (hipY + fy) / 2 - 3 * pose.sit;
    const color = i ? PANTS : PANTS_DARK;
    pxLine(g, hipX + (i ? 2 : -2), hipY, kx, ky, 4, color);
    pxLine(g, kx, ky, fx, fy - 2, 4, color);
    g.fillStyle = BOOT;
    g.fillRect(R(fx) - 2, R(fy) - 3, 6, 3);
  });

  // 手：握竿位置在胸前
  const sx = nx + 1;
  const sy = ny + 3;
  let grip;
  let hand2;
  if (pose.arms === 'up') {
    grip = [sx + 7, sy - 13];
    hand2 = [sx - 10, sy - 12];
  } else if (pose.arms === 'down') {
    grip = [sx + 8, sy + 8];
    hand2 = [sx - 6, sy + 9];
  } else {
    grip = [hipX + 9 - Math.sin(pose.lean) * 6, hipY - 6];
    hand2 = pose.crank !== null
      ? [grip[0] + 3 + Math.cos(pose.crank) * 2.5, grip[1] + 3 + Math.sin(pose.crank) * 2.5]
      : [grip[0] - 3, grip[1] + 3];
  }
  const arm = (hand, color) => {
    const ex = (sx + hand[0]) / 2 - 2;
    const ey = pose.arms === 'up' ? (sy + hand[1]) / 2 : Math.max(sy, hand[1]) + 1;
    pxLine(g, sx, sy, ex, ey, 4, color);
    pxLine(g, ex, ey, hand[0], hand[1], 4, color);
    g.fillStyle = SKIN;
    g.fillRect(R(hand[0]) - 1, R(hand[1]) - 1, 4, 4);
  };
  arm(hand2, look.shade);

  // 身體：一列一列疊上去，後仰時自然變斜
  const rows = R(Math.abs(hipY - ny)) || 1;
  for (let i = 0; i <= rows; i++) {
    const cx = R(lerp(hipX, nx, i / rows));
    const y = R(hipY) - i;
    g.fillStyle = look.body;
    g.fillRect(cx - 5, y, 11, 1);
    g.fillStyle = look.shade;
    g.fillRect(cx - 5, y, 3, 1);
  }
  g.fillStyle = look.trim;
  g.fillRect(R(hipX) - 5, R(hipY) - 1, 11, 2);
  arm(grip, look.body);

  // 頭
  const mood = FACE[pose.mood] || (now % 3.4 < 0.12 ? 'blink' : 'open');
  const head = headCanvas(look.head, mood);
  const hx = R(nx - Math.sin(pose.lean) * 6 - head.width / 2 + 1);
  const hy = R(ny - head.height + 2);

  // 描邊：把整個人塗成深色，往四個方向各移一格墊在下面
  const k = inkLayer.getContext('2d');
  k.globalCompositeOperation = 'copy';
  k.drawImage(bodyLayer, 0, 0);
  k.globalCompositeOperation = 'source-in';
  k.fillStyle = INK;
  k.fillRect(0, 0, BOX_W, BOX_H);
  const px = R(x) - OX;
  const py = R(footY) - OY;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.drawImage(inkLayer, px + dx, py + dy);
  ctx.drawImage(bodyLayer, px, py);
  ctx.drawImage(head, px + hx, py + hy);

  // 表情符號
  const cx = px + hx + head.width / 2;
  const top = py + hy;
  const tick = Math.floor(now * 6) % 3;
  const mark = (name, mx, my) => ctx.drawImage(iconCanvas(name), R(mx), R(my));
  if (pose.mood === 'sweat' || pose.mood === 'danger') mark('sweat', cx - 22, top + 1 + tick * 2);
  if (pose.mood === 'danger') mark('anger', cx + 5, top - 9 + (tick % 2));
  if (pose.mood === 'cry' || pose.mood === 'sad') mark('tear', cx + 7, top + 5 + tick * 2);
  if (pose.mood === 'happy') mark('star', cx + 8, top - 6 + (tick % 2) * 2);
  if (pose.mood === 'excited') mark('excl', cx + 6, top - 13 + (tick % 2) * 2);

  return { grip: [px + grip[0] + 1, py + grip[1]], head: [cx, top] };
}

// ---------- 魚 ----------

const STEP = Math.PI / 8;

// f: { x, y, dir, rot, scale }，opts: { chomp, dash: {dx, dy}, angry, sweat, hookedMark, big, fast }
export function drawFishChar(ctx, id, f, now, opts = {}) {
  const name = opts.big ? 'pufferBig' : id;
  const swim = Math.floor(now * (opts.fast ? 14 : 6)) % 2;
  const frame = `${swim}${opts.chomp && Math.floor(now * 8) % 2 ? 'c' : ''}`;
  const img = pix(name, frame);

  if (opts.dash) {
    // 衝刺殘影 + 速度線
    const ghost = pix(name, frame, PALETTE.c);
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = 0.6 - i * 0.15;
      place(ctx, ghost, f.x - opts.dash.dx * i * 8, f.y - opts.dash.dy * i * 8, f);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    const run = Math.floor(now * 30) % 8;
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 5;
      const len = 10 + ((run * 3 + i * 5) % 9);
      const bx = f.x - opts.dash.dx * 20 - opts.dash.dy * off;
      const by = f.y - opts.dash.dy * 20 + opts.dash.dx * off;
      const ex = opts.dash.dx ? len : 1;
      const ey = opts.dash.dy ? len : 1;
      ctx.fillRect(R(bx - (opts.dash.dx > 0 ? ex : 0)), R(by - (opts.dash.dy > 0 ? ey : 0)), ex, ey);
    }
  }
  place(ctx, img, f.x, f.y, f);

  const tick = Math.floor(now * 6) % 3;
  const top = f.y - (img.height * f.scale) / 2;
  if (opts.angry) ctx.drawImage(iconCanvas('anger'), R(f.x + 4), R(top - 9 + (tick % 2)));
  if (opts.sweat) ctx.drawImage(iconCanvas('sweat'), R(f.x - 17), R(top - 6 + tick * 2));
  if (opts.hookedMark) ctx.drawImage(iconCanvas('excl'), R(f.x - 7), R(top - 16 + (tick % 2) * 2));
}

// 旋轉固定用 22.5 度一格，像素才不會糊掉
function place(ctx, img, x, y, f) {
  const turn = R(f.rot / STEP);
  const w = img.width;
  const h = img.height;
  if (!turn && f.scale === 1 && f.dir > 0) {
    ctx.drawImage(img, R(x - w / 2), R(y - h / 2));
    return;
  }
  ctx.save();
  ctx.translate(R(x), R(y));
  ctx.rotate(turn * STEP);
  ctx.scale(f.dir * f.scale, f.scale);
  ctx.drawImage(img, -Math.floor(w / 2), -Math.floor(h / 2));
  ctx.restore();
}

// ---------- 光環 ----------

// 火焰光環：幾條往上竄的火舌，底部是圓弧；intensity 0~1，低畫質只畫一層
export function drawAura(ctx, x, y, w, h, colors, intensity, now, low) {
  if (intensity <= 0.02) return;
  const tick = Math.floor(now * 10);
  const n = 7;
  for (let k = 0; k < (low ? 1 : 2); k++) {
    ctx.fillStyle = colors[k];
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1; // -1 ~ 1
      const flick = ((i * 5 + tick * (2 + (i % 3)) + k * 3) % 8) / 8;
      const tall = h * (k ? 0.55 : 1) * (1 - Math.abs(u) * 0.62) * (0.5 + 0.5 * flick) * (0.4 + intensity * 0.6);
      const cx = x + (u * w * (k ? 0.36 : 0.46));
      const base = R(y + Math.sqrt(1 - u * u * 0.96) * 7 - (k ? 2 : 0));
      const wide = (w / n) * (k ? 0.75 : 1.05);
      for (let r = 0; r < tall; r += 2) {
        const t = r / tall;
        const half = Math.max(0.5, wide * (1 - t) ** 0.8);
        ctx.fillRect(R(cx - half + Math.sin(t * 5 + tick + i) * 2 * t), base - r - 2, Math.max(1, R(half * 2)), 2);
      }
    }
  }
}

// 大招集滿：外圈繞著轉的光點
export function drawReadyRing(ctx, x, y, r, color, now) {
  const spin = (Math.floor(now * 12) % 12) / 12;
  pxRing(ctx, x, y, r, r, color, { size: 2, gap: 5, spin });
  pxRing(ctx, x, y, r, r, '#fff', { size: 1, gap: 20, spin });
}
