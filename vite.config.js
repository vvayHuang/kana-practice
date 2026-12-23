// 打包設定：打包完多產生一個 sw.js，讓網頁離線也能用（內容見 src/sw.js）。

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';

function offline() {
  let root;
  let out;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      out = resolve(root, config.build.outDir);
    },
    closeBundle(error) {
      if (error) return;
      // 離線要用的檔案：首頁、程式、樣式、安裝資訊。圖示只有安裝時才用到，不用存
      const files = ['index.html', 'manifest.webmanifest', ...readdirSync(join(out, 'assets')).map((f) => `assets/${f}`)];
      const worker = readFileSync(join(root, 'src/sw.js'), 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const file of files) hash.update(readFileSync(join(out, file)));
      const list = JSON.stringify(['./', ...files.slice(1)]);
      writeFileSync(
        join(out, 'sw.js'),
        worker.replace('= __FILES__', () => `= ${list}`).replace('${__VERSION__}', hash.digest('hex').slice(0, 12)),
      );
    },
  };
}

export default defineConfig({ plugins: [offline()] });
