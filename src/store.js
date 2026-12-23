// 練習紀錄和偏好設定。
//
// - 這台裝置的答題次數和偏好設定存在瀏覽器的 localStorage（無痕模式下可能存不了，程式照常運作）。
// - 在 claude.ai 上打開時，答題次數會同步到 Claude 帳號（見 sync.js）。每台裝置在雲端各有一份
//   自己的次數，畫面上顯示的是「這台裝置 + 其他裝置」加起來的結果。
//   每份紀錄只有一台裝置在寫，所以兩台同時練習也不會互相蓋掉。

const KEY = 'kana-practice:v1';
// lastAt：這台裝置最後一次答題的時間，只用來在同步清單上顯示「最後練習」
let state = { stats: {}, prefs: {}, device: null, lastAt: null };
let others = {}; // 其他裝置的次數加總（由 sync.js 填入）
let total = {}; // 畫面上用的：這台裝置 + 其他裝置

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = {
        stats: saved.stats || {},
        prefs: saved.prefs || {},
        device: saved.device || state.device,
        lastAt: Number.isFinite(saved.lastAt) ? saved.lastAt : null,
      };
    }
  } catch {
    /* 讀不到就用目前的紀錄 */
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* 存不了就算了 */
  }
}

// 改資料前先重新讀一次，同時開好幾個分頁時才不會互相蓋掉
function change(fn) {
  load();
  fn();
  save();
}

function recompute() {
  total = addStats({}, state.stats);
  addStats(total, others);
}

function addStats(into, from) {
  for (const [key, s] of Object.entries(from || {})) {
    const c = Number(s?.c);
    const w = Number(s?.w);
    if (!(c >= 0) || !(w >= 0) || c + w === 0) continue;
    const t = into[key] || (into[key] = { c: 0, w: 0 });
    t.c += c;
    t.w += w;
    // 作答時間（舊紀錄沒有這兩個欄位）
    const n = Number(s.n);
    const ms = Number(s.t);
    if (n > 0 && ms >= 0) {
      t.n = (t.n || 0) + n;
      t.t = (t.t || 0) + ms;
    }
    if (Array.isArray(s.h)) t.h = mergeRecent(t.h, s.h);
  }
  return into;
}

// 熟練度只看最近這幾次。每次記成一個數字：答題時間（秒），答錯的是負數，照時間由舊到新排
const RECENT = 5;

// 幾台裝置的最近幾次合在一起，照時間排好，只留最後幾次。
// 同一次答題只算一次（幾份紀錄合併過的話，同一次可能出現在兩份裡）
function mergeRecent(a = [], b = []) {
  const all = new Set([...a, ...b].filter((x) => Number.isFinite(x) && x !== 0));
  return [...all].sort((x, y) => Math.abs(x) - Math.abs(y)).slice(-RECENT);
}

load();
recompute();

// ---------- 偏好設定（只存在這台裝置） ----------

export const getPref = (k, fallback) => (k in state.prefs ? state.prefs[k] : fallback);
export const setPref = (k, v) => change(() => (state.prefs[k] = v));

// ---------- 答題紀錄 ----------

const recordListeners = new Set();
const remoteListeners = new Set();

// 每個假名的紀錄：c 答對次數、w 答錯次數、h 最近幾次的對錯（見 RECENT）、
// t / n 最近幾次答對花的時間總和（毫秒）和次數。
// ms 是這一題從出現到作答花的時間，只有答對時才計入；發呆太久的不算。
const TIME_WINDOW = 5; // 作答時間只看最近大約 5 次，變快之後很快就會反映出來
const TIME_CAP = 10000;
const TIME_IGNORE = 30000;
const SLOW_MS = 3000; // 平均超過這個時間就算「答對但還不熟」
// 單字的紀錄用 word: 開頭，句子用 sent: 開頭，情境題用 scene: 開頭；要讀得越多，時間放得越寬
export const slowLimit = (key) =>
  key.startsWith('sent:') || key.startsWith('scene:') ? SLOW_MS * 4 : key.startsWith('word:') ? SLOW_MS * 2 : SLOW_MS;

export function record(key, ok, ms) {
  change(() => {
    state.lastAt = Date.now();
    const s = state.stats[key] || (state.stats[key] = { c: 0, w: 0 });
    if (ok) s.c++;
    else s.w++;
    const h = Array.isArray(s.h) ? s.h : [];
    const at = Math.max(Math.floor(state.lastAt / 1000), Math.abs(h[h.length - 1] || 0) + 1); // 一定比上一次晚
    s.h = [...h, ok ? at : -at].slice(-RECENT);
    if (ok && ms > 0 && ms < TIME_IGNORE) {
      let n = Number(s.n) || 0;
      let t = Number(s.t) || 0;
      if (n >= TIME_WINDOW) {
        t = (t / n) * (TIME_WINDOW - 1);
        n = TIME_WINDOW - 1;
      }
      s.n = n + 1;
      s.t = Math.round(t + Math.min(ms, TIME_CAP));
    }
  });
  recompute();
  recordListeners.forEach((fn) => fn());
}

