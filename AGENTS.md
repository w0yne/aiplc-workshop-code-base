# 给原型开发者

这里是 KiroCrew 活动的 `out/app/`，不是部署工具。基于现有 React 单页应用和 FastAPI 实现已确认的 PRD，使用虚构数据和脚本化对话，不接真实模型。

- **整体替换示例**：只沿用应用外壳、组件、路径配置和启动约定。按 PRD 重命名产品，重做导航、页面、数据表、种子数据与模拟回复；删除与需求无关的示例页面和入口。
- **它记了什么**：保留此页，展示 agent 按 PRD 实际记住的内容，每条可追溯来源和记录时间，可编辑、可删除；删除前要确认。
- **验收清单**：逐条对应 PRD 验收点，编号一致。每条可点开查看结果或证据；可自动验证的条目提供“运行”按钮并展示本次结果，未验证不标为通过。
- 保持 `start.sh` 为唯一入口：从自身目录启动、按哈希复用依赖和构建、失败非零退出，最后前台 `exec` Uvicorn，固定 `127.0.0.1:3000`。不要启用 reload 或启动第二个常驻前端服务。
- 保留 Vite `base: '/app/'`、React Router 的 `import.meta.env.BASE_URL` 和后端可选 `/app` 去前缀逻辑。nginx 已经去前缀；`X-Forwarded-Prefix` 不是凭证。静态文件放在 `frontend/public/assets/`，字体使用系统字体，浏览器不请求 CDN。
- 新页面放 `frontend/src/pages/`，在 `frontend/src/App.tsx` 的 `links` 与 `Routes` 登记。使用 `Link`/`NavLink`，拦截表单默认提交，不整页刷新。按正式产品组织任务流程，不堆叠表单；每页有清晰的标题、主操作、空状态和反馈。优先复用 shadcn/ui（`frontend/src/components/ui/`）及现有间距、卡片、Skeleton、确认框和 toast。表单优先用该目录的 Select、Checkbox、RadioGroup、Switch、Slider、Progress 等组件，不用原生 `<select>` 或 `<input type="checkbox">`；样式用 Tailwind 类，不另写 CSS 文件。
- API 一律走 `frontend/src/lib/api.ts` 的 `api()`，传相对资源名（如 `memory`）。新增后端路由使用 `/api/...`；非 API 页面可回退到 HTML，未知 API 和缺失静态文件必须返回 404。
- 在 `backend/store.py` 的 `initialize()` 增加表或增量迁移，不删已有 `data/app.db`；使用 SQL 参数绑定。演示初始数据与重置逻辑在 `seed()`，模拟回复在 `scripted_reply()`。
- 在 `frontend/` 执行 `npm run build` 和 `npx tsc --noEmit`。根目录执行 `.venv/bin/python -m unittest discover -s tests -v`。活动环境用 `systemctl restart aiplc-app` 或 `touch .restart`，**不要加 sudo**。重启后运行 `curl -H 'X-Forwarded-Prefix: /app' http://127.0.0.1:3000/api/health`，再打开 `/app/` 实点新流程并刷新深链。
- **交付**：告诉用户重启后访问“本页域名下的 `/app/`”。列出主要页面，并按 PRD 编号说明每条验收点从哪里进入、点什么、应看到什么结果。
