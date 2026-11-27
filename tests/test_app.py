"""Black-box contract tests using disposable SQLite and static fixtures."""
import json
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class AppContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = Path(__file__).resolve().parents[1]
        cls.tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)
        cls.fixture = Path(cls.tmp.name)
        assets = cls.fixture / "dist/assets"
        assets.mkdir(parents=True)
        (assets / "test.js").write_text("const ok=true")
        (assets.parent / "index.html").write_text("<html>fixture</html>")
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            cls.port = s.getsockname()[1]
        cls.start()

    @classmethod
    def start(cls):
        code = (
            "from pathlib import Path; import sys,uvicorn; from backend.main import create_app;"
            "p=Path(sys.argv[1]);uvicorn.run(create_app(p/'db',p/'dist'),"
            "host='127.0.0.1',port=int(sys.argv[2]),log_level='warning')"
        )
        cls.proc = subprocess.Popen([sys.executable, "-c", code, str(cls.fixture), str(cls.port)],
                                    cwd=cls.root)
        cls.addClassCleanup(cls.stop)
        for _ in range(100):
            if cls.proc.poll() is not None:
                raise AssertionError("Application did not start")
            try:
                if cls.req("GET", "/api/health")[0] == 200:
                    return
            except URLError:
                time.sleep(.05)
        raise AssertionError("Readiness timeout")

    @classmethod
    def stop(cls):
        if cls.proc.poll() is None:
            cls.proc.terminate()
            cls.proc.wait(10)

    @classmethod
    def req(cls, method, path, payload=None, headers=None):
        request = Request(f"http://127.0.0.1:{cls.port}{path}", method=method,
                          data=json.dumps(payload).encode() if payload is not None else None,
                          headers={"Content-Type": "application/json", **(headers or {})})
        try:
            response = urlopen(request, timeout=4)
        except HTTPError as error:
            response = error
        with response:
            body = response.read()
            return response.status, json.loads(body) if "json" in response.headers.get("Content-Type", "") else body

    def test_proxy_and_spa_boundaries(self):
        for prefix in ("", "/app"):
            self.assertEqual(self.req("GET", prefix + "/api/health")[1]["status"], "ok")
            self.assertEqual(self.req("GET", prefix + "/memory")[1], b"<html>fixture</html>")
            self.assertEqual(self.req("GET", prefix + "/assets/test.js")[1], b"const ok=true")
            for missing in ("/api/unknown", "/assets/missing.js", "/missing.png", "/data/app.db"):
                self.assertEqual(self.req("GET", prefix + missing)[0], 404)
        self.assertEqual(self.req("GET", "/", headers={"X-Forwarded-Prefix": "/app"})[1],
                         b"<html>fixture</html>")

    def test_chat_and_memory_lifecycle(self):
        self.assertEqual(self.req("POST", "/api/demo/reset")[0], 200)
        seed = self.req("GET", "/api/messages")[1]
        self.assertEqual(seed[0]["text"], "这是一条示例消息。")
        _, pair = self.req("POST", "/app/api/messages", {"text": "用户偏好 B"})
        self.assertEqual(pair["user"]["text"], "用户偏好 B")
        self.assertEqual(pair["assistant"]["role"], "assistant")
        self.assertTrue(pair["assistant"]["text"])
        mid = pair["user"]["id"]
        self.assertEqual(self.req("PATCH", f"/api/messages/{mid}", {"text": "测试修订"})[1]["text"], "测试修订")
        self.assertEqual(self.req("GET", f"/api/messages/{mid}")[1]["text"], "测试修订")
        self.assertEqual(self.req("DELETE", f"/api/messages/{mid}")[0], 204)
        self.assertEqual(self.req("GET", f"/api/messages/{mid}")[0], 404)
        self.assertEqual(self.req("POST", "/api/messages", {"text": "  "})[0], 422)
        self.assertTrue(any(r["text"] == "用户偏好 B" and r["source"] == "对话" for r in self.req("GET", "/api/memory")[1]))
        _, item = self.req("POST", "/api/memory", {"text": "虚构记录", "source": "手动"})
        path = f"/api/memory/{item['id']}"
        self.assertTrue(item["created_at"])
        self.assertEqual(self.req("PATCH", path, {"text": "已编辑"})[1]["source"], "手动")
        self.stop()
        self.start()
        self.assertEqual(self.req("GET", path)[1]["text"], "已编辑")
        for r in self.req("GET", "/api/memory")[1]:
            self.assertEqual(self.req("DELETE", f"/api/memory/{r['id']}")[0], 204)
        self.stop()
        self.start()
        self.assertEqual(self.req("GET", "/api/memory")[1], [])
        self.assertEqual(self.req("POST", "/api/demo/reset")[0], 200)
        self.assertEqual([m["text"] for m in self.req("GET", "/api/messages")[1]], [m["text"] for m in seed])
        self.assertTrue(self.req("GET", "/api/memory")[1])


if __name__ == "__main__":
    unittest.main()
