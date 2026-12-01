// 开发用：把浏览器脚本里的中文界面文字换成英文界面里对应的文字，让同一条真实点击路径可以在英文界面里再走一遍。
// 规则：先找中文文案里“完全等于”这段文字的键；找不到时用下面的手工对照（用于只匹配文案一部分的地方）。
import { readFileSync } from 'node:fs';

const parse = (file) => {
  const src = readFileSync(new URL(`../src/locales/${file}`, import.meta.url), 'utf8');
  const out = new Map();
  for (const m of src.matchAll(/^  '([^']+)': (".*"|'.*'),$/gm)) {
    const raw = m[2];
    const v = raw.startsWith('"') ? JSON.parse(raw) : raw.slice(1, -1).replace(/\\'/g, "'");
    out.set(m[1], v);
  }
  return out;
};
const zh = parse('zh.ts');
const en = parse('en.ts');

/** 只出现在一段长文案里的片段（左边中文，右边英文界面里对应的片段） */
const PARTIAL = {
  '中文': 'English',
  '不是私密连接': 'Your connection is not private',
  '出装数据加载失败': 'Build data failed to load',
  '拦截记录': 'Block log',
  '放行名单': 'Allow list',
  '别急着下结论': "Don't jump to conclusions",
  '确定重来': 'Restart',
  '坐到电脑前': 'Sit at the computer',
  '右上角': 'top right',
  '小幽昨晚装的': 'Boo installed',
  '你手机上用的什么网址': 'on your phone',
  '社区打不开': "community won't open",
  '点了，没反应': 'nothing happens',
  '拿不到': 'no certificate for',
  '通话质量：差': 'Call quality: poor',
  '延迟 780ms': 'Latency 780 ms',
  '拒绝了我们的连接请求': 'refused to connect',
  '代理服务器出现问题': 'something wrong with the proxy server',
  '欢迎使用免费 Wi-Fi': 'Welcome to free Wi-Fi',
  '没有为这个网站保存密码': 'no saved password for this site',
  '化成了一缕烟': 'wisp of smoke',
  '去年的万圣节照片': 'last_halloween_photo',
  '接下来：': 'Next:',
  '总星数': 'Total stars',
  '最小改动原则': 'smallest change',
  '记事本（hosts）': 'Notepad (hosts)',
  '网络和 Internet': 'Network & Internet',
  '设备与流量': 'Devices & traffic',
  '暂停客厅电视的下载': "Pause the living-room TV's download",
  '指个方向': 'Point me somewhere',
  '评委模式': 'Unlock all days',
  '使用代理服务器': 'Use a proxy server',
  '以管理员身份编辑': 'Edit as administrator',
  '删除这一行': 'Delete this line',
  '日期和时间': 'Date & time',
  '立即同步时间': 'Sync now',
  '打开轻松模式再来': 'relaxed mode',
  '起身离开电脑': 'Get up',
  '重来这一天': 'Restart day',
  '再来一次': 'Try again',
  '轻松模式': 'Relaxed mode',
  '团战开始了': 'fight is on',
  '训练赛开始了': 'practice match is on',
  '决赛开始了': 'final has started',
  '百科打开了': 'wiki opens',
  '报名成功': 'Registered',
  '进房间了': "You're in the room",
  '签到成功': 'Checked in',
  '皮肤到手': 'Skin acquired',
  '点赞成功': 'Liked!',
  '查看复盘': 'debrief',
  '看结局': 'ending',
  '下一天': 'Next day',
  '继续逛逛': 'Keep browsing',
  '返回标题': 'title',
  '开始游戏': 'Start',
  '减少动态效果': 'Reduce motion',
  '领取皮肤': 'Claim',
  '签到': 'Check in',
  '高级': 'Advanced',
  '重启': 'Reboot',
  '连接': 'Connect',
  '登录': 'Sign in',
  '加入房间': 'Join room',
  '只允许这个脚本': 'Allow only this script',
  '开始团战': 'Start team fight',
  '开始训练赛': 'Start practice match',
  '开始决赛': 'Start the final',
  '点赞': 'Like',
  '控制台': 'Console',
};

const cache = new Map();
export function toEn(s) {
  if (!/[\u4e00-\u9fa5]/.test(s)) return s;
  if (cache.has(s)) return cache.get(s);
  let v;
  const k = [...zh].filter(([, z]) => z === s).map(([x]) => x).find((x) => en.has(x));
  if (k) v = en.get(k);
  if (v === undefined) v = PARTIAL[s];
  if (v === undefined) {
    // 第 N 天 / 第N天 这类日子名称
    const day = s.match(/^第 ?(\d+) ?天$/);
    if (day) v = `Day ${day[1]}`;
    const word = { 第二天: 'Day two', 第三天: 'Day three', 第四天: 'Day four', 第五天: 'Day five', 第六天: 'Day six', 第七天: 'Day seven', 第八天: 'Day eight', 第九天: 'Day nine', 第十天: 'Day ten' }[s];
    if (word) v = word;
  }
  if (v === undefined) throw new Error(`没有英文对照：「${s}」`);
  cache.set(s, v);
  return v;
}
/** 选择器里 title="中文" 的部分也换掉 */
export const selToEn = (sel) => sel.replace(/title="([^"]+)"/g, (_m, t) => `title="${toEn(t)}"`);

/** 自检：手工对照的两边都要真的出现在文案里 */
export function checkPartial() {
  const bad = [];
  const zv = [...zh.values()];
  const ev = [...en.values()];
  for (const [z, e] of Object.entries(PARTIAL)) {
    const exact = [...zh].some(([, x]) => x === z);
    if (exact || z === '中文') continue;
    if (!zv.some((x) => x.includes(z))) bad.push(`zh 里没有「${z}」`);
    if (!ev.some((x) => x.includes(e))) bad.push(`en 里没有「${e}」（对应「${z}」）`);
  }
  return bad;
}
