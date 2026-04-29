@echo off
chcp 65001 >nul 2>&1
title 7T King - 导表工具

echo ============================================
echo   7T King - 导表工具
echo ============================================
echo.

cd /d "%~dp0"

:: 检查 node_modules
if not exist "node_modules\" (
    echo [INFO] node_modules 不存在，正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install 失败
        pause
        exit /b 1
    )
    echo.
)

:: 执行导表脚本
echo [INFO] 开始导表: data_excel/ → src/data/tables/
echo.

call npx tsx scripts/export-tables.ts %*

if errorlevel 1 (
    echo.
    echo [ERROR] 导表过程中出现错误，请检查上方日志。
    pause
    exit /b 1
)

echo [OK] 导表完成。
echo.
pause
