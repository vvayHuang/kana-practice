import './style.css';
import { renderChart } from './chart.js';
import { mountQuiz } from './quiz.js';
import { renderWrite } from './write.js';
import { renderWordbook } from './wordbook.js';
import { renderSentencebook } from './sentencebook.js';
import { renderScene } from './scenebook.js';
import { BY_KANA } from './kana.js';
import { SCENE_BY_ID } from './scenes.js';
import { initSpeech } from './speech.js';
import { getPref, setPref, onRecord, onStatsChange, today } from './store.js';
import { initSync } from './sync.js';
import { initOffline } from './offline.js';
import { mountSyncButton } from './syncPanel.js';
import { dueCount } from './review.js';
import { icons, inkWash, toast } from './ui.js';

const app = document.getElementById('app');
app.innerHTML = `
  <header class="top">
    <div class="top-inner">
      <h1 class="vh" lang="ja">かな練習帳</h1>
      <nav class="tabs" aria-label="主要功能">
        <div class="tabs-inner">
          <a href="#kana" data-route="kana">假名<span class="tab-due"></span></a>
          <a href="#words" data-route="words">單字<span class="tab-due"></span></a>
          <a href="#sentences" data-route="sentences">句子<span class="tab-due"></span></a>
        </div>
      </nav>
      <div class="top-actions">
        <button type="button" class="icon-btn sync" id="sync-status" aria-expanded="false" aria-controls="sync-panel"></button>
        <button type="button" class="icon-btn" id="sound-toggle"></button>
        <div class="sync-panel" id="sync-panel" role="dialog" aria-labelledby="sync-title" tabindex="-1" hidden>
          <div class="sync-head">
            <h2 id="sync-title">練習紀錄</h2>
            <button type="button" class="icon-btn plain" data-close aria-label="關閉">${icons.close}</button>
          </div>
          <div class="sync-body"></div>
          <div class="backup"></div>
          <p class="backup-note" role="status"></p>
          <div class="offline"></div>
          <input type="file" id="backup-file" accept=".json,application/json" aria-label="選擇備份檔" hidden />
        </div>
      </div>
    </div>
  </header>
  <main id="view" class="wrap"></main>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
`;

// 自動發音開關
const soundBtn = document.getElementById('sound-toggle');
const paintSound = () => {
  const on = getPref('sound', true);
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.setAttribute('aria-label', on ? '自動發音：開' : '自動發音：關');
  soundBtn.title = on ? '自動發音：開' : '自動發音：關';
  soundBtn.innerHTML = on ? icons.volume : icons.mute;
};
soundBtn.addEventListener('click', () => {
  setPref('sound', !getPref('sound', true));
  paintSound();
  toast(getPref('sound', true) ? '已開啟自動發音' : '已關閉自動發音');
});
paintSound();
initSpeech();

// 右上的練習紀錄按鈕：紀錄存在哪裡、備份和還原、離線使用。還原之後設定也可能變了，整頁重畫
mountSyncButton(app, {
  onRestore: () => {
    paintSound();
    route();
  },
});
// 雲端同步（只有在 claude.ai 上打開才有作用）
initSync();
// 離線使用（只有 GitHub Pages 版）
initOffline();

// 簡單的 hash 路由。每個分頁先看熟悉度，再從底部的按鈕進去練習：
//   #kana 五十音表 → #kana/quiz 練習假名
//   #kana/beats 五十音表，捲到最下面的促音・長音
//   #kana/write/あ 描字：一筆一筆寫這個假名
//   #words 單字本 → #words/quiz 練習單字
//   #sentences 情境題的卡片和單字的例句 → #sentences/quiz 練習例句、#scenes/quiz 練習情境題
//   #kana/review、#words/review、#sentences/review、#scenes/review 今天該複習的題目
//   #scenes/greet 一個情境的題目 → #scenes/greet/quiz 練習這個情境（都算在句子分頁）
const ROUTES = {
  kana: (v) => renderChart(v),
  'kana/beats': (v) => renderChart(v),
  'kana/quiz': (v) => mountQuiz(v, 'kana'),
  words: (v) => renderWordbook(v),
  'words/quiz': (v) => mountQuiz(v, 'word'),
  sentences: (v) => renderSentencebook(v),
  'sentences/quiz': (v) => mountQuiz(v, 'sentence'),
  'scenes/quiz': (v) => mountQuiz(v, 'scene'),
  'kana/review': (v) => mountReview(v, 'kana', '#kana'),
  'words/review': (v) => mountReview(v, 'word', '#words'),
  'sentences/review': (v) => mountReview(v, 'sentence', '#sentences'),
  'scenes/review': (v) => mountReview(v, 'scene', '#sentences'),
};

