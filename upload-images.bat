@echo off
rem Uploads the site's pictures, the files of public\media that generated\media-manifest.json lists, to the Vercel Blob
rem store the site shows them from once MEDIA_BASE_URL is set. Double-click it after an import, once the list is committed.
rem It needs Node.js 22, version 22.18 or later, and the packages (review-site.bat installs them).
rem It reads the store's token from the file named below, outside this folder, and never shows it. It first shows what it
rem would upload and uploads only after you type UPLOAD; it reads every picture back; it never deletes anything in the store.
setlocal
rem The file that holds the line BLOB_READ_WRITE_TOKEN=... (set AFOIDELI_BLOB_ENV to use another file).
set "BLOB_ENV=C:\Users\user\Desktop\secrets\blob.env.txt"
if defined AFOIDELI_BLOB_ENV set "BLOB_ENV=%AFOIDELI_BLOB_ENV%"
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js was not found on this computer. & pause & exit /b 1)
if not exist node_modules\@vercel\blob (echo The packages are not installed: run review-site.bat once, or npm ci, then try again. & pause & exit /b 1)
if not exist "%BLOB_ENV%" (echo The token file was not found: %BLOB_ENV% & echo Put the line BLOB_READ_WRITE_TOKEN=... in it, or set AFOIDELI_BLOB_ENV to its path. & pause & exit /b 1)
rem The token file must lie outside this folder, where it could end up in a commit; the upload checks it again.
for %%F in ("%BLOB_ENV%") do set "BLOB_FULL=%%~fF"
call set "BLOB_REST=%%BLOB_FULL:%~dp0=%%"
if /i not "%BLOB_REST%"=="%BLOB_FULL%" (echo The token file is inside this folder, where it could end up in a commit: move it out, then try again. & pause & exit /b 1)
echo Checking what would be uploaded; nothing is uploaded yet...
echo.
node scripts\media-upload-with-file.ts "%BLOB_ENV%" --dry-run
set "CHECKED=%errorlevel%"
echo.
if "%CHECKED%"=="1" (echo The check failed. The lines above say why; nothing was uploaded. & pause & exit /b 1)
if "%CHECKED%"=="2" (echo Some pictures in the store differ from this folder's. They are listed above, and the upload will not replace them. & echo.)
set "ANSWER="
set /p "ANSWER=Type UPLOAD and press Enter to upload the pictures the store lacks, or press Enter alone to stop: "
if /i not "%ANSWER%"=="UPLOAD" (echo Nothing was uploaded. & pause & exit /b 0)
echo.
echo Uploading, and reading each picture back...
if exist .media-upload\latest.txt del .media-upload\latest.txt
node scripts\media-upload-with-file.ts "%BLOB_ENV%" --apply
set "UPLOADED=%errorlevel%"
echo.
if exist .media-upload\latest.txt (echo The report, kept in the .media-upload folder: & type .media-upload\latest.txt & echo.) else (echo No report was written. The lines above say why.)
if "%UPLOADED%"=="0" (echo Done. Every picture of the list is in the store, read back and found the same.) else (echo The upload did not finish cleanly. The report says what failed; run this again to take it up where it stopped.)
pause
