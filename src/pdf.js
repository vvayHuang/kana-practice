// 把排好的習字帖（worksheet.js 的 op）寫成 PDF。只有線和 Helvetica 的字，不用附字型，也不用別的套件。
// 整個檔案都是 ASCII，字串的長度就是檔案的位元組數，目錄（xref）的位置可以直接算。

import { PAGE, toneOf } from './worksheet.js';

const MM = 72 / 25.4; // PDF 的單位是 1/72 英寸
const f = (v) => String(+v.toFixed(3));

// SVG 的路徑（M、L 是絕對位置，c 是相對位置）換成 PDF 的 m、l、c（都是絕對位置）
export function pathPDF(d) {
  const out = [];
  let [x, y] = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([MLc])([^MLc]*)/g)) {
    const v = args.match(/-?\d*\.?\d+/g).map(Number);
    if (cmd !== 'c') {
      [x, y] = v;
      out.push(`${f(x)} ${f(y)} ${cmd === 'M' ? 'm' : 'l'}`);
      continue;
    }
    for (let i = 0; i < v.length; i += 6) {
      out.push(`${[0, 1, 2, 3, 4, 5].map((k) => f((k % 2 ? y : x) + v[i + k])).join(' ')} c`);
      x += v[i + 4];
      y += v[i + 5];
    }
  }
  return out.join('\n');
}

// PDF 字串：括號和反斜線要跳脫，不是 ASCII 的（©）寫成八進位
const textPDF = (s) =>
  `(${s.replace(/[\\()]/g, '\\$&').replace(/[^ -~]/g, (c) => `\\${c.charCodeAt(0).toString(8).padStart(3, '0')}`)})`;

function opPDF(o) {
  const tone = f(toneOf(o.tone));
  if (o.text) {
    // 座標上下顛倒過（見 pagePDF），字要再翻回來
    const show = `/${o.bold ? 'B' : 'R'} ${f(o.size)} Tf 1 0 0 -1 ${f(o.x)} ${f(o.y)} Tm ${textPDF(o.text)} Tj`;
    const halo = o.halo ? `q 1 G ${f(o.halo)} w 1 j BT 1 Tr ${show} ET Q\n` : '';
    return `${halo}BT ${tone} g ${show} ET`;
  }
  const ends = o.cap ? '1 J 1 j' : '0 J 0 j';
  return `q ${tone} G ${f(o.w)} w ${ends} [${(o.dash || []).map(f).join(' ')}] 0 d ${o.s.toFixed(5)} 0 0 ${o.s.toFixed(5)} ${f(o.x)} ${f(o.y)} cm
${pathPDF(o.d)}
S Q`;
}

// PDF 的原點在左下角，先翻過來、換成公釐，後面就和畫面用一樣的座標
const pagePDF = (ops) => `${f(MM)} 0 0 ${f(-MM)} 0 ${f(PAGE.h * MM)} cm\n${ops.map(opPDF).join('\n')}`;

export function toPDF(pages) {
  const box = `[0 0 ${f(PAGE.w * MM)} ${f(PAGE.h * MM)}]`;
  const first = 6; // 前 5 個是固定的，之後一張紙兩個：頁面和內容
  const font = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (ja) >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    '<< /Title <FEFF7FD25B575E16> >>', // 習字帖
    ...pages.flatMap((ops, i) => {
      const body = pagePDF(ops);
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox ${box} /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${first + i * 2 + 1} 0 R >>`,
        `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
      ];
    }),
  ];
  let file = '%PDF-1.4\n';
  const at = objects.map((o, i) => {
    const start = file.length;
    file += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return start;
  });
  const xref = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`;
  return `${file}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
}
