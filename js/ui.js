// 對戰以外的畫面：賭注設定、猜拳、選角、揭曉、單局結算、總結算與懲罰輪盤。

import { FISH, FISHERS, REASONS } from './data.js';
import { rolesFor, sideOf, other, loserOf } from './match.js';
import { sfx } from './audio.js';
import { esc, icon, portrait } from './icons.js';
import { PALETTE } from './pixels.js';

const $ = (id) => document.getElementById(id);
const RPS = ['rock', 'paper', 'scissors'];
const RPS_LABEL = { rock: '石頭', paper: '布', scissors: '剪刀' };
const WHEEL_COLORS = ['#ff8a8f', '#ffe867', '#8bd46a', '#8be9fd', '#cfa8ff', '#ffb066', '#7df0d6', '#ffc6d9'];

// 選角畫面的能力格（1～5）
const STATS = {
  fish: [
    ['速度', (c) => (c.speed - 0.3) * 60],
    ['力氣', (c) => 3 + (c.pull - 1) * 7],
    ['隱身', (c) => 6 - c.shadow * 15],
    ['分數', (c) => (c.weight - 80) / 14],
  ],
  fisher: [
    ['收線', (c) => 3 + (c.reel - 1) * 7],
    ['韌性', (c) => 3 + (c.snapAt - 100) / 7],
    ['偵查', (c) => 2 + c.shadowBonus * 21],
    ['魚餌', (c) => 3 + (c.baits - 5) * 2],
  ],
};

function statRow([label, fn], c) {
  const n = Math.max(1, Math.min(5, Math.round(fn(c))));
  return `<div class="stat">${label}<span class="pips" role="img" aria-label="${n} / 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></div>`;
}

export class Screens {
  constructor({ send, me }) {
    this.send = send;
    this.me = me;
    this.keys = {};
    this.selected = null;
    this.selectRound = -1;
    this.wheelShown = 0;
    this.wheelAngle = 0;
    this.bind();
  }

  // 只有內容真的改變時才重畫，避免輸入框被清掉
  paint(id, key, html) {
    if (this.keys[id] === key) return false;
    this.keys[id] = key;
    $(id).innerHTML = html;
    return true;
  }

  render(m) {
    this.match = m;
    if (m.screen !== 'final') this.finalCheered = false;
    const fn = {
      setup: this.setup,
      rps: this.rps,
      select: this.select,
      reveal: this.reveal,
      roundEnd: this.roundEnd,
      final: this.final,
    }[m.screen];
    if (fn) fn.call(this, m);
  }

  // ---------- 賭注設定 ----------

  setup(m) {
    const isHost = this.me === 'host';
    const items = m.penalties
      .map((p, i) => `<li><span>${esc(p)}</span>${isHost ? `<button class="x" data-act="del-penalty" data-i="${i}" aria-label="刪除 ${esc(p)}">${icon('cross')}</button>` : ''}</li>`)
      .join('');
    const key = JSON.stringify([m.penalties, m.names]);
    this.paint('s-setup', key, `
      <div class="panel">
        <div class="vs-names">${esc(m.names.host)} ${icon('heart')} ${esc(m.names.guest)}</div>
        <h2>輸的人要…</h2>
        <p class="hint">${isHost ? '設定懲罰輪盤，最後輸的人要轉！' : '房主正在設定懲罰輪盤…'}</p>
        <ul class="penalty-list">${items || '<li><span class="hint">沒有懲罰，純比賽！</span></li>'}</ul>
        ${isHost ? `
          <div class="add-row">
            <input id="penalty-input" maxlength="30" placeholder="自己加一個懲罰" aria-label="自己加一個懲罰">
            <button class="btn small" data-act="add-penalty">新增</button>
          </div>
          <button class="btn big primary" data-act="start">開始對戰！</button>` : '<p class="hint">等房主按開始…</p>'}
      </div>`);
  }

  // ---------- 猜拳 ----------

