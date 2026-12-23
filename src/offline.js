// 離線使用和加到主畫面，只有 GitHub Pages 版有：claude.ai 上的網頁不能自己存離線檔。
// 存檔的程式在 sw.js，這裡負責啟動它，並告訴練習紀錄面板（syncPanel.js）現在的狀態。

import { ALL, toKatakana } from './kana.js';

const ENABLED = import.meta.env.PROD && import.meta.env.MODE !== 'artifact';

let ready = false; // 已經存好，沒有網路也打得開
let installEvent = null; // Android 和電腦的 Chrome、Edge 可以由網頁跳出「安裝」視窗
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// iPad 會說自己是 Mac，用有沒有觸控來分
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// how：怎麼加到主畫面。'button' 按面板上的按鈕、'share' 從 iPhone 的分享選單、null 已經加了或不能加
export const getOfflineInfo = () => ({
  ready,
  how: isInstalled() ? null : installEvent ? 'button' : isIOS() ? 'share' : null,
});
export function onOfflineChange(fn) {
  listeners.add(fn);
}

// 要在按下按鈕時呼叫。視窗只能跳出一次，按了取消的話，瀏覽器之後會再給一次機會
export function install() {
  installEvent?.prompt();
  installEvent = null;
  notify();
}

// 假名的字型一定要存到：系統的字型有些假名長得不一樣（き、さ、り、ふ），會認錯。
// 其他中文字的字型有好幾 MB，看過哪些就存哪些，沒存到的用系統的楷體
async function saveFonts(worker) {
  const kana = ALL.map((i) => i.kana).join('');
  await document.fonts.load('600 1em "Klee One"', `${kana}っー${toKatakana(kana)}ッ`).catch(() => {});
  const fonts = performance.getEntriesByType('resource').map((x) => x.name);
  worker.postMessage({ fonts: fonts.filter((url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) });
}

export function initOffline() {
  if (!ENABLED || !('serviceWorker' in navigator)) return;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // 不要自己跳出來，等使用者按面板上的按鈕
    installEvent = e;
    notify();
  });
  addEventListener('appinstalled', () => {
    installEvent = null;
    notify();
  });
  const start = async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const { active } = await navigator.serviceWorker.ready;
      ready = true;
      notify();
      await saveFonts(active);
    } catch {
      /* 存不了（例如無痕視窗）就照常使用 */
    }
  };
  // 等畫面出來再存，不和第一次載入搶網路
  if (document.readyState === 'complete') start();
  else addEventListener('load', start);
}
