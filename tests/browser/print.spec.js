// 列印習字帖：選字、存成 PDF、真的列印時只印出紙

import { readFile } from 'node:fs/promises';
import { NOW, expect, practised, readSaved, saved, test } from './helpers.js';

const at = Math.floor(NOW / 1000) - 86400;
const weak = practised(3, { c: 0, w: 3, h: [-at, -at - 1, -at - 2] });
const cell = (page, kana) => page.locator(`.pr .cell[data-kana="${kana}"]`);
const row = (page, id) => page.locator(`.pr [data-row="${id}"]`);
const quick = (page, id) => page.locator(`.pr [data-quick="${id}"]`);
const sum = (page) => page.locator('.pr-bar .start-sum');
const sheets = (page) => page.locator('.pr-page');
const act = (page, name) => page.locator(`.pr-bar [data-act="${name}"]`);
const countPages = (pdf) => pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;

test('從五十音表進去：先選好常答錯的，平假名和片假名分開算', async ({ open }) => {
  const stats = { 'hira:ぬ': weak, 'hira:ぎゃ': weak, 'kata:し': weak, 'hira:あ': practised(3) };
  const page = await open('#kana', { state: saved(stats) });
  await page.locator('.print-link').click();
  await expect(sum(page)).toHaveText(/3 個字\s*A4 1 張/);
  await expect(cell(page, 'ぬ')).toHaveAttribute('aria-pressed', 'true');
  await expect(cell(page, 'あ')).toHaveAttribute('aria-pressed', 'false');
  await expect(cell(page, 'ぎゃ'), '選到的那一段是打開的').toBeVisible();
  await page.locator('.pr [data-script="kata"]').click();
  await expect(cell(page, 'し')).toHaveAttribute('aria-pressed', 'true');
  await expect(cell(page, 'ぬ')).toHaveAttribute('aria-pressed', 'false');
  // 改了選的字，再按「常答錯的」就選回來；看一下五十音表再回來，選的字還在
  await quick(page, 'none').click();
  await quick(page, 'weak').click();
  await expect(sum(page)).toContainText('3 個字');
  await cell(page, 'あ').click();
  await page.locator('.pr .back-link').click();
  await page.locator('.print-link').click();
  await expect(sum(page)).toContainText('4 個字');
});

test('點一個字、點行名選一整行、清除；沒選字不能印', async ({ open }) => {
  const page = await open('#kana/print');
  await expect(sum(page), '沒有紀錄時先選あ行').toContainText('5 個字');
  await expect(quick(page, 'weak')).toHaveCount(0);
  await row(page, 'ka').click();
  await expect(sum(page)).toContainText('10 個字');
  await expect(row(page, 'ka')).toBeFocused(); // 重畫之後焦點還在
  await expect(page.locator('#live')).toHaveText('已選 10 個字，A4 2 張'); // 給報讀聽的
  await cell(page, 'き').click();
  await expect(row(page, 'ka')).toHaveAttribute('aria-pressed', 'false');
  await row(page, 'a').click();
  await expect(sum(page)).toContainText('4 個字');
  await quick(page, 'none').click();
  await expect(sum(page)).toHaveText('還沒選字');
  await expect(act(page, 'pdf')).toBeDisabled();
  await expect(act(page, 'print')).toBeDisabled();
  await expect(sheets(page)).toHaveCount(0);
});

test('格子的設定會記住，印出來的樣子跟著變', async ({ open }) => {
  const page = await open('#kana/print');
  await quick(page, 'seion').click();
  await expect(sheets(page)).toHaveCount(6);
  await page.locator('[data-field="printSize"] [data-val="big"]').click();
  await page.locator('[data-field="printRows"] [data-val="2"]').click();
  await expect(sheets(page)).toHaveCount(12); // 一張 4 個字
  await expect(sum(page)).toContainText('A4 12 張');
  expect((await readSaved(page)).prefs).toMatchObject({ printSize: 'big', printRows: '2' });
  await page.reload();
  await expect(page.locator('[data-val="big"]')).toHaveAttribute('aria-pressed', 'true');
});

test('存成 PDF：張數和畫面上一樣', async ({ open }) => {
  const page = await open('#kana/print');
  await quick(page, 'seion').click();
  const waiting = page.waitForEvent('download');
  await act(page, 'pdf').click();
  const download = await waiting;
  expect(download.suggestedFilename()).toBe('kana-worksheet-2026-12-23.pdf');
  const pdf = await readFile(await download.path());
  expect(pdf.toString('latin1', 0, 5)).toBe('%PDF-');
  expect(countPages(pdf)).toBe(await sheets(page).count());
  await expect(page.locator('#toast')).toHaveText('PDF 已經交給瀏覽器下載了。');
});

test('列印：一張紙剛好一頁 A4，不會多印白紙，也不會印到按鈕', async ({ open }) => {
  const page = await open('#kana/print');
  for (const pick of [() => row(page, 'ka').click(), () => quick(page, 'seion').click()]) {
    await pick();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(countPages(pdf)).toBe(await sheets(page).count());
    expect(pdf.toString('latin1')).toMatch(/\/MediaBox \[0 0 59[45][\d.]* 84[12][\d.]*\]/);
  }
  await page.emulateMedia({ media: 'print' });
  for (const part of ['.top', '.pr-bar', '.pr-pick', '.pr-fields', '.pr-view h2']) await expect(page.locator(part)).toBeHidden();
  // 離開之後，別的頁面的列印不受影響
  await page.evaluate(() => (location.hash = '#kana'));
  await expect(page.locator('.chart')).toBeVisible();
  await expect(page.locator('style[media="print"]')).toHaveCount(0);
});

test('不能列印的地方：按了會說可以改用 PDF', async ({ open }) => {
  const page = await open('#kana/print', { init: 'window.print = () => window.allowed && dispatchEvent(new Event("beforeprint"));' });
  await page.evaluate(() => (window.allowed = true));
  await act(page, 'print').click();
  await expect(page.locator('#toast')).toHaveText('');
  await page.evaluate(() => (window.allowed = false));
  await act(page, 'print').click();
  await expect(page.locator('#toast')).toContainText('請改用「存 PDF」');
});
