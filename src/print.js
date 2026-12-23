// 列印習字帖：選字、選格子的大小，下面就是會印出來的樣子。可以直接列印，或存成 PDF 拿去印。
// 紙上怎麼排寫在 worksheet.js，PDF 寫在 pdf.js。

import { ALL, SECTIONS, display, keyOf } from './kana.js';
import { getPref, isDue, mastery, onStatsChange, setPref } from './store.js';
import { canDownload, dateName, onDownloadReady, saveFile } from './files.js';
import { layout, sheetSVG } from './worksheet.js';
import { toPDF } from './pdf.js';
import { announce, asJa, icons, markJa, redraw, toast } from './ui.js';

const SCRIPTS = { hira: '平假名', kata: '片假名' };
const LEVEL = { good: '已熟練', learning: '練習中', weak: '常答錯' };

// 三個設定：存在偏好設定的名稱、標籤、選項，預設是第幾個
const FIELDS = {
  printSize: ['格子', { big: '大', mid: '中', small: '小' }, 1],
  printRows: ['行數', { 1: '1 行', 2: '2 行', 3: '3 行' }, 0],
  printTrace: ['淺色字', { few: '少', half: '一半', all: '整行' }, 1],
};
const valueOf = (name) => {
  const [, opts, at] = FIELDS[name];
  const v = String(getPref(name, ''));
  return Object.hasOwn(opts, v) ? v : Object.keys(opts)[at];
};

// 所有可以印的字，照印出來的順序：先平假名、再片假名
const EVERY = Object.keys(SCRIPTS).flatMap((script) => ALL.map((item) => ({ item, script, key: keyOf(item, script) })));
const keysOf = (test) => EVERY.filter(({ key }) => test(key)).map(({ key }) => key);
const isWeak = (key) => mastery(key) === 'weak';

let kept = null; // 選好的字。離開這一頁再回來還在，重新整理才會重選

