[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)]
  [string]$ArchivePath
)
$ErrorActionPreference = 'Stop'
$webRoot = $PSScriptRoot
$repoRoot = Split-Path -Parent $webRoot
$manifestPath = Join-Path $webRoot 'maps/layers.manifest.json'
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ('nova-layer-import-' + [guid]::NewGuid().ToString('N'))
try {
  if (-not (Test-Path -LiteralPath $ArchivePath -PathType Leaf)) { throw "Archive not found: $ArchivePath" }
  if (-not (Test-Path -LiteralPath $manifestPath -PathType Leaf)) { throw "Current layer manifest not found: $manifestPath" }
  Expand-Archive -LiteralPath (Resolve-Path -LiteralPath $ArchivePath).Path -DestinationPath $tempRoot
  $packageManifestPath = Join-Path $tempRoot 'web-radar/maps/layers.manifest.json'
  if (-not (Test-Path -LiteralPath $packageManifestPath -PathType Leaf)) { throw 'Package does not contain web-radar/maps/layers.manifest.json' }
  $current = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  $package = Get-Content -LiteralPath $packageManifestPath -Raw | ConvertFrom-Json
  if ($current.schemaVersion -ne 1 -or $package.schemaVersion -ne 1) { throw 'Unsupported layer manifest schema' }
  if ($current.layers.Count -ne $package.layers.Count) { throw "Layer count mismatch: repo=$($current.layers.Count), package=$($package.layers.Count)" }
  $currentById = @{}
  foreach ($layer in $current.layers) { $currentById[$layer.id] = $layer }
  $copyPlan = @()
  foreach ($layer in $package.layers) {
    if (-not $currentById.ContainsKey($layer.id)) { throw "Package contains unknown layer ID: $($layer.id)" }
    $existing = $currentById[$layer.id]
    if ($existing.sha256 -ne $layer.sha256 -or $existing.image -ne $layer.image -or $existing.width -ne $layer.width -or $existing.height -ne $layer.height) {
      throw "Package/branch metadata conflict for layer: $($layer.id)"
    }
    if ($layer.image -notmatch '^/maps/layers/([A-Za-z0-9_.-]+\.webp)$') { throw "Unsafe image path for $($layer.id): $($layer.image)" }
    $fileName = $Matches[1]
    $source = Join-Path $tempRoot ("web-radar/maps/layers/" + $fileName)
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Missing package image: $fileName" }
    $actualHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $layer.sha256.ToLowerInvariant()) { throw "SHA-256 mismatch for $($layer.id)" }
    $copyPlan += [pscustomobject]@{ Source=$source; Destination=(Join-Path $webRoot ("maps/layers/" + $fileName)); Id=$layer.id }
  }
  if ($copyPlan.Count -ne $current.layers.Count) { throw 'Not every registered layer was matched to a verified image' }
  $destinationDir = Join-Path $webRoot 'maps/layers'
  New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null
  foreach ($item in $copyPlan) {
    Copy-Item -LiteralPath $item.Source -Destination $item.Destination -Force
    Write-Host ("COPIED  " + $item.Id)
  }
  foreach ($layer in $current.layers) { $layer.assetStatus = 'bundled-locally-uncommitted' }
  $json = $current | ConvertTo-Json -Depth 50
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($manifestPath, $json + [Environment]::NewLine, $utf8NoBom)
  Write-Host ("SUCCESS: " + $copyPlan.Count + " verified floor images copied.")
  Write-Host 'Next: review git diff, run node web-radar/layer-asset-audit.mjs --strict, then commit and push.'
  Write-Host 'Calibration remains PENDING. This import does not add POIs or verified routes.'
}
finally {
  if (Test-Path -LiteralPath $tempRoot) { Remove-Item -LiteralPath $tempRoot -Recurse -Force }
}
