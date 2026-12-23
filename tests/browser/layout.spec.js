// 版面：小螢幕上每一頁都不會左右超出，頁首放得下

import { ALL } from '../../src/kana.js';
import { WORDS } from '../../src/words.js';
import { expect, practised, saved, test } from './helpers.js';

const PAGES = [
  '#kana', '#kana/beats', '#kana/print', '#kana/quiz', `#kana/write/${encodeURIComponent('きゃ')}`,
  '#words', '#words/quiz', '#sentences', '#sentences/quiz', '#scenes/greet', '#scenes/quiz',
];

for (const width of [320, 360, 390, 1100]) {
  test(`螢幕寬 ${width}：每一頁都放得下`, async ({ open }) => {
    // 全部都到期，每個分頁上的數字都是最寬的「99+」
    const keys = [...ALL.map((i) => `hira:${i.kana}`), ...WORDS.flatMap((w) => [`word:${w.kana}`, `sent:${w.kana}`])];
    const stats = Object.fromEntries(keys.map((key) => [key, practised(-1)]));
    const page = await open('', { state: saved(stats), context: { viewport: { width, height: 700 } } });
    await expect(page.locator('.tab-due', { hasText: '99+' })).toHaveCount(3);
    for (const hash of PAGES) {
      // 等換頁之後再量
      await page.evaluate(
        (h) =>
          location.hash === h ||
          new Promise((done) => {
            addEventListener('hashchange', done, { once: true });
            location.hash = h;
          }).then(() => true),
        hash,
      );
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${hash} 超出螢幕`).toBeLessThanOrEqual(0);
    }
    // 頁首：分頁的字在自己的格子裡，格子不會蓋到右邊的按鈕
    const spill = await page.locator('.tabs a').evaluateAll((tabs) => {
      const buttons = document.querySelector('.top-actions').getBoundingClientRect();
      return tabs.map((tab) => {
        // 從分頁名稱的左邊，到數字的右邊
        const name = document.createRange();
        name.selectNodeContents(tab.firstChild);
        const badge = tab.querySelector('.tab-due [aria-hidden]').getBoundingClientRect();
        const box = tab.getBoundingClientRect();
        return Math.max(box.left - name.getBoundingClientRect().left, badge.right - box.right, box.right - buttons.left);
      });
    });
    expect(Math.max(...spill), '頁首的分頁超出格子').toBeLessThanOrEqual(0);
  });
}
