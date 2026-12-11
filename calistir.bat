@echo off
setlocal
set SCRIPT_DIR=%~dp0
if not exist "%SCRIPT_DIR%cli\build\install\cli\bin\cli.bat" (
    call "%SCRIPT_DIR%gradlew.bat" -p "%SCRIPT_DIR%" -q :cli:installDist >nul 2>&1
)
call "%SCRIPT_DIR%cli\build\install\cli\bin\cli.bat" "%~1" "%~2"
