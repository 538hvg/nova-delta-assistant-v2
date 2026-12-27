[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)]
  [string]$ArchivePath
)
$ErrorActionPreference = 'Stop'
function Get-WebpDimensions([string]$Path) {
  $bytes = [System.IO.File]::ReadAllBytes($Path)
  if ($bytes.Length -lt 30 -or [System.Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'RIFF' -or [System.Text.Encoding]::ASCII.GetString($bytes,8,4) -ne 'WEBP') {
    throw "Not a valid WebP RIFF container: $Path"
  }
  $riffSize = [BitConverter]::ToUInt32($bytes,4)
  $riffEnd = [long]$riffSize + 8
  if ($riffSize -lt 4 -or $riffEnd -ne $bytes.Length) {
    throw "WebP RIFF length does not match file length: $Path"
  }
  $offset = 12
  while ($offset -lt $riffEnd) {
    if ([long]$offset + 8 -gt $riffEnd) { throw "Incomplete WebP chunk header: $Path" }
    $kind = [System.Text.Encoding]::ASCII.GetString($bytes,$offset,4)
    $size = [BitConverter]::ToUInt32($bytes,$offset+4)
    $start = $offset + 8
    $nextOffset = [long]$start + [long]$size + ([long]$size -band 1)
    if ($nextOffset -gt $riffEnd) { throw ("Truncated WebP chunk or missing padding " + $kind + ": " + $Path) }
    if ($kind -eq 'VP8X' -and $size -ge 10) {
      $dimensions = [pscustomobject]@{ Width=1 + [int]$bytes[$start+4] + ([int]$bytes[$start+5] -shl 8) + ([int]$bytes[$start+6] -shl 16); Height=1 + [int]$bytes[$start+7] + ([int]$bytes[$start+8] -shl 8) + ([int]$bytes[$start+9] -shl 16) }
      if ($dimensions.Width -lt 1 -or $dimensions.Height -lt 1) { throw "Invalid WebP dimensions: $Path" }
      return $dimensions
    }
    if ($kind -eq 'VP8 ' -and $size -ge 10 -and $bytes[$start+3] -eq 0x9d -and $bytes[$start+4] -eq 0x01 -and $bytes[$start+5] -eq 0x2a) {
      $dimensions = [pscustomobject]@{ Width=([BitConverter]::ToUInt16($bytes,$start+6) -band 0x3fff); Height=([BitConverter]::ToUInt16($bytes,$start+8) -band 0x3fff) }
      if ($dimensions.Width -lt 1 -or $dimensions.Height -lt 1) { throw "Invalid WebP dimensions: $Path" }
      return $dimensions
    }
    if ($kind -eq 'VP8L' -and $size -ge 5 -and $bytes[$start] -eq 0x2f) {
      $b1=[int]$bytes[$start+2]; $b2=[int]$bytes[$start+3]; $b3=[int]$bytes[$start+4]
      $dimensions = [pscustomobject]@{ Width=1 + [int]$bytes[$start+1] + (($b1 -band 0x3f) -shl 8); Height=1 + (($b1 -shr 6) -bor ($b2 -shl 2) -bor (($b3 -band 0x0f) -shl 10)) }
      if ($dimensions.Width -lt 1 -or $dimensions.Height -lt 1) { throw "Invalid WebP dimensions: $Path" }
      return $dimensions
    }
    $offset = [int]$nextOffset
  }
  throw "WebP dimensions not found: $Path"
}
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
    $actualDimensions = Get-WebpDimensions -Path $source
    if ($actualDimensions.Width -ne $width -or $actualDimensions.Height -ne $height) {
      throw ("WebP dimensions mismatch for " + $layer.id + ": expected " + $width + "x" + $height + ", got " + $actualDimensions.Width + "x" + $actualDimensions.Height)
    }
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

  # Stage the new manifest beside the live one so the final rename stays on the same volume.
  $manifestTemp = $manifestPath + '.tmp-' + [guid]::NewGuid().ToString('N')
  $manifestBackup = $manifestPath + '.bak-' + [guid]::NewGuid().ToString('N')
  $newlyCopied = New-Object 'System.Collections.Generic.List[string]'
  try {
    foreach ($item in $copyPlan) {
      if (-not (Test-Path -LiteralPath $item.Destination -PathType Leaf)) {
        # Record before copying so a partially-written file is also cleaned up on failure.
        $newlyCopied.Add($item.Destination)
        Copy-Item -LiteralPath $item.Source -Destination $item.Destination
      }
      Write-Host ("VERIFIED  " + $item.Id)
    }

    $current.layers = $mergedLayers
    foreach ($layer in $current.layers) { $layer.assetStatus = 'bundled-locally-uncommitted' }
    $json = $current | ConvertTo-Json -Depth 50
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($manifestTemp, $json + [Environment]::NewLine, $utf8NoBom)

    # Commit the manifest only after every image has been verified and staged.
    try {
      [System.IO.File]::Replace($manifestTemp, $manifestPath, $manifestBackup, $true)
    } catch {
      # Fallback for filesystems that do not support File.Replace.
      Move-Item -LiteralPath $manifestPath -Destination $manifestBackup
      try {
        Move-Item -LiteralPath $manifestTemp -Destination $manifestPath
      } catch {
        if (Test-Path -LiteralPath $manifestBackup) {
          Move-Item -LiteralPath $manifestBackup -Destination $manifestPath
        }
        throw
      }
    }
    if (Test-Path -LiteralPath $manifestBackup) {
      Remove-Item -LiteralPath $manifestBackup -Force -ErrorAction SilentlyContinue
    }
  } catch {
    foreach ($file in $newlyCopied) {
      if (Test-Path -LiteralPath $file -PathType Leaf) {
        Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
      }
    }
    if ((Test-Path -LiteralPath $manifestBackup) -and -not (Test-Path -LiteralPath $manifestPath)) {
      Move-Item -LiteralPath $manifestBackup -Destination $manifestPath -ErrorAction SilentlyContinue
    }
    throw
  } finally {
    if (Test-Path -LiteralPath $manifestTemp) {
      Remove-Item -LiteralPath $manifestTemp -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path -LiteralPath $manifestBackup) {
      Remove-Item -LiteralPath $manifestBackup -Force -ErrorAction SilentlyContinue
    }
  }

  Write-Host ("SUCCESS: " + $copyPlan.Count + " verified WebP images staged; " + ($mergedLayers.Count - $currentLayers.Count) + " new layer(s) added.")
  Write-Host 'The manifest was replaced only after all image hashes and dimensions passed.'
  Write-Host 'All imported layers remain PENDING calibration. Overview images are not floor plans; no POIs or routes were added.'
}
finally {
  if (Test-Path -LiteralPath $tempRoot) { Remove-Item -LiteralPath $tempRoot -Recurse -Force }
}
