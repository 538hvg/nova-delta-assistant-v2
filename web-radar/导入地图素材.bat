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
echo [1/2] 正在安全导入六张全图底图（仅 JPEG）……
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0import-user-basemaps.ps1" -ArchivePath "%ARCHIVE%"
if errorlevel 1 (
  echo.
  echo 导入失败。原始素材不会被删除，请检查压缩包目录和文件名。
  pause
  exit /b 1
)
echo.
echo [2/2] 正在严格检查六张底图……
node "%~dp0map-asset-audit.mjs" --strict
if errorlevel 1 goto :audit_failed
echo.
echo 六张底图导入及严格检查通过。
echo 本工具只导入六张 4096x4096 JPEG 底图，不读取或修改 ZIP 内的24张 PNG楼层图。
echo 如需导入当前27张 WebP 图层/概览素材，请单独运行“导入27张图层素材.bat”。
echo 所有楼层仍需至少4组分散锚点校准；概览图不能作为楼层导航图。
echo 现在可以双击“启动雷达.bat”打开本地雷达。
pause
exit /b 0

:audit_failed
echo.
echo 严格检查未通过。请保留窗口中的错误信息，不要将素材标记为已校准。
pause
exit /b 1
