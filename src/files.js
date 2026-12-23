// 把網頁做出來的內容存成檔案（備份、習字帖的 PDF）。

const pad = (n) => String(n).padStart(2, '0');
export const dateName = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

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

// 存成檔案。回傳 'download' 或 'share'；使用者在 claude.ai 的確認視窗或分享選單按了取消，或存不了時回傳 null
export async function saveFile(name, text, type) {
  if (downloads) {
    try {
      await downloads.save({ filename: name, data: text });
      return 'download';
    } catch {
      return null;
    }
  }
  const files = [new File([text], name, { type })];
  if (navigator.standalone && navigator.canShare?.({ files })) {
    // iPhone 主畫面上的 App 沒有下載功能，改用分享選單（可以選「儲存到檔案」）
    try {
      await navigator.share({ files });
      return 'share';
    } catch {
      return null;
    }
  }
  const url = URL.createObjectURL(files[0]);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'download';
}
