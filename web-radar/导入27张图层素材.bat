@echo off
setlocal
cd /d "%~dp0"
set "ARCHIVE=%~1"
if not defined ARCHIVE set "ARCHIVE=%USERPROFILE%\Downloads\NOVA_Web_Radar_27_Layer_Import_20261224.zip"
if not exist "%ARCHIVE%" (
  echo 找不到 27 张图层素材包。
  echo 请将 NOVA_Web_Radar_27_Layer_Import_20261224.zip 放入下载目录，
  echo 或将 ZIP 文件直接拖到本批处理文件上。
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
echo [1/2] 正在导入并核验 27 张 WebP 图层/概览图……
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0import-layer-package.ps1" -ArchivePath "%ARCHIVE%"
if errorlevel 1 goto :failed
echo.
echo [2/2] 正在严格检查所有已登记图层……
node "%~dp0layer-asset-audit.mjs" --strict
if errorlevel 1 goto :failed
echo.
echo 27 张图层素材导入及严格检查通过。
echo 注意：三张概览图不是楼层图；全部图层仍为 PENDING，尚未完成地图校准。
echo 六张 4096x4096 全图底图属于独立资产，不由本工具导入或验证。
echo 检查完成后，请查看 git status 和 git diff，再提交 manifest 与图片文件。
pause
exit /b 0

:failed
echo.
echo 导入或严格检查未通过。请保留窗口中的错误信息，不要删除原始素材。
pause
exit /b 1
