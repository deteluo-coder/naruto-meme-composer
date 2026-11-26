@echo off
chcp 65001 >nul
title 火影玩家字词组成器 - 网页版启动器
echo.
echo  ==================================================
echo    火影玩家字词组成器 (Naruto Meme Composer)
echo    正在用默认浏览器打开，零依赖离线即玩...
echo  ==================================================
echo.
start "" "%~dp0index.html"
timeout /t 2 >nul
