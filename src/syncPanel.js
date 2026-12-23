// 頁首右上的「練習紀錄」按鈕：紀錄存在哪裡、備份和還原，以及離線使用。
// 在 claude.ai 上打開時是雲按鈕，顯示同步狀態，點開後列出雲端上每一份紀錄是哪台裝置、最後什麼時候練習。
import { getSyncInfo, onSyncChange } from './sync.js';
import { downloadBackup, readBackup } from './backup.js';
import { canDownload, onDownloadReady } from './files.js';
import { getOfflineInfo, install, onOfflineChange } from './offline.js';
import { getPref, hasStats, mergeBackup } from './store.js';
import { icons } from './ui.js';

const STATUS = {
  off: {
    icon: 'archive',
    title: '存在這個瀏覽器',
    text: '練習紀錄只存在這個瀏覽器裡。清掉網站資料、換手機或換瀏覽器就看不到了，記得偶爾備份。',
  },
  connecting: { icon: 'cloud', title: '正在連線', text: '正在連線到雲端…' },
  synced: { icon: 'cloudCheck', title: '已同步', text: '練習紀錄已同步到你的 Claude 帳號，下面每份紀錄的次數會加在一起計算。' },
  offline: { icon: 'cloudOff', title: '暫時連不上', text: '暫時連不上雲端，紀錄先存在這台裝置，連上後會自動同步。' },
  local: { icon: 'cloudOff', title: '只存在這台裝置', text: '沒有登入或沒有權限，練習紀錄只存在這台裝置。' },
};
const EMPTY_TEXT = '已連上 Claude 帳號，開始練習後紀錄會自動同步。';

// 裝置名稱是從雲端讀回來的，放進 HTML 前要跳脫
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// 今天 14:05／昨天 09:30／11 月 20 日／2025 年 3 月 2 日
function when(ms) {
  const d = new Date(ms);
  const now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (diff === 0) return `今天 ${hm}`;
  if (diff === 1) return `昨天 ${hm}`;
  const md = `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()} 年 ${md}`;
}

const num = (n) => n.toLocaleString('en-US');

function row({ name, tag = '', lastAt, answers }) {
  const meta = [answers ? `${num(answers)} 題` : '還沒練習', lastAt ? `最後練習 ${when(lastAt)}` : ''].filter(Boolean);
  return `
    <li class="device${tag ? ' mine' : ''}">
      <span class="device-name">${esc(name)}${tag ? ` <span class="device-tag">${tag}</span>` : ''}</span>
      <span class="device-meta">${meta.join(' · ')}</span>
    </li>`;
}

function bodyHtml(info) {
  const s = STATUS[info.status];
  const hasAny = info.mine.answers > 0 || info.others.length > 0;
  const cloud = info.loaded && (info.status === 'synced' || info.status === 'offline');
  const showList = hasAny && (cloud || info.status === 'off');
  const text = info.status === 'synced' && !hasAny ? EMPTY_TEXT : s.text;
  if (!showList) return `<p class="sync-text">${text}</p>`;

  // 有名稱的照最後練習時間排；舊版存的沒有名稱，合成一列
  const named = info.others.filter((d) => d.label).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  const old = info.others.filter((d) => !d.label);
  const oldRow = old.length
    ? `
    <li class="device old">
      <span class="device-name">較早的紀錄 ${old.length} 份</span>
      <span class="device-meta">共 ${num(old.reduce((n, d) => n + d.answers, 0))} 題</span>
      <span class="device-note">加上裝置名稱之前存的，看不出是哪台。如果那台還在用，下次在那台上打開就會顯示名稱。</span>
    </li>`
    : '';

  return `
    <p class="sync-text">${text}</p>
    <ul class="device-list">
      ${row({ name: info.mine.label, tag: '這台', ...info.mine })}
      ${named.map((d) => row({ name: d.label, ...d })).join('')}
      ${oldRow}
    </ul>
    ${cloud ? '<p class="sync-foot">同一台裝置換瀏覽器、用無痕視窗，或網站資料被清掉後，會另外存成一份，所以份數可能比實際的裝置多。</p>' : ''}`;
}

// ---------- 備份和還原 ----------

const SAVED = { download: '備份檔已經交給瀏覽器下載了。', share: '備份檔已經交給你選的 App 了。' };

// picked：選好還沒合併的備份
function backupHtml(picked) {
  if (picked) {
    const answers = Object.values(picked.stats).reduce((n, s) => n + s.c + s.w, 0);
    return `
      <p class="panel-title">${picked.savedAt ? `備份於 ${when(picked.savedAt)}` : '選好的備份'}</p>
      <p class="sync-text">裡面有 ${num(answers)} 題的紀錄。會和現在的紀錄合在一起，現在的不會不見。</p>
      <div class="panel-actions">
        <button type="button" class="btn primary" data-act="merge">合併進來</button>
        <button type="button" class="btn" data-act="cancel">取消</button>
      </div>`;
  }
  const at = getPref('backupAt', null);
  const last = !canDownload() ? '這裡不能下載檔案，但可以從備份還原。' : at ? `上次備份：${when(at)}。` : '還沒備份過。';
  return `
    <p class="panel-title">備份</p>
    <p class="sync-text">${last}備份是一個檔案，換到別的瀏覽器或裝置時，選「還原」就能把紀錄帶過去。</p>
    <div class="panel-actions">
      ${canDownload() ? `<button type="button" class="btn primary" data-act="backup"${hasStats() ? '' : ' disabled'}>下載備份</button>` : ''}
      <button type="button" class="btn" data-act="pick">還原</button>
    </div>`;
}

