// 池塘畫面（像素版）：側面剖面圖。
// 上面是天空和左邊碼頭上的漁夫，中間是水面，下面是水底。
// 世界座標：x 0~1 是水平位置，y 0~1 是水深（0 = 水面、1 = 水底）。
//
// 主畫布是低解析度（一個遊戲像素 = P 個 CSS 像素，手機上 P = 2），再用 CSS 放大成硬邊方塊；
// 中文字在低解析度下看不清楚，所以另外畫在上層的高解析度文字畫布（fx）。
// 對外的 w、h、bY、pierW、toWorld 都是 CSS 像素；a 開頭的是遊戲像素。

import { FISH, FISHERS, RULES } from './data.js';
import { bobberDip, isFrozen, fishInAir, inSeaweed } from './game.js';
import { PALETTE, pix, iconCanvas } from './pixels.js';
import { fisherPose, drawFisherman, drawFishChar, drawAura, drawReadyRing, pxLine, pxCurve, pxRing } from './characters.js';

const SURFACE = 0.32; // 水面在畫面高度的比例
const SURFACE_SHORT = 0.36; // 矮螢幕把水面往下移，漁夫才不會被上面的資訊列擋住
const BOTTOM = 0.82; // 水底
const PIER = 0.2; // 碼頭寬度（畫面寬度比例）
const FONT = '"Fusion Pixel TC", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

const SKY = ['#58b7ef', '#7ccaf5', '#a6def9', '#d4f0f7', '#ffedc8'];
const WATER = ['#45c4ea', '#2ba5dd', '#2088c8', '#1c6cab', '#19528c', '#173f72'];
const SAND = ['#f6dba4', '#e3bd7d', '#c89a5f', '#a97a4a'];
const FOAM = '#d9f6ff';

const WEEDS = [0.08, 0.24, 0.48, 0.55, 0.86, 0.94];
const DECOR = [
  { x: 0.5, n: 'coral' },
  { x: 0.9, n: 'shell' },
  { x: 0.6, n: 'rock' },
  { x: 0.2, n: 'rock' },
];
const MINNOWS = [
  { y: 0.25, speed: 0.035, off: 0.1, n: 'minnow' },
  { y: 0.6, speed: 0.025, off: 0.6, n: 'minnow2' },
  { y: 0.8, speed: 0.045, off: 0.3, n: 'minnow3' },
  { y: 0.45, speed: 0.02, off: 0.85, n: 'minnow2' },
];
const CLOUDS = [
  { y: 0.1, speed: 0.012, off: 0.1 },
  { y: 0.34, speed: 0.008, off: 0.55 },
  { y: 0.2, speed: 0.01, off: 0.95 },
];

// 畫質設定：主畫布解析度已經很低，只控制特效數量；text 是文字層的解析度上限
// （文字層蓋滿整個畫面，解析度太高時光是合成就會拖慢舊手機）
export const QUALITY = {
  high: { rays: 3, minnows: true, sway: true, bubbles: 9, particles: 160, text: 3 },
  medium: { rays: 2, minnows: true, sway: true, bubbles: 5, particles: 80, text: 2 },
  low: { rays: 0, minnows: false, sway: false, bubbles: 3, particles: 40, text: 1 },
};

const R = Math.round;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const blink = (now, hz) => Math.floor(now * hz) % 2 === 0;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

