@echo off
chcp 936 >nul
title 启动 Phaser 小游戏（关闭本窗口即停止服务器）
cd /d "%~dp0"

set "PORT=8080"
set "PYEXE="

rem ============================================================
rem  第 1 步：找出一个"真的能运行"的 Python
rem  坑：Windows 自带一个假的 python.exe（微软商店占位程序），
rem      运行它只会弹出应用商店，根本不执行代码。
rem      所以不能只看"有没有"，必须实际执行一次测试。
rem ============================================================

rem ① 优先用 DeepSeek Harness 自带的 Python（本机确定存在）
if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" set "PYEXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
if defined PYEXE goto :run

rem ② 试试 py 启动器
py -3 -c "print(1)" >nul 2>nul
if not errorlevel 1 set "PYEXE=py -3"
if defined PYEXE goto :run

rem ③ 试试 python 命令（这里才可能碰到商店假程序，所以放在后面）
python -c "print(1)" >nul 2>nul
if not errorlevel 1 set "PYEXE=python"
if defined PYEXE goto :run

rem ④ 退而求其次用 Node
where node >nul 2>nul
if not errorlevel 1 goto :node

goto :fail

:run
echo.
echo   ================================================
echo     游戏地址：http://127.0.0.1:%PORT%/index.html
echo     浏览器会在 2 秒后自动打开
echo     关闭本窗口 = 停止服务器
echo   ================================================
echo.
start "" cmd /c "timeout /t 2 >nul & start "" http://127.0.0.1:%PORT%/index.html"
%PYEXE% -m http.server %PORT%
goto :portfail

:node
echo 检测到 Node.js，用 npx 启动临时服务器（首次可能较慢）...
start "" cmd /c "timeout /t 6 >nul & start "" http://127.0.0.1:%PORT%/index.html"
npx --yes http-server . -p %PORT% -c-1
goto :eof

:portfail
echo.
echo   [服务器已停止] 如果不是你自己关的，可能是 8080 端口被占用。
echo   解决办法：关掉其他窗口，重新双击本文件；或者重启电脑再试。
echo.
pause
goto :eof

:fail
echo.
echo   [没找到可用的 Python]
echo   方案一：安装 Python（官网 python.org，安装时勾选 Add python.exe to PATH）
echo   方案二：用 VS Code 打开本文件夹，装 Live Server 插件，
echo           右键 index.html -^> Open with Live Server
echo.
pause
goto :eof
