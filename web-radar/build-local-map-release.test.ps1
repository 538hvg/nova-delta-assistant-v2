$ErrorActionPreference = 'Stop'
$temporary = Join-Path ([IO.Path]::GetTempPath()) ('nova-local-package-test-' + [guid]::NewGuid().ToString('N'))
$fixture = Join-Path $temporary 'project'
$output = Join-Path $temporary 'NOVA-Web-Radar-with-local-maps.zip'
try {
    $maps = Join-Path $fixture 'maps'
    $layersDir = Join-Path $maps 'layers'
    New-Item -ItemType Directory -Path $layersDir -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'build-local-map-release.ps1') -Destination $fixture
    Set-Content -LiteralPath (Join-Path $fixture 'server.mjs') -Value 'export {};'
    Set-Content -LiteralPath (Join-Path $fixture '启动雷达.bat') -Value '@echo off'
    New-Item -ItemType Directory -Path (Join-Path $fixture 'data') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $fixture 'data/radar-state.json') -Value '{"private":true}'

    $jpeg = [byte[]]@(255,216,255,192,0,11,8,0,3,0,2,1,1,17,0)
    $png = New-Object byte[] 29
    $png[0]=137; $png[1]=80; $png[2]=78; $png[3]=71; $png[4]=13; $png[5]=10; $png[6]=26; $png[7]=10
    $png[11]=13; $png[12]=73; $png[13]=72; $png[14]=68; $png[15]=82
    [Array]::Copy([BitConverter]::GetBytes([Net.IPAddress]::HostToNetworkOrder([int]2)),0,$png,16,4)
    [Array]::Copy([BitConverter]::GetBytes([Net.IPAddress]::HostToNetworkOrder([int]3)),0,$png,20,4)

    $mapObject = [ordered]@{}
    foreach ($name in @('零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站')) {
        $fileName = 'base-' + $mapObject.Count + '.jpg'
        $file = Join-Path $maps $fileName
        [IO.File]::WriteAllBytes($file,$jpeg)
        $mapObject[$name] = @{ image='/maps/'+$fileName; width=2; height=3; sha256=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() }
    }
    $layerList = @()
    for ($i=0; $i -lt 24; $i++) {
        $id = 'test-layer-' + $i
        $fileName = $id + '.png'
        $file = Join-Path $layersDir $fileName
        [IO.File]::WriteAllBytes($file,$png)
        $layerList += @{ id=$id; map='零号大坝'; building='测试'; floor='1F'; image='/maps/layers/'+$fileName; width=2; height=3; sha256=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant(); calibration='PENDING'; assetStatus='bundled-locally-uncommitted' }
    }
    @{ schemaVersion=1; maps=$mapObject } | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $maps 'manifest.json') -Encoding utf8
    @{ schemaVersion=1; layers=$layerList } | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath (Join-Path $maps 'layers.manifest.json') -Encoding utf8

    & (Join-Path $fixture 'build-local-map-release.ps1') -OutputPath $output
    if (!(Test-Path -LiteralPath $output -PathType Leaf)) { throw 'Local map package ZIP was not created.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($output)
    try {
        $entries = @($zip.Entries | ForEach-Object { $_.FullName.Replace('\','/') })
        $images = @($entries | Where-Object { $_ -match '^maps/(?!manifest\.json$|layers\.manifest\.json$).+\.(jpg|jpeg|png)$' })
        if ($images.Count -ne 30) { throw "Expected 30 packaged images; found $($images.Count)." }
        if ($entries -contains 'data/radar-state.json') { throw 'Personal workspace state leaked into ZIP.' }
    } finally { $zip.Dispose() }
    Write-Host 'PASS: local-map release ZIP includes 30 verified images and excludes personal workspace state.'
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction SilentlyContinue }
}