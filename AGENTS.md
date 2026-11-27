# 给原型开发者

这里是 KiroCrew 活动的 `out/app/`，不是部署工具。基于现有 React 单页应用和 FastAPI 实现已确认的 PRD，使用虚构数据和脚本化对话，不接真实模型。

- 保持 `start.sh` 为唯一入口：从自身目录启动、按哈希复用依赖和构建、失败非零退出，最后前台 `exec` Uvicorn，固定 `127.0.0.1:3000`。不要启用 reload 或启动第二个常驻前端服务。
- 保留 Vite `base: '/app/'`、React Router 的 `import.meta.env.BASE_URL` 和后端可选 `/app` 去前缀逻辑。nginx 已经去前缀；`X-Forwarded-Prefix` 不是凭证。静态文件放在 `frontend/public/assets/`，字体使用系统字体，浏览器不请求 CDN。
- 新页面放 `frontend/src/pages/`，在 `frontend/src/App.tsx` 的 `links` 与 `Routes` 登记。使用 `Link`/`NavLink`，表单拦截默认提交，不用整页刷新。优先复用 `components/ui/` 和现有间距、卡片、Skeleton、空状态、确认框及 toast。
- API 一律走 `frontend/src/lib/api.ts` 的 `api()`，传相对资源名（如 `memory`）。新增后端路由使用 `/api/...`；非 API 页面可回退到 HTML，未知 API 和缺失静态文件必须返回 404。
- 在 `backend/store.py` 的 `initialize()` 增加表或增量迁移，不删已有 `data/app.db`；使用 SQL 参数绑定。演示初始数据与重置逻辑在 `seed()`，模拟回复在 `scripted_reply()`。验收页的检查项按新 PRD 替换。
- 在 `frontend/` 执行 `npm run build` 和 `npx tsc --noEmit`。根目录执行 `.venv/bin/python -m unittest discover -s tests -v`。活动环境用 `systemctl restart aiplc-app` 或 `touch .restart`，**不要加 sudo**。重启后运行 `curl -H 'X-Forwarded-Prefix: /app' http://127.0.0.1:3000/api/health`，再打开 `/app/` 实点新流程并刷新深链。
