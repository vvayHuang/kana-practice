// 描字：在習字格裡一筆一筆寫假名，每一筆當場看筆順、方向和形狀（判斷寫在 trace.js）。
// 「描著寫」有淺色的範本，現在該寫的那一筆標出起點和方向；「自己寫」只看拼音，寫完才出現範本對照。
// 範本是用筆順資料的線畫的，不是字型，這樣描的和判斷的是同一個形狀。
// 描字不算進熟練度：熟練度看的是認不認得，照著範本描不代表認得。

import { ALL, BY_KANA, NOTES, display, isSmallKana } from './kana.js';
import { getPref, setPref } from './store.js';
import { STROKES } from './strokes.js';
import { pointsOf, judge } from './trace.js';
import { praiseStamp } from './stamp.js';
import { say } from './speech.js';
import { announce, asJa, icons, markJa } from './ui.js';

const SIZE = 109; // 一格的大小，和筆順資料一樣
const HELP_AFTER = 2; // 自己寫的時候，同一筆錯這麼多次就標出這一筆怎麼寫

// 一個字的所有筆畫；拗音是兩格，小的ゃゅょ靠在格子左下（和稿紙的寫法一樣）
function strokesOf(text) {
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

// 寫的點連成平滑的線
function inkPath(pts) {
  const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  let d = `M${f(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    d += `Q${f(pts[i])} ${f([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2])}`;
  }
  return `${d}L${f(pts[pts.length - 1])}`;
}

// 筆順的號碼寫在起筆的前面一點，不壓在線上
function numberAt(pts, cells) {
  const [a, b] = [pts[0], pts[5]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const clamp = (v, max) => Math.min(Math.max(v, 6), max - 6);
  return [clamp(a[0] - ((b[0] - a[0]) / len) * 7, SIZE * cells), clamp(a[1] - ((b[1] - a[1]) / len) * 7, SIZE)];
}

export function renderWrite(root, kana) {
  const script = getPref('chartScript', 'hira');
  let mode = getPref('writeMode', 'trace') === 'free' ? 'free' : 'trace';
  let item = BY_KANA[kana];
  let cells = 1;
  let strokes = [];
  let inks = []; // 寫對的每一筆
  let tries = 0; // 現在這一筆錯了幾次
  let misses = 0; // 這個字總共錯了幾次
  let live = null; // 正在寫的那一筆：{ id, pts }
  let demoTimer = null;

  const el = document.createElement('div');
  el.className = 'write';
  el.innerHTML = `
    <section class="sheet">
      <div class="wr-top">
        <a class="link-btn back-link" href="#kana">${icons.back} 五十音表</a>
        <div class="seg" role="group" aria-label="寫法">
          <button type="button" data-mode="trace">描著寫</button>
          <button type="button" data-mode="free">自己寫</button>
        </div>
      </div>
      <div class="wr-head"></div>
      <svg class="wr-cell" role="img"></svg>
      <p class="wr-status" role="status"></p>
      <div class="wr-tools">
        <button type="button" class="btn" data-act="demo">看筆順</button>
        <button type="button" class="btn" data-act="reset">重寫</button>
      </div>
      <p class="wr-credit">筆順資料：<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a>（CC BY-SA 3.0）</p>
    </section>`;
  const bar = document.createElement('div');
  bar.className = 'sheet start-bar tab-bar wr-bar';
  bar.innerHTML = `
    <button type="button" class="btn" data-act="prev">${icons.back} 上一個</button>
    <button type="button" class="btn primary" data-act="next">下一個 ${icons.arrow}</button>`;
  root.append(el, bar);
  const $ = (s) => el.querySelector(s);
  const svg = $('.wr-cell');

  const shown = () => display(item, script);
  const isDone = () => inks.length === strokes.length;

  function status(text, bad = false) {
    const p = $('.wr-status');
    p.textContent = text;
    p.classList.toggle('bad', bad);
  }
  const progress = () => status(`第 ${inks.length + 1} 筆，共 ${strokes.length} 筆`);

  function headHTML() {
    const note = NOTES[item.kana];
    return `
      <div class="wr-name">
        <span class="wr-romaji">${item.romaji}</span>
        <span class="wr-script">${script === 'kata' ? '片假名' : '平假名'}</span>
        <button type="button" class="icon-btn plain" data-act="speak" aria-label="播放發音">${icons.volume}</button>
      </div>
      ${note ? `<p class="wr-note">${markJa(note)}</p>` : ''}
      ${isDone() && !misses ? praiseStamp : ''}`;
  }

  // 格線、範本、現在這一筆的起點和方向、寫好的筆畫；正在寫的和寫錯的疊在最上面
  function paintCell() {
    const done = isDone();
    const model = mode === 'trace' || done;
    const guide = !done && (mode === 'trace' || tries >= HELP_AFTER) ? strokes[inks.length] : null;
    const grid = Array.from({ length: cells }, (_, i) => {
      const [x, m] = [SIZE * i, SIZE / 2];
      return `<path class="wr-grid" d="M${x + m},0V${SIZE}M${x},${m}H${x + SIZE}" />${
        i ? `<path class="wr-divide" d="M${x},0V${SIZE}" />` : ''
      }`;
    }).join('');
    svg.innerHTML = `
      <defs><marker id="wr-arrow" viewBox="0 0 6 6" refX="3.5" refY="3" markerWidth="4.5" markerHeight="4.5" orient="auto">
        <path d="M0,0 6,3 0,6Z" /></marker></defs>
      ${grid}
      ${model ? strokes.map((s) => `<path class="wr-model" d="${s.d}" />`).join('') : ''}
      ${inks.map((d) => `<path class="wr-ink" d="${d}" />`).join('')}
      ${
        guide
          ? `<path class="wr-guide" d="${guide.d}" marker-end="url(#wr-arrow)" />
             <circle class="wr-start" cx="${guide.pts[0][0]}" cy="${guide.pts[0][1]}" r="3.2" />`
          : ''
      }`;
  }

  function paint() {
    $('.wr-head').innerHTML = headHTML();
    paintCell();
  }

  function reset() {
    stopDemo();
    inks = [];
    tries = 0;
    misses = 0;
    live = null;
    paint();
    progress();
  }

  function load(next) {
    item = next;
    const text = shown();
    cells = [...text].length;
    strokes = strokesOf(text);
    svg.setAttribute('viewBox', `0 0 ${SIZE * cells} ${SIZE}`);
    svg.setAttribute('aria-label', `寫 ${text} 的習字格，共 ${strokes.length} 筆`);
    svg.classList.toggle('is-wide', cells > 1);
    const at = ALL.indexOf(item);
    bar.querySelector('[data-act="prev"]').disabled = at === 0;
    bar.querySelector('[data-act="next"]').disabled = at === ALL.length - 1;
    reset();
    say(text);
  }

  function go(step) {
    const next = ALL[ALL.indexOf(item) + step];
    if (!next) return;
    try {
      history.replaceState(null, '', `#kana/write/${encodeURIComponent(next.kana)}`);
    } catch {
      /* 改不了網址也沒關係，畫面照常換字 */
    }
    load(next);
    announce(`${asJa(shown())}，${item.romaji}`);
  }

  function paintMode() {
    el.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  }

  // ---------- 看筆順 ----------

  // 一筆一筆寫一次，起點標號碼。減少動態時直接列出全部筆畫和號碼，停久一點
  function playDemo() {
    stopDemo();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = 0.1;
    const parts = strokes.map((s, i) => {
      const len = s.pts.reduce((sum, p, k) => (k ? sum + Math.hypot(p[0] - s.pts[k - 1][0], p[1] - s.pts[k - 1][1]) : 0), 0);
      const time = 0.3 + len / 190;
      const [x, y] = numberAt(s.pts, cells);
      const html = `<path class="wr-demo" d="${s.d}" pathLength="1" style="animation-delay:${at.toFixed(2)}s;animation-duration:${time.toFixed(2)}s" />
        <text class="wr-num" x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="animation-delay:${at.toFixed(2)}s">${i + 1}</text>`;
      at += time + 0.25;
      return html;
    });
    svg.classList.add('is-demo');
    svg.insertAdjacentHTML('beforeend', `<g class="wr-demo-layer">${parts.join('')}</g>`);
    demoTimer = setTimeout(stopDemo, still ? 5000 : at * 1000 + 1200);
  }

  function stopDemo() {
    clearTimeout(demoTimer);
    svg.classList.remove('is-demo');
    svg.querySelector('.wr-demo-layer')?.remove();
  }

  // ---------- 寫 ----------

  function pointOf(e) {
    const box = svg.getBoundingClientRect();
    const f = (SIZE * cells) / box.width;
    return [(e.clientX - box.left) * f, (e.clientY - box.top) * f];
  }

  function addPoints(e) {
    const list = e.getCoalescedEvents?.() || [];
    for (const ev of list.length ? list : [e]) {
      const p = pointOf(ev);
      const last = live.pts[live.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.6) live.pts.push(p);
    }
    live.path.setAttribute('d', inkPath(live.pts));
  }

  function dropLive() {
    live?.path.remove();
    live = null;
  }

  function check(pts, path) {
    const verdict = judge(pts, strokes.map((s) => s.pts), inks.length, mode);
    if (!verdict) {
      inks.push(inkPath(pts));
      tries = 0;
      paint();
      if (!isDone()) progress();
      else if (misses) status(`寫完了，中間錯了 ${misses} 次。再寫一次看看。`);
      else status(mode === 'trace' ? '寫好了！換「自己寫」試試看。' : '寫好了！淺色的是範本，比比看。');
      return;
    }
    misses++;
    tries++;
    const at = inks.length + 1;
    // 寫錯的那一筆變成紅色，淡掉
    paintCell();
    path.setAttribute('class', 'wr-miss');
    svg.append(path);
    setTimeout(() => path.remove(), 700);
    const guided = mode === 'trace' || tries >= HELP_AFTER;
    status(
      {
        reverse: guided ? '方向反了，從圓點開始寫。' : '方向反了，從另一頭開始寫。',
        order: `筆順不對，這是第 ${verdict.to + 1} 筆，先寫第 ${at} 筆。`,
        short: `第 ${at} 筆還沒寫完，要一次寫到底。`,
        miss: guided ? `第 ${at} 筆歪掉了，順著虛線再寫一次。` : `第 ${at} 筆不太像，再寫一次。`,
      }[verdict.why],
      true,
    );
  }

  svg.addEventListener('pointerdown', (e) => {
    // 只看第一根手指；手掌或第二根手指碰到不算
    if (!e.isPrimary || e.button || live) return;
    e.preventDefault();
    if (isDone()) reset(); // 寫完了再下筆，就是從頭再寫一次
    else stopDemo();
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', 'wr-ink');
    svg.append(path);
    live = { id: e.pointerId, pts: [pointOf(e)], path };
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      /* 抓不到也能寫，只是不能寫出格子外 */
    }
  });
  svg.addEventListener('pointermove', (e) => {
    if (live && e.pointerId === live.id) addPoints(e);
  });
  svg.addEventListener('pointerup', (e) => {
    if (!live || e.pointerId !== live.id) return;
    addPoints(e);
    const { pts, path } = live;
    dropLive();
    // 只是碰了一下，不算寫
    const size = Math.max(...[0, 1].map((k) => Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k]))));
    if (size >= 3) check(pts, path);
  });
  svg.addEventListener('pointercancel', (e) => {
    if (live && e.pointerId === live.id) dropLive();
  });

  function onClick(e) {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.mode) {
      mode = t.dataset.mode;
      setPref('writeMode', mode);
      paintMode();
      reset();
      return;
    }
    const act = t.dataset.act;
    if (act === 'speak') say(shown(), { force: true });
    else if (act === 'demo') playDemo();
    else if (act === 'reset') reset();
    else if (act === 'prev') go(-1);
    else if (act === 'next') go(1);
  }
  el.addEventListener('click', onClick);
  bar.addEventListener('click', onClick);

  paintMode();
  load(item);
  return () => clearTimeout(demoTimer);
}
