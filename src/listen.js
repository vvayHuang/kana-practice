// 聽學習者念日文，把聽到的話轉成文字。
// claude.ai 上用平台的語音輸入（dictation 功能，發佈時要開啟）；
// 其他地方（例如 GitHub Pages）用瀏覽器內建的語音辨識，Chrome、Edge、Safari 有，Firefox 沒有。
// 兩種都會把聲音送到語音服務轉成文字，所以要有網路。

const Native = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
// claude.ai 的頁面在框架裡，瀏覽器的語音辨識拿不到麥克風，只能用平台的語音輸入
const inClaude = typeof window !== 'undefined' && typeof window.claude?.use === 'function';

let dictation = null;
let broken = false; // 試過以後發現不能用（麥克風被擋、不支援日文），這次就不再出「念出來」
const watchers = new Set();
const notify = () => watchers.forEach((fn) => fn());

if (inClaude) {
  window.claude.use('dictation').then(
    (d) => {
      dictation = d;
      notify();
    },
    () => {},
  );
}

if (typeof window !== 'undefined') ['online', 'offline'].forEach((type) => window.addEventListener(type, notify));

// 現在能不能聽學習者念。claude.ai 上要等平台回覆，一開始是 false，可以用時會通知；沒有網路時也不能用
const supported = () => !broken && (inClaude ? !!dictation : !!Native);
export const canListen = () => supported() && navigator.onLine;
// 只差網路：連上網就能聽
export const listenNeedsNetwork = () => supported() && !navigator.onLine;

export function onListenChange(fn) {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

const LIMIT = 8000; // 一次最多聽 8 秒，沒聲音就停

// 開始聽一次。一定要在使用者按下按鈕的那一刻直接呼叫，中間不能先 await（平台和瀏覽器都這樣規定）。
// onText(texts, final)：聽到的話；texts 是幾種可能的寫法，最可能的在前面；final 表示這句話定下來了
// onEnd(why)：停止了。why：'done' 正常停止、'no-speech' 沒聽到聲音、'denied' 麥克風被擋或不允許、
//   'dismissed' 沒有回答要不要允許、'unavailable' 不支援日文、'offline' 沒有網路、'error' 其他問題
// 回傳 { stop, dispose }：stop 停止聽（之後還會收到 onEnd）；dispose 直接丟掉，不再通知
export function listen({ onText, onEnd }) {
  let ended = false;
  let heard = false;
  let timer = null;
  let cleanup = () => {};
  let halt = () => {};

  const finish = () => {
    ended = true;
    clearTimeout(timer);
    cleanup();
  };
  const end = (why) => {
    if (ended) return;
    finish();
    if (why === 'denied' || why === 'unavailable') {
      broken = true;
      notify();
    }
    onEnd(why === 'done' && !heard ? 'no-speech' : why);
  };
  const text = (texts, final) => {
    if (ended) return;
    const list = texts.map((t) => t.trim()).filter(Boolean);
    if (!list.length) return;
    heard = true;
    onText(list, final);
  };
  const handle = {
    stop: () => halt(),
    dispose() {
      if (ended) return;
      finish();
      halt();
    },
  };

  if (inClaude && dictation) {
    const offs = [
      dictation.onPartial(({ text: t }) => text([t], false)),
      dictation.onFinal(({ text: t }) => text([t], true)),
      dictation.onState(({ state, reason }) => {
        if (state === 'idle' && reason) end(DICTATION_END[reason] || 'error');
      }),
    ];
    cleanup = () => offs.forEach((off) => off());
    halt = () => dictation.stop().catch(() => {});
    dictation.start({ language: 'ja' }).catch((e) => end(DICTATION_END[e?.code] || 'error'));
  } else if (!inClaude && Native) {
    const rec = new Native();
    rec.lang = 'ja-JP';
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let why = 'done';
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        text(Array.from(r, (alt) => alt.transcript), r.isFinal);
      }
    };
    rec.onerror = (e) => {
      why = NATIVE_ERROR[e.error] || 'error';
    };
    rec.onend = () => end(why);
    cleanup = () => {
      rec.onresult = rec.onerror = rec.onend = null;
    };
    halt = () => {
      try {
        rec.stop();
      } catch {
        /* 已經停了 */
      }
    };
    try {
      rec.start();
    } catch {
      setTimeout(() => end('error'));
    }
  } else {
    setTimeout(() => end('unavailable'));
    return handle;
  }

  timer = setTimeout(() => halt(), LIMIT);
  return handle;
}

const DICTATION_END = {
  stopped: 'done',
  viewer_stopped: 'done',
  hidden: 'done',
  time_limit: 'done',
  not_granted: 'denied',
  no_gesture: 'error',
  dismissed: 'dismissed',
  unavailable: 'unavailable',
  rate_limited: 'error',
  upstream_error: 'error',
};

const NATIVE_ERROR = {
  'no-speech': 'no-speech',
  aborted: 'done',
  'not-allowed': 'denied',
  'service-not-allowed': 'denied',
  'audio-capture': 'denied',
  'language-not-supported': 'unavailable',
  network: 'offline',
};
