# 任务清单：Protocol Ghost

状态：与当前实现同步（2026-11-27）。勾选表示已实现且有对应检查；检查方式写在每项后面。未勾选项保持未完成。
早期计划里的“调查笔记 / 选择原因 / 地址簿上的锁”等任务已按用户决定取消，不再列出。

## M0：工程与静态构建

- [x] 1. Vite + React + TypeScript + Vitest 工程，`BASE_PATH` 构建配置，`build` / `build:ghpages` / `preview` / `typecheck` / `test` / `check:base` 脚本 —— 检查：`npm run build`、`npm run build:ghpages`
- [x] 2. 构建产物路径检查（无写死根路径、无外部资源）—— 检查：`node scripts/check-base.mjs dist /`、`node scripts/check-base.mjs dist-ghpages /protocol-ghost-test/`
- [x] 3. 子路径本地静态服务验证 —— 检查：`dist-ghpages` 放在 `/protocol-ghost-test/` 下用 `python3 -m http.server` 提供，`scripts/shoot.mjs` 十天全部通关，所有请求都在子路径内

## M1：舞台与生活场景

- [x] 4. 标题（选天、星级、设置）、玄关开场（每天 5 句、可跳过）、房间（可点物件）、电脑桌面与任务栏 —— 检查：`shoot.mjs`
- [x] 5. 开始菜单全部可用（设置、日期和时间、起身离开、重来确认、返回标题），Esc 关闭 —— 检查：`shoot.mjs` 用真实鼠标事件逐项点击
- [x] 6. 游戏内时间、妈妈短信、被抓到、轻松模式 —— 检查：`reducer.test.ts`“时间”；`shoot.mjs`“到点被妈妈抓到 / 轻松模式”
- [x] 7. 本地存储：设置与进度（通关、最好星级、手册）带版本号与校验，失败时降级 —— 检查：`shoot.mjs`“刷新后保留进度与星级”；校验逻辑见 `platform/index.ts`

## M2–M4：十天的关卡

- [x] 8. 第一天：家庭 DNS 过滤（含子资源域名、通配放行、关安全套餐的代价）—— 检查：`reducer.test.ts`“第一天”；`shoot.mjs`
- [x] 9. 第二天：TLS 阶段异常（`curl -v`、证书、官方移动版入口；不提供规避工具，不点名实施者）—— 检查：`reducer.test.ts`“第二天”；`shoot.mjs`
- [x] 10. 第三天：QUIC 回退 + 浏览器扩展拦截（开发者工具、三种放行方式）—— 检查：`reducer.test.ts`“第三天”；`shoot.mjs`
- [x] 11. 第四天：家里的无线（`ping` 网关、Wi-Fi 频段、智能家居里的微波炉）—— 检查：`reducer.test.ts`“第四天”；`shoot.mjs`
- [x] 12. 第五天：电脑时钟与证书有效期（证书警告页、“继续前往”无效、同步时间）—— 检查：`reducer.test.ts`“第五天”；`shoot.mjs`
- [x] 13. 第六天：仿冒网站（拼写、证书名字、IP、自动填充；输密码后的改密码流程）—— 检查：`reducer.test.ts`“第六天”；`shoot.mjs`
- [x] 13a. 第七天：hosts 文件残留（`type hosts`、开始菜单记事本、nslookup 与 ping 的对照）—— 检查：`home.test.ts`“第七天”；`shoot.mjs`
- [x] 13b. 第八天：连错 Wi-Fi 与登录页（`ipconfig`、Wi-Fi 列表、路由器后台打不开）—— 检查：`home.test.ts`“第八天”；`shoot.mjs`
- [x] 13c. 第九天：残留的系统代理（开始菜单“网络和 Internet”、网络重置的代价）—— 检查：`home.test.ts`“第九天”；`shoot.mjs`
- [x] 13d. 第十天：带宽被占满（路由器“设备与流量”、游戏优先）—— 检查：`home.test.ts`“第十天”；`shoot.mjs`

