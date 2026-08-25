@echo off
setlocal
if not exist "%~dp0target\release\filler.exe" (
  echo Игрок не собран. Выполните: cargo build --release 1>&2
  exit /b 1
)
"%~dp0target\release\filler.exe" %*
exit /b %errorlevel%
