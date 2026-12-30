@echo off
cd /d "%~dp0"
node play.mjs
if errorlevel 1 echo Please install Node.js LTS and try again.
pause
