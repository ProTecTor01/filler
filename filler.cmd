@echo off
setlocal
node "%~dp0dist\src\cli.js" %*
exit /b %errorlevel%
