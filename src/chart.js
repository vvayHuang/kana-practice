import { SECTIONS, ALL, BY_KANA, NOTES, toKatakana, display, keyOf } from './kana.js';
import { getPref, setPref, mastery, getStat, recentRight, hasStats, avgTime, isSlow, onStatsChange } from './store.js';
import { savedGroups, itemsIn, scriptsFor, rangeLabel } from './range.js';
import { reviewCardHTML } from './review.js';
import { beatsSectionHTML } from './beats.js';
import { say } from './speech.js';
import { announce, icons, markJa, redraw } from './ui.js';

export function renderChart(root) {
  const el = document.createElement('div');
  el.className = 'chart';
  root.appendChild(el);
  // 開始練習的紙條放在表格外面，寬螢幕分兩欄時也能貼在畫面底部
  const bar = document.createElement('div');
  bar.className = 'sheet start-bar tab-bar';
  root.appendChild(bar);

  let script = getPref('chartScript', 'hira');
  let selected = null;

  const conv = (k) => (script === 'kata' ? toKatakana(k) : k);

  // 熟練度除了右上角的記號，也寫進按鈕的說明文字，螢幕閱讀器才念得到
  const LEVEL = { good: '已熟練', learning: '練習中', weak: '常答錯' };
  const cellLabel = (c) => {
    const level = LEVEL[mastery(keyOf(c, script))];
    const romaji = getPref('showRomaji', true) ? `，${c.romaji}` : '';
    return `${conv(c.kana)}${romaji}${level ? `，${level}` : ''}`;
  };
  const cellOf = (kana) => el.querySelector(`.cell[data-kana="${kana}"]`);

  function cellHTML(c) {
    if (!c) return '<span class="cell empty" aria-hidden="true"></span>';
    const cls = [
      'cell',
      `m-${mastery(keyOf(c, script))}`,
      c.kana.length > 1 ? 'is-combo' : '',
      selected && selected.kana === c.kana ? 'is-selected' : '',
    ].join(' ');
    return `<button type="button" class="${cls}" data-kana="${c.kana}" aria-label="${cellLabel(c)}">
      <span class="k" lang="ja">${conv(c.kana)}</span><span class="r">${c.romaji}</span>
    </button>`;
  }

  // 一張格線表：最上面一列是母音，最左邊一欄直寫行名
  const sectionHTML = (sec) => `
    <div class="sec-head"><h2 class="sheet-title">${sec.title}</h2><span>${markJa(sec.note)}</span></div>
    <div class="grid cols-${sec.cols.length}">
      <span class="corner" aria-hidden="true"></span>
      ${sec.cols.map((c) => `<span class="col-h" aria-hidden="true">${c}</span>`).join('')}
      ${sec.rows
        .map(
          (r) =>
            `<span class="row-h" lang="ja" aria-hidden="true">${conv(r.label)}</span>${r.cells.map(cellHTML).join('')}`,
        )
        .join('')}
    </div>`;

  function statText(c) {
    const key = keyOf(c, script);
    const s = getStat(key);
    if (!s) return '還沒練習過';
    const avg = avgTime(key);
    const time = avg == null ? '' : `・平均 ${(avg / 1000).toFixed(1)} 秒${isSlow(key) ? '（還不夠快）' : ''}`;
    // 熟練度看的是最近 5 次，答得多的時候寫出來，才知道為什麼是這個記號
    const recent = recentRight(key);
    if (recent != null) return `最近 5 次對 ${recent} 次・總共對 ${s.c}、錯 ${s.w}${time}`;
    return `答對 ${s.c} 次・答錯 ${s.w} 次${time}`;
  }

  function detailHTML(c) {
    const stat = statText(c);
    const note = NOTES[c.kana];
    return `<div class="detail-inner">
      <div class="pair">
        <div class="${script === 'hira' ? 'on' : ''}"><span class="big" lang="ja">${c.kana}</span><small>平假名</small></div>
        <div class="${script === 'kata' ? 'on' : ''}"><span class="big" lang="ja">${toKatakana(c.kana)}</span><small>片假名</small></div>
      </div>
      <div class="d-info">
        <div class="d-romaji">${c.romaji}</div>
        ${note ? `<div class="d-note">${markJa(note)}</div>` : ''}
        <div class="d-stat">${stat}</div>
      </div>
      <button type="button" class="icon-btn ink" data-act="speak" aria-label="播放發音">${icons.volume}</button>
      <button type="button" class="icon-btn plain" data-act="close" aria-label="關閉">${icons.close}</button>
      <a class="btn d-write" href="#kana/write/${encodeURIComponent(c.kana)}">${icons.pen} 練習寫 <span lang="ja">${conv(c.kana)}</span></a>
    </div>`;
  }

  // 底部的紙條：說明會從哪些假名出題，常答錯的會先出
  function paintBar() {
    const groups = savedGroups();
    const items = itemsIn(groups);
    const scripts = scriptsFor(getPref('quizScript', 'hira'));
    const weak = [
      ...new Set(items.flatMap((i) => scripts.filter((s) => mastery(keyOf(i, s)) === 'weak').map((s) => display(i, s)))),
    ];
    const sum = !items.length
      ? '<b>還沒選範圍</b>下一步選要練哪幾行'
      : weak.length
        ? `<b>${items.length} 個假名</b>常答錯的 <span lang="ja">${weak.slice(0, 3).join('、')}</span>${weak.length > 3 ? ' 等' : ''} 會先出`
        : `<b>${items.length} 個假名</b>範圍：${markJa(rangeLabel(groups))}`;
    bar.innerHTML = `
      <p class="start-sum">${sum}</p>
      <a class="btn primary" href="#kana/quiz">練習假名 ${icons.arrow}</a>`;
  }

  // 熟練了一些假名、還沒練過單字時，提醒可以往下一步走
  function nextStepHTML() {
    if (hasStats('word:')) return '';
    const good = ALL.reduce((n, i) => n + ['hira', 'kata'].filter((s) => mastery(keyOf(i, s)) === 'good').length, 0);
    if (good < 10) return '';
    return `<section class="sheet start-card next-step">
      <p>已經熟練 ${good} 個假名<br />可以開始練單字了</p>
      <a class="link-btn" href="#words">去單字 ${icons.arrow}</a>
    </section>`;
  }

  function draw() {
    const showRomaji = getPref('showRomaji', true);
    el.classList.toggle('hide-romaji', !showRomaji);
    el.innerHTML = `
      ${reviewCardHTML(['kana'])}
      ${
        hasStats()
          ? ''
          : `<section class="sheet start-card">
              <div>
                <h2 class="sheet-title">第一次來？從這裡開始</h2>
                <p>先點下面的假名聽發音。認得幾個之後，按最下面的「練習假名」做小測驗；測驗會記住你不熟的假名，讓它們多出現幾次。</p>
              </div>
            </section>`
      }
      ${nextStepHTML()}
      <section class="sheet main">
      <div class="toolbar">
        <div class="seg" role="group" aria-label="切換文字">
          <button type="button" data-script="hira" aria-pressed="${script === 'hira'}">平假名</button>
          <button type="button" data-script="kata" aria-pressed="${script === 'kata'}">片假名</button>
        </div>
        <label class="check"><input type="checkbox" data-act="romaji" ${showRomaji ? 'checked' : ''} /> 顯示拼音</label>
      </div>
      <p class="hint">點一下假名可以聽發音、練習寫。做完測驗後，格子左下角會標出熟練度：</p>
      <div class="legend">
        <span><i class="dot good"></i>已熟練</span>
        <span><i class="dot learning"></i>練習中（含答對但較慢）</span>
        <span><i class="dot weak"></i>常答錯</span>
      </div>
      <a class="link-btn print-link" href="#kana/print">${icons.print} 列印習字帖</a>
      ${sectionHTML(SECTIONS[0])}
      </section>
      ${SECTIONS.slice(1)
        .map((sec) => `<section class="sheet">${sectionHTML(sec)}</section>`)
        .join('')}
      ${beatsSectionHTML()}
      <div class="detail" role="group" aria-label="這個假名的說明" ${selected ? '' : 'hidden'}>${selected ? detailHTML(selected) : ''}</div>`;
    if (selected) cellOf(selected.kana).after(el.querySelector('.detail'));
    paintBar();
  }

  function select(kana) {
    selected = BY_KANA[kana];
    el.querySelectorAll('.cell.is-selected').forEach((c) => c.classList.remove('is-selected'));
    const cell = cellOf(kana);
    cell.classList.add('is-selected');
    const d = el.querySelector('.detail');
    d.innerHTML = detailHTML(selected);
    // 說明固定在畫面底部，但排在這個假名後面：用鍵盤或報讀時，下一個就是它，不用走完整張表。
    // 已經開著的只是換內容，不要再滑進來一次
    d.style.animation = d.hidden ? '' : 'none';
    cell.after(d);
    d.hidden = false;
    announce(`${NOTES[kana] ? `${markJa(NOTES[kana])}。` : ''}${statText(selected)}。說明和練習寫在下一個。`);
    say(conv(kana));
  }

  // back：焦點放回剛剛那個假名
  function close(back) {
    const cell = cellOf(selected.kana);
    selected = null;
    cell.classList.remove('is-selected');
    el.querySelector('.detail').hidden = true;
    if (back) cell.focus({ preventScroll: true });
  }

  el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.script) {
      script = t.dataset.script;
      setPref('chartScript', script);
      redraw(el, draw, t);
    } else if (t.dataset.kana) {
      select(t.dataset.kana);
    } else if (t.dataset.listen) {
      say(t.dataset.listen, { force: true });
    } else if (t.dataset.act === 'speak' && selected) {
      say(conv(selected.kana), { force: true });
    } else if (t.dataset.act === 'close') {
      close(true);
    }
  });

  el.addEventListener('change', (e) => {
    if (e.target.dataset.act !== 'romaji') return;
    setPref('showRomaji', e.target.checked);
    el.classList.toggle('hide-romaji', !e.target.checked);
    paintLevels();
  });

  const onKey = (e) => {
    if (e.key === 'Escape' && selected) close(el.querySelector('.detail').contains(document.activeElement));
  };
  document.addEventListener('keydown', onKey);

  function paintLevels() {
    el.querySelectorAll('.cell[data-kana]').forEach((b) => {
      b.classList.remove('m-new', 'm-learning', 'm-weak', 'm-good');
      b.classList.add(`m-${mastery(keyOf(BY_KANA[b.dataset.kana], script))}`);
      b.setAttribute('aria-label', cellLabel(BY_KANA[b.dataset.kana]));
    });
  }

  // 其他裝置的紀錄同步進來時，只更新熟練度顏色和次數，不整個重畫
  const offStats = onStatsChange(() => {
    paintLevels();
    el.querySelector('.review-card')?.remove();
    if (hasStats()) el.querySelector('.start-card:not(.next-step)')?.remove();
    el.insertAdjacentHTML('afterbegin', reviewCardHTML(['kana']));
    paintBar();
    const stat = el.querySelector('.d-stat');
    if (selected && stat) stat.textContent = statText(selected);
  });

  draw();
  return () => {
    document.removeEventListener('keydown', onKey);
    offStats();
  };
}