export const getStat = (key) => total[key] || null;

// 有沒有練習紀錄（含其他裝置同步來的）；prefix 給了就只看那一種，例如 'word:' 只看單字
export const hasStats = (prefix = '') => Object.keys(total).some((k) => k.startsWith(prefix));

// 最近答對時平均花幾毫秒，沒有紀錄回傳 null
export function avgTime(key) {
  const s = total[key];
  return s?.n > 0 ? s.t / s.n : null;
}

export const isSlow = (key) => avgTime(key) > slowLimit(key);

// 最近 5 次的答對率（0–1）。只看最近，以前錯再多次，練起來了就會變熟練；以前很熟，最近一直錯也會掉下來。
// 舊版的紀錄只有總次數，不知道最近幾次的對錯：不足 5 次的部分先用以前的平均補上，多練幾次就會換成真的紀錄。
export function recentRate(key) {
  const s = total[key];
  if (!s) return 0;
  const h = s.h || [];
  const right = h.filter((x) => x > 0).length;
  const oldN = Math.max(0, s.c + s.w - h.length);
  const oldC = Math.min(oldN, Math.max(0, s.c - right));
  const fill = Math.min(RECENT - h.length, oldN);
  if (!fill) return right / h.length;
  return (right * oldN + fill * oldC) / ((h.length + fill) * oldN);
}

// 最近 5 次答對幾次；總共還沒答超過 5 次，或舊紀錄看不出來時回傳 null
export function recentRight(key) {
  const s = total[key];
  if (!s?.h || s.h.length < RECENT || s.c + s.w <= RECENT) return null;
  return s.h.filter((x) => x > 0).length;
}

// new 未練習 / learning 練習中 / weak 常答錯 / good 已熟練，照最近 5 次的答對率分
// 答對率夠高但想很久才答出來的，還是算「練習中」
// 只錯過一次還不算「常答錯」，至少錯兩次才算
export function mastery(key) {
  const s = total[key];
  if (!s) return 'new';
  const acc = recentRate(key);
  if (acc < 0.6 && s.w >= 2) return 'weak';
  if (s.c >= 3 && acc >= 0.8 && !isSlow(key)) return 'good';
  return 'learning';
}

// 出題權重：越不熟的假名越常出現
const WEIGHT = { weak: 4, new: 3, learning: 2, good: 1 };
// 只錯過一次的假名畫面上標「練習中」，但出題時還是當成不熟的，要多出現
export function weight(key) {
  if (total[key] && recentRate(key) < 0.6) return WEIGHT.weak;
  return WEIGHT[mastery(key)];
}

// 其他裝置的紀錄更新時通知畫面重畫，回傳取消訂閱的函式
export function onStatsChange(fn) {
  remoteListeners.add(fn);
  return () => remoteListeners.delete(fn);
}

// ---------- 給 sync.js 用 ----------

export function getDeviceId() {
  if (!state.device) {
    const rand = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
    change(() => (state.device = state.device || `d-${rand}`));
  }
  return state.device;
}

export function getOwnStats() {
  load();
  return state.stats;
}

export function getOwnLastAt() {
  load();
  return state.lastAt;
}

export function onRecord(fn) {
  recordListeners.add(fn);
  return () => recordListeners.delete(fn);
}

// 這台裝置的雲端紀錄被合併到別份之後，把已經算進去的次數扣掉，避免同一批答題算兩次。
// 合併之後才答的題目會留下來。
export function subtractOwnStats(done) {
  change(() => {
    for (const [key, d] of Object.entries(done || {})) {
      const s = state.stats[key];
      if (!s) continue;
      s.c = Math.max(0, s.c - (Number(d?.c) || 0));
      s.w = Math.max(0, s.w - (Number(d?.w) || 0));
      const n = (Number(s.n) || 0) - (Number(d?.n) || 0);
      if (n > 0) {
        s.n = n;
        s.t = Math.max(0, (Number(s.t) || 0) - (Number(d?.t) || 0));
      } else {
        delete s.n;
        delete s.t;
      }
      if (Array.isArray(s.h)) {
        const gone = new Set(Array.isArray(d?.h) ? d.h : []);
        const left = Math.min(RECENT, s.c + s.w); // 留下來的不會比剩下的次數多
        s.h = left ? s.h.filter((x) => !gone.has(x)).slice(-left) : [];
      }
      if (s.c + s.w === 0) delete state.stats[key];
    }
  });
  recompute();
  remoteListeners.forEach((fn) => fn());
}

// 傳入其他裝置的紀錄（每台一份），有變動才通知畫面
export function setOtherDevices(list) {
  const next = list.reduce((acc, s) => addStats(acc, s), {});
  if (JSON.stringify(next) === JSON.stringify(others)) return;
  others = next;
  load();
  recompute();
  remoteListeners.forEach((fn) => fn());
}
