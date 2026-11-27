#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077

if [[ ! -d .venv ]]; then
  if [[ -n "${PYTHON:-}" ]]; then py="$PYTHON"
  elif command -v python3.12 >/dev/null; then py=python3.12
  elif command -v python3.11 >/dev/null; then py=python3.11
  else py=python3; fi
  # Resolve shims/symlinks before venv records the base interpreter.
  py="$("$py" -c 'import os,sys; print(os.path.realpath(sys.executable))')"
  "$py" -m venv .venv
fi
py="$PWD/.venv/bin/python"
hash_file() { "$py" -c 'import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$1"; }
matches() { [[ -f "$1" && "$(<"$1")" == "$2" ]]; }
req="$(hash_file backend/requirements.txt)"
if ! matches .venv/.requirements-sha "$req"; then
  "$py" -m pip install --disable-pip-version-check -q -r backend/requirements.txt
  printf '%s\n' "$req" > .venv/.requirements-sha
fi

(
  cd frontend
  lock="$(hash_file package-lock.json)"
  if ! matches node_modules/.lock-sha "$lock"; then
    SECONDS=0
    npm ci --include=dev --no-audit --no-fund
    printf 'npm ci: %ss\n' "$SECONDS"
    printf '%s\n' "$lock" > node_modules/.lock-sha
  fi
  # Hash inputs as well as names: deleting or renaming a source also requires a build.
  src="$("$py" - <<'PY'
from pathlib import Path
import hashlib
h = hashlib.sha256()
for p in sorted(Path(".").iterdir()):
    files = sorted(p.rglob("*")) if p.name in {"src","public"} else [p]
    for f in files:
        if f.is_file() and not f.name.startswith("."):
            h.update(str(f).encode() + b"\0" + str(f.stat().st_mtime_ns).encode()
                     + b"\0" + hashlib.sha256(f.read_bytes()).digest())
print(h.hexdigest())
PY
)"
  if [[ ! -s dist/index.html ]] || ! matches dist/.source-sha "$src"; then
    npm run build
    printf '%s\n' "$src" > dist/.source-sha
  fi
)
exec "$py" -m uvicorn backend.main:application --factory --host 127.0.0.1 --port 3000