// 沒有該複習的（例如做完後重新整理），就回到分頁
function mountReview(v, content, home) {
  if (dueCount(content)) return mountQuiz(v, content, { review: true });
  location.replace(home);
  return null;
}

// 一個情境的網址：#scenes/代號，後面加 /quiz 是練習
function sceneRoute(h) {
  const m = h.match(/^scenes\/([a-z]+)(\/quiz)?$/);
  if (!m || !SCENE_BY_ID[m[1]]) return null;
  return m[2] ? (v) => mountQuiz(v, 'scene', { scene: m[1] }) : (v) => renderScene(v, m[1]);
}

// 描字的網址：#kana/write/假名（一律用平假名；寫平假名還是片假名看五十音表選的）
function writeRoute(h) {
  try {
    const kana = decodeURIComponent(h.match(/^kana\/write\/(.+)$/)[1]);
    return BY_KANA[kana] ? [`kana/write/${encodeURIComponent(kana)}`, (v) => renderWrite(v, kana)] : null;
  } catch {
    return null; // 不是描字的網址
  }
}

// 回傳 [網址名稱, 畫面]。舊網址：#chart 是五十音表；#quiz 是以前的測驗頁，看上次練的是假名還是單字
function resolve(hash) {
  const h = hash.replace(/^#/, '');
  if (Object.hasOwn(ROUTES, h)) return [h, ROUTES[h]];
  const scene = sceneRoute(h);
  if (scene) return [h, scene];
  const write = writeRoute(h);
  if (write) return write;
  const name = h === 'quiz' ? (getPref('quizContent', 'kana') === 'word' ? 'words/quiz' : 'kana/quiz') : 'kana';
  return [name, ROUTES[name]];
}

// 分頁名稱旁邊標出今天該複習幾題，不用一頁一頁點開看
const TAB_CONTENT = { kana: ['kana'], words: ['word'], sentences: ['scene', 'sentence'] };
function paintDue() {
  document.querySelectorAll('[data-route]').forEach((a) => {
    const n = TAB_CONTENT[a.dataset.route].reduce((sum, c) => sum + dueCount(c), 0);
    a.querySelector('.tab-due').innerHTML = n
      ? `<span aria-hidden="true">${n > 99 ? '99+' : n}</span><span class="vh">，今天該複習 ${n} 題</span>`
      : '';
  });
}
onRecord(paintDue);
onStatsChange(paintDue);

const view = document.getElementById('view');
let cleanup = null;

function route() {
  const [name, mount] = resolve(location.hash);
  if (location.hash !== `#${name}`) {
    try {
      history.replaceState(null, '', `#${name}`);
    } catch {
      /* 改不了網址也沒關係，畫面照常顯示 */
    }
  }
  const tab = name.startsWith('scenes') ? 'sentences' : name.split('/')[0];
  document.querySelectorAll('[data-route]').forEach((a) => {
    if (a.dataset.route === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  cleanup?.();
  view.innerHTML = '';
  cleanup = mount(view);
  window.scrollTo(0, 0);
  if (name === 'kana/beats') document.getElementById('beats').scrollIntoView();
  paintDue();
}

// 開始複習的按鈕是連結，換頁前先讓墨從按鈕暈開
app.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-ink]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  inkWash(a, () => (location.hash = a.hash));
});

// 隔天才切回來：該複習的題目變了，重畫一次（作答到一半不打斷）
let day = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || today() === day || document.body.classList.contains('is-playing')) return;
  day = today();
  route();
});

window.addEventListener('hashchange', route);
route();
