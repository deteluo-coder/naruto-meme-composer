#!/usr/bin/env bash
# 火影玩家字词组成器 —— macOS / Linux 一键打开网页版
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET="$DIR/index.html"

if command -v open >/dev/null 2>&1; then
  open "$TARGET"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$TARGET"
else
  echo "请手动用浏览器打开: $TARGET"
fi
