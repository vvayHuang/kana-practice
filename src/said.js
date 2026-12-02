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

// ---------- 單一個假名 ----------
// 只念一個音太短，語音辨識常會猜成一個詞：同音的漢字（か → 蚊、課）、拉長的音（か → かー、かあ）、
// 數字（し → 4），拗音更常被聽成拉長的那個詞（きゅ → きゅう、九）。這些都算念對。
// 下面列常見的同音漢字：每一行是假名，後面是聽到也算對的寫法（拉長的音由程式自動補上，不用列）。
// 一個漢字有好幾種念法時（下＝か／げ、土＝と／ど），只留在最常見的那個假名，
// 免得只差濁點、最容易念錯的兩個假名（か／が、と／ど）互相算對。
const KANA_HEARD = `
あ 亜 阿
い 胃 井 意 異 位 医 衣 以 伊 依
う 鵜 卯 宇 羽
え 絵 江 餌 柄 恵
お 尾 緒
か 蚊 課 化 科 可 歌 香 家 価 果 加 河
き 木 気 黄 期 機 器 記 基 己 季 紀 希
く 九 区 句 苦
け 毛
こ 子 個 粉 小 湖 故 古 庫
さ 差 佐 左 砂
し 市 死 氏 詩 師 四 士 史 誌 視 紙 私 支 指 止
す 巣 酢
せ 背 瀬
そ 祖 其
た 田 他 多 太
ち 血 地 知 千 智
つ 津
て 手
と 戸 都 斗 途 徒
な 名 菜 那 奈
に 二 荷 似 尼 丹 煮
ぬ 奴
ね 根 値 音 寝
の 野 之 乃
は 歯 葉 刃 派 波
ひ 日 火 比 費 碑 非 灯 陽
ふ 府 負 符 婦 夫 譜 不
へ 屁 辺
ほ 帆 穂 歩 保
ま 間 真 魔
み 実 身 見 三 未 味
む 六 無 夢
め 目 芽
も 藻 喪 茂
や 矢 屋
ゆ 湯 由 油
よ 世 夜 代 四 余 予
ら 等 羅
り 理 利 里 裏 李
る 留
れ 例 礼 零
ろ 炉 呂 路
わ 輪 和 環
ん うん
が 我 蛾 画 賀
ぎ 義 技 儀 議
ぐ 具 愚
げ 外 解
ご 五 語 後 碁 午
ざ 座
じ 字 時 次 寺 事 自 児 耳
ず 図 頭
ぜ 是
だ 打 駄
で 出
ど 度 努
ば 場
び 美 微
ぶ 部 分
ぼ 簿 母
きゅ 九 急 球 級 旧 給
きょ 今日 京 強 教 橋 共 去 巨 許
しゃ 社 者 車 写 舎
しゅ 主 朱 種 酒 週 州 集 周 秋
しょ 書 所 署 初 諸 小 少 賞 章 省
ちゃ 茶
ちゅ 中 注 虫 宙
ちょ 町 長 超 腸 蝶 兆
にゅ 入 乳
にょ 尿
ひょ 表 票 氷 豹
みょ 妙
りゅ 竜 龍 流
りょ 旅 両 量 料 寮
ぎゅ 牛
ぎょ 魚 漁 行 業
じゃ 蛇 邪
じゅ 受 授 寿 樹 儒 呪 十 重 住
じょ 女 序 助 除 上 条 城
びょ 秒 病
`;

const HEARD = Object.fromEntries(
  KANA_HEARD.trim()
    .split('\n')
    .map((line) => {
      const [kana, ...forms] = line.trim().split(/\s+/);
      return [kana, forms];
    }),
);
const SAME_KANA = { を: 'お', ぢ: 'じ', づ: 'ず' }; // 念起來一樣，辨識只會寫成後面那個
const VOWEL = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };
const KANA_NUMBERS = { に: '2', し: '4', よ: '4', ご: '5', く: '9', きゅ: '9', じゅ: '10' };

// 這個假名念對時，語音辨識可能寫出來的樣子（已經 clean 過）
export function kanaForms(item) {
  if (cache.has(item)) return cache.get(item);
  const base = SAME_KANA[item.kana] || item.kana;
  const romaji = item.kana === 'を' ? 'o' : item.romaji;
  const v = romaji.slice(-1);
  const forms = new Set([item.kana, base, romaji, `${base}っ`]);
  // 拉長的音：か → かあ、こ → こう、きゅ → きゅう
  if (VOWEL[v]) {
    forms.add(base + VOWEL[v]);
    forms.add(romaji + v);
  }
  if (v === 'o' || v === 'u') forms.add(`${base}う`);
  for (const f of HEARD[base] || []) forms.add(f);
  if (KANA_NUMBERS[base]) forms.add(KANA_NUMBERS[base]);
  const list = [...forms].map(clean).filter(Boolean);
  cache.set(item, list);
  return list;
}

// item 是單字或假名；heard 是聽到的一句話。
// 有時候會念兩三次（あめ あめ、か か か），也算對
export function saidRight(item, heard) {
  const h = clean(heard);
  if (!h) return false;
  const forms = 'zh' in item ? sayForms(item) : kanaForms(item);
  return forms.some((f) => h === f || h === f + f || h === f + f + f);
}
