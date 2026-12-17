(function(root){
'use strict';
const MAX_OBSERVATIONS=1000;
const MAP_MODES={
 '零号大坝':['normal','confidential','classified'],
 '长弓溪谷':['normal','confidential','classified'],
 '巴克什':['normal','confidential','classified'],
 '航天基地':['normal','confidential','classified'],
 '潮汐监狱':['normal','confidential','classified'],
 'AZ3核电站':['normal','confidential','supercritical']
};
function validMapMode(map,mode){return !!MAP_MODES[map]&&MAP_MODES[map].includes(mode)}
function validObservation(item){
 if(!item||!validMapMode(item.map,item.mode))return false;
 return !!item&&typeof item==='object'&&typeof item.raidId==='string'&&item.raidId.length>0&&item.raidId.length<=128&&typeof item.map==='string'&&item.map.length>0&&typeof item.mode==='string'&&item.mode.length>0&&typeof item.season==='string'&&item.season.length>0&&typeof item.spawnPointId==='string'&&item.spawnPointId.length>0&&item.source==='in-raid-exit-panel'&&item.confirmed===true&&Array.isArray(item.availableExitIds)&&item.availableExitIds.length>0&&item.availableExitIds.length<=64&&new Set(item.availableExitIds).size===item.availableExitIds.length&&item.availableExitIds.every(id=>typeof id==='string'&&id.length>0&&id.length<=128)&&Number.isFinite(item.recordedAt)&&item.recordedAt>0;
}
function validateHistory(history){
 if(!Array.isArray(history)||history.length>MAX_OBSERVATIONS)throw new Error('出生点 / 撤离历史记录结构无效');
 const ids=new Set();
 for(const item of history){if(!validObservation(item)||ids.has(item.raidId))throw new Error('出生点 / 撤离历史记录包含无效或重复对局');ids.add(item.raidId)}
 return history;
}
function recordObservation(history,context,{recordedAt=Date.now()}={}){
 const next=Array.isArray(history)?history.slice():[];
 if(!context||context.schemaVersion!==1||context.confirmed!==true||context.source!=='in-raid-exit-panel'||typeof context.raidId!=='string'||!context.raidId||typeof context.spawnPointId!=='string'||!context.spawnPointId||!Array.isArray(context.availableExitIds)||!context.availableExitIds.length) return {history:next,recorded:false,reason:'缺少已确认的本局出生点或撤离清单'};
 const observation={raidId:context.raidId,map:context.map,mode:context.mode,season:context.season,spawnPointId:context.spawnPointId,availableExitIds:[...new Set(context.availableExitIds)].sort(),source:context.source,confirmed:true,recordedAt};
 if(!validObservation(observation))throw new Error('不能记录无效的本局出生点 / 撤离组合');
 const existing=next.findIndex(item=>item.raidId===observation.raidId);
 if(existing>=0)next[existing]=observation;else next.push(observation);
 next.sort((a,b)=>a.recordedAt-b.recordedAt);
 if(next.length>MAX_OBSERVATIONS)next.splice(0,next.length-MAX_OBSERVATIONS);
 validateHistory(next);
 return {history:next,recorded:true,updated:existing>=0,observation};
}
function summarize(history,{map,mode,season,spawnPointId}={}){
 validateHistory(history||[]);
 const observations=(history||[]).filter(item=>item.map===map&&item.mode===mode&&item.season===season&&item.spawnPointId===spawnPointId);
 const groups=new Map();
 for(const item of observations){const key=item.availableExitIds.join('|');const group=groups.get(key)||{exitIds:item.availableExitIds.slice(),count:0,lastRecordedAt:0};group.count++;group.lastRecordedAt=Math.max(group.lastRecordedAt,item.recordedAt);groups.set(key,group)}
 const combinations=[...groups.values()].map(group=>({...group,frequency:observations.length?group.count/observations.length:0,label:group.count>=3?'多次出现':'样本不足'})).sort((a,b)=>b.count-a.count||a.exitIds.join('|').localeCompare(b.exitIds.join('|')));
 const exitCounts=new Map();
 for(const item of observations)for(const id of item.availableExitIds)exitCounts.set(id,(exitCounts.get(id)||0)+1);
 const exits=[...exitCounts.entries()].map(([id,count])=>({id,count,frequency:observations.length?count/observations.length:0,label:count>=3?'多次出现':'样本不足'})).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
 return {sampleCount:observations.length,combinations,exits};
}
function rankExitCandidates(history,{map,mode,season,spawnPointId}={}){
 validateHistory(history||[]);
 const observations=(history||[]).filter(item=>item.map===map&&item.mode===mode&&item.season===season&&item.spawnPointId===spawnPointId);
 const counts=new Map();
 for(const item of observations)for(const id of item.availableExitIds)counts.set(id,(counts.get(id)||0)+1);
 const ranked=[...counts.entries()].map(([id,count])=>({id,count,frequency:observations.length?count/observations.length:0})).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
 return {sampleCount:observations.length,ranked};
}
const api={MAX_OBSERVATIONS,MAP_MODES,validMapMode,validateHistory,recordObservation,summarize,rankExitCandidates};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.NovaRaidExitHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
