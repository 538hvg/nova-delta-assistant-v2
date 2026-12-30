[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$TargetPath
)

$ErrorActionPreference = 'Stop'
$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$targetRoot = [System.IO.Path]::GetFullPath($TargetPath)

if (-not (Test-Path -LiteralPath $targetRoot -PathType Container)) {
    throw "Target folder does not exist: $targetRoot"
}
if ($sourceRoot.TrimEnd('\') -eq $targetRoot.TrimEnd('\')) {
    throw 'The package folder and target folder must be different.'
}
if (-not (Test-Path -LiteralPath (Join-Path $targetRoot 'server.mjs') -PathType Leaf)) {
    throw "Target does not look like an existing NOVA installation (server.mjs missing): $targetRoot"
}

$copied = 0
$preserved = 0
$files = Get-ChildItem -LiteralPath $sourceRoot -File -Recurse -Force

foreach ($file in $files) {
    $relative = $file.FullName.Substring($sourceRoot.Length).TrimStart('\', '/')
    $parts = $relative -split '[\\/]'

    # The user's imported maps, floor images, and their manifests are local assets.
    # Keep the entire maps tree untouched; this package intentionally carries no map binaries.
    if ($parts[0] -eq 'maps') {
        $preserved++
        continue
    }

    # This file is the live server workspace and must never be replaced by a release package.
    if ($parts[0] -eq 'data' -and $parts[-1] -eq 'radar-state.json') {
        $preserved++
        continue
    }

    if ($parts -contains '.git' -or $parts -contains 'node_modules') {
        $preserved++
        continue
    }

    $destination = Join-Path $targetRoot $relative
    $destinationDirectory = Split-Path -Parent $destination
    if (-not (Test-Path -LiteralPath $destinationDirectory -PathType Container)) {
        New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null
    }
    Copy-Item -LiteralPath $file.FullName -Destination $destination -Force
    $copied++
}

Write-Host "NOVA update complete. Updated files: $copied. Preserved local files/assets: $preserved."
Write-Host "Map images, map manifests, and data/radar-state.json were not overwritten."
