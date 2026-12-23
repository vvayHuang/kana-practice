// 螢幕報讀：焦點放在哪裡、請報讀軟體念什麼。
// 真的念出來好不好懂，要用 VoiceOver、TalkBack 試，這裡測不到。

import { answerKana, expect, practised, promptText, ROMAJI, saved, test } from './helpers.js';

const live = (page) => page.locator('#live');
const focused = (page) => page.locator(':focus');
// 請報讀念的話會晚一點才放進去，讓剛換的焦點先念
const heard = async (page, text) => {
  await page.clock.runFor(200);
  await expect(live(page)).toHaveText(text);
};
const start = async (page, mode) => {
  if (mode) await page.locator(`[data-val="${mode}"]`).first().click();
  await page.locator('[data-act="start"]').click();
};
const quiz = { quizGroups: ['a', 'ka'], quizLength: 'all' };

test('假名：換題時念出第幾題和題目', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, quiz) });
  await start(page, 'k2r');
  for (const [n, ok] of [[1, true], [2, false], [3, true]]) {
    await expect(focused(page)).toHaveAccessibleName(`第 ${n} 題，共 10 題。這個假名怎麼念？${await promptText(page)}`);
    await answerKana(page, ok);
  }
});

test('假名：答完的焦點和播報', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, { quizGroups: ['n'], quizLength: 'all', quizMode: 'k2r' }) });
  await start(page);
  const options = await page.locator('.opt-label').allTextContents();
  const wrong = options.findIndex((t) => t !== 'n');
  await page.locator('.opt').nth(wrong).click();
  await expect(focused(page)).toHaveText('看結果');
  await heard(page, new RegExp(`^答錯了。正確答案是ん，n。你選的是.，${options[wrong]}。$`));
  await expect(live(page).locator('[lang="ja"]').first()).toHaveText('ん');
  // 圈和叉看不到也知道是哪個
  await expect(page.locator('.opt.correct')).toHaveAccessibleName('n ，正確答案');
  await expect(page.locator('.opt.wrong')).toHaveAccessibleName(`${options[wrong]} ，你選的`);

  await page.keyboard.press('Enter');
  await expect(focused(page)).toHaveAccessibleName(/^測驗完成。答對 0 題，共 1 題。/);
  await heard(page, '');
  await page.locator('[data-act="again"]').click();
  await page.locator('.opt').filter({ hasText: /^\s*\d\s*n\s*$/ }).click();
  await expect(focused(page)).toHaveText('答對了！');
});

test('單字：整個字一起念；少一拍的會說少了哪一拍', async ({ open }) => {
  const page = await open('#words/review', {
    state: saved({ 'word:サッカー': practised() }, { quizWordMode: 'read' }),
  });
  await expect(focused(page)).toHaveAccessibleName('第 1 題，共 1 題。這個單字怎麼念？サッカー');
  await expect(page.locator('.prompt-main')).toMatchAriaSnapshot('- text: サッカー');
  const options = await page.locator('.opt-label').allTextContents();
  const twin = options.find((t) => ['sakā', 'sakka'].includes(t));
  await page.locator('.opt').nth(options.indexOf(twin)).click();
  await heard(page, `答錯了。正確答案是サッカー，sakkā，足球。你選的少了「${twin === 'sakā' ? 'ッ' : 'ー'}」這一拍。`);
});

test('排句子：放上去、拿回來、排好都會說，焦點一直在詞上', async ({ open }) => {
  const page = await open('#sentences/quiz', { state: saved({}, quiz) });
  await start(page, 'order');
  await expect(focused(page)).toHaveAccessibleName(/^第 1 題，共 \d+ 題。把下面的詞，排成這句話的日文：/);
  const first = await page.locator('[data-chip]').first().innerText();
  await page.locator('[data-chip]').first().click();
  await heard(page, `${first}放在第 1 個`);
  await expect(focused(page)).toHaveAttribute('data-chip');
  await page.locator('[data-placed]').first().click();
  await heard(page, `拿回${first}`);
  while (await page.locator('[data-act="check"]:disabled').count()) await focused(page).or(page.locator('[data-chip]').first()).first().click();
  await expect(focused(page)).toHaveText('檢查答案');
  await heard(page, /^排好了：/);
  await page.locator('[data-act="check"]').click();
  await heard(page, /^(順序不太對。正確答案是|答對了。)[^。]+。$/);
});

test('聽句子、念出來：焦點在按鈕上，會先念出題目', async ({ open }) => {
  const init = `window.SpeechRecognition = class {
    constructor() { window.rec = this; }
    start() {}
    stop() { this.onend(); }
    hear(transcript) { const r = [{ transcript }]; r.isFinal = true; this.onresult({ resultIndex: 0, results: [r] }); }
  }`;
  const sent = await open('#sentences/quiz', { state: saved({}, quiz) });
  await start(sent, 'listen');
  await expect(focused(sent)).toHaveAccessibleName(/^第 1 題，共 \d+ 題。聽聽看，這句話是什麼意思？ 再聽一次$/);

  const word = await open('#words/quiz', { state: saved({}, quiz), init });
  await start(word, 'say');
  await expect(focused(word)).toHaveAccessibleName(/^第 1 題，共 \d+ 題。念出這個單字：[ぁ-んァ-ヶー]+。 按一下，念出來$/);
  await word.keyboard.press('Space');
  await expect(focused(word)).toHaveAccessibleName(/^正在聽/);
  await word.evaluate(() => window.rec.hear('<i>ちがう</i>'));
  await heard(word, '聽到「<i>ちがう</i>」。好像不太對，再念一次');
  await expect(focused(word)).toHaveAccessibleName('再念一次');
});

