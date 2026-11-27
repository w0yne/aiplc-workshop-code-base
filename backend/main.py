from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, StringConstraints

from .store import connect, initialize, now, scripted_reply, seed

ROOT = Path(__file__).resolve().parent.parent
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
Source = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class Message(BaseModel):
    text: Text


class Memory(Message):
    source: Source = "手动"


class MemoryEdit(Message):
    source: Source | None = None


def create_app(database: Path, dist: Path):
    @asynccontextmanager
    async def lifespan(_):
        initialize(database)
        yield

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def workshop_paths(request: Request, call_next):
        path = request.scope["path"]
        if path == "/app" or path.startswith("/app/"):
            request.scope["path"] = path[4:] or "/"
            request.scope["raw_path"] = request.scope["path"].encode()
        if request.method not in {"GET", "HEAD", "OPTIONS"}:
            if request.headers.get("sec-fetch-site") == "cross-site":
                return JSONResponse({"detail": "不接受跨站写入"}, status_code=403)
            if request.method != "DELETE" and request.headers.get("content-type", "").split(";")[0] != "application/json":
                return JSONResponse({"detail": "请使用 JSON"}, status_code=415)
        return await call_next(request)

    def fetch(db, table, key):
        # Table names are fixed in the route handlers, never taken from request data.
        row = db.execute(f"SELECT * FROM {table} WHERE id=?", (key,)).fetchone()
        if not row:
            raise HTTPException(404, "记录不存在")
        return dict(row)

    def list_rows(table, order):
        with connect(database) as db:
            return [dict(r) for r in db.execute(f"SELECT * FROM {table} ORDER BY {order}")]

    def remove(table, key):
        with connect(database) as db:
            fetch(db, table, key)
            db.execute(f"DELETE FROM {table} WHERE id=?", (key,))
        return Response(status_code=204)

    @app.get("/api/health")
    def health():
        with connect(database) as db:
            db.execute("SELECT name FROM metadata LIMIT 1").fetchone()
        return {"status": "ok"}

    @app.get("/api/messages")
    def messages():
        return list_rows("messages", "id ASC")

    @app.get("/api/messages/{key}")
    def message(key: int):
        with connect(database) as db:
            return fetch(db, "messages", key)

    @app.post("/api/messages", status_code=201)
    def send(body: Message):
        with connect(database) as db:
            pair = {}
            for role, text in (("user", body.text), ("assistant", scripted_reply(body.text))):
                key = db.execute("INSERT INTO messages(role,text,created_at) VALUES (?,?,?)",
                                 (role, text, now())).lastrowid
                pair[role] = fetch(db, "messages", key)
            db.execute("INSERT INTO memory(text,source,created_at) VALUES (?,'对话',?)", (body.text, now()))
            return pair

    @app.patch("/api/messages/{key}")
    def update_message(key: int, body: Message):
        with connect(database) as db:
            db.execute("UPDATE messages SET text=? WHERE id=?", (body.text, key))
            return fetch(db, "messages", key)

    @app.delete("/api/messages/{key}", status_code=204)
    def delete_message(key: int):
        return remove("messages", key)

    @app.get("/api/memory")
    def memories():
        return list_rows("memory", "created_at DESC, id DESC")

    @app.get("/api/memory/{key}")
    def memory(key: int):
        with connect(database) as db:
            return fetch(db, "memory", key)

    @app.post("/api/memory", status_code=201)
    def add_memory(body: Memory):
        with connect(database) as db:
            key = db.execute("INSERT INTO memory(text,source,created_at) VALUES (?,?,?)",
                             (body.text, body.source, now())).lastrowid
            return fetch(db, "memory", key)

    @app.patch("/api/memory/{key}")
    def update_memory(key: int, body: MemoryEdit):
        with connect(database) as db:
            db.execute("UPDATE memory SET text=?, source=coalesce(?,source) WHERE id=?",
                       (body.text, body.source, key))
            return fetch(db, "memory", key)

    @app.delete("/api/memory/{key}", status_code=204)
    def delete_memory(key: int):
        return remove("memory", key)

    @app.post("/api/demo/reset")
    def reset():
        with connect(database) as db:
            seed(db)
        return {"status": "ok"}

    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def index(path: str):
        if path.split("/")[0] == "api" or "." in path.rsplit("/", 1)[-1]:
            raise HTTPException(404, "资源不存在")
        return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})

    return app


def application():
    return create_app(ROOT / "data/app.db", ROOT / "frontend/dist")
