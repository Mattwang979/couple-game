// 介面用的像素圖示和角色立繪：啟動時把圖庫轉成 CSS class，HTML 裡直接寫
// <i class="px px-rod"></i> 就會出現；放大倍率用 --s 控制（一個像素等於幾個 CSS 像素）。

import { ICONS, PALETTE, iconCanvas, pix } from './pixels.js';
import { FISH, FISHERS } from './data.js';
import { fisherPose, drawFisherman, pxCurve } from './characters.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const icon = (name, scale) => `<i class="px px-${name}"${scale ? ` style="--s:${scale}px"` : ''}></i>`;

// 會動的角色立繪；cheer = 選中時的歡呼動作
export const portrait = (id, scale = 2, cheer = false) => `<i class="px pc-${id}${cheer ? ' cheer' : ''}" style="--s:${scale}px"></i>`;

// 文字裡的 :name: 換成圖示，其他照常跳脫
export function rich(text) {
  return esc(text).replace(/:([a-zA-Z]+):/g, (all, name) => (ICONS[name] ? icon(name) : all));
}

const W = 72;
const H = 62;

function sheet(w, h, frames) {
  const c = document.createElement('canvas');
  c.width = w * frames.length;
  c.height = h;
  const g = c.getContext('2d');
  frames.forEach((draw, i) => {
    g.save();
    g.beginPath();
    g.rect(i * w, 0, w, h);
    g.clip();
    g.translate(i * w, 0);
    draw(g);
    g.restore();
  });
  return c;
}

function fisherFrame(look, pose) {
  return (g) => {
    const body = drawFisherman(g, look, pose, 26, H - 3, 1);
    const [x, y] = body.grip;
    const a = pose.rodAngle;
    const tip = [x + Math.cos(a) * 36, y + Math.sin(a) * 36];
    const mid = [x + Math.cos(a - 0.12) * 20, y + Math.sin(a - 0.12) * 20];
    pxCurve(g, [x, y], mid, tip, 3, PALETTE.k);
    pxCurve(g, [x, y], mid, tip, 1, PALETTE.M);
  };
}

function fishFrame(id, frame, dy) {
  return (g) => {
    const c = pix(id, frame);
    g.drawImage(c, (36 - c.width) >> 1, ((26 - c.height) >> 1) + dy);
  };
}

function inkImage() {
  const c = document.createElement('canvas');
  c.width = 98;
  c.height = 210;
  const g = c.getContext('2d');
  const blobs = [[30, 62, 26], [66, 104, 32], [40, 150, 25], [76, 48, 17], [16, 116, 18], [84, 160, 15], [52, 26, 11]];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      let d = 9;
      for (const [bx, by, r] of blobs) d = Math.min(d, Math.hypot(x - bx, y - by) - r - 3 * Math.sin(Math.atan2(y - by, x - bx) * 7));
      if (d < 0) g.fillStyle = d < -4 ? '#1a1228' : '#2a1f3d';
      else if ((x + y) % 2 === 0) g.fillStyle = 'rgba(26,18,40,0.85)';
      else g.fillStyle = 'rgba(26,18,40,0.45)';
      g.fillRect(x, y, 1, 1);
    }
  }
  return c.toDataURL();
}

export function installPixelStyles() {
  const css = [];
  for (const name of Object.keys(ICONS)) {
    const c = iconCanvas(name);
    css.push(`.px-${name}{--w:${c.width};--h:${c.height};background-image:url(${c.toDataURL()})}`);
  }
  const rule = (id, w, h, frames, cheer) => {
    css.push(`.pc-${id}{--w:${w};--h:${h};background-image:url(${sheet(w, h, frames).toDataURL()})}`);
    css.push(`.pc-${id}.cheer{background-image:url(${sheet(w, h, cheer).toDataURL()})}`);
  };
  for (const f of Object.values(FISHERS)) {
    const idle = fisherPose({ state: 'idle', now: 0 });
    const win = fisherPose({ state: 'win', t: 0, now: 0 });
    rule(f.id, W, H,
      [fisherFrame(f.look, { ...idle, bounce: 0 }), fisherFrame(f.look, { ...idle, bounce: 1 })],
      [fisherFrame(f.look, { ...win, mood: null, bounce: 0 }), fisherFrame(f.look, { ...win, bounce: 4 })]);
  }
  for (const id of Object.keys(FISH)) {
    rule(id, 36, 26, [fishFrame(id, '0', 0), fishFrame(id, '1', 1)], [fishFrame(id, '0c', -2), fishFrame(id, '1', 1)]);
  }
  css.push(`:root{--ink-img:url(${inkImage()})}`);
  const el = document.createElement('style');
  el.textContent = css.join('\n');
  document.head.append(el);

  // 分頁圖示
  const fish = iconCanvas('fish');
  const c = document.createElement('canvas');
  c.width = 56;
  c.height = 56;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(fish, 0, 0, 56, 56);
  document.querySelector('link[rel="icon"]').href = c.toDataURL();
}