  rps(m) {
    const mine = m.rps[this.me];
    const op = other(this.me);
    const key = JSON.stringify([m.rps, m.rpsWinner]);
    let body;
    if (m.rpsWinner) {
      const text = m.rpsWinner === 'tie' ? '平手！再一次' : m.rpsWinner === this.me ? '你贏了！你先當漁夫' : `${esc(m.names[op])} 先當漁夫，你先當魚`;
      body = `
        <div class="rps-result">${icon(m.rps[this.me], 6)}<span>VS</span>${icon(m.rps[op], 6)}</div>
        <h2>${text}</h2>`;
    } else {
      body = `
        <div class="rps-row">
          ${RPS.map((k) => `<button class="rps-btn ${mine === k ? 'chosen' : ''}" data-act="rps" data-pick="${k}" aria-label="${RPS_LABEL[k]}" ${mine ? 'disabled' : ''}>${icon(k, 4)}</button>`).join('')}
        </div>
        <p class="hint">${mine ? `你出了${RPS_LABEL[mine]}，等對方…` : '贏的人先當漁夫'}</p>`;
    }
    if (this.paint('s-rps', key, `<div class="panel"><h2>猜拳！</h2>${body}</div>`) && m.rpsWinner) sfx(m.rpsWinner === this.me ? 'win' : 'tap');
  }

  // ---------- 選角 ----------

  select(m) {
    if (this.selectRound !== m.roundNo + m.roundSerial * 100) {
      this.selectRound = m.roundNo + m.roundSerial * 100;
      this.selected = null;
    }
    const side = sideOf(m, this.me);
    const table = side === 'fisher' ? FISHERS : FISH;
    if (!this.selected) this.selected = Object.keys(table)[0];
    const picked = m.picks[this.me];
    const opReady = !!m.picks[other(this.me)];
    const last = m.roundNo === m.totalRounds - 1;
    const sel = picked || this.selected;
    const key = JSON.stringify([m.roundNo, m.roundSerial, side, picked, opReady, this.selected]);
    const c = table[sel];
    const cards = Object.values(table).map((x) => `
      <button class="card ${side} ${sel === x.id ? 'selected' : ''}" data-act="card" data-id="${x.id}" aria-label="${esc(x.name)}" ${picked ? 'disabled' : ''}>${portrait(x.id, 2)}</button>`).join('');
    const foot = picked
      ? `<p>已選 ${esc(c.name)}，等對方選…${opReady ? '' : '<br>（對方看不到你選什麼）'}</p>
         <button class="btn ghost" data-act="unpick">改選</button>`
      : '<button class="btn big primary" data-act="confirm">就決定是你了！</button>';
    this.paint('s-select', key, `
      <div class="select-wrap">
        <div class="select-head">
          <span class="role-badge">${icon(side === 'fisher' ? 'rod' : 'fish')}這局你是${side === 'fisher' ? '漁夫' : '魚'}</span>
          <span>${last ? '<span class="x2">最後一局 ×2</span>' : `第 ${m.roundNo + 1} / ${m.totalRounds} 局`}</span>
        </div>
        <div class="cards">${cards}</div>
        <div class="stage ${side}">
          <div class="stage-name">${esc(c.name)}<small>${esc(c.tag)}${side === 'fish' ? ` · ${c.weight} 分` : ''}</small></div>
          ${portrait(c.id, side === 'fisher' ? 3 : 4, true)}
        </div>
        <div class="panel dialog ${side}">
          <div class="stats">${STATS[side].map((x) => statRow(x, c)).join('')}</div>
          <div class="line"><b>被動</b><span>${esc(c.passive)}</span></div>
          <div class="line"><b>大招</b><span>${icon('star')}${esc(c.ult.name)}：${esc(c.ult.desc)}</span></div>
        </div>
        <div class="select-foot">${foot}</div>
        ${opReady && !picked ? `<div class="select-foot"><p>${icon('check')} 對方選好了</p></div>` : ''}
      </div>`);
  }

  // ---------- 揭曉 ----------

  reveal(m) {
    const r = m.round;
    const roles = rolesFor(m);
    const P = FISHERS[r.fisher];
    const F = FISH[r.fish];
    const key = `${r.serial}`;
    if (this.paint('s-reveal', key, `
      <div class="reveal">
        <div class="side a">
          ${portrait(P.id, 3)}
          <div class="info"><h2>${esc(P.name)}</h2><div>${icon('rod')} ${esc(m.names[roles.fisher])}</div><div class="ult">${esc(P.ult.name)}</div></div>
        </div>
        <div class="side b">
          ${portrait(F.id, 5)}
          <div class="info"><h2>${esc(F.name)}</h2><div>${icon('fish')} ${esc(m.names[roles.fish])}</div><div class="ult">${esc(F.ult.name)}</div></div>
        </div>
        <div class="vs">VS</div>
      </div>`)) sfx('ult');
  }

  // ---------- 單局結算 ----------

  scoreBoard(m) {
    const op = other(this.me);
    return `
      <div class="big-score">
        <div class="me">${esc(m.names[this.me])}<b>${m.scores[this.me]}</b></div>
        <div>:</div>
        <div>${esc(m.names[op])}<b>${m.scores[op]}</b></div>
      </div>`;
  }

