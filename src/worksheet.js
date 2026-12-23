// 習字帖的排版：一張 A4 上每個字、每條格線畫在哪裡，單位都是公釐，原點在紙的左上角。
//
// 排好的一張紙是一串 op，一個 op 畫一條線（可以有很多筆）或一段字：
//   { d, x, y, s, w, tone, dash, cap }  d 是 M、L、c 的路徑，移到 (x, y)、放大 s 倍；w 是放大前的線寬
//   { text, x, y, size, tone, bold, halo }  y 是字的底線
// 畫面和列印用 sheetSVG 畫，PDF 用 pdf.js 畫，兩邊讀的是同一串 op，所以看到的就是印出來的。
//
// 紙上的假名都用筆順資料的線畫，英文和數字用 Helvetica。這樣 PDF 不用附字型檔，所以紙上不能寫中文。

import { display } from './kana.js';
import { SIZE as UNIT, strokesOf } from './glyph.js';

export const PAGE = { w: 210, h: 297 };

export const SIZES = { big: 8, mid: 10, small: 12 }; // 一行幾格；拗音一個字兩格，所以都是雙數
const TRACE = { few: 0.3, half: 0.5, all: 1 }; // 範本後面有多少格是淺色的字，其他是空白格

const LEFT = 12;
const WIDTH = PAGE.w - LEFT * 2;
const TOP = 27; // 上面是寫名字和日期的地方
const BOTTOM = 284; // 下面是筆順資料的來源和頁碼
const STRIP = 9.5; // 每個字上面一條，寫拼音和分解筆順
const GAP = 4;
const STEP = 7.5; // 分解筆順一格多大
const STEP_X = 22; // 分解筆順從哪裡開始，前面寫拼音

// 灰階，0 是黑、1 是白。只用黑和灰，黑白印表機印出來才一樣
const TONE = { ink: 0.08, frame: 0.25, cell: 0.55, guide: 0.72, done: 0.68, trace: 0.76, note: 0.4 };

const DIGIT = 0.556; // Helvetica 的數字，寬是字級的幾倍
const MIDDLE = 0.36; // 數字的一半高

// ---------- 畫的東西 ----------

const line = (d, w, tone, more) => ({ d, x: 0, y: 0, s: 1, w, tone, ...more });
const n = (v) => +v.toFixed(2);
const hline = (x1, x2, y) => `M${n(x1)},${n(y)}L${n(x2)},${n(y)}`;
const vline = (x, y1, y2) => `M${n(x)},${n(y1)}L${n(x)},${n(y2)}`;

// 一個字，每一格 size 公釐
const glyph = (strokes, x, y, size, tone, w = 7) => ({
  d: strokes.map((s) => s.d).join(''),
  x: n(x),
  y: n(y),
  s: size / UNIT,
  w,
  tone,
  cap: true,
});

// 筆順號碼的位置：在起點旁邊繞一圈，找最空的地方。
// 不要壓到筆畫，不要離別的號碼太近（才不會看成一個兩位數），都差不多空的話就放在起筆的前面
const AWAY = 10; // 離起點多遠
const spots = new WeakMap(); // 算過的記起來
function numbersAt(strokes, cells) {
  if (!spots.has(strokes)) spots.set(strokes, findSpots(strokes, cells));
  return spots.get(strokes);
}

function findSpots(strokes, cells) {
  const ink = strokes.flatMap((s) => s.pts);
  const placed = [];
  for (const { pts } of strokes) {
    const [[x, y], next] = [pts[0], pts[5]];
    const back = Math.atan2(y - next[1], x - next[0]);
    let best = null;
    for (let turn = 0; turn < 24; turn++) {
      const angle = back + (turn * Math.PI) / 12;
      const at = [x + Math.cos(angle) * AWAY, y + Math.sin(angle) * AWAY];
      const near = (list) => Math.min(...list.map((p) => Math.hypot(p[0] - at[0], p[1] - at[1])));
      const out = Math.max(0, 7 - at[0], at[0] - UNIT * cells + 7, 7 - at[1], at[1] - UNIT + 7);
      const cost =
        Math.min(turn, 24 - turn) * 0.25 + // 離起筆的前面多遠
        Math.max(0, 8.5 - near(ink)) * 2 +
        Math.max(0, 11 - near(placed)) * 3 +
        out * 5;
      if (!best || cost < best.cost) best = { cost, at };
    }
    placed.push(best.at);
  }
  return placed;
}

// 範本：墨色的字，每一筆的起點標號碼
function model(strokes, cells, x, y, size) {
  const k = size / UNIT;
  const font = Math.max(11 * k, 1.9); // 格子小的時候，號碼還是要看得到
  return [
    glyph(strokes, x, y, size, 'ink'),
    ...numbersAt(strokes, cells).map(([cx, cy], i) => ({
      text: String(i + 1),
      x: n(x + cx * k - (font * DIGIT) / 2),
      y: n(y + cy * k + font * MIDDLE),
      size: n(font),
      tone: 'ink',
      bold: true,
      halo: n(3 * k), // 數字外面留一圈白，壓到線也看得清楚
    })),
  ];
}

