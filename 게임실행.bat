@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo 브라우저에서 http://localhost:8080 을 엽니다...
start "" http://localhost:8080
python -m http.server 8080
if errorlevel 1 (
  echo Python이 없어 npx serve로 실행합니다...
  npx --yes serve -l 8080
)
pause
