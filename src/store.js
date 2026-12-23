// 練習紀錄和偏好設定。
//
// - 這台裝置的答題次數和偏好設定存在瀏覽器的 localStorage（無痕模式下可能存不了，程式照常運作）。
// - 在 claude.ai 上打開時，答題次數會同步到 Claude 帳號（見 sync.js）。每台裝置在雲端各有一份
//   自己的次數，畫面上顯示的是「這台裝置 + 其他裝置」加起來的結果。
//   每份紀錄只有一台裝置在寫，所以兩台同時練習也不會互相蓋掉。

const KEY = 'kana-practice:v1';
// lastAt：這台裝置最後一次答題的時間，只用來在同步清單上顯示「最後練習」
// since：這台裝置第一次打開有「到期複習」的版本是哪一天，用來安排舊紀錄的複習日（見 dueDay）
let state = { stats: {}, prefs: {}, device: null, lastAt: null, since: null };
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
        since: Number.isInteger(saved.since) ? saved.since : state.since,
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
    // 複習的安排以最後答題的那台為準
    if (Number.isInteger(s.d) && lastTime(s.h) > lastTime(t.h)) {
      t.d = s.d;
      t.l = Number.isInteger(s.l) ? s.l : -1;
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

const lastTime = (h) => (Array.isArray(h) && Math.abs(Number(h[h.length - 1]))) || 0;

// ---------- 日期 ----------

// 今天是第幾天（這台裝置的時區）。一天從凌晨 4 點算起，熬夜練習還算同一天
const DAY = 86400000;
const DAY_START = 4 * 3600000;
export function today() {
  const now = new Date();
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000 - DAY_START) / DAY);
}

load();
if (state.since === null) change(() => (state.since = state.since ?? today()));
recompute();

// ---------- 偏好設定（只存在這台裝置） ----------

export const getPref = (k, fallback) => (k in state.prefs ? state.prefs[k] : fallback);
export const setPref = (k, v) => change(() => (state.prefs[k] = v));

// ---------- 答題紀錄 ----------

const recordListeners = new Set();
const remoteListeners = new Set();

// 每個假名的紀錄：c 答對次數、w 答錯次數、h 最近幾次的對錯（見 RECENT）、
// t / n 最近幾次答對花的時間總和（毫秒）和次數、d 哪一天該複習、l 複習到第幾階（見 STEPS）。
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
    recompute(); // 別的分頁可能剛存了新的紀錄
    const before = total[key];
    const plan = nextPlan(key, ok, ms > slowLimit(key));
    state.lastAt = Date.now();
    const s = state.stats[key] || (state.stats[key] = { c: 0, w: 0 });
    if (ok) s.c++;
    else s.w++;
    const h = Array.isArray(s.h) ? s.h : [];
    const at = Math.max(Math.floor(state.lastAt / 1000), lastTime(before?.h) + 1); // 一定比上一次晚
    s.h = [...h, ok ? at : -at].slice(-RECENT);
    Object.assign(s, plan);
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

// ---------- 到期複習 ----------

// 每次到期都答對，就隔更久再複習：1 天、3 天、7 天……最久 60 天。
const STEPS = [1, 3, 7, 14, 30, 60];
const MAX_WAIT = STEPS[STEPS.length - 1];

// 已經排好的複習日；沒有排過（舊紀錄），或日期遠得不合理（裝置時間曾經不對）時回傳 null
const planned = (s) => (Number.isInteger(s?.d) && s.d <= today() + MAX_WAIT ? s.d : null);

// 答完一題之後，下次該哪一天複習
function nextPlan(key, ok, slow) {
  const s = total[key];
  const day = today();
  // 答錯：今天就要再答對一次，間隔從頭算
  if (!ok) return { l: -1, d: day };
  const d = planned(s);
  // 還沒到期就先練到：照原本的日子複習，同一天連答好幾次不會一直往後延
  if (d !== null && d > day) return { l: s.l, d };
  // 沒排過的舊紀錄，已經熟練的從第二階開始
  const l = d !== null ? s.l : mastery(key) === 'good' ? 0 : -1;
  // 答對但想很久的，留在同一階
  const next = Math.min(Math.max(slow ? l : l + 1, 0), STEPS.length - 1);
  return { l: next, d: day + STEPS[next] };
}

