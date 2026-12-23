// 促音「っ」和長音「ー」：不是一個新的音，但念的時候各佔一拍。
// 五十音表最下面的說明、單字解釋裡的節拍，和測驗裡「少一拍」的錯誤選項都在這裡。

import { toKatakana } from './kana.js';
import { asJa, markJa } from './ui.js';
import { romajiOfUnits } from './words.js';

// pairs：[少一拍的詞, 有這一拍的詞]，每個詞是 [假名, 拼音, 意思]，點了可以聽，比較差在哪
const LESSONS = [
  {
    kana: ['っ', 'ッ'],
    title: '促音：停一拍',
    text: '寫得比「つ」小，不念 tsu。先停一拍不出聲，再念下一個音。拼音會把下一個子音寫兩次。',
    pairs: [
      [['さか', 'saka', '斜坡'], ['さっか', 'sakka', '作家']],
      [['おと', 'oto', '聲音'], ['おっと', 'otto', '丈夫']],
    ],
  },
  {
    kana: ['ー'],
    title: '長音：拉長一拍',
    text: '把前一個音拉長一拍，用在片假名的單字。拼音會在母音上面加一橫（ā、ī、ū）。平假名的單字通常不用「ー」，直接加寫あいうえお，例如「おばあさん」。',
    pairs: [
      [['ビル', 'biru', '大樓'], ['ビール', 'bīru', '啤酒']],
      [['おばさん', 'obasan', '阿姨'], ['おばあさん', 'obaasan', '奶奶']],
    ],
  },
];

const word = ([kana, romaji, zh]) => `<button type="button" class="bt-word" data-listen="${kana}">
    <span class="bt-kana" lang="ja">${kana}</span>
    <span class="bt-sub">${romaji}・${zh}</span>
  </button>`;

// 五十音表最下面的一區
export const beatsSectionHTML = () => `
  <section class="sheet beats" id="beats">
    <div class="sec-head"><h2 class="sheet-title" tabindex="-1">促音・長音</h2><span>不是新的音，但念的時候佔一拍</span></div>
    <div class="bt-list">
      ${LESSONS.map(
        (l) => `<div class="bt">
          <div class="bt-head">
            <div class="bt-boxes" lang="ja" aria-hidden="true">${l.kana
              .map((k) => `<span class="box${k === 'ー' ? '' : ' small'}">${k}</span>`)
              .join('')}</div>
            <h3>${l.title}</h3>
          </div>
          <p>${markJa(l.text)}</p>
          <p class="bt-tip">點點看，聽聽差在哪：</p>
          <div class="bt-pairs">${l.pairs.flat().map(word).join('')}</div>
        </div>`,
      ).join('')}
    </div>
  </section>`;

const NAMES = { っ: '停一拍', ー: '把前一個音拉長一拍' };
const beatsIn = (w) => Object.keys(NAMES).filter((b) => w.units.includes(b));
const inScript = (w, s) => (w.script === 'kata' ? toKatakana(s) : s);

export const hasBeat = (w) => beatsIn(w).length > 0;

// 單字解釋裡的節拍：サ・ッ・カ・ー 念 4 拍。沒有促音、長音的單字不顯示
export function beatsHTML(w) {
  const beats = beatsIn(w);
  if (!beats.length) return '';
  return `<p class="entry-beats">
    <b lang="ja">${w.units.map((u) => inScript(w, u)).join('・')}</b>
    <span>念 ${w.size} 拍，${beats.map((b) => `「${asJa(inScript(w, b))}」${NAMES[b]}`).join('，')}。</span>
  </p>`;
}

// 少了一拍的寫法，當作錯誤選項（きって kitte → きて kite）；沒有促音、長音的單字回傳 null。
// 有好幾個的（サッカー），每次隨機拿掉其中一個
export function missingBeat(w) {
  const at = w.units.flatMap((u, i) => (u in NAMES ? [i] : []));
  if (!at.length) return null;
  const i = at[Math.floor(Math.random() * at.length)];
  const units = w.units.filter((_, k) => k !== i);
  return {
    kana: inScript(w, units.join('')),
    romaji: romajiOfUnits(units),
    script: w.script,
    lost: inScript(w, w.units[i]),
  };
}
