// 離線使用：存檔、斷網時打開、網站改版

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { answerKana, expect, practised, readSaved, saved, test as base } from './helpers.js';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };

// 假裝發佈了新版：程式換了檔名，首頁指到新的檔名
const OLD_JS = /index-[\w-]+\.js/;
const NEW_JS = 'index-NEW.js';
const nextVersion = (path, text) => {
  if (path === 'index.html') return text.replace(OLD_JS, NEW_JS).replace('<title>', '<title>新版 ');
  if (path === 'sw.js') return text.replace(OLD_JS, NEW_JS).replace(/(kana-practice-)[0-9a-f]{12}/, '$1new');
  return text;
};

// 每個測試自己的網站，可以隨時改變狀態：
//   site.mode = 'ok' 正常、'down' 連不上、'slow' 一直沒有回應、'broken' 網站出錯（503）
//   site.edit = (路徑, 內容) => 新的內容，用來假裝改版
const test = base.extend({
  site: async ({}, use) => {
    const site = { mode: 'ok', edit: (_, text) => text };
    site.js = (await readFile(`${DIST}index.html`, 'utf8')).match(OLD_JS)[0];
    const server = createServer(async (req, res) => {
      if (site.mode === 'down') return req.socket.destroy();
      if (site.mode === 'slow') return;
      if (site.mode === 'broken') return res.writeHead(503).end('網站維修中');
      const path = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
      try {
        const type = TYPES[extname(path)];
        const body = await readFile(DIST + path.replace(NEW_JS, site.js), type ? 'utf8' : null);
        // 和 GitHub Pages 一樣，讓瀏覽器把檔案留 10 分鐘
        res.writeHead(200, { 'content-type': type || 'image/png', 'cache-control': 'max-age=600' });
        res.end(type ? site.edit(path, body) : body);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    site.url = `http://127.0.0.1:${server.address().port}/`;
    await use(site);
    server.closeAllConnections();
    server.close();
  },
  // 打開網頁，等它存好
  visit: async ({ open, site }, use) => {
    await use(async (hash, options = {}) => {
      const page = await open(hash, { ...options, context: { baseURL: site.url, serviceWorkers: 'allow', ...options.context } });
      await expect(page.locator('.offline')).toContainText('已經存好了');
      return page;
    });
  },
});

const cacheNames = (page) => page.evaluate(async () => (await caches.keys()).sort());
const appCaches = async (page) => (await cacheNames(page)).filter((n) => n !== 'kana-practice-fonts' && n.startsWith('kana-practice-'));

test('打開過一次，之後沒有網路也能打開、練習，紀錄照樣存', async ({ visit, site }) => {
  const page = await visit('#kana/quiz', { state: saved({}, { quizGroups: ['a'], quizLength: 10 }) });
  site.mode = 'down';
  await page.reload();
  await page.locator('[data-act="start"]').click();
  await answerKana(page);
  await expect(page.locator('.counter')).toContainText('2');
  expect(Object.keys((await readSaved(page)).stats)).toHaveLength(1);

  for (const [hash, text] of [
    ['#kana', '清音'],
    ['#kana/write/あ', '第 1 筆'],
    ['#words', '單字本'],
    ['#sentences', '情境題'],
  ]) {
    await page.goto(`${site.url}${hash}`);
    await page.reload();
    await expect(page.locator('#view')).toContainText(text);
  }
});

test('網路很慢或網站出錯時，用存好的', async ({ visit, site }) => {
  const page = await visit('#kana', { state: saved({ 'hira:あ': practised(3) }) });
  for (const mode of ['slow', 'broken']) {
    site.mode = mode;
    await page.reload();
    await expect(page.locator('.cell.m-good'), mode).toHaveCount(1);
  }
});

test('改版：有網路就看到新版，舊的檔案會清掉，別的網站存的不動', async ({ visit, site }) => {
  const page = await visit('#kana');
  const [old] = await appCaches(page);
  await page.evaluate(() => caches.open('another-site'));
  site.edit = nextVersion;

  await page.goto('about:blank');
  await page.goto(site.url);
  await expect(page).toHaveTitle('新版 かな練習帳');
  await expect.poll(() => cacheNames(page)).toEqual(['another-site', 'kana-practice-fonts', 'kana-practice-new']);
  expect(old).not.toBe('kana-practice-new');

  site.mode = 'down';
  await page.reload();
  await expect(page).toHaveTitle('新版 かな練習帳');
  await expect(page.locator('.cell').first()).toBeVisible();
});

test('剛改版時，不會拿到瀏覽器還留著的舊首頁', async ({ browser, site }) => {
  // 不用 open：它會擋外面的網站，而只要有擋，瀏覽器就不留檔案，測不出來。改成把首頁上的字型拿掉
  const noFonts = (path, text) => (path === 'index.html' ? text.replace(/<link[^>]+fonts\.googleapis[^>]+>/g, '') : text);
  site.edit = noFonts;
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await context.newPage();
  await page.goto(site.url);
  await expect(page.locator('.offline')).toContainText('已經存好了');
  site.edit = (path, text) => nextVersion(path, noFonts(path, text));
  await page.goto('about:blank');
  await page.goto(site.url);
  await expect(page).toHaveTitle('新版 かな練習帳');
  await context.close();
});

test('改版到一半（首頁還是舊的）：不存，繼續用舊版', async ({ visit, site }) => {
  const page = await visit('#kana');
  const before = await appCaches(page);
  site.edit = (path, text) => (path === 'sw.js' ? nextVersion(path, text) : text);
  const state = page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update().catch(() => {});
    const worker = reg.installing;
    if (!worker) return 'none';
    return new Promise((done) => {
      worker.onstatechange = () => ['redundant', 'activated'].includes(worker.state) && done(worker.state);
    });
  });
  expect(await state).toBe('redundant');
  expect(await appCaches(page)).toEqual(before);
  site.mode = 'down';
  await page.reload();
  await expect(page.locator('.cell').first()).toBeVisible();
});

// 只有一個「あ」的字型（Klee One，SIL OFL 1.1 授權）
const FONT = Buffer.from(
  'd09GMgABAAAAAATsABAAAAAACLAAAASUAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGYIGG3AcSgZgADwRCAqEcIQECwoAATYCJAMOBCAFg14HIBckGBAbIQfIxKfHzXo/PwSteurmVFYcTjvsnQOrZrly4p7//97pn5V+gZbop44nEOAf+zbGoDX5P2ySlAU2aEwr0ITCwAK2LMozEx1ekVrvaSu+BwTAYsjwLVhwOXklNajqXjA5goT+yd5hJAx0jg3Cb7hzrBN+I53TY0gAB2lmwMIL7ti7gdNvLaHCaviB0CMgiKX9FrawhAYqEMwHoVdA4Iv5fOwpZBCW7CmeA0chAINNnOmhxSDiPpwc7O7rGuzumx7s6R2fHB8dOzisgB8ywJwLmDNnzMEmdYgiGJwiYNSdI9OwnavuHIH5huhVZCo4glvRZYlvVygQJd4fVkAi3he30wMMlzc+iBJtxuZOTkdB5p3DJOsJOHuhPM/S60wDJACjYxoAFPebkDZEESfoHJVJYVjmT+fVF1cjA3xEFlWLMwA7Q/gOa0ggAERgTkQx8MzCdes00W1zIGBYBAB3NgZjHRVFopDUxI8eXCQIxTABEUUoZvGqRF9CjQuBPwnSTr+E4R/JUkrpRpVjrZXUcrSnr7dHasH1pfSaz1Po9bZbhZwNWxxWEO327dsVOltoDHYGA1BzVFAodEZ7o0IHjZ1h1S6lcocpfq3guFUQLjquhGbdvn3K5XceBK9aZbdKuXzHHqK1N653fmKK3nbt1iVo9LZrBUEQfLZCo1x+w2QymbzXEO3s5dm8FWuIVmtv3L5dobPVQ2OwMxig0UO/0vao4LNmi8sNU/4JojUS4+6avULK6vVEu8HljKnm5EMfvUJntDeuJ9oVDmuemIL1K6HZ1D2P/5K/GZlgTDDaX05eHXc2Lnm1S7xejU3buY4Vmbva7BfMvxNEOVXqyiyiZBl2kQOVUInN/G3lUjeV5JWILTKVQuKDrTVWih/zuZwseV7auczojPT/V3Y4KBe5X7SzKPnvRu4StsOM+PA2HEm9nPd2/zPnkBQaGiO1kOZHFZVm18dXB/0zYya3lFxo5Lsim3LSGub62XpY5tytCPrULp6lUmu7Np2MRZSEtaeUowzLcJEOW4qt/y3b0Pr2XFc3J3OGEO6NRf+NFbTOwMvewsomItd6/WfhP43WcIy35cvXrVkp1aVnpByRS5UeZe/BYYA4rd6BsrvtFim/yZT0y6iGd9d8tG/vu5/lHBUNYhAbSg+/V0HG4gY78/+HAP1SNPzrwIZCKQYp/RI9pO1gAqs4xlnmd7jC9RtDEulbzcrQ9xZHWLkobMbsbCfwwlE7A3Nst1PEQT3JHrZL4Iy6DAdeSHjdHHEABjCNaagxhSSEIxxT6MYkBqHGdMKEYerxEYRhHJPoRzjKkYcSFGMEvegV7mPoRSiqt49iEFkYxwh6UCdg0o7D52PgEYkwRCICEWN/MvJQj+J4uWRfeJW5H3Mwgk5MEgO8YOeHszEONRZcBfRfX5NHFCLqJo8aDFggPvorMIlxDOXQTRvOxBxMY+CKV0+BR8A9yvVj8OCpOehCGLoxjlGEo+9ac9OYZ6UPi1DoZmkK4WwQ+I/i1VpxLaJQXCaWIL/+r6Jf0i/F8//NsnlvCwKDfSd30i+pmn6JdtJG1QAA',
  'base64',
);

test('字型：假名的字型第一次打開就存好，離線時用存的', async ({ visit, site }) => {
  let online = true;
  const css = "@font-face { font-family: 'Klee One'; font-weight: 600; src: url(https://fonts.gstatic.com/a.woff2) }";
  const cors = { 'access-control-allow-origin': '*' };
  const init = 'document.fonts.onloadingdone = (e) => (window.loadedFonts = e.fontfaces.length)';
  const page = await visit('#sentences', {
    init,
    clock: false,
    // 比 helpers.js 裡擋掉外面網站的那條晚加，所以先用這條
    route: (ctx) =>
      ctx.route(/fonts\.(googleapis|gstatic)\.com/, (route) => {
        if (!online) return route.abort();
        const isCss = route.request().url().includes('googleapis');
        return route.fulfill({ headers: cors, contentType: isCss ? 'text/css' : 'font/woff2', body: isCss ? css : FONT });
      }),
  });
  const savedFonts = () =>
    page.evaluate(async () => (await (await caches.open('kana-practice-fonts')).keys()).map((r) => new URL(r.url).host).sort());
  await expect.poll(savedFonts).toEqual(['fonts.googleapis.com', 'fonts.gstatic.com']);

  online = false;
  site.mode = 'down';
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.loadedFonts)).toBe(1);
});

