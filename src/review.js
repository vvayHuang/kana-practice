// 到期複習：哪些題目今天該複習（日期怎麼排見 store.js 的 STEPS），和分頁最上面提醒複習的紙條。

import { ALL, keyOf } from './kana.js';
import { WORDS } from './words.js';
import { SENTENCES, sentenceKey } from './sentences.js';
import { SCENE_ITEMS, sceneKey } from './scenes.js';
import { dueDay, getStat, isDue, today } from './store.js';
import { icons } from './ui.js';

export const ROUND = 20; // 一輪最多複習幾題

// 每種練習的所有題目。複習不看練習範圍：練過的才會到期，換了範圍也不會漏掉
const ITEMS = {
  kana: ['hira', 'kata'].flatMap((script) => ALL.map((item) => ({ item, script, key: keyOf(item, script) }))),
  word: WORDS.map((item) => ({ item, script: item.script, key: `word:${item.kana}` })),
  sentence: SENTENCES.map((item) => ({ item, key: sentenceKey(item) })),
  scene: SCENE_ITEMS.map((item) => ({ item, key: sceneKey(item) })),
};

const UNIT = { kana: '個假名', word: '個單字', sentence: '句例句', scene: '題情境題' };
const HREF = { kana: '#kana/review', word: '#words/review', sentence: '#sentences/review', scene: '#scenes/review' };

// 今天該複習的題目，過期最久的在前面
export const dueQuestions = (content) =>
  ITEMS[content].filter((q) => isDue(q.key)).sort((a, b) => dueDay(a.key) - dueDay(b.key));

export const dueCount = (content) => ITEMS[content].reduce((n, q) => n + isDue(q.key), 0);

// 練過的題目，複習時的錯誤選項從這裡挑
export const practised = (content) => ITEMS[content].filter((q) => getStat(q.key)).map((q) => q.item);

// 下一次複習的說明，例如「明天有 5 個假名要複習。」；接下來沒有要複習的就回傳空字串
export function nextReviewText(content) {
  const later = ITEMS[content].map((q) => dueDay(q.key)).filter((d) => d !== null && d > today());
  if (!later.length) return '';
  const next = Math.min(...later);
  const n = later.filter((d) => d === next).length;
  const days = next - today();
  return `${days === 1 ? '明天' : `${days} 天後`}有 ${n} ${UNIT[content]}要複習。`;
}

// 分頁最上面的紙條，一種練習一列；沒有該複習的就不出現
export function reviewCardHTML(contents) {
  const rows = contents
    .map((content) => [content, dueCount(content)])
    .filter(([, n]) => n)
    .map(
      ([content, n]) => `<div class="rv-row">
        <p><b>今天該複習 ${n} ${UNIT[content]}</b>${n > ROUND ? `一輪 ${ROUND} 題，分幾次做` : '隔幾天再練，記得比較牢'}</p>
        <a class="btn primary" href="${HREF[content]}" data-ink aria-label="複習 ${n} ${UNIT[content]}">複習 ${icons.arrow}</a>
      </div>`,
    );
  return rows.length ? `<section class="sheet start-card review-card">${rows.join('')}</section>` : '';
}