// 哪一天該複習；沒練過的回傳 null。
// 舊紀錄不知道上次是哪天練的，分散在更新後的兩週內複習，才不會同一天全部到期
const SPREAD = 14;
export function dueDay(key) {
  const s = total[key];
  if (!s) return null;
  return planned(s) ?? state.since + ([...key].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) % 9973, 7) % SPREAD);
}

export const isDue = (key) => !!total[key] && dueDay(key) <= today();

// 出題權重：越不熟的假名越常出現
const WEIGHT = { weak: 4, new: 3, learning: 2, good: 1 };
// 只錯過一次的假名畫面上標「練習中」，但出題時還是當成不熟的，要多出現
export function weight(key) {
  if (total[key] && recentRate(key) < 0.6) return WEIGHT.weak;
  const w = WEIGHT[mastery(key)];
  return isDue(key) ? Math.max(w, WEIGHT.new) : w; // 該複習的，就算已經熟練也要多出現
}

// 其他裝置的紀錄更新時通知畫面重畫，回傳取消訂閱的函式
export function onStatsChange(fn) {
  remoteListeners.add(fn);
  return () => remoteListeners.delete(fn);
}

// ---------- 備份（檔案的讀寫在 backup.js） ----------

// 要存進備份的內容：全部裝置加起來的紀錄、偏好設定
export function getBackup() {
  load();
  recompute();
  const { backupAt, ...prefs } = state.prefs;
  return { stats: total, prefs, since: state.since, lastAt: state.lastAt };
}

// 把備份合併進來，現在的紀錄不會變少。同一題兩邊都有時，次數取多的那一邊，不是相加：
// 備份裡的答題多半這裡本來就有，相加會重複計算，同一份還原兩次也會變兩倍。
// 確定是新的（比這裡最後一次還晚）才加上去。最近 5 次照時間合在一起，複習日以最後答題的那一邊為準。
// 雲端上其他裝置的次數已經算在 total 裡，這台只補上差額。回傳 { before, after } 合併前後總共答過幾題
export function mergeBackup(b) {
  const answers = () => Object.values(total).reduce((n, s) => n + s.c + s.w, 0);
  let before = 0;
  change(() => {
    recompute();
    before = answers();
    if (!before && b.since) state.since = Math.min(b.since, state.since);
    for (const [key, s] of Object.entries(b.stats)) {
      const t = total[key] || { c: 0, w: 0 };
      const last = lastTime(t.h);
      const added = (s.h || []).filter((x) => Math.abs(x) > last);
      const h = mergeRecent(t.h, s.h);
      const most = (now, theirs, sign) =>
        Math.max(now + added.filter((x) => x * sign > 0).length, theirs, h.filter((x) => x * sign > 0).length);
      const c = most(t.c, s.c, 1);
      const w = most(t.w, s.w, -1);
      const sameCount = c === t.c && w === t.w;
      if (sameCount && (!state.stats[key] || String(h) === String(t.h || []))) continue;

      const own = state.stats[key] || (state.stats[key] = { c: 0, w: 0 });
      own.c += c - t.c;
      own.w += w - t.w;
      if (h.length) own.h = h;
      const plan = added.length ? s : t;
      if (Number.isInteger(plan.d)) Object.assign(own, { d: plan.d, l: plan.l });
      if (s.n > 0 && (added.length || !t.n)) Object.assign(own, { n: s.n, t: s.t });
    }
    if (b.lastAt > (state.lastAt || 0)) state.lastAt = b.lastAt;
    state.prefs = { ...b.prefs, ...state.prefs }; // 這裡已經選過的設定不動
  });
  recompute();
  recordListeners.forEach((fn) => fn());
  remoteListeners.forEach((fn) => fn());
  return { before, after: answers() };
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
