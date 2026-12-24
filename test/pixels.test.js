import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, SPRITES, ICONS, spriteRows, outlined } from '../js/pixels.js';
import { FISH, FISHERS } from '../js/data.js';

function check(name, rows) {
  const w = rows[0].length;
  rows.forEach((r, y) => {
    assert.equal(r.length, w, `${name} 第 ${y} 列寬度 ${r.length}，應該是 ${w}`);
    for (const ch of r) assert.ok(ch === '.' || PALETTE[ch], `${name} 第 ${y} 列用了調色盤沒有的顏色 ${ch}`);
  });
}

test('每張像素圖每一列一樣寬，顏色都在調色盤裡', () => {
  for (const [name, s] of Object.entries(SPRITES)) {
    check(name, s.rows);
    for (const f of ['0', '1', '0c', '1c']) check(`${name}/${f}`, spriteRows(name, f));
    for (const [x, y] of s.chomp || []) assert.ok(s.rows[y]?.[x] !== undefined, `${name} 的 chomp 超出範圍 ${x},${y}`);
  }
});

test('圖示都是 12×12', () => {
  for (const [name, rows] of Object.entries(ICONS)) {
    check(name, rows);
    assert.equal(rows.length, 12, name);
    assert.equal(rows[0].length, 12, name);
  }
});

test('每隻魚和每位漁夫都有圖', () => {
  for (const id of Object.keys(FISH)) assert.ok(SPRITES[id]?.chomp, id);
  for (const p of Object.values(FISHERS)) assert.ok(SPRITES[p.look.head], p.id);
});

test('描邊會包住整個圖案', () => {
  assert.deepEqual(outlined(['W']), ['.k.', 'kWk', '.k.']);
});
