import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import checkpoint as cp


class Recovery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "repo có dấu"
        self.root.mkdir()
        self.mem = self.root / "docs/memory/local"
        self.git("init", "-q")
        (self.root / ".gitignore").write_text("/docs/memory/local/\n")
        self.git("add", ".gitignore")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "base")

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def test_interrupted_session(self):
        other = self.root.parent / "other"
        self.git("worktree", "add", "-qb", "feature", str(other))
        (other / "demo.js").write_text("PRIVATE-CONTENT")
        (other / ".env").write_text("PRIVATE-CONTENT")
        (other / "secrets.h").write_text("PRIVATE-CONTENT")
        (other / "3-frontend-react/dist").mkdir(parents=True)
        (other / "3-frontend-react/dist/index.html").write_text("PRIVATE-CONTENT")
        apk = other / "4-mobile-react-native/android/app/build/outputs/apk/release/app-release.apk"
        apk.parent.mkdir(parents=True)
        apk.write_text("PRIVATE-CONTENT")
        cp.capture(self.root)
        raw = (self.mem / "latest.json").read_text(encoding="utf8")
        self.assertEqual(len(json.loads(raw)["worktrees"]), 2)
        for name in ("demo.js", "feature", "dist/index.html", "app-release.apk"):
            self.assertIn(name, raw)
        for name in ("PRIVATE-CONTENT", ".env", "secrets.h"):
            self.assertNotIn(name, raw)
        cp.capture(self.root)
        self.assertEqual(len(list((self.mem / "history").glob("*.json"))), 1)
        (other / "demo.js").write_text("changed again")
        cp.capture(self.root)
        self.assertEqual(len(list((self.mem / "history").glob("*.json"))), 2)

    def test_atomic_failure(self):
        path = self.root / "point"
        cp.atomic(path, "old")
        with patch("os.replace", side_effect=OSError):
            with self.assertRaises(OSError):
                cp.atomic(path, "partial")
        self.assertEqual(path.read_text(), "old")

    def test_actors_and_secret_guard(self):
        for actor in ["Codex", "Antigravity"]:
            cp.mark(self.root, self.root, actor, "MEM-001", "start", "test", "verify")
        self.assertEqual(len(list((self.mem / "notes").glob("*.json"))), 2)
        with self.assertRaises(ValueError):
            cp.mark(self.root,self.root,"Codex","MEM-001","test","token=private","verify")
        cp.capture(self.root)
        report=(self.mem / "CHECKPOINT.md").read_text(encoding="utf8")
        self.assertIn("Antigravity", report)
        self.assertIn("Codex", report)
        self.assertNotIn("private", report)

    def test_failed_checkout_and_rotation(self):
        other = self.root.parent / "gone"
        self.git("worktree", "add", "-qb", "gone", str(other))
        other.rename(other.with_name("moved"))
        with patch.object(cp, "KEEP", 2):
            for i in range(3):
                (self.root / "demo").write_text("a" * i)
                self.assertEqual(cp.capture(self.root), 1)
        self.assertEqual(len(list((self.mem / "history").glob("*.json"))), 2)
        self.assertEqual(json.loads((self.mem / "health.json").read_text())["errors"], 1)

    def test_show_utf8_in_pipe(self):
        cp.capture(self.root)
        data = subprocess.check_output([sys.executable, "-I", "-B", cp.__file__,
                                        "--root", str(self.root), "show"])
        self.assertIn("Bàn giao cục bộ", data.decode("utf8"))
