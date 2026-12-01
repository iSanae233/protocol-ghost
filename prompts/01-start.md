# 首次启动：在 Kiro 的 Feature Spec / Requirements-First 中使用

我要用 Kiro IDE 开发 Protocol Ghost，参加 Kiroween 的 Costume Contest。

请先读取：
- `.kiro/steering/project.md`
- `docs/project-brief.md`
- `docs/web-delivery.md`
- `docs/halloween-direction.md`
- `docs/acceptance.md`
- 当前目录实际文件与适用的项目指令。

当前目录是交接文档，不能假设应用已存在、依赖已安装或任何测试已通过。

请使用 Feature Spec 的 Requirements-First 工作流，为 `protocol-ghost-mvp` 建立正式规格。本轮完成需求阶段，暂不编写应用代码。沿用 Kiro 原生规格位置和结构；若工具无法创建原生 Spec，明确说明后再给出可导入的文件内容，不要声称原生流程已经执行。

需求必须保留：
1. 成年主角访问普通游戏百科／活动网站；家庭安全策略与外部网络干扰分开。
2. 首版为受控模拟解谜游戏，三个章节：家庭 DNS、TLS 阶段异常、QUIC 恢复与客户端拦截综合关。
3. 观察→证据→假设→实验→复测→复盘的可玩循环。
4. 主题视觉服务玩法；键盘操作、减少动态效果、清晰阅读和发布前英文版本。
5. 单次 reset、不同 DNS IP、一次 QUIC 失败均不得越界推出最终故障或实施者。
6. 实网日志导入、主动探测与其他天数关卡放入后续列表。
7. 交付为打开链接即可玩的纯静态网页，兼容 Cloudflare Pages 根路径与 GitHub Pages 仓库子路径；运行时无后端或在线模型服务。参考 IP, PLEASE 的游戏舞台感，具体素材和视觉原创。

将需求写为可验收行为，映射 `docs/acceptance.md`。检查矛盾、遗漏、不可验证表述与可能膨胀的范围；若当前版本有 Analyze Requirements，可用它补充检查并报告实际结果。

区分已确定要求、建议与待决定事项。仅对真正阻塞需求的问题集中提问，其他常规选择给出合理默认。输出：需求摘要、需求文件位置、范围排除项、待决定事项，以及进入 design 时应检查的内容。

后续 design 应提出最小技术方案及理由，再将 tasks 拆成可验收的纵向里程碑。首关完整可玩优先，不要先生成所有界面的空壳。将生产静态构建、根路径／子路径加载及部署说明列入任务，实际发布按我的后续指令推进。
