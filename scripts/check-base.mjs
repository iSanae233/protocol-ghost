// 检查构建产物中是否残留写死的根路径引用。用法：node scripts/check-base.mjs [目录] [期望 base]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'dist';
const base = process.argv[3] ?? '/';
const bad = [];

function walk(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|css|js)$/.test(name)) scan(p);
  }
}

function scan(file) {
  const text = readFileSync(file, 'utf8');
  // 允许以 base 开头的引用；base 为 "/" 时，根路径引用本身合法，只检查协议相对或外部域名。
  const patterns = [/(?:src|href)="(\/[^"]*)"/g, /url\((\/[^)]*)\)/g];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      const ref = m[1];
      if (ref.startsWith('//')) bad.push(`${file}: 协议相对引用 ${ref}`);
      else if (base !== '/' && !ref.startsWith(base)) bad.push(`${file}: 未带 base 的引用 ${ref}`);
    }
  }
  // 分享卡片（og:/twitter:）里的地址只给社交平台抓取，页面本身不会加载
  const loaded = text.replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>/g, '');
  for (const m of loaded.matchAll(/https?:\/\/[^\s"'`)<>]+/g)) {
    const u = m[0];
    // 命名空间与文档链接不会被请求；只报告可能被加载的外部资源。
    // 游戏里显示的虚构网址使用保留域名 .test（永远不会解析到真实网络），它们只是文字，不是资源。
    if (/^https?:\/\/[^/]+\.test\//.test(u)) continue;
    if (/\.(js|css|woff2?|png|svg|mp3|ogg)(\?|$)/.test(u)) bad.push(`${file}: 外部资源 ${u}`);
  }
}

walk(dir);
if (bad.length) {
  console.error(`发现 ${bad.length} 个问题：\n` + bad.join('\n'));
  process.exit(1);
}
console.log(`check:base 通过（目录 ${dir}，base ${base}）`);
