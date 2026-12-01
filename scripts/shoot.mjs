// 开发用：用无头 Chrome 以真实鼠标/键盘事件游玩并截图。不进入游戏构建。
// 鼠标点击通过 DevTools 协议的 Input.dispatchMouseEvent 发出（会触发 mousedown/mouseup/click），
// 并检查点击位置最上层的元素就是目标，避免“被遮住也能点”的假阳性。
// 用法：node scripts/shoot.mjs [url] [输出目录]
// 英文界面：PG_LOCALE=en node scripts/shoot.mjs …（脚本里的中文界面文字会通过 scripts/i18n-map.mjs 换成英文）
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { checkPartial, selToEn, toEn } from './i18n-map.mjs';
const EN = process.env.PG_LOCALE === 'en';
const L = (s) => (EN && typeof s === 'string' ? toEn(s) : s);
const LS = (s) => (EN ? selToEn(s) : s);
if (EN && checkPartial().length) throw new Error(checkPartial().join('\n'));

const URL_ = process.argv[2] ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[3] ?? '/tmp/pg-shots';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9333;
mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=/tmp/pg-chrome-profile',
  '--no-first-run',
  '--hide-scrollbars',
  'about:blank',
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
let id = 0;
const pending = new Map();
const requests = [];
const problems = [];
function send(method, params = {}) {
  return new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}

async function connect() {
  for (let k = 0; k < 50; k++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r));
        ws.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.id && pending.has(m.id)) {
            const p = pending.get(m.id);
            pending.delete(m.id);
            m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
          } else if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
          else if (m.method === 'Runtime.exceptionThrown')
            problems.push('EXCEPTION ' + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
          else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
            problems.push('CONSOLE ' + JSON.stringify(m.params.args).slice(0, 300));
          else if (m.method === 'Page.javascriptDialogOpening') problems.push('DIALOG ' + m.params.message);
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
  if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
};

/** 找到目标元素，滚到视野内，返回中心坐标；同时确认该点最上层就是它（或它的子元素）。 */
async function locate(selector, text) {
  selector = LS(selector);
  text = L(text);
  return evaluate(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const el = ${text ? `els.find(e => e.textContent.includes(${JSON.stringify(text)}))` : 'els[0]'};
    if (!el) return { err: 'not found' };
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    if (!top || !(el === top || el.contains(top))) return { err: 'covered by ' + (top ? top.tagName + '.' + top.className : 'nothing') };
    if (el.disabled) return { err: 'disabled' };
    return { x, y };
  })()`);
}

async function click(selector, text) {
  const p = await locate(selector, text);
  if (p.err) throw new Error(`click ${selector} ${text ?? ''}: ${p.err}`);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await sleep(220);
}

/** 点击输入框，清空，用键盘输入，按回车。 */
async function type(selector, value) {
  await click(selector);
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`);
  await send('Input.insertText', { text: value });
  for (const type of ['keyDown', 'keyUp'])
    await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
  await sleep(250);
}

async function shot(name) {
  await sleep(400);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log('shot', name);
}

async function viewport(w, h, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
}

const text = () => evaluate('document.body.innerText');
const expectText = async (s, label) => {
  s = L(s);
  const b = await text();
  if (!b.includes(s)) throw new Error(`${label}: 页面上没有「${s}」`);
  console.log('ok', label);
};

/** 点“重启路由器”；上一次的系统通知如果挡住了按钮，先像玩家一样点“知道了” */
async function reboot() {
  const p = await locate('.router-panel button', '重启');
  if (p.err) throw new Error('重启按钮被遮挡：' + p.err);
  await click('.router-panel button', '重启');
}
let roomN = 0;
async function skipDoorToDesktop() {
  await click('.skip');
  await shot(`room-${String(++roomN).padStart(2, '0')}`);
  await click('.hotspot-main');
}

