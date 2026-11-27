"""Exercise venv recovery through the real launcher without a registry or port."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class StartupRecovery(unittest.TestCase):
    def test_pipless_venv_is_rebuilt_before_install(self):
        base = os.path.realpath(sys._base_executable)
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp)
            shutil.copy(Path(__file__).resolve().parents[1] / "start.sh", app)
            (app / "backend").mkdir()
            # Deliberately reject a requirement *after* the pip bootstrap.
            (app / "backend/requirements.txt").write_text("invalid requirement ???\n")
            subprocess.run([base, "-m", "venv", "--without-pip", ".venv"], cwd=app, check=True)
            py = app / ".venv/bin/python"
            for stale_marker in (False, True):
                with self.subTest(stale_marker=stale_marker):
                    if stale_marker:
                        subprocess.run([py, "-m", "pip", "uninstall", "-y", "pip"],
                                       cwd=app, check=True, stdout=subprocess.DEVNULL)
                    result = subprocess.run(["bash", "start.sh"], cwd=app, capture_output=True,
                                            text=True, env={**os.environ, "PYTHON": base,
                                                            "PIP_NO_INDEX": "1"})
                    self.assertNotEqual(result.returncode, 0)
                    self.assertEqual(subprocess.run([py, "-m", "pip", "--version"],
                                                    capture_output=True).returncode, 0, result.stderr)
                    self.assertTrue((app / ".venv/.ready").is_file())
                    self.assertFalse((app / ".venv/.requirements-sha").exists())
                    self.assertIn("backend/requirements.txt", result.stderr)


if __name__ == "__main__":
    unittest.main()
