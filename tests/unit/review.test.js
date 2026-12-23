// 今天該複習哪些題目、分頁最上面的提醒（review.js）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passDays, setSaved, startClock } from './helpers.js';

startClock();
setSaved(null);
const store = await import('../../src/store.js');
const { dueCount, dueQuestions, nextReviewText, reviewCardHTML } = await import('../../src/review.js');

const text = (html) => html.replace(/<svg.*?<\/svg>|<[^>]+>/gs, ' ').replace(/\s+/g, ' ').trim();

test('沒練過：沒有該複習的，也不出現提醒', () => {
  for (const content of ['kana', 'word', 'sentence', 'scene']) assert.equal(dueCount(content), 0);
  assert.equal(reviewCardHTML(['kana', 'word', 'sentence', 'scene']), '');
  assert.equal(nextReviewText('kana'), '');
});

test('到期的才出現，過期最久的在前面，平假名和片假名分開算', () => {
  store.record('hira:い', true, 800);
  assert.equal(dueCount('kana'), 0);
  assert.equal(nextReviewText('kana'), '明天有 1 個假名要複習。');
  passDays(3);
  store.record('kata:あ', false);
  const due = dueQuestions('kana');
  assert.deepEqual(due.map((q) => q.key), ['hira:い', 'kata:あ']);
  assert.equal(due[1].script, 'kata');
  assert.equal(due[1].item.kana, 'あ');
  assert.match(text(reviewCardHTML(['kana', 'word'])), /^今天該複習 2 個假名/);
  assert.equal(dueCount('word'), 0);
});
