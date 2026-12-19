[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)]
  [string]$ArchivePath
)
$ErrorActionPreference = 'Stop'
$webRoot = $PSScriptRoot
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
  $currentLayers = @($current.layers)
  $packageLayers = @($package.layers)
  if ($packageLayers.Count -lt $currentLayers.Count) { throw "Package is incomplete: repo=$($currentLayers.Count), package=$($packageLayers.Count)" }

  $currentById = @{}
  $currentImages = @{}
  foreach ($layer in $currentLayers) {
    if (-not $layer.id -or $currentById.ContainsKey($layer.id)) { throw 'Current manifest has a missing or duplicate layer ID' }
    if (-not $layer.image -or $currentImages.ContainsKey($layer.image)) { throw 'Current manifest has a missing or duplicate image path' }
    $currentById[$layer.id] = $layer
    $currentImages[$layer.image] = $true
  }

  $packageIds = @{}
  $packageImages = @{}
  $mergedLayers = @($currentLayers)
  $copyPlan = New-Object 'System.Collections.Generic.List[object]'
  $matchedCurrent = 0
  foreach ($layer in $packageLayers) {
    if (-not $layer.id -or $packageIds.ContainsKey($layer.id)) { throw 'Package has a missing or duplicate layer ID' }
    if (-not $layer.image -or $packageImages.ContainsKey($layer.image)) { throw 'Package has a missing or duplicate image path' }
    $packageIds[$layer.id] = $true
    $packageImages[$layer.image] = $true
    if ($layer.map -notin @('零号大坝','长弓溪谷','航天基地','巴克什','潮汐监狱','AZ3核电站')) { throw "Unknown map for layer: $($layer.id)" }
    if (-not $layer.building -or -not $layer.floor) { throw "Missing building/floor metadata: $($layer.id)" }
    $width = 0; $height = 0
    if (-not [int]::TryParse([string]$layer.width, [ref]$width) -or $width -lt 1 -or -not [int]::TryParse([string]$layer.height, [ref]$height) -or $height -lt 1) { throw "Invalid image dimensions: $($layer.id)" }
    if ($layer.sha256 -notmatch '^[a-fA-F0-9]{64}$') { throw "Invalid SHA-256: $($layer.id)" }
    if ($layer.calibration -ne 'PENDING') { throw "Calibration must remain PENDING: $($layer.id)" }
    if ($layer.image -notmatch '^/maps/layers/([A-Za-z0-9_.-]+\.webp)$') { throw "Unsafe image path for $($layer.id): $($layer.image)" }
    $fileName = $Matches[1]
    if ($currentById.ContainsKey($layer.id)) {
      $existing = $currentById[$layer.id]
      if ($existing.sha256 -ne $layer.sha256 -or $existing.image -ne $layer.image -or $existing.width -ne $layer.width -or $existing.height -ne $layer.height -or $existing.map -ne $layer.map -or $existing.building -ne $layer.building -or $existing.floor -ne $layer.floor) {
        throw "Package/branch metadata conflict for layer: $($layer.id)"
      }
      $matchedCurrent++
    } else {
      if ($currentImages.ContainsKey($layer.image)) { throw "New layer reuses an existing image path: $($layer.id)" }
      $mergedLayers += $layer
    }
    $source = Join-Path $tempRoot ("web-radar/maps/layers/" + $fileName)
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Missing package image: $fileName" }
    $actualHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $layer.sha256.ToLowerInvariant()) { throw "SHA-256 mismatch for $($layer.id)" }
    $destination = Join-Path (Join-Path $webRoot 'maps/layers') $fileName
    if (Test-Path -LiteralPath $destination -PathType Leaf) {
      $existingHash = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
      if ($existingHash -ne $actualHash) { throw "Existing local image differs; refusing to overwrite: $fileName" }
    }
    $copyPlan.Add([pscustomobject]@{ Source=$source; Destination=$destination; Id=$layer.id })
  }
  if ($matchedCurrent -ne $currentLayers.Count) { throw "Package does not include every current branch layer: matched=$matchedCurrent, expected=$($currentLayers.Count)" }
  if ($copyPlan.Count -ne $packageLayers.Count -or $mergedLayers.Count -ne $packageLayers.Count) { throw 'Not every package layer was matched or added exactly once' }

  $destinationDir = Join-Path $webRoot 'maps/layers'
  New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null
  foreach ($item in $copyPlan) {
    Copy-Item -LiteralPath $item.Source -Destination $item.Destination
    Write-Host ("COPIED  " + $item.Id)
  }
  $current.layers = $mergedLayers
  foreach ($layer in $current.layers) { $layer.assetStatus = 'bundled-locally-uncommitted' }
  $json = $current | ConvertTo-Json -Depth 50
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($manifestPath, $json + [Environment]::NewLine, $utf8NoBom)
  Write-Host ("SUCCESS: " + $copyPlan.Count + " verified images copied; " + ($mergedLayers.Count - $currentLayers.Count) + " new overview layer(s) added.")
  Write-Host 'Next: run node web-radar/layer-asset-audit.mjs --strict, review git diff, then commit and push.'
  Write-Host 'All imported layers remain PENDING calibration. Overview images are not floor plans; no POIs or routes were added.'
}
finally {
  if (Test-Path -LiteralPath $tempRoot) { Remove-Item -LiteralPath $tempRoot -Recurse -Force }
}
