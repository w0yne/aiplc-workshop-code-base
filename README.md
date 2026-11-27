# 示例工作台 · AI-PLC 原型脚手架

打开 `/app/` 可查看概览、与模拟助手对话、编辑它记住的内容，或查看验收清单。页面与数据都是中性占位，供参与者按自己的需求文档替换。界面是 React 单页应用；对话、脚本回复和记忆存入本机 SQLite。仅使用虚构数据，不接真实模型。每个实例是共享演示工作区，不按用户隔离数据。

## 本机运行

需要 Bash、Python 3.11 或 3.12（含 `venv`、`pip`、`sqlite3`）和 Node.js 22.12 以上、npm。首次安装依赖需要联网，应用运行后浏览器不依赖外网。

```bash
bash start.sh
```

访问 `http://127.0.0.1:3000/app/`，按 Ctrl+C 停止。可用 `PYTHON=python3.11 bash start.sh` 指定启动检查及创建虚拟环境所用的解释器。首次启动或升级旧版脚本时会重建没有完成标记的 `.venv`；之后每次检查 pip，缺失时自动修复。依赖清单和前端输入未变时复用上次成功的结果。

安装或构建被中断时，直接重新执行 `bash start.sh`，不需要删除数据库。`npm ci` 和前端构建在临时目录完成后才替换正式目录；若失败，脚本会给出失败步骤与修复提示，并以非零状态退出，不会启动旧版本。同一份仓库同时启动时，后来的进程等待准备完成；若已有服务运行则正常退出，不会启动第二个监听。锁随进程退出自动释放，不要手动删除 `.startup` 下的锁文件。

## Workshop 环境

将**本仓库的内容**放在 `~/.kiro/crew/workspace/out/app/`，保留 `start.sh` 的执行权限，勿多套一层目录。在已配置好的活动环境中，由 `aiplc-app` 以 participant 身份运行该脚本：

```bash
systemctl restart aiplc-app
```

也可用 `touch .restart` 触发环境预置的重启监听。两种方式均无需 sudo；本仓库不安装系统服务或修改 nginx。nginx 应在受保护的参与者入口后将 `/app/` 去前缀转至 `127.0.0.1:3000`，同时设置 `X-Forwarded-Prefix: /app`。后端也支持直接带 `/app` 的本机请求。此头只描述路径，不是身份验证；公开部署前应先验证入口能拒绝未登录者，勿直接暴露应用端口。

## 目录与接口

| 路径 | 内容 |
|---|---|
| `start.sh` | 依赖检查、增量构建和前台服务 |
| `backend/main.py` | FastAPI 路由、可选前缀、静态文件与 SPA 回退 |
| `backend/store.py` | 建表、种子数据、`scripted_reply()` 模拟回复替换点 |
| `frontend/src/pages/` | 概览、对话、记忆、验收清单 |
| `frontend/src/components/ui/` | 随仓库提供的 shadcn/ui 组件源码 |
| `frontend/src/lib/` | API、工作区状态及组件工具 |
| `data/app.db` | 首次启动生成，不加入版本库 |
| `tests/test_app.py` | 使用独立临时库的 HTTP 集成测试 |

`GET /api/health` 检查服务和数据库。`/api/messages`、`/api/memory` 支持列表 GET、新建 POST；`/{id}` 支持 GET、PATCH 和 DELETE。新建消息传 `{"text":"这是一条示例消息"}`，同一事务记录用户消息、助手回复及来源为「对话」的记忆。手动记忆可传 `{"text":"示例记忆：用户偏好 A","source":"手动"}`。修改或删除记忆不会改写原始对话。升级不替换已有记录；如需丢弃当前消息和记忆并恢复本版示例，在顶部确认重置（`POST /api/demo/reset`，JSON 空对象 `{}`）。不要用重置处理启动问题。

## 验证

```bash
cd frontend
npm ci
npm run build
npx tsc --noEmit
cd ..
.venv/bin/python -m unittest discover -s tests -v
curl -H 'X-Forwarded-Prefix: /app' http://127.0.0.1:3000/api/health
```

最后一条命令需要服务正在运行。前端依赖由 `package-lock.json` 锁定；后端完整版本在 `backend/requirements.txt`。shadcn/ui 组件取自官方 `new-york-v4` 注册表，保留 MIT 许可；图形和标志均随包提供。新增场景请先读 `AGENTS.md`。
