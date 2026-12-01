// 开发用：用无头 Chrome 打开第七到第十天的新面板（中英文、桌面与手机尺寸），截图并检查文字是否被裁切、页面是否横向溢出。
// 不进入游戏构建。用法：node scripts/layout-check.mjs [url] [输出目录]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL_ = process.argv[2] ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[3] ?? '/tmp/pg-layout';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9334;
mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/pg-chrome-layout', '--no-first-run', '--hide-scrollbars', 'about:blank']);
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
async function click(selector, text) {
  const p = await evaluate(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const el = ${text ? `els.find(e => e.textContent.includes(${JSON.stringify(text)}))` : 'els[0]'};
    if (!el) return { err: 'not found' };
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    if (!top || !(el === top || el.contains(top))) return { err: 'covered by ' + (top ? top.tagName + '.' + top.className : 'nothing') };
    return { x, y };
  })()`);
  if (p.err) throw new Error(`click ${selector} ${text ?? ''}: ${p.err}`);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await sleep(220);
}
async function shot(name) {
  await sleep(350);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
}
/** 找出文字被裁切的元素（内容比盒子宽、而盒子会裁掉多出来的部分），以及页面横向溢出 */
const clipped = () =>
  evaluate(`(() => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('page scrollWidth ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
    for (const el of document.querySelectorAll('.os *')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || !el.textContent.trim()) continue;
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue;
      if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none') continue;
      if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && (cs.overflowX === 'hidden' || cs.overflowX === 'clip' || el.tagName === 'BUTTON')) {
        if (el.closest('.wallpaper, .spook-layer, .scene-art, .sr-only') || el.classList.contains('sr-only')) continue;
        out.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' «' + el.textContent.trim().slice(0, 40) + '» ' + el.scrollWidth + '>' + el.clientWidth);
      }
    }
    return [...new Set(out)].slice(0, 12);
  })()`);
const report = {};
async function check(name) {
  await shot(name);
  const c = await clipped();
  if (c.length) report[name] = c;
}
async function enterDay(n) {
  await evaluate(`document.querySelectorAll('.day')[${n - 1}].scrollIntoView()`);
  await click('.day', n === 10 ? (await evaluate(`document.querySelectorAll('.day')[9].textContent.slice(0, 6)`)) : undefined).catch(() => {});
}

try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  for (const [locale, w, h, mobile] of [
    ['en', 1440, 900, false],
    ['en', 390, 844, true],
    ['zh', 390, 844, true],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Page.navigate', { url: URL_ });
    await sleep(900);
    await evaluate(`localStorage.clear(); localStorage.setItem('protocol-ghost:settings:v1', JSON.stringify({ locale: '${locale}', reducedMotion: true, sound: false, relaxed: true, unlockAll: true }))`);
    await send('Page.reload');
    await sleep(900);
    const tag = `${locale}-${w}`;
    await check(`${tag}-00-title`);
    for (const [n, panels] of [
      [7, ['hosts']],
      [8, ['wifi', 'portal']],
      [9, ['net', 'proxy']],
      [10, ['final', 'traffic']],
    ]) {
      await evaluate(`(() => { const b = document.querySelectorAll('.day')[${n - 1}]; b.scrollIntoView({ block: 'center' }); })()`);
      const p = await evaluate(`(() => { const r = document.querySelectorAll('.day')[${n - 1}].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
      await sleep(300);
      await click('.skip');
      await click('.hotspot-main');
      await sleep(300);
      // 窄屏上助手默认收起；桌面尺寸先关掉助手气泡，免得挡住截图
      await evaluate(`[...document.querySelectorAll('.assistant button')].pop()?.click()`);
      for (const panel of panels) {
        if (panel === 'hosts' || panel === 'net') {
          await click('.start-btn');
          await click('.start-menu button', panel === 'hosts' ? (locale === 'zh' ? '记事本' : 'Notepad') : locale === 'zh' ? '网络和' : 'Network');
          if (panel === 'hosts') await click('.uac button');
          await check(`${tag}-d${n}-${panel}`);
          await click('.start-menu .row button', locale === 'zh' ? '关闭' : 'Close');
        }
        if (panel === 'wifi') {
          await click('.tray-btn[aria-label="Wi-Fi"]');
          await check(`${tag}-d${n}-wifi`);
          await evaluate(`document.querySelector('.wifi-pop .btn:last-child')?.click()`);
        }
        if (panel === 'portal' || panel === 'proxy' || panel === 'final') {
          await click('.icon', locale === 'zh' ? '浏览器' : 'Browser');
          await click('.bm');
          if (panel === 'final') await click('.room-card button');
          await check(`${tag}-d${n}-${panel}`);
          await click('.task-item');
        }
        if (panel === 'traffic') {
          await click('.icon', locale === 'zh' ? '浏览器' : 'Browser');
          await evaluate(`(() => { const i = document.querySelector('#addr'); i.focus(); i.select(); })()`);
          await send('Input.insertText', { text: '192.168.1.1' });
          for (const type of ['keyDown', 'keyUp'])
            await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
          await sleep(300);
          await click('.router-nav button', locale === 'zh' ? '设备与流量' : 'Devices');
          await click('.router-panel button', locale === 'zh' ? '暂停' : 'Pause');
          await check(`${tag}-d${n}-traffic-notice`);
        }
      }
      await click('.start-btn');
      await click('.start-menu button', locale === 'zh' ? '返回标题' : 'title');
    }
  }
  console.log('clipped:', Object.keys(report).length ? JSON.stringify(report, null, 1) : 'none');
  console.log('problems:', problems.length ? problems : 'none');
  console.log('DONE');
} catch (e) {
  process.exitCode = 1;
  console.error('FAILED', e.message);
  console.log('clipped so far:', JSON.stringify(report, null, 1));
  await shot('zz-failure').catch(() => {});
} finally {
  ws?.close();
  chrome.kill();
}
