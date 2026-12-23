// 教材內容：新增或修改單字、例句、排法、情境題之後，檢查有沒有漏寫或寫錯格式。
// 只檢查得出格式的問題，日文自不自然還是要靠人看。

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beatsHTML, beatsSectionHTML, hasBeat, missingBeat } from '../../src/beats.js';
import { DICT } from '../../src/dict.js';
import { ALL, toKatakana } from '../../src/kana.js';
import { ORDERS } from '../../src/orders.js';
import { SCENES, SCENE_ITEMS } from '../../src/scenes.js';
import { SENTENCES, isOrderRight, prepSentence, romajiOf } from '../../src/sentences.js';
import { STROKES } from '../../src/strokes.js';
import { WORDS } from '../../src/words.js';

const JA = /^[ぁ-ゖァ-ヺー、。！？ ]+$/; // 日文只用假名，還沒學漢字也讀得出來
const ROMAJI = /^[a-zāīūēō ,.!?]+$/; // 換算不出來的假名會原樣留在拼音裡
const word = (kana) => WORDS.find((w) => w.kana === kana);
const sentence = (id) => SENTENCES.find((s) => s.id === id);

function noRepeat(list, what) {
  assert.deepEqual(list.filter((x, i) => list.indexOf(x) !== i), [], `${what}重複了`);
}

test('單字：都有中文、拼音和字典解釋，沒有重複', () => {
  noRepeat(WORDS.map((w) => w.kana), '單字');
  for (const w of WORDS) {
    assert.ok(w.zh, `${w.kana} 沒有中文`);
    assert.match(w.romaji, ROMAJI, w.kana);
    assert.ok(w.dict, `${w.kana} 在 dict.js 沒有解釋`);
    for (const field of ['pos', 'note', 'ex', 'exZh']) assert.ok(w.dict[field], `${w.kana} 的解釋少了 ${field}`);
  }
  assert.deepEqual(Object.keys(DICT).filter((k) => !word(k)), [], 'dict.js 有單字表裡沒有的字');
});

test('拼音：促音、長音、拗音、助詞', () => {
  const words = { きって: 'kitte', ざっし: 'zasshi', サッカー: 'sakkā', チョコレート: 'chokorēto', びょういん: 'byouin' };
  for (const [kana, romaji] of Object.entries(words)) assert.equal(word(kana).romaji, romaji);
  assert.equal(romajiOf('わたしは うみへ いきます。'), 'watashi wa umi e ikimasu.');
  assert.equal(romajiOf('はじめまして。たなかです。'), 'hajimemashite. tanakadesu.');
  assert.equal(romajiOf('マッチを ください！'), 'matchi o kudasai!');
});

test('例句：只用假名，有句尾標點，拼音換算得出來', () => {
  assert.equal(SENTENCES.length, WORDS.length);
  for (const s of SENTENCES) {
    assert.match(s.ja, JA, s.id);
    assert.ok(s.end, `${s.id} 的例句沒有句尾標點`);
    assert.doesNotMatch(s.ja, /^ | $| {2}/, `${s.id} 的例句多了空格`);
    assert.match(s.romaji, ROMAJI, s.id);
  }
});

test('排句子：orders.js 的排法和例句對得起來', () => {
  for (const [id, list] of Object.entries(ORDERS)) {
    const s = sentence(id);
    assert.ok(s, `${id} 沒有例句`);
    assert.ok(list.includes(s.chunks.join(' ')), `${id} 的排法裡沒有例句原本的順序`);
    assert.ok(new Set(list).size > 1, `${id} 沒有寫出別的排法`);
    for (const o of list) assert.deepEqual(o.split(' ').sort(), [...s.chunks].sort(), `${id}：${o}`);
  }
});

test('排句子：對調後也對的算對，其他的算錯', () => {
  const right = (id, text) => isOrderRight(sentence(id), text.split(' '));
  assert.ok(right('さけ', 'ちちは まいばん おさけを のみます'));
  assert.ok(right('さけ', 'まいばん ちちは おさけを のみます'));
  assert.ok(!right('さけ', 'おさけを のみます ちちは まいばん'), '動詞要在最後');
  assert.ok(!right('さけ', 'ちちは まいばん ミルクを のみます'), '用了別句的詞');
  assert.ok(!right('あし', 'あしが かれは はやいです'));
  assert.ok(!right('うえ', 'うえに つくえの ほんが あります'));
});

