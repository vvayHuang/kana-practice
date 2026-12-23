// 用筆順資料畫字：描字的習字格和列印的習字帖共用。

import { isSmallKana } from './kana.js';
import { STROKES } from './strokes.js';
import { pointsOf } from './trace.js';

export const SIZE = 109; // 一格的大小，和筆順資料一樣

// 一個字的所有筆畫；拗音是兩格，小的ゃゅょ靠在格子左下（和稿紙的寫法一樣）。
// 算過的記起來：一次印幾十張習字帖時，同一個字會用到很多次
const known = new Map();
export function strokesOf(text) {
  if (!known.has(text)) known.set(text, build(text));
  return known.get(text);
}

function build(text) {
  return [...text].flatMap((ch, i) => {
    let list = STROKES[ch].map((d) => ({ d, pts: pointsOf(d) }));
    if (!i) return list;
    const all = list.flatMap((s) => s.pts);
    const dx = SIZE * i + (isSmallKana(ch) ? 14 - Math.min(...all.map((p) => p[0])) : 0);
    const dy = isSmallKana(ch) ? 96 - Math.max(...all.map((p) => p[1])) : 0;
    list = list.map(({ d }) => {
      const moved = d.replace(/^M([\d.]+),([\d.]+)/, (_, x, y) => `M${(+x + dx).toFixed(1)},${(+y + dy).toFixed(1)}`);
      return { d: moved, pts: pointsOf(moved) };
    });
    return list;
  });
}