// ---------- 離線使用（只有 GitHub Pages 版） ----------

const INSTALL_TEXT = {
  button: '也可以安裝起來，從主畫面打開，紀錄是同一份。',
  // iPhone 主畫面上的 App 和 Safari 的資料是分開的；Safari 會清掉一陣子沒打開的網站的資料
  share:
    '在分享選單選「加入主畫面」，就能像 App 一樣打開，紀錄也比較不會被 Safari 清掉。不過兩邊的紀錄是分開的，要先在這裡下載備份，再到那邊還原。',
};

function offlineHtml({ ready, how }) {
  if (!ready) return '';
  return `
    <p class="panel-title">離線使用</p>
    <p class="sync-text">已經存好了，沒有網路也能用，只有「念出來」要連網。${INSTALL_TEXT[how] || ''}</p>
    ${how === 'button' ? '<div class="panel-actions"><button type="button" class="btn" data-act="install">安裝</button></div>' : ''}`;
}

// root 裡要有 #sync-status 按鈕、#sync-panel 和 #backup-file。onRestore：還原之後重畫畫面
export function mountSyncButton(root, { onRestore }) {
  const btn = root.querySelector('#sync-status');
  const panel = root.querySelector('#sync-panel');
  const body = panel.querySelector('.sync-body');
  const backup = panel.querySelector('.backup');
  const offline = panel.querySelector('.offline');
  const file = panel.querySelector('#backup-file');
  let open = false;
  let picked = null;

  // 內容有變才重畫，雲端更新時才不會把按到一半的按鈕換掉
  let painted = '';
  function paintBackup() {
    const html = backupHtml(picked);
    if (html !== painted) backup.innerHTML = painted = html;
  }

  const paintButton = (info) => {
    const s = STATUS[info.status];
    if (btn.dataset.state !== info.status) {
      btn.dataset.state = info.status;
      btn.innerHTML = icons[s.icon];
    }
    btn.setAttribute('aria-label', `練習紀錄：${s.title}`);
    btn.title = `練習紀錄：${s.title}`;
  };

  function setOpen(next, { returnFocus = false } = {}) {
    if (next === open) return;
    open = next;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      picked = null;
      body.innerHTML = bodyHtml(getSyncInfo());
      show('');
    } else if (returnFocus) {
      btn.focus();
    }
  }

  onSyncChange((info) => {
    paintButton(info);
    if (!open) return;
    body.innerHTML = bodyHtml(info);
    paintBackup();
  });
  paintButton(getSyncInfo());

  btn.addEventListener('click', () => setOpen(!open));
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return setOpen(false, { returnFocus: true });
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) ACTIONS[act]();
  });

  // note：上一個動作的結果。重畫之後按鈕換了一批，焦點放回面板，鍵盤才能接著往下按
  function show(note) {
    paintBackup();
    panel.querySelector('.backup-note').textContent = note;
    panel.focus();
  }
  const ACTIONS = {
    async backup() {
      show(SAVED[await downloadBackup()] || '這次沒有存到檔案。');
    },
    install,
    pick() {
      // 雲端上的紀錄還沒讀回來就合併，會不知道哪些已經有了，次數會重複
      const { status, loaded } = getSyncInfo();
      if (status === 'connecting' || (status === 'offline' && !loaded)) show('還沒連上雲端，等同步好再還原。');
      else file.click();
    },
    cancel() {
      picked = null;
      show('');
    },
    merge() {
      const { before, after } = mergeBackup(picked);
      picked = null;
      onRestore();
      body.innerHTML = bodyHtml(getSyncInfo());
      show(
        after > before
          ? `還原好了，多了 ${num(after - before)} 題，現在共 ${num(after)} 題。`
          : '這份備份裡的紀錄，這裡都已經有了。',
      );
    },
  };
  file.addEventListener('change', async () => {
    const [f] = file.files;
    if (!f) return;
    let note = '';
    try {
      picked = await readBackup(f);
    } catch (e) {
      picked = null;
      note = e.message;
    }
    file.value = ''; // 清掉，才能再選同一個檔案
    show(note);
  });
  onDownloadReady(() => {
    if (open) paintBackup();
  });
  const paintOffline = () => {
    offline.innerHTML = offlineHtml(getOfflineInfo());
  };
  onOfflineChange(paintOffline);
  paintOffline();
  // 點面板外面、按 Esc、換頁時收起來
  document.addEventListener('click', (e) => {
    // 按了面板裡的按鈕之後會重畫，那顆按鈕已經不在頁面上，所以看點下去當時的路徑
    const path = e.composedPath();
    if (open && !path.includes(panel) && !path.includes(btn)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (open && e.key === 'Escape') setOpen(false, { returnFocus: true });
  });
  window.addEventListener('hashchange', () => setOpen(false));
}
