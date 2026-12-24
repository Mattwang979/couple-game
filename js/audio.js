// 用 WebAudio 即時合成的音效和 8-bit 背景音樂，不需要音檔。

let ctx = null;
const SOUND_KEY = 'couple-fishing-sound';
const setting = { music: true, sfx: true };
try {
  Object.assign(setting, JSON.parse(localStorage.getItem(SOUND_KEY)) || {});
} catch {}

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
}

export const soundOn = (kind) => setting[kind];

// kind：'music' | 'sfx'
export function toggleSound(kind) {
  setting[kind] = !setting[kind];
  try {
    localStorage.setItem(SOUND_KEY, JSON.stringify(setting));
  } catch {}
  if (kind === 'music' && !setting.music) hush();
  return setting[kind];
}

function tone({ freq = 440, to = freq, dur = 0.15, type = 'sine', vol = 0.2, delay = 0 }) {
  if (!ctx || !setting.sfx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.25, vol = 0.25, freq = 1200, delay = 0 }) {
  if (!ctx || !setting.sfx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

const SOUNDS = {
  tap: () => tone({ freq: 660, dur: 0.06, vol: 0.1 }),
  cast: () => tone({ freq: 900, to: 300, dur: 0.35, type: 'triangle', vol: 0.12 }),
  splash: () => noise({ dur: 0.3, freq: 900 }),
  plop: () => tone({ freq: 300, to: 120, dur: 0.12, vol: 0.25 }),
  hooked: () => {
    tone({ freq: 300, to: 900, dur: 0.25, type: 'square', vol: 0.12 });
    noise({ dur: 0.4, freq: 1500, delay: 0.05 });
  },
  miss: () => tone({ freq: 400, to: 150, dur: 0.35, type: 'sawtooth', vol: 0.1 }),
  eaten: () => {
    tone({ freq: 500, dur: 0.07, type: 'square', vol: 0.1 });
    tone({ freq: 700, dur: 0.07, type: 'square', vol: 0.1, delay: 0.09 });
  },
  reel: () => tone({ freq: 1400 + Math.random() * 200, dur: 0.03, type: 'square', vol: 0.04 }),
  dash: () => noise({ dur: 0.25, freq: 2500, vol: 0.18 }),
  block: () => tone({ freq: 1200, to: 800, dur: 0.15, type: 'triangle', vol: 0.18 }),
  hit: () => tone({ freq: 200, to: 80, dur: 0.25, type: 'sawtooth', vol: 0.15 }),
  jump: () => noise({ dur: 0.5, freq: 1800, vol: 0.25 }),
  snap: () => {
    tone({ freq: 2000, to: 100, dur: 0.3, type: 'sawtooth', vol: 0.2 });
    noise({ dur: 0.2, freq: 4000, vol: 0.2 });
  },
  ult: () => [0, 0.08, 0.16, 0.24].forEach((d, i) => tone({ freq: 600 + i * 200, dur: 0.12, type: 'triangle', vol: 0.12, delay: d })),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.18, type: 'triangle', vol: 0.15, delay: i * 0.12 })),
  lose: () => [392, 330, 262].forEach((f, i) => tone({ freq: f, dur: 0.25, type: 'triangle', vol: 0.15, delay: i * 0.18 })),
  tick: () => tone({ freq: 1000, dur: 0.04, vol: 0.06 }),
  alarm: () => [0, 0.12].forEach((d) => tone({ freq: 880, to: 660, dur: 0.1, type: 'square', vol: 0.1, delay: d })),
  sonar: () => tone({ freq: 1500, to: 1400, dur: 0.6, type: 'sine', vol: 0.12 }),
  heart: () => {
    tone({ freq: 70, to: 50, dur: 0.12, vol: 0.35 });
    tone({ freq: 60, to: 45, dur: 0.12, vol: 0.25, delay: 0.16 });
  },
  creak: () => [0, 0.07, 0.14].forEach((d) => tone({ freq: 180, to: 120, dur: 0.06, type: 'sawtooth', vol: 0.12, delay: d })),
};

export function sfx(name) {
  try {
    SOUNDS[name]?.();
  } catch {}
}

export function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

// ---------- 背景音樂 ----------
// 每首歌 8 小節循環：lead 是旋律（一格 = 八分音符，- 是延長、. 是休止），
// 伴奏和低音由和弦自動產生，drums 是一小節的鼓點（k 大鼓、s 小鼓、h 鈸）。

