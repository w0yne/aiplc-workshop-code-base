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
        ("user", "我想学会用 AI 整理一周的工作记录。", earlier(48)),
        ("assistant", "先从一份周报开始：列出本周进展、遇到的问题和下周计划。你希望怎么练习？", earlier(47)),
        ("user", "我更喜欢十分钟内能完成的小练习。", earlier(25)),
        ("assistant", "已经记下。下次先从一段虚构的会议摘要开始，每次只练一项。", earlier(24)),
    ])
    db.executemany("INSERT INTO memory(text,source,created_at) VALUES (?,?,?)", [
        ("用 AI 把零散工作记录整理成周报", "学习目标", earlier(47)),
        ("从会议摘要开始练习", "学习计划", earlier(24)),
        ("偏好十分钟内完成的短练习", "对话", earlier(25)),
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
    """Replace this pure function with a model adapter in a future integration."""
    if any(word in text for word in ("难", "基础", "入门")):
        return "我们先把任务拆小。下一次只练一个步骤：给三行工作记录各写一个小标题。你的反馈已放入记忆。"
    if any(word in text for word in ("短", "分钟", "时间")):
        return "以后优先安排短练习。今天用十分钟，把一段会议记录归纳成三条行动项。这条偏好已经记下。"
    if "导师" in text:
        return "我记下了你的辅导意向。你可以先整理最想问的问题；本演示不会联系真人或发送资料。"
    return "已把这条学习反馈记在工作台。下次可以拿一段虚构记录试写摘要，再比较调整前后的结果。"
