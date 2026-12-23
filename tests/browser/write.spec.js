// 描字：在畫面上真的畫線，看判斷和提示對不對

import { ALL, toKatakana } from '../../src/kana.js';
import { STROKES } from '../../src/strokes.js';
import { pointsOf } from '../../src/trace.js';
import { expect, readSaved, saved, test } from './helpers.js';

const url = (kana) => `#kana/write/${encodeURIComponent(kana)}`;
const status = (page) => page.locator('.wr-status');
const stamp = (page) => page.locator('.write .stamp');

// 第 i 筆在畫面上的位置。拗音的小字會移動位置，所以用畫面上的範本；
// 「自己寫」沒有範本，就用筆順資料（paths）
async function pointsOnScreen(page, i, { paths, move = [0, 0], reverse = false } = {}) {
  const { models, box, width } = await page.locator('.wr-cell').evaluate((svg) => ({
    models: [...svg.querySelectorAll('.wr-model')].map((e) => e.getAttribute('d')),
    box: svg.getBoundingClientRect().toJSON(),
    width: svg.viewBox.baseVal.width,
  }));
  const size = box.width / width;
  const pts = pointsOf((paths || models)[i]).map(([x, y]) => [box.left + (x + move[0]) * size, box.top + (y + move[1]) * size]);
  return reverse ? pts.reverse() : pts;
}

async function draw(page, i, how) {
  const pts = await pointsOnScreen(page, i, how);
  await page.mouse.move(...pts[0]);
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...p);
  await page.mouse.up();
}

test('從五十音表進去，照筆順寫完會蓋章；描字不算進練習紀錄', async ({ open }) => {
  const page = await open('#kana', { state: saved() });
  await page.locator('[data-kana="あ"]').click();
  await page.locator('.d-write').click();
  await expect(page.locator('.wr-cell')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await expect(stamp(page)).toHaveCount(0);
    await draw(page, i, { move: [2, -2] });
  }
  await expect(stamp(page)).toBeVisible();
  expect((await readSaved(page)).stats).toEqual({});
  await page.locator('[data-act="next"]').click();
  await expect(page).toHaveURL(new RegExp(encodeURIComponent('い')));
});

test('方向反了、順序錯了、寫歪了，都會說明並停在同一筆', async ({ open }) => {
  const page = await open(url('あ'));
  const messages = new Set([await status(page).textContent()]);
  const wrong = [
    [0, { reverse: true }],
    [1, {}],
    [0, { move: [0, 30] }],
  ];
  for (const [i, how] of wrong) {
    await draw(page, i, how);
    messages.add(await status(page).textContent());
  }
  expect(messages.size, '每種錯誤的說明都不一樣').toBe(4);
  for (let i = 0; i < 3; i++) await draw(page, i);
  await expect(page.locator('.wr-ink')).toHaveCount(3);
});

test('自己寫：一開始沒有範本，同一筆錯兩次才提示', async ({ open }) => {
  const paths = STROKES['シ'];
  const page = await open(url('し'), { state: saved({}, { writeMode: 'free', chartScript: 'kata' }) });
  await expect(page.locator('.wr-model')).toHaveCount(0);
  await draw(page, 0, { paths, move: [6, -6] });
  await draw(page, 1, { paths, move: [6, -6] });
  await draw(page, 2, { paths, reverse: true });
  await expect(page.locator('.wr-guide')).toHaveCount(0);
  await draw(page, 2, { paths, reverse: true });
  await expect(page.locator('.wr-guide')).not.toHaveCount(0);
  await draw(page, 2, { paths });
  await expect(page.locator('.wr-model')).toHaveCount(3); // 寫完才出現範本對照
});

test('用手指寫：畫面不會跟著捲動，手掌碰到也沒關係', async ({ open }) => {
  const page = await open(url('り'));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...pts) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const palm = [60, 440];
  for (const [i, others] of [[0, []], [1, [palm]]]) {
    const pts = await pointsOnScreen(page, i);
    await touch('touchStart', pts[0]);
    if (others.length) await touch('touchStart', pts[0], ...others);
    for (const p of pts.slice(1)) await touch('touchMove', p, ...others);
    await touch('touchEnd');
  }
  await expect(stamp(page)).toHaveCount(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

for (const [script, name] of [['hira', '平假名'], ['kata', '片假名']]) {
  test(`每個${name}都打得開、寫得完`, async ({ open }) => {
    const page = await open(url('あ'), { state: saved({}, { chartScript: script }) });
    for (const { kana } of ALL) {
      await expect(page).toHaveURL(new RegExp(`${encodeURIComponent(kana)}$`));
      const count = [...(script === 'kata' ? toKatakana(kana) : kana)].reduce((n, ch) => n + STROKES[ch].length, 0);
      await expect(page.locator('.wr-model')).toHaveCount(count);
      const strokes = [];
      for (let i = 0; i < count; i++) strokes.push(await pointsOnScreen(page, i));
      // 一次送出所有筆畫，不一筆一筆等
      await page.locator('.wr-cell').evaluate((svg, list) => {
        const send = (type, [clientX, clientY]) =>
          svg.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1, clientX, clientY }));
        for (const pts of list) {
          send('pointerdown', pts[0]);
          pts.slice(1).forEach((p) => send('pointermove', p));
          send('pointerup', pts.at(-1));
        }
      }, strokes);
      await expect(stamp(page), kana).toHaveCount(1);
      if (kana !== ALL.at(-1).kana) await page.locator('[data-act="next"]').click();
    }
    await expect(page.locator('[data-act="next"]')).toBeDisabled();
  });
}

test('網址裡的假名不對，就回到五十音表', async ({ open }) => {
  for (const bad of ['xx', '%E3']) {
    const page = await open(`#kana/write/${bad}`);
    await expect(page.locator('.chart')).toBeVisible();
    expect(await page.evaluate(() => location.hash)).toBe('#kana');
  }
});
