// 判斷學習者念得對不對：把語音辨識聽到的字和單字比對。
// 語音辨識常把單字寫成漢字（あめ → 雨），也可能寫成片假名，或聽成同音的別的字，
// 所以除了假名本身，也接受字典裡的漢字寫法，和解釋裡提到的同音字（例如「あめ（飴）」）。

import { toHiragana } from './kana.js';

// 去掉空白、標點、符號和長音記號，片假名換成平假名，全形英數換成半形，英文字母換成小寫
export const clean = (s) =>
  toHiragana(String(s).normalize('NFKC'))
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}ー]/gu, '');

const HAS_KANJI = /\p{Script=Han}/u;
const SAME_SOUND = /「([ぁ-ゖァ-ヺー]+)（([^）]+)）」/g; // 解釋裡的「かき（牡蠣）」
const NUMBERS = { ひゃく: '100', きゅう: '9', じゅう: '10' }; // 數字常被寫成阿拉伯數字

const cache = new WeakMap();

// 這個單字念對時，語音辨識可能寫出來的樣子（已經 clean 過）
export function sayForms(word) {
  if (cache.has(word)) return cache.get(word);
  const forms = new Set([word.kana, word.romaji.normalize('NFD').replace(/\p{M}/gu, '')]);
  const { origin = '', note = '' } = word.dict || {};
  // 平假名單字的 origin 是漢字（足・脚）；片假名單字的 origin 是英文原文，念英文不算
  if (HAS_KANJI.test(origin)) origin.split('・').forEach((f) => forms.add(f));
  for (const [, kana, kanji] of note.matchAll(SAME_SOUND)) {
    if (clean(kana) === clean(word.kana)) kanji.split('・').forEach((f) => forms.add(f));
  }
  if (NUMBERS[word.kana]) forms.add(NUMBERS[word.kana]);
  const list = [...forms].map(clean).filter(Boolean);
  cache.set(word, list);
  return list;
}

// heard 是聽到的一句話；有時候會念兩次（あめ あめ），也算對
export function saidRight(word, heard) {
  const h = clean(heard);
  return !!h && sayForms(word).some((f) => h === f || h === f + f);
}
