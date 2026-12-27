$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$sourceMaps = Join-Path $PSScriptRoot 'maps'
$sourceImporter = Join-Path $PSScriptRoot 'import-user-map-assets.ps1'
$mapNames = @('零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站')

function New-JpegHeader {
  [byte[]]@(255,216,255,192,0,11,8,16,0,16,0,1,1,17,0)
}
function New-PngHeader {
  [byte[]]@(137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,16,0,0,0,16,0,8,2,0,0,0,0,0,0,0)
}
function New-FixtureArchive([string]$workspace, [bool]$duplicateLayer = $false) {
  $root = Join-Path $workspace 'fixture'
  $baseDir = Join-Path $root 'AI超清4x/底图'
  $floorDir = Join-Path $root 'AI超清4x/楼层图'
  New-Item -ItemType Directory -Force -Path $baseDir,$floorDir | Out-Null
  foreach ($name in $mapNames) {
    [IO.File]::WriteAllBytes((Join-Path $baseDir ($name + '_烽火地带底图.jpg')), (New-JpegHeader))
  }
  $manifest = Get-Content -LiteralPath (Join-Path $sourceMaps 'layers.manifest.json') -Raw | ConvertFrom-Json
  foreach ($layer in $manifest.layers) {
    $filename = [IO.Path]::GetFileNameWithoutExtension([string]$layer.originalName) + '.jpg'
    [IO.File]::WriteAllBytes((Join-Path $floorDir $filename), (New-PngHeader))
  }
  if ($duplicateLayer) {
    $first = [string]$manifest.layers[0].originalName
    $stem = [IO.Path]::GetFileNameWithoutExtension($first)
    [IO.File]::WriteAllBytes((Join-Path $floorDir ($stem + '.png')), (New-PngHeader))
  }
  $archive = Join-Path $workspace 'fixture.zip'
  Compress-Archive -Path (Join-Path $root '*') -DestinationPath $archive -Force
  return $archive
}
function New-ImporterWorkspace([string]$path) {
  New-Item -ItemType Directory -Force -Path $path,(Join-Path $path 'maps') | Out-Null
  Copy-Item -LiteralPath $sourceImporter -Destination (Join-Path $path 'import-user-map-assets.ps1')
  $mapPath = Join-Path $path 'maps/manifest.json'
  $layerPath = Join-Path $path 'maps/layers.manifest.json'
  Copy-Item -LiteralPath (Join-Path $sourceMaps 'manifest.json') -Destination $mapPath
  Copy-Item -LiteralPath (Join-Path $sourceMaps 'layers.manifest.json') -Destination $layerPath
  # Seed unknown/custom fields to prove import updates preserve user metadata.
  $mapData = Get-Content -LiteralPath $mapPath -Raw | ConvertFrom-Json
  $mapData | Add-Member -NotePropertyName 'customMetadata' -NotePropertyValue @{ ownerTag = 'keep-map-meta'; revision = 17 } -Force
  $mapData.maps.'零号大坝' | Add-Member -NotePropertyName 'userNote' -NotePropertyValue 'keep-this-map-note' -Force
  $layerData = Get-Content -LiteralPath $layerPath -Raw | ConvertFrom-Json
  $layerData | Add-Member -NotePropertyName 'customMetadata' -NotePropertyValue @{ ownerTag = 'keep-layer-meta'; revision = 23 } -Force
  $layerData.layers[0] | Add-Member -NotePropertyName 'userNote' -NotePropertyValue 'keep-this-layer-note' -Force
  $utf8 = New-Object Text.UTF8Encoding($false)
  [IO.File]::WriteAllText($mapPath, ($mapData | ConvertTo-Json -Depth 50), $utf8)
  [IO.File]::WriteAllText($layerPath, ($layerData | ConvertTo-Json -Depth 50), $utf8)
}

