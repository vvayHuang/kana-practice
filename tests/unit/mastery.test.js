// 熟練度：看最近 5 次的對錯（store.js 的 mastery）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, clone, newDevice } from './helpers.js';

test('照最近幾次的對錯分成練習中、常答錯、已熟練', async () => {
  const store = await newDevice();
  const expected = {
    x: 'learning', // 只錯一次還不算常答錯
    xx: 'weak',
    oo: 'learning', // 至少答對三次才算熟練
    ooo: 'good',
    oooox: 'good',
    ooxoo: 'good',
    ooxxo: 'learning',
  };
  assert.equal(store.mastery('沒練過'), 'new');
  for (const [marks, want] of Object.entries(expected)) assert.equal(answer(store, marks, marks), want, marks);
});

test('以前錯很多次，連續答對就會變熟練', async () => {
  const store = await newDevice();
  for (const wrong of [2, 5, 10, 20]) {
    const key = `錯${wrong}次`;
    assert.equal(answer(store, key, 'x'.repeat(wrong)), 'weak');
    assert.equal(answer(store, key, 'ooooo'), 'good', key);
  }
});

test('以前很熟，最近一直錯就會掉下來', async () => {
  const store = await newDevice();
  assert.equal(answer(store, 'a', 'o'.repeat(40)), 'good');
  assert.equal(answer(store, 'a', 'xx'), 'learning');
  assert.equal(answer(store, 'a', 'x'), 'weak');
});

test('答對但想很久的不算熟練；單字、句子的時間放得比較寬', async () => {
  const store = await newDevice();
  assert.equal(answer(store, 'hira:あ', 'ooooo', 5000), 'learning');
  assert.equal(answer(store, 'word:あお', 'ooooo', 5000), 'good');
  assert.equal(answer(store, 'sent:あお', 'ooooo', 9000), 'good');
  assert.equal(answer(store, 'hira:あ', 'ooooo', 800), 'good', '變快之後就會變熟練');
});

test('舊版的紀錄只有總次數：照總答對率算，升級當下不會變', async () => {
  const store = await newDevice();
  for (let c = 0; c <= 30; c++) {
    for (let w = 0; w <= 30; w++) {
      if (!c && !w) continue;
      const rate = c / (c + w);
      const want = rate < 0.6 && w >= 2 ? 'weak' : c >= 3 && rate >= 0.8 ? 'good' : 'learning';
      store.setOtherDevices([{ a: { c, w } }]);
      assert.equal(store.mastery('a'), want, `對 ${c} 錯 ${w}`);
    }
  }
});

test('幾台裝置的紀錄合起來看，照答題時間排', async () => {
  const store = await newDevice();
  const early = { a: { c: 5, w: 0, h: [1, 2, 3, 4, 5] } };
  const late = { a: { c: 0, w: 5, h: [-101, -102, -103, -104, -105] } };
  for (const list of [[early, late], [late, early]]) {
    store.setOtherDevices(list);
    assert.equal(store.mastery('a'), 'weak');
    assert.deepEqual([store.getStat('a').c, store.getStat('a').w], [5, 5]);
  }
});

test('雲端的紀錄壞掉或不能改，也不會出錯', async () => {
  const store = await newDevice();
  const frozen = Object.freeze({ a: Object.freeze({ c: 3, w: 0, h: Object.freeze(['x', null, NaN, 0]) }) });
  store.setOtherDevices([frozen, { a: { c: 1, w: 0, h: 'bad' }, b: null, c: { c: -1, w: 'x' } }]);
  assert.equal(store.mastery('a'), 'good');
  assert.equal(store.mastery('b'), 'new');
  assert.equal(store.mastery('c'), 'new');
});

test('這台的紀錄被合併到別份之後，扣掉合併過的，後來答的還在', async () => {
  const store = await newDevice();
  answer(store, 'a', 'xx');
  answer(store, 'b', 'ooo');
  const merged = clone(store.getOwnStats());
  answer(store, 'a', 'oo');
  store.subtractOwnStats(merged);
  const left = store.getOwnStats();
  assert.deepEqual(Object.keys(left), ['a']);
  assert.deepEqual([left.a.c, left.a.w, left.a.h.length], [2, 0, 2]);
});
