#!/usr/bin/env bash

set -euo pipefail

PORT="${PORT:-5500}"

if command -v python3 >/dev/null 2>&1; then
  PYTHON_CMD="python3"
elif command -v python >/dev/null 2>&1; then
  PYTHON_CMD="python"
else
  echo "Python was not found. Install Python 3 to run the local server."
  exit 1
fi

APP_URL="http://localhost:${PORT}"

echo "Starting Focus Fit Interval Planner on ${APP_URL}"

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "${APP_URL}" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "${APP_URL}" >/dev/null 2>&1 || true
elif command -v cmd.exe >/dev/null 2>&1; then
  cmd.exe /c start "" "${APP_URL}" >/dev/null 2>&1 || true
fi

exec "${PYTHON_CMD}" -m http.server "${PORT}"
