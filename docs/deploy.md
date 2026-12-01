# 部署说明 / Deployment

正式托管平台为 GitHub Pages，2026-11-27 已完成首次部署，地址 https://isanae233.github.io/protocol-ghost/ （仓库 https://github.com/iSanae233/protocol-ghost）。检查结果见 `docs/progress.md`。

## 构建产物

- 构建命令：`npm run build`
- 输出目录：`dist/`
- 运行时只需要静态文件：没有服务器 API、SSR、Functions 或 Worker。
- 基础路径由环境变量 `BASE_PATH` 决定，默认 `/`。

单页应用、无路由：刷新任何时候都回到 `index.html`，不需要平台提供 SPA rewrite。

## GitHub Pages（仓库子路径）

1. 把仓库推到 GitHub，默认分支 `main`。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main`（或在 Actions 页手动运行 “Deploy to GitHub Pages”）。

工作流 `.github/workflows/deploy.yml`：

- 权限：`contents: read`、`pages: write`、`id-token: write`（部署所需的最小集合）。
- action 固定到提交 SHA（按 Vite 官方静态部署指南，核对日期 2026-11-26）。以后升级时请重新核对官方版本。
- 构建前运行 `npm run typecheck` 与 `npm test`；构建时 `BASE_PATH=/<仓库名>/`；构建后用 `scripts/check-base.mjs` 检查资源路径。

如果使用用户站点（`<user>.github.io` 仓库）或自定义域名，把工作流里的 `BASE_PATH` 改成 `/`。

## 部署后的检查

```bash
node scripts/shoot.mjs https://<你的地址>/ /tmp/pg-shots-online
```

脚本会用无头 Chrome 走完十天，并打印非同源请求列表（应为空）。需要本机安装 Google Chrome。

## 本地模拟两种路径

```bash
npm run build && npm run preview                      # 根路径：http://127.0.0.1:4173/
npm run build:ghpages                                  # 子路径构建到 dist-ghpages/
mkdir -p /tmp/ghroot && cp -R dist-ghpages /tmp/ghroot/protocol-ghost-test
cd /tmp/ghroot && python3 -m http.server 4190          # 子路径：http://127.0.0.1:4190/protocol-ghost-test/
```

## 存档说明

设置与进度保存在浏览器的 localStorage，按“浏览器 + 网站来源”隔离；更换站点域名时不会自动同步。
