import './style.css';
import { renderChart } from './chart.js';
import { mountQuiz } from './quiz.js';
import { renderWrite } from './write.js';
import { renderPrint } from './print.js';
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
import { announce, icons, inkWash, toast } from './ui.js';

document.documentElement.lang ||= 'zh-Hant'; // claude.ai 上的外框沒有寫，報讀才知道用中文念
const app = document.getElementById('app');
app.innerHTML = `
  <header class="top">
    <div class="top-inner">
      <span class="vh" lang="ja">かな練習帳</span>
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
  <div class="vh" id="live" aria-live="polite" aria-atomic="true"></div>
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
//   #kana/print 列印習字帖
//   #words 單字本 → #words/quiz 練習單字
//   #sentences 情境題的卡片和單字的例句 → #sentences/quiz 練習例句、#scenes/quiz 練習情境題
//   #kana/review、#words/review、#sentences/review、#scenes/review 今天該複習的題目
//   #scenes/greet 一個情境的題目 → #scenes/greet/quiz 練習這個情境（都算在句子分頁）
// 每一項是 [標題, 畫面]。標題畫面上看不到，是給螢幕報讀聽的：換頁時念出來，才知道到了哪裡
const ROUTES = {
  kana: ['五十音表', (v) => renderChart(v)],
  'kana/beats': ['五十音表', (v) => renderChart(v)],
  'kana/print': ['列印習字帖', (v) => renderPrint(v)],
  'kana/quiz': ['練習假名', (v) => mountQuiz(v, 'kana')],
  words: ['單字', (v) => renderWordbook(v)],
  'words/quiz': ['練習單字', (v) => mountQuiz(v, 'word')],
  sentences: ['句子', (v) => renderSentencebook(v)],
  'sentences/quiz': ['練習例句', (v) => mountQuiz(v, 'sentence')],
  'scenes/quiz': ['練習情境題', (v) => mountQuiz(v, 'scene')],
  'kana/review': ['複習假名', (v) => mountReview(v, 'kana', '#kana')],
  'words/review': ['複習單字', (v) => mountReview(v, 'word', '#words')],
  'sentences/review': ['複習例句', (v) => mountReview(v, 'sentence', '#sentences')],
  'scenes/review': ['複習情境題', (v) => mountReview(v, 'scene', '#sentences')],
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
  const scene = SCENE_BY_ID[m?.[1]];
  if (!scene) return null;
  return m[2]
    ? [`練習情境題：${scene.name}`, (v) => mountQuiz(v, 'scene', { scene: scene.id })]
    : [`情境題：${scene.name}`, (v) => renderScene(v, scene.id)];
}

// 描字的網址：#kana/write/假名（一律用平假名；寫平假名還是片假名看五十音表選的）
function writeRoute(h) {
  try {
    const kana = decodeURIComponent(h.match(/^kana\/write\/(.+)$/)[1]);
    return BY_KANA[kana] ? [`kana/write/${encodeURIComponent(kana)}`, '寫假名', (v) => renderWrite(v, kana)] : null;
  } catch {
    return null; // 不是描字的網址
  }
}

// 回傳 [網址名稱, 標題, 畫面]。舊網址：#chart 是五十音表；#quiz 是以前的測驗頁，看上次練的是假名還是單字
function resolve(hash) {
  const h = hash.replace(/^#/, '');
  if (Object.hasOwn(ROUTES, h)) return [h, ...ROUTES[h]];
  const scene = sceneRoute(h);
  if (scene) return [h, ...scene];
  const write = writeRoute(h);
  if (write) return write;
  const name = h === 'quiz' ? (getPref('quizContent', 'kana') === 'word' ? 'words/quiz' : 'kana/quiz') : 'kana';
  return [name, ...ROUTES[name]];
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
let first = true; // 剛打開網頁時，讓報讀軟體自己從頭念

function route() {
  const [name, title, mount] = resolve(location.hash);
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
  view.innerHTML = `<h1 class="vh page-title" tabindex="-1">${title}</h1>`;
  announce('');
  cleanup = mount(view);
  window.scrollTo(0, 0);
  if (name === 'kana/beats') document.getElementById('beats').scrollIntoView();
  paintDue();
  // 按的如果是頁面裡的連結，換頁後就不在了，焦點放到新的標題。
  // 焦點還在頁首的分頁上就不動，只念出標題；直接開始作答的頁面（複習）已經放在題目上了
  const heading = name === 'kana/beats' ? '#beats h2' : '.page-title';
  if (first) first = false;
  else if (document.activeElement === document.body) view.querySelector(heading).focus({ preventScroll: true });
  else if (!view.contains(document.activeElement)) announce(title);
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