export function renderPrint(root) {
  let script = getPref('chartScript', 'hira');
  // 一開始先選常答錯的；沒有的話選あ行，下面才有東西可以看
  const picks = kept || (kept = new Set(keysOf(isWeak)));
  if (!picks.size) SECTIONS[0].rows[0].cells.forEach((c) => picks.add(keyOf(c, script)));
  const countOf = (s) => EVERY.reduce((n, p) => n + (p.script === s && picks.has(p.key)), 0);
  if (!countOf(script)) script = script === 'hira' ? 'kata' : 'hira';
  // 濁音、拗音先收起來，選到了才打開
  const openSecs = new Set(SECTIONS.slice(1).filter((sec) => pickedIn(sec)).map((sec) => sec.id));
  let pages = [];

  const el = document.createElement('div');
  el.className = 'pr';
  // 紙的大小和邊界只有這一頁要管，所以跟著這一頁一起出現、一起拿掉。
  // 邊界設成 0，瀏覽器才不會在紙上印網址和日期；真正的邊界在排版裡
  el.innerHTML = `
    <style media="print">@page { size: A4 portrait; margin: 0; }</style>
    <a class="link-btn back-link" href="#kana">${icons.back} 五十音表</a>
    <section class="sheet pr-pick"></section>
    <div class="pr-side">
      <section class="sheet fields pr-fields"></section>
      <section class="sheet pr-view">
        <h2 class="sheet-title">印出來的樣子</h2>
        <p class="hint">左邊第一格是範本，數字是筆順。紙上的${asJa('なまえ')}寫名字，${asJa('ひづけ')}寫日期。</p>
        <div class="pr-pages"></div>
      </section>
    </div>`;
  const bar = document.createElement('div');
  bar.className = 'sheet start-bar tab-bar pr-bar';
  root.append(el, bar);
  const $ = (s) => el.querySelector(s);

  function pickedIn(sec) {
    return sec.rows.flatMap((r) => r.cells).filter((c) => c && picks.has(keyOf(c, script))).length;
  }

  // ---------- 選字 ----------

  function cellHTML(c) {
    if (!c) return '<span class="cell empty" aria-hidden="true"></span>';
    const level = mastery(keyOf(c, script));
    const text = display(c, script);
    return `<button type="button" class="cell m-${level}${text.length > 1 ? ' is-combo' : ''}" data-kana="${c.kana}"
      aria-pressed="${picks.has(keyOf(c, script))}" aria-label="${text}，${c.romaji}${LEVEL[level] ? `，${LEVEL[level]}` : ''}">
      <span class="k" lang="ja">${text}</span><span class="r">${c.romaji}</span>
    </button>`;
  }

  // 和五十音表一樣的表格，左邊的行名是按鈕，一次選一整行
  const gridHTML = (sec) => `
    <div class="grid cols-${sec.cols.length}">
      ${sec.rows
        .map((r) => {
          const cells = r.cells.filter(Boolean);
          const label = display({ kana: r.label }, script);
          return `<button type="button" class="row-h" lang="ja" data-row="${r.id}" aria-label="${label}，整行"
            aria-pressed="${cells.every((c) => picks.has(keyOf(c, script)))}">${label}</button>${r.cells.map(cellHTML).join('')}`;
        })
        .join('')}
    </div>`;

  const sectionHTML = (sec) => {
    const count = pickedIn(sec);
    return `<details class="pr-more" data-sec="${sec.id}"${openSecs.has(sec.id) ? ' open' : ''}>
      <summary><b>${sec.title}</b> <span>${count ? `已選 ${count} 個` : markJa(sec.note)}</span></summary>
      ${gridHTML(sec)}
    </details>`;
  };

  function paintPick() {
    const quick = [
      ['weak', `<i class="dot weak"></i>常答錯的 ${keysOf(isWeak).length} 個`, keysOf(isWeak).length],
      ['due', `該複習的 ${keysOf(isDue).length} 個`, keysOf(isDue).length],
      ['seion', '全部清音', true],
      ['none', '清除', true],
    ];
    $('.pr-pick').innerHTML = `
      <div class="range-head"><h2 class="sheet-title">要印哪些字？</h2></div>
      <div class="seg block" role="group" aria-label="切換文字">
        ${Object.entries(SCRIPTS)
          .map(([s, name]) => {
            const count = countOf(s);
            return `<button type="button" data-script="${s}" aria-pressed="${script === s}">${name}${count ? `・已選 ${count}` : ''}</button>`;
          })
          .join('')}
      </div>
      <div class="quick">
        ${quick
          .filter(([, , show]) => show)
          .map(([id, text]) => `<button type="button" class="link-btn" data-quick="${id}">${text}</button>`)
          .join('')}
      </div>
      <p class="hint">點一個字，或點最左邊的行名選一整行。</p>
      ${gridHTML(SECTIONS[0])}
      ${SECTIONS.slice(1).map(sectionHTML).join('')}`;
  }

  const paintFields = () => {
    $('.pr-fields').innerHTML = Object.entries(FIELDS)
      .map(
        ([name, [label, opts]]) => `<div class="field">
          <p class="field-label">${label}</p>
          <div class="seg block" role="group" aria-label="${label}" data-field="${name}">
            ${Object.entries(opts)
              .map(([v, text]) => `<button type="button" data-val="${v}" aria-pressed="${valueOf(name) === v}">${text}</button>`)
              .join('')}
          </div>
        </div>`,
      )
      .join('');
  };

  // ---------- 紙和底部的按鈕 ----------

  function paintPages() {
    const list = EVERY.filter((p) => picks.has(p.key));
    pages = list.length
      ? layout(list, { size: valueOf('printSize'), rows: Number(valueOf('printRows')), trace: valueOf('printTrace') })
      : [];
    $('.pr-pages').innerHTML = pages.length
      ? pages.map((ops, i) => `<div class="pr-page">${sheetSVG(ops, `第 ${i + 1} 張，共 ${pages.length} 張`)}</div>`).join('')
      : '<p class="pr-empty">選好字之後，這裡會出現習字帖。</p>';
    paintBar();
  }

  function paintBar() {
    const off = pages.length ? '' : ' disabled';
    bar.innerHTML = `
      <p class="start-sum">${pages.length ? `<b>${picks.size} 個字</b>A4 ${pages.length} 張` : '<b>還沒選字</b>'}</p>
      ${canDownload() ? `<button type="button" class="btn" data-act="pdf"${off}>存 PDF</button>` : ''}
      <button type="button" class="btn primary" data-act="print"${off}>${icons.print} 列印</button>`;
  }

  // ---------- 按鈕 ----------

  function toggle(keys) {
    const all = keys.every((k) => picks.has(k));
    keys.forEach((k) => (all ? picks.delete(k) : picks.add(k)));
  }

  function choose(id) {
    const keys =
      id === 'weak' ? keysOf(isWeak)
      : id === 'due' ? keysOf(isDue)
      : id === 'seion' ? SECTIONS[0].rows.flatMap((r) => r.cells).filter(Boolean).map((c) => keyOf(c, script))
      : [];
    picks.clear();
    keys.forEach((k) => picks.add(k));
    // 選到的都在另一種文字，就切過去，才看得到選了什麼
    if (keys.length && !countOf(script)) script = script === 'hira' ? 'kata' : 'hira';
    SECTIONS.slice(1).forEach((sec) => pickedIn(sec) && openSecs.add(sec.id));
  }

  el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const field = t.parentElement.dataset.field;
    if (field) {
      setPref(field, t.dataset.val);
      redraw(el, paintFields, t);
      paintPages();
      return;
    }
    if (t.dataset.script) script = t.dataset.script;
    else if (t.dataset.quick) choose(t.dataset.quick);
    else if (t.dataset.kana) toggle([keyOf(t.dataset, script)]);
    else if (t.dataset.row) {
      const row = SECTIONS.flatMap((sec) => sec.rows).find((r) => r.id === t.dataset.row);
      toggle(row.cells.filter(Boolean).map((c) => keyOf(c, script)));
    }
    redraw(el, paintPick, t);
    if (t.dataset.script) return;
    paintPages();
    announce(pages.length ? `已選 ${picks.size} 個字，A4 ${pages.length} 張` : '還沒選字');
  });

  // 記住哪一段是打開的，重畫的時候才不會收起來
  el.addEventListener(
    'toggle',
    (e) => {
      const { sec } = e.target.dataset;
      if (e.target.open) openSecs.add(sec);
      else openSecs.delete(sec);
    },
    true,
  );

  bar.addEventListener('click', async (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (act === 'pdf') {
      const how = await saveFile(`kana-worksheet-${dateName(new Date())}.pdf`, toPDF(pages), 'application/pdf');
      toast(
        { download: 'PDF 已經交給瀏覽器下載了。', share: 'PDF 已經交給你選的 App 了。' }[how] || '這次沒有存到 PDF。',
      );
    } else if (act === 'print') {
      // 有些地方（例如 claude.ai 裡）不讓網頁列印，按了不會有反應，也不會有錯誤，只能看有沒有開始準備列印
      let started = false;
      const onStart = () => (started = true);
      addEventListener('beforeprint', onStart, { once: true });
      window.print();
      removeEventListener('beforeprint', onStart);
      if (!started) toast(canDownload() ? '沒有出現列印視窗的話，請改用「存 PDF」。' : '這裡沒辦法列印，請在瀏覽器打開網頁版。');
    }
  });

  onDownloadReady(() => bar.isConnected && paintBar());
  // 其他裝置的紀錄同步進來：熟練度的記號和常答錯的數量會變，選好的字不動
  const offStats = onStatsChange(() => redraw(el, paintPick));

  paintPick();
  paintFields();
  paintPages();
  return offStats;
}
