[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$ArchivePath)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$mapsDir=Join-Path $root 'maps'
$manifestPath=Join-Path $mapsDir 'manifest.json'
$tmp=Join-Path ([IO.Path]::GetTempPath()) ('nova-basemaps-'+[guid]::NewGuid().ToString('N'))
$created=New-Object 'System.Collections.Generic.List[string]'
$manifestOriginal=$null
$manifestWriteStarted=$false
function Hash([string]$p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant()}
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
function WriteAtomic([string]$destination,[byte[]]$bytes){
 $staged=$destination+'.'+[guid]::NewGuid().ToString('N')+'.tmp'
 $backup=$destination+'.'+[guid]::NewGuid().ToString('N')+'.bak'
 try{
  [IO.File]::WriteAllBytes($staged,$bytes)
  [IO.File]::Replace($staged,$destination,$backup)
 }finally{
  if(Test-Path -LiteralPath $staged){Remove-Item -LiteralPath $staged -Force -ErrorAction SilentlyContinue}
  if(Test-Path -LiteralPath $backup){Remove-Item -LiteralPath $backup -Force -ErrorAction SilentlyContinue}
 }
}
try{
 if(!(Test-Path -LiteralPath $ArchivePath -PathType Leaf)){throw "Archive not found: $ArchivePath"}
 if(!(Test-Path -LiteralPath $manifestPath -PathType Leaf)){throw 'Basemap manifest is missing.'}
 $manifestOriginal=[IO.File]::ReadAllBytes($manifestPath)
 New-Item -ItemType Directory -Force -Path $tmp|Out-Null
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $archiveFull=(Resolve-Path -LiteralPath $ArchivePath).Path
 $zip=[IO.Compression.ZipFile]::OpenRead($archiveFull)
 try{
  $names=New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
  foreach($entry in $zip.Entries){
   $n=([string]$entry.FullName).Replace('\','/')
   if([string]::IsNullOrWhiteSpace($n) -or $n.StartsWith('/') -or $n -match '^[A-Za-z]:' -or @($n.Split('/')|Where-Object{$_ -eq '..' -or $_ -eq '.'}).Count -gt 0){throw "Unsafe ZIP entry path: $($entry.FullName)"}
   if(!$names.Add($n)){throw "Duplicate ZIP entry path: $n"}
   if((([int]$entry.ExternalAttributes -shr 16) -band 0xF000) -eq 0xA000){throw "ZIP symbolic links are not accepted: $n"}
  }
 }finally{$zip.Dispose()}
 Expand-Archive -LiteralPath $archiveFull -DestinationPath $tmp
 $bd=Join-Path $tmp 'AI超清4x/底图'
 if(!(Test-Path -LiteralPath $bd -PathType Container)){throw 'Expected AI超清4x/底图 in the archive.'}
 $files=@(Get-ChildItem -LiteralPath $bd -File)
 if($files.Count -ne 6){throw "Expected exactly six basemap files; found $($files.Count)."}
 $manifest=Get-Content -LiteralPath $manifestPath -Raw|ConvertFrom-Json
 $expected=@{
  '零号大坝'=@{prefix='零号大坝';file='zero-dam.jpg'}
  '长弓溪谷'=@{prefix='长弓溪谷';file='longbow-valley.jpg'}
  '巴克什'=@{prefix='巴克什';file='bakhsh.jpg'}
  '航天基地'=@{prefix='航天基地';file='space-city.jpg'}
  '潮汐监狱'=@{prefix='潮汐监狱';file='tide-prison.jpg'}
  'AZ3核电站'=@{prefix='AZ3核电站';file='az3-nuclear-plant.jpg'}
 }
 if(@($manifest.maps.PSObject.Properties).Count -ne 6){throw 'Manifest must contain exactly six maps.'}
 $plan=New-Object 'System.Collections.Generic.List[object]'
 foreach($name in $expected.Keys){
  $rule=$expected[$name]
  $matches=@($files|Where-Object{$_.BaseName.StartsWith($rule.prefix,[StringComparison]::OrdinalIgnoreCase) -and $_.Extension -in @('.jpg','.jpeg')})
  if($matches.Count -ne 1){throw "Expected exactly one JPEG for $name; found $($matches.Count)."}
  $source=$matches[0].FullName;$dim=JpegSize $source
  if($dim.width -ne 4096 -or $dim.height -ne 4096){throw "$name must be 4096x4096; got $($dim.width)x$($dim.height)."}
  $entry=$manifest.maps.$name
  $entry.image='/maps/'+$rule.file;$entry.width=$dim.width;$entry.height=$dim.height
  $entry.sha256=Hash $source;$entry.source='user-provided'
  $entry | Add-Member -NotePropertyName 'assetStatus' -NotePropertyValue 'bundled-locally-uncommitted' -Force
  $destination=Join-Path $mapsDir $rule.file
  if(Test-Path -LiteralPath $destination -PathType Leaf){
   if((Hash $destination) -ne (Hash $source)){throw "Refusing to overwrite different existing basemap: $($rule.file)"}
  }
  $plan.Add(@{source=$source;destination=$destination;name=$name})
 }
 $pending=New-Object 'System.Collections.Generic.List[string]'
 foreach($item in $plan){
  if(Test-Path -LiteralPath $item.destination){continue}
  $copy=[string]$item.destination+'.'+[guid]::NewGuid().ToString('N')+'.tmp'
  # Register the temporary path before copying so rollback also removes a
  # partially-written file if the copy itself fails.
  $item['staged']=$copy
  $pending.Add($copy)
  Copy-Item -LiteralPath $item.source -Destination $copy
  if((Hash $copy) -ne (Hash $item.source)){throw "Staged basemap hash mismatch: $($item.name)"}
 }
 foreach($item in $plan){
  if(!$item.ContainsKey('staged')){continue}
  if(Test-Path -LiteralPath $item.destination){throw "Basemap appeared during import; refusing overwrite: $($item.name)"}
  [IO.File]::Move([string]$item.staged,[string]$item.destination)
  $created.Add([string]$item.destination)
 }
 foreach($copy in $pending){if(Test-Path -LiteralPath $copy){Remove-Item -LiteralPath $copy -Force -ErrorAction SilentlyContinue}}
 $manifestWriteStarted=$true
 $json=($manifest|ConvertTo-Json -Depth 30)+[Environment]::NewLine
 $enc=New-Object Text.UTF8Encoding($false)
 WriteAtomic $manifestPath $enc.GetBytes($json)
 Write-Host 'SUCCESS: six 4096x4096 JPEG basemaps imported and SHA-256 pinned.'
 Write-Host 'Run node web-radar/map-asset-audit.mjs --strict before committing.'
}catch{
 $failure=$_.Exception.Message
 foreach($file in $created){try{if(Test-Path -LiteralPath $file){Remove-Item -LiteralPath $file -Force}}catch{}}
 foreach($item in $plan){if($item.ContainsKey('staged')){try{if(Test-Path -LiteralPath $item.staged){Remove-Item -LiteralPath $item.staged -Force}}catch{}}}
 if($manifestWriteStarted -and $manifestOriginal){try{WriteAtomic $manifestPath $manifestOriginal}catch{}}
 throw "Basemap import failed and was rolled back: $failure"
}finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue}}
