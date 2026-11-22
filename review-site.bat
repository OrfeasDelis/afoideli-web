@echo off
rem Builds the site as this folder has it checked out and opens it on this computer, at http://localhost:3000
rem Double-click it. It needs Node.js 22, version 22.18 or later. Close this window, or press Ctrl+C, to stop the site.
rem Only this computer can open it: npm run start listens on localhost, so no other computer on the network can.
rem With no .env.local there is no password, and every form says that nothing was sent.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js was not found on this computer. & pause & exit /b 1)
echo Branch and last change:
git rev-parse --abbrev-ref HEAD
git log -1 --format="%%h %%s"
echo.
rem The packages are installed again only when package-lock.json has changed since the last install made here.
fc /b package-lock.json node_modules\.review-lock >nul 2>nul && goto build
echo Installing the packages package-lock.json names (a minute or two)...
call npm ci || (echo. & echo The install failed. The lines above say why. & pause & exit /b 1)
copy /y package-lock.json node_modules\.review-lock >nul
:build
rem What "next dev" leaves behind in .next\dev can name pages that no longer exist, and the build's type check then fails.
if exist .next\dev rmdir /s /q .next\dev
echo.
echo Building the site...
call npm run build || (echo. & echo The build failed. The lines above say why. & pause & exit /b 1)
echo.
echo The site is starting at http://localhost:3000 and opens in your browser in a few seconds.
start "" /b cmd /c "ping -n 8 127.0.0.1 >nul & start http://localhost:3000"
call npm run start
echo.
echo The site has stopped.
pause
