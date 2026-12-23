// 獎勵的朱印：答對的「正解」和連對、一輪做完的「満点」和「よくできました」。樣式在 style.css 的 .stamp。

// 印章的邊有一點蓋印的粗糙感（只用在框上，字保持清楚）
const ROUGH = `<filter id="stamp-rough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" />
    <feDisplacementMap in="SourceGraphic" scale="1.8" />
  </filter>`;

// 蓋得用力時濺出來的墨點 [x, y, 半徑]，座標和印章一樣是 48 格。
// 印章在紙的左上角，墨點只往右邊和下面濺，才不會被紙邊切掉，也不會碰到題目說明的字。
// 排在前面的先用，所以少少幾點也會分散開來。
const SPLASH = [
  [58, 18, 2.4],
  [14, 53, 1.8],
  [50, 44, 2],
  [52, 6, 1.6],
  [40, 51, 2.6],
  [63, 27, 1],
  [28, 57, 1.2],
  [55, 33, 1.3],
];

// 朱印：字由上往下直寫在實心的朱色方塊裡。
// dots：濺出幾個墨點；ring：外面再擴散一圈框，像蓋得特別用力；
// flip：墨點改往左邊濺（章在紙的右上角時）；cls：額外的 class（放在哪裡、多大）
function seal(chars, { dots = 0, ring = false, flip = false, cls = '' } = {}) {
  const list = [...chars];
  const step = 36 / list.length;
  const text = list.map((ch, i) => `<text x="24" y="${6.5 + step * (i + 0.5)}">${ch}</text>`).join('');
  const splash = SPLASH.slice(0, dots)
    .map(([x, y, r]) => `<circle class="drop" cx="${flip ? 48 - x : x}" cy="${y}" r="${r}" />`)
    .join('');
  return `<svg class="stamp${list.length > 2 ? ' small-text' : ''}${cls ? ` ${cls}` : ''}" viewBox="0 0 48 48" aria-hidden="true">
  ${ROUGH}${splash}
  ${ring ? '<rect class="ring" x="3" y="3" width="42" height="42" rx="2" />' : ''}
  <rect x="3" y="3" width="42" height="42" rx="2" filter="url(#stamp-rough)" />
  ${text}</svg>`;
}

// 連續答對 3、5 題，之後每 10 題，印章換成「三連」「五連」「十連」……，墨點越濺越多；十連起外面再擴散一圈
const KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const streakName = (n) => (n === 100 ? '百' : n < 10 ? KANJI[n] : `${n >= 20 ? KANJI[n / 10] : ''}十`);
export const isStreakMark = (n) => n === 3 || n === 5 || (n >= 10 && n <= 100 && n % 10 === 0);

// 答對時蓋在題目紙左上角的印章
export function answerStamp(streak) {
  if (!isStreakMark(streak)) return seal('正解');
  return seal(`${streakName(streak)}連`, { dots: Math.min(streak, SPLASH.length), ring: streak >= 10 });
}

// 「よくできました」的橡皮章：朱色的框和字
export const praiseStamp = `<svg class="stamp result-stamp praise" viewBox="0 0 140 38" aria-hidden="true">
  ${ROUGH}
  <rect x="2" y="2" width="136" height="34" rx="2" filter="url(#stamp-rough)" />
  <text x="70" y="19.5" lang="ja">よくできました</text></svg>`;

// 一輪做完時蓋在結果紙右上角的大印：全對「満点」，八成以上「よくできました」，其他不蓋
export function resultStamp(pct) {
  if (pct === 100) return seal('満点', { dots: SPLASH.length, ring: true, flip: true, cls: 'result-stamp' });
  return pct < 80 ? '' : praiseStamp;
}
