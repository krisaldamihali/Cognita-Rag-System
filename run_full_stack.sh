#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

export PYTHON_RAG_URL="http://127.0.0.1:8001"

PIDS=()

cleanup() {
  local code=$?
  if ((${#PIDS[@]} > 0)); then
    echo
    echo "Stopping services..."
    kill "${PIDS[@]}" 2>/dev/null || true
    wait "${PIDS[@]}" 2>/dev/null || true
  fi
  exit "$code"
}

trap cleanup INT TERM EXIT

npm run build

.venv/bin/python -m python_rag.server &
PIDS+=("$!")

npm run start &
PIDS+=("$!")

echo "Python RAG and frontend are running. Press Ctrl+C to stop."
wait -n "${PIDS[@]}"
