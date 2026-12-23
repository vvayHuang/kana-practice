// 畫面測試共用的工具：打開網頁、放進練習紀錄、讀畫面上的字。

import { test as base, expect } from '@playwright/test';
import { ALL, toKatakana } from '../../src/kana.js';

export { expect };

// 測試裡的「現在」：台北時間 2026-12-23 早上 10 點
export const NOW = new Date('2026-12-23T10:00:00+08:00').getTime();
export const DAY = 86400000;
export const TODAY = Math.floor((NOW + 4 * 3600000) / DAY); // 和 store.js 的 today() 一樣，凌晨 4 點換日

// 一項練過的紀錄；due 是幾天後到期（0 今天、負數已經過期）
export const practised = (due = 0, more = {}) => {
  const at = Math.floor(NOW / 1000) - 10 * 86400;
  return { c: 4, w: 0, h: [at, at + 1, at + 2, at + 3], n: 4, t: 4000, d: TODAY + due, l: 1, ...more };
};

export const saved = (stats = {}, prefs = {}) => ({
  stats,
  prefs: { sound: false, ...prefs },
  device: 'd-test',
  lastAt: NOW - DAY,
  since: TODAY - 30,
});

const KEY = 'kana-practice:v1';
export const readSaved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);

// open(網址, { state, init, route, clock, context })：開一個全新的瀏覽器打開網頁。
//   state 是原本就有的紀錄；init 是網頁載入前要先跑的程式；route 可以假裝外面的網站；context 是瀏覽器設定（螢幕大小等）；
//   clock: false 用真的時鐘（假時鐘會讓網頁看不到自己載入了哪些檔案）
// 網頁裡的時間從 NOW 開始走，不想等的時候用 page.clock.runFor(毫秒) 快轉。測試中只要網頁出錯，測試就算失敗。
export const test = base.extend({
  open: async ({ browser, contextOptions }, use, info) => {
    const problems = [];
    const contexts = [];
    const { baseURL, viewport, isMobile, hasTouch, userAgent, timezoneId, locale } = info.project.use;
    await use(async (hash = '', { state = null, init, route, clock = true, context = {} } = {}) => {
      const device = { viewport, isMobile, hasTouch, userAgent, timezoneId, locale };
      // 離線用的背景程式只有 offline.spec.js 要測，其他測試擋掉，每次都直接用剛打包的檔案
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', ...device, ...contextOptions, ...context });
      contexts.push(ctx);
      // 不連到外面，沒有網路也能測（字型用系統的）
      await ctx.route(
        (url) => url.hostname !== '127.0.0.1',
        (route) => route.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/css', body: '' }),
      );
      if (route) await route(ctx);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => {
        const blocked = m.text().includes('Service Worker registration blocked by Playwright');
        if (['warning', 'error'].includes(m.type()) && !blocked) problems.push(m.text());
      });
      if (clock) await page.clock.install({ time: NOW });
      await page.addInitScript(
        ({ key, text }) => {
          if (text && !localStorage.getItem(key)) localStorage.setItem(key, text);
          // 記下念了什麼，不真的發出聲音
          window.said = [];
          speechSynthesis.getVoices = () => [];
          speechSynthesis.speak = (u) => window.said.push(u.text);
        },
        { key: KEY, text: state && JSON.stringify(state) },
      );
      if (init) await page.addInitScript(init);
      await page.goto(`./${hash}`);
      return page;
    });
    for (const ctx of contexts) await ctx.close();
    expect(problems, '網頁出現錯誤').toEqual([]);
  },
});

export const ROMAJI = Object.fromEntries(ALL.flatMap((i) => [[i.kana, i.romaji], [toKatakana(i.kana), i.romaji]]));

// 題目上的假名（一個字一格，合起來）
export const promptText = async (page) => (await page.locator('.prompt-main .box').allTextContents()).join('');

// 答一題「這個假名怎麼念」，然後換到下一題
export async function answerKana(page, ok = true) {
  const right = ROMAJI[await promptText(page)];
  const options = await page.locator('.opt-label').allTextContents();
  const i = options.indexOf(right);
  await page.locator('.opt').nth(ok ? i : (i + 1) % 4).click();
  if (ok) await page.clock.runFor(1000); // 答對會自己換題
  else await page.locator('[data-act="next"]').click();
}

export const picksRight = (page) => page.locator('.opt.correct');