## M5：学习与反馈

- [x] 14. 通关复盘（你看到的 / 到底怎么回事 / 学到了 / 本局做法的说明）与三颗星 —— 检查：`reducer.test.ts` 各天星级用例
- [x] 15. 怪谈手册 31 张卡片，只因现象解锁，跨天保留 —— 检查：`reducer.test.ts`“怪谈手册”
- [x] 16. Galgame 式群聊（条件选项、汇报选项；不影响判定）—— 检查：`reducer.test.ts`“群聊与文案”；`shoot.mjs` 第二、三天通过选项拿到线索
- [x] 17. 结局：按总星数三种对白 + 汇总卡 —— 检查：`shoot.mjs`“结局汇总卡”

## M6：表现与可访问性

- [x] 18. 闹鬼层（显形 / 驱散）与工具内静态标记；减少动态效果时不播放动画 —— 检查：`shoot.mjs` 读取 `.haunt-fx`；截图人工查看
- [x] 19. WebAudio 合成音效，用户操作后才启用，可关闭 —— 检查：`sfx-check.mjs` 离线渲染并测量电平、低频占比，已据此调整；**人耳试听未做**（WAV 由脚本生成）
- [x] 20. 中英文完整文案，键集合一致 —— 检查：`reducer.test.ts`“中英文案键一致”、`scripts/check-keys.py`
- [x] 21. 对比度测量：`scripts/contrast.mjs` 计算 31 组主要文字/背景配色，修正后全部 ≥ 4.5:1（结果见 `docs/progress.md`）。只覆盖列出的配色，渐变按最浅处计算
- [ ] 22. 真人键盘与触屏通关各一次；读屏软件抽查 —— 已完成自动部分：`a11y-check.mjs` 只用键盘通关第一天、检查无障碍树与播报（见 `docs/progress.md`）。**真人用 VoiceOver / NVDA 试听未做**

## M6b：评审建议调整（第 12 版）
- [x] 18a. 持续闹鬼（时间决定的暮色、蛛网、探头幽灵）与窗口幽灵 —— 检查：`v12.test.ts`；`shoot.mjs`“浏览器窗口闹鬼”；截图人工查看
- [x] 18b. 小幽按需给方向、卡住时主动询问 —— 检查：`v12.test.ts`“卡住计数”；`shoot.mjs`“小幽按需指方向”
- [x] 18c. 评委模式 —— 检查：`v12.test.ts`；`shoot.mjs`“评委模式显示全部日子”
- [x] 18d. 复盘折叠、妈妈立绘、十只幽灵（第 13 版补齐后四只）、回收站 —— 检查：`render.test.tsx`；截图人工查看
- [x] 18e. 试玩指南 `docs/playtest-guide.md`
- [ ] 18f. 按试玩指南找 3–5 位真人试玩并记录结果
## M7：交付

- [x] 23. GitHub Pages 工作流（最小权限、固定 SHA、构建前测试）—— 2026-11-27 首次运行成功（类型检查、测试、构建、资源路径检查、部署全部通过）
- [x] 24. 部署说明 `docs/deploy.md`、英文 README、演示视频脚本 `docs/demo-script.md`、Kiro 使用记录 `docs/kiro-usage.md`
- [x] 25. Kiro Hook：每轮结束运行类型检查与逻辑测试（`.kiro/hooks/check-on-stop.json`）—— **下次会话启动后才生效，触发情况待记录**
- [x] 26. 填写 LICENSE 里的版权所有者（Sanae，GitHub：iSanae233）
- [x] 27. 推送公开仓库并在 GitHub Pages 实际部署；在线地址上重跑 `shoot.mjs`（中英文）、`layout-check.mjs`、`a11y-check.mjs`，全部通过。GitHub Pages 是唯一正式托管目标
- [ ] 28. 录制约 3 分钟的演示视频并上传
- [ ] 29. 按届时官方规则逐条核对提交要求
