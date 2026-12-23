// 練習紀錄：備份、還原，和 claude.ai 上的雲端同步

import { readFile } from 'node:fs/promises';
import { DAY, NOW, expect, practised, readSaved, saved, test } from './helpers.js';

const kanaStats = (n) => Object.fromEntries([...'あいうえおかきくけこ'].slice(0, n).map((k) => [`hira:${k}`, practised(2)]));
const openPanel = (page) => page.locator('#sync-status').click();
const act = (page, name) => page.locator(`.backup [data-act="${name}"]`);
const note = (page) => page.locator('.backup-note');

async function choose(page, file) {
  const waiting = page.waitForEvent('filechooser');
  await act(page, 'pick').click();
  await (await waiting).setFiles(file);
}
const jsonFile = (text) => ({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });

test('下載備份，在另一個瀏覽器還原；還原兩次也不會變多', async ({ open }) => {
  const old = await open('#kana', { state: saved(kanaStats(10), { quizGroups: ['a', 'ka'] }) });
  await openPanel(old);
  const waiting = old.waitForEvent('download');
  await act(old, 'backup').click();
  const download = await waiting;
  expect(download.suggestedFilename()).toBe('kana-practice-2026-12-23.json');
  const file = jsonFile(await readFile(await download.path()));
  await expect(old.locator('.backup')).toContainText('上次備份');

  const fresh = await open('#kana');
  await openPanel(fresh);
  await expect(act(fresh, 'backup'), '沒有紀錄時不能備份').toBeDisabled();
  await choose(fresh, file);
  await expect(fresh.locator('.backup')).toContainText('裡面有 40 題的紀錄');
  expect((await readSaved(fresh)).stats, '按下合併之前不會動到紀錄').toEqual({});
  await act(fresh, 'merge').click();
  await expect(note(fresh)).toHaveText('還原好了，多了 40 題，現在共 40 題。');
  await expect(fresh.locator('.cell.m-good')).toHaveCount(10); // 後面的五十音表也更新了

  await choose(fresh, file);
  await act(fresh, 'merge').click();
  await expect(note(fresh)).toHaveText('這份備份裡的紀錄，這裡都已經有了。');
  const [a, b] = [await readSaved(old), await readSaved(fresh)];
  expect(b.stats).toEqual(a.stats);
  expect(b.prefs.quizGroups).toEqual(['a', 'ka']);
});

test('選錯檔案：說明原因，紀錄不變', async ({ open }) => {
  const state = saved(kanaStats(2));
  const page = await open('#kana', { state });
  await openPanel(page);
  await choose(page, jsonFile('{"a":1}'));
  await expect(note(page)).toContainText('不是かな練習帳的備份');
  expect((await readSaved(page)).stats).toEqual(state.stats);
});

test('iPhone 主畫面上的 App：備份用分享選單，按取消不算備份過', async ({ open }) => {
  const init = `
    Object.defineProperty(navigator, 'standalone', { value: true });
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => {
      if (window.cancel) throw new DOMException('', 'AbortError');
      window.shared = [files[0].name, JSON.parse(await files[0].text()).app];
    };`;
  const page = await open('#kana', { state: saved(kanaStats(2)), init });
  await openPanel(page);
  await page.evaluate(() => (window.cancel = true));
  await act(page, 'backup').click();
  await expect(note(page)).toHaveText('這次沒有存到檔案。');
  await expect(page.locator('.backup')).toContainText('還沒備份過');
  await page.evaluate(() => (window.cancel = false));
  await act(page, 'backup').click();
  await expect(note(page)).toHaveText('備份檔已經交給你選的 App 了。');
  expect(await page.evaluate(() => window.shared)).toEqual(['kana-practice-2026-12-23.json', 'kana-practice']);
});

// 假的 claude.ai：雲端上已經有另一台裝置的 5 個假名。
// window.connect() 讓雲端的資料讀進來；window.cloud 是存上去的紀錄，window.files 是下載的檔案
const other = { stats: kanaStats(5), label: 'iPhone · Safari', lastAt: NOW - DAY };
const claude = `(() => {
  window.cloud = [];
  window.files = [];
  let notify;
  window.connect = () =>
    notify({ docs: [{ id: 'd-other', data: () => (${JSON.stringify(other)}) }], metadata: { fromCache: false } });
  const features = {
    user: { id: async () => 'me' },
    db: {
      collection: () => ({
        doc: () => ({ set: async (d) => void window.cloud.push(JSON.parse(JSON.stringify(d))) }),
        onSnapshot: (fn) => void (notify = fn),
      }),
    },
    downloads: { save: async (f) => void window.files.push(f) },
  };
  window.claude = { use: async (name) => features[name] ?? null };
})()`;

test('雲端：加上其他裝置的紀錄，答題後只存這台的', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, { quizGroups: ['a'], quizLength: 'all' }), init: claude });
  await page.evaluate(() => window.connect());
  await openPanel(page);
  await expect(page.locator('.device-list li')).toHaveCount(2);
  await expect(page.locator('.device-list')).toContainText('20 題');
  await page.keyboard.press('Escape');

  await page.locator('[data-act="start"]').click();
  await page.locator('.opt').first().click();
  await page.clock.runFor(3000);
  await expect.poll(() => page.evaluate(() => window.cloud.length)).toBe(1);
  const [doc] = await page.evaluate(() => window.cloud);
  const [mine] = Object.values(doc.stats);
  expect(Object.keys(doc.stats)).toHaveLength(1);
  expect(mine.c + mine.w).toBe(1);
});

test('雲端：連上之前不能還原；還原時不會把雲端已經有的再加一次', async ({ open }) => {
  const page = await open('#kana', { state: saved(), init: claude });
  await openPanel(page);
  await act(page, 'pick').click();
  await expect(note(page)).toContainText('還沒連上雲端');

  await page.evaluate(() => window.connect());
  await act(page, 'backup').click();
  await expect.poll(() => page.evaluate(() => window.files.length)).toBe(1);
  const [file] = await page.evaluate(() => window.files);
  expect(Object.keys(JSON.parse(file.data).stats)).toHaveLength(5);

  const backup = { app: 'kana-practice', version: 1, savedAt: NOW, stats: kanaStats(10) };
  await choose(page, jsonFile(JSON.stringify(backup)));
  await act(page, 'merge').click();
  await expect(note(page)).toHaveText('還原好了，多了 20 題，現在共 40 題。');
  expect(Object.keys((await readSaved(page)).stats)).toHaveLength(5);
});