  describe(m, h) {
    const P = FISHERS[h.fisher];
    const F = FISH[h.fish];
    if (h.winnerSide === 'fisher') {
      return h.reason === 'caught'
        ? `${esc(m.names[h.fisherId])}（${esc(P.name)}）釣到了${esc(F.name)}`
        : `${esc(m.names[h.fishId])}（${esc(F.name)}）餓暈被撈走`;
    }
    return `${esc(m.names[h.fishId])}（${esc(F.name)}）逃走：${esc(REASONS[h.reason])}`;
  }

  roundEnd(m) {
    const h = m.history[m.history.length - 1];
    const iWin = h.winnerId === this.me;
    const key = JSON.stringify([m.roundNo, m.roundSerial, m.ready]);
    const lastRound = m.roundNo + 1 >= m.totalRounds;
    this.paint('s-roundEnd', key, `
      <div class="panel">
        <h2>${iWin ? '這局你贏了！' : '這局輸了…'}</h2>
        <div class="podium ${h.winnerSide}">${portrait(h.winnerSide === 'fisher' ? h.fisher : h.fish, h.winnerSide === 'fisher' ? 2 : 4, true)}</div>
        <p>${this.describe(m, h)}</p>
        <div class="points">${esc(m.names[h.winnerId])} +${h.points}</div>
        ${this.scoreBoard(m)}
        ${m.ready[this.me]
          ? `<p class="hint">等對方準備…</p>`
          : `<button class="btn big primary" data-act="ready">${lastRound ? '看總結算' : '下一局（交換角色）'}</button>`}
        ${m.ready[other(this.me)] && !m.ready[this.me] ? '<p class="hint">對方已經準備好了！</p>' : ''}
      </div>`);
  }

  // ---------- 總結算 ----------

  final(m) {
    const loser = loserOf(m);
    const op = other(this.me);
    const canSpin = !m.wheel && m.penalties.length && (!loser || loser === this.me);
    const key = JSON.stringify([m.scores, m.wheel, m.ready, m.penalties]);
    const title = !loser ? '平手！' : loser === this.me ? `${esc(m.names[op])} 贏了！` : '你贏了！';
    const history = m.history.map((h) => `
      <li class="${h.winnerId === this.me ? 'win' : ''}">
        <span class="r">${h.roundNo + 1}</span>
        <span class="desc">${this.describe(m, h)}</span>
        <b>+${h.points}</b>
      </li>`).join('');
    let wheel = '';
    if (m.penalties.length) {
      const who = loser ? (loser === this.me ? '你' : esc(m.names[loser])) : '你們兩個';
      wheel = `
        <h3>懲罰輪盤：${who}要轉！</h3>
        <div class="wheel-wrap"><canvas id="wheel" width="132" height="132"></canvas><canvas id="wheel-text" width="792" height="792"></canvas><div class="pointer">${icon('arrowDown', 3)}</div></div>
        <div class="penalty-result" id="penalty-result"></div>
        ${canSpin ? '<button class="btn big primary" data-act="spin">轉！</button>' : m.wheel ? '' : `<p class="hint">等 ${esc(m.names[loser])} 轉輪盤…</p>`}`;
    }
    const painted = this.paint('s-final', key, `
      <div class="panel">
        ${icon(!loser ? 'heart' : loser === this.me ? 'cry' : 'trophy', 5)}
        <h2>${title}</h2>
        ${this.scoreBoard(m)}
        <ul class="history">${history}</ul>
        ${wheel}
        ${m.ready[this.me]
          ? '<p class="hint">等對方…</p>'
          : `<button class="btn big" data-act="rematch">${icon('retry')}再來一場</button>`}
        <button class="btn ghost" data-act="home">回首頁</button>
      </div>`);
    if (!painted) return;
    if (m.penalties.length) {
      this.drawWheel(m.penalties, this.wheelAngle);
      if (m.wheel && m.wheel.spin !== this.wheelShown) {
        this.wheelShown = m.wheel.spin;
        this.spinWheel(m.penalties, m.wheel.index);
      } else if (m.wheel) {
        $('penalty-result').textContent = m.penalties[m.wheel.index];
      }
    }
    if (!this.finalCheered) {
      this.finalCheered = true;
      sfx(loser === this.me ? 'lose' : 'win');
    }
  }

