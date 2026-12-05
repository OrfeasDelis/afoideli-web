@echo off
rem Sends this folder's main branch to GitHub's main.
rem Double-click it. It uses the GitHub sign-in already stored on this computer and never forces anything:
rem GitHub's main only moves forward.
cd /d "%~dp0"
echo Sending to GitHub: main...
echo.
git push origin main
if errorlevel 1 (echo. & echo The push did not go through. The lines above say why.) else (echo. & echo Done. GitHub now has what this folder has.)
echo.
pause
