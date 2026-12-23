// 備份和還原：合併的規則（store.js 的 mergeBackup）、檔案的檢查（backup.js）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBackup } from '../../src/backup.js';
import { clone, newDevice, passDays, passSeconds, startClock } from './helpers.js';

startClock();

// 答 n 題，大約 rate 的比例答對
function play(store, keys, n, rate = 0.8) {
  for (let i = 0; i < n; i++) {
    passSeconds(7);
    store.record(keys[i % keys.length], ((i * 37) % 100) / 100 < rate, 1500);
  }
}
const KEYS = ['hira:あ', 'kata:あ', 'word:いぬ'];

async function practised(n = 40) {
  const store = await newDevice();
  play(store, KEYS, n);
  return store;
}
const backupOf = (store) => clone(store.getBackup());

test('清掉之後還原，紀錄和設定跟原本一模一樣', async () => {
  const old = await practised();
  old.setPref('quizGroups', ['a', 'ka', 'ta']);
  old.setPref('backupAt', 5);
  const backup = backupOf(old);
  assert.equal('backupAt' in backup.prefs, false, '上次備份的時間不用帶走');

  const fresh = await newDevice();
  assert.deepEqual(fresh.mergeBackup(backup), { before: 0, after: 40 });
  assert.deepEqual(backupOf(fresh), backup);
  for (const key of KEYS) {
    assert.equal(fresh.mastery(key), old.mastery(key));
    assert.equal(fresh.dueDay(key), old.dueDay(key));
  }
});

test('同一份還原兩次，不會重複計算', async () => {
  const store = await practised();
  const backup = backupOf(store);
  assert.deepEqual(store.mergeBackup(backup), { before: 40, after: 40 });
  assert.deepEqual(backupOf(store), backup);
});

test('還原舊的備份，之後練的不會不見', async () => {
  const store = await practised();
  const old = backupOf(store);
  play(store, ['hira:あ', 'hira:い'], 12, 0.3);
  const now = backupOf(store);
  assert.deepEqual(store.mergeBackup(old), { before: 52, after: 52 });
  assert.deepEqual(backupOf(store), now);

  // 新舊兩份都還原，先後順序不影響
  for (const list of [[old, now], [now, old]]) {
    const fresh = await newDevice();
    list.forEach((b) => fresh.mergeBackup(b));
    assert.deepEqual(backupOf(fresh).stats, now.stats);
  }
});

test('兩台各練各的：不會變少，最近的對錯和複習日照時間', async () => {
  const first = await newDevice();
  play(first, ['hira:あ'], 6, 1);
  passDays(9);
  const second = await newDevice();
  play(second, ['hira:あ'], 2, 0);
  const [a, b] = [backupOf(first), backupOf(second)];
  for (const list of [[a, b], [b, a]]) {
    const fresh = await newDevice();
    list.forEach((x) => fresh.mergeBackup(x));
    const s = fresh.getStat('hira:あ');
    assert.deepEqual([s.c, s.w], [6, 2]);
    assert.deepEqual(s.h.map(Math.sign), [1, 1, 1, -1, -1]);
    assert.equal(s.d, b.stats['hira:あ'].d);
  }
});

test('雲端上其他裝置已經有的，不會再加一次', async () => {
  const old = await practised();
  const backup = backupOf(old);
  const store = await newDevice();
  store.setOtherDevices([clone(backup.stats)]);
  assert.deepEqual(store.mergeBackup(backup), { before: 40, after: 40 });
  assert.deepEqual(store.getOwnStats(), {});

  // 備份比雲端新：只補上差的那幾題
  play(old, ['hira:あ'], 5);
  const newer = backupOf(old);
  assert.equal(store.mergeBackup(newer).after, 45);
  assert.deepEqual(store.getStat('hira:あ').h, newer.stats['hira:あ'].h);
});

test('已經選過的設定不會被備份改掉', async () => {
  const backup = { ...backupOf(await practised()), prefs: { quizGroups: ['a'], showRomaji: false } };
  const store = await newDevice();
  store.setPref('quizGroups', ['ra']);
  store.mergeBackup(backup);
  assert.deepEqual(store.getPref('quizGroups'), ['ra']);
  assert.equal(store.getPref('showRomaji', true), false);
});

test('舊版的紀錄只有總次數，也能備份和還原', async () => {
  const backup = backupOf(await newDevice({ stats: { 'hira:あ': { c: 9, w: 3 } }, prefs: {} }));
  const store = await newDevice();
  store.mergeBackup(backup);
  assert.deepEqual(store.mergeBackup(backup), { before: 12, after: 12 });
  assert.deepEqual(backupOf(store).stats, backup.stats);
});

// ---------- 檔案 ----------

const file = (data) => new Blob([typeof data === 'string' ? data : JSON.stringify(data)]);
const good = async () => ({ app: 'kana-practice', version: 1, savedAt: Date.now(), ...backupOf(await practised()) });

test('讀得回自己存的檔案', async () => {
  const data = await good();
  const back = await readBackup(file(data));
  assert.deepEqual([back.stats, back.prefs, back.since], [data.stats, data.prefs, data.since]);
});

test('選錯檔案時說明原因', async () => {
  const data = await good();
  for (const bad of ['hello', 'null', '[]', '{}', ' '.repeat(3e6 + 1)]) {
    await assert.rejects(readBackup(file(bad)), /不是かな練習帳的備份/);
  }
  await assert.rejects(readBackup(file({ ...data, version: 2 })), /新版存的/);
  await assert.rejects(readBackup(file({ ...data, stats: {} })), /沒有練習紀錄/);
});

test('檔案裡不對的內容會丟掉', async () => {
  const dirty = await readBackup(
    file(`{
      "app": "kana-practice", "version": 1, "savedAt": "<b>", "since": 999999, "lastAt": 9e99,
      "prefs": { "__proto__": { "x": 1 }, "quizMode": "<img src=x>", "quizGroups": ["a", "<b>"], "sound": false, "backupAt": 3 },
      "stats": {
        "__proto__": { "c": 1, "w": 0 }, "evil": { "c": 1, "w": 0 }, "hira:あ": { "c": -1, "w": 0 }, "hira:う": null,
        "hira:い": { "c": "5", "w": 2, "h": [1, "x", null, 99999999999, -5, -5], "n": 0, "t": -1, "d": 1.5, "l": 99 }
      }
    }`),
  );
  assert.deepEqual(dirty, {
    savedAt: null,
    lastAt: null,
    since: null,
    prefs: { sound: false },
    stats: { 'hira:い': { c: 0, w: 2, h: [1, -5] } },
  });
  assert.equal({}.x, undefined);
});
