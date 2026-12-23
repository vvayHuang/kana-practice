// 念出來：聽到的字算不算念對（said.js）

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL, BY_KANA, toKatakana } from '../../src/kana.js';
import { clean, saidRight } from '../../src/said.js';
import { WORDS } from '../../src/words.js';

const word = (kana) => WORDS.find((w) => w.kana === kana);

test('單字：假名、片假名、漢字、連念幾次都算對', () => {
  for (const w of WORDS) {
    for (const heard of [w.kana, toKatakana(w.kana), `${w.kana}。`, `${w.kana} ${w.kana}`]) {
      assert.ok(saidRight(w, heard), `${w.kana} ← ${heard}`);
    }
  }
  assert.ok(saidRight(word('さけ'), '酒'));
  assert.ok(saidRight(word('さけ'), '鮭'), '同音的漢字');
  assert.ok(saidRight(word('あし'), '脚'));
  assert.ok(saidRight(word('きゅう'), '9'));
});

test('單字：念成別的單字算錯', () => {
  for (const w of WORDS) {
    const wrong = WORDS.filter((o) => clean(o.kana) !== clean(w.kana) && saidRight(w, o.kana)).map((o) => o.kana);
    assert.deepEqual(wrong, [], w.kana);
  }
  for (const heard of ['', '。', '水', 'さけを']) assert.ok(!saidRight(word('さけ'), heard), heard);
  assert.ok(!saidRight(word('ケーキ'), 'cake'), '念英文不算');
});

test('假名：同音的漢字、拉長的音、數字都算對', () => {
  const heard = { か: ['蚊', 'かー', 'かあ', 'カ', 'か か か'], こ: ['こう', '子'], し: ['4', '詩'], きゅ: ['九', 'きゅう'], を: ['お'], ぢ: ['じ'] };
  for (const [kana, list] of Object.entries(heard)) {
    for (const h of list) assert.ok(saidRight(BY_KANA[kana], h), `${kana} ← ${h}`);
  }
});

test('假名：念成別的假名算錯，只差濁點也算錯', () => {
  const sound = (i) => ({ を: 'o' })[i.kana] || i.romaji;
  for (const item of ALL) {
    const wrong = ALL.filter((o) => sound(o) !== sound(item) && saidRight(item, o.kana)).map((o) => o.kana);
    assert.deepEqual(wrong, [], item.kana);
  }
  assert.ok(!saidRight(BY_KANA['か'], '蛾'));
  assert.ok(!saidRight(BY_KANA['と'], '度'));
});
