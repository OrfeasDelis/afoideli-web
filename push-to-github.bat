@echo off
rem Sends this folder's main branch, the round 17 work branch and the round 17 save points to GitHub.
rem Double-click it. It uses the GitHub sign-in already stored on this computer and never forces anything:
rem GitHub's main only moves forward.
cd /d "%~dp0"
echo Sending to GitHub: master as main, round-17/finalize, and the round-17 tags...
echo.
git push origin master:main round-17/finalize "refs/tags/round-17-*:refs/tags/round-17-*"
if errorlevel 1 (echo. & echo The push did not go through. The lines above say why.) else (echo. & echo Done. GitHub now has what this folder has.)
echo.
pause
