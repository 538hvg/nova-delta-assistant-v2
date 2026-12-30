(function(root){
'use strict';
const MAP_MODES={
 '零号大坝':['normal','confidential','classified'],
 '长弓溪谷':['normal','confidential','classified'],
 '巴克什':['normal','confidential','classified'],
 '航天基地':['normal','confidential','classified'],
 '潮汐监狱':['normal','confidential','classified'],
 'AZ3核电站':['normal','confidential','supercritical']
};
function pointMatchesRaidMode(point,mode){return !!point&&(point.mode==null||point.mode==='all'||point.mode===mode)}
function validateRaidExitContext(context,{map,mode,season,points}={}){
 if(!context||typeof context!=='object'||context.schemaVersion!==1)throw new Error('本局撤离清单版本无效');
 if(context.map!==map||context.mode!==mode||context.season!==season)throw new Error('本局撤离清单与当前地图、模式或赛季不一致');
 if(context.mode==='supercritical'&&context.map!=='AZ3核电站')throw new Error('超临界模式仅适用于 AZ3 核电站');
 if(!MAP_MODES[context.map]||!MAP_MODES[context.map].includes(context.mode))throw new Error('本局地图或行动模式不在当前六图模式目录中');
 if(context.source!=='in-raid-exit-panel'||context.confirmed!==true)throw new Error('撤离清单必须来自本局游戏内撤离界面确认');
 if(context.spawnPointId!==null&&typeof context.spawnPointId!=='string')throw new Error('出生点 ID 无效');
 if(!Array.isArray(context.availableExitIds)||context.availableExitIds.length>64||new Set(context.availableExitIds).size!==context.availableExitIds.length||!context.availableExitIds.every(id=>typeof id==='string'&&id.length>0&&id.length<=128))throw new Error('本局可用撤离点列表无效');
 if(!context.availableExitIds.length)throw new Error('至少确认一个本局可用撤离点');
 const byId=new Map((points||[]).map(point=>[point.id,point]));
 if(context.spawnPointId!==null){const spawn=byId.get(context.spawnPointId);if(spawn?.type!=='spawn'||!pointMatchesRaidMode(spawn,context.mode))throw new Error('本局出生点不在当前行动模式的点位目录中');}
 for(const id of context.availableExitIds){const exit=byId.get(id);if(exit?.type!=='extract'||!pointMatchesRaidMode(exit,context.mode))throw new Error('本局撤离清单引用了无效或其他模式的撤离点：'+id)}
 return context;
}
function createRaidExitContext({map,mode,season,raidId=null,spawnPointId=null,availableExitIds,confirmed=false,confirmedAt=Date.now()}){
 return {schemaVersion:1,raidId,map,mode,season,spawnPointId,availableExitIds:[...new Set(availableExitIds||[])],source:'in-raid-exit-panel',confirmed:confirmed===true,confirmedAt};
}
function isAllowedExit(result,endpointId){return !!result&&result.status==='confirmed'&&typeof endpointId==='string'&&result.exits.some(point=>point.id===endpointId)}
function resolveRaidOrigin({activePlayer=null,raidContext=null,points=[],layerId=''}={}){
 if(activePlayer&&typeof activePlayer.id==='string'&&activePlayer.id&&(activePlayer.layerId||'')===(layerId||''))return activePlayer;
 const spawnId=raidContext?.spawnPointId;
 if(typeof spawnId!=='string'||!spawnId)return null;
 return (points||[]).find(point=>point.id===spawnId&&point.type==='spawn')||null;
}
function resolveSpawnSelection({context=null,identity={},spawnPoints=[],previousSelection=''}={}){
 const matchesIdentity=!!context&&context.map===identity.map&&context.mode===identity.mode&&context.season===identity.season;
 if(matchesIdentity&&typeof context.spawnPointId==='string'&&spawnPoints.some(point=>point.id===context.spawnPointId&&point.type==='spawn'))return context.spawnPointId;
 if(!context&&typeof previousSelection==='string'&&spawnPoints.some(point=>point.id===previousSelection&&point.type==='spawn'))return previousSelection;
 return '';
}
function availableExits(points,context,identity){
 const scoped=(points||[]).filter(point=>pointMatchesRaidMode(point,identity.mode));
 const exits=scoped.filter(point=>point.type==='extract');
 if(!context)return {status:'unconfirmed',exits};
 try{validateRaidExitContext(context,{...identity,points:scoped});return {status:'confirmed',exits:exits.filter(point=>context.availableExitIds.includes(point.id))}}
 catch(error){return {status:'stale',exits,reason:error.message}}
}
const api={pointMatchesRaidMode,validateRaidExitContext,createRaidExitContext,availableExits,isAllowedExit,resolveRaidOrigin,resolveSpawnSelection};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.NovaRaidExitContext=api;
})(typeof globalThis!=='undefined'?globalThis:this);
