@echo off
rem Downloads the files the collectors listed (scraping\_fetch\manifest-*.jsonl) into scraping\.
rem It skips files that are already there, so it is safe to run again.
cd /d "%~dp0..\.."
where python >/dev/null 2>/dev/null && (python scraping\_fetch\fetch.py) || (py -3 scraping\_fetch\fetch.py)
echo.
echo Finished. You can close this window.
pause
