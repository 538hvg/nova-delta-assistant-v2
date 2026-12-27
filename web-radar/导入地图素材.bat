@echo off
setlocal
cd /d "%~dp0"
set "ARCHIVE=%~1"
if not defined ARCHIVE set "ARCHIVE=%USERPROFILE%\Downloads\NOVA_MAP_ASSETS.zip"
if not exist "%ARCHIVE%" (
  echo 找不到地图素材压缩包。
  echo 请把 NOVA_MAP_ASSETS.zip 放到下载目录，或将 ZIP 文件直接拖到本批处理文件上。
  set /p "ARCHIVE=请输入 ZIP 完整路径："
)
if not exist "%ARCHIVE%" (
  echo.
  echo 错误：文件不存在：%ARCHIVE%
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo 错误：请先安装 Node.js 18 或更新版本。
  pause
  exit /b 1
)
echo.
echo [1/3] 正在检查并导入六张底图、24张楼层图……
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0import-user-map-assets.ps1" -ArchivePath "%ARCHIVE%"
if errorlevel 1 (
  echo.
  echo 导入失败。原始素材不会被删除，请检查压缩包目录和文件名。
  pause
  exit /b 1
)
echo.
echo [2/3] 正在严格检查六张底图……
node "%~dp0map-asset-audit.mjs" --strict
if errorlevel 1 goto :audit_failed
echo.
echo [3/3] 正在严格检查24张楼层图……
node "%~dp0layer-asset-audit.mjs" --strict
if errorlevel 1 goto :audit_failed
echo.
echo 导入和两项严格检查全部通过。
echo 楼层图仍需后续人工校准；本工具不会自动生成点位或路线。
echo 现在可以双击“启动雷达.bat”打开本地雷达。
pause
exit /b 0

:audit_failed
echo.
echo 严格检查未通过。请保留窗口中的错误信息，不要将素材标记为已校准。
pause
exit /b 1