// 色階 + 網點過渡，取代漸層
function ditherBands(g, w, y0, y1, colors) {
  const hgt = y1 - y0;
  if (hgt <= 0) return;
  const img = g.createImageData(w, hgt);
  const rgb = colors.map(hex);
  for (let y = 0; y < hgt; y++) {
    const t = (y / hgt) * (colors.length - 1);
    const i = Math.floor(t);
    const f = clamp01((t - i - 0.3) / 0.4); // 只有交界附近才用網點
    for (let x = 0; x < w; x++) {
      const c = rgb[f > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i];
      const o = (y * w + x) * 4;
      img.data[o] = c[0];
      img.data[o + 1] = c[1];
      img.data[o + 2] = c[2];
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, y0);
}

// 拔河時魚的水平位置由距離決定：距離 0 在碼頭邊，越遠越右邊
export function fightX(d) {
  return 0.24 + (d / RULES.escapeDistance) * 0.74;
}

export class Renderer {
  // canvas：低解析度主畫布；fx：高解析度文字層（選單背景不需要）
  constructor(canvas, fx = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.fx = fx;
    this.fctx = fx?.getContext('2d') || null;
    this.fxDirty = false;
    this.level = 'high';
    this.q = QUALITY.high;
    this.lastTip = null;
    this.resize();
  }

  setQuality(level) {
    if (!QUALITY[level] || level === this.level) return;
    this.level = level;
    this.q = QUALITY[level];
    this.resizeText();
  }

  // 重設畫布大小會順便清空內容
  resizeText() {
    if (!this.fx) return;
    const dpr = Math.min(this.q.text, window.devicePixelRatio || 1);
    this.fx.width = R(this.w * dpr);
    this.fx.height = R(this.h * dpr);
    this.fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fxDirty = false;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.P = Math.max(2, R(Math.min(w / 195, h / 400)));
    this.aw = Math.ceil(w / this.P);
    this.ah = Math.ceil(h / this.P);
    this.canvas.width = this.aw;
    this.canvas.height = this.ah;
    // 剛好整數倍放大，每個像素才會一樣大
    this.canvas.style.width = `${this.aw * this.P}px`;
    this.canvas.style.height = `${this.ah * this.P}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.aS = R(this.ah * (h < 720 ? SURFACE_SHORT : SURFACE));
    this.aB = R(this.ah * BOTTOM);
    this.aP = R(this.aw * PIER);
    this.aD = this.aS - 8;
    this.bY = this.aB * this.P;
    this.pierW = this.aP * this.P;
    this.resizeText();
    this.buildBackground();
    this.buildFlora();
    this.buildOverlays();
  }

  toArt(x, d) {
    return [x * this.aw, this.aS + d * (this.aB - this.aS)];
  }

  // CSS 像素 → 世界座標（給輸入用）
  toWorld(px, py) {
    return [px / this.w, (py / this.P - this.aS) / (this.aB - this.aS)];
  }

  waveY(x, now) {
    const t = Math.floor(now * 10) / 10;
    return this.aS + R(Math.sin(x / 22 + t * 2) * 1.6 + Math.sin(x / 9 - t * 1.3) * 0.8);
  }

  // ---------- 快取 ----------

  // 不會動的背景整張畫好存起來
  buildBackground() {
    const { aw, ah, aS, aB, aD } = this;
    this.bg = canvasOf(aw, ah);
    const g = this.bg.getContext('2d');
    ditherBands(g, aw, 0, aS + 4, SKY);

    // 太陽
    const sx = R(aw * 0.82);
    const sy = R(aS * 0.34);
    for (let y = -13; y <= 13; y++) {
      for (let x = -13; x <= 13; x++) {
        const d = Math.hypot(x, y);
        if (d < 9) g.fillStyle = d < 7 && x + y < 2 ? '#fff7c2' : PALETTE.y;
        else if (d < 13 && (x + y) % 2 === 0) g.fillStyle = '#ffeeb0';
        else continue;
        g.fillRect(sx + x, sy + y, 1, 1);
      }
    }

    // 遠山、近山和樹
    const far = (x) => R(aS * 0.24 * (0.62 + 0.38 * Math.sin(x / 38)) / 2) * 2;
    const near = (x) => R(aS * 0.12 * (0.65 + 0.35 * Math.sin(x / 24 + 2)));
    for (let x = 0; x < aw; x++) {
      const f = far(Math.floor(x / 2) * 2);
      g.fillStyle = '#8ec9c9';
      g.fillRect(x, aS - f, 1, f + 4);
      g.fillStyle = '#a9dcd6';
      g.fillRect(x, aS - f, 1, 2);
    }
    for (let i = 0; i * 17 < aw; i++) {
      const x = i * 17 + ((i * 7) % 9);
      const t = pix(i % 3 === 1 ? 'pine' : 'tree');
      g.drawImage(t, x, aS - near(x) - t.height + 3);
    }
    for (let x = 0; x < aw; x++) {
      const n = near(x);
      g.fillStyle = '#5cab5a';
      g.fillRect(x, aS - n, 1, n + 4);
      g.fillStyle = '#8bd46a';
      g.fillRect(x, aS - n, 1, 2);
      if ((x * 13) % 7 === 0) {
        g.fillStyle = PALETTE.L;
        g.fillRect(x, aS - n + 3 + ((x * 5) % 4), 2, 1);
      }
    }

    // 水體（水面會動的波浪每幀另外畫）
    ditherBands(g, aw, aS + 3, ah, WATER.concat(WATER[5], WATER[5]));

    // 碼頭木樁
    for (const px of [0.05, 0.16]) {
      const x = R(aw * px) - 3;
      g.fillStyle = PALETTE.k;
      g.fillRect(x - 1, aD, 8, aB - aD + 8);
      g.fillStyle = PALETTE.n;
      g.fillRect(x, aD, 6, aB - aD + 8);
      g.fillStyle = PALETTE.m;
      g.fillRect(x, aD, 2, aB - aD + 8);
      g.fillStyle = PALETTE.N;
      for (let y = aD + 6; y < aB; y += 11) g.fillRect(x + 2, y + (x % 5), 3, 1);
      // 水面下的木樁染成藍色
      g.fillStyle = 'rgba(27,85,150,0.45)';
      g.fillRect(x - 1, aS + 3, 8, aB - aS + 8);
    }

    // 沙地
    const top = (x) => aB + R(Math.sin(x / 18) * 3 + Math.sin(x / 5));
    const sand = canvasOf(aw, ah);
    const sg = sand.getContext('2d');
    ditherBands(sg, aw, aB - 5, ah, SAND);
    for (let x = 0; x < aw; x++) {
      const y = top(x);
      g.drawImage(sand, x, y, 1, ah - y, x, y, 1, ah - y);
      g.fillStyle = '#fff0c4';
      g.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < aw; i++) {
      g.fillStyle = i % 3 ? '#b98a52' : '#fff0c4';
      g.fillRect((i * 37) % aw, aB + 6 + ((i * 53) % Math.max(1, ah - aB - 8)), 1 + (i % 2), 1);
    }
    for (const d of DECOR) {
      const c = pix(d.n);
      const x = R(d.x * aw);
      g.drawImage(c, x - (c.width >> 1), top(x) - c.height + 4);
    }
  }

  // 會擺動的水草和海草叢：預先畫 4 格，輪流貼
  buildFlora() {
    const { aw, aB, aS } = this;
    const kelpTop = this.toArt(0, RULES.hideDepth - 0.08)[1];
    this.floraY = R(kelpTop) - 8;
    const hgt = aB - this.floraY + 6;
    const base = hgt - 2;
    const stalk = (g, x, len, phase, frame, wide, dark, light) => {
      for (let y = 0; y < len; y++) {
        const ox = R(Math.sin(y / 9 + phase + frame * (Math.PI / 2)) * 2.4 * (y / len));
        g.fillStyle = dark;
        g.fillRect(x + ox, base - y, wide, 1);
        g.fillStyle = light;
        g.fillRect(x + ox, base - y, Math.ceil(wide / 2), 1);
        if (y > 4 && y % 6 < 3) {
          const left = Math.floor(y / 6) % 2;
          g.fillStyle = left ? light : dark;
          g.fillRect(left ? x + ox - 2 : x + ox + wide, base - y, 2, 1);
        }
      }
    };
    this.weeds = [];
    this.kelp = [];
    for (let frame = 0; frame < 4; frame++) {
      const w = canvasOf(aw, hgt);
      const wg = w.getContext('2d');
      WEEDS.forEach((sx, i) => {
        const len = R(((aB - aS) * (0.14 + (i % 3) * 0.06)));
        stalk(wg, R(sx * aw), len, i, frame, 3, PALETTE.d, PALETTE.L);
        stalk(wg, R(sx * aw) + 6, R(len * 0.7), i + 2, frame, 3, PALETTE.L, PALETTE.l);
      });
      this.weeds.push(w);
      const k = canvasOf(aw, hgt);
      const kg = k.getContext('2d');
      for (const [x0, x1] of RULES.hideZones) {
        const a = R(x0 * aw);
        const n = Math.max(4, R(((x1 - x0) * aw) / 5));
        for (let layer = 0; layer < 2; layer++) {
          for (let i = 0; i < n; i++) {
            const len = hgt - 8 - ((i * 17 + layer * 11) % 26) - (layer ? 8 : 0);
            stalk(kg, a + i * 5 + layer * 2, len, i * 1.3 + layer, frame, 4, layer ? '#2c8047' : '#1b4f40', layer ? '#4fae52' : '#2a6b48');
          }
        }
      }
      this.kelp.push(k);
    }
  }

  // 光束、危險紅框、放射線：形狀固定，先畫好
  buildOverlays() {
    const { aw, ah, aS, aB } = this;
    const rh = aB - aS;
    this.ray = canvasOf(48, rh);
    const rg = this.ray.getContext('2d');
    for (let y = 0; y < rh; y += 4) {
      rg.fillStyle = `rgba(255,255,230,${(0.16 * (1 - y / rh)).toFixed(3)})`;
      rg.fillRect(R((y / rh) * 24), y, 12 + R((y / rh) * 10), 4);
    }
    this.danger = canvasOf(aw, ah);
    const dg = this.danger.getContext('2d');
    const depth = 22;
    dg.fillStyle = '#ff3344';
    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const e = Math.min(x, y, aw - 1 - x, ah - 1 - y);
        if (e < depth && 1 - e / depth > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) dg.fillRect(x, y, 1, 1);
      }
    }
    this.burst = [0, 1, 2].map((s) => {
      const c = canvasOf(aw, ah);
      const g = c.getContext('2d');
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + ((s * 7 + i * 13) % 10) * 0.02;
        const r0 = Math.min(aw, ah) * (0.36 + ((s + i * 3) % 5) * 0.04);
        const r1 = Math.max(aw, ah);
        pxLine(g, aw / 2 + Math.cos(a) * r0, ah / 2 + Math.sin(a) * r0, aw / 2 + Math.cos(a) * r1, ah / 2 + Math.sin(a) * r1, 2, '#fff');
      }
      return c;
    });
  }

  // ---------- 主繪圖 ----------

  draw(v) {
    const { ctx, aw, ah } = this;
    const r = v.round;
    const now = v.now;
    const cam = this.camera(v);
    this.cam = cam;
    ctx.save();
    if (cam.zoom !== 1 || cam.sx || cam.sy) {
      ctx.fillStyle = WATER[2];
      ctx.fillRect(0, 0, aw, ah);
      ctx.translate(cam.fx + cam.sx, cam.fy + cam.sy);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.fx, -cam.fy);
    }

    ctx.drawImage(this.bg, 0, 0);
    this.drawClouds(now);
    this.drawWave(now);
    this.drawRays(now);
    this.drawFlora(this.weeds, now);
    this.drawAmbientBubbles(now);
    if (this.q.minnows) this.drawMinnows(now, v.side === 'fisher');

    let scene = null;
    if (r) {
      scene = this.scene(v);
      this.drawUnderwater(v, scene);
      this.drawParticles(v.particles, now, false);
      this.drawWaveTop(now);
      this.drawAbove(v, scene);
    } else {
      this.drawMenuActors(now);
    }
    if (v.joy) this.drawJoystick(v.joy);
    ctx.restore();

    if (r) {
      this.drawOverlay(v);
      this.drawText(v, scene);
    }
  }

  camera(v) {
    const r = v.round;
    const P = this.P;
    const cam = { zoom: 1, fx: R(this.aw / 2), fy: R(this.ah / 2), sx: R((v.shake?.x || 0) / P), sy: R((v.shake?.y || 0) / P) };
    if (r && r.phase === 'hooked') {
      const t = v.phaseT;
      const zin = easeOut(t / 0.35);
      const zout = easeOut((t - (RULES.hookedPause - 0.35)) / 0.35);
      // 一段一段放大，不做平滑縮放
      cam.zoom = 1 + R(4 * zin * (1 - zout)) / 4;
      const [fx, fy] = this.toArt(v.fishPos.x, v.fishPos.y);
      cam.fx = R(fx);
      cam.fy = R(fy);
    }
    return cam;
  }

  // 算出這一幀的魚、浮標、魚鉤、魚線目標位置和漁夫姿勢
  scene(v) {
    const r = v.round;
    const now = v.now;
    const s = { fish: null, fishOpts: {}, bobber: null, hook: null, lineTo: null, bend: 0.08, taut: false, slack: false };
    let fisherState = { state: 'idle', t: 0 };
    const bob = blink(now, 2) ? 1 : 0;

    if (r.phase === 'lure') {
      const L = r.lure;
      if (L.bobber) {
        const bx = R(this.toArt(L.bobber.x, 0)[0]);
        const sy = this.waveY(bx, now);
        if (!L.bobber.landed) {
          const tip = this.lastTip || [this.aP + 30, this.aD - 45];
          const p = clamp01(1 - (L.bobber.landAt - r.clock) / RULES.castFlight);
          s.bobber = { x: lerp(tip[0], bx, p), y: lerp(tip[1], sy, p) - Math.sin(p * Math.PI) * 45, dip: 0, flying: true };
        } else {
          const dip = bobberDip(r);
          s.bobber = { x: bx, y: sy + dip * 7 + (dip && blink(now, 15) ? 1 : 0), dip };
          const sink = easeOut((r.clock - L.bobber.landAt) / 0.5);
          s.hook = { x: bx, y: this.toArt(0, L.bobber.y * sink)[1] + dip * 3 };
          s.bend = 0.08 + dip * 0.25;
        }
        s.lineTo = [s.bobber.x, s.bobber.y];
      }
      const [fx, fy] = this.toArt(v.fishPos.x, v.fishPos.y);
      s.fish = { x: fx, y: fy + bob, dir: v.fishPos.dir, rot: 0, scale: 1 };
      s.fishOpts.chomp = L.bite !== 'none';
      if (v.castT < 0.5) fisherState = { state: 'cast', t: v.castT };
      else if (v.flickT < 0.35) fisherState = { state: 'yank', t: v.flickT };
    } else if (r.phase === 'hooked') {
      const [fx, fy] = this.toArt(v.fishPos.x, v.fishPos.y);
      s.fish = { x: fx + R((Math.random() - 0.5) * 3), y: fy + R((Math.random() - 0.5) * 3), dir: v.fishPos.dir, rot: blink(now, 12) ? 0.4 : -0.4, scale: 1 };
      s.fishOpts = { hookedMark: true, chomp: true, fast: true };
      s.lineTo = [fx, fy];
      s.bend = 0.9;
      s.taut = true;
      fisherState = { state: 'hooked', t: v.phaseT };
    } else if (r.phase === 'fight' && r.fight) {
      const f = r.fight;
      const [fx, fy] = this.toArt(v.fightPos.x, v.fightPos.y);
      const ratio = f.T / FISHERS[r.fisher].snapAt;
      s.fish = { x: fx, y: fy, dir: 1, rot: f.fishRate > 2 && blink(now, 7) ? 0.4 : 0, scale: 1 };
      s.fishOpts = { fast: f.fishRate > 1, big: r.clock < r.effects.puff, sweat: f.fishSt < 30 };
      if (f.dash && !f.dash.resolved) {
        const d = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[f.dash.dir];
        s.fishOpts.dash = { dx: d[0], dy: d[1] };
        s.fish.dir = d[0] < 0 ? -1 : 1;
        s.fish.rot = d[1] * 0.8;
      }
      s.fishOpts.angry = s.fishOpts.big || !!s.fishOpts.dash;
      if (f.jump) {
        if (r.clock < f.jump.airAt) {
          s.fish.x += blink(now, 20) ? 2 : -2;
        } else {
          const p = clamp01((r.clock - f.jump.airAt) / RULES.jumpAir);
          const lift = Math.sin(p * Math.PI);
          s.fish.y = lerp(fy, this.aS - 58, lift);
          s.fish.rot = p * Math.PI * 2;
          s.fish.scale = lift > 0.6 ? 1.5 : 1;
          s.inAir = true;
        }
      }
      s.lineTo = [s.fish.x, s.fish.y];
      s.slack = f.T <= RULES.slackLimit;
      s.taut = !s.slack;
      s.bend = s.slack ? 0.03 : clamp01(ratio);
      s.ratio = ratio;
      fisherState = { state: 'fight', t: v.phaseT, ratio, reeling: r.clock - f.lastReelAt < 0.3, react: v.react };
      // 光環強度：漁夫跟連擊有關，魚衝刺時變強
      s.fisherAura = Math.min(1, 0.25 + f.combo / 30);
      s.fishAura = s.fishOpts.dash ? 1 : 0.3 + f.dashGauge / 200;
    } else if (r.phase === 'over') {
      fisherState = this.endScene(v, s);
    }
    s.fisherPose = fisherPose({ ...fisherState, now });
    return s;
  }

  // 結局動畫，回傳漁夫該擺的姿勢
  endScene(v, s) {
    const r = v.round;
    const t = v.phaseT;
    const reason = r.result?.reason;
    const now = v.now;
    const start = r.fight ? this.toArt(v.fightPos.x, v.fightPos.y) : this.toArt(v.fishPos.x, v.fishPos.y);
    const fish = { x: start[0], y: start[1], dir: r.fight ? 1 : v.fishPos.dir, rot: 0, scale: 1 };
    s.fish = fish;

    if (reason === 'caught') {
      const p = easeOut(t / 1.1);
      const tip = this.lastTip || [this.aP + 30, this.aD - 45];
      fish.x = lerp(start[0], tip[0] + 8, p);
      fish.y = lerp(start[1], this.aD - 62, p) - Math.sin(p * Math.PI) * 36;
      fish.rot = t < 1.1 ? t * 12 : blink(now, 5) ? 0.4 : 0;
      fish.scale = p > 0.5 ? 1.5 : 1;
      s.fishOpts = { sweat: true, fast: true };
      s.lineTo = [fish.x, fish.y];
      s.taut = true;
      s.bend = 0.5 * (1 - p) + 0.2;
    } else if (reason === 'snap') {
      fish.x = start[0] + t * this.aw * 0.2;
      s.fishOpts.fast = true;
      s.brokenLine = clamp01(t / 0.4);
      s.bend = 0;
    } else if (reason === 'escape' || reason === 'timeout' || reason === 'unhook') {
      fish.x = start[0] + t * this.aw * 0.16;
      s.fishOpts.fast = true;
      s.brokenLine = 1;
    } else if (reason === 'starve') {
      fish.y = lerp(start[1], this.aS + 6, easeOut(t / 2));
      fish.rot = Math.PI;
      s.dizzy = true;
    } else {
      // 吃光餌：打嗝
      fish.scale = t < 1.5 && blink(now, 3) ? 1.25 : 1;
    }
    if (r.result?.winner === 'fisher') return { state: 'win', t };
    if (reason === 'ate' || reason === 'nobait') return { state: 'slump', t };
    return { state: 'lose', t };
  }

  // ---------- 會動的背景 ----------

  drawClouds(now) {
    const c = pix('cloud');
    for (const k of CLOUDS) {
      const x = (((now * k.speed + k.off) % 1.4) - 0.2) * this.aw;
      this.ctx.drawImage(c, R(x), R(this.aS * k.y));
    }
  }

  // 水面：從波浪線填到水體快取的上緣
  drawWave(now) {
    const { ctx, aw, aS } = this;
    ctx.fillStyle = WATER[0];
    for (let x = 0; x < aw; x += 3) {
      const y = this.waveY(x, now);
      ctx.fillRect(x, y, 3, aS + 4 - y);
    }
  }

  drawWaveTop(now) {
    const { ctx, aw } = this;
    ctx.fillStyle = FOAM;
    for (let x = 0; x < aw; x += 3) ctx.fillRect(x, this.waveY(x, now), 3, 1);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      if (Math.floor(now * 4 + i * 1.7) % 4 > 1) continue;
      const x = R(((i * 0.173 + now * 0.02) % 1) * aw);
      ctx.fillRect(x, this.waveY(x, now) + 3, 5, 1);
    }
  }

  drawRays(now) {
    for (let i = 0; i < this.q.rays; i++) {
      const x = this.aw * (0.18 + i * (0.8 / this.q.rays)) + Math.sin(now * 0.4 + i) * 8;
      this.ctx.drawImage(this.ray, R(x), this.aS + 3);
    }
  }

  drawFlora(frames, now) {
    const f = this.q.sway ? Math.floor(now * 3) % 4 : 0;
    this.ctx.drawImage(frames[f], 0, this.floraY);
  }

  drawAmbientBubbles(now) {
    for (let i = 0; i < this.q.bubbles; i++) {
      const p = (now * 0.07 + i * 0.137) % 1;
      const x = ((i * 0.618) % 1) * this.aw + Math.sin(now * 2 + i) * 3;
      this.drawBubble(x, lerp(this.aB, this.aS + 6, p), 1 + (i % 3));
    }
  }

  drawBubble(x, y, size) {
    const { ctx } = this;
    x = R(x);
    y = R(y);
    ctx.fillStyle = '#bff0ff';
    if (size <= 1) {
      ctx.fillRect(x, y, 2, 2);
      return;
    }
    const s = Math.min(3, R(size));
    ctx.fillRect(x, y - s, s, 1);
    ctx.fillRect(x, y + s - 1, s, 1);
    ctx.fillRect(x - 1, y - s + 1, 1, s * 2 - 2);
    ctx.fillRect(x + s, y - s + 1, 1, s * 2 - 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y - s + 1, 1, 1);
  }

  drawMinnows(now, murky) {
    for (const f of MINNOWS) {
      const x = (((now * f.speed + f.off) % 1.4) - 0.2) * this.aw;
      const [, y] = this.toArt(0, f.y + Math.sin(now + f.off * 10) * 0.03);
      this.ctx.drawImage(pix(f.n, '0', murky ? '#14406b' : undefined), R(x), R(y));
    }
  }

  // 選單背景：魚群悠哉游，漁夫在碼頭上等
  drawMenuActors(now) {
    const { ctx, aw } = this;
    ['carp', 'puffer', 'shark', 'octopus'].forEach((id, i) => {
      const span = 1.5;
      const right = i % 2 === 0;
      const p = ((now * (0.035 + i * 0.006) + i * 0.41) % span) / span;
      const x = (right ? p * 1.4 - 0.2 : 1.2 - p * 1.4) * aw;
      const [, y] = this.toArt(0, 0.2 + i * 0.2 + Math.sin(now * 0.8 + i) * 0.03);
      drawFishChar(ctx, id, { x, y, dir: right ? 1 : -1, rot: 0, scale: 1 }, now);
    });
    this.drawFlora(this.kelp, now);
    this.drawWaveTop(now);
    this.drawDeck();
    const body = drawFisherman(ctx, FISHERS.oldman.look, fisherPose({ state: 'idle', now }), R(this.aP * 0.55), this.aD, now);
    const bx = R(aw * 0.62);
    const by = this.waveY(bx, now);
    const rod = this.drawRod(body.grip, -0.85, 0.08, [bx, by]);
    pxCurve(ctx, rod.tip, [(rod.tip[0] + bx) / 2, (rod.tip[1] + by) / 2 + 12], [bx, by - 4], 1, '#fff');
    ctx.drawImage(pix('bobber'), bx - 3, by - 6);
  }

  // ---------- 水下 ----------

  drawUnderwater(v, s) {
    const { ctx, aw } = this;
    const r = v.round;
    const now = v.now;
    const isFish = v.side === 'fish';
    const fishData = FISH[r.fish];

    // 浮標到魚鉤的線、魚鉤、蚯蚓
    if (s.hook && s.bobber) {
      const hx = R(s.hook.x);
      const hy = R(s.hook.y);
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(hx, R(s.bobber.y), 1, Math.max(1, hy - R(s.bobber.y)));
      ctx.drawImage(pix('hook'), hx - 3, hy - 1);
      ctx.drawImage(pix(blink(now, 5) ? 'worm0' : 'worm1'), hx - 4, hy + 4);
      if (isFish) {
        const on = v.inRange;
        pxRing(ctx, hx, hy, fishData.biteRange * aw, fishData.biteRange * (this.aB - this.aS), on ? PALETTE.l : '#fff', { size: on ? 2 : 1, gap: on ? 2.5 : 4, spin: (now * 2) % 1 });
      }
    }

    const murky = !isFish && (r.phase === 'lure' || (r.phase === 'over' && !r.fight && r.result?.reason !== 'starve'));
    if (!isFish) {
      // 漁夫看不清水下：蓋一層混濁
      ctx.fillStyle = murky ? 'rgba(12,32,66,0.62)' : 'rgba(12,32,66,0.16)';
      ctx.fillRect(0, this.aS + 3, aw, this.aB - this.aS - 4);
    }

    if (r.phase === 'lure') this.drawLureExtras(v, murky);
    if (!s.fish) return;
    const { x, y } = s.fish;
    const sonar = r.clock < r.effects.sonar && r.phase === 'lure';
    const hidden = r.phase === 'lure' && inSeaweed(v.fishPos);
    if (murky && !sonar) {
      // 躲在海草叢裡：漁夫連魚影都看不到
      if (!hidden) {
        const k = r.fish === 'shark' ? 1.6 : 1;
        ctx.fillStyle = `rgba(3,8,24,${fishData.shadow + FISHERS[r.fisher].shadowBonus + 0.14})`;
        for (let i = -5; i <= 5; i++) {
          const half = R(Math.sqrt(1 - (i / 5.6) ** 2) * 12 * k);
          ctx.fillRect(R(x) - half, R(y) + i, half * 2, 1);
        }
      }
    } else {
      if (sonar) for (let i = 0; i < 2; i++) pxRing(ctx, x, y, 12 + ((now * 36 + i * 18) % 36), 12 + ((now * 36 + i * 18) % 36), '#5affa0', { size: 2, gap: 1.6 });
      // 在水面以上的魚（跳躍、被釣起來）留給 drawAbove 畫
      if (!s.inAir && y >= this.aS) {
        if (s.fishAura) drawAura(ctx, x, y + 6, 46, 44, [PALETTE.r, PALETTE.Y], s.fishAura, now, this.level === 'low');
        if (v.ready?.fish) drawReadyRing(ctx, x, y, 21, PALETTE.Y, now);
        drawFishChar(ctx, r.fish, s.fish, now, isFish || r.phase !== 'lure' ? s.fishOpts : {});
      }
    }
    if (isFrozen(r) && r.phase !== 'over') ctx.drawImage(iconCanvas('rice'), R(x) - 7, R(y) - 26);
    if (s.dizzy) ctx.drawImage(iconCanvas('dizzy'), R(x) - 7, R(y) - 26 + (blink(now, 4) ? 1 : 0));

    // 海草叢畫在魚前面，躲進去會被蓋住
    ctx.globalAlpha = isFish ? 0.78 : 1;
    this.drawFlora(this.kelp, now);
    ctx.globalAlpha = 1;
    if (isFish && hidden) ctx.drawImage(iconCanvas('hidden'), R(x) - 7, R(y) - 24);
  }

  // 等魚階段的小蝦和聲納
  drawLureExtras(v, murky) {
    const { ctx, aw } = this;
    const r = v.round;
    const L = r.lure;
    const now = v.now;
    if (L.shrimp) {
      const [x, y] = this.toArt(L.shrimp.x, L.shrimp.y);
      const leaving = L.shrimp.until - r.clock < 1.5;
      if (!leaving || blink(now, 8)) {
        ctx.globalAlpha = murky ? 0.6 : 1;
        ctx.drawImage(pix('shrimp'), R(x) - 7, R(y) - 5 + (blink(now, 3) ? 1 : 0));
        ctx.globalAlpha = 1;
      }
    }
    const ping = L.ping;
    if (!ping) return;
    const age = r.clock - ping.at;
    if (age < 0 || age > RULES.pingShow + 0.6) return;
    // 從碼頭發出的掃描波
    const rad = age * aw * 2.2;
    if (rad < aw * 1.4) {
      for (let i = 0; i < 2; i++) {
        if (rad > i * 8) pxRing(ctx, this.aP, this.aS + 5, rad - i * 8, rad - i * 8, i ? '#2fae7a' : '#5affa0', { size: 2, gap: 1.4, from: 0, to: Math.PI / 2 });
      }
    }
    if (v.side === 'fisher' && age < RULES.pingShow && ping.found) {
      const [x, y] = this.toArt(ping.x, ping.y);
      pxRing(ctx, x, y, 19, 19, '#5affa0', { size: 2, gap: 1.5, spin: (now * 4) % 1 });
      drawFishChar(ctx, r.fish, { x, y, dir: r.fishPos.dir, rot: 0, scale: 1 }, now);
    }
  }

  // ---------- 水面以上 ----------

  drawDeck() {
    const { ctx, aD, aP } = this;
    const w = aP + 3;
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(0, aD - 1, w + 1, 9);
    ctx.fillStyle = PALETTE.n;
    ctx.fillRect(0, aD, w, 7);
    ctx.fillStyle = PALETTE.M;
    ctx.fillRect(0, aD, w, 2);
    ctx.fillStyle = PALETTE.m;
    ctx.fillRect(0, aD + 2, w, 2);
    ctx.fillStyle = PALETTE.N;
    for (let x = 8; x < w; x += 9) ctx.fillRect(x, aD, 1, 7);
  }

  drawRod(base, angle, bend, target) {
    const rod = this.rodGeom(base, angle, bend, target);
    this.lastTip = rod.tip;
    const { ctx } = this;
    pxCurve(ctx, rod.base, rod.ctrl, rod.tip, 3, PALETTE.k);
    pxCurve(ctx, rod.base, rod.ctrl, rod.tip, 1, PALETTE.M);
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(R(rod.base[0]), R(rod.base[1]) + 1, 5, 5);
    ctx.fillStyle = PALETTE.g;
    ctx.fillRect(R(rod.base[0]) + 1, R(rod.base[1]) + 2, 3, 3);
    return rod;
  }

  drawAbove(v, s) {
    const { ctx } = this;
    const r = v.round;
    const now = v.now;
    // 跳出水面 / 被釣起來的魚
    if (s.fish && (s.inAir || s.fish.y < this.aS)) drawFishChar(ctx, r.fish, s.fish, now, s.fishOpts);

    this.drawDeck();
    const fx = R(this.aP * 0.55);
    if (s.fisherAura) drawAura(ctx, fx, this.aD - 7, 40, 62, [PALETTE.b, PALETTE.c], s.fisherAura, now, this.level === 'low');
    if (v.ready?.fisher) drawReadyRing(ctx, fx, this.aD - 22, 24, PALETTE.v, now);
    const body = drawFisherman(ctx, FISHERS[r.fisher].look, s.fisherPose, fx, this.aD, now);
    this.fisherHead = body.head;
    const rod = this.drawRod(body.grip, s.fisherPose.rodAngle, s.bend, s.lineTo);

    // 竿尖到浮標 / 魚的魚線
    if (s.lineTo && !s.brokenLine) {
      const hot = s.ratio !== undefined && !s.slack;
      const color = hot && s.ratio > 0.85 ? (blink(now, 10) ? '#ff3344' : '#fff') : hot && s.ratio > 0.6 ? PALETTE.y : '#fff';
      const sag = s.taut ? 0 : s.slack ? 34 : 12;
      const jitter = s.ratio > 0.85 ? R((Math.random() - 0.5) * 4) : 0;
      const mid = [(rod.tip[0] + s.lineTo[0]) / 2 + jitter, (rod.tip[1] + s.lineTo[1]) / 2 + sag + jitter];
      pxCurve(ctx, rod.tip, mid, s.lineTo, 1, color);
    } else if (s.brokenLine) {
      // 斷線：剩一小段線在竿尖晃
      const len = 30 * (1 - s.brokenLine * 0.5);
      pxCurve(ctx, rod.tip, [rod.tip[0] + 5, rod.tip[1] + len * 0.6], [rod.tip[0] + Math.sin(now * 4) * 4, rod.tip[1] + len], 1, '#fff');
    }

    if (s.bobber && r.phase === 'lure') {
      const c = pix('bobber');
      const y = R(s.bobber.y);
      // 沉下去時，水面以下的部分看不到
      const show = s.bobber.flying ? c.height : Math.max(2, c.height - R(s.bobber.dip * 6));
      ctx.drawImage(c, 0, 0, c.width, show, R(s.bobber.x) - 3, y - 6, c.width, show);
    }
  }

  // 釣竿：根部在漁夫手上，往 angle 方向伸出；有拉力時往目標彎
  rodGeom(base, angle, bend, target) {
    const L = Math.min(this.aw * 0.3, 62);
    const straight = [base[0] + Math.cos(angle) * L, base[1] + Math.sin(angle) * L];
    let tip = straight;
    const b = clamp01(bend) * 0.7;
    if (target && b > 0) {
      const dx = target[0] - base[0];
      const dy = target[1] - base[1];
      const dl = Math.hypot(dx, dy) || 1;
      const toward = [base[0] + (dx / dl) * L * 0.9, base[1] + (dy / dl) * L * 0.9];
      tip = [lerp(straight[0], toward[0], b), lerp(straight[1], toward[1], b)];
      if (bend > 0.85) tip = [tip[0] + (Math.random() - 0.5) * 2, tip[1] + (Math.random() - 0.5) * 2];
    }
    const ctrl = [base[0] + Math.cos(angle) * L * 0.55, base[1] + Math.sin(angle) * L * 0.55];
    return { base, tip, ctrl };
  }

  // ---------- 粒子 ----------

  drawParticles(list, now, screen) {
    const { ctx, P } = this;
    for (const p of list) {
      if (!!p.screen !== screen || p.kind === 'text') continue;
      const age = now - p.t0;
      const k = age / p.dur;
      if (k < 0 || k > 1) continue;
      if (p.kind === 'ripple') {
        const x = R(p.x * this.aw);
        const y = this.waveY(x, now);
        const rr = R(3 + (k * p.size) / P);
        const len = Math.max(1, R((1 - k) * 7));
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - rr - len, y, len, 1);
        ctx.fillRect(x + rr, y, len, 1);
        if (k < 0.6) {
          ctx.fillRect(x - rr + 2, y + 2, len, 1);
          ctx.fillRect(x + rr - 2 - len, y + 2, len, 1);
        }
      } else if (p.kind === 'bubble') {
        const [x0, y0] = this.toArt(p.x, p.y);
        const y = y0 - age * 35;
        if (y > this.aS + 4) this.drawBubble(x0 + Math.sin(age * 8 + p.x * 50) * 2, y, p.size / 1.6);
      } else if (p.kind === 'drop') {
        const x0 = p.x * this.aw;
        const x = x0 + (p.vx * age * 60) / P;
        const y = this.waveY(x0, now) + (p.vy * age * 60 + 260 * age * age) / P;
        const s = k > 0.6 ? 1 : 2;
        ctx.fillStyle = k < 0.4 ? '#fff' : PALETTE.c;
        ctx.fillRect(R(x), R(y), s, s);
      } else if (p.kind === 'confetti') {
        const x = (p.px + p.vx * age) / P;
        const y = (p.py + p.vy * age + 300 * age * age) / P;
        if (k > 0.8 && blink(now, 12)) continue;
        const flat = Math.floor(age * Math.abs(p.spin)) % 2;
        ctx.fillStyle = p.color;
        ctx.fillRect(R(x), R(y), flat ? 3 : 2, flat ? 1 : 3);
      }
    }
  }

  // ---------- 鏡頭外的特效 ----------

  drawOverlay(v) {
    const { ctx, aw, ah } = this;
    const r = v.round;
    const now = v.now;

    if (r.phase === 'hooked') {
      ctx.drawImage(this.burst[Math.floor(now * 14) % 3], 0, 0);
      if (v.phaseT < 0.18) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, aw, ah);
      }
    }

    if (r.phase === 'fight' && r.fight) {
      const f = r.fight;
      // 連擊很高：畫面兩側出現速度線
      if (f.combo >= 30) {
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 12; i++) {
          const y = R(((i * 0.083 + now * 1.7) % 1) * ah);
          const len = 12 + (i % 4) * 8;
          ctx.fillRect(0, y, len, 1);
          ctx.fillRect(aw - len, (y + R(ah * 0.37)) % ah, len, 1);
        }
      }
      // 張力危險：四周閃紅框
      const ratio = f.T / FISHERS[r.fisher].snapAt;
      if ((ratio > 0.85 || fishInAir(r)) && blink(now, 6)) ctx.drawImage(this.danger, 0, 0);

      // 魚衝刺：漁夫畫面在魚衝過去的那一側閃紅光
      if (f.dash && !f.dash.resolved && v.side === 'fisher' && blink(now, 10)) {
        const t = 24;
        const src = { right: [aw - t, 0, t, ah], left: [0, 0, t, ah], up: [0, 0, aw, t], down: [0, ah - t, aw, t] }[f.dash.dir];
        ctx.drawImage(this.danger, ...src, ...src);
      }
    }

    // 打擊停格的白光
    if (v.hitFlash > 0.35) {
      ctx.fillStyle = `rgba(255,255,255,${v.hitFlash > 0.7 ? 0.6 : 0.3})`;
      ctx.fillRect(0, 0, aw, ah);
    }
    this.drawParticles(v.particles, now, true);
  }

  drawJoystick(j) {
    const { ctx, P } = this;
    const x = j.ox / P;
    const y = j.oy / P;
    const rr = 50 / P;
    pxRing(ctx, x, y, rr, rr, '#fff', { size: 2, gap: 2 });
    const kx = R(x + j.dx * rr);
    const ky = R(y + j.dy * rr);
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(kx - 8, ky - 6, 16, 12);
    ctx.fillRect(kx - 6, ky - 8, 12, 16);
    ctx.fillStyle = PALETTE.w;
    ctx.fillRect(kx - 7, ky - 5, 14, 10);
    ctx.fillRect(kx - 5, ky - 7, 10, 14);
    ctx.fillStyle = PALETTE.M;
    ctx.fillRect(kx - 5, ky + 4, 10, 2);
  }

  // ---------- 文字層 ----------

  // 遊戲像素 → CSS 像素（算進鏡頭放大和震動）
  toCss(x, y) {
    const c = this.cam;
    return [((x - c.fx) * c.zoom + c.fx + c.sx) * this.P, ((y - c.fy) * c.zoom + c.fy + c.sy) * this.P];
  }

  drawText(v, s) {
    const g = this.fctx;
    if (!g) return;
    if (this.fxDirty) g.clearRect(0, 0, this.w, this.h);
    this.fxDirty = false;
    const now = v.now;
    const r = v.round;

    for (const p of v.particles) {
      if (p.kind !== 'text') continue;
      const age = now - p.t0;
      const k = age / p.dur;
      if (k < 0 || k > 1 || (k > 0.8 && blink(now, 14))) continue;
      const [x, y] = p.screen ? [p.px, p.py] : this.toCss(...this.toArt(p.x, p.y));
      // pop：一出現先放大一級再縮回
      const size = p.size + (p.pop && age < 0.1 ? 12 : 0);
      this.pixelText(p.text, x, y - Math.floor(k * 6) * ((p.rise ?? 48) / 6), size, p.color || '#fff');
    }

    for (const b of v.bubbles || []) {
      const age = now - b.t0;
      if (age < 0 || age > 1.8) continue;
      if (b.who === 'fisher' && this.fisherHead) this.speech(b.text, ...this.toCss(this.fisherHead[0] + 6, this.fisherHead[1] - 2), PALETTE.B, r.phase === 'fight' ? this.w * 0.3 - 12 : 0);
      else if (b.who === 'fish' && s.fish) this.speech(b.text, ...this.toCss(s.fish.x, s.fish.y - 12), PALETTE.O);
    }

    // 沒有字的時候整層藏起來，瀏覽器就不用合成它
    if (this.fxShown !== this.fxDirty) {
      this.fxShown = this.fxDirty;
      this.fx.style.display = this.fxDirty ? 'block' : 'none';
    }
  }

  // 像素字 + 粗描邊；size 用 12 的倍數筆畫才銳利
  pixelText(text, x, y, size, color) {
    const g = this.fctx;
    this.fxDirty = true;
    g.font = `${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    x = R(x);
    y = R(y);
    const u = Math.max(2, R(size / 12));
    g.fillStyle = PALETTE.k;
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) g.fillText(text, x + dx * u, y + dy * u);
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  // 對話框：像素缺角 + 小尾巴。maxW：拔河時右邊有儀表板，超過這個寬度就換行
  speech(text, x, y, color, maxW = 0) {
    const g = this.fctx;
    this.fxDirty = true;
    g.font = `16px ${FONT}`;
    const lines = [];
    for (const ch of text) {
      const last = lines[lines.length - 1];
      // 標點不要自己落在行首
      if (last === undefined || (maxW && g.measureText(last + ch).width > maxW - 16 && !'！？…～，。'.includes(ch))) lines.push(ch);
      else lines[lines.length - 1] += ch;
    }
    const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 16;
    const h = 8 + lines.length * 20;
    const left = R(Math.max(6, Math.min(this.w - w - 6, x - w / 2)));
    const top = R(Math.max(100, y - h - 8)); // 上面 100px 是分數和資訊列
    const tail = R(Math.max(left + 8, Math.min(left + w - 14, x - 3)));
    g.fillStyle = color;
    g.fillRect(left - 2, top, w + 4, h);
    g.fillRect(left, top - 2, w, h + 4);
    g.fillRect(tail - 2, top + h, 10, 4);
    g.fillRect(tail, top + h + 4, 6, 2);
    g.fillStyle = '#fffaf0';
    g.fillRect(left, top, w, h);
    g.fillRect(tail, top + h, 6, 2);
    g.fillStyle = color;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, left + 8, top + 15 + i * 20));
  }
}
