# Kiro usage / Kiro 使用记录

[English](#english) · [中文记录](#中文记录)

## English

This record describes how Kiro was used to develop Protocol Ghost. It distinguishes configuration, recorded development work and checks whose execution has not been confirmed.

The [narrated gameplay demo](https://youtu.be/Tdn2iskyGYs) is now published, and [gameplay screenshots](screenshots/) are available in the repository. The demo shows the game working and summarizes the Kiro workflow; it is not a recording of a Kiro IDE session. IDE-session screenshots or recordings have not been assembled as separate evidence.

### Steering: consistent constraints and explanations

The [project steering file](../.kiro/steering/project.md) uses `inclusion: always`. It carries the persistent constraints into the development workflow: an adult protagonist, a controlled simulation, static web delivery, and explanations that distinguish observations from conclusions.

These rules affected the scenarios. In Day 2, one connection reset does not identify who caused it, and the game does not present tools for bypassing external interference. Likewise, a different DNS answer alone is not proof of poisoning, and a failed protocol attempt does not mean the final request failed. When the story and win conditions changed, the corresponding steering rules were updated.

### Specs: requirements, design and implementation tasks

The [spec directory](../.kiro/specs/protocol-ghost-mvp/) contains [requirements](../.kiro/specs/protocol-ghost-mvp/requirements.md), [design](../.kiro/specs/protocol-ghost-mvp/design.md) and [tasks](../.kiro/specs/protocol-ghost-mvp/tasks.md).

The project followed a requirements-first workflow. The requirements document records revisions through version 15, covering web delivery, the Halloween direction, the story and in-game clock, interface changes, removal of cause-selection questions, deeper learning content, branching group chat and expansion to ten days.

The documents were revised as the design changed. The design and task list had temporarily fallen behind the implementation and were rewritten on November 27, 2026. Completed tasks were marked only when there was supporting verification; unfinished items remained open. The spec served as the changing implementation baseline.

### Hook: configured checks, automatic execution unconfirmed

The [Stop hook](../.kiro/hooks/check-on-stop.json) was created on November 27, 2026. Its configured command is:

```bash
npx tsc --noEmit && npx vitest --run --reporter=dot
```

It is intended to run after an agent turn, with a 180-second timeout. It only checks the project: no file changes, commits, pushes, deployment, security scanning or watch mode.

The creation tool indicated that the hook would take effect after the next session started. **Its actual automatic activation has not yet been confirmed.** A future execution record should include the real result, including failures.

### Recorded implementation and verification

The development notes record agent work on the engine, ten scenarios, interface, text and tests, followed by TypeScript checking, deterministic tests and production builds.

Browser verification used [scripts/shoot.mjs](../scripts/shoot.mjs) to play through the game with mouse and keyboard events, followed by screenshot inspection. The recorded fixes included:

- A Start menu that closed on `mousedown` before its button could be clicked. An earlier check using `element.click()` had missed this event-order issue.
- Horizontal overflow at phone widths and a room hotspot that did not line up with the artwork.
- A debrief item that shared the `skip` class with the Skip button and inherited its positioning.
- Notifications covering chat choices or the browser toolbar.

Later passes added English/Chinese layout checks, contrast measurements, keyboard and accessibility-tree checks, and offline sound rendering. English review included parallel review of screenshot groups and a comparison of the two languages. Human screen-reader listening and human listening of all sound effects were not performed in those passes; automated checks are not a substitute for them.

These are recorded development results, not a claim that every check was rerun when this document was updated.

### Scope and limits

- No MCP server was configured; the game does not need an external data source.
- Security scans are not automatic. The steering rules require an explicit request before a scan is run; this describes the workflow rather than a complete history of later scans.

## 中文记录

以下保留开发过程记录。游戏截图和配音演示视频现已发布；视频展示实际玩法并概述 Kiro 工作流，不是 Kiro IDE 会话录屏。单独的 IDE 会话截图或录屏尚未整理。Hook 的自动触发仍未确认。

### Steering（`.kiro/steering/project.md`）

- 由项目所有者编写，`inclusion: always`。每轮对话都带着它：成年主角、受控模拟、网络判断边界（单次 reset 不能确认 GFW、DNS 回答不同不等于污染、协议尝试失败不等于最终失败）、纯静态交付、不自动运行安全扫描、据实报告检查结果。
- 实际效果：做第二天时，Steering 里的边界直接决定了设计。第二天不提供任何规避外部干扰的工具；复盘不点名实施者；测试断言复盘文字里不出现“GFW”。
- 用户改变方向时（生活场景与游戏内时间、取消“选择原因”），同步修改了 Steering 里的对应条目。

### Spec（`.kiro/specs/protocol-ghost-mvp/`）

- 按 Requirements-First 流程先写需求，再写设计与任务。
- 需求文档随用户决定迭代到第 15 版，每一版的变化都写在文件里：网页交付、万圣节方向、生活场景与时间、界面重做、取消笔记与原因选择、三天完整关卡、加深教育内容、Galgame 式群聊、扩展到六天、评审建议调整、扩展到十天。
- 设计与任务曾一度落后于实现（还写着已取消的“地址簿上的锁”），2026-11-27 已按当前实现重写；任务清单只勾选有检查依据的项，未做的保持未勾选。

### Hook（`.kiro/hooks/check-on-stop.json`）

- 2026-11-27 用 Kiro 的 hook 工具创建：触发时机 `Stop`（智能体每轮结束），运行 `npx tsc --noEmit && npx vitest --run --reporter=dot`。只做检查，不改文件、不提交、不部署、不做安全扫描、不开 watch。
- 工具提示 hook 在**下一次会话启动后**才生效；截至本记录，尚未观察到它实际触发。触发后请补记一次真实的运行结果（包括失败时的表现）。

### 在会话中由智能体完成并验证的工作

- 编写引擎、十天关卡、界面、文案与测试。
- 每次改动后运行 `npx tsc --noEmit`、`npm test`、`npm run build`。
- 用无头 Chrome 脚本 `scripts/shoot.mjs` 以真实鼠标、键盘事件游玩，并人工查看截图。这样发现并修复了几个只靠单元测试发现不了的问题：
  - 开始菜单点了没反应：mousedown 先关掉了菜单。之前的脚本用 `element.click()`，不会触发 mousedown，所以没测出来。
  - 手机宽度下页面横向溢出。
  - 房间热区与画面错位。
  - 复盘里一条流程与“跳过”按钮共用 `skip` 类名，被绝对定位到了右上角。
  - 通知挡住群聊选项与浏览器工具栏。

- 第 12 版：先让智能体从 Kiroween 评审角度给出评分与建议，再按建议实现。浏览器脚本新增了对评委模式、窗口幽灵和“小幽不被问不给答案”的检查。
- 第 14 版：新增 `scripts/layout-check.mjs`（中英文、桌面与手机截图，检查文字裁切）和 `scripts/contrast.mjs`（对比度），用它们找出并修正了英文冒号、手机图标遮挡、按钮对比度不足等问题。
- 第 15 版：英文逐页检查用了子代理并行：三个子代理各看一批截图，一个子代理对照中英文全文，结果由主会话汇总修改。读屏与音效各写了一个检查脚本（`a11y-check.mjs`、`sfx-check.mjs`）。真人读屏试听和人耳试听没有做。

### 补充说明

- 没有配置 MCP 服务器：这个项目不需要外部数据源。
- 不自动运行安全扫描：按 Steering 约定，扫描仅在项目所有者明确要求时进行；此项描述工作流，不作为后续扫描历史的结论。
