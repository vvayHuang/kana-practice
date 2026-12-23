// 測驗：每種題型答對、答錯，畫面和紀錄對不對。
// 想測哪一題，就讓那一題剛好是今天唯一要複習的，打開複習就一定是它。

import { WORDS } from '../../src/words.js';
import { answerKana, expect, picksRight, practised, readSaved, saved, test } from './helpers.js';

const only = (key, prefs) => ({ state: saved({ [key]: practised() }, prefs) });

test('假名：從設定開始，全部答對拿滿分，紀錄有存下來', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, { quizGroups: ['a', 'ka'], quizLength: 'all' }) });
  await page.locator('[data-act="start"]').click();
  await expect(page.locator('.counter')).toHaveText('1 / 10');
  for (let i = 0; i < 10; i++) await answerKana(page);
  await expect(page.locator('.result .score')).toHaveText('10 / 10');
  await expect(page.locator('.result .stamp')).toBeVisible();
  const { stats } = await readSaved(page);
  expect(Object.keys(stats)).toHaveLength(10);
  expect(stats['hira:あ']).toMatchObject({ c: 1, w: 0, l: 0 });
});

test('假名：答錯的列在結果裡，可以只練那幾個', async ({ open }) => {
  const page = await open('#kana/quiz', { state: saved({}, { quizGroups: ['a'], quizLength: 'all' }) });
  await page.locator('[data-act="start"]').click();
  for (let i = 0; i < 5; i++) await answerKana(page, i > 1);
  await expect(page.locator('.result .score')).toHaveText('3 / 5');
  await expect(page.locator('.miss li')).toHaveCount(2);
  await page.locator('[data-act="retry-miss"]').click();
  await expect(page.locator('.counter')).toHaveText('1 / 2');
});

test('單字：少一拍的選項算錯，並說明少了哪一拍', async ({ open }) => {
  const page = await open('#words/review', only('word:サッカー', { quizWordMode: 'read' }));
  const options = await page.locator('.opt-label').allTextContents();
  expect(options).toContain('sakkā');
  const real = new Set(WORDS.map((w) => w.romaji));
  const twin = options.find((o) => !real.has(o));
  expect(['sakā', 'sakka']).toContain(twin);
  await page.locator('.opt', { hasText: new RegExp(`^\\s*\\d\\s*${twin}\\s*$`) }).click();
  await expect(page.locator('.fb-text')).toContainText(twin === 'sakā' ? '少了「ッ」' : '少了「ー」');
  await expect(picksRight(page)).toContainText('sakkā');
  await expect(page.locator('.entry-beats')).toContainText('念 4 拍');
});

test.describe('排句子', () => {
  const orders = [
    ['例句的順序', 'ちちは まいばん おさけを のみます', true, null],
    ['對調後也對', 'まいばん ちちは おさけを のみます', true, '也對！例句是這樣說的'],
    ['動詞不在最後', 'おさけを のみます ちちは まいばん', false, '正確的句子'],
  ];
  for (const [name, order, ok, note] of orders) {
    test(name, async ({ open }) => {
      const page = await open('#sentences/review', only('sent:さけ', { quizSentMode: 'order' }));
      const check = page.locator('[data-act="check"]');
      await expect(check).toBeDisabled();
      for (const w of order.split(' ')) await page.locator('.bank button.chip', { hasText: w }).click();
      await check.click();
      await expect(page.locator('.s-line')).toHaveClass(ok ? /correct/ : /wrong/);
      if (note) await expect(page.locator('.s-answer')).toHaveText(note);
      else await expect(page.locator('.s-answer')).toHaveCount(0);
      const { stats } = await readSaved(page);
      expect([stats['sent:さけ'].c, stats['sent:さけ'].w]).toEqual(ok ? [5, 0] : [4, 1]);
    });
  }
});

test('聽句子：題目一出現就念，答完才看得到日文', async ({ open }) => {
  const page = await open('#sentences/review', only('sent:さけ', { quizSentMode: 'listen' }));
  const ja = 'ちちは まいばん おさけを のみます。';
  expect(await page.evaluate(() => window.said)).toEqual([ja]);
  await expect(page.locator('.s-ja')).toHaveCount(0);
  await page.locator('.opt', { hasText: '爸爸每天晚上都喝酒' }).click();
  await expect(picksRight(page)).toHaveCount(1);
  await expect(page.locator('.s-ja')).toHaveText(ja);
});

test('情境題：答錯時圈出正確的說法，並解釋為什麼', async ({ open }) => {
  const page = await open('#scenes/review', only('scene:greet:いただきます。'));
  await expect(page.locator('.sc-why')).toHaveCount(0);
  await page.locator('.opt', { hasText: 'ごちそうさまでした。' }).click();
  await expect(page.locator('.opt.wrong')).toContainText('ごちそうさまでした。');
  await expect(picksRight(page)).toContainText('いただきます。');
  await expect(page.locator('.sc-note')).toContainText('吃飯前說');
});

// 假的語音辨識：按下麥克風後，用 window.hear('聽到的話') 模擬使用者念了什麼
const fakeMic = () => {
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
    start() {
      window.hear = (text) => {
        this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] });
        this.stop();
      };
    }
    stop() {
      this.onend?.();
    }
  };
};

test('念出來：念錯可以再念，念對就過關', async ({ open }) => {
  const page = await open('#words/review', { ...only('word:さけ', { quizWordMode: 'say' }), init: fakeMic });
  const mic = page.locator('[data-act="listen"]');
  await mic.click();
  await page.evaluate(() => window.hear('<b>さか</b>'));
  await expect(page.locator('.fb-text')).toContainText('聽到「<b>さか</b>」'); // 聽到的字原樣顯示，不會變成標籤
  await mic.click();
  await page.evaluate(() => window.hear('鮭。'));
  await expect(page.locator('.say-pad.correct')).toContainText('念對了');
  expect((await readSaved(page)).stats['word:さけ']).toMatchObject({ c: 5, w: 0 });
});

test('念出來：按「不會念」算錯，並寫出念法', async ({ open }) => {
  const page = await open('#words/review', { ...only('word:さけ', { quizWordMode: 'say' }), init: fakeMic });
  await page.locator('[data-act="say-skip"]').click();
  await expect(page.locator('.say-romaji')).toHaveText('sake');
  expect((await readSaved(page)).stats['word:さけ']).toMatchObject({ c: 4, w: 1 });
});
