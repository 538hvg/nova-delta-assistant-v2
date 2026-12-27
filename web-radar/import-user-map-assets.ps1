[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$ArchivePath)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$mapsDir=Join-Path $root 'maps'
$layersDir=Join-Path $mapsDir 'layers'
$mapManifestPath=Join-Path $mapsDir 'manifest.json'
$layerManifestPath=Join-Path $mapsDir 'layers.manifest.json'
$tmp=Join-Path ([IO.Path]::GetTempPath()) ('nova-assets-'+[guid]::NewGuid().ToString('N'))
function Hash([string]$p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant()}
function PngSize([string]$p){
 $b=[IO.File]::ReadAllBytes($p)
 if($b.Length -lt 29 -or $b[0] -ne 137 -or [Text.Encoding]::ASCII.GetString($b,1,3) -ne 'PNG' -or $b[4] -ne 13 -or $b[5] -ne 10 -or $b[6] -ne 26 -or $b[7] -ne 10 -or [Text.Encoding]::ASCII.GetString($b,12,4) -ne 'IHDR'){throw "Invalid PNG signature or IHDR: $p"}
 $w=[int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($b,16))
 $h=[int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($b,20))
 if($w -lt 1 -or $h -lt 1){throw "Invalid PNG dimensions: $p"}
 return @{width=$w;height=$h}
}
function JpegSize([string]$p){
 $b=[IO.File]::ReadAllBytes($p)
 if($b.Length -lt 4 -or $b[0] -ne 255 -or $b[1] -ne 216){throw "Not JPEG: $p"}
 $sof=@(192,193,194,195,197,198,199,201,202,203,205,206,207);$i=2
 while($i+4 -le $b.Length){
  if($b[$i] -ne 255){$i++;continue}
  while($i -lt $b.Length -and $b[$i] -eq 255){$i++}
  if($i -ge $b.Length){break}
  $m=[int]$b[$i];$i++
  if($m -eq 217 -or $m -eq 218){break}
  if($m -eq 1 -or ($m -ge 208 -and $m -le 215)){continue}
  if($i+2 -gt $b.Length){break}
  $n=([int]$b[$i] -shl 8) -bor [int]$b[$i+1]
  if($n -lt 2 -or $i+$n -gt $b.Length){break}
  if($m -in $sof){
   if($n -lt 7){throw "Invalid JPEG frame header: $p"}
   return @{width=([int]$b[$i+5] -shl 8) -bor [int]$b[$i+6];height=([int]$b[$i+3] -shl 8) -bor [int]$b[$i+4]}
  }
  $i+=$n
 }
 throw "JPEG dimensions not found: $p"
}
$createdAssets=New-Object 'System.Collections.Generic.List[string]'
$manifestWriteStarted=$false
$mapManifestOriginal=$null
$layerManifestOriginal=$null
$layersDirExisted=Test-Path -LiteralPath $layersDir -PathType Container
function WriteAtomicBytes([string]$destination,[byte[]]$bytes){
 $staged=$destination+'.'+[guid]::NewGuid().ToString('N')+'.tmp'
 $backup=$destination+'.'+[guid]::NewGuid().ToString('N')+'.bak'
 try{
  [IO.File]::WriteAllBytes($staged,$bytes)
  if(Test-Path -LiteralPath $destination -PathType Leaf){
   # File.Replace requires a real backup path on Windows PowerShell/.NET;
   # passing null can bind to an empty path and fail before replacement.
   [IO.File]::Replace($staged,$destination,$backup)
  }else{[IO.File]::Move($staged,$destination)}
 }finally{
  if(Test-Path -LiteralPath $staged){Remove-Item -LiteralPath $staged -Force -ErrorAction SilentlyContinue}
  if(Test-Path -LiteralPath $backup){Remove-Item -LiteralPath $backup -Force -ErrorAction SilentlyContinue}
 }
}
try{
 if(!(Test-Path -LiteralPath $ArchivePath -PathType Leaf)){throw "Archive not found: $ArchivePath"}
 if(!(Test-Path -LiteralPath $mapManifestPath -PathType Leaf) -or !(Test-Path -LiteralPath $layerManifestPath -PathType Leaf)){throw 'Map manifests are missing.'}
 $mapManifestOriginal=[IO.File]::ReadAllBytes($mapManifestPath)
 $layerManifestOriginal=[IO.File]::ReadAllBytes($layerManifestPath)
 New-Item -ItemType Directory -Force -Path $tmp|Out-Null
 # Validate every ZIP entry before extraction: reject traversal, rooted paths, duplicate
 # destinations (Windows is case-insensitive), and Unix symlink entries.
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $archiveFullPath=(Resolve-Path -LiteralPath $ArchivePath).Path
 $zip=[IO.Compression.ZipFile]::OpenRead($archiveFullPath)
 try{
  $entryNames=New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
  foreach($entry in $zip.Entries){
   $entryPath=([string]$entry.FullName).Replace('\','/')
   if([string]::IsNullOrWhiteSpace($entryPath) -or $entryPath.StartsWith('/') -or $entryPath -match '^[A-Za-z]:' -or
      @($entryPath.Split('/')|Where-Object{$_ -eq '..' -or $_ -eq '.'}).Count -gt 0){
    throw "Unsafe ZIP entry path: $($entry.FullName)"
   }
   if(!$entryNames.Add($entryPath)){throw "Duplicate ZIP entry path: $($entry.FullName)"}
   $unixType=([int]$entry.ExternalAttributes -shr 16) -band 0xF000
   if($unixType -eq 0xA000){throw "ZIP symbolic links are not accepted: $($entry.FullName)"}
  }
 }finally{$zip.Dispose()}
 Expand-Archive -LiteralPath $archiveFullPath -DestinationPath $tmp
 $src=Join-Path $tmp 'AI超清4x';$bd=Join-Path $src '底图';$fd=Join-Path $src '楼层图'
 if(!(Test-Path -LiteralPath $bd -PathType Container) -or !(Test-Path -LiteralPath $fd -PathType Container)){throw 'Expected AI超清4x/底图 and AI超清4x/楼层图.'}
 $maps=Get-Content -LiteralPath $mapManifestPath -Raw|ConvertFrom-Json
 $lm=Get-Content -LiteralPath $layerManifestPath -Raw|ConvertFrom-Json
 $mapEntries=@($maps.maps.PSObject.Properties);$layerEntries=@($lm.layers)
 if($mapEntries.Length -ne 6 -or $layerEntries.Length -ne 24){throw "Expected six map entries and 24 layer entries; found $($mapEntries.Length) maps and $($layerEntries.Length) layers."}
 $base=@{'零号大坝'='零号大坝';'长弓溪谷'='长弓溪谷';'巴克什'='巴克什';'航天基地'='航天基地';'潮汐监狱'='潮汐监狱';'AZ3核电站'='AZ3核电站'}
 $plan=New-Object 'System.Collections.Generic.List[object]'
 $baseFiles=@(Get-ChildItem -LiteralPath $bd -File)
 if($baseFiles.Count -ne 6){throw 'Basemap folder must contain exactly six files.'}
 foreach($name in $base.Keys){
  $prefix=$base[$name]
  $candidates=@($baseFiles|Where-Object{$_.Name.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase) -and $_.Extension -in @('.jpg','.jpeg')})
  if($candidates.Count -ne 1){throw "Expected exactly one JPEG basemap beginning with '$prefix' for $name; found $($candidates.Count)."}
  $p=$candidates[0].FullName
  $d=JpegSize $p
  if($d.width -ne 4096 -or $d.height -ne 4096){throw "Basemap must be 4096x4096: $name"}
  $e=$maps.maps.$name
  $e.width=$d.width;$e.height=$d.height
  $e | Add-Member -NotePropertyName 'sha256' -NotePropertyValue (Hash $p) -Force
  $e.source='user-provided'
  $dest=Join-Path $mapsDir ([IO.Path]::GetFileName($e.image))
  $plan.Add(@{src=$p;dest=$dest;label=$name})
 }
 $seen=@{}
 foreach($l in $lm.layers){
  if([string]::IsNullOrWhiteSpace([string]$l.originalName)){throw "Layer $($l.id) has no original source filename."}
  $stem=[IO.Path]::GetFileNameWithoutExtension([string]$l.originalName) -replace '\(\d+\)$',''
  $escaped=[regex]::Escape($stem)
  $pattern='(?i)^'+$escaped+'(?:\(\d+\))?$'
  $candidates=@(Get-ChildItem -LiteralPath $fd -File|Where-Object{$_.BaseName -match $pattern -and $_.Extension -in @('.jpg','.jpeg','.png')})
  if($candidates.Count -ne 1){throw "Expected exactly one floor image matching '$stem' for $($l.id); found $($candidates.Count)."}
  $p=$candidates[0].FullName;$n=$candidates[0].Name
  if($seen.ContainsKey($n)){throw "Duplicate floor source: $n"}
  $seen[$n]=$true
  $d=PngSize $p
  $l.width=$d.width;$l.height=$d.height;$l.originalName=$n
  $l.image='/maps/layers/'+$l.id+'.png';$l.sha256=Hash $p
  $l.calibration='PENDING';$l.assetStatus='bundled-locally-uncommitted'
  $plan.Add(@{src=$p;dest=(Join-Path $layersDir ($l.id+'.png'));label=$l.id})
 }
 $floorFiles=@(Get-ChildItem -LiteralPath $fd -File)
 if($floorFiles.Count -ne 24 -or $seen.Count -ne 24 -or $plan.Count -ne 30){throw 'Archive must contain exactly six basemaps and 24 floor images.'}
 foreach($x in $plan){
  if(Test-Path -LiteralPath $x.dest){
   if((Hash $x.dest) -ne (Hash $x.src)){throw "Refusing to overwrite different asset: $($x.dest)"}
  }
 }
 # Stage every new asset first. Existing byte-identical files are kept untouched.
 $stageDir=Join-Path $tmp 'staged-assets'
 New-Item -ItemType Directory -Force -Path $stageDir|Out-Null
 foreach($x in $plan){
  if(Test-Path -LiteralPath $x.dest -PathType Leaf){
   if((Hash $x.dest) -ne (Hash $x.src)){throw "Refusing to overwrite different asset: $($x.dest)"}
   continue
  }
  $staged=Join-Path $stageDir ([guid]::NewGuid().ToString('N')+[IO.Path]::GetExtension($x.dest))
  Copy-Item -LiteralPath $x.src -Destination $staged
  $x | Add-Member -NotePropertyName 'staged' -NotePropertyValue $staged -Force
 }
 New-Item -ItemType Directory -Force -Path $layersDir|Out-Null
 foreach($x in $plan){
  if(!$x.ContainsKey('staged')){continue}
  if(Test-Path -LiteralPath $x.dest){
   if((Hash $x.dest) -ne (Hash $x.src)){throw "Refusing concurrent overwrite of different asset: $($x.dest)"}
   continue
  }
  [IO.File]::Move([string]$x.staged,[string]$x.dest)
  $createdAssets.Add([string]$x.dest)
 }
 if($env:NOVA_IMPORT_TEST_FAIL_AFTER_ASSET_COMMIT -eq '1'){throw 'TEST FAILURE: simulated failure after asset commit.'}
 $enc=New-Object Text.UTF8Encoding($false)
 $manifestWriteStarted=$true
 $mapJson=($maps|ConvertTo-Json -Depth 30)+[Environment]::NewLine
 $layerJson=($lm|ConvertTo-Json -Depth 50)+[Environment]::NewLine
 WriteAtomicBytes $mapManifestPath $enc.GetBytes($mapJson)
 WriteAtomicBytes $layerManifestPath $enc.GetBytes($layerJson)
 Write-Host 'SUCCESS: imported 6 JPEG basemaps and 24 PNG floor images. Calibration remains PENDING.'
 Write-Host 'Run both strict asset audits before committing the local image files.'
}catch{
 $failure=$_.Exception.Message
 $rollbackErrors=New-Object 'System.Collections.Generic.List[string]'
 foreach($created in $createdAssets){
  try{if(Test-Path -LiteralPath $created -PathType Leaf){Remove-Item -LiteralPath $created -Force}}catch{$rollbackErrors.Add("Could not remove $created : $($_.Exception.Message)")}
 }
 if($manifestWriteStarted){
  try{WriteAtomicBytes $mapManifestPath $mapManifestOriginal}catch{$rollbackErrors.Add("Could not restore map manifest: $($_.Exception.Message)")}
  try{WriteAtomicBytes $layerManifestPath $layerManifestOriginal}catch{$rollbackErrors.Add("Could not restore layer manifest: $($_.Exception.Message)")}
 }
 if(!$layersDirExisted -and (Test-Path -LiteralPath $layersDir -PathType Container)){
  try{if(@(Get-ChildItem -LiteralPath $layersDir -Force).Count -eq 0){Remove-Item -LiteralPath $layersDir -Force}}catch{$rollbackErrors.Add("Could not remove empty layers directory: $($_.Exception.Message)")}
 }
 if($rollbackErrors.Count){throw ("Import failed: "+$failure+"; rollback warnings: "+($rollbackErrors -join '; '))}
 throw "Import failed and was rolled back: $failure"
}finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue}}
