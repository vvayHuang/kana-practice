// 畫面測試：先打包成正式版，再用瀏覽器打開來操作。用法見 README 的「測試」。
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 20000,
  expect: { timeout: 5000 },
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    ...devices['iPhone 13'], // 螢幕大小、觸控照手機
    browserName: 'chromium',
    baseURL: `http://127.0.0.1:${PORT}/`,
    timezoneId: 'Asia/Taipei',
    locale: 'zh-TW',
    contextOptions: { reducedMotion: 'reduce' }, // 不等動畫
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run build:pages && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
  },
});
