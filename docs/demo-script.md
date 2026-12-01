# 演示视频脚本（约 3 分钟，十天版）

用途：录制 Kiroween 提交用的演示视频。游戏切到 English，配英文旁白或英文字幕。

十天不可能每天都完整演示。第 1 天完整演示一遍，用来讲清“真正修好才算通关、原因在复盘揭晓”。其余九天按两两对照剪成快切，每天只留现象、关键证据、修好三个画面。

## 录制前准备

- 用一个新的浏览器配置，在标题页打开设置：
  - 语言选 **English**；
  - 打开 **Unlock all days (for judges)**，就能直接进入任意一天；
  - 打开 **Relaxed mode**，录制时不必赶时间；
  - 保持音效开启。
- 显形和驱散动画只在“第一次看到现象”和“刚通关”时出现，录之前不要在同一天里提前触发。
- **结局要单独录。** 结局汇总卡显示十天的最好星级，需要用一个真的把十天都玩过的浏览器配置来录，否则会显示很多空星。
- 每一天可以分开录，最后再剪辑。

## 分镜

| 时间 | 画面 | 旁白（英文） |
| --- | --- | --- |
| 0:00–0:10 | 标题页：标题抖动、幽灵飘动；镜头扫过十天列表 | Protocol Ghost is a haunted-home network puzzle. Ten days, ten network ghosts, and Mom is coming home. |
| 0:10–0:22 | 第 1 天玄关：妈妈出门挥手（点两句后跳过）→ 房间 → 坐到电脑前 | Every day Mom says "study hard". Your friends are already online. You sit down at a retro desktop. |
| 0:22–0:58 | **第 1 天完整演示**：百科报 NXDOMAIN，屏幕闪烁、标题栏出现幽灵 → 便签打开路由器后台 → 拦截记录里伸出的幽灵手 → 放行 gamewiki.test → 页面只出来一半 → 开发者工具里图片域名失败 → 再放行 img.gamewiki.test → 驱散动画 → 复盘：三颗星、一句话结论，展开详情 | You win by actually fixing it, not by picking an answer. Then the debrief tells you what really happened, and whether your fix was precise and based on evidence. |
| 0:58–1:18 | **第 2、3 天**：社区“连接已重置” → `curl -v` 里的剪刀幽灵 → 群聊选项问小林 → 官方移动版登录成功。第 3 天：按钮没反应、按钮上结了蛛网 → 开发者工具：QUIC 失败但已回退，join.js 是 BLOCKED_BY_CLIENT → 扩展“Allow only this script” | Day two: find where the connection breaks, and learn that one reset can't tell you who did it. Day three: two problems at once, one harmless and one real. |
| 1:18–1:40 | **第 4 天对照第 10 天**：第 4 天 ping 网关就丢包 → 切到 5GHz。第 10 天决赛房间延迟 780 ms → ping 网关 2 ms、ping 服务器很慢但不丢包 → 路由器“Devices & traffic”里电视在下 80 GB → 暂停下载，开始决赛 | Same symptom, different ghost. Lost packets near home on day four; a jammed connection on day ten. Ping the gateway first. |
| 1:40–2:00 | **第 1 天对照第 7 天**：第 7 天百科又打不开，这次是“refused” → nslookup 查到真地址，ping 却去了 127.0.0.1 → 开始菜单 Notepad (hosts)，管理员确认 → 只删 FocusPumpkin 那一行，删掉的行化成一缕烟；妈妈打印机那一行留着 | The wiki is down again, but the router isn't involved this time. A focus app left lines in the hosts file. Delete only those. |
| 2:00–2:22 | **第 8、9 天**：所有网站跳到咖啡馆登录页 → `ipconfig` 网关 10.10.0.1 → Wi-Fi 列表连的是 PumpkinCafe_Free → 连回 GhostLink。第 9 天浏览器报代理错误，命令行 ping 却正常 → Network & Internet 里残留的 127.0.0.1:8888，设置者“进程已不存在” → 关掉代理 | Full Wi-Fi bars don't tell you whose network it is. And when the command line works but the browser doesn't, look at the route the browser takes. |
| 2:22–2:40 | **第 5、6 天**：所有网站“不是私密连接” → 证书生效日期对比电脑的 2009 年 → 同步时间。第 6 天群里“福利官”的链接 → 仿冒网站不自动填密码 → 证书签给 m.cornmunity.test → 用书签去真社区领皮肤 | A wrong clock breaks every certificate, so don't click "Proceed". And a padlock only means the connection is encrypted, not that the site is who it claims to be. |
| 2:40–2:50 | 怪谈手册翻两三张卡；结局：傍晚妈妈提着糖回家，鞋柜上坐着十只幽灵，汇总卡 30 星 | Thirty-one handbook cards, each ending with a "don't jump to conclusions" note. Ten ghosts, all found. |
| 2:50–3:00 | 切到 Kiro：`.kiro/specs`（需求文档的版本记录）、steering、hook；终端里跑 `npm test` 与 `shoot.mjs` | Built in Kiro with a living spec, steering rules and a test hook. Everything is simulated: no real network is touched. |

## 可选镜头（时间有余时加）

- **随时间加深的怪谈氛围**：在任意一天连续做几次没用的操作（比如重启路由器），让时间过去一大半。桌面会变暗、屋角长出蛛网、屏幕边有幽灵探头。这个效果只跟时间有关。
- **管家小幽按需提示**：卡住后小幽主动询问，点 “Point the way” 才出现下一步。
- **回收站里的怪谈文件**。

## 录制提示

- 第 10 天和第 4 天用的是同一个语音房间网址，但外观不同（决赛房间），可以直接剪在一起对比。
- 第 7 天删除 hosts 行之前需要先点 “Edit as administrator”，这一步可以入镜。
- 视频里不要出现真实网址、真实账号或个人信息。
