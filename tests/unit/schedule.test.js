// 到期複習：答對之後隔幾天再練（store.js 的 STEPS）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newDevice, passDays, setClock, startClock } from './helpers.js';

startClock();

const wait = (store, key) => store.dueDay(key) - store.today(); // 還有幾天到期

test('每次到期都答對，間隔越來越長，最久 60 天', async () => {
  const store = await newDevice();
  assert.equal(store.dueDay('a'), null);
  assert.equal(store.isDue('a'), false);
  const gaps = [];
  for (let i = 0; i < 8; i++) {
    store.record('a', true, 800);
    gaps.push(wait(store, 'a'));
    store.record('a', true, 800);
    assert.equal(wait(store, 'a'), gaps.at(-1), '還沒到期再答對，不會往後延');
    assert.equal(store.isDue('a'), false);
    passDays(gaps.at(-1));
    assert.equal(store.isDue('a'), true);
  }
  assert.deepEqual(gaps, [1, 3, 7, 14, 30, 60, 60, 60]);
  assert.equal(store.mastery('a'), 'good');
  assert.equal(store.weight('a'), 3, '到期的就算熟練，也要多出現');
});

test('答錯：今天就要再答對，間隔從 1 天重新算', async () => {
  const store = await newDevice();
  store.record('a', true, 800);
  passDays(1);
  store.record('a', true, 800);
  assert.equal(wait(store, 'a'), 3);
  store.record('a', false);
  assert.ok(store.isDue('a'));
  store.record('a', true, 800);
  assert.equal(wait(store, 'a'), 1);
});

test('答對但想很久，間隔不會變長', async () => {
  const store = await newDevice();
  for (let i = 0; i < 3; i++) {
    store.record('hira:い', true, 9000);
    assert.equal(wait(store, 'hira:い'), 1);
    passDays(1);
  }
  store.record('hira:い', true, 500);
  assert.equal(wait(store, 'hira:い'), 3);
});

test('舊版的紀錄沒有複習日：分散在兩週內，日子固定', async () => {
  const stats = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`word:w${i}`, { c: 5, w: 0 }]));
  const store = await newDevice({ stats, prefs: {}, device: 'd-1' });
  const perDay = {};
  for (const key of Object.keys(stats)) {
    const n = wait(store, key);
    assert.ok(n >= 0 && n < 14, `${key} ${n}`);
    perDay[n] = (perDay[n] || 0) + 1;
  }
  assert.ok(Math.max(...Object.values(perDay)) <= 20, '不能集中在同一天');
  const before = store.dueDay('word:w3');
  passDays(2);
  assert.equal(store.dueDay('word:w3'), before);
  store.record('word:w1', true, 800);
  assert.equal(wait(store, 'word:w1'), 3, '本來就熟練的，第一次答對後從 3 天開始');
});

test('一天從凌晨 4 點算起', async () => {
  setClock('2027-01-10T23:30:00');
  const store = await newDevice();
  const day = store.today();
  setClock('2027-01-11T03:00:00');
  assert.equal(store.today(), day);
  setClock('2027-01-11T05:00:00');
  assert.equal(store.today(), day + 1);
});

test('幾台裝置：複習日以最後答題的那台為準', async () => {
  const store = await newDevice();
  const now = Math.floor(Date.now() / 1000);
  const day = store.today();
  const first = { a: { c: 1, w: 0, h: [now - 100], d: day + 7, l: 2 } };
  const last = { a: { c: 0, w: 1, h: [-(now - 50)], d: day, l: -1 } };
  for (const list of [[first, last], [last, first]]) {
    store.setOtherDevices(list);
    assert.equal(store.dueDay('a'), day);
  }
  store.record('a', true, 800);
  assert.equal(wait(store, 'a'), 1, '這台接著答，從合起來的進度往下排');
});

test('日期壞掉或遠得不合理，題目不會永遠不出現', async () => {
  const store = await newDevice();
  const now = Math.floor(Date.now() / 1000);
  store.setOtherDevices([
    { a: { c: 3, w: 0, h: [now], d: store.today() + 9999, l: 3 }, b: { c: 1, w: 0, h: [now], d: 'x', l: null } },
  ]);
  assert.ok(wait(store, 'a') < 14);
  assert.ok(wait(store, 'b') < 14);
});
