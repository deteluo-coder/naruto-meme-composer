@echo off
chcp 65001 >nul
title 火影玩家字词组成器 - 终端交互版
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [提示] 未检测到 Node.js，终端版需要安装 Node.js 18+。
  echo  [提示] 不装任何环境也能直接玩！请双击同目录的 start-web.bat 或 index.html。
  echo.
  pause
  exit /b 1
)
node cli.js --interactive
pause