test('句子題：每一題都有正確答案，選項不重複', () => {
  for (const item of SENTENCES) {
    const order = prepSentence({ item }, SENTENCES, 'order', true);
    const bank = order.bank.map((b) => b.t);
    assert.equal(bank.length, item.chunks.length + 2, item.id);
    const rest = [...bank];
    for (const c of item.chunks) assert.ok(rest.includes(c) && rest.splice(rest.indexOf(c), 1), `${item.id} 少了 ${c}`);

    const zh = prepSentence({ item }, SENTENCES, 'mean', true).options.map((o) => o.zh);
    assert.ok(zh.includes(item.zh), item.id);
    assert.equal(new Set(zh).size, 4, item.id);
  }
  // 裝置不能念日文時，不出「聽句子」
  assert.notEqual(prepSentence({ item: SENTENCES[0] }, SENTENCES, 'listen', false).mode, 'listen');
});

test('情境題：每題一個答案、三個錯的說法和解說', () => {
  noRepeat(SCENES.map((s) => s.id), '情境代號');
  noRepeat(SCENE_ITEMS.map((q) => q.id), '情境題');
  for (const s of SCENES) {
    assert.match(s.id, /^[a-z]+$/, `${s.id} 要用英文小寫，網址才認得`);
    assert.ok(s.name && s.items.length, s.id);
    assert.match(s.sample, JA, s.id);
  }
  for (const q of SCENE_ITEMS) {
    assert.ok(q.answer, `沒有答案：${q.ask}`);
    assert.equal(q.wrong.length, 3, `錯的說法要剛好三個：${q.ask}`);
    assert.ok(q.note, `沒有解說：${q.ask}`);
    const options = [q.answer, ...q.wrong];
    noRepeat(options.map((o) => o.ja || o.zh), `「${q.ask}」的選項`);
    for (const o of q.they ? [q.they, ...options] : options) {
      assert.ok(o.zh, `少了中文：${q.ask}`);
      if (o.ja) assert.match(o.ja, JA, q.ask);
      if (o.ja) assert.match(o.romaji, ROMAJI, q.ask);
    }
    assert.equal(new Set(options.map((o) => !o.ja)).size, 1, `選項要嘛都有日文，要嘛都只有中文：${q.ask}`);
  }
});

test('促音・長音：少一拍的錯誤選項和原本的單字不一樣', () => {
  for (const w of WORDS) {
    const has = /[っッー]/.test(w.kana);
    assert.equal(hasBeat(w), has, w.kana);
    assert.equal(!!beatsHTML(w), has, w.kana);
    if (!has) assert.equal(missingBeat(w), null);
    // 有好幾個的會隨機拿掉一個，多試幾次
    for (let i = 0; has && i < 10; i++) {
      const twin = missingBeat(w);
      assert.equal(twin.kana.length, w.kana.length - 1, w.kana);
      assert.notEqual(twin.romaji, w.romaji);
      assert.equal(romajiOf(twin.kana), twin.romaji);
      assert.match(twin.lost, /^[っッー]$/);
    }
  }
  // 說明裡手寫的拼音，和程式換算的一樣
  const pairs = [...beatsSectionHTML().matchAll(/data-listen="([^"]+)"[\s\S]*?bt-sub">([^・]+)・/g)];
  assert.ok(pairs.length >= 8);
  for (const [, kana, romaji] of pairs) assert.equal(romajiOf(kana), romaji);
});

test('描字：每個平假名、片假名都有筆順', () => {
  assert.equal(ALL.length, 104);
  for (const { kana } of ALL) {
    for (const ch of kana + toKatakana(kana)) {
      assert.ok(STROKES[ch]?.length, `${ch} 沒有筆順`);
      for (const d of STROKES[ch]) assert.match(d, /^M[\d.]+,[\d.]+c/, ch);
    }
  }
});