// 幾行格子，每一格中間有十字虛線。unit：幾格一組（拗音兩格），組和組之間的線深一點
function grid(y, rows, cols, unit = 1) {
  const size = WIDTH / cols;
  const [right, end] = [LEFT + WIDTH, y + rows * size];
  const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
  const inner = (deep) =>
    range(cols - 1, (i) => ((i + 1) % unit === 0) === deep ? vline(LEFT + (i + 1) * size, y, end) : '');
  return [
    line(
      range(rows, (i) => hline(LEFT, right, y + (i + 0.5) * size)) + range(cols, (i) => vline(LEFT + (i + 0.5) * size, y, end)),
      0.15,
      'guide',
      { dash: [0.9, 0.9] },
    ),
    ...(unit > 1 ? [line(inner(false), 0.15, 'cell')] : []),
    line(range(rows - 1, (i) => hline(LEFT, right, y + (i + 1) * size)) + inner(true), 0.2, unit > 1 ? 'frame' : 'cell'),
    line(hline(LEFT, right, y) + vline(right, y, end) + hline(right, LEFT, end) + vline(LEFT, end, y), 0.4, 'ink', { cap: true }),
  ];
}

// 一個字：上面一條寫拼音和分解筆順，下面幾行格子
function block({ item, script }, y, { cols, rows, trace }) {
  const text = display(item, script);
  const unit = [...text].length;
  const strokes = strokesOf(text);
  const size = WIDTH / cols;
  const each = cols / unit;
  const pale = Math.round((each - 1) * trace);
  const ops = [{ text: item.romaji, x: LEFT, y: n(y + 6.4), size: 5.2, tone: 'ink', bold: true }];
  // 分解筆順：每一格多寫一筆，剛寫的那一筆是墨色。拗音先寫完大的字，隔開一點再寫小的
  let x = LEFT + STEP_X;
  for (const ch of text) {
    strokesOf(ch).forEach((s, i, all) => {
      if (i) ops.push(glyph(all.slice(0, i), x, y + 0.7, STEP, 'done', 8));
      ops.push(glyph([s], x, y + 0.7, STEP, 'ink', 9));
      x += STEP;
    });
    x += STEP / 2;
  }
  const top = y + STRIP;
  ops.push(...grid(top, rows, cols, unit));
  for (let r = 0; r < rows; r++) {
    // 每一行的第一格都有字可以看：第一行是範本，其他行是淺色的
    for (let c = r ? 0 : 1; c <= pale; c++) {
      ops.push(glyph(strokes, LEFT + c * size * unit, top + r * size, size, 'trace'));
    }
  }
  return [...ops, ...model(strokes, unit, LEFT, top, size)];
}

// 最上面寫名字（なまえ）和日期（ひづけ）的地方，最下面的來源和頁碼
function edges(at, total) {
  const label = (text, x) => [...text].map((ch, i) => glyph(strokesOf(ch), x + i * 5, 12.4, 5, 'ink', 7.5));
  const page = `${at} / ${total}`;
  const size = 2.9;
  const wide = [...page].reduce((sum, ch) => sum + (/\d/.test(ch) ? DIGIT : 0.278), 0) * size;
  return [
    ...label('なまえ', LEFT),
    ...label('ひづけ', 132),
    line(hline(LEFT + 17, 122, 18) + hline(149, LEFT + WIDTH, 18), 0.25, 'frame'),
    { text: 'Stroke data: KanjiVG © Ulrich Apel, CC BY-SA 3.0 (kanjivg.tagaini.net)', x: LEFT, y: 289.5, size: 2.5, tone: 'note' },
    { text: page, x: n(LEFT + WIDTH - wide), y: 289.5, size, tone: 'note' },
  ];
}

// ---------- 排版 ----------

// picks：[{ item, script }]，照順序印。size、trace 是 SIZES、TRACE 的名稱，rows 是每個字幾行。
// 回傳每一張紙的 op
export function layout(picks, { size, rows, trace }) {
  const cols = SIZES[size];
  const cell = WIDTH / cols;
  const height = STRIP + rows * cell;
  const per = Math.floor((BOTTOM - TOP + GAP) / (height + GAP) + 1e-6);
  const total = Math.ceil(picks.length / per);
  return Array.from({ length: total }, (_, i) => {
    const ops = edges(i + 1, total);
    let y = TOP;
    for (const pick of picks.slice(i * per, (i + 1) * per)) {
      ops.push(...block(pick, y, { cols, rows, trace: TRACE[trace] }));
      y += height + GAP;
    }
    // 下面還有位置，就排空白的格子，不浪費紙
    const more = Math.floor((BOTTOM - y) / cell + 1e-6);
    if (more > 0) ops.push(...grid(y, more, cols));
    return ops;
  });
}

// ---------- 畫成 SVG ----------

export const toneOf = (name) => TONE[name];
const color = (name) => {
  const v = Math.round(TONE[name] * 255);
  return `rgb(${v},${v},${v})`;
};

function opSVG(o) {
  if (o.text) {
    const halo = o.halo ? ` stroke="#fff" stroke-width="${o.halo}" stroke-linejoin="round" paint-order="stroke"` : '';
    return `<text x="${o.x}" y="${o.y}" font-size="${o.size}"${o.bold ? ' font-weight="700"' : ''} fill="${color(o.tone)}"${halo}>${o.text}</text>`;
  }
  const place = o.s === 1 ? '' : ` transform="translate(${o.x} ${o.y}) scale(${o.s.toFixed(5)})"`;
  const ends = o.cap ? ' stroke-linecap="round" stroke-linejoin="round"' : '';
  const dash = o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : '';
  return `<path d="${o.d}"${place} stroke="${color(o.tone)}" stroke-width="${o.w}"${ends}${dash}/>`;
}

// 高度少 1 公釐（那裡是空白的）：剛好一張 A4 的話，有的瀏覽器會多印一張白紙
export const sheetSVG = (ops, label) =>
  `<svg viewBox="0 0 ${PAGE.w} ${PAGE.h - 1}" role="img" aria-label="${label}" fill="none" font-family="Helvetica, Arial, sans-serif">${ops
    .map(opSVG)
    .join('')}</svg>`;