  // 輪盤底圖是低解析度逐像素上色（邊緣才是硬的），文字畫在上面另一張高解析度畫布
  drawWheel(items, angle) {
    const c = $('wheel');
    if (!c) return;
    const n = items.length;
    const TAU = Math.PI * 2;
    const size = c.width;
    const mid = (size - 1) / 2;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    this.wheelRgb ||= [...WHEEL_COLORS, PALETTE.k, PALETTE.M, PALETTE.n, '#ffffff'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    const [INK, HI, WOOD, WHITE] = this.wheelRgb.slice(WHEEL_COLORS.length);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - mid, y - mid);
        if (d > 65.5) continue;
        let col;
        if (d > 64 || (d > 57 && d < 58.5)) col = INK;
        else if (d >= 58.5) col = Math.floor(((Math.atan2(y - mid, x - mid) + TAU) / TAU) * 24) % 2 ? HI : WOOD;
        else if (d < 7) col = d < 5 ? WHITE : INK;
        else {
          const a = (((Math.atan2(y - mid, x - mid) + Math.PI / 2 - angle) % TAU) + TAU) % TAU;
          const u = (a / TAU) * n;
          const edge = Math.min(u % 1, 1 - (u % 1)) * (TAU / n) * d;
          col = n > 1 && edge < 0.7 ? INK : this.wheelRgb[this.wheelColor(Math.floor(u) % n, n)];
        }
        const o = (y * size + x) * 4;
        [img.data[o], img.data[o + 1], img.data[o + 2]] = col;
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);

    const t = $('wheel-text');
    const ctx = t.getContext('2d');
    ctx.clearRect(0, 0, t.width, t.height);
    ctx.save();
    ctx.translate(t.width / 2, t.height / 2);
    ctx.rotate(angle - Math.PI / 2);
    ctx.fillStyle = PALETTE.k;
    ctx.font = '36px "Fusion Pixel TC", "PingFang TC", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate(((i + 0.5) / n) * TAU);
      const label = [...items[i]].length > 8 ? [...items[i]].slice(0, 7).join('') + '…' : items[i];
      ctx.fillText(label, 330, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // 相鄰兩格（包含頭尾相接）不要同色
  wheelColor(i, n) {
    const k = WHEEL_COLORS.length;
    return i === n - 1 && n % k === 1 && n > 1 ? 3 : i % k;
  }

  spinWheel(items, index) {
    const n = items.length;
    // 讓第 index 格的中間停在正上方
    const target = -((index + 0.5) / n) * Math.PI * 2;
    const start = this.wheelAngle % (Math.PI * 2);
    const end = target - Math.PI * 2 * 6;
    const t0 = performance.now();
    const dur = 3500;
    let lastTick = -1;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      this.wheelAngle = start + (end - start) * ease;
      this.drawWheel(items, this.wheelAngle);
      const seg = Math.floor((-this.wheelAngle / (Math.PI * 2)) * n);
      if (seg !== lastTick) {
        lastTick = seg;
        sfx('tick');
      }
      if (p < 1) requestAnimationFrame(step);
      else {
        const el = $('penalty-result');
        if (el) el.textContent = items[index];
        sfx('win');
      }
    };
    requestAnimationFrame(step);
  }

  // ---------- 點擊 ----------

  bind() {
    document.getElementById('app').addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const act = el.dataset.act;
      const m = this.match;
      switch (act) {
        case 'add-penalty': {
          const input = $('penalty-input');
          const v = input.value.trim();
          if (!v || !m) return;
          this.send({ a: 'penalties', list: [...m.penalties, v] });
          break;
        }
        case 'del-penalty':
          if (m) this.send({ a: 'penalties', list: m.penalties.filter((_, i) => i !== Number(el.dataset.i)) });
          break;
        case 'start':
          this.send({ a: 'start' });
          break;
        case 'rps':
          sfx('tap');
          this.send({ a: 'rps', pick: el.dataset.pick });
          break;
        case 'card':
          sfx('tap');
          this.selected = el.dataset.id;
          if (m) this.select(m);
          break;
        case 'confirm':
          if (this.selected) this.send({ a: 'pick', id: this.selected });
          break;
        case 'unpick':
          this.send({ a: 'unpick' });
          break;
        case 'ready':
          this.send({ a: 'ready' });
          break;
        case 'spin':
          this.send({ a: 'spin' });
          break;
        case 'rematch':
          this.send({ a: 'rematch' });
          break;
        case 'resume':
          this.send({ a: 'resume' });
          break;
      }
    });
    document.getElementById('app').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.id === 'penalty-input') {
        e.preventDefault();
        document.querySelector('[data-act="add-penalty"]')?.click();
      }
    });
  }
}
