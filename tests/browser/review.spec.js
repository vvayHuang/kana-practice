// 到期複習：提醒、作答、做完之後

import { DAY, NOW, answerKana, expect, practised, saved, test } from './helpers.js';

const KANA = [...'あいうえおかきくけこさしすせそたちつてとなにぬねの'];
const due = (n) => Object.fromEntries(KANA.slice(0, n).map((k) => [`hira:${k}`, practised(-1)]));
const hash = (page) => page.evaluate(() => location.hash);
const badge = (page, tab) => page.locator(`[data-route="${tab}"] .tab-due [aria-hidden]`);

test('分頁和最上面的紙條寫出今天要複習幾題', async ({ open }) => {
  const stats = { ...due(3), 'word:あお': practised(), 'word:ねこ': practised(2), 'sent:さけ': practised(-1) };
  const page = await open('#kana', { state: saved(stats) });
  await expect(page.locator('.review-card')).toContainText('今天該複習 3 個假名');
  await expect(badge(page, 'kana')).toHaveText('3');
  await expect(badge(page, 'words')).toHaveText('1');
  await expect(badge(page, 'sentences')).toHaveText('1');
});

test('一輪 20 題；答錯的要再答對，全部做完提醒就消失', async ({ open }) => {
  const page = await open('#kana', { state: saved(due(22)) });
  await page.locator('.review-card a').click();
  await expect(page.locator('.counter')).toHaveText('1 / 20');
  for (let i = 0; i < 20; i++) await answerKana(page, i !== 4);
  await expect(page.locator('.review-note')).toHaveText('今天還有 2 個沒複習到。');

  await page.locator('[data-act="retry-miss"]').click();
  await expect(page.locator('.counter')).toHaveText('1 / 1');
  await answerKana(page);
  await page.locator('[data-act="again"]').click();
  await expect(page.locator('.counter')).toHaveText('1 / 2');
  for (let i = 0; i < 2; i++) await answerKana(page);
  await expect(page.locator('.review-note')).toContainText('今天該複習的都做完了。');

  await page.locator('.actions a').click();
  await expect(page.locator('.chart')).toBeVisible();
  await expect(page.locator('.review-card')).toHaveCount(0);
  await expect(badge(page, 'kana')).toHaveCount(0);

  // 隔天切回來，昨天答錯又答對的那一個到期了
  await page.clock.setFixedTime(NOW + DAY);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.review-card')).toContainText('今天該複習 1 個假名');
});

test('沒有要複習的：直接開複習的網址會回到分頁', async ({ open }) => {
  const page = await open('#words/review', { state: saved(due(1)) });
  await expect(page.locator('.wordbook')).toBeVisible();
  expect(await hash(page)).toBe('#words');
});

test('第一次使用：沒有複習提醒', async ({ open }) => {
  const page = await open();
  await expect(page.locator('.chart')).toBeVisible();
  expect(await hash(page)).toBe('#kana');
  await expect(page.locator('.review-card')).toHaveCount(0);
  await expect(page.locator('.tab-due [aria-hidden]')).toHaveCount(0);
});
