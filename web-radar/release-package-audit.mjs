import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(process.argv[2]||'dist/NOVA-Web-Radar');
const required=[
 'server.mjs','index.html','启动雷达.bat','safe-update-existing-install.ps1',
 'maps/manifest.json','maps/layers.manifest.json','build-local-map-release.ps1','快速启动.txt'
];
for(const relative of required){
 const full=path.join(root,relative);
 if(!fs.existsSync(full)||!fs.statSync(full).isFile())throw new Error('Release package missing required file: '+relative);
}
const basemaps=JSON.parse(fs.readFileSync(path.join(root,'maps/manifest.json'),'utf8'));
const floors=JSON.parse(fs.readFileSync(path.join(root,'maps/layers.manifest.json'),'utf8'));
if(Object.keys(basemaps.maps||{}).length!==6)throw new Error('Release package must describe exactly six basemaps');
if(!Array.isArray(floors.layers)||floors.layers.length!==24)throw new Error('Release package must describe exactly 24 floor layers');
if(floors.layers.some(layer=>layer.calibration!=='PENDING'))throw new Error('Unverified floor calibration must remain PENDING');
if(floors.layers.some(layer=>layer.assetStatus!=='available-in-integration-package-not-committed'))throw new Error('Floor image availability must not be overstated');
if(fs.existsSync(path.join(root,'data','radar-state.json')))throw new Error('Personal workspace state must not be included in the release package');
const imageExtensions=new Set(['.jpg','.jpeg','.png','.webp']);
function walk(directory){
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  const full=path.join(directory,entry.name);
  if(entry.isDirectory())walk(full);
  else if(imageExtensions.has(path.extname(entry.name).toLowerCase()))throw new Error('Source-only package unexpectedly contains image binary: '+path.relative(root,full));
 }
}
walk(path.join(root,'maps'));
const instructions=fs.readFileSync(path.join(root,'快速启动.txt'),'utf8');
if(!instructions.includes('保留目标项目的 maps 整个目录和 data/radar-state.json'))throw new Error('Update instructions must preserve local maps and workspace data');
if(!instructions.includes('当前发行包不含地图图片'))throw new Error('Package must disclose that map images are not bundled');
if(!instructions.includes('build-local-map-release.ps1'))throw new Error('Package must document the local map bundle builder');
console.log('Release package audit passed: six basemaps, 24 pending floor layers, no map binaries, no personal workspace data.');
