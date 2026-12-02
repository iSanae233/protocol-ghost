# Protocol Ghost

> Summer break at home, a gaming session planned with friends — and a home network that seems haunted.

**Protocol Ghost** is a browser game about troubleshooting real-world network problems. It was made for the Kiroween **Costume Contest**.

Each day, Mom leaves for work ("study hard, go easy on the games"), your friends are waiting online, and something stops you from joining them. You sit at a retro desktop computer and use a browser, a command prompt and the home router's admin page to find the "ghost" and fix it before Mom gets home.

Every website, network and failure in the game is **simulated**. The game never contacts the real internet.

**Play:** https://isanae233.github.io/protocol-ghost/

**Source:** https://github.com/iSanae233/protocol-ghost

**Demo video:** [Watch the Kiroween 2026 demo on YouTube](https://youtu.be/Tdn2iskyGYs) — narrated gameplay covering Days 1 and 3, with English captions and an overview of the Kiro workflow.

| | |
| --- | --- |
| ![Day 3: developer tools show the QUIC fallback and a script blocked by an extension](docs/screenshots/devtools.png) | ![Day 7: the hosts file left behind by a focus app](docs/screenshots/hosts.png) |
| ![Debrief: three stars and the one-line explanation](docs/screenshots/debrief.png) | ![Ending: ten ghosts and the star summary](docs/screenshots/ending.png) |

## The ten days

| Day | What breaks | What you learn |
| --- | --- | --- |
| 1 | The game wiki won't open | DNS, NXDOMAIN, home filtering that misjudges a site; a page loads from several addresses |
| 2 | Can't sign in to the community | TCP vs TLS, `curl -v`, connection resets, SNI, certificates; one reset does not tell you *who* did it |
| 3 | The "Join room" button does nothing | Developer tools, QUIC fallback that is harmless, `ERR_BLOCKED_BY_CLIENT` from a browser extension |
| 4 | Voice keeps cutting out | `ping` the gateway first, 2.4 GHz vs 5 GHz, interference from a microwave |
| 5 | Every site says "not secure" | Certificate validity dates and a wrong computer clock; why not to click "Proceed (unsafe)" |
| 6 | The website in costume | Look-alike domains, a padlock is not trust, your password manager as an early warning |
| 7 | The wiki is down again | The `hosts` file wins over DNS; `nslookup` ignores it while `ping` and the browser don't; "refused" vs "not found" |
| 8 | Connected, but not at home | Open Wi-Fi and captive portals; `ipconfig` and the default gateway; full bars don't tell you whose network it is |
| 9 | Only the browser is offline | A leftover system proxy; "the command line works but the browser doesn't"; why network reset is a last resort |
| 10 | The final is a slideshow | Bandwidth vs latency; no packet loss, just queuing; who's using the network, and QoS |

You win a day by actually completing the task, for example when the page really opens or you really join the room. Nobody asks you to pick the right answer. The debrief afterwards explains what really happened, lists what you saw along the way, and gives three stars: **task done**, **precise fix**, and **had grounds**. Shortcuts that switch off protection or bypass warnings still "work" sometimes, but they cost stars or time. That is the main lesson of the game.

A **Ghost Stories Handbook** collects 31 concept cards as you meet each phenomenon. Every card ends with a "don't jump to conclusions" note.

Other features: full Chinese and English text, keyboard and touch controls, reduce-motion and sound toggles, and a relaxed mode where Mom never comes home early.

## Run it locally

Requires Node.js (for development only; players need just a browser).

```bash
npm ci
npm run dev          # development server
npm run build        # production build into dist/
npm run preview      # serve dist/ at http://127.0.0.1:4173
```

Checks:

```bash
npm run typecheck    # TypeScript
npm test             # deterministic game-logic and render tests (Vitest)
npm run check:base   # built files contain no hard-coded root paths or external assets
python3 scripts/check-keys.py   # every text key used exists in zh and en
node scripts/shoot.mjs          # dev-only: headless Chrome plays all ten days with real mouse/keyboard events
node scripts/layout-check.mjs   # dev-only: English/Chinese, desktop/phone screenshots of the newer panels; reports clipped text
node scripts/contrast.mjs       # dev-only: WCAG contrast ratios of the main color pairs
PG_LOCALE=en node scripts/shoot.mjs   # dev-only: the same real-input playthrough in the English UI
node scripts/a11y-check.mjs     # dev-only: keyboard-only playthrough of day 1, accessibility tree and live-region announcements
node scripts/storage-check.mjs  # dev-only: the game still starts when localStorage is blocked
node scripts/sfx-check.mjs      # dev-only (needs `npx vite --port 5199`): renders every sound offline, measures levels, writes WAV files
```

## Deploy

The game is a static site and works at a root path or under a repository sub-path.

- **GitHub Pages:** push to `main` with Pages set to "GitHub Actions". The workflow `.github/workflows/deploy.yml` builds with `BASE_PATH=/<repo>/`.

See [docs/deploy.md](docs/deploy.md).

## How it is built

- React + TypeScript + Vite. The game engine (`src/engine`) is a pure reducer with no DOM, clock or randomness, so the same actions always produce the same result.
- The simulated world and its six independent failure sources live in `src/levels/world.ts`. The browser error pages, `curl`, `nslookup`, `ping`, developer tools and the router logs are all derived from it, so they never disagree.
- The ground truth for each day lives in `src/truth/` and is read only after you clear the day.
- All art is inline SVG and all sound is synthesized with WebAudio. There are no external fonts, images or audio files.

## Made with Kiro

The project was developed in Kiro IDE with a requirements-first workflow:

- **Specs:** [requirements, design and implementation tasks](.kiro/specs/protocol-ghost-mvp/) organized the game as it grew to ten days. The revision history records changes to the story, interface, learning goals and delivery requirements.
- **Steering:** [persistent project rules](.kiro/steering/project.md) kept the game focused on static web delivery, fully simulated networking and evidence-based explanations. For example, Day 2 does not treat a single connection reset as proof of who caused it.
- **Hook:** a [configured Stop hook](.kiro/hooks/check-on-stop.json) runs TypeScript checking and deterministic tests when triggered. Its actual automatic activation has not yet been confirmed; the configuration is not evidence of a successful automatic run.

See the [English and Chinese Kiro usage record](docs/kiro-usage.md) for concrete examples, recorded verification work and the limits of what has been confirmed.

## License

MIT. Copyright (c) 2026 Sanae ([@iSanae233](https://github.com/iSanae233)). See [LICENSE](LICENSE).

---

## 中文说明

暑假在家，约好了和同学开黑，可家里的网络好像闹鬼了。妈妈每天出门前都叮嘱“好好学习，少打游戏”。你要在她回家前，用浏览器、命令提示符和路由器后台找出捣乱的“幽灵”并修好。

- 十天、十种故障：家庭 DNS 过滤、TLS 阶段中断、QUIC 回退与浏览器扩展拦截、Wi-Fi 干扰、电脑时钟与证书、仿冒网站、hosts 文件残留、连错 Wi-Fi 与登录页、残留的系统代理、带宽被占满。
- 真正完成任务才算通关；原因在复盘里揭晓，并按“完成 / 精准修复 / 有依据”给三颗星。
- 怪谈手册收集 31 张概念卡片；群聊里有 Galgame 式的对话选项。
- 所有网站和网络都是模拟的，游戏不会访问真实网络。

本地运行：`npm ci && npm run dev`。部署见 [docs/deploy.md](docs/deploy.md)。
