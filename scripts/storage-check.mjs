// 开发用：本地存储不可用时（隐私模式、被禁用）游戏是否仍能打开、开始并进入桌面，且没有页面报错。不进入游戏构建。
// 用法：node scripts/storage-check.mjs [url]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL_ = process.argv[2] ?? 'http://127.0.0.1:4173/';
const OUT = '/tmp/pg-storage';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9337;
mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/pg-chrome-storage', '--no-first-run', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let id = 0;
const pending = new Map();
const problems = [];
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
async function connect() {
  for (let k = 0; k < 50; k++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r));
        ws.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.id && pending.has(m.id)) {
            const p = pending.get(m.id);
            pending.delete(m.id);
            m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
          } else if (m.method === 'Runtime.exceptionThrown') problems.push('EXCEPTION ' + JSON.stringify(m.params.exceptionDetails).slice(0, 200));
        });
        return;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('chrome not reachable');
}
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 200));
  return r.result.value;
};
const key = async (k, code, vk, text) => {
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk, text: type === 'keyDown' ? text : undefined });
  await sleep(60);
};
const tab = () => key('Tab', 'Tab', 9);
const enter = async () => {
  await key('Enter', 'Enter', 13, '\r');
  await sleep(250);
};
const focusInfo = () =>
  evaluate(`(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return null;
    const cs = getComputedStyle(e);
    const ring = (x) => { const c = getComputedStyle(x); return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || (c.boxShadow && c.boxShadow !== 'none'); };
    // 地址栏的焦点环画在外面那一圈上
    const visible = ring(e) || (e.parentElement && e.parentElement.matches(':focus-within') && ring(e.parentElement));
    return { text: (e.getAttribute('aria-label') || e.textContent || e.value || e.placeholder || '').trim().replace(/\\s+/g, ' ').slice(0, 60), tag: e.tagName, cls: String(e.className).split(' ')[0], visible };
  })()`);
const noFocusRing = new Set();
let tabs = 0;
/** 只按 Tab，直到焦点落在文字包含 text 的元素上 */
async function tabTo(text, max = 160) {
  for (let i = 0; i < max; i++) {
    await tab();
    tabs++;
    const f = await focusInfo();
    if (f && !f.visible) noFocusRing.add(`${f.tag}.${f.cls} «${f.text}»`);
    if (f && f.text.includes(text)) return f;
  }
  throw new Error(`按 ${max} 次 Tab 也到不了「${text}」`);
}
async function typeText(s) {
  await send('Input.insertText', { text: s });
  await enter();
}


try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  // 每次打开页面前，让 localStorage 的读写全部抛错
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });`,
  });
  await send('Page.navigate', { url: URL_ });
  await sleep(1200);
  const blocked = await evaluate(`(() => { try { localStorage.length; return false } catch { return true } })()`);
  await tabTo('Start').catch(() => tabTo('开始游戏'));
  await enter();
  await evaluate(`document.querySelector('.skip').click()`);
  await sleep(300);
  await evaluate(`document.querySelector('.hotspot-main').click()`);
  await sleep(400);
  const desk = await evaluate(`Boolean(document.querySelector('.os'))`);
  console.log('localStorage 被禁用：', blocked);
  console.log('能进入桌面：', desk);
  console.log('problems:', problems.length ? problems : 'none');
  if (!desk || !blocked || problems.length) throw new Error('Storage fallback check failed');
  console.log('PASSED');
} catch (e) {
  process.exitCode = 1;
  console.error('FAILED', e.message);
} finally {
  ws?.close();
  chrome.kill();
}
