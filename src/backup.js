// 備份：把練習紀錄存成一個檔案，在別的瀏覽器或裝置上可以還原。
// 還原是合併進來，不是蓋掉，怎麼合併寫在 store.js 的 mergeBackup。
//
// 檔案是 JSON：{ app, version, savedAt, stats, prefs, since, lastAt }。
// stats 是全部裝置加起來的紀錄（格式見 store.js），prefs 是偏好設定。

import { getBackup, setPref, today } from './store.js';

const APP = 'kana-practice';
const VERSION = 1; // 以後格式改了、舊版讀不懂時才加
const MAX_SIZE = 3e6; // 正常的備份大約 100 KB

// ---------- 下載 ----------

const pad = (n) => String(n).padStart(2, '0');
function fileName(d) {
  return `kana-practice-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

// claude.ai 上的網頁不能直接下載，要透過平台的 downloads 功能（發佈時要開啟）
const inClaude = typeof window !== 'undefined' && typeof window.claude?.use === 'function';
let downloads = null;
export const canDownload = () => !inClaude || !!downloads;
export function onDownloadReady(fn) {
  if (!inClaude) return;
  window.claude.use('downloads').then(
    (d) => {
      downloads = d;
      if (d) fn();
    },
    () => {},
  );
}

const asFile = (text, now) => new File([text], fileName(now), { type: 'application/json' });

// 存成檔案。回傳 'download' 或 'share'；使用者在 claude.ai 的確認視窗或分享選單按了取消，或存不了時回傳 null
export async function downloadBackup() {
  const now = new Date();
  let how = 'download';
  const text = JSON.stringify({ app: APP, version: VERSION, savedAt: now.getTime(), ...getBackup() });
  if (downloads) {
    try {
      await downloads.save({ filename: fileName(now), data: text });
    } catch {
      return null;
    }
  } else if (navigator.standalone && navigator.canShare?.({ files: [asFile(text, now)] })) {
    // iPhone 主畫面上的 App 沒有下載功能，改用分享選單（可以選「儲存到檔案」）
    try {
      await navigator.share({ files: [asFile(text, now)] });
      how = 'share';
    } catch {
      return null;
    }
  } else {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(now);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  setPref('backupAt', now.getTime());
  return how;
}

// ---------- 讀取 ----------

const count = (x) => (Number.isInteger(x) && x > 0 && x < 1e6 ? x : 0);

// 檔案可能壞掉或被改過，每個欄位都檢查，不對的就丟掉
function cleanStat(s) {
  const out = { c: count(s?.c), w: count(s?.w) };
  if (!(out.c + out.w)) return null;
  // 未來的時間會讓之後的答題排在它前面，不要
  const limit = Date.now() / 1000 + 86400;
  const list = Array.isArray(s.h) ? s.h : [];
  const h = [...new Set(list)].filter((x) => Number.isInteger(x) && x !== 0 && Math.abs(x) < limit);
  if (h.length) out.h = h;
  if (count(s.n) && s.t >= 0 && Number.isFinite(s.t)) [out.n, out.t] = [s.n, s.t];
  if (count(s.d)) {
    out.d = s.d;
    out.l = Number.isInteger(s.l) && s.l >= -1 && s.l < 10 ? s.l : -1;
  }
  return out;
}

const isWord = (x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
const isPref = (v) =>
  typeof v === 'boolean' || Number.isFinite(v) || isWord(v) || (Array.isArray(v) && v.length < 100 && v.every(isWord));

const pick = (obj, clean) => {
  const out = {};
  for (const [k, v] of Object.entries(obj && typeof obj === 'object' ? obj : {})) {
    const x = clean(k, v);
    if (x !== null) out[k] = x;
  }
  return out;
};

// 讀一個備份檔。不能用的話丟出 Error，message 是給使用者看的說明
export async function readBackup(file) {
  let data = null;
  try {
    if (file.size <= MAX_SIZE) data = JSON.parse(await file.text());
  } catch {
    /* 不是 JSON */
  }
  if (data?.app !== APP) throw new Error('這個檔案不是かな練習帳的備份，請選「kana-practice」開頭的檔案。');
  if (!(data.version <= VERSION)) throw new Error('這份備份是新版存的，重新整理網頁之後再試一次。');
  const stats = pick(data.stats, (k, v) => (/^(hira|kata|word|sent|scene):.{1,200}$/.test(k) ? cleanStat(v) : null));
  if (!Object.keys(stats).length) throw new Error('這份備份裡沒有練習紀錄。');
  const time = (x) => (Number.isFinite(x) && x > 0 && x < Date.now() + 86400000 ? x : null);
  return {
    savedAt: time(data.savedAt),
    lastAt: time(data.lastAt),
    since: count(data.since) && data.since <= today() ? data.since : null,
    prefs: pick(data.prefs, (k, v) => (/^[a-z]\w{0,40}$/i.test(k) && k !== 'backupAt' && isPref(v) ? v : null)),
    stats,
  };
}
