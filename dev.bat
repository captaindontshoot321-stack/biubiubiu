@echo off
chcp 65001 >nul 2>&1
title 7T King - Dev Server

echo ============================================
echo   7T King - MVP Dev Server
echo ============================================
echo.

cd /d "%~dp0"

:: 检查 node_modules
if not exist "node_modules\" (
    echo [INFO] node_modules 不存在，正在安装依赖...
    echo.
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install 失败，请检查网络或 Node.js 环境。
        pause
        exit /b 1
    )
    echo.
    echo [OK] 依赖安装完成。
    echo.
)

echo [INFO] 启动 Vite 开发服务器...
echo [INFO] 浏览器将自动打开 http://localhost:3000
echo [INFO] 按 Ctrl+C 停止服务器
echo.

call npx vite --port 3000

pause
