// 开发用：计算界面里主要文字/背景配色的 WCAG 对比度。用法：node scripts/contrast.mjs
// 只覆盖下面列出的配色组合；新增配色时请补充到列表里。
const pairs = [
  ['正文 ink / paper', '#2b2333', '#fffaf0'],
  ['次要文字 ink-2 / paper', '#5a5266', '#fffaf0'],
  ['次要文字 ink-2 / 白', '#5a5266', '#ffffff'],
  ['主按钮文字 ink / orange', '#2b2333', '#ff8c1a'],
  ['主按钮悬停 ink / 浅橙', '#2b2333', '#ff9b38'],
  ['蓝按钮 白 / blue', '#ffffff', '#2468c8'],
  ['绿按钮 白 / green', '#ffffff', '#2e7d46'],
  ['紫按钮 白 / purple', '#ffffff', '#6b4fa0'],
  ['红字 red / paper', '#c4372c', '#fffaf0'],
  ['绿字 green / paper', '#2e7d46', '#fffaf0'],
  ['链接 blue / 便签黄', '#2468c8', '#fff17a'],
  ['终端正文 / 终端底', '#e9e4f2', '#1d1a24'],
  ['终端提示 muted / 终端底', '#a59cb8', '#1d1a24'],
  ['终端阶段小结 / 终端底', '#ffd27a', '#1d1a24'],
  ['任务栏白字 / 任务栏', '#ffffff', '#46386b'],
  ['任务栏日期错误 / 任务栏', '#ffb0a8', '#46386b'],
  ['图标标签 ink / 白 82%（近似白）', '#2b2333', '#f4f4f4'],
  ['幽灵痕迹 / paper', '#6f6880', '#fffaf0'],
  ['名字 purple / 白', '#6b4fa0', '#ffffff'],
  ['蓝按钮悬停 白 / 深蓝', '#ffffff', '#1f5cb5'],
  ['绿按钮悬停 白 / 深绿', '#ffffff', '#276b3c'],
  ['紫按钮悬停 白 / 浅紫', '#ffffff', '#7c5fb5'],
  ['网站标题 白 / 天气（最浅处）', '#ffffff', '#2a6fc0'],
  ['网站标题 白 / 活动页（最浅处）', '#ffffff', '#a84f00'],
  ['网站标题 白 / 百科（左侧）', '#ffffff', '#4e3a7a'],
  ['网站标题 白 / 剪辑站（左侧）', '#ffffff', '#c4372c'],
  ['网站标题 白 / 咖啡馆（最浅处）', '#ffffff', '#9a6236'],
  ['网站标题 白 / 训练赛（最浅处）', '#ffffff', '#2e7d46'],
  ['网站标题 白 / 决赛（左侧）', '#ffffff', '#2b2333'],
  ['网站标题 白 / 状态页', '#ffffff', '#2e7d46'],
  ['标题栏文字 ink / 标题栏紫', '#2b2333', '#b7a6d8'],
];
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
let fail = 0;
for (const [name, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= 4.5 ? 'AA' : r >= 3 ? 'AA 大字/粗体' : '不达标';
  if (r < 4.5) fail++;
  console.log(`${r.toFixed(2).padStart(5)}  ${ok.padEnd(10)}  ${name}  ${fg} on ${bg}`);
}
console.log(`低于 4.5:1 的组合：${fail} 个`);
