@echo off
setlocal
set SCRIPT_DIR=%~dp0
if not exist "%SCRIPT_DIR%cli\dist\main.js" (
    call npm --prefix "%SCRIPT_DIR%" run build >nul 2>&1
)
node "%SCRIPT_DIR%cli\dist\main.js" "%~1" "%~2"
