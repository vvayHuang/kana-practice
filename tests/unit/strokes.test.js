// 描字：判斷一筆寫得對不對（trace.js）。用筆順資料當成寫的線，再加上手寫會有的誤差

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STROKES } from '../../src/strokes.js';
import { judge, pointsOf } from '../../src/trace.js';

const CHARS = Object.entries(STROKES).map(([ch, list]) => [ch, list.map(pointsOf)]);
const MODES = ['trace', 'free'];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (pts) => pts.reduce((sum, p, i) => (i ? sum + dist(pts[i - 1], p) : 0), 0);
const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const isRing = (pts) => dist(pts[0], pts.at(-1)) < 4; // ゜ 從哪裡開始寫都可以

// 每一種模式、每個字的每一筆都跑一次；fn 回傳 false 表示不對
function everyStroke(fn) {
  for (const mode of MODES) {
    const bad = [];
    for (const [ch, strokes] of CHARS) {
      strokes.forEach((pts, i) => fn(pts, strokes, i, mode) === false && bad.push(`${ch}第${i + 1}筆`));
    }
    assert.deepEqual(bad, [], mode);
  }
}

test('照範本寫，每一筆都算對', () => {
  everyStroke((pts, strokes, i, mode) => judge(pts, strokes, i, mode) === null);
});

test('方向反了算錯', () => {
  everyStroke((pts, strokes, i, mode) => isRing(pts) || judge([...pts].reverse(), strokes, i, mode)?.why === 'reverse');
});

test('先寫了後面的筆畫算錯；゛ 的兩點先寫哪一點都可以', () => {
  everyStroke((pts, strokes, i, mode) =>
    strokes.slice(i + 1).every((later) => {
      const twoDots = lengthOf(pts) < 30 && lengthOf(later) < 30 && dist(pts[0], later[0]) < 20;
      return twoDots || judge(later, strokes, i, mode) !== null;
    }),
  );
});

test('只寫一小段、離得太遠算錯', () => {
  everyStroke((pts, strokes, i, mode) => lengthOf(pts) < 30 || judge(pts.slice(0, 14), strokes, i, mode) !== null);
  everyStroke((pts, strokes, i, mode) => judge(move(pts, 45, 20), strokes, i, mode) !== null);
});

test('該轉彎的寫成一條斜線算錯', () => {
  const strokes = STROKES['コ'].map(pointsOf);
  const line = [strokes[0][0], strokes[0].at(-1)];
  for (const mode of MODES) assert.notEqual(judge(line, strokes, 0, mode), null);
});

test('正常的手寫誤差不會被誤判', () => {
  // 固定的亂數，每次跑的結果都一樣
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const about = (n) => (random() * 2 - 1) * n;
  // 整個字平移、縮放、轉一點，每一筆再偏一點、抖一點，起筆收筆少寫一點
  const hand = (strokes, { shift, scale, turn, jitter, wobble }) => {
    const [dx, dy, size, angle] = [about(shift), about(shift), 1 + about(scale), (about(turn) * Math.PI) / 180];
    return strokes.map((pts) => {
      const [jx, jy, a, b] = [about(jitter), about(jitter), about(6), about(6)];
      return pts.slice(Math.floor(random() * 3), pts.length - Math.floor(random() * 3)).map(([px, py], k) => {
        const [x, y] = [(px - 54.5) * size, (py - 54.5) * size];
        return [
          54.5 + x * Math.cos(angle) - y * Math.sin(angle) + dx + jx + wobble * Math.sin(k / 5 + a),
          54.5 + x * Math.sin(angle) + y * Math.cos(angle) + dy + jy + wobble * Math.cos(k / 6 + b),
        ];
      });
    });
  };
  const style = {
    trace: { shift: 4, scale: 0.06, turn: 4, jitter: 3, wobble: 2 },
    free: { shift: 9, scale: 0.18, turn: 7, jitter: 4, wobble: 2.5 }, // 沒有範本可以對，差得比較多
  };
  for (const mode of MODES) {
    let total = 0;
    let wrong = 0;
    for (const [, strokes] of CHARS) {
      for (let round = 0; round < 20; round++) {
        hand(strokes, style[mode]).forEach((pts, i) => {
          total++;
          if (judge(pts, strokes, i, mode)) wrong++;
        });
      }
    }
    assert.ok(wrong / total < 0.005, `${mode}：${total} 筆誤判了 ${wrong} 筆`);
  }
});