const TRACKS = {
  menu: {
    bpm: 112,
    wave: 'square',
    vol: 0.045,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'],
    drums: 'k.h.s.h.',
    lead: 'E5 - G5 - C6 - B5 G5 A5 - C6 - G5 - - . F5 - A5 - D6 - C6 A5 G5 - - . E5 - D5 - E5 - G5 - C6 - B5 G5 A5 - C6 - E6 - D6 C6 F5 A5 G5 F5 E5 - D5 - C5 - - - . . . .',
  },
  lure: {
    bpm: 84,
    wave: 'triangle',
    vol: 0.09,
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'C'],
    drums: 'k...h...',
    lead: 'A5 - - - C6 - A5 - F5 - - - . . . . D5 - F5 - G5 - A5 - G5 - - - . . . . A5 - - - C6 - D6 - C6 - A5 - . . . . Bb5 - A5 - G5 - F5 - G5 - - - . . . .',
  },
  fight: {
    bpm: 154,
    wave: 'square',
    vol: 0.045,
    chords: ['Am', 'Am', 'F', 'G', 'Am', 'C', 'Dm', 'E'],
    drums: 'k.shk.sh',
    lead: 'A5 . A5 C6 - B5 A5 - E5 - G5 A5 - . A5 B5 C6 - C6 B5 A5 - G5 F5 G5 - B5 D6 - . D6 - E6 - D6 C6 B5 - A5 - G5 - C6 E6 - D6 C6 - D6 - F6 E6 D6 - C6 A5 B5 - G#5 - E5 - - .',
  },
};
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
const hz = (semi, oct) => 440 * 2 ** ((semi - 9) / 12 + oct - 4);

for (const t of Object.values(TRACKS)) t.notes = t.lead.split(' ');

let track = null;
let rate = 1; // 速度倍率（等魚最後 10 秒會加快）
let step = 0;
let nextAt = 0;
let bus = null;

// 換歌；傳 null 停止。每幀呼叫也沒關係，沒變就不做事
export function playMusic(name, speed = 1) {
  rate = speed;
  if (name === track) return;
  track = name;
  step = 0;
  nextAt = 0;
  hush();
}

// 把已經排好的音一起關掉
function hush() {
  if (!bus) return;
  const old = bus;
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  setTimeout(() => old.disconnect(), 400);
  bus = null;
  nextAt = 0;
}

function voice(freq, at, dur, wave, vol) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = wave;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at);
  g.gain.setValueAtTime(vol * 0.8, at + dur * 0.6);
  g.gain.linearRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.02);
}

let hiss = null;
function drum(kind, at) {
  if (kind === 'k') {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(150, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.1);
    g.gain.setValueAtTime(0.16, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
    o.connect(g).connect(bus);
    o.start(at);
    o.stop(at + 0.14);
    return;
  }
  if (!hiss) {
    hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = ctx.createBufferSource();
  const g = ctx.createGain();
  const dur = kind === 's' ? 0.09 : 0.03;
  n.buffer = hiss;
  g.gain.setValueAtTime(kind === 's' ? 0.05 : 0.018, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  n.connect(g).connect(bus);
  n.start(at);
  n.stop(at + dur);
}

function playStep(t, i, at, len) {
  const note = t.notes[i % t.notes.length];
  if (note !== '-' && note !== '.') {
    let hold = 1;
    while (t.notes[(i + hold) % t.notes.length] === '-' && hold < 8) hold++;
    voice(hz(SEMI[note.slice(0, -1)], Number(note.slice(-1))), at, len * hold * 0.92, t.wave, t.vol);
  }
  const bar = Math.floor(i / 8) % t.chords.length;
  const chord = t.chords[bar];
  const minor = chord.endsWith('m');
  const root = SEMI[minor ? chord.slice(0, -1) : chord];
  const k = i % 8;
  const tones = [0, minor ? 3 : 4, 7, 12];
  voice(hz(root + tones[k % 4], 4), at, len * 0.5, 'square', t.vol * 0.28);
  if (k % (t.bpm > 140 ? 1 : 4) === 0) voice(hz(root + (k === 4 ? 7 : 0), 2), at, len * (t.bpm > 140 ? 0.8 : 3), 'triangle', 0.11);
  const d = t.drums[k];
  if (d !== '.') drum(d, at);
}

setInterval(() => {
  if (!ctx || ctx.state !== 'running' || !track || !setting.music) return;
  if (!bus) {
    bus = ctx.createGain();
    bus.gain.value = 0.8;
    bus.connect(ctx.destination);
  }
  const t = TRACKS[track];
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const len = 30 / (t.bpm * rate);
    playStep(t, step, nextAt, len);
    step = (step + 1) % t.notes.length;
    nextAt += len;
  }
}, 90);

// 切出去就整個靜音，回來再繼續
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend();
  else ctx.resume();
});
