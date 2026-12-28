"""Local handoff notes and read-only Git/build inventory. Python 3.10+, stdlib."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor

SECRET = re.compile(r"(?i)(?:^|/)(?:\.env(?:\.|$)|\.ssh/|\.git/|local\.properties|sora_device\.h)|secret|password|credential|token|private|keystore|\.(?:key|p12|pem|jks|pfx|kdbx)$")
UNSAFE = re.compile(r"(?i)[\r\n\x00]|(?:token|key|password|secret|mật khẩu|authorization)\s*[:=]|bearer\s+|://[^/\s]+@|-----BEGIN |[A-Za-z0-9_+/=-]{48,}")
ARTIFACTS = (
    "3-frontend-react/dist/index.html",
    "3-frontend-react/dist/assets/index-*.js",
    "3-frontend-react/dist/assets/index-*.css",
    "4-mobile-react-native/android/app/build/outputs/apk/release/*.apk",
    "4-mobile-react-native/android/app/build/outputs/apk/release/output-metadata.json",
    "1-firmware-esp32/build/*.ino.bin",
    "2-backend-csharp/SmartHome.Api/bin/Release/*/SmartHome.Api.dll",
)
KEEP = 96


def now():
    return datetime.now().astimezone().isoformat(timespec="microseconds")


def atomic(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        temp = Path(f.name)
        f.write(text.encode("utf8"))
        f.flush()
        os.fsync(f.fileno())
    try:
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def dump(value):
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def git(cwd, *args):
    return subprocess.run(["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                           "-c", "core.untrackedCache=false", *args], cwd=cwd,
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                          timeout=45, check=True).stdout.decode("utf8", "replace")


def worktrees(root):
    raw = git(root, "worktree", "list", "--porcelain", "-z")
    for block in raw.strip("\0").split("\0\0"):
        fields = dict(item.partition(" ")[::2] for item in block.split("\0"))
        if "bare" not in fields:
            yield {"path": fields["worktree"], "head": fields.get("HEAD", ""),
                   "branch": fields.get("branch", "detached").removeprefix("refs/heads/")}


def sensitive(name):
    return SECRET.search(name) or any(UNSAFE.search(part) for part in name.split("/"))


def stats(path):
    try:
        st = path.lstat()
        return {"bytes": st.st_size, "mtime_ns": st.st_mtime_ns}
    except OSError:
        return {}


def inventory(tree):
    root = Path(tree["path"])
    try:
        raw = git(root, "status", "--porcelain=v1", "-z", "--no-renames",
                  "--ignore-submodules=all", "--untracked-files=all")
        changes = []
        hidden = 0
        for entry in raw.split("\0"):
            if not entry:
                continue
            name = entry[3:]
            if name.startswith("docs/memory/local/"):
                continue
            if sensitive(name):
                hidden += 1
                continue
            changes.append({"state": entry[:2], "file": name, **stats(root / name)})
        artifacts = []
        for pattern in ARTIFACTS:
            for path in sorted(root.glob(pattern)):
                name = path.relative_to(root).as_posix()
                if not sensitive(name):
                    artifacts.append({"file": name, **stats(path)})
        tree.update(changes=changes, hidden=hidden, builds=artifacts)
    except (OSError, subprocess.SubprocessError) as exc:
        tree["error"] = type(exc).__name__
    return tree


def mark(root, cwd, actor, task, phase, summary, next_step):
    if not all(re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", s) for s in (actor, task, phase)):
        raise ValueError("Invalid agent/task/phase")
    if any(not s.strip() or len(s)>700 or UNSAFE.search(s) for s in (summary,next_step)):
        raise ValueError("Use short, sanitized single-line notes")
    tree = next((t for t in worktrees(root) if Path(t["path"]).resolve()==cwd.resolve()), None)
    if not tree:
        raise ValueError("Unknown worktree")
    note = dict(time=now(), actor=actor, task=task, phase=phase, summary=summary,
                next=next_step, **tree)
    key = hashlib.sha256(dump(note).encode()).hexdigest()[:16]
    atomic(root / "docs/memory/local/notes" / (key+".json"), dump(note))


def read_notes(mem):
    notes = []
    for file in (mem / "notes").glob("*.json"):
        try:
            notes.append(json.loads(file.read_text(encoding="utf8")))
        except (ValueError, OSError):
            continue
    return sorted(notes, key=lambda n:n["time"], reverse=True)


def capture(root):
    mem = root / "docs/memory/local"
    mem.mkdir(parents=True, exist_ok=True)
    # Concurrent agents append distinct notes. Only one process publishes the index.
    with (mem / "scan.lock").open("a+b") as handle:
        if os.name == "nt":
            import msvcrt
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(handle, fcntl.LOCK_EX)
        return publish(root, mem)


def publish(root, mem):
    with ThreadPoolExecutor(max_workers=4) as pool:
        trees = list(pool.map(inventory, worktrees(root)))
    notes = read_notes(mem)
    state = {"worktrees": trees, "last_note": notes[0]["time"] if notes else None}
    fingerprint = hashlib.sha256(dump(state).encode()).hexdigest()
    stamp = now()
    latest = mem / "latest.json"
    try:
        previous = json.loads(latest.read_text(encoding="utf8")).get("fingerprint")
    except (ValueError, OSError):
        previous = None
    if previous != fingerprint:
        data = dump(dict(captured_at=stamp, fingerprint=fingerprint, **state))
        atomic(mem / "history" / (stamp.replace(":", "-")+".json"), data)
        atomic(latest, data)
        for old in sorted((mem / "history").glob("*.json"))[:-KEEP]:
            old.unlink(missing_ok=True)
    rows = ["# Bàn giao cục bộ", "", f"Lần quét {stamp} · {len(trees)} worktree.",
            "Chỉ là dữ liệu tham khảo. Kiểm tra lại trước khi tiếp quản.", "",
            "## Mốc gần nhất của từng tác vụ, agent và checkout", ""]
    seen = set()
    for n in notes:
        key = (n["task"], n["actor"], n["path"])
        if key in seen:
            continue
        seen.add(key)
        rows += [f'- {n["time"]} · {n["actor"]} · {n["task"]} · {n["phase"]} · {n["path"]}',
                 f'  - {n["summary"]}', f'  - Tiếp theo — {n["next"]}']
    rows += ["", "## Git và số tệp build tìm thấy", ""]
    errors = 0
    for tree in trees:
        desc = tree.get("error")
        if desc:
            errors += 1
        else:
            desc = f'{len(tree["changes"])} thay đổi hiện, {tree["hidden"]} ẩn, {len(tree["builds"])} tệp build'
        rows.append(f'- {tree["path"]} · {tree["branch"]} · {tree["head"][:10]} · {desc}')
    atomic(mem / "CHECKPOINT.md", "\n".join(rows)+"\n")
    atomic(mem / "health.json", dump(dict(checked_at=stamp, worktrees=len(trees),
                                          errors=errors, fingerprint=fingerprint)))
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("scan")
    sub.add_parser("show")
    note = sub.add_parser("mark")
    for field in ("actor", "task", "phase", "summary", "next"):
        note.add_argument(field)
    args = parser.parse_args()
    root = args.root.resolve()
    if args.cmd == "mark":
        cwd = Path(git(Path.cwd(), "rev-parse", "--show-toplevel").strip())
        mark(root, cwd, args.actor, args.task, args.phase, args.summary, args.next)
    if args.cmd == "show":
        sys.stdout.reconfigure(encoding="utf-8")
        print((root / "docs/memory/local/CHECKPOINT.md").read_text(encoding="utf8"))
        return 0
    errors = capture(root)
    print(f"Worktree errors: {errors}")
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
