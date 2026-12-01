// 开发用：读屏相关的自动检查。不进入游戏构建。用法：node scripts/a11y-check.mjs [url] [输出目录]
// 1. 只用键盘（Tab / Enter / 输入文字）通关第一天；每次按 Tab 后检查焦点是否可见。
// 2. 记录所有 aria-live 区域播报的文字（读屏软件会念出来的内容）。
// 3. 在各个场景读取 Chrome 的无障碍树，找出没有名字的按钮、输入框、开关、图片等。
// 这些检查不能代替真人用读屏软件试玩：它看不出播报是否啰嗦、顺序是否好理解。
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL_ = process.argv[2] ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[3] ?? '/tmp/pg-a11y';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9335;
mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/pg-chrome-a11y', '--no-first-run', 'about:blank']);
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

/* ---------- 无障碍树 ---------- */
const INTERACTIVE = new Set(['button', 'link', 'textbox', 'switch', 'checkbox', 'tab', 'menuitem', 'combobox', 'searchbox', 'radio']);
const axReport = {};
async function axCheck(scene) {
  const { nodes } = await send('Accessibility.getFullAXTree');
  const bad = [];
  const names = {};
  let headings = 0;
  let main = 0;
  for (const n of nodes) {
    if (n.ignored) continue;
    const role = n.role?.value;
    const name = (n.name?.value ?? '').trim();
    if (role === 'heading') headings++;
    if (role === 'main') main++;
    if (INTERACTIVE.has(role) && !name) bad.push(`${role} 没有名字`);
    if ((role === 'image' || role === 'img') && !name) bad.push('图片没有替代文字');
    if (role === 'dialog' && !name) bad.push('对话框没有名字');
    if (role === 'button' && name) names[name] = (names[name] ?? 0) + 1;
  }
  const dup = Object.entries(names)
    .filter(([, c]) => c > 2)
    .map(([n, c]) => `${n}×${c}`);
  axReport[scene] = { bad: [...new Set(bad)], headings, main, dupButtons: dup };
}

try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Accessibility.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL_ });
  await sleep(900);
  await evaluate(`localStorage.clear(); localStorage.setItem('protocol-ghost:settings:v1', JSON.stringify({ locale: 'zh', reducedMotion: true, sound: false, relaxed: false, unlockAll: false }))`);
  await send('Page.reload');
  await sleep(900);
  // 记录读屏会播报的 live region 文字
  await evaluate(`(() => {
    window.__said = [];
    const say = (t) => { t = t.trim().replace(/\\s+/g, ' '); if (t && window.__said[window.__said.length - 1] !== t) window.__said.push(t); };
    new MutationObserver((ms) => {
      for (const m of ms) {
        const el = (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[aria-live], [role=status], [role=alert], [role=log]');
        if (el && el.getAttribute('aria-live') !== 'off') {
          const added = [...m.addedNodes].map((x) => x.textContent || '').join(' ');
          say(added || el.textContent || '');
        }
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  })()`);

  await axCheck('标题');
  await tabTo('开始游戏');
  await enter();
  await axCheck('玄关');
  await tabTo('跳过');
  await enter();
  await axCheck('房间');
  await tabTo('坐到电脑前');
  await enter();
  await sleep(300);
  await axCheck('桌面');
  await tabTo('浏览器');
  await enter();
  await tabTo('游戏百科');
  await enter();
  await axCheck('浏览器-错误页');
  await tabTo('192.168.1.1');
  await enter();
  await tabTo('拦截记录');
  await enter();
  await axCheck('路由器-拦截记录');
  await tabTo('放行名单');
  await enter();
  await tabTo('例如');
  await typeText('gamewiki.test');
  await tabTo('游戏百科');
  await enter();
  await tabTo('192.168.1.1');
  await enter();
  await tabTo('拦截记录');
  await enter();
  await tabTo('放行名单');
  await enter();
  await tabTo('例如');
  await typeText('img.gamewiki.test');
  await tabTo('游戏百科');
  await enter();
  await sleep(500);
  const deb = await focusInfo();
  await axCheck('复盘');
  // 开始菜单与设置
  await evaluate(`document.querySelector('.deb-more summary')?.focus()`);
  await enter();
  await axCheck('复盘-展开');
  await tabTo('继续逛逛');
  await enter();
  await tabTo('开始');
  await enter();
  await axCheck('开始菜单');
  await key('Escape', 'Escape', 27);
  await tabTo('南瓜开黑队');
  await enter();
  await axCheck('群聊');
  await tabTo('怪谈手册');
  await enter();
  await axCheck('怪谈手册');
  const said = await evaluate('window.__said');
  writeFileSync(`${OUT}/announcements.txt`, said.join('\n'));
  writeFileSync(`${OUT}/ax-report.json`, JSON.stringify(axReport, null, 1));
  console.log('键盘通关第一天：', deb?.text?.includes('下一天') ? '是（复盘出现后焦点在“下一天”）' : `复盘时焦点在 ${JSON.stringify(deb)}`);
  console.log('Tab 次数：', tabs);
  console.log('焦点不可见的元素：', noFocusRing.size ? [...noFocusRing] : 'none');
  console.log('无障碍树问题：');
  for (const [k, v] of Object.entries(axReport)) console.log(' ', k, JSON.stringify(v));
  console.log('live region 播报条数：', said.length, `（全文见 ${OUT}/announcements.txt）`);
  console.log('problems:', problems.length ? problems : 'none');
  console.log('DONE');
} catch (e) {
  process.exitCode = 1;
  console.error('FAILED', e.message);
  console.log('焦点不可见的元素：', [...noFocusRing]);
  console.log(JSON.stringify(axReport, null, 1));
} finally {
  ws?.close();
  chrome.kill();
}
