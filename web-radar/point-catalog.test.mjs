import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={};
vm.runInNewContext(fs.readFileSync(new URL('./map-coordinate-guard.js',import.meta.url),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('./point-catalog.js',import.meta.url),'utf8'),context);
const api=context.NovaPointCatalog;
const layer={id:'zero-dam-b1',map:'零号大坝',image:'/maps/layers/zero-dam-b1.webp',width:1536,height:1370,sha256:'a'.repeat(64)};
const record={id:'p1',map:'零号大坝',type:'loot',name:'候选点',x:0.25,y:0.75,source:'manual:verified-in-game',coordinateImageKey:context.NovaMapCoordinateGuard.getLayerImageKey(layer)};

test('catalog export/import preserves exact image identity',()=>{
 const workspace={map:'零号大坝',maps:{'零号大坝':{points:[{...record,layerId:layer.id,verification:'verified'}]}}};
 const exported=api.exportCatalog(workspace);
 assert.equal(exported.records[0].coordinateImageKey,record.coordinateImageKey);
 const merged=api.mergeCatalog({map:'零号大坝',maps:{}},exported,[layer]);
 assert.equal(merged.added,1);
 assert.equal(merged.workspace.maps['零号大坝'].points[0].coordinateImageKey,record.coordinateImageKey);
 assert.equal(merged.workspace.maps['零号大坝'].points[0].coordinateStatus,'image-local');
});

test('legacy points remain explicitly unbound after round trip',()=>{
 const legacy={...record};delete legacy.coordinateImageKey;
 const exported=api.exportCatalog({maps:{'零号大坝':{points:[legacy]}}});
 assert.equal(Object.hasOwn(exported.records[0],'coordinateImageKey'),false);
 const merged=api.mergeCatalog({maps:{}},exported,[layer]);
 assert.equal(merged.workspace.maps['零号大坝'].points[0].coordinateStatus,'legacy-unbound');
});

test('rejects empty image identity instead of mislabeling it image-local',()=>{
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,coordinateImageKey:''}]}),/图片身份字段无效/);
});

test('duplicate IDs are skipped without overwriting existing points',()=>{
 const existing={...record,coordinateImageKey:'layer:old'};
 const merged=api.mergeCatalog({maps:{'零号大坝':{points:[existing]}}},{schemaVersion:1,records:[record]},[layer]);
 assert.equal(merged.added,0);
 assert.equal(merged.duplicates,1);
 assert.equal(merged.workspace.maps['零号大坝'].points[0].coordinateImageKey,'layer:old');
});

test('rejects oversized image identity and invalid layer ownership',()=>{
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,coordinateImageKey:'x'.repeat(2049)}]},[layer]),/图片身份字段无效/);
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,layerId:'other-map-layer'}]},[layer]),/楼层 ID 不存在/);
});

test('layer-bound catalog imports fail closed when the layer manifest is unavailable',()=>{
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,layerId:layer.id}]}),/楼层清单尚未加载/);
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,layerId:layer.id}]},[]),/楼层 ID 不存在/);
});

test('layer-bound image identities must be derivable and match the current manifest',()=>{
 const wrong={...record,coordinateImageKey:'layer:stale-image'};
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...wrong,layerId:layer.id}]},[layer]),/图片身份无法确认或与当前清单不一致/);
 assert.equal(api.validateCatalog({schemaVersion:1,records:[{...record,layerId:layer.id}]},[layer]).records.length,1);
});

test('rejects duplicate IDs and invalid coordinate bounds',()=>{
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[record,{...record}]},[layer]),/重复 ID/);
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,x:1.2}]}),/坐标必须/);
});

test('supports supercritical points only on AZ3',()=>{
 const az3={...record,id:'az3-supercritical',map:'AZ3核电站',mode:'supercritical'};
 assert.equal(api.validateCatalog({schemaVersion:1,records:[az3]}).records.length,1);
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...record,mode:'supercritical'}]}),/仅适用于 AZ3/);
});

test('Zero Dam community coordinates are scoped to normal-mode research only',()=>{
 const catalog=JSON.parse(fs.readFileSync(new URL('./data/point-catalog.json',import.meta.url),'utf8'));
 const zeroDam=catalog.records.filter(point=>point.map==='零号大坝');
 assert.equal(zeroDam.length,18);
 assert.ok(zeroDam.every(point=>point.mode==='normal'),'unverified community points must not be treated as shared across modes');
 assert.ok(zeroDam.every(point=>point.verification==='community'),'community coordinates must not be promoted to in-game verified');
 assert.match(catalog.coordinatePolicy.modeScopeNote,/ID.*S12.*未校准|IDs.*S12/i);
});


test('rejects verified points without a bound map-image identity',()=>{
 const {coordinateImageKey,...unbound}=record;
 assert.throws(()=>api.validateCatalog({schemaVersion:1,records:[{...unbound,verification:'verified'}]},[layer]),/已实测点位必须绑定当前地图图片身份/);
 assert.equal(api.validateCatalog({schemaVersion:1,records:[{...unbound,verification:'community'}]},[layer]).records.length,1,
  'unverified community leads may be retained without becoming navigable points');
});


test('point visibility is isolated by active mode while all-mode points remain shared',()=>{
 const match=api.pointMatchesMode;
 const shared={mode:'all'},legacy={};
 const normal={mode:'normal'},confidential={mode:'confidential'},classified={mode:'classified'},supercritical={mode:'supercritical'};
 for(const mode of ['normal','confidential','classified']){
  assert.equal(match(shared,mode,'零号大坝'),true);
  assert.equal(match(legacy,mode,'零号大坝'),true);
  assert.equal(match({mode:'normal'},mode,'零号大坝'),mode==='normal');
  assert.equal(match(confidential,mode,'零号大坝'),mode==='confidential');
  assert.equal(match(classified,mode,'零号大坝'),mode==='classified');
  assert.equal(match(supercritical,mode,'AZ3核电站'),false);
 }
 assert.equal(match(supercritical,'supercritical','AZ3核电站'),true);
 assert.equal(match(shared,'supercritical','AZ3核电站'),true);
 assert.equal(match(normal,'supercritical','AZ3核电站'),false);
 assert.equal(match(supercritical,'supercritical','零号大坝'),false);
 assert.equal(match(normal,'unknown','零号大坝'),false);
});

test('research leads remain quarantined from the navigable point catalog',()=>{
 const research=JSON.parse(fs.readFileSync(new URL('./data/point-research-leads.json',import.meta.url),'utf8'));
 const catalog=JSON.parse(fs.readFileSync(new URL('./data/point-catalog.json',import.meta.url),'utf8'));
 const catalogIds=new Set(catalog.records.map(point=>point.id));
 assert.ok(research.leads.length>0,'research queue must remain independently populated');
 assert.ok(research.leads.every(lead=>
  lead.verification==='unverified'&&lead.coordinateStatus==='not-mapped'&&
  !('x' in lead)&&!('y' in lead)&&!('coordinates' in lead)),
  'research leads must not acquire navigable coordinates or verification status');
 assert.ok(research.leads.every(lead=>!catalogIds.has(lead.id)),
  'research lead IDs must never silently enter the point catalog');
});