try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await viewport(1440, 900);
  await send('Page.navigate', { url: URL_ });
  await sleep(1200);
  await evaluate('localStorage.clear()');
  await send('Page.reload');
  await sleep(1200);
  await click('summary');
  await click('.seg button', '中文');
  await shot('00-title');
  /* ---------- 评委模式：没玩过也能直接选任意一天 ---------- */
  await click('.switch', '评委模式');
  await expectText('第 6 天', '评委模式显示全部日子');
  if (await evaluate(`document.querySelectorAll('.day:disabled').length`)) throw new Error('评委模式下仍有锁住的日子');
  await shot('00b-judge-mode');
  await click('.switch', '评委模式');
  await click('button', '开始游戏');
  await shot('01-door');
  await skipDoorToDesktop();

  /* ---------- 开始菜单：每一项都要真的能用 ---------- */
  await click('.start-btn');
  await shot('02-start-menu');
  await click('.start-menu button', '设置');
  await expectText('减少动态效果', '开始菜单 → 设置');
  await shot('03-start-settings');
  await click('.start-menu button', '返回');
  await click('.start-menu button', '重来这一天');
  await expectText('确定重来', '开始菜单 → 重来（确认）');
  await click('.start-menu button', '确定重来');
  await click('.start-btn');
  await click('.start-menu button', '起身离开电脑');
  await expectText('坐到电脑前', '开始菜单 → 起身离开电脑');
  await click('.hotspot-main');
  await click('.start-btn');
  await click('.start-menu button', '返回标题');
  await expectText('开始游戏', '开始菜单 → 返回标题');
  await click('button', '开始游戏');
  await skipDoorToDesktop();

  /* ---------- 第一天 ---------- */
  await click('.bin-icon');
  await expectText('去年的万圣节照片', '回收站里的怪谈文件');
  await shot('09-bin');
  await click('.bin-pop button', '关闭');
  await click('.icon', '浏览器');
  await click('.bm', '游戏百科');
  if (!(await evaluate(`Boolean(document.querySelector('.win-browser.haunted .win-ghost'))`))) throw new Error('看到故障后浏览器窗口没有幽灵');
  console.log('ok 浏览器窗口闹鬼');
  if (!(await evaluate(`Boolean(document.querySelector('.assistant'))`))) await click('.tray-btn[title="管家小幽"]');
  if (await evaluate(`document.body.innerText.includes(${JSON.stringify(L('接下来：'))})`)) throw new Error('小幽没被问就给出了下一步');
  await click('.assistant button', '指个方向');
  await expectText('接下来：', '小幽按需指方向');
  await shot('10a-d1-direction');
  await click('.assistant button', '关闭');
  console.log('haunt at click:', await evaluate(`Boolean(document.querySelector('.haunt-fx'))`));
  await shot('10-d1-error');
  console.log('haunt effect:', await evaluate(`JSON.stringify({fx: Boolean(document.querySelector('.haunt-fx')), reduced: document.documentElement.classList.contains('reduced'), mq: matchMedia('(prefers-reduced-motion: reduce)').matches})`));
  await click('.sticky-link');
  await click('.router-nav button', '拦截记录');
  await shot('11-d1-log');
  await click('.router-nav button', '放行名单');
  await type('#allow-input', 'gamewiki.test');
  await click('.bm', '游戏百科');
  await expectText('出装数据加载失败', '第一天：只放行主域名时页面只出来一半');
  await click('.browser-bar button[title="开发者工具"]');
  await shot('12a-d1-partial');
  await click('.sticky-link');
  await click('.router-nav button', '拦截记录');
  await expectText('img.gamewiki.test', '拦截记录里出现图片域名');
  await click('.router-nav button', '放行名单');
  await type('#allow-input', 'img.gamewiki.test');
  await click('.bm', '游戏百科');
  await expectText('百科打开了', '第一天通关');
  await shot('12-d1-debrief');
  await click('.deb-more summary');
  await shot('12-d1-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');

  /* ---------- 第二天 ---------- */
  await expectText('第二天', '进入第二天');
  await shot('20-d2-door');
  await skipDoorToDesktop();
  await click('.icon', '浏览器');
  await click('.bm', '南瓜社区');
  await shot('21-d2-reset');
  await click('.addr-lock');
  await expectText('拿不到', '第二天：主站拿不到证书');
  await click('.addr-lock');
  await click('.icon', '命令提示符');
  await type('#term-input', 'ipconfig /flushdns');
  await type('#term-input', 'curl -v community.test');
  await type('#term-input', 'curl -v m.community.test');
  await shot('22-d2-curl');
  await click('.icon', '南瓜开黑队');
  await click('.choice-btn', '社区打不开');
  await click('.choice-btn', '你手机上用的什么网址');
  await shot('23-d2-chat');
  await click('.msg-link', 'm.community.test');
  await click('.login button', '登录');
  await expectText('报名成功', '第二天通关');
  await shot('24-d2-debrief');
  await click('.deb-more summary');
  await shot('24-d2-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');

  /* ---------- 第三天 ---------- */
  await expectText('第三天', '进入第三天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'event.test');
  await click('.room-card button', '加入房间');
  await click('.icon', '南瓜开黑队');
  await click('.choice-btn', '点了，没反应');
  await shot('29-d3-chat');
  await click('.choice-btn', '小幽昨晚装的');
  await expectText('右上角', '第三天：同学提示看浏览器右上角的图标');
  await click('.task-item', '浏览器');
  await click('.browser-bar button[title="开发者工具"]');
  await shot('30-d3-devtools');
  await click('.dev-tabs button', '控制台');
  await shot('31-d3-console');
  // 先试红鲱鱼：关 QUIC，刷新，按钮依旧无效
  await click('.browser-bar button[title="菜单"]');
  await click('.menu-pop .switch');
  await shot('32-d3-quic-menu');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '加入房间');
  await expectText('joinRoom is not defined', '只关 QUIC 不能修好按钮');
  await click('.browser-bar button[title="幽灵护盾"]');
  await shot('33-d3-extension');
  await click('.ext-pop button', '只允许这个脚本');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '加入房间');
  await expectText('进房间了', '第三天通关');
  await shot('34-d3-debrief');
  await click('.deb-more summary');
  await shot('34-d3-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '继续逛逛');
  await click('.icon', '怪谈手册');
  await shot('35-handbook');
  await click('.book-item', '最小改动原则');
  await expectText('别急着下结论', '手册卡片可阅读');
  await shot('36-handbook-card');
  await click('.start-btn');
  await click('.start-menu button', '查看复盘');
  console.log('flow0', await evaluate(`(() => { const e = document.querySelector('.flow li'); const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return JSON.stringify({cls: e.className, pos: cs.position, top: r.top, left: r.left, w: r.width, parent: e.parentElement.className, html: e.outerHTML.slice(0,120)}); })()`));
  await click('.win-foot button', '下一天');

  /* ---------- 第四天：语音一直断 ---------- */
  await expectText('第四天', '进入第四天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'voice.event.test');
  await click('.room-card button', '开始团战');
  await expectText('通话质量：差', '第四天：语音断断续续');
  await click('.icon', '命令提示符');
  await click('.chip-btn', 'ping voice.event.test');
  await click('.chip-btn', 'ping 192.168.1.1');
  await shot('44-d4-ping');
  await click('.tray-btn[title="Wi-Fi"]');
  await shot('45-d4-wifi');
  await click('.wifi-net button', '连接');
  await click('.task-item', '浏览器');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '开始团战');
  await expectText('团战开始了', '第四天通关');
  await shot('46-d4-debrief');
  await click('.deb-more summary');
  await shot('46-d4-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');

  /* ---------- 第五天：所有网站都不安全 ---------- */
  await expectText('第五天', '进入第五天');
  await skipDoorToDesktop();
  await click('.icon', '浏览器');
  await click('.bm', '组队大厅');
  await expectText('不是私密连接', '第五天：证书日期错误');
  await click('.cert-err button', '高级');
  await shot('47-d5-cert');
  await click('.addr-lock');
  await expectText('2009/01/01', '第五天：证书详情里能看到电脑日期');
  await shot('48-d5-certpop');
  await click('.addr-lock');
  await click('.start-btn');
  await click('.start-menu button', '日期和时间');
  await shot('49-d5-time');
  await click('.start-menu button', '立即同步时间');
  await click('.start-menu button', '返回');
  await click('.start-btn');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '签到');
  await expectText('签到成功', '第五天通关');
  await shot('50-d5-debrief');
  await click('.deb-more summary');
  await shot('50-d5-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');

  /* ---------- 第六天：穿着官方外衣的网站 ---------- */
  await expectText('第六天', '进入第六天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await shot('51-d6-chat');
  await click('.msg-link', 'm.cornmunity.test');
  await expectText('没有为这个网站保存密码', '第六天：仿冒网站不自动填密码');
  await click('.addr-lock');
  await expectText('Free Pumpkin CA', '第六天：仿冒网站的证书');
  await shot('52-d6-fake');
  await click('.addr-lock');
  await click('.bm', '南瓜社区（移动版）');
  await click('.skin-card button', '领取皮肤');
  await expectText('皮肤到手', '第六天通关');
  await shot('53-d6-debrief');
  await click('.deb-more summary');
  await shot('53-d6-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');
  /* ---------- 第七天：百科又打不开了（hosts） ---------- */
  await expectText('第七天', '进入第七天');
  await skipDoorToDesktop();
  await click('.icon', '浏览器');
  await click('.bm', '游戏百科');
  await expectText('拒绝了我们的连接请求', '第七天：连接被拒绝');
  await click('.icon', '命令提示符');
  await click('.chip-btn', 'nslookup gamewiki.test');
  await click('.chip-btn', 'ping gamewiki.test');
  await expectText('Reply from 127.0.0.1', '第七天：ping 去了 127.0.0.1');
  await shot('60-d7-ping');
  await click('.start-btn');
  await click('.start-menu button', '记事本（hosts）');
  await expectText('FocusPumpkin', '第七天：hosts 里有专注软件留下的行');
  await shot('61-d7-hosts');
  if (await evaluate(`Boolean(document.querySelector('.hosts-list li button'))`)) throw new Error('没确认管理员权限就能删 hosts');
  await click('.uac button', '以管理员身份编辑');
  await click('.hosts-list li button', '删除这一行');
  await expectText('化成了一缕烟', '第七天：删掉的行留下幽灵痕迹');
  await click('.start-menu button', '关闭');
  await click('.task-item', '浏览器');
  await click('.browser-bar button[title="重新加载"]');
  await expectText('百科打开了', '第七天通关');
  await shot('62-d7-debrief');
  await click('.deb-more summary');
  await shot('62-d7-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');
  /* ---------- 第八天：连上了，但不是自己家 ---------- */
  await expectText('第八天', '进入第八天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'voice.event.test');
  await expectText('欢迎使用免费 Wi-Fi', '第八天：跳到咖啡馆登录页');
  await shot('63-d8-portal');
  await click('.icon', '命令提示符');
  await click('.chip-btn', 'ipconfig');
  await expectText('10.10.0.1', '第八天：网关不是家里的路由器');
  await click('.tray-btn[title="Wi-Fi"]');
  await expectText('PumpkinCafe_Free', '第八天：Wi-Fi 列表里连着咖啡馆');
  await shot('64-d8-wifi');
  await click('.wifi-net button', '连接');
  await click('.task-item', '浏览器');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '开始训练赛');
  await expectText('训练赛开始了', '第八天通关');
  await shot('65-d8-debrief');
  await click('.deb-more summary');
  await shot('65-d8-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');
  /* ---------- 第九天：只有浏览器上不了网 ---------- */
  await expectText('第九天', '进入第九天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'clips.test');
  await expectText('代理服务器出现问题', '第九天：浏览器连不上代理');
  await click('.icon', '命令提示符');
  await click('.chip-btn', 'ping clips.test');
  await expectText('Lost = 0', '第九天：命令行能通');
  await click('.start-btn');
  await click('.start-menu button', '网络和 Internet');
  await expectText('PumpkinSniffer', '第九天：系统代理是抓包工具设的');
  await shot('66-d9-proxy');
  await click('.net-pop .switch', '使用代理服务器');
  await click('.start-menu button', '关闭');
  await click('.task-item', '浏览器');
  await click('.browser-bar button[title="重新加载"]');
  await click('.room-card button', '点赞');
  await expectText('点赞成功', '第九天通关');
  await shot('67-d9-debrief');
  await click('.deb-more summary');
  await shot('67-d9-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '下一天');
  /* ---------- 第十天：决赛卡成幻灯片 ---------- */
  await expectText('第十天', '进入第十天');
  await skipDoorToDesktop();
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'voice.event.test');
  await click('.room-card button', '开始决赛');
  await expectText('延迟 780ms', '第十天：延迟很高');
  await click('.icon', '命令提示符');
  await click('.chip-btn', 'ping voice.event.test');
  await type('#term-input', 'ping 192.168.1.1');
  await expectText('time=2ms', '第十天：ping 路由器很快');
  await shot('68-d10-ping');
  await click('.task-item', '浏览器');
  await type('#addr', '192.168.1.1');
  await click('.router-nav button', '设备与流量');
  await expectText('80 GB', '第十天：电视在下载');
  await shot('69-d10-traffic');
  await click('.router-panel button', '暂停客厅电视的下载');
  await click('.icon', '南瓜开黑队');
  await click('.msg-link', 'voice.event.test');
  await click('.room-card button', '开始决赛');
  await expectText('决赛开始了', '第十天通关');
  await shot('70-d10-debrief');
  await click('.deb-more summary');
  await shot('70-d10-debrief-more');
  await click('.deb-more summary');
  await click('.win-foot button', '看结局');
  for (let i = 0; i < 5; i++) await click('.dialogue button', '继续');
  await expectText('总星数', '结局汇总卡');
  await shot('40-ending');
  await click('.dialogue button', '返回标题');
  await shot('41-title-days');

  /* ---------- 被妈妈抓到，然后用轻松模式重来 ---------- */
  await click('.day', '第 1 天');
  await skipDoorToDesktop();
  await click('.sticky-link');
  for (let i = 0; i < 8; i++) {
    const caught = await evaluate(`document.body.innerText.includes(${JSON.stringify(L('再来一次'))})`);
    if (caught) break;
    await reboot();
  }
  await click('.skip, .dialogue button', '跳过').catch(() => {});
  await expectText('再来一次', '到点被妈妈抓到');
  await shot('42-caught');
  await click('.dialogue button', '打开轻松模式再来');
  await expectText('轻松模式', '轻松模式重来');
  await click('.sticky-link');
  for (let i = 0; i < 9; i++) await reboot();
  await expectText('轻松模式', '轻松模式下超时也不会被抓到');
  await shot('43-relaxed');
  await click('.start-btn');
  await click('.start-menu button', '返回标题');

  /* ---------- 刷新后进度还在 ---------- */
  await send('Page.reload');
  await sleep(1200);
  await expectText('★', '刷新后保留进度与星级');

  /* ---------- 手机尺寸 ---------- */
  await viewport(390, 844, true);
  await click('.day', '第 10 天');
  await skipDoorToDesktop();
  await click('.start-btn');
  await shot('50-mobile-start');
  await click('.start-menu button', '设置');
  await shot('51-mobile-settings');
  console.log(
    'mobile width',
    await evaluate('JSON.stringify({iw: innerWidth, sw: document.documentElement.scrollWidth})'),
  );

  const foreign = requests.filter((u) => !u.startsWith(new URL(URL_).origin) && !u.startsWith('data:'));
  console.log('requests:', requests.length, 'non-same-origin:', foreign);
  console.log('problems:', problems.length ? problems : 'none');
  if (foreign.length || problems.length) throw new Error('Unexpected network requests or browser errors');
  console.log('ALL PASSED');
} catch (e) {
  process.exitCode = 1;
  console.error('FAILED', e.message);
  console.log('problems:', problems);
  await shot('zz-failure').catch(() => {});
} finally {
  ws?.close();
  chrome.kill();
}