test('情境題：念出對方說的話，答完念出為什麼', async ({ open }) => {
  const page = await open('#scenes/konbini/quiz', { state: saved({}, { quizLength: 'all' }) });
  await start(page);
  const ask = await page.locator('.sc-ask').innerText();
  const they = page.locator('.sc-they .s-ja');
  const said = (await they.count()) ? `對方說：${await they.innerText()}` : '';
  const name = await focused(page).getAttribute('aria-label');
  expect(name.replace(/^第 1 題，共 \d+ 題。/, '')).toBe(ask + said);
  await page.locator('.opt').first().click();
  const note = await page.locator('.sc-note').innerText();
  await page.clock.runFor(200);
  await expect(live(page)).toContainText(note);
});

test('設定：按了之後焦點留在同一個按鈕，念出有幾題', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, quiz) });
  await page.locator('[data-group="ka"]').click();
  await expect(focused(page)).toHaveAttribute('data-group', 'ka');
  await expect(focused(page)).toHaveAttribute('aria-pressed', 'false');
  await heard(page, '5 題，5 個假名裡出題');
  await page.locator('[data-quick="none"]').click();
  await heard(page, '先選至少一個範圍喔');
  // 題數和題型都有 data-val，要回到按下去的那一個
  await page.locator('[data-quick="all"]').click();
  await page.locator('[data-field="length"] [data-val="20"]').click();
  await expect(focused(page)).toHaveText('20 題');
});

test('換頁：焦點到新的標題；按頁首的分頁就念出標題', async ({ open }) => {
  const page = await open('#kana', { state: saved({ 'hira:あ': practised(3) }) });
  await expect(focused(page)).toHaveCount(0); // 剛打開時不搶焦點
  await page.locator('.start-bar a').click();
  await expect(focused(page)).toHaveText('練習假名');
  await start(page);
  await page.locator('[data-act="quit"]').click();
  await expect(focused(page)).toHaveText('練習假名');
  await page.locator('[data-route="sentences"]').click();
  await heard(page, '句子');
  await page.locator('.sc-card').first().click();
  await expect(focused(page)).toHaveText('情境題：打招呼');
});

test('五十音表：說明緊接在假名後面，關掉後回到那個假名', async ({ open }) => {
  const page = await open('#kana', { state: saved({ 'hira:あ': practised(3) }) });
  const cell = page.locator('[data-kana="し"]');
  await expect(cell).toHaveAccessibleName('し，shi');
  await cell.focus();
  await page.keyboard.press('Enter');
  await heard(page, /^注意拼音是 shi 不是 si。還沒練習過。/);
  await page.keyboard.press('Tab');
  await expect(focused(page)).toHaveAccessibleName('播放發音');
  await page.keyboard.press('Escape');
  await expect(cell).toBeFocused();
  await expect(page.locator('.detail')).toBeHidden();
  // 收起拼音時，也不要念出來
  await page.locator('[data-act="romaji"]').uncheck();
  await expect(cell).toHaveAccessibleName('し');
});

test('給報讀聽的隱藏文字，不會讓頁面多出可以捲的地方', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, quiz) });
  await start(page, 'k2r');
  const answer = ROMAJI[await promptText(page)];
  await page.locator('.opt').filter({ hasNot: page.getByText(answer, { exact: true }) }).first().click();
  await heard(page, /^答錯了。/);
  await page.evaluate(() => window.scrollTo(0, 9999));
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('清單：篩選後念出有幾個，焦點留在篩選按鈕', async ({ open }) => {
  const page = await open('#words', { state: saved({ 'word:いえ': practised(3) }, { quizGroups: ['a', 'ka'] }) });
  await page.locator('[data-filter="new"]').click();
  await heard(page, `列出 ${await page.locator('.w-row').count()} 個`);
  await expect(focused(page)).toHaveAttribute('data-filter', 'new');
});

test('每一頁的日文都標成日文，按鈕都有名字', async ({ open }) => {
  const page = await open('#kana', { state: saved({ 'hira:あ': practised(3) }, quiz) });
  const scan = () =>
    page.evaluate(() => {
      const bad = [];
      const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const { data, parentElement: at } = texts.currentNode;
        if (/[ぁ-んァ-ヶ]/.test(data) && !at.closest('[aria-hidden="true"]') && at.closest('[lang]').lang !== 'ja') bad.push(data.trim());
      }
      for (const b of document.querySelectorAll('button, a'))
        if (!b.closest('[hidden]') && !b.ariaLabel && !b.textContent.trim()) bad.push(b.outerHTML);
      return bad;
    });
  for (const hash of ['kana', 'words', 'sentences', 'scenes/station', 'kana/quiz', 'words/quiz', 'sentences/quiz', 'scenes/quiz', 'kana/write/ふ', 'kana/print']) {
    await page.evaluate((h) => (location.hash = h), hash);
    await expect(page.locator('h1')).toHaveCount(1);
    const rows = page.locator('.w-row');
    for (let i = 0; i < Math.min(await rows.count(), 60); i++) {
      await rows.nth(i).evaluate((b) => b.click());
      expect(await scan(), `${hash} 第 ${i + 1} 列`).toEqual([]);
    }
    expect(await scan(), hash).toEqual([]);
  }
});