test('離線時不出「念出來」，連上網又出現', async ({ visit }) => {
  const page = await visit('#kana/quiz', { state: saved({}, { quizGroups: ['a'] }), init: 'window.SpeechRecognition ||= class {}' });
  const say = page.locator('[data-val="say"]');
  await expect(say).toBeVisible();
  await page.context().setOffline(true);
  await expect(say).toHaveCount(0);
  await expect(page.locator('#view')).toContainText('現在沒有網路，所以沒有「念出來」');
  await page.context().setOffline(false);
  await expect(say).toBeVisible();
});

test('面板：可以安裝時有按鈕，按一次就收起來', async ({ visit }) => {
  const page = await visit('#kana', { context: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile Safari/537.36' } });
  await page.locator('#sync-status').click();
  const button = page.locator('[data-act="install"]');
  await expect(page.locator('.offline')).toContainText('沒有網路也能用');
  await expect(button).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => (window.asked = (window.asked || 0) + 1);
    window.dispatchEvent(e);
    window.stopped = e.defaultPrevented;
  });
  await button.click();
  await expect(button).toHaveCount(0);
  await expect(page.locator('#sync-panel')).toBeVisible();
  expect(await page.evaluate(() => [window.asked, window.stopped])).toEqual([1, true]);
});

