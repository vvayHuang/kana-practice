// 列印習字帖：排版（worksheet.js）和 PDF（pdf.js）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL, BY_KANA, display } from '../../src/kana.js';
import { pointsOf } from '../../src/trace.js';
import { STROKES } from '../../src/strokes.js';
import { PAGE, SIZES, layout, sheetSVG } from '../../src/worksheet.js';
import { pathPDF, toPDF } from '../../src/pdf.js';

const EVERY = ['hira', 'kata'].flatMap((script) => ALL.map((item) => ({ item, script })));
const picks = (text, script = 'hira') => text.split(' ').map((kana) => ({ item: BY_KANA[kana], script }));
const USUAL = { size: 'mid', rows: 1, trace: 'half' };
const STYLES = Object.keys(SIZES).flatMap((size) =>
  [1, 2, 3].flatMap((rows) => ['few', 'half', 'all'].map((trace) => ({ size, rows, trace }))),
);

// 一條路徑的範圍 [左, 上, 右, 下]。同一個字會畫很多次，算過的記起來
const known = new Map();
function extent(d) {
  if (!known.has(d)) {
    const pts = d
      .split(/(?=M)/)
      .flatMap((s) => (s.includes('c') ? pointsOf(s) : s.match(/[\d.]+,[\d.]+/g).map((p) => p.split(',').map(Number))));
    known.set(d, [Math.min, Math.max].flatMap((fn) => [0, 1].map((k) => fn(...pts.map((p) => p[k])))));
  }
  return known.get(d);
}

// 一個 op 畫到的範圍（公釐）
function boxOf(o) {
  if (o.text) return [o.x, o.y - o.size * 0.75, o.x + o.size * 0.6, o.y];
  const half = (o.w * o.s) / 2;
  return extent(o.d).map((v, k) => (k % 2 ? o.y : o.x) + v * o.s + (k < 2 ? -half : half));
}
const romajiOn = (ops) => ops.filter((o) => o.text && /^[a-z]+$/.test(o.text)).map((o) => o.text);
const numbersOn = (ops) => ops.filter((o) => o.halo);

test('每種設定：選的字都印出來、照順序，而且不超出紙的邊界', () => {
  for (const style of STYLES) {
    const pages = layout(EVERY, style);
    const name = JSON.stringify(style);
    assert.deepEqual(pages.flatMap(romajiOn), EVERY.map((p) => p.item.romaji), name);
    for (const ops of pages) {
      const boxes = ops.map(boxOf);
      const edge = [0, 1, 2, 3].map((k) => Math[k < 2 ? 'min' : 'max'](...boxes.map((b) => b[k])));
      // 印表機印不到紙邊 6 公釐以內的地方
      assert.ok(edge[0] >= 6 && edge[1] >= 6 && edge[2] <= PAGE.w - 6 && edge[3] <= PAGE.h - 6, `${name} ${edge}`);
    }
  }
});

test('字越大、行數越多，一張放得越少；沒選字就沒有紙', () => {
  const count = (more) => layout(EVERY, { ...USUAL, ...more }).length;
  const onFirst = (size) => romajiOn(layout(EVERY, { ...USUAL, size })[0]).length;
  assert.deepEqual(['big', 'mid', 'small'].map(onFirst), [7, 8, 9]);
  assert.ok(count({ size: 'small' }) < count({ size: 'mid' }) && count({ size: 'mid' }) < count({ size: 'big' }));
  assert.ok(count({ rows: 1 }) < count({ rows: 2 }) && count({ rows: 2 }) < count({ rows: 3 }));
  assert.equal(layout([], USUAL).length, 0);
});

test('範本標出每一筆的號碼，號碼之間不會擠在一起', () => {
  for (const pick of EVERY) {
    const text = display(pick.item, pick.script);
    const numbers = numbersOn(layout([pick], USUAL)[0]);
    const strokes = [...text].reduce((sum, ch) => sum + STROKES[ch].length, 0);
    assert.deepEqual(numbers.map((o) => o.text), Array.from({ length: strokes }, (_, i) => String(i + 1)), text);
    const near = numbers.flatMap((a, i) => numbers.slice(0, i).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
    // 一個數字寬 1 公釐左右，中間至少要空一點
    assert.ok(Math.min(...near, 9) > 1.2, `${text} 的號碼太近：${Math.min(...near)}`);
  }
});

test('淺色字：少、一半、整行越來越多；整行就沒有空白格', () => {
  const pale = (trace, kana = 'あ') => layout(picks(kana), { ...USUAL, trace })[0].filter((o) => o.tone === 'trace').length;
  assert.deepEqual(['few', 'half', 'all'].map((t) => pale(t)), [3, 5, 9]); // 一行 10 格，第一格是範本
  assert.deepEqual(['few', 'half', 'all'].map((t) => pale(t, 'きゃ')), [1, 2, 4]); // 拗音兩格一組，一行 5 組
});

test('SVG 沒有壞掉的數字', () => {
  for (const ops of layout(EVERY, USUAL)) assert.doesNotMatch(sheetSVG(ops, '習字帖'), /NaN|undefined|Infinity/);
});

test('PDF 的路徑和筆順資料畫在同一個地方', () => {
  for (const [ch, list] of Object.entries(STROKES)) {
    for (const d of list) {
      const end = pathPDF(d).split('\n').at(-1).split(' ').slice(-3, -1).map(Number);
      pointsOf(d).at(-1).forEach((v, k) => assert.ok(Math.abs(v - end[k]) < 0.01, ch));
    }
  }
});

test('PDF 的格式：目錄指到對的位置、長度正確、一張紙一頁', () => {
  const pages = layout(EVERY, USUAL);
  const pdf = toPDF(pages);
  assert.match(pdf, /^[\n -~]*$/, '只能有 ASCII，長度才等於位元組數');
  assert.doesNotMatch(pdf, /NaN|undefined|Infinity/);
  const start = Number(pdf.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.ok(pdf.startsWith('xref\n', start));
  const entries = [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  entries.forEach((at, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj\n`, at), `第 ${i + 1} 個`));
  assert.equal(entries.length, 5 + pages.length * 2);
  assert.equal(pdf.match(/\/Type \/Page /g).length, pages.length);
  for (const m of pdf.matchAll(/\/Length (\d+) >>\nstream\n/g)) {
    assert.ok(pdf.startsWith('\nendstream', m.index + m[0].length + Number(m[1])));
  }
});
