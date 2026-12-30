[CmdletBinding()]
param(
    [string]$OutputPath = ''
)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$mapsDir = Join-Path $root 'maps'
$baseManifestPath = Join-Path $mapsDir 'manifest.json'
$layerManifestPath = Join-Path $mapsDir 'layers.manifest.json'
if (!(Test-Path -LiteralPath $baseManifestPath -PathType Leaf) -or !(Test-Path -LiteralPath $layerManifestPath -PathType Leaf)) {
    throw 'Map manifests are missing. Run the local map importer first.'
}
$baseManifest = Get-Content -LiteralPath $baseManifestPath -Raw | ConvertFrom-Json
$layerManifest = Get-Content -LiteralPath $layerManifestPath -Raw | ConvertFrom-Json
$baseEntries = @($baseManifest.maps.PSObject.Properties)
$layers = @($layerManifest.layers)
if ($baseEntries.Count -ne 6) { throw "Expected exactly six basemaps; found $($baseEntries.Count)." }
if ($layers.Count -ne 24) { throw "Expected exactly 24 floor layers; found $($layers.Count)." }
if ($layerManifest.schemaVersion -ne 1) { throw 'Unsupported floor manifest schema.' }

function Get-ImageDimensions([string]$Path) {
    $bytes = [IO.File]::ReadAllBytes($Path)
    $extension = [IO.Path]::GetExtension($Path).ToLowerInvariant()
    if ($extension -in @('.jpg', '.jpeg')) {
        if ($bytes.Length -lt 4 -or $bytes[0] -ne 255 -or $bytes[1] -ne 216) { throw "Invalid JPEG: $Path" }
        $sof = @(192,193,194,195,197,198,199,201,202,203,205,206,207)
        $i = 2
        while ($i + 4 -le $bytes.Length) {
            if ($bytes[$i] -ne 255) { $i++; continue }
            while ($i -lt $bytes.Length -and $bytes[$i] -eq 255) { $i++ }
            if ($i -ge $bytes.Length) { break }
            $marker = [int]$bytes[$i]; $i++
            if ($marker -eq 217 -or $marker -eq 218) { break }
            if ($marker -eq 1 -or ($marker -ge 208 -and $marker -le 215)) { continue }
            if ($i + 2 -gt $bytes.Length) { break }
            $length = ([int]$bytes[$i] -shl 8) -bor [int]$bytes[$i + 1]
            if ($length -lt 2 -or $i + $length -gt $bytes.Length) { break }
            if ($marker -in $sof) {
                if ($length -lt 7) { throw "Invalid JPEG frame: $Path" }
                return @{ width = (([int]$bytes[$i + 5] -shl 8) -bor [int]$bytes[$i + 6]); height = (([int]$bytes[$i + 3] -shl 8) -bor [int]$bytes[$i + 4]) }
            }
            $i += $length
        }
        throw "JPEG dimensions not found: $Path"
    }
    if ($extension -eq '.png') {
        if ($bytes.Length -lt 29 -or $bytes[0] -ne 137 -or [Text.Encoding]::ASCII.GetString($bytes,1,3) -ne 'PNG' -or [Text.Encoding]::ASCII.GetString($bytes,12,4) -ne 'IHDR') {
            throw "Invalid PNG/IHDR: $Path"
        }
        $width = [int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($bytes,16))
        $height = [int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($bytes,20))
        if ($width -lt 1 -or $height -lt 1) { throw "Invalid PNG dimensions: $Path" }
        return @{ width = $width; height = $height }
    }
    throw "Unsupported local image format '$extension' (use JPEG basemaps and PNG floor images): $Path"
}
function Assert-Image([string]$RelativeUrl, [string]$Kind, [int]$ExpectedWidth, [int]$ExpectedHeight, [string]$ExpectedHash) {
    $prefix = if ($Kind -eq 'basemap') { '/maps/' } else { '/maps/layers/' }
    if ([string]::IsNullOrWhiteSpace($RelativeUrl) -or !$RelativeUrl.StartsWith($prefix,[StringComparison]::Ordinal) -or $RelativeUrl.Contains('..') -or $RelativeUrl.Contains('\')) {
        throw "Unsafe $Kind image path: $RelativeUrl"
    }
    $relative = $RelativeUrl.TrimStart('/') -replace '/', [IO.Path]::DirectorySeparatorChar
    $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
    if (!$file.StartsWith($mapsDir + [IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw "Image escapes maps directory: $RelativeUrl" }
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing local $Kind image: $RelativeUrl" }
    if ($Kind -eq 'basemap' -and [IO.Path]::GetExtension($file).ToLowerInvariant() -notin @('.jpg','.jpeg')) { throw "Basemap must be JPEG: $RelativeUrl" }
    if ($Kind -eq 'floor' -and [IO.Path]::GetExtension($file).ToLowerInvariant() -ne '.png') { throw "Floor image must be PNG in this local package: $RelativeUrl" }
    $actual = Get-ImageDimensions $file
    if ($actual.width -ne $ExpectedWidth -or $actual.height -ne $ExpectedHeight) { throw "$Kind dimensions mismatch for $RelativeUrl; expected $ExpectedWidth x $ExpectedHeight, got $($actual.width)x$($actual.height)." }
    if ($ExpectedHash -notmatch '^[a-f0-9]{64}$') { throw "$Kind SHA-256 is missing or invalid: $RelativeUrl" }
    $actualHash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $ExpectedHash.ToLowerInvariant()) { throw "$Kind SHA-256 mismatch: $RelativeUrl" }
    return $file
}

$validated = 0
foreach ($entry in $baseEntries) {
    $map = $entry.Value
    [void](Assert-Image ([string]$map.image) 'basemap' ([int]$map.width) ([int]$map.height) ([string]$map.sha256))
    $validated++
}
$seenIds = @{}
foreach ($layer in $layers) {
    if ($layer.calibration -ne 'PENDING') { throw "Refusing to package unverified calibration state: $($layer.id)" }
    if ($layer.assetStatus -ne 'bundled-locally-uncommitted') { throw "Layer $($layer.id) is not marked as a locally bundled asset." }
    if ($seenIds.ContainsKey([string]$layer.id)) { throw "Duplicate layer id: $($layer.id)" }
    $seenIds[[string]$layer.id] = $true
    [void](Assert-Image ([string]$layer.image) 'floor' ([int]$layer.width) ([int]$layer.height) ([string]$layer.sha256))
    $validated++
}
if ($validated -ne 30) { throw "Expected to validate 30 map images; validated $validated." }

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path (Split-Path -Parent $root) 'NOVA-Web-Radar-with-local-maps.zip'
}
$outputFull = [IO.Path]::GetFullPath($OutputPath)
if ($outputFull.StartsWith($root.TrimEnd('\') + '\',[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Output ZIP must be outside the source project folder.'
}
$outputDirectory = Split-Path -Parent $outputFull
if (!(Test-Path -LiteralPath $outputDirectory -PathType Container)) { New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null }
$stage = Join-Path ([IO.Path]::GetTempPath()) ('nova-local-release-' + [guid]::NewGuid().ToString('N'))
try {
    New-Item -ItemType Directory -Path $stage -Force | Out-Null
    Get-ChildItem -LiteralPath $root -File -Recurse -Force | ForEach-Object {
        $relative = $_.FullName.Substring($root.Length).TrimStart('\','/')
        $parts = $relative -split '[\\/]'
        if ($parts -contains '.git' -or $parts -contains 'node_modules' -or $parts -contains '.cache') { return }
        if ($parts[0] -eq 'data' -and $parts[-1] -eq 'radar-state.json') { return }
        if ($_.Extension -in @('.log','.tmp','.bak')) { return }
        $destination = Join-Path $stage $relative
        $directory = Split-Path -Parent $destination
        if (!(Test-Path -LiteralPath $directory -PathType Container)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
        Copy-Item -LiteralPath $_.FullName -Destination $destination -Force
    }
    if (Test-Path -LiteralPath $outputFull) { Remove-Item -LiteralPath $outputFull -Force }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($stage,$outputFull,[IO.Compression.CompressionLevel]::Optimal,$false)
    $zip = [IO.Compression.ZipFile]::OpenRead($outputFull)
    try {
        $names = @($zip.Entries | ForEach-Object { $_.FullName.Replace('\','/') })
        foreach ($entry in @('maps/manifest.json','maps/layers.manifest.json','server.mjs','启动雷达.bat')) {
            if ($names -notcontains $entry) { throw "Built ZIP is missing required file: $entry" }
        }
        if ($names -contains 'data/radar-state.json') { throw 'Personal radar workspace state must not be included.' }
        $imageEntries = @($names | Where-Object { $_ -match '^maps/(?!manifest\.json$|layers\.manifest\.json$).+\.(jpg|jpeg|png)$' })
        if ($imageEntries.Count -ne 30) { throw "Built ZIP must contain exactly 30 map images; found $($imageEntries.Count)." }
    } finally { $zip.Dispose() }
    Write-Host "SUCCESS: built $outputFull"
    Write-Host 'Validated: 6 basemaps + 24 floor images; SHA-256 and dimensions match.'
    Write-Host 'Calibration remains PENDING. Personal workspace state was excluded.'
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
}