import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path


@contextmanager
def connect(path: Path):
    db = sqlite3.connect(path, timeout=5)
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def seed(db):
    db.execute("DELETE FROM messages")
    db.execute("DELETE FROM memory")
    base = datetime.now(timezone.utc)
    def earlier(minutes):
        return (base - timedelta(minutes=minutes)).isoformat(timespec="milliseconds")
    db.executemany("INSERT INTO messages(role,text,created_at) VALUES (?,?,?)", [
        ("user", "这是一条示例消息。", earlier(48)),
        ("assistant", "收到，这是示例回复。", earlier(47)),
        ("user", "请记下我偏好选项 A。", earlier(25)),
        ("assistant", "已记下：用户偏好 A。", earlier(24)),
    ])
    db.executemany("INSERT INTO memory(text,source,created_at) VALUES (?,?,?)", [
        ("示例记忆：记录一", "示例数据", earlier(47)),
        ("示例记忆：记录二", "手动", earlier(40)),
        ("示例记忆：用户偏好 A", "对话", earlier(25)),
    ])


def initialize(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, text TEXT NOT NULL, created_at TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS memory (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, source TEXT NOT NULL, created_at TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS metadata (name TEXT PRIMARY KEY)")
        if db.execute("INSERT OR IGNORE INTO metadata VALUES ('seeded')").rowcount:
            seed(db)


def scripted_reply(text: str):
    """Replace these examples with the prototype's scripted responses."""
    if "偏好" in text:
        return "示例回复：已将这条偏好保存为记忆。"
    return "示例回复：已收到消息，并保存了一条来源为「对话」的记忆。"
