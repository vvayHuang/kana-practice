// 離線使用：第一次打開時把網頁存進瀏覽器，之後沒有網路也打得開。
// 這個檔案在背景執行，不和網頁一起打包：打包完由 vite.config.js 填入 __FILES__ 和 __VERSION__，輸出成 dist/sw.js。

/* global __FILES__, __VERSION__ */
const FILES = __FILES__; // 要存的檔案，第一個（./）是首頁
const APP = `kana-practice-${__VERSION__}`; // 內容有變，名字就不一樣
const FONTS = 'kana-practice-fonts'; // 字型不會跟著改版變，分開存
const FONT_CSS = 'https://fonts.googleapis.com';
const FONT_FILES = 'https://fonts.gstatic.com';
const WAIT = 3000; // 網路很慢時，等這麼久就先用存好的

// ---------- 存檔、換新版 ----------

async function saveApp() {
  const all = await Promise.all(
    FILES.map(async (file) => {
      const res = await fetch(file, { cache: 'reload' });
      if (!res.ok) throw new Error(`${file} ${res.status}`);
      return res;
    }),
  );
  // 剛發佈完的幾分鐘，拿到的首頁可能還是舊的，跟其他檔案對不起來。這次就不存，下次打開再試
  const html = await all[0].clone().text();
  if (!FILES.slice(1).every((file) => html.includes(file))) throw new Error('首頁還不是這一版');
  const cache = await caches.open(APP);
  await Promise.all(FILES.map((file, i) => cache.put(file, all[i])));
}

self.addEventListener('install', (e) => {
  // 網頁打開時就把所有檔案載入完了，直接換新版不會影響正在用的畫面
  e.waitUntil(saveApp().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // 同一個網域可能還有別的網站，只刪自己的舊版
  const old = (name) => name.startsWith('kana-practice-') && name !== APP && name !== FONTS;
  e.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter(old).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// ---------- 網頁要檔案時 ----------

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const { origin } = new URL(request.url);
  if (request.mode === 'navigate') e.respondWith(page(request));
  else if (origin === self.location.origin) e.respondWith(asset(request));
  else if (origin === FONT_CSS || origin === FONT_FILES) e.respondWith(font(e, request.url, origin === FONT_CSS));
});

// 首頁：有網路就拿最新的，沒網路、太慢或網站出問題時用存好的
async function page(request) {
  const saved = async () => (await caches.open(APP)).match('./');
  // no-cache：先問網站有沒有新的。不問的話，剛改版時可能拿到幾分鐘前的首頁，要的程式已經不在了
  const live = fetch(request.url, { cache: 'no-cache' }).then((res) => {
    if (res.status >= 500) throw new Error(res.status);
    return res;
  });
  const slow = new Promise((done) => setTimeout(done, WAIT)).then(saved);
  try {
    return (await Promise.race([live, slow])) || (await live);
  } catch {
    return (await saved()) || Response.error();
  }
}

// 程式和樣式：檔名裡有內容的編號，存過的一定是對的
async function asset(request) {
  const cache = await caches.open(APP);
  return (await cache.match(request, { ignoreVary: true })) || fetch(request);
}

// 字型：存過的直接用；列出有哪些字型檔的 CSS 偶爾會變，先用存的，再在背景更新
async function font(e, url, refresh) {
  const cache = await caches.open(FONTS);
  const load = async () => {
    const res = await fetch(url);
    // 存不下就算了，字型照樣給網頁用
    if (res.ok) e.waitUntil(cache.put(url, res.clone()).catch(() => {}));
    return res;
  };
  const saved = await cache.match(url, { ignoreVary: true });
  if (saved && refresh) e.waitUntil(load().catch(() => {}));
  return saved || load();
}

// 第一次打開時，字型在這個程式開始工作之前就載入了，由網頁告訴我們有哪些，再補存
self.addEventListener('message', (e) => {
  const urls = (e.data?.fonts || []).filter((url) => url.startsWith(`${FONT_CSS}/`) || url.startsWith(`${FONT_FILES}/`));
  e.waitUntil(Promise.allSettled(urls.map((url) => font(e, url, false))));
});
