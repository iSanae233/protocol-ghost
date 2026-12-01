// 开发用：在无头 Chrome 里用 OfflineAudioContext 离线渲染游戏的每个音效（调用游戏里同一段合成代码），
// 测量电平、时长、爆音风险和低频占比，并写出 WAV 文件供人耳试听。不进入游戏构建。
// 用法：先启动 `npx vite --port 5199 --strictPort`，再运行 node scripts/sfx-check.mjs [输出目录]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const DEV = 'http://127.0.0.1:5199/';
const OUT = process.argv[2] ?? '/tmp/pg-sfx';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9336;
const RATE = 48000;
mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/pg-chrome-sfx', '--no-first-run', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let id = 0;
const pending = new Map();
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
          }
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

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  return buf;
}
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);

function analyse(s) {
  let peak = 0;
  for (const v of s) peak = Math.max(peak, Math.abs(v));
  const thr = peak * 0.001; // -60 dB below the peak
  let first = s.findIndex((v) => Math.abs(v) > thr);
  let last = s.length - 1;
  while (last > 0 && Math.abs(s[last]) <= thr) last--;
  if (first < 0) first = 0;
  let sum = 0;
  for (let i = first; i <= last; i++) sum += s[i] * s[i];
  const rms = Math.sqrt(sum / Math.max(1, last - first + 1));
  // 爆音风险：相邻样本最大跳变（相对峰值），以及开头/结尾是不是从零开始/归零
  let jump = 0;
  for (let i = 1; i < s.length; i++) jump = Math.max(jump, Math.abs(s[i] - s[i - 1]));
  // 低频占比：一阶低通 250 Hz 后的能量 / 总能量（小音箱通常放不出 250 Hz 以下）
  const a = Math.exp((-2 * Math.PI * 250) / RATE);
  let y = 0;
  let low = 0;
  for (let i = first; i <= last; i++) {
    y = (1 - a) * s[i] + a * y;
    low += y * y;
  }
  return {
    peakDb: db(peak),
    rmsDb: db(rms),
    durMs: ((last - first) / RATE) * 1000,
    endDb: db(Math.abs(s[s.length - 1]) + 1e-12),
    jumpRel: jump / peak,
    lowShare: low / Math.max(1e-12, sum),
  };
}

try {
  await connect();
  await send('Page.enable');
  await send('Page.navigate', { url: DEV });
  await sleep(1500);
  const kinds = ['click', 'error', 'haunt', 'dispel', 'sms', 'chat', 'card', 'ok'];
  const rows = [];
  for (const k of kinds) {
    const data = await evaluate(`(async () => {
      const m = await import('/src/platform/index.ts');
      const ctx = new OfflineAudioContext(1, ${RATE} * 1.4, ${RATE});
      m.playSfxOn(ctx, '${k}');
      const buf = await ctx.startRendering();
      return Array.from(buf.getChannelData(0));
    })()`);
    writeFileSync(`${OUT}/${k}.wav`, wav(data));
    rows.push({ k, ...analyse(data) });
  }
  console.log('音效      峰值dBFS  有效值dBFS  时长ms  结尾dB  相邻样本跳变/峰值  250Hz以下能量');
  console.log('（结尾 dB 很低 = 包络归零，不会在结束时咔哒一声；方波、锯齿波本身有陡沿，跳变 >1 是波形特点，不是爆音）');
  for (const r of rows)
    console.log(
      `${r.k.padEnd(8)} ${r.peakDb.toFixed(1).padStart(8)} ${r.rmsDb.toFixed(1).padStart(10)} ${r.durMs.toFixed(0).padStart(7)} ${r.endDb.toFixed(0).padStart(7)} ${r.jumpRel.toFixed(2).padStart(12)} ${(r.lowShare * 100).toFixed(0).padStart(12)}%`,
    );
  console.log(`WAV 已写到 ${OUT}/`);
} catch (e) {
  process.exitCode = 1;
  console.error('FAILED', e.message);
} finally {
  ws?.close();
  chrome.kill();
}
