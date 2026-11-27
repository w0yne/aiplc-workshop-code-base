#!/usr/bin/env bash
set -Eeuo pipefail
step="startup directory"
repair="check the checkout path and its write permissions; rerun ./start.sh"
trap 'rc=$?; printf "start.sh: %s failed (exit %s); %s\n" "$step" "$rc" "$repair" >&2; exit "$rc"' ERR
cd -- "$(dirname -- "$0")"
umask 077
root="$PWD"

step="Python interpreter"
repair="install Python 3.11 or 3.12 with venv, or set PYTHON to that executable and rerun ./start.sh"
if [[ -n "${PYTHON:-}" ]]; then base="$PYTHON"
elif command -v python3.12 >/dev/null; then base=python3.12
elif command -v python3.11 >/dev/null; then base=python3.11
else base=python3; fi
base="$("$base" -c 'import os,sys; print(os.path.realpath(sys._base_executable))')"

step="startup lock"
repair="check write access to .startup and rerun ./start.sh; do not delete live lock files"
mkdir -p .startup
exec 8>>.startup/prepare.lock 9>>.startup/server.lock
# flock belongs to the open file description: children keep the lock if the
# launcher is killed. The kernel releases it when the last holder exits.
if "$base" - <<'PY'
import fcntl, sys
fcntl.flock(8, fcntl.LOCK_EX)
try:
    fcntl.flock(9, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit(42)
PY
then :
else
  rc=$?
  if [[ $rc == 42 ]]; then
    printf 'start.sh: another server already owns this checkout; exiting.\n'
    exit 0
  fi
  printf 'start.sh: %s failed (exit %s); %s\n' "$step" "$rc" "$repair" >&2
  exit "$rc"
fi

py="$root/.venv/bin/python"
mark() { printf '%s\n' "$2" > "$1.tmp" && mv -f -- "$1.tmp" "$1"; }
hash_file() { "$py" -c 'import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$1"; }
matches() { [[ -f "$1" && "$(<"$1")" == "$2" ]]; }
publish_tree() {
  local next="$1" live="$2" old="$root/.startup/old-${2##*/}"
  rm -rf -- "$old"
  # Move the old tree intact: an interrupt between renames looks like a cache miss.
  if [[ -e "$live" || -L "$live" ]]; then mv -- "$live" "$old"; fi
  mv -- "$next" "$live"
  rm -rf -- "$old"
}

step="venv bootstrap"
repair="check the Python venv/ensurepip installation, remove .venv, and rerun ./start.sh"
if [[ ! -f .venv/.ready ]] || ! "$py" -m pip --version >/dev/null 2>&1; then
  printf 'Creating virtual environment...\n'
  rm -f -- .venv/.ready .venv/.requirements-sha
  "$base" -m venv --clear .venv
  "$py" -m pip --version >/dev/null
  mark .venv/.ready ready
fi
step="pip install"
repair="check backend/requirements.txt and registry access, then rerun ./start.sh"
req="$(hash_file backend/requirements.txt)"
if ! matches .venv/.requirements-sha "$req"; then
  rm -f -- .venv/.requirements-sha
  "$py" -m pip install --disable-pip-version-check -q -r backend/requirements.txt
  mark .venv/.requirements-sha "$req"
fi

step="npm ci"
repair="check Node.js 22.12+, npm and frontend/package-lock.json, then rerun ./start.sh"
cd frontend
lock="$(hash_file package-lock.json)"
if ! matches node_modules/.lock-sha "$lock"; then
  # A sibling project keeps ../ dependencies relative to the same parent.
  stage="$root/.npm-next"
  rm -rf -- "$stage"
  mkdir -- "$stage"
  shopt -s dotglob
  for input in "$PWD"/*; do
    case "${input##*/}" in node_modules|dist) continue ;; esac
    ln -s -- "$input" "$stage/"
  done
  shopt -u dotglob
  cd "$stage"
  SECONDS=0
  npm ci --include=dev --no-audit --no-fund
  printf 'npm ci: %ss\n' "$SECONDS"
  mark node_modules/.lock-sha "$lock"
  cd "$root/frontend"
  publish_tree "$stage/node_modules" "$PWD/node_modules"
  rm -rf -- "$stage"
fi

step="frontend build"
repair="check the errors above and frontend/src; run npm run build in frontend, then rerun ./start.sh"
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
if [[ ! -s dist/index.html || ! -d dist/assets ]] || ! matches dist/.source-sha "$src"; then
  stage="$root/.startup/dist-next"
  rm -rf -- "$stage"
  npm run build -- --outDir "$stage" --emptyOutDir
  [[ -s "$stage/index.html" && -d "$stage/assets" ]]
  mark "$stage/.source-sha" "$src"
  publish_tree "$stage" "$PWD/dist"
fi

cd "$root"
step="Uvicorn"
repair="check .venv, data directory permissions and the listener on 127.0.0.1:3000; rerun ./start.sh"
printf 'Starting Uvicorn; on failure, %s\n' "$repair"
exec 8>&-
shopt -s execfail
exec "$py" -m uvicorn backend.main:application --factory --host 127.0.0.1 --port 3000
