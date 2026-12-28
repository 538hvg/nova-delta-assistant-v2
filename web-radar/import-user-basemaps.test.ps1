$ErrorActionPreference='Stop'
$work=Join-Path ([IO.Path]::GetTempPath()) ('nova-basemap-test-'+[guid]::NewGuid().ToString('N'))
try{
 $project=Join-Path $work 'project';$maps=Join-Path $project 'maps'
 New-Item -ItemType Directory -Force -Path $maps|Out-Null
 $names=@('零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站')
 $mapObject=[ordered]@{}
 foreach($name in $names){$mapObject[$name]=[ordered]@{image='';width=0;height=0;sha256='';source='';assetStatus='missing'}}
 @{maps=$mapObject}|ConvertTo-Json -Depth 10|Set-Content -LiteralPath (Join-Path $maps 'manifest.json') -Encoding utf8
 Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'import-user-basemaps.ps1') -Destination $project
 $validZip=Join-Path $work 'valid.zip'
 Add-Type -AssemblyName System.IO.Compression
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $jpeg=[byte[]]@(0xFF,0xD8,0xFF,0xC0,0x00,0x11,0x08,0x10,0x00,0x10,0x00,0x03,0x01,0x11,0x00,0x02,0x11,0x00,0x03,0x11,0x00,0xFF,0xD9)
 $archive=[IO.Compression.ZipFile]::Open($validZip,[IO.Compression.ZipArchiveMode]::Create)
 try{
  foreach($name in $names){
   $entry=$archive.CreateEntry("AI超清4x/底图/$name-4096.jpg")
   $stream=$entry.Open()
   try{$stream.Write($jpeg,0,$jpeg.Length)}finally{$stream.Dispose()}
  }
 }finally{$archive.Dispose()}
 & (Join-Path $project 'import-user-basemaps.ps1') -ArchivePath $validZip
 $manifest=Get-Content -LiteralPath (Join-Path $maps 'manifest.json') -Raw|ConvertFrom-Json
 foreach($name in $names){
  $entry=$manifest.maps.$name
  if($entry.width -ne 4096 -or $entry.height -ne 4096){throw "Wrong dimensions in manifest: $name"}
  $path=Join-Path $maps ([IO.Path]::GetFileName($entry.image))
  if(!(Test-Path -LiteralPath $path)){throw "Missing imported basemap: $name"}
  $hash=(Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  if($entry.sha256 -ne $hash){throw "Manifest hash mismatch: $name"}
 }
 # Idempotent re-import must accept identical files.
 & (Join-Path $project 'import-user-basemaps.ps1') -ArchivePath $validZip
 $before=[IO.File]::ReadAllText((Join-Path $maps 'manifest.json'))
 $badZip=Join-Path $work 'incomplete.zip'
 $bad=[IO.Compression.ZipFile]::Open($badZip,[IO.Compression.ZipArchiveMode]::Create)
 try{
  foreach($name in $names|Select-Object -First 5){
   $entry=$bad.CreateEntry("AI超清4x/底图/$name-4096.jpg");$stream=$entry.Open()
   try{$stream.Write($jpeg,0,$jpeg.Length)}finally{$stream.Dispose()}
  }
 }finally{$bad.Dispose()}
 $failed=$false
 try{& (Join-Path $project 'import-user-basemaps.ps1') -ArchivePath $badZip}catch{$failed=$true}
 if(!$failed){throw 'Importer unexpectedly accepted an incomplete five-map archive.'}
 $after=[IO.File]::ReadAllText((Join-Path $maps 'manifest.json'))
 if($before -ne $after){throw 'Manifest changed after rejected archive.'}
 $wrongZip=Join-Path $work 'wrong-dimensions.zip'
 $wrong=[IO.Compression.ZipFile]::Open($wrongZip,[IO.Compression.ZipArchiveMode]::Create)
 $wrongJpeg=[byte[]]@(0xFF,0xD8,0xFF,0xC0,0x00,0x11,0x08,0x08,0x00,0x08,0x00,0x03,0x01,0x11,0x00,0x02,0x11,0x00,0x03,0x11,0x00,0xFF,0xD9)
 try{
  foreach($name in $names){
   $entry=$wrong.CreateEntry("AI超清4x/底图/$name-4096.jpg");$stream=$entry.Open()
   try{$bytes=if($name -eq $names[0]){$wrongJpeg}else{$jpeg};$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
  }
 }finally{$wrong.Dispose()}
 $failed=$false
 try{& (Join-Path $project 'import-user-basemaps.ps1') -ArchivePath $wrongZip}catch{$failed=$true}
 if(!$failed){throw 'Importer unexpectedly accepted a basemap with incorrect dimensions.'}
 $after=[IO.File]::ReadAllText((Join-Path $maps 'manifest.json'))
 if($before -ne $after){throw 'Manifest changed after wrong-dimension archive.'}
 if(@(Get-ChildItem -LiteralPath $maps -Filter '*.jpg' -File).Count -ne 6){throw 'Invalid archive left unexpected basemap files behind.'}
 Write-Host 'PASS: six-map import, dimensions, SHA-256, idempotency, and invalid-archive rejection.'
}finally{
 if(Test-Path -LiteralPath $work){Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue}
}
