[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$ArchivePath)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot; $mapsDir=Join-Path $root 'maps'; $layersDir=Join-Path $mapsDir 'layers'
$mapManifestPath=Join-Path $mapsDir 'manifest.json'; $layerManifestPath=Join-Path $mapsDir 'layers.manifest.json'
$tmp=Join-Path ([IO.Path]::GetTempPath()) ('nova-assets-'+[guid]::NewGuid().ToString('N'))
function Hash([string]$p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant()}
function PngSize([string]$p){
 $b=[IO.File]::ReadAllBytes($p)
 if($b.Length -lt 29 -or $b[0] -ne 137 -or [Text.Encoding]::ASCII.GetString($b,1,3) -ne 'PNG' -or
    $b[4] -ne 13 -or $b[5] -ne 10 -or $b[6] -ne 26 -or $b[7] -ne 10 -or
    [Text.Encoding]::ASCII.GetString($b,12,4) -ne 'IHDR'){throw "Invalid PNG signature or IHDR: $p"}
 $w=[int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($b,16));$h=[int][Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($b,20))
 if($w -lt 1 -or $h -lt 1){throw "Invalid PNG dimensions: $p"}
 return @{width=$w;height=$h}
}
function JpegSize([string]$p){
 $b=[IO.File]::ReadAllBytes($p); if($b.Length -lt 4 -or $b[0] -ne 255 -or $b[1] -ne 216){throw "Not JPEG: $p"}
 $sof=@(192,193,194,195,197,198,199,201,202,203,205,206,207); $i=2
 while($i+4 -le $b.Length){
  if($b[$i] -ne 255){$i++;continue}; while($i -lt $b.Length -and $b[$i] -eq 255){$i++}; if($i -ge $b.Length){break}
  $m=[int]$b[$i];$i++;if($m -eq 217 -or $m -eq 218){break};if($m -eq 1 -or ($m -ge 208 -and $m -le 215)){continue}
  if($i+2 -gt $b.Length){break};$n=([int]$b[$i] -shl 8) -bor [int]$b[$i+1]
  if($n -lt 2 -or $i+$n -gt $b.Length){break}
  if($m -in $sof){if($n -lt 7){throw "Invalid JPEG frame header: $p"};return @{width=([int]$b[$i+5] -shl 8) -bor [int]$b[$i+6];height=([int]$b[$i+3] -shl 8) -bor [int]$b[$i+4]}}
  $i+=$n
 };throw "JPEG dimensions not found: $p"
}
try{
 if(!(Test-Path -LiteralPath $ArchivePath -PathType Leaf)){throw "Archive not found: $ArchivePath"}
 New-Item -ItemType Directory -Force -Path $tmp|Out-Null
 Expand-Archive -LiteralPath (Resolve-Path -LiteralPath $ArchivePath).Path -DestinationPath $tmp
 $src=Join-Path $tmp 'AI超清4x';$bd=Join-Path $src '底图';$fd=Join-Path $src '楼层图'
 if(!(Test-Path $bd -PathType Container) -or !(Test-Path $fd -PathType Container)){throw 'Expected AI超清4x/底图 and AI超清4x/楼层图.'}
 $maps=Get-Content $mapManifestPath -Raw|ConvertFrom-Json;$lm=Get-Content $layerManifestPath -Raw|ConvertFrom-Json
 if($maps.maps.PSObject.Properties.Count -ne 6 -or @($lm.layers).Count -ne 24){throw 'Expected six map entries and 24 layer entries.'}
 $base=@{'零号大坝'='零号大坝';'长弓溪谷'='长弓溪谷';'巴克什'='巴克什';'航天基地'='航天基地';'潮汐监狱'='潮汐监狱';'AZ3核电站'='AZ3核电站'}
 $plan=New-Object 'System.Collections.Generic.List[object]'
 $baseFiles=@(Get-ChildItem -LiteralPath $bd -File)
 if($baseFiles.Count -ne 6){throw 'Basemap folder must contain exactly six files.'}
 foreach($name in $base.Keys){
  $prefix=$base[$name]
  $matches=@($baseFiles | Where-Object { $_.Name.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase) -and $_.Extension -match '^\\.(jpg|jpeg)
 $seen=@{}
 foreach($l in $lm.layers){
  if($l.map -eq 'AZ3核电站'){$n='AZ3核电站_'+$l.building+$l.floor+'_AI4x.jpg'}
  elseif($l.map -eq '长弓溪谷' -and $l.building -eq '雷达站'){$n='长弓溪谷雷达站_'+$l.floor+'_AI4x.jpg'}
  else{$n=$l.map+'_'+$l.floor+'_AI4x.jpg'}
  if($seen.ContainsKey($n)){throw "Duplicate floor source: "+$n};$seen[$n]=$true
  $p=Join-Path $fd $n;if(!(Test-Path $p -PathType Leaf)){throw "Missing floor image: "+$n}
  $d=PngSize $p;$l.width=$d.width;$l.height=$d.height;$l.originalName=$n;$l.image='/maps/layers/'+$l.id+'.png';$l.sha256=Hash $p;$l.calibration='PENDING';$l.assetStatus='bundled-locally-uncommitted'
  $plan.Add(@{src=$p;dest=(Join-Path $layersDir ($l.id+'.png'));label=$l.id})
 }
 $floorFiles=@(Get-ChildItem -LiteralPath $fd -File)
 if($floorFiles.Count -ne 24 -or $seen.Count -ne 24 -or $plan.Count -ne 30){throw 'Archive must contain exactly six basemaps and 24 floor images.'}
 New-Item -ItemType Directory -Force -Path $layersDir|Out-Null
 foreach($x in $plan){if(Test-Path -LiteralPath $x.dest){if((Hash $x.dest) -ne (Hash $x.src)){throw "Refusing to overwrite different asset: "+$x.dest}}}
 foreach($x in $plan){Copy-Item -LiteralPath $x.src -Destination $x.dest -Force}
 $enc=New-Object Text.UTF8Encoding($false)
 [IO.File]::WriteAllText($mapManifestPath,($maps|ConvertTo-Json -Depth 30)+[Environment]::NewLine,$enc)
 [IO.File]::WriteAllText($layerManifestPath,($lm|ConvertTo-Json -Depth 50)+[Environment]::NewLine,$enc)
 Write-Host 'SUCCESS: imported 6 JPEG basemaps and 24 PNG floor images. Calibration remains PENDING.'
 Write-Host 'Run both strict asset audits before committing the local image files.'
}finally{if(Test-Path $tmp){Remove-Item $tmp -Recurse -Force}}
 })
  if($matches.Count -ne 1){throw "Expected exactly one JPEG basemap beginning with '$prefix' for $name; found $($matches.Count)."}
  $p=$matches[0].FullName
  $d=JpegSize $p;if($d.width -ne 4096 -or $d.height -ne 4096){throw "Basemap must be 4096x4096: "+$name}
  $e=$maps.maps.$name;$e.width=$d.width;$e.height=$d.height;$e.sha256=Hash $p;$e.source='user-provided'
  $dest=Join-Path $mapsDir ([IO.Path]::GetFileName($e.image));$plan.Add(@{src=$p;dest=$dest;label=$name})
 }
 $seen=@{}
 foreach($l in $lm.layers){
  if($l.map -eq 'AZ3核电站'){$n='AZ3核电站_'+$l.building+$l.floor+'_AI4x.jpg'}
  elseif($l.map -eq '长弓溪谷' -and $l.building -eq '雷达站'){$n='长弓溪谷雷达站_'+$l.floor+'_AI4x.jpg'}
  else{$n=$l.map+'_'+$l.floor+'_AI4x.jpg'}
  if($seen.ContainsKey($n)){throw "Duplicate floor source: "+$n};$seen[$n]=$true
  $p=Join-Path $fd $n;if(!(Test-Path $p -PathType Leaf)){throw "Missing floor image: "+$n}
  $d=PngSize $p;$l.width=$d.width;$l.height=$d.height;$l.originalName=$n;$l.image='/maps/layers/'+$l.id+'.png';$l.sha256=Hash $p;$l.calibration='PENDING';$l.assetStatus='bundled-locally-uncommitted'
  $plan.Add(@{src=$p;dest=(Join-Path $layersDir ($l.id+'.png'));label=$l.id})
 }
 $floorFiles=@(Get-ChildItem -LiteralPath $fd -File)
 if($floorFiles.Count -ne 24 -or $seen.Count -ne 24 -or $plan.Count -ne 30){throw 'Archive must contain exactly six basemaps and 24 floor images.'}
 New-Item -ItemType Directory -Force -Path $layersDir|Out-Null
 foreach($x in $plan){if(Test-Path -LiteralPath $x.dest){if((Hash $x.dest) -ne (Hash $x.src)){throw "Refusing to overwrite different asset: "+$x.dest}}}
 foreach($x in $plan){Copy-Item -LiteralPath $x.src -Destination $x.dest -Force}
 $enc=New-Object Text.UTF8Encoding($false)
 [IO.File]::WriteAllText($mapManifestPath,($maps|ConvertTo-Json -Depth 30)+[Environment]::NewLine,$enc)
 [IO.File]::WriteAllText($layerManifestPath,($lm|ConvertTo-Json -Depth 50)+[Environment]::NewLine,$enc)
 Write-Host 'SUCCESS: imported 6 JPEG basemaps and 24 PNG floor images. Calibration remains PENDING.'
 Write-Host 'Run both strict asset audits before committing the local image files.'
}finally{if(Test-Path $tmp){Remove-Item $tmp -Recurse -Force}}
