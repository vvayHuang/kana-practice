// 算法測試共用的工具：假的瀏覽器儲存空間、假的時間。

import { mock } from 'node:test';

export const DAY = 86400000;

// ---------- 時間 ----------

// 時間停在指定的時刻，之後用 passDays、passSeconds 往後走。寫當地時間，在哪個時區跑結果都一樣
export function startClock(at = '2026-12-01T12:00:00') {
  mock.timers.enable({ apis: ['Date'], now: new Date(at) });
}
export const setClock = (at) => mock.timers.setTime(new Date(at).getTime());
export const passSeconds = (n) => mock.timers.setTime(Date.now() + n * 1000);
export const passDays = (n) => mock.timers.setTime(Date.now() + n * DAY);

// ---------- 裝置 ----------

function storage(saved) {
  let text = saved ? JSON.stringify(saved) : null;
  return { getItem: () => text, setItem: (_, v) => (text = v) };
}

// 一台新的裝置：自己的一份 store.js 和儲存空間。saved 是上次存下來的內容。
// store.js 每次都會重讀 localStorage，所以呼叫前要先換成這台的，幾台裝置才不會混在一起
let count = 0;
export async function newDevice(saved = null) {
  const mine = storage(saved);
  globalThis.localStorage = mine;
  const store = await import(`../../src/store.js?device=${++count}`);
  return Object.fromEntries(
    Object.entries(store).map(([name, fn]) => [
      name,
      (...args) => {
        globalThis.localStorage = mine;
        return fn(...args);
      },
    ]),
  );
}

// 讓直接 import store.js 的模組（review.js 等）讀到這份紀錄；要在 import 那些模組之前呼叫
export function setSaved(saved) {
  globalThis.localStorage = storage(saved);
}

// ---------- 答題 ----------

// 照順序答題：o 答對、x 答錯
export function answer(store, key, marks, ms = 800) {
  for (const m of marks) store.record(key, m === 'o', ms);
  return store.mastery(key);
}

export const clone = (x) => JSON.parse(JSON.stringify(x));
