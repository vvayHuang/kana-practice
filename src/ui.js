const svg = (paths) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const icons = {
  volume: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>'),
  mute: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  close: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  arrow: svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  back: svg('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  pen: svg(
    '<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/><path d="m15 5 4 4"/>',
  ),
  print: svg(
    '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  ),
  mic: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>'),
  archive: svg('<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>'),
  cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
  cloudCheck: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="m9.5 13.5 2 2 3.5-3.5"/>'),
  cloudOff: svg(
    '<path d="m2 2 20 20"/><path d="M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.19"/><path d="M21.53 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10 5.07"/>',
  ),
};

// ---------- 螢幕報讀 ----------

// 請報讀軟體念一段話，念完手上的才念這段。可以有 HTML（標出日文用），外來的文字要先跳脫。
// 念的內容放在 #live：它一直都在，只換裡面的字，報讀軟體才會發現。跟著畫面一起重畫的，常常不會念。
// 晚一點才放進去，剛換的焦點才會先念；傳空字串就是取消還沒念的
let liveTimer;
export function announce(html) {
  const live = document.getElementById('live');
  clearTimeout(liveTimer);
  live.textContent = '';
  if (html) liveTimer = setTimeout(() => (live.innerHTML = html), 150);
}

// 日文，報讀時換成日文的聲音
export const asJa = (text) => `<span lang="ja">${text}</span>`;
// 中文說明裡夾的日文（一串假名，中間可以有空格）
export const markJa = (text) => text.replace(/[ぁ-ゖァ-ヺー]+(?: [ぁ-ゖァ-ヺー]+)*/g, asJa);

// 整塊重畫之後，按鈕是新的，焦點會不見，報讀會跳回頁面最上面。這裡把焦點放回同一個按鈕（用 data-* 認）。
// from 是原本的按鈕；處理點擊時要傳點到的那個，因為 Safari 點了按鈕不會有焦點
export function redraw(el, paint, from = document.activeElement) {
  const data = from && el.contains(from) ? [...from.attributes].filter((a) => a.name.startsWith('data-')) : [];
  const same = data.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  const at = same ? [...el.querySelectorAll(same)].indexOf(from) : -1;
  paint();
  if (same) el.querySelectorAll(same)[at]?.focus({ preventScroll: true });
}

let timer;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), 2800);
}

// 墨水進場：墨從 origin（按下去的按鈕）暈開，蓋滿畫面時呼叫 swap() 換畫面，再把墨退掉。
// 三滴墨的中心稍微錯開、晚一點點才暈開，邊緣才不會是完美的圓。
// 墨滴用小的圓放大，不直接畫一個比螢幕還大的圓，手機上比較順。
// 開了「減少動態」或瀏覽器不支援時，直接換畫面。
const DROP = 200; // 墨滴原本的直徑（px），和 CSS 的 .ink-wash span 一樣
const SOLID = 0.7; // 墨滴從中心到 70% 半徑是實心的，外圈是暈開的邊
let inking = false;

export function inkWash(origin, swap) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !origin || !document.body.animate) return swap();
  if (inking) return;
  inking = true;

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const w = innerWidth;
  const h = innerHeight;
  const wash = document.createElement('div');
  wash.className = 'ink-wash';
  wash.setAttribute('aria-hidden', 'true');

  // [往右偏多少（螢幕寬的比例）、往下偏多少（螢幕高的比例）、晚幾毫秒]
  const drops = [
    [0, 0, 0],
    [0.14, -0.09, 40],
    [-0.11, 0.1, 70],
  ].map(([dx, dy, delay]) => {
    const cx = x + dx * w;
    const cy = y + dy * h;
    // 每一滴都放大到實心部分蓋住離它最遠的角落
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    const drop = document.createElement('span');
    drop.style.left = `${cx - DROP / 2}px`;
    drop.style.top = `${cy - DROP / 2}px`;
    wash.appendChild(drop);
    // 先慢慢從按鈕滲出來，再一口氣暈開：要放大十幾倍，太快開始就看不到墨是從按鈕來的
    return drop.animate([{ transform: 'scale(0.04)' }, { transform: `scale(${(far * 2) / SOLID / DROP})` }], {
      duration: 460,
      delay,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
      fill: 'both',
    });
  });
  document.body.appendChild(wash);

  const done = () => {
    wash.remove();
    inking = false;
  };
  // 第一滴放到最大時已經蓋滿整個畫面，這時候換畫面
  drops[0].finished
    .then(() => {
      swap();
      wash.style.pointerEvents = 'none'; // 墨開始退時就可以作答
      return wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' })
        .finished;
    })
    .then(done, done);
}
