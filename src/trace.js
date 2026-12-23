// 判斷一筆寫得對不對：把寫的線和範本的線各取一樣多的點，從起筆到收筆一點一點比距離，
// 所以位置、形狀、方向都會看到。座標都是範本的格子（一個字 109 × 109）。

const N = 32;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (pts) => pts.reduce((sum, p, i) => (i ? sum + dist(pts[i - 1], p) : 0), 0);

// 沿著線平均取 n 個點
function resample(pts, n = N) {
  const total = lengthOf(pts);
  if (!total) return Array.from({ length: n }, () => pts[0]);
  const out = [pts[0]];
  let walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const len = dist(a, b);
    while (out.length < n - 1 && walked + len >= (total * out.length) / (n - 1)) {
      const t = ((total * out.length) / (n - 1) - walked) / len;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    walked += len;
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out;
}

// 筆順資料的一筆（M x,y c …）換成點
export function pointsOf(d) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number);
  let [x, y] = n;
  const pts = [[x, y]];
  for (let i = 2; i < n.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = n.slice(i, i + 6);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12;
      const u = 1 - t;
      const [p, q, r] = [3 * u * u * t, 3 * u * t * t, t * t * t];
      pts.push([x + p * ax + q * bx + r * cx, y + p * ay + q * by + r * cy]);
    }
    x += cx;
    y += cy;
  }
  return resample(pts);
}

const mean = (a, b) => a.reduce((sum, p, i) => sum + dist(p, b[i]), 0) / a.length;
const center = (pts) => [0, 1].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
const centered = (pts) => {
  const c = center(pts);
  return pts.map((p) => [p[0] - c[0], p[1] - c[1]]);
};

// ゜ 是一個圈，從哪裡開始、往哪邊繞都可以
const isRing = (m) => lengthOf(m) > 15 && dist(m[0], m[N - 1]) < 4;
const turns = (m) => {
  const loop = m.slice(0, -1);
  return loop.flatMap((_, i) => {
    const t = [...loop.slice(i), ...loop.slice(0, i), loop[i]];
    return [t, [...t].reverse()];
  });
};

// 離起筆到收筆的直線最遠有多遠，也就是彎得多大。該轉彎的筆畫（コ）寫成一條斜線時，
// 平均距離差不多，要看這個才分得出來。緩彎（ノ）大約 10，有轉角的都在 20 以上，所以只檢查 15 以上的
function bend(pts) {
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = dist(a, b) || 1;
  return Math.max(...pts.map((p) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / len));
}
const tooStraight = (u, m) => bend(m) > 15 && bend(u) < bend(m) * 0.35;

// 可以差多遠（平均）：off 是位置，shape 是對齊之後只比形狀。
// 自己寫的時候沒有範本可以對，放寬一點；點（dot）和 ゛゜ 的位置每個人寫的差比較多，再放寬
const LIMITS = {
  trace: { off: 14, dot: 14, shape: 10 },
  free: { off: 25, dot: 34, shape: 13 },
};
const DOT = 30; // 比這個短的筆畫算是點
const CLOSE = 14; // 兩個點靠得這麼近（゛）時，不計較先寫哪一個

function compare(u, m, limit) {
  const far = isRing(m) || lengthOf(m) < DOT ? limit.dot : limit.off;
  const list = isRing(m) ? turns(m) : [m];
  const cu = centered(u);
  return list.reduce(
    (best, t) => {
      const off = mean(u, t);
      if (off >= best.off) return best;
      return { off, ok: off <= far && mean(cu, centered(t)) <= limit.shape && !tooStraight(u, t) };
    },
    { off: Infinity, ok: false },
  );
}

// drawn：寫的點；strokes：這個字每一筆的點（pointsOf）；at：現在該寫第幾筆（從 0 算）；mode：'trace' 描著寫、'free' 自己寫。
// 寫對回傳 null，不對回傳原因：
//   reverse 方向反了、order 寫成後面的筆畫（to 是第幾筆）、short 沒寫完、miss 寫歪了
export function judge(drawn, strokes, at, mode) {
  const limit = LIMITS[mode];
  const u = resample(drawn);
  const m = strokes[at];
  const now = compare(u, m, limit);
  const len = lengthOf(drawn);
  const full = lengthOf(m);

  // 比較像後面的某一筆：先寫了別筆
  let to = -1;
  let near = !now.ok ? now.off : now.off > CLOSE ? now.off * 0.5 : 0;
  for (let j = at + 1; j < strokes.length; j++) {
    const other = compare(u, strokes[j], limit);
    const size = len / lengthOf(strokes[j]);
    if (other.ok && other.off < near && size > 0.5 && size < 2) [to, near] = [j, other.off];
  }

  const back = compare([...u].reverse(), m, limit);
  if (back.ok && back.off < now.off * 0.7 && (to < 0 || back.off < near)) return { why: 'reverse' };
  if (to >= 0) return { why: 'order', to };
  // 點很短，寫長寫短一點都沒關係
  const isDot = full < DOT;
  if (len < full * (isDot ? 0.3 : 0.55)) {
    const part = resample(m.slice(0, Math.max(2, Math.round((N * len) / full))));
    return { why: compare(u, part, limit).ok ? 'short' : 'miss' };
  }
  return now.ok && len < full * (isDot ? 3 : 1.8) ? null : { why: 'miss' };
}