test('面板：iPhone 說明怎麼加到主畫面', async ({ visit }) => {
  const page = await visit('#kana');
  await page.locator('#sync-status').click();
  await expect(page.locator('.offline')).toContainText('加入主畫面');
});

// 裝置上的日文語音：一個要連網、一個存在裝置裡
const voices = (names) => `
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  speechSynthesis.getVoices = () => ${JSON.stringify(names)}.map((name) => ({ name, lang: 'ja-JP', localService: !name.startsWith('Google') }));
  speechSynthesis.speak = (u) => window.said.push(u.voice.name);`;

test('發音：離線時換成存在裝置裡的語音，沒有的話會說明', async ({ open }) => {
  const both = await open('#kana', { init: voices(['Google 日本語', 'Otoya']) });
  await both.locator('.cell').first().click();
  await both.context().setOffline(true);
  await both.locator('.cell').nth(1).click();
  expect(await both.evaluate(() => window.said)).toEqual(['Google 日本語', 'Otoya']);

  const remote = await open('#kana', { init: voices(['Google 日本語']) });
  await remote.context().setOffline(true);
  await remote.locator('.cell').first().click();
  await expect(remote.locator('#toast')).toContainText('要有網路才能用');
  expect(await remote.evaluate(() => window.said)).toEqual([]);
});
