$ErrorActionPreference = 'Stop'
$root = Join-Path $env:TEMP ("nova-update-test-" + [guid]::NewGuid().ToString('N'))
$source = Join-Path $root 'package'
$target = Join-Path $root 'existing'
New-Item -ItemType Directory -Path $source, $target -Force | Out-Null
try {
    New-Item -ItemType Directory -Path (Join-Path $source 'maps'), (Join-Path $source 'data'), (Join-Path $target 'maps'), (Join-Path $target 'data') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $source 'server.mjs') -Value 'new-server'
    Set-Content -LiteralPath (Join-Path $source 'index.html') -Value 'new-index'
    Set-Content -LiteralPath (Join-Path $source 'maps/manifest.json') -Value 'new-manifest'
    Set-Content -LiteralPath (Join-Path $source 'data/point-research-leads.json') -Value 'new-leads'
    Set-Content -LiteralPath (Join-Path $target 'server.mjs') -Value 'old-server'
    Set-Content -LiteralPath (Join-Path $target 'maps/manifest.json') -Value 'user-manifest'
    Set-Content -LiteralPath (Join-Path $target 'maps/zero-dam.jpg') -Value 'user-map-binary'
    Set-Content -LiteralPath (Join-Path $target 'data/radar-state.json') -Value 'user-workspace'
    $updater = Join-Path $source 'safe-update-existing-install.ps1'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'safe-update-existing-install.ps1') -Destination $updater
    & $updater -TargetPath $target
    if ((Get-Content (Join-Path $target 'server.mjs') -Raw).Trim() -ne 'new-server') { throw 'Application file was not updated.' }
    if ((Get-Content (Join-Path $target 'index.html') -Raw).Trim() -ne 'new-index') { throw 'UI file was not updated.' }
    if ((Get-Content (Join-Path $target 'maps/manifest.json') -Raw).Trim() -ne 'user-manifest') { throw 'User map manifest was overwritten.' }
    if ((Get-Content (Join-Path $target 'maps/zero-dam.jpg') -Raw).Trim() -ne 'user-map-binary') { throw 'User map image was overwritten.' }
    if ((Get-Content (Join-Path $target 'data/radar-state.json') -Raw).Trim() -ne 'user-workspace') { throw 'User workspace was overwritten.' }
    if ((Get-Content (Join-Path $target 'data/point-research-leads.json') -Raw).Trim() -ne 'new-leads') { throw 'Updated app data was not copied.' }
    Write-Host 'PASS: updater refreshes app files and preserves local map assets/manifests/workspace.'
}
finally {
    Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue
}