$temp = Join-Path ([IO.Path]::GetTempPath()) ('nova-user-import-test-' + [guid]::NewGuid().ToString('N'))
try {
  New-Item -ItemType Directory -Path $temp | Out-Null

  $positive = Join-Path $temp 'positive'
  New-ImporterWorkspace $positive
  $archive = New-FixtureArchive $positive
  & (Join-Path $positive 'import-user-map-assets.ps1') -ArchivePath $archive

  $mapManifest = Get-Content -LiteralPath (Join-Path $positive 'maps/manifest.json') -Raw | ConvertFrom-Json
  $layerManifest = Get-Content -LiteralPath (Join-Path $positive 'maps/layers.manifest.json') -Raw | ConvertFrom-Json
  if ($mapManifest.customMetadata.ownerTag -ne 'keep-map-meta' -or
      $mapManifest.customMetadata.revision -ne 17 -or
      $mapManifest.maps.'零号大坝'.userNote -ne 'keep-this-map-note') {
    throw 'Basemap import discarded user-defined manifest fields.'
  }
  if ($layerManifest.customMetadata.ownerTag -ne 'keep-layer-meta' -or
      $layerManifest.customMetadata.revision -ne 23 -or
      $layerManifest.layers[0].userNote -ne 'keep-this-layer-note') {
    throw 'Layer import discarded user-defined manifest fields.'
  }
  foreach ($name in $mapNames) {
    if ($null -eq $mapManifest.maps.PSObject.Properties[$name]) { throw "Missing basemap manifest entry: $name" }
  }
  foreach ($name in $mapNames) {
    $entry = $mapManifest.maps.$name
    if ($entry.width -ne 4096 -or $entry.height -ne 4096 -or $entry.sha256 -notmatch '^[a-f0-9]{64}$') {
      throw "Basemap manifest was not updated correctly: $name"
    }
    $expectedBasemapPath = Join-Path $positive ('maps/' + [IO.Path]::GetFileName([string]$entry.image))
    if (!(Test-Path -LiteralPath $expectedBasemapPath -PathType Leaf)) {
      $actualFiles = @(Get-ChildItem -LiteralPath (Join-Path $positive 'maps') -File | ForEach-Object { $_.Name }) -join ','
      throw "Basemap file was not copied: $name; manifest image='$($entry.image)'; expected='$expectedBasemapPath'; actual='$actualFiles'"
    }
  }
  if (@($layerManifest.layers).Count -ne 24) { throw 'Expected 24 imported floor layers.' }
  foreach ($layer in $layerManifest.layers) {
    if ($layer.calibration -ne 'PENDING' -or $layer.assetStatus -ne 'bundled-locally-uncommitted' -or
        $layer.image -notmatch '^/maps/layers/.+\.png$' -or $layer.sha256 -notmatch '^[a-f0-9]{64}$') {
      throw "Floor-layer manifest was not updated safely: $($layer.id)"
    }
    if (!(Test-Path -LiteralPath (Join-Path $positive ('maps/layers/' + $layer.id + '.png')))) {
      throw "Floor-layer file was not copied: $($layer.id)"
    }
  }
  $basemapFiles = @(Get-ChildItem -LiteralPath (Join-Path $positive 'maps') -File | Where-Object { $_.Extension -in @('.jpg','.jpeg') })
  $floorFiles = @(Get-ChildItem -LiteralPath (Join-Path $positive 'maps/layers') -File)
  if ($basemapFiles.Count -ne 6 -or $floorFiles.Count -ne 24) { throw 'Imported file counts are incorrect.' }

  $negative = Join-Path $temp 'duplicate'
  New-ImporterWorkspace $negative
  $badArchive = New-FixtureArchive $negative $true
  $failed = $false
  try {
    & (Join-Path $negative 'import-user-map-assets.ps1') -ArchivePath $badArchive
  } catch {
    $failed = $_.Exception.Message -match 'Expected exactly one floor image'
  }
  if (!$failed) { throw 'Duplicate floor source was not rejected.' }
  if (Test-Path -LiteralPath (Join-Path $negative 'maps/layers')) {
    throw 'Importer copied files before completing duplicate-source preflight.'
  }

  $rollback = Join-Path $temp 'rollback'
  New-ImporterWorkspace $rollback
  $rollbackArchive = New-FixtureArchive $rollback
  $mapBefore = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $rollback 'maps/manifest.json')))
  $layersBefore = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $rollback 'maps/layers.manifest.json')))
  $env:NOVA_IMPORT_TEST_FAIL_AFTER_ASSET_COMMIT = '1'
  $rollbackFailed = $false
  try {
    & (Join-Path $rollback 'import-user-map-assets.ps1') -ArchivePath $rollbackArchive
  } catch {
    $rollbackFailed = $_.Exception.Message -match 'rolled back'
  } finally {
    Remove-Item Env:NOVA_IMPORT_TEST_FAIL_AFTER_ASSET_COMMIT -ErrorAction SilentlyContinue
  }
  if (!$rollbackFailed) { throw 'Simulated post-copy failure did not report a completed rollback.' }
  if (([Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $rollback 'maps/manifest.json')))) -ne $mapBefore) {
    throw 'Rollback did not preserve the original basemap manifest bytes.'
  }
  if (([Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $rollback 'maps/layers.manifest.json')))) -ne $layersBefore) {
    throw 'Rollback did not preserve the original floor-layer manifest bytes.'
  }
  if (Test-Path -LiteralPath (Join-Path $rollback 'maps/layers')) {
    throw 'Rollback left newly imported floor assets behind.'
  }
  if (@(Get-ChildItem -LiteralPath (Join-Path $rollback 'maps') -File | Where-Object { $_.Extension -in @('.jpg','.jpeg') }).Count -ne 0) {
    throw 'Rollback left newly imported basemap files behind.'
  }

  $zipSafe = Join-Path $temp 'zip-safe'
  New-ImporterWorkspace $zipSafe
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $unsafeArchive = Join-Path $zipSafe 'unsafe.zip'
  $stream = [IO.File]::Open($unsafeArchive, [IO.FileMode]::CreateNew)
  try {
    $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
    try {
      $entry = $zip.CreateEntry('../escape.txt')
      $writer = [IO.StreamWriter]::new($entry.Open())
      try { $writer.Write('must-not-extract') } finally { $writer.Dispose() }
    } finally { $zip.Dispose() }
  } finally { $stream.Dispose() }
  $zipRejected = $false
  try {
    & (Join-Path $zipSafe 'import-user-map-assets.ps1') -ArchivePath $unsafeArchive
  } catch {
    $zipRejected = $_.Exception.Message -match 'Unsafe ZIP entry path'
  }
  if (!$zipRejected) { throw 'ZIP path traversal entry was not rejected before extraction.' }
  if (Test-Path -LiteralPath (Join-Path $zipSafe 'maps/layers')) {
    throw 'Unsafe ZIP archive created imported map files before rejection.'
  }

  Write-Host 'PASS: importer preserves custom manifest fields, validates ZIP paths, rolls back partial imports, imports valid fixtures, and rejects duplicate or traversal inputs before copying.'
} finally {
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
}