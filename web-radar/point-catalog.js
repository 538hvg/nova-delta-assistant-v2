(function(root){
'use strict';
const MAPS=['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
const TYPES=['loot','key','extract','spawn','landmark'];
const MODES=['all','normal','confidential','classified','supercritical'];
const VERIFICATIONS=['unverified','community','verified'];
const CATEGORIES=['valuable','card','outdoor','other'];
const SPAWN_BEHAVIORS=['fixed','random','chance','unknown'];
function validateCatalog(value,layers){
 if(!value||typeof value!=='object'||value.schemaVersion!==1||!Array.isArray(value.records))throw new Error('点位库格式无效：需要 schemaVersion=1 和 records 数组');
 if(value.records.length>12000)throw new Error('单次导入最多允许 12000 个点位');
 const ids=new Set(),counts=new Map();
 for(let i=0;i<value.records.length;i++){
  const p=value.records[i],label='第 '+(i+1)+' 条点位';
  if(!p||typeof p!=='object'||!MAPS.includes(p.map)||typeof p.id!=='string'||!p.id.trim()||p.id.length>128||typeof p.name!=='string'||!p.name.trim()||p.name.length>160)throw new Error(label+'：地图、ID 或名称无效');
  if(!TYPES.includes(p.type))throw new Error(label+'：点位类型无效');
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)throw new Error(label+'：坐标必须是 0 到 1 的归一化地图坐标');
  if(p.mode!=null&&!MODES.includes(p.mode))throw new Error(label+'：行动难度无效');
  if(p.mode==='supercritical'&&p.map!=='AZ3核电站')throw new Error(label+'：超临界模式仅适用于 AZ3 核电站');
  if(p.layerId&&(typeof p.layerId!=='string'||p.layerId.length>128))throw new Error(label+'：layerId 字段无效');
  if(p.layerId){
   if(!Array.isArray(layers))throw new Error(label+'：楼层清单尚未加载，不能验证楼层点位；请稍后重试');
   const layer=layers.find(item=>item&&item.id===p.layerId&&item.map===p.map);
   if(!layer)throw new Error(label+'：楼层 ID 不存在或不属于所选地图；楼层清单为空或尚未加载时也不能跳过校验');
   if(typeof p.coordinateImageKey==='string'&&p.coordinateImageKey){
    const expectedKey=root.NovaMapCoordinateGuard?.getLayerImageKey(layer)||'';
    if(!expectedKey||p.coordinateImageKey!==expectedKey)throw new Error(label+'：点位绑定的楼层图片身份无法确认或与当前清单不一致；请在正确楼层重新定位，不能沿用旧坐标');
   }
  }
  for(const [key,max] of [['floor',80],['layerId',128],['subtype',120],['condition',240],['source',500]])if(p[key]!=null&&(typeof p[key]!=='string'||p[key].length>max))throw new Error(label+'：'+key+' 字段无效');
  if(typeof p.source!=='string'||!p.source.trim())throw new Error(label+'：必须填写来源，不能导入无来源坐标');
  if(p.verification!=null&&!VERIFICATIONS.includes(p.verification))throw new Error(label+'：核验状态无效');
  if(p.category!=null&&!CATEGORIES.includes(p.category))throw new Error(label+'：重点分类无效');
  if(p.spawnBehavior!=null&&!SPAWN_BEHAVIORS.includes(p.spawnBehavior))throw new Error(label+'：刷新机制无效');
  if(p.coordinateImageKey!=null&&(typeof p.coordinateImageKey!=='string'||!p.coordinateImageKey.trim()||p.coordinateImageKey.length>2048))throw new Error(label+'：图片身份字段无效，必须是非空且长度受限的身份值');
  if(p.verification==='verified'&&(typeof p.coordinateImageKey!=='string'||!p.coordinateImageKey.trim()))throw new Error(label+'：已实测点位必须绑定当前地图图片身份；旧坐标或未绑定坐标不能标记为已实测');
  const count=(counts.get(p.map)||0)+1;counts.set(p.map,count);
  if(count>2000)throw new Error(p.map+'：单张地图最多允许 2000 个点位');
  const identity=p.map+'|'+p.id;
  if(ids.has(identity))throw new Error(label+'：同一地图内存在重复 ID');
  ids.add(identity);
 }
 return value;
}
function pointMatchesMode(point,mode,map){
 if(!point||!MODES.includes(mode)||!MAPS.includes(map))return false;
 if(point.mode==='supercritical'&&map!=='AZ3核电站')return false;
 return point.mode==null||point.mode==='all'||point.mode===mode;
}
function mergeCatalog(workspace,catalog,layers){
 validateCatalog(catalog,layers);
 const next=JSON.parse(JSON.stringify(workspace||{map:MAPS[0],maps:{}}));
 if(!next.maps||typeof next.maps!=='object')next.maps={};
 const incoming=new Map(),existingIdsByMap=new Map();for(const [mapName,map] of Object.entries(next.maps))existingIdsByMap.set(mapName,new Set((map.points||[]).map(point=>point.id)));for(const record of catalog.records)if(!existingIdsByMap.get(record.map)?.has(record.id))incoming.set(record.map,(incoming.get(record.map)||0)+1);
 for(const [mapName,count] of incoming){const existing=next.maps[mapName]?.points?.length||0;if(existing+count>2000)throw new Error(mapName+'：导入后将超过每张地图 2000 个点位的上限');}
 let added=0,duplicates=0;
 for(const record of catalog.records){
  const map=next.maps[record.map]||(next.maps[record.map]={image:null,points:[],route:[],player:null});
  if(!Array.isArray(map.points))map.points=[];
  if(map.points.some(point=>point.id===record.id)){duplicates++;continue;}
  const point={id:record.id,type:record.type,name:record.name,x:record.x,y:record.y,mode:record.mode||'all',floor:record.floor||'',layerId:record.layerId||null,subtype:record.subtype||'',condition:record.condition||'',source:record.source,verification:record.verification||'unverified',category:record.category||'other',spawnBehavior:record.spawnBehavior||'unknown',...(typeof record.coordinateImageKey==='string'?{coordinateImageKey:record.coordinateImageKey}:{}),coordinateStatus:record.coordinateImageKey?'image-local':'legacy-unbound',updatedAt:Number.isFinite(record.updatedAt)?record.updatedAt:Date.now()};
  map.points.push(point);added++;
 }
 return {workspace:next,added,duplicates};
}
function exportCatalog(workspace){
 const records=[];
 for(const [mapName,map] of Object.entries(workspace?.maps||{})){
  if(!MAPS.includes(mapName))continue;
  for(const point of map.points||[]){
   if(!point||!TYPES.includes(point.type))continue;
   records.push({id:point.id,map:mapName,type:point.type,name:point.name,x:point.x,y:point.y,mode:point.mode||'all',floor:point.floor||'',layerId:point.layerId||null,subtype:point.subtype||'',condition:point.condition||'',source:point.source||'manual:user-entered',verification:point.verification||'unverified',category:CATEGORIES.includes(point.category)?point.category:'other',spawnBehavior:SPAWN_BEHAVIORS.includes(point.spawnBehavior)?point.spawnBehavior:'unknown',...(typeof point.coordinateImageKey==='string'?{coordinateImageKey:point.coordinateImageKey}:{}),updatedAt:point.updatedAt||Date.now()});
  }
 }
 return {schemaVersion:1,generatedAt:new Date().toISOString(),coordinateSystem:'normalized-map-image-0-to-1',records};
}
root.NovaPointCatalog={MAPS,TYPES,MODES,VERIFICATIONS,CATEGORIES,SPAWN_BEHAVIORS,validateCatalog,pointMatchesMode,mergeCatalog,exportCatalog};
})(typeof window!=='undefined'?window:globalThis);
